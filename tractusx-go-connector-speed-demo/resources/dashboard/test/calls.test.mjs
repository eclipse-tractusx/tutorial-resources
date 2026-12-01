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
// Assisted-By: Claude Code (claude-fable-5-2)

// The capture of the calls between the programs: reading tshark's lines,
// telling who sent a call, naming it, finding its pairing, and hiding what
// the page must not see. With made-up traffic; no tshark runs here.

import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';

import { CallLog, callsKept } from '../lib/calls.mjs';
import { lines, messageOf, tsharkArgs } from '../lib/capture.mjs';
import { hidden } from '../lib/exchange.mjs';
import { flowHeader } from '../lib/http.mjs';
import { apiOf, isNoise, issuerOf, planesOf, subjectOf, templateOf } from '../lib/naming.mjs';
import { pairings } from '../lib/participants.mjs';
import { listensOn, namedBy, programs, runsAs } from '../lib/programs.mjs';
import { hideSecrets, shownBody, shownLimit } from '../lib/shown.mjs';
import { connections, ownerIn } from '../lib/sockets.mjs';

const hex = (text) => Buffer.from(text).toString('hex');
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
// A token as DSP and DCP carry it: the caller issued it itself.
const tokenOf = (name) => `${part({ alg: 'ES256' })}.${part({ iss: `did:web:localhost%3A18180:${name}`, sub: 'x' })}.c2lnbmF0dXJl`;

// One line of tshark -T ek for a request and one for its answer.
function requestLine({ frame, from, to, method = 'GET', uri, headers = {}, type, body, stream }) {
  return JSON.stringify({ timestamp: '1', layers: {
    frame_number: [String(frame)], frame_time_epoch: ['1795080000.250'], tcp_srcport: [String(from)], tcp_dstport: [String(to)],
    ...(stream === undefined ? {} : { tcp_stream: [String(stream)] }),
    http_request_method: [method], http_request_uri: [uri],
    http_request_line: Object.entries(headers).map(([name, value]) => `${name}: ${value}\r\n`),
    ...(type ? { http_content_type: [type] } : {}), ...(body ? { http_file_data: [hex(body)] } : {}),
  } });
}
function answerLine({ frame, to, status = 200, seconds = '0.012', type = 'application/json', body }) {
  return JSON.stringify({ timestamp: '1', layers: {
    frame_number: [String(frame)], http_request_in: [String(to)], http_response_code: [String(status)], http_time: [seconds],
    http_content_type: [type], ...(body ? { http_file_data: [hex(body)] } : {}),
  } });
}

// A log whose sockets belong to whoever the test says: {"client port": uid}.
function logWith(owners = {}, now = Date.now) {
  const events = [];
  const log = new CallLog({ pairings, emit: (event) => events.push(event), owner: (clientPort) => owners[clientPort] ?? null, now });
  const see = (line) => log.sees(messageOf(line));
  return { log, events, see };
}

test('every program has ports and a user id of its own', () => {
  const uids = Object.values(programs).map((p) => p.uid).filter((uid) => uid !== null);
  assert.equal(new Set(uids).size, uids.length);
  const ports = Object.values(programs).flatMap((p) => p.ports);
  assert.equal(new Set(ports).size, ports.length);
  assert.equal(listensOn(8080), 'alice');
  assert.equal(listensOn(12194), 'edc-consumer');
  assert.equal(listensOn(18183), 'identityhub');
  assert.equal(listensOn(4711), null);
  assert.equal(runsAs(10002), 'bob');
  assert.equal(runsAs(4711), null);
  assert.equal(namedBy('did:web:localhost%3A18180:edc-provider'), 'edc-provider');
  assert.equal(namedBy('did:web:example.org:mallory'), null);
});

