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

// How the dashboard drives each connector, the way bench/archbench/drivers.go
// does: the Go connector through its Simple Management API, Tractus-X EDC
// through Management API v3, with the Catena-X policies of
// startTractusXWorld. Keep the two in step, with two differences. An EDC
// consumer here uses Tractus-X's EDR API (POST /edrs), which starts the
// transfer by itself, where archbench starts it with POST /transferprocesses
// and waits until it is STARTED. And an EDC provider here publishes each
// dataset on its own (asset, two policies, a contract definition for that
// asset), so that publishing one dataset can be timed; archbench publishes
// a round of assets under one contract definition.
//
// Both consumers start with a catalog request for the dataset (EDC's dataset
// request, the Go connector's catalog query), and the time to data counts
// it.

import { call, pollEvery, sleep, tagged, until } from './http.mjs';
import { services } from './participants.mjs';

export const simpleAPI = '/management/simple/v1';
const edcProtocol = 'dataspace-protocol-http:2025-1';
const odrlContext = 'http://www.w3.org/ns/odrl.jsonld';
const dspContext = 'https://w3id.org/dspace/2025/1/context.jsonld';
const dspODRLProfile = 'https://w3id.org/dspace/2025/1/odrl-profile.jsonld';
// How long a negotiation may take to reach its state, in milliseconds.
const stateLimit = 60_000;
const cxPolicy = 'https://w3id.org/catenax/2025/9/policy/';
// edcID is the asset id as EDC's QuerySpec names it; the Go connector
// understands it too (internal/controlplane/discovery/catalogquery).
const edcID = 'https://w3id.org/edc/v0.0.1/ns/id';
export const edcContext = { '@vocab': 'https://w3id.org/edc/v0.0.1/ns/', odrl: 'http://www.w3.org/ns/odrl/2/' };

// A Catena-X constraint as Simple Management API clients write it.
const cxc = (leftOperand, operator, rightOperand) => ({ leftOperand, operator, rightOperand });
// The same as Tractus-X EDC's policy definitions take it: full IRIs.
const txConstraint = (left, op, rightOperand) => ({
  leftOperand: { '@id': cxPolicy + left }, operator: { '@id': `odrl:${op}` }, rightOperand,
});

const goAccess = { permission: [{ action: 'access', constraint: [cxc('Membership', 'eq', 'active')] }] };
const goUsage = {
  permission: [{
    action: 'use',
    constraint: [cxc('FrameworkAgreement', 'eq', 'DataExchangeGovernance:1.0'), cxc('UsagePurpose', 'isAnyOf', ['cx.core.industrycore:1'])],
  }],
};
const edcAccess = {
  permission: [{ action: { '@id': `${cxPolicy}access` }, constraint: { and: [txConstraint('Membership', 'eq', 'active')] } }],
};
const edcUsage = {
  permission: [{
    action: 'use',
    constraint: { and: [txConstraint('FrameworkAgreement', 'eq', 'DataExchangeGovernance:1.0'), txConstraint('UsagePurpose', 'isAnyOf', 'cx.core.industrycore:1')] },
  }],
};

// dataOf is where a provider's data lies in its backend: its standard
// parts list, about 1 KiB, unless a document was stored under that name.
export const dataOf = (provider, name = 'parts') => `${services.backends[provider]}/${provider}/${name}`;

// publish offers the dataset id at a provider, reading the provider's parts
// list from its backend: everything a provider does until a partner can
// find the dataset in its catalog.
export async function publish(provider, id) {
  if (provider.kind === 'go') return publishGo(provider, id);
  return publishEDC(provider, id);
}

// goOffer is the Simple Management API offer of dataset id, with the
// address of its data in the provider's backend; the race and the
// step-by-step walkthrough publish the same one.
export const goOffer = (id, source) => ({
  title: id, dataspaces: ['catena-x'], access: goAccess, usage: goUsage, source: { type: 'http', baseUrl: source },
});

// goAccessRequest asks a Go consumer for dataset at the provider peer.
export const goAccessRequest = (peer, dataset) => ({
  dataspace: 'catena-x', datasetId: dataset, counterPartyId: peer.id, counterPartyAddress: peer.root,
});

async function publishGo(provider, id) {
  const headers = { Authorization: provider.key };
  await call('PUT', `${provider.url}${simpleAPI}/offers/${id}`, { headers, body: goOffer(id, dataOf(provider.name)) });
}

