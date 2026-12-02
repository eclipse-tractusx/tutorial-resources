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

import { access, offerToSign, publish, storeSTSSecret } from '../lib/drivers.mjs';
import { fakeServer } from './fake.mjs';

const peer = {
  id: 'BPNL000000000001', did: 'did:web:wallets:alice', root: 'http://provider/t/alice', base: 'http://provider/t/alice/catena-x/2025-1',
};
// The contexts of a dataset answer, as Tractus-X EDC gives them for an
// EDC provider: its Catena-X terms are short names of the last one.
const dspContext = 'https://w3id.org/dspace/2025/1/context.jsonld';
const edcProviderContexts = [dspContext, 'https://w3id.org/edc/dspace/v0.0.1', 'https://w3id.org/catenax/2025/9/policy/context.jsonld'];
let server;
afterEach(async () => {
  await server?.close();
  server = null;
});

const goCatalog = (id) => [200, { participantId: peer.id, datasets: [{ id, offers: [{ id: `${id}-offer` }] }] }];

test('a Go consumer asks the catalog first, then asks for access in one call that waits until READY', async () => {
  server = await fakeServer((method, path) => {
    if (method === 'POST' && path === '/management/simple/v1/catalog/query') return goCatalog('ds-1');
    if (method === 'POST' && path === '/management/simple/v1/access?wait=60s') {
      return [201, { id: 'a1', state: 'READY', agreementId: 'ag1', endpoint: 'http://dp/public', token: 'tok' }];
    }
    return null;
  });
  const consumer = { kind: 'go', url: server.url, key: 'Bearer bob-key' };
  const phases = [];
  const grant = await access(consumer, { peer }, 'ds-1', { onPhase: (p) => phases.push(p) });

  assert.deepEqual(phases, ['catalog', 'agreed', 'ready']);
  assert.ok(grant.catalogAt <= grant.agreedAt, 'the offer is found before the contract is agreed');
  assert.equal(grant.endpoint, 'http://dp/public');
  assert.equal(grant.authorization, 'Bearer tok');
  assert.equal(typeof grant.agreedAt, 'number');
  assert.ok(grant.catalogAt <= grant.agreedAt);
  // No polling: the catalog request and the access request are all.
  assert.equal(server.requests.length, 2);
  // The catalog request comes first, so the time to data counts it, as it
  // counts EDC's dataset request.
  assert.deepEqual(server.requests.slice(0, 2).map((r) => `${r.method} ${r.path}`),
    ['POST /management/simple/v1/catalog/query', 'POST /management/simple/v1/access?wait=60s']);
  const [query, request] = server.requests;
  for (const r of [query, request]) assert.equal(r.headers.authorization, 'Bearer bob-key');
  assert.deepEqual(query.body, {
    dataspace: 'catena-x', counterPartyId: peer.id, counterPartyAddress: peer.root,
    querySpec: { filterExpression: [{ operandLeft: 'https://w3id.org/edc/v0.0.1/ns/id', operator: '=', operandRight: 'ds-1' }] },
  });
  assert.deepEqual(request.body, { dataspace: 'catena-x', datasetId: 'ds-1', counterPartyId: peer.id, counterPartyAddress: peer.root });
});

test('a Go consumer refuses a dataset the catalog does not offer, and asks for no access', async () => {
  for (const answer of [[200, { datasets: [] }], goCatalog('another'), [200, { datasets: [{ id: 'ds-1', offers: [] }] }]]) {
    server = await fakeServer(() => answer);
    await assert.rejects(access({ kind: 'go', url: server.url, key: 'k' }, { peer }, 'ds-1'), /no offer in the catalog/);
    assert.ok(!server.requests.some((r) => r.path.endsWith('/access')));
    await server.close();
    server = null;
  }
});

test('a Go consumer stops on a failed access', async () => {
  server = await fakeServer((method, path) => (path.endsWith('/catalog/query')
    ? goCatalog('ds-1') : [201, { id: 'a1', state: 'FAILED', error: 'policy not met' }]));
  await assert.rejects(access({ kind: 'go', url: server.url, key: 'k' }, { peer }, 'ds-1'), /FAILED: policy not met/);
});