test('the kernel\'s table tells who owns the calling end of a connection', () => {
  const table = [
    '  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode',
    '   0: 0100007F:1F90 00000000:0000 0A 00000000:00000000 00:00000000 00000000 10001        0 111 1 0000000000000000 100 0 0 10 0',
    // Bob (10002) called Alice's port 8080 (1F90) from his port 40000 (9C40) ...
    '   1: 0100007F:9C40 0100007F:1F90 01 00000000:00000000 00:00000000 00000000 10002        0 112 1 0000000000000000 20 4 30 10 -1',
    // ... and this is Alice's end of the same connection.
    '   2: 0100007F:1F90 0100007F:9C40 01 00000000:00000000 00:00000000 00000000 10001        0 113 1 0000000000000000 20 4 30 10 -1',
  ].join('\n');
  assert.deepEqual(connections(table)[1], { local: 40000, remote: 8080, uid: 10002 });
  assert.equal(ownerIn([table], 40000, 8080), 10002);
  assert.equal(ownerIn(['', table], 40000, 8080), 10002);
  assert.equal(ownerIn([table], 40001, 8080), null);
});

test('tshark\'s lines become requests and answers; anything else is left out', () => {
  const request = messageOf(requestLine({ frame: 7, from: 40000, to: 8080, method: 'POST', uri: '/t/alice/x?y=1', headers: { Authorization: 'Bearer abc', 'User-Agent': 'Go-http-client/1.1' }, type: 'application/json', body: '{}' }));
  assert.deepEqual({ kind: request.kind, frame: request.frame, at: request.at, clientPort: request.clientPort, serverPort: request.serverPort, method: request.method, uri: request.uri },
    { kind: 'request', frame: 7, at: 1795080000250, clientPort: 40000, serverPort: 8080, method: 'POST', uri: '/t/alice/x?y=1' });
  assert.deepEqual(request.headers, { authorization: 'Bearer abc', 'user-agent': 'Go-http-client/1.1' });
  const answer = messageOf(answerLine({ frame: 9, to: 7, status: 201 }));
  assert.deepEqual({ kind: answer.kind, answerTo: answer.answerTo, status: answer.status, ms: answer.ms }, { kind: 'answer', answerTo: 7, status: 201, ms: 12 });
  assert.equal(messageOf('{"index":{"_index":"packets"}}'), null);
  assert.equal(messageOf('not json'), null);
  assert.ok(tsharkArgs.includes('http.request.line'));
});

test('a stream is read line by line, and a line beyond the limit is dropped whole', () => {
  const stream = new PassThrough();
  const got = [];
  lines(stream, 10, (line) => got.push(line));
  stream.write('one\ntw');
  stream.write('o\nthis line is far too long');
  stream.write(' and goes on\nthree\n');
  stream.end();
  return new Promise((resolve) => { stream.on('end', resolve); }).then(() => assert.deepEqual(got, ['one', 'two', 'three']));
});

test('a call is named by the API it goes to, and its path loses its ids', () => {
  assert.equal(apiOf('alice', 8080, '/management/simple/v1/offers/x'), 'Management API');
  assert.equal(apiOf('bob', 9080, '/t/bob/catena-x/2025-1/callback/x'), 'DSP');
  assert.equal(apiOf('alice', 8080, '/data'), 'Data plane');
  assert.equal(apiOf('edc-provider', 11194, '/protocol/2025-1/catalog/request'), 'DSP');
  assert.equal(apiOf('edc-provider', 11291, '/public'), 'Data plane');
  assert.equal(apiOf('identityhub', 18182, '/api/sts/token'), 'Token service (STS)');
  assert.equal(apiOf('issuer', 18199, '/statuslist/x'), 'Revocation list');
  assert.equal(templateOf('/t/alice/catena-x/2025-1/negotiations/urn:uuid:0a0b0c0d-1111-2222-3333-444455556666/agreement?x=1'), '/t/alice/catena-x/2025-1/negotiations/{id}/agreement');
  assert.equal(templateOf('/management/simple/v1/offers/demo-mwncl7ik-1-go-go-0'), '/management/simple/v1/offers/{dataset}');
  assert.equal(templateOf('/v1/secret/data/alice/tenants/alice/transfers/x'), '/v1/secret/data/{path}');
  assert.equal(templateOf('/management/v3/assets/request'), '/management/v3/assets/request');
  assert.ok(isNoise({ api: 'Health', path: '/healthz', flow: null }));
  assert.ok(isNoise({ api: 'Management API', path: '/management/v3/assets/request', flow: 'probe' }));
  assert.ok(isNoise({ api: 'Secrets', path: '/v1/sys/leader', flow: null }));
  assert.ok(!isNoise({ api: 'DSP', path: '/t/alice/.well-known/dspace-version', flow: null }));
});

