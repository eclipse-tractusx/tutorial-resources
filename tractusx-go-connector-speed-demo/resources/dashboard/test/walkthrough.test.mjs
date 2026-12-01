// Copyright (c) 2026 Catena-X Automotive Network e.V.
// Copyright (c) 2026 Contributors to the Eclipse Foundation
//
// See the NOTICE file(s) distributed with this work for additional
// information regarding copyright ownership.
//
// This program and the accompanying materials are made available under the
// terms of the Apache License, Version 2.0 which is available at
// https://www.apache.org/licenses/LICENSE-2.0.
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
// WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
// License for the specific language governing permissions and limitations
// under the License.
//
// AI Disclosure: This file was entirely AI-generated.
// The AI-generated portions are made available under CC0-1.0 and not subject
// to the project's license. The human contributor has reviewed and verified
// that the code is correct.
//
// SPDX-License-Identifier: Apache-2.0 AND CC0-1.0
// Assisted-By: Claude Code (claude-opus-5-5)

import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { exchange, hidden, redact } from '../lib/exchange.mjs';
import { Walkthrough } from '../lib/walkthrough.mjs';
import { Backend, documentLimit, partsOf } from '../lib/backend.mjs';
import { fakeServer } from './fake.mjs';

const api = '/management/simple/v1';
let servers = [];
afterEach(async () => {
  await Promise.all(servers.map((s) => s.close()));
  servers = [];
});

async function goConnector(name, bpn, answer) {
  const server = await fakeServer(answer);
  servers.push(server);
  const connector = { name, label: name[0].toUpperCase() + name.slice(1), kind: 'go', url: server.url, key: `Bearer ${name}-key`,
    peer: { id: bpn, root: `${server.url}/t/${name}` } };
  return { server, connector };
}

// Alice's backend: it takes whatever is put under /alice/.
async function aliceBackend() {
  const server = await fakeServer((method, path) => (method === 'PUT' && path.startsWith('/alice/') ? [204, undefined] : null));
  servers.push(server);
  return server;
}

// A Bob whose access is TRANSFERRING at the first check and READY at the second.
function bobAnswers(walk, checks = [{ state: 'TRANSFERRING' }, { state: 'READY', token: 'eyJ.secret', authorization: 'Bearer eyJ.secret' }]) {
  return (method, path) => {
    if (method === 'POST' && path === `${api}/catalog/query`) {
      return [200, { participantId: 'BPNL000000000001', datasets: [{ id: 'race-1' }, { id: walk().datasetId, offers: [] }, { id: 'race-2' }] }];
    }
    if (method === 'POST' && path === `${api}/access`) return [202, { id: 'acc-1', state: 'PENDING' }];
    if (method === 'GET' && path === `${api}/access/acc-1`) return [200, { id: 'acc-1', agreementId: 'ag-1', ...checks.shift() }];
    if (method === 'GET' && path === `${api}/access/acc-1/data`) return [200, 'x'.repeat(1024)];
    if (method === 'DELETE' && path === `${api}/access/acc-1`) return [204, undefined];
    return null;
  };
}

test('the walkthrough runs the exchange call by call, with the real keys, and shows none of them', async () => {
  let walk;
  const alice = await goConnector('alice', 'BPNL000000000001', (method, path) => (method === 'PUT' && path.startsWith(`${api}/offers/`) ? [200, { id: path.split('/').pop() }] : null));
  const bob = await goConnector('bob', 'BPNL000000000002', bobAnswers(() => walk));
  const backend = await aliceBackend();
  walk = new Walkthrough({ provider: alice.connector, consumer: bob.connector, backend: backend.url });

  for (const id of ['store', 'publish', 'catalog', 'access', 'check', 'check', 'read', 'end']) await walk.run(id);

  const view = walk.view();
  assert.equal(view.next, null);
  assert.equal(view.failed, null);
  // The offer went to Alice, with her key, under the walkthrough's dataset id.
  const [offer] = alice.server.requests;
  assert.equal(offer.path, `${api}/offers/${walk.datasetId}`);
  assert.equal(offer.headers.authorization, 'Bearer alice-key');
  assert.equal(offer.body.source.type, 'http');
  // Bob asked for that dataset at Alice.
  const accessRequest = bob.server.requests.find((r) => r.method === 'POST' && r.path === `${api}/access`);
  assert.deepEqual(accessRequest.body, { dataspace: 'catena-x', datasetId: walk.datasetId, counterPartyId: 'BPNL000000000001', counterPartyAddress: alice.connector.peer.root });
  assert.equal(accessRequest.headers.authorization, 'Bearer bob-key');
  // Two checks: TRANSFERRING, then READY.
  assert.equal(bob.server.requests.filter((r) => r.path === `${api}/access/acc-1` && r.method === 'GET').length, 2);

  const steps = Object.fromEntries(view.steps.map((s) => [s.id, s]));
  // No key and no token on the page.
  const page = JSON.stringify(view);
  assert.ok(!page.includes('alice-key') && !page.includes('bob-key') && !page.includes('eyJ.secret'), page);
  assert.equal(steps.publish.request.headers.Authorization, "Bearer <Alice's API key>");
  assert.equal(steps.check.result.json.token, hidden);
  assert.equal(steps.check.result.json.authorization, `Bearer ${hidden}`);
  // The catalog shows the walkthrough's dataset only, and says so.
  assert.deepEqual(steps.catalog.result.json.datasets.map((d) => d.id), [walk.datasetId]);
  assert.match(steps.catalog.result.note, /2 other datasets left out/);
  // The data as its size and first characters.
  assert.equal(steps.read.result.status, 200);
  assert.ok(steps.read.result.text.endsWith('…'));
  assert.equal(steps.end.result.status, 204);
});