// At EDC a dataset is an asset, an access and a usage policy, and a
// contract definition that joins them. The definition selects this asset
// only, so the asset has one offer however many races ran before.
async function publishEDC(provider, id) {
  await call('POST', `${provider.mgmt}/assets`, {
    body: { '@context': edcContext, '@id': id, properties: { name: id }, dataAddress: { type: 'HttpData', baseUrl: dataOf(provider.name) } },
  });
  for (const [policyID, policy] of [[`${id}-access`, edcAccess], [`${id}-usage`, edcUsage]]) {
    await call('POST', `${provider.mgmt}/policydefinitions`, {
      body: { '@context': edcContext, '@id': policyID, policy: { '@context': odrlContext, '@type': 'Set', ...policy } },
    });
  }
  await call('POST', `${provider.mgmt}/contractdefinitions`, {
    body: {
      '@context': edcContext, '@id': `${id}-offer`, accessPolicyId: `${id}-access`, contractPolicyId: `${id}-usage`,
      assetsSelector: [{ '@type': 'Criterion', operandLeft: edcID, operator: '=', operandRight: id }],
    },
  });
}

// access negotiates a contract for dataset at provider and gets the data
// address of its pull transfer. onPhase(name) reports each step as it happens: "catalog" once
// the provider's catalog has the offer, "agreed" once the contract is agreed,
// "ready" once the data address is known. It returns the data address and
// when the catalog answered and the contract was agreed.
export async function access(consumer, provider, dataset, { onPhase = () => {}, now = performance.now.bind(performance) } = {}) {
  if (consumer.kind === 'go') return accessGo(consumer, provider.peer, dataset, onPhase, now);
  return accessEDC(consumer, provider.peer, dataset, onPhase, now);
}

// goCatalogQuery asks the provider peer's catalog for dataset alone: the
// QuerySpec goes to the provider in the DSP filter, so the answer stays one
// dataset however many earlier races published.
export const goCatalogQuery = (peer, dataset) => ({
  dataspace: 'catena-x', counterPartyId: peer.id, counterPartyAddress: peer.root,
  querySpec: { filterExpression: [{ operandLeft: edcID, operator: '=', operandRight: dataset }] },
});

// accessGo starts with the catalog request, as accessEDC does, so the time
// to data of both consumers includes it. POST /access reads the dataset
// from the provider's catalog again itself: the client's request is the one
// an application makes to find the offer.
//
// The request asks the connector to answer once the access is ready
// (?wait=), so there is no polling: one call instead of one every pollEvery.
// The answer cannot tell when the contract was agreed, so "agreed" is
// reported with "ready".
async function accessGo(consumer, peer, dataset, onPhase, now) {
  const headers = { Authorization: consumer.key };
  const catalog = await call('POST', `${consumer.url}${simpleAPI}/catalog/query`, { headers, body: goCatalogQuery(peer, dataset) });
  const found = (catalog?.datasets ?? []).find((d) => d.id === dataset);
  if (!found?.offers?.length) throw new Error(`dataset ${dataset} has no offer in the catalog`);
  const catalogAt = now();
  onPhase('catalog');
  const a = await call('POST', `${consumer.url}${simpleAPI}/access?wait=${goAccessWait}`,
    { headers, body: goAccessRequest(peer, dataset), timeout: goAccessWaitMs + 5_000 });
  if (a.state !== 'READY') throw new Error(`access ${a.state}: ${a.error ?? 'not ready after ' + goAccessWait}`);
  const agreedAt = now();
  onPhase('agreed');
  onPhase('ready');
  return { endpoint: a.endpoint, authorization: a.authorization || `Bearer ${a.token}`, catalogAt, agreedAt };
}

// goAccessWait is how long a Go consumer may take to make an access ready,
// as waitState gives an EDC negotiation a minute.
const goAccessWaitMs = 60_000;
const goAccessWait = `${goAccessWaitMs / 1000}s`;

// waitState polls url until its state is want. It gives up after a minute:
// a negotiation the provider could not answer stays REQUESTED for good, and
// the race must end.
function waitState(what, url, want) {
  return until(`${what} to be ${want}`, async () => {
    const got = await call('GET', url);
    if (got.state === 'TERMINATED') throw new Error(`${what}: TERMINATED ${got.errorDetail ?? ''}`);
    return got.state === want ? got : null;
  }, { limit: stateLimit });
}