test('a call names the participant it is about, and a token its issuer', () => {
  assert.equal(subjectOf('/api/credentials/v1/participants/bob/presentations/query'), 'bob');
  assert.equal(subjectOf('/edc-provider/did.json'), 'edc-provider');
  assert.equal(subjectOf('/t/alice/catena-x/2025-1/catalog/request'), 'alice');
  assert.equal(subjectOf('/api/sts/token', 'grant_type=client_credentials&audience=did%3Aweb%3Alocalhost%253A18180%3Abob'), 'bob');
  assert.equal(subjectOf('/statuslist/abc'), null);
  assert.equal(issuerOf(`Bearer ${tokenOf('bob')}`), 'did:web:localhost%3A18180:bob');
  assert.equal(issuerOf('Bearer alice-key'), null);
  assert.equal(issuerOf(undefined), null);
});

test('the page sees what a token says, but no signature, secret or Vault content', () => {
  const token = tokenOf('bob');
  const sts = shownBody({ to: 'identityhub', type: 'application/x-www-form-urlencoded', bodyHex: hex('grant_type=client_credentials&client_secret=s3cr3t&audience=x') });
  assert.equal(sts.text, `grant_type = client_credentials\nclient_secret = ${hidden}\naudience = x`);
  // A self-issued ID token that carries the access token for the wallet.
  const outer = `${part({ alg: 'ES256' })}.${part({ iss: 'did:web:bob', token })}.c2lnbmF0dXJl`;
  const body = { access_token: outer, expires_in: 300, presentation: [`Bearer ${token}`], refresh_token: 'opaque', id: 'eyJ-not-a-token' };
  const answer = shownBody({ from: 'identityhub', type: 'application/json', bodyHex: hex(JSON.stringify(body)) });
  assert.ok(!answer.text.includes('c2lnbmF0dXJl') && !answer.text.includes(token.split('.')[1]), answer.text);
  const shown = JSON.parse(answer.text);
  assert.equal(shown.expires_in, 300);
  assert.deepEqual(shown.access_token.header, { alg: 'ES256' });
  assert.equal(shown.access_token.claims.iss, 'did:web:bob');
  assert.equal(shown.access_token.claims.token.claims.iss, 'did:web:localhost%3A18180:bob');
  assert.match(shown.access_token.signature, /left out/);
  assert.equal(shown.presentation[0].claims.sub, 'x');
  assert.equal(shown.refresh_token, hidden);
  assert.equal(shown.id, 'eyJ-not-a-token');
  // The access token a verifier hands to its own wallet, in a form.
  const forwarded = shownBody({ to: 'identityhub', type: 'application/x-www-form-urlencoded', bodyHex: hex(`audience=x&token=${token}`) });
  assert.ok(!forwarded.text.includes('c2lnbmF0dXJl') && forwarded.text.includes('"sub": "x"'), forwarded.text);
  // A token that was cut off before its signature is hidden as well.
  assert.ok(!hideSecrets(`{"vp": "${token.slice(0, 40)}`).includes(token.slice(0, 40)));
  // A secret handed to an EDC runtime through its management API.
  const handed = shownBody({ to: 'edc-provider', type: 'application/json', bodyHex: hex(JSON.stringify({ '@type': 'Secret', '@id': 'sts-client-secret', value: 'dSJNUW7sP8lkLZsU' })) });
  assert.ok(!handed.text.includes('dSJNUW7sP8lkLZsU'), handed.text);
  assert.match(handed.text, /"@id": "sts-client-secret"/);
  // A value that is no secret stays.
  assert.match(shownBody({ to: 'alice', type: 'application/json', bodyHex: hex('{"@type":"Asset","value":"shown"}') }).text, /shown/);
  const vault = shownBody({ to: 'vault', type: 'application/json', bodyHex: hex('{"data":{"value":"private key"}}') });
  assert.ok(!vault.text.includes('private key'));
  assert.equal(vault.size, 32);
  assert.equal(shownBody({ to: 'backend', type: 'application/octet-stream', bodyHex: hex('xxxx') }).text, '(4 bytes, not text)');
  const long = shownBody({ to: 'alice', type: 'application/json', bodyHex: hex(JSON.stringify({ text: 'a'.repeat(3 * shownLimit) })) });
  assert.ok(long.cut && long.text.length === shownLimit);
  assert.equal(shownBody({ to: 'alice', type: null, bodyHex: null }), null);
});