test('steps run in order only, and a failed access stops the walkthrough until it starts over', async () => {
  let walk;
  const alice = await goConnector('alice', 'BPNL000000000001', () => [200, {}]);
  const bob = await goConnector('bob', 'BPNL000000000002', bobAnswers(() => walk, [{ state: 'FAILED', error: 'policy not met' }]));
  const backend = await aliceBackend();
  walk = new Walkthrough({ provider: alice.connector, consumer: bob.connector, backend: backend.url });

  await assert.rejects(walk.run('access'), { status: 409, message: 'Send step 1 first.' });
  await assert.rejects(walk.run('../offers'), { status: 404 });
  for (const id of ['store', 'publish', 'catalog', 'access', 'check']) await walk.run(id);
  assert.equal(walk.view().failed, 'The access ended as FAILED: policy not met.');
  await assert.rejects(walk.run('check'), { status: 409, message: 'The access ended as FAILED: policy not met. Send step 4 again, or start over.' });
  // Asking for access again is a way out, without starting over.
  await walk.run('access');
  assert.equal(walk.view().failed, null);
  assert.equal(walk.view().next, 'check');

  const before = walk.datasetId;
  walk.reset();
  assert.notEqual(walk.datasetId, before);
  assert.equal(walk.view().next, 'store');
  assert.equal(walk.view().failed, null);
});

test('a step that was sent can be sent again, and asking for access again takes the exchange back to it', async () => {
  let walk;
  let accesses = 0;
  const alice = await goConnector('alice', 'BPNL000000000001', () => [200, {}]);
  const bob = await goConnector('bob', 'BPNL000000000002', (method, path) => {
    if (method === 'POST' && path === `${api}/access`) return [202, { id: `acc-${accesses += 1}`, state: 'PENDING' }];
    if (method === 'GET' && path.endsWith('/data')) return [200, 'x'.repeat(64)];
    if (method === 'GET' && path.startsWith(`${api}/access/acc-`)) return [200, { id: path.split('/').pop(), state: 'READY' }];
    return [200, { datasets: [] }];
  });
  walk = new Walkthrough({ provider: alice.connector, consumer: bob.connector, backend: (await aliceBackend()).url });
  for (const id of ['store', 'publish', 'catalog', 'access', 'check', 'read']) await walk.run(id);
  const stepsOf = () => Object.fromEntries(walk.view().steps.map((s) => [s.id, s]));

  // An earlier step again: its call goes out, the exchange stays where it is.
  await walk.run('publish');
  await walk.run('read');
  assert.equal(alice.server.requests.filter((r) => r.method === 'PUT').length, 2);
  assert.equal(walk.view().next, 'end');
  assert.equal(stepsOf().access.startsOver, true);
  assert.equal(stepsOf().publish.startsOver, false);
  // A step that was not reached yet stays closed.
  walk.reset();
  await assert.rejects(walk.run('publish'), { status: 409, message: 'Send step 1 first.' });
  assert.equal(stepsOf().publish.blocked, 'Send step 1 first.');
  for (const id of ['store', 'publish', 'catalog', 'access', 'check', 'read']) await walk.run(id);

  // Access again: a new access, and the steps after it start over.
  const before = walk.accessId;
  await walk.run('access');
  assert.notEqual(walk.accessId, before);
  assert.equal(walk.view().next, 'check');
  assert.equal(stepsOf().check.result, null);
  assert.equal(stepsOf().read.result, null);
  assert.equal(stepsOf().read.blocked, 'Send step 5 first.');
});