// An EDC consumer names the provider by its DID, a Go consumer by its BPN.
// In DSP 2025-1 Tractus-X EDC is its DID: it writes the DID into the
// agreement and signs its messages as the DID, and the consumer refuses a
// counter-party whose identity is not the one the request named.
async function accessEDC(consumer, peer, dataset, onPhase, now) {
  const counterParty = { counterPartyAddress: peer.base, counterPartyId: peer.did, protocol: edcProtocol };
  const ds = await call('POST', `${consumer.mgmt}/catalog/dataset/request`, {
    body: { '@context': edcContext, '@type': 'DatasetRequest', '@id': dataset, ...counterParty },
  });
  const offers = [ds?.hasPolicy ?? []].flat();
  if (offers.length === 0) throw new Error(`dataset ${dataset} has no offer`);
  const catalogAt = now();
  onPhase('catalog');
  // Tractus-X's EDR API: the connector starts the pull transfer itself once
  // the agreement is final, so the client neither starts the transfer nor
  // waits for it to start; it waits for the EDR to be listed.
  const negotiation = await call('POST', `${consumer.mgmt}/edrs`, {
    body: { '@context': edcContext, '@type': 'ContractRequest', ...counterParty, policy: offerToSign(offers[0], ds['@context'], peer.did, dataset) },
  });
  const negotiationID = negotiation['@id'];
  await waitState(`negotiation ${negotiationID}`, `${consumer.mgmt}/contractnegotiations/${negotiationID}`, 'FINALIZED');
  const agreedAt = now();
  onPhase('agreed');

  const entry = await until(`EDR of negotiation ${negotiationID}`, () => listedEDR(consumer, negotiationID), { limit: 30_000 });
  const edr = await call('GET', `${consumer.mgmt}/edrs/${entry.transferProcessId ?? entry['@id']}/dataaddress`);
  onPhase('ready');
  return { endpoint: edr.endpoint, authorization: edr.authorization, catalogAt, agreedAt };
}

// listedEDR returns the EDR entry of the negotiation's transfer, or null
// while the connector has not stored one yet.
async function listedEDR(consumer, negotiationID) {
  const entries = await call('POST', `${consumer.mgmt}/edrs/request`, {
    body: {
      '@context': edcContext, '@type': 'QuerySpec',
      filterExpression: [{ operandLeft: 'contractNegotiationId', operator: '=', operandRight: negotiationID }],
    },
  });
  return [entries ?? []].flat()[0] ?? null;
}

// offerToSign turns a catalog offer into the policy of a contract request.
// EDC compares the agreement with the offer term by term, so the offer goes
// back in the vocabulary it came in. From a DSP 2025-1 partner that is the
// DSP ODRL profile (the management API does not read the DSP context
// itself) plus the other contexts of the answer: Tractus-X EDC shortens the
// Catena-X terms ("FrameworkAgreement") with its policy context, and without
// that context they would come back as other terms. It names the provider
// as assigner and the dataset as target.
export function offerToSign(offer, catalogContext, providerID, dataset) {
  const signed = { ...offer, '@context': odrlContext };
  const came = [catalogContext ?? []].flat();
  if (came.includes(dspContext)) {
    signed['@context'] = [dspODRLProfile, ...came.filter((context) => context !== dspContext)];
  }
  signed.assigner ??= providerID;
  signed.target = dataset;
  return signed;
}

// firstByte reads the data once from the provider's data plane.
export async function firstByte({ endpoint, authorization }) {
  const response = await fetch(endpoint, { headers: tagged({ Authorization: authorization }), signal: AbortSignal.timeout(30_000) });
  const body = await response.arrayBuffer();
  if (!response.ok) throw new Error(`data request: ${response.status} ${Buffer.from(body).toString().slice(0, 200)}`);
  return body.byteLength;
}

// storeSTSSecret hands an EDC runtime its STS client secret, which it reads
// from its own (in-memory) vault under sts-client-secret.
export async function storeSTSSecret(edc, secret) {
  try {
    await call('POST', `${edc.mgmt}/secrets`, { body: { '@context': edcContext, '@type': 'Secret', '@id': 'sts-client-secret', value: secret } });
  } catch (err) {
    if (err.status !== 409) throw err; // already there since the runtime started
  }
}