test('the log names sender and receiver, times the answer and leaves the noise out', () => {
  const { log, see } = logWith({ 40000: 10002 });
  see(requestLine({ frame: 1, from: 40000, to: 8080, method: 'POST', uri: '/t/alice/catena-x/2025-1/negotiations/request', type: 'application/json', body: '{"a":1}' }));
  see(requestLine({ frame: 2, from: 40001, to: 8080, uri: '/healthz' }));
  see(requestLine({ frame: 3, from: 40002, to: 4711, uri: '/elsewhere' }));
  let [call] = log.list();
  assert.equal(log.list().length, 1);
  assert.deepEqual({ from: call.from, how: call.how, to: call.to, api: call.api, method: call.method, path: call.path, status: call.status, lane: call.lane },
    { from: 'bob', how: 'socket', to: 'alice', api: 'DSP', method: 'POST', path: '/t/alice/catena-x/2025-1/negotiations/request', status: null, lane: 'go-go' });

  see(answerLine({ frame: 4, to: 1, status: 201, body: '{"ok":true}' }));
  [call] = log.list();
  assert.deepEqual({ status: call.status, ms: call.ms }, { status: 201, ms: 12 });
  const detail = log.detail(call.id);
  assert.match(detail.request.text, /"a": 1/);
  assert.match(detail.answer.text, /"ok": true/);
  assert.equal(log.detail(999), null);
});

test('the newest call of each kind outlives the calls kept, so its line of the totals opens it', () => {
  const { log, see } = logWith({ 40000: 10002 });
  let frame = 0;
  const ask = (uri) => see(requestLine({ frame: frame += 1, from: 40000, to: 8080, uri }));
  ask('/rare'); // the first and only call of its kind: the BPN directory, say
  ask('/often');
  for (let i = 0; i < callsKept; i += 1) ask('/often');
  const rare = log.ever().totals.find((total) => total.path === '/rare').id;
  const oldOften = 2;
  assert.equal(log.list().length, callsKept);
  assert.ok(!log.list().some((call) => call.id === rare), 'gone from the calls kept');
  assert.equal(log.detail(rare).path, '/rare');
  assert.equal(log.detail(oldOften), null, 'an older call of a kind with a newer one is gone');
  assert.equal(log.missing(oldOften), 'dropped');
  assert.equal(log.missing(frame + 1), 'unknown', 'an id from before a restart');
  assert.equal(log.latest.size, 1);

  ask('/rare'); // a newer call of the kind takes the place of the old one
  for (let i = 0; i < callsKept; i += 1) ask('/often');
  assert.equal(log.detail(rare), null);
  assert.equal(log.latest.size, 1);
});