test('a refused call is shown with its status and can be sent again', async () => {
  let refuse = true;
  const alice = await goConnector('alice', 'BPNL000000000001', () => (refuse ? [400, { title: 'Bad Request', detail: 'no title' }] : [200, {}]));
  const bob = await goConnector('bob', 'BPNL000000000002', () => null);
  const walk = new Walkthrough({ provider: alice.connector, consumer: bob.connector, backend: (await aliceBackend()).url });

  await walk.run('store');
  const refused = await walk.run('publish');
  assert.equal(refused.status, 400);
  assert.equal(refused.json.detail, 'no title');
  assert.equal(walk.view().next, 'publish');
  refuse = false;
  await walk.run('publish');
  assert.equal(walk.view().next, 'catalog');
});

test('the walkthrough shows the requests before anything runs, with a placeholder for the access id', () => {
  const connector = (name) => ({ name, label: name, url: `http://localhost/${name}`, key: `Bearer ${name}-key`, peer: { id: name, root: `http://localhost/${name}/t` } });
  const walk = new Walkthrough({ provider: connector('alice'), consumer: connector('bob'), backend: 'http://localhost/backend', send: () => assert.fail('nothing may be sent') });
  const steps = walk.view().steps;
  assert.deepEqual(steps.map((s) => s.id), ['store', 'publish', 'catalog', 'access', 'check', 'read', 'end']);
  assert.ok(steps.every((s) => s.result === null));
  // The first call goes to Alice's backend, which asks for no key; the
  // offer names that address as the source of its data.
  assert.equal(steps[0].request.url, `http://localhost/backend/alice/${walk.datasetId}`);
  assert.deepEqual(steps[0].request.headers, { 'Content-Type': 'application/json' });
  assert.equal(steps[0].request.body.parts.length, 8);
  assert.equal(steps[1].request.body.source.baseUrl, steps[0].request.url);
  assert.equal(steps[4].request.url, `http://localhost/bob${api}/access/{access id from step 4}`);
  // The headers that go out, as an API client lists them.
  assert.deepEqual(steps[1].request.headers, { 'Content-Type': 'application/json', Authorization: "Bearer <alice's API key>" });
  assert.deepEqual(steps[4].request.headers, { Authorization: "Bearer <bob's API key>" });
  assert.deepEqual(steps.filter((s) => s.optional).map((s) => s.id), ['end']);
});

test('the fast mode gets the data in one call, sends it again on a 202, and shows no key or token', async () => {
  const link = `<${api}/access/acc-1>; rel="related"`;
  // Not ready within the wait, then the data twice: the connection stays open.
  const dataAnswers = [[202, { id: 'acc-1', state: 'TRANSFERRING', token: 'eyJ.secret' }, { Location: `${api}/access/acc-1`, 'Retry-After': '1', Link: link }],
    [200, 'd'.repeat(500), { Link: link }], [200, 'd'.repeat(500), { Link: link }]];
  const alice = await goConnector('alice', 'BPNL000000000001', () => [200, {}]);
  const bob = await goConnector('bob', 'BPNL000000000002', (method, path) => {
    if (method === 'POST' && path === `${api}/catalog/query`) return [200, { datasets: [] }];
    if (method === 'POST' && path === `${api}/data?wait=25s`) return dataAnswers.shift();
    return null;
  });
  const walk = new Walkthrough({ provider: alice.connector, consumer: bob.connector, backend: (await aliceBackend()).url });
  walk.reset('fast');
  assert.deepEqual(walk.view().steps.map((s) => s.id), ['store', 'publish', 'catalog', 'data', 'again']);
  // A step of the other track is not one of this track's.
  await assert.rejects(walk.run('access'), { status: 404 });

  for (const id of ['store', 'publish', 'catalog', 'data']) await walk.run(id);
  let view = walk.view();
  assert.equal(view.next, 'data', 'a 202 is sent again');
  const pending = view.steps.find((s) => s.id === 'data').result;
  assert.equal(pending.status, 202);
  assert.equal(pending.json.token, hidden, 'a 202 is the connector\'s JSON, shown without its token');
  assert.equal(pending.link, link);

  await walk.run('data');
  await walk.run('again');
  view = walk.view();
  assert.equal(view.track, 'fast');
  assert.equal(view.next, null);
  const steps = Object.fromEntries(view.steps.map((s) => [s.id, s]));
  assert.equal(steps.data.result.status, 200);
  assert.equal(steps.data.result.link, link);
  assert.ok(steps.data.result.text.endsWith('…'), 'the data as its first characters');
  assert.equal(steps.again.result.status, 200);

  // Each fast call asks for the walkthrough's dataset at Alice, with Bob's key.
  const fastCalls = bob.server.requests.filter((r) => r.path === `${api}/data?wait=25s`);
  assert.equal(fastCalls.length, 3);
  for (const call of fastCalls) {
    assert.deepEqual(call.body, { dataspace: 'catena-x', datasetId: walk.datasetId, counterPartyId: 'BPNL000000000001', counterPartyAddress: alice.connector.peer.root });
    assert.equal(call.headers.authorization, 'Bearer bob-key');
  }
  assert.equal(steps.data.request.url, `${bob.connector.url}${api}/data?wait=25s`);
  const page = JSON.stringify(view);
  assert.ok(!page.includes('bob-key') && !page.includes('alice-key') && !page.includes('eyJ.secret'), page);
});