test('an EDC consumer negotiates through the EDR API, signs the offer as offered and never starts the transfer', async () => {
  const mgmt = '/management/v3';
  // The EDR is listed at the second query, as when the transfer starts a
  // moment after the agreement.
  const listings = [[], [{ '@id': 't1', transferProcessId: 't1', contractNegotiationId: 'n1', agreementId: 'ag1' }]];
  server = await fakeServer((method, path) => {
    if (method === 'POST' && path === `${mgmt}/edrs/request`) return [200, listings.shift() ?? []];
    return {
      [`POST ${mgmt}/catalog/dataset/request`]: [200, { '@context': edcProviderContexts, hasPolicy: { '@id': 'offer-1', permission: [] } }],
      [`POST ${mgmt}/edrs`]: [200, { '@id': 'n1' }],
      [`GET ${mgmt}/contractnegotiations/n1`]: [200, { state: 'FINALIZED', contractAgreementId: 'ag1' }],
      [`GET ${mgmt}/edrs/t1/dataaddress`]: [200, { endpoint: 'http://dp/public', authorization: 'jwt' }],
    }[`${method} ${path}`];
  });
  const consumer = { kind: 'edc', mgmt: `${server.url}${mgmt}` };
  const phases = [];
  const grant = await access(consumer, { peer }, 'ds-2', { onPhase: (p) => phases.push(p) });

  assert.deepEqual(phases, ['catalog', 'agreed', 'ready']);
  assert.deepEqual({ endpoint: grant.endpoint, authorization: grant.authorization }, { endpoint: 'http://dp/public', authorization: 'jwt' });
  const negotiation = server.requests.find((r) => r.method === 'POST' && r.path === `${mgmt}/edrs`);
  assert.equal(negotiation.body['@type'], 'ContractRequest');
  assert.equal(negotiation.body.counterPartyAddress, peer.base);
  // By DID: Tractus-X EDC signs its messages and its agreement as its DID.
  assert.equal(negotiation.body.counterPartyId, peer.did);
  assert.deepEqual(negotiation.body.policy['@context'], ['https://w3id.org/dspace/2025/1/odrl-profile.jsonld', ...edcProviderContexts.slice(1)]);
  assert.equal(negotiation.body.policy.target, 'ds-2');
  assert.equal(negotiation.body.policy.assigner, peer.did);
  const query = server.requests.find((r) => r.path.endsWith('/edrs/request'));
  assert.deepEqual(query.body.filterExpression, [{ operandLeft: 'contractNegotiationId', operator: '=', operandRight: 'n1' }]);
  assert.equal(server.requests.filter((r) => r.path.endsWith('/edrs/request')).length, 2);
  assert.ok(!server.requests.some((r) => r.path.includes('/transferprocesses') || r.path.endsWith('/contractnegotiations')),
    server.requests.map((r) => `${r.method} ${r.path}`).join(', '));
});

test('an EDC consumer refuses a dataset without an offer', async () => {
  server = await fakeServer(() => [200, { '@context': {} }]);
  await assert.rejects(access({ kind: 'edc', mgmt: server.url }, { peer }, 'ds-3'), /no offer/);
});

test('an EDC consumer stops at a negotiation the provider ended', async () => {
  const mgmt = '/management/v3';
  server = await fakeServer((method, path) => ({
    [`POST ${mgmt}/catalog/dataset/request`]: [200, { '@context': edcProviderContexts, hasPolicy: { '@id': 'offer-1' } }],
    [`POST ${mgmt}/edrs`]: [200, { '@id': 'n1' }],
    [`GET ${mgmt}/contractnegotiations/n1`]: [200, { state: 'TERMINATED', errorDetail: 'policy not equal' }],
  }[`${method} ${path}`]));
  await assert.rejects(access({ kind: 'edc', mgmt: `${server.url}${mgmt}` }, { peer }, 'ds-4'), /TERMINATED policy not equal/);
});

test('offerToSign sends a DSP 2025-1 offer back in the ODRL profile and the contexts it came in', () => {
  const fromGo = offerToSign({ '@id': 'o', assigner: 'did:web:wallets:alice' }, [dspContext], 'did:web:other', 'ds');
  assert.deepEqual(fromGo['@context'], ['https://w3id.org/dspace/2025/1/odrl-profile.jsonld']);
  assert.equal(fromGo.assigner, 'did:web:wallets:alice');
  const fromEDC = offerToSign({ '@id': 'o' }, edcProviderContexts, 'did:web:wallets:edc', 'ds');
  assert.deepEqual(fromEDC['@context'].slice(1), edcProviderContexts.slice(1));
  assert.equal(fromEDC.assigner, 'did:web:wallets:edc');
});

test('offerToSign keeps the ODRL context for partners before DSP 2025-1', () => {
  const signed = offerToSign({ '@id': 'o', assigner: 'X' }, { odrl: 'http://www.w3.org/ns/odrl/2/' }, 'BPN', 'ds');
  assert.equal(signed['@context'], 'http://www.w3.org/ns/odrl.jsonld');
  assert.equal(signed.assigner, 'X');
  assert.equal(signed.target, 'ds');
});

test('publishing at EDC creates the asset, both policies and a contract definition for that asset', async () => {
  server = await fakeServer(() => [200, {}]);
  await publish({ kind: 'edc', mgmt: server.url }, 'a');
  assert.deepEqual(server.requests.map((r) => r.path), ['/assets', '/policydefinitions', '/policydefinitions', '/contractdefinitions']);
  const definition = server.requests.at(-1).body;
  assert.equal(definition.accessPolicyId, 'a-access');
  assert.equal(definition.contractPolicyId, 'a-usage');
  assert.deepEqual(definition.assetsSelector.map((c) => [c.operator, c.operandRight]), [['=', 'a']]);
});

test('publishing at a Go connector puts the offer with its key', async () => {
  server = await fakeServer(() => [200, {}]);
  await publish({ kind: 'go', url: server.url, key: 'Bearer alice-key' }, 'a');
  assert.deepEqual(server.requests.map((r) => `${r.method} ${r.path}`), ['PUT /management/simple/v1/offers/a']);
  assert.equal(server.requests[0].headers.authorization, 'Bearer alice-key');
  assert.deepEqual(server.requests[0].body.dataspaces, ['catena-x']);
});

test('storeSTSSecret accepts a secret that is already there, and nothing else', async () => {
  let status = 409;
  server = await fakeServer(() => [status, {}]);
  await storeSTSSecret({ mgmt: server.url }, 's');
  status = 500;
  await assert.rejects(storeSTSSecret({ mgmt: server.url }, 's'), /500/);
  assert.equal(server.requests[0].body['@id'], 'sts-client-secret');
});