test('a closed connection leaves the token to name the sender, and the dashboard names itself', () => {
  const { log, see } = logWith();
  see(requestLine({ frame: 1, from: 40000, to: 11194, method: 'POST', uri: '/protocol/2025-1/transfers/request', headers: { Authorization: `Bearer ${tokenOf('edc-consumer')}` } }));
  see(requestLine({ frame: 2, from: 40001, to: 18199, uri: '/statuslist/abc' }));
  see(requestLine({ frame: 3, from: 40002, to: 9080, method: 'POST', uri: '/management/simple/v1/access', headers: { [flowHeader]: 'go-edc/2' } }));
  see(requestLine({ frame: 4, from: 40003, to: 8080, method: 'PUT', uri: '/management/simple/v1/offers/demo-1-go-go-0', headers: { [flowHeader]: 'publish' } }));
  see(requestLine({ frame: 5, from: 40004, to: 18091, uri: '/edc-provider/parts' }));
  see(requestLine({ frame: 6, from: 40005, to: 8080, method: 'PUT', uri: '/management/simple/v1/offers/demo-1-go-go-1', headers: { [flowHeader]: 'publish:go-go/1' } }));
  const [byToken, unknown, tagged, publishing, fromBackend, forFlow] = log.list();
  assert.deepEqual({ lane: forFlow.lane, flow: forFlow.flow, step: forFlow.step }, { lane: 'go-go', flow: 1, step: 'publish' }, 'publishing a flow\'s dataset belongs to that flow');
  assert.deepEqual({ from: fromBackend.from, how: fromBackend.how }, { from: 'edc-provider', how: 'address' });
  assert.deepEqual({ from: byToken.from, how: byToken.how, lane: byToken.lane }, { from: 'edc-consumer', how: 'token', lane: 'edc-edc' });
  assert.deepEqual({ from: unknown.from, how: unknown.how, lane: unknown.lane }, { from: 'unknown', how: null, lane: null });
  assert.deepEqual({ from: tagged.from, how: tagged.how, lane: tagged.lane, flow: tagged.flow }, { from: 'bob-app', how: 'tag', lane: 'go-edc', flow: 2 });
  assert.deepEqual({ from: publishing.from, lane: publishing.lane, step: publishing.step, path: publishing.path }, { from: 'alice-app', lane: null, step: 'publish', path: '/management/simple/v1/offers/{dataset}' });
});

test('a call of one connector belongs to its pairing only while no other pairing of it runs', () => {
  const { log, see } = logWith({ 40000: 10001 });
  const statusList = (frame) => see(requestLine({ frame, from: 40000, to: 18199, uri: '/statuslist/abc' }));
  statusList(1); // no race runs: Alice could be in either of her pairings
  log.follows({ type: 'act', act: 'race', state: 'started' });
  log.follows({ type: 'flow', pairing: 'go-go', phase: 'requested', index: 1 });
  statusList(2); // only Bob → Alice runs
  log.follows({ type: 'flow', pairing: 'edc-go', phase: 'requested', index: 0 });
  statusList(3); // now EDC consumer → Alice runs too
  // About Bob, so Bob → Alice, whatever else runs.
  see(requestLine({ frame: 4, from: 40000, to: 18183, method: 'POST', uri: '/api/credentials/v1/participants/bob/presentations/query' }));
  assert.deepEqual(log.list().map((c) => [c.race, c.lane, c.flow]), [[0, null, null], [1, 'go-go', 1], [1, null, null], [1, 'go-go', 1]]);
});

test('each end of a call is a connector\'s control plane or its data plane', () => {
  // The protocol, tokens and secrets are the control plane's.
  assert.deepEqual(planesOf({ from: 'bob', to: 'alice', api: 'DSP' }), { fromPlane: 'control', toPlane: 'control' });
  assert.deepEqual(planesOf({ from: 'edc-provider', to: 'identityhub', api: 'Token service (STS)' }), { fromPlane: 'control', toPlane: null });
  assert.deepEqual(planesOf({ from: 'edc-consumer-app', to: 'edc-consumer', api: 'Management API' }), { fromPlane: null, toPlane: 'control' });
  // Reading the data, and fetching it from the backend, is the data plane's.
  assert.deepEqual(planesOf({ from: 'bob-app', to: 'alice', api: 'Data plane' }), { fromPlane: null, toPlane: 'data' });
  assert.deepEqual(planesOf({ from: 'alice', to: 'alice-backend', api: 'Data source' }), { fromPlane: 'data', toPlane: null });
  assert.deepEqual(planesOf({ from: 'bob', to: 'alice', api: 'Data plane' }), { fromPlane: 'data', toPlane: 'data' });
  assert.deepEqual(planesOf({ from: 'unknown', to: 'identityhub', api: 'DID document' }), { fromPlane: null, toPlane: null });
});