test('starting over keeps the track unless another is named, and refuses an unknown one', () => {
  const connector = (name) => ({ name, label: name, url: `http://localhost/${name}`, key: `Bearer ${name}-key`, peer: { id: name, root: `http://localhost/${name}/t` } });
  const walk = new Walkthrough({ provider: connector('alice'), consumer: connector('bob'), send: () => assert.fail('nothing may be sent') });
  assert.equal(walk.view().track, 'steps');
  assert.deepEqual(walk.view().tracks, ['steps', 'fast']);
  walk.reset('fast');
  walk.reset();
  assert.equal(walk.view().track, 'fast');
  assert.throws(() => walk.reset('../steps'), { status: 400 });
  assert.equal(walk.view().track, 'fast');
  walk.reset('steps');
  assert.equal(walk.view().steps.length, 7);
});

test('redact hides tokens in fields and in endpoint properties, and keeps the rest', () => {
  const shown = redact({
    id: 'a', token: 'eyJ', authorization: 'Bearer eyJ', nested: [{ refreshToken: 'r' }],
    dataAddress: { endpointProperties: [{ name: 'authorization', value: 'eyJ' }, { name: 'https://w3id.org/tractusx/auth/refreshToken', value: 'r' }, { name: 'authType', value: 'bearer' }] },
  });
  assert.deepEqual(shown, {
    id: 'a', token: hidden, authorization: `Bearer ${hidden}`, nested: [{ refreshToken: hidden }],
    dataAddress: { endpointProperties: [{ name: 'authorization', value: hidden }, { name: 'https://w3id.org/tractusx/auth/refreshToken', value: hidden }, { name: 'authType', value: 'bearer' }] },
  });
});

test('exchange reads at most the limit of an answer', async () => {
  const server = await fakeServer(() => [200, 'y'.repeat(10_000)]);
  servers.push(server);
  const answer = await exchange({ method: 'GET', url: server.url }, { limit: 1000 });
  assert.equal(answer.status, 200);
  assert.equal(answer.bytes.length, 1000);
  assert.equal(answer.cut, true);
});

test('the backend keeps what a provider puts in and gives a parts list otherwise', async () => {
  const backend = new Backend({ owners: ['alice'] });
  const server = backend.listen('http://127.0.0.1:0');
  await new Promise((resolve) => { server.once('listening', resolve); });
  const url = `http://127.0.0.1:${server.address().port}`;
  try {
    const standard = await (await fetch(`${url}/alice/parts`)).json();
    assert.deepEqual(standard, partsOf('alice'));
    assert.ok(JSON.stringify(standard).length > 700 && JSON.stringify(standard).length < 1300, 'about 1 KiB');

    const put = await fetch(`${url}/alice/brakes`, { method: 'PUT', body: JSON.stringify({ part: 'caliper' }) });
    assert.equal(put.status, 204);
    assert.deepEqual(await (await fetch(`${url}/alice/brakes`)).json(), { part: 'caliper' });

    // Not JSON, too large, another owner, a path outside an owner's data.
    assert.equal((await fetch(`${url}/alice/brakes`, { method: 'PUT', body: 'not json' })).status, 400);
    assert.equal((await fetch(`${url}/alice/big`, { method: 'PUT', body: JSON.stringify('x'.repeat(documentLimit)) })).status, 413);
    assert.equal((await fetch(`${url}/bob/parts`)).status, 404);
    assert.equal((await fetch(`${url}/alice/a/b`)).status, 404);
    assert.equal((await fetch(`${url}/alice/brakes`, { method: 'DELETE' })).status, 405);
  } finally {
    server.close();
  }
});