test('a request on a connection that is closed already is named by the calls before it, and counts as never answered', () => {
  const owners = { 40000: 10021 };
  let time = 1_000;
  const { log, see } = logWith(owners, () => time);
  const did = (frame) => see(requestLine({ frame, from: 40000, to: 18180, uri: '/alice/did.json', stream: 7 }));
  did(1);
  see(answerLine({ frame: 2, to: 1 }));
  // The IdentityHub closed the connection; the kernel no longer knows it.
  delete owners[40000];
  did(3);
  assert.deepEqual(log.list().map((c) => [c.from, c.how, c.status, c.lost ?? false]), [['identityhub', 'socket', 200, false], ['identityhub', 'socket', null, false]]);
  // No answer after ten seconds: the next call that is seen finds it lost.
  time += 11_000;
  see(requestLine({ frame: 4, from: 40001, to: 18180, uri: '/bob/did.json', stream: 8 }));
  const [, lost, unnamed] = log.list();
  assert.equal(lost.lost, true);
  assert.deepEqual([unnamed.from, unnamed.how], ['unknown', null]);
  // A late answer is an answer all the same.
  see(answerLine({ frame: 5, to: 3 }));
  assert.deepEqual([log.list()[1].status, log.list()[1].lost], [200, undefined]);
});

test('the totals count every kind of call since the start, also when the calls themselves are gone', () => {
  const { log, see } = logWith({ 40000: 10002 });
  for (const frame of [1, 3, 5]) {
    see(requestLine({ frame, from: 40000, to: 18271, uri: '/api/directory/bpn-directory', stream: 1 }));
    see(answerLine({ frame: frame + 1, to: frame, status: frame === 5 ? 503 : 200 }));
  }
  log.calls.clear(); // as when thousands of polls have pushed them out
  const { since, totals } = log.ever();
  assert.ok(since > 0);
  assert.equal(totals.length, 1);
  const { from, to, fromPlane, toPlane, method, path, count, failedCount, ms } = totals[0];
  assert.deepEqual({ from, to, fromPlane, toPlane, method, path, count, failedCount }, { from: 'bob', to: 'bdrs', fromPlane: 'control', toPlane: null, method: 'GET', path: '/api/directory/bpn-directory', count: 3, failedCount: 1 });
  assert.equal(Math.round(ms), 36);
});

test('a provider\'s call to its backend belongs to the flow whose data is being read', () => {
  const { log, see } = logWith({ 40000: 10001 });
  const fetch = (frame) => see(requestLine({ frame, from: 40000, to: 18090, uri: '/alice/parts' }));
  log.follows({ type: 'act', act: 'race', state: 'started' });
  // Both of Alice's pairings run, so her own calls alone tell nothing.
  log.follows({ type: 'flow', pairing: 'go-go', phase: 'requested', index: 2 });
  log.follows({ type: 'flow', pairing: 'edc-go', phase: 'requested', index: 0 });
  fetch(1);
  // The application reads the first byte of Go → Go, flow 2, at Alice's data
  // plane; while that read waits, Alice fetches the data from her backend.
  see(requestLine({ frame: 2, from: 40001, to: 8080, uri: '/t/alice/data/abc', headers: { [flowHeader]: 'go-go/2' } }));
  fetch(3);
  see(answerLine({ frame: 4, to: 2 }));
  fetch(5);
  const fetches = log.list().filter((call) => call.to === 'alice-backend');
  assert.deepEqual(fetches.map((call) => [call.from, call.lane, call.flow]), [['alice', null, null], ['alice', 'go-go', 2], ['alice', null, null]]);
});

test('the page hears of calls in batches, each call in its newest state', async () => {
  const { log, events, see } = logWith({ 40000: 10002 });
  see(requestLine({ frame: 1, from: 40000, to: 8080, uri: '/t/alice/catena-x/2025-1/catalog/datasets/demo-1-go-go-0' }));
  see(answerLine({ frame: 2, to: 1 }));
  see(requestLine({ frame: 3, from: 40000, to: 8080, uri: '/t/alice/.well-known/dspace-version' }));
  assert.equal(events.length, 0);
  log.flush();
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].calls.map((c) => [c.id, c.status]), [[1, 200], [2, null]]);
  // tshark starts counting frames anew: an old request gets no answer from
  // a new frame that happens to have its number.
  see(requestLine({ frame: 1, from: 40000, to: 8080, uri: '/t/alice/x' }));
  see(answerLine({ frame: 2, to: 3 }));
  assert.equal(log.list()[1].status, null);
});
