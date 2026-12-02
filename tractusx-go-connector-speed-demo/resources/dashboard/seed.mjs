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

// Sets up the identities of the speed demo, once, after the IssuerService,
// the IdentityHub and BDRS have started (compose.yaml runs it as the seed
// job). The steps of deploy/alice-bob/seed.sh, for four participants in the
// one IdentityHub:
//
//  1. the issuer: its participant and DID, two attestations (the registered
//     holders, and the framework agreements in issuer-db.sql) and three
//     credential types (Membership, DataExchangeGovernance, Bpn);
//  2. a wallet per participant, registered at the issuer as a holder, which
//     then asks the issuer for the three credentials over DCP issuance;
//  3. the wallets' STS secrets into the Vault: the Go connectors read them
//     there, the dashboard hands the EDC runtimes theirs;
//  4. the BPNL -> DID entries in BDRS;
//  5. the EDC runtimes' settings into /edc-config.

import { chown, writeFile } from 'node:fs/promises';

import { dataPlaneKeys, edcSettings } from './lib/edcsettings.mjs';
import { call, ok, until } from './lib/http.mjs';
import { connectors, services, walletDID } from './lib/participants.mjs';
import { programs } from './lib/programs.mjs';

const env = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};
const issuerKey = { 'X-Api-Key': env('ISSUER_KEY') };
const walletKey = { 'X-Api-Key': env('WALLET_KEY') };
const bdrsKey = { 'X-Api-Key': env('BDRS_KEY') };
const vaultToken = env('VAULT_TOKEN');
const tuned = process.env.EDC_TUNED === 'true';
const configDir = process.env.EDC_CONFIG_DIR ?? '/edc-config';

async function waitFor(name, url, headers = {}) {
  process.stdout.write(`waiting for ${name}`);
  // An open port is not enough: Jetty answers 404 or 405 before the runtime
  // has registered its APIs, so wait for a 2xx from an authenticated call.
  await until(name, async () => (await ok(url, { headers })) || (process.stdout.write('.'), false), { interval: 2_000, limit: 300_000 });
  console.log(' up');
}

// participant creates and activates a participant context with a new P-256
// key and one service endpoint; it returns its STS client.
async function participant(identityAPI, key, { id, did, type, endpoint, roles }) {
  const created = await call('POST', `${identityAPI}/participants`, {
    headers: key,
    body: {
      active: true, did, participantContextId: id, roles,
      key: {
        keyGeneratorParams: { algorithm: 'Ec', curve: 'secp256r1' },
        keyId: `${did}#key-1`, type: 'JsonWebKey2020', privateKeyAlias: `${id}-key`,
      },
      serviceEndpoints: [{ id: `${did}#${type.toLowerCase()}`, type, serviceEndpoint: endpoint }],
    },
  });
  // Created participants are not always published at once.
  await call('POST', `${identityAPI}/participants/${id}/state?isActive=true`, { headers: key });
  return { clientId: created?.clientId ?? did, clientSecret: created?.clientSecret };
}

async function setUpIssuer() {
  console.log('the issuer');
  await participant(services.issuerIdentity, issuerKey, {
    id: 'issuer', did: services.issuerDID, type: 'IssuerService', endpoint: services.issuerIssuance, roles: ['admin'],
  });
  for (const [id, table] of [['holders', 'holders'], ['agreements', 'framework_agreements']]) {
    await call('POST', `${services.issuerAdmin}/attestations`, {
      headers: issuerKey,
      body: { id, attestationType: 'database', configuration: { dataSourceName: 'holder', tableName: table } },
    });
  }
  const definitions = [
    ['membership', 'MembershipCredential', ['holders'], 'holder_id', 'credentialSubject.holderIdentifier'],
    ['governance', 'DataExchangeGovernanceCredential', ['holders', 'agreements'], 'contract_version', 'credentialSubject.contractVersion'],
    ['bpn', 'BpnCredential', ['holders'], 'holder_id', 'credentialSubject.bpn'],
  ];
  for (const [id, credentialType, attestations, input, output] of definitions) {
    await call('POST', `${services.issuerAdmin}/credentialdefinitions`, {
      headers: issuerKey,
      body: {
        id, credentialType, format: 'VC1_0_JWT', attestations,
        jsonSchema: '{}', jsonSchemaUrl: `https://example.org/${id}.json`, validity: 31536000,
        mappings: [{ input: 'did', output: 'credentialSubject.id', required: true }, { input, output, required: true }],
      },
    });
  }
}

// setUpWallet gives one participant its wallet, credentials, Vault secret
// and BDRS entry, and returns its STS client.
async function setUpWallet({ name, bpn }) {
  const did = walletDID(name);
  console.log(`${name} (${bpn}, ${did})`);
  const sts = await participant(services.walletIdentity, walletKey, {
    id: name, did, type: 'CredentialService', endpoint: services.walletCredentials + name, roles: [],
  });
  // A Go connector reads it as vault:identities/<name>/wallet-secret under
  // its own prefix (vault.prefix in deploy/alice-bob/*.yaml).
  await call('POST', `${services.vault}/${name}/identities/${name}/wallet-secret`, {
    headers: { 'X-Vault-Token': vaultToken }, body: { data: { value: sts.clientSecret } },
  });
  await call('POST', `${services.issuerAdmin}/holders`, { headers: issuerKey, body: { did, holderId: bpn, name } });
  await call('POST', `${services.walletIdentity}/participants/${name}/credentials/request`, {
    headers: walletKey,
    body: {
      issuerDid: services.issuerDID, holderPid: `speed-demo-${name}`,
      credentials: [
        { id: 'membership', type: 'MembershipCredential', format: 'VC1_0_JWT' },
        { id: 'governance', type: 'DataExchangeGovernanceCredential', format: 'VC1_0_JWT' },
        { id: 'bpn', type: 'BpnCredential', format: 'VC1_0_JWT' },
      ],
    },
  });
  await call('POST', `${services.bdrsManagement}/bpn-directory`, { headers: bdrsKey, body: { bpn, did } });
  return { did, clientId: sts.clientId };
}

async function waitForCredentials(name) {
  process.stdout.write(`waiting for the credentials of ${name}`);
  await until(`credentials of ${name} (see: docker compose logs issuer)`, async () => {
    const held = await call('GET', `${services.walletIdentity}/participants/${name}/credentials`, { headers: walletKey });
    if ((held?.length ?? 0) >= 3) return true;
    process.stdout.write('.');
    return false;
  }, { interval: 2_000, limit: 120_000 });
  console.log(' issued');
}

async function writeEDCSettings(identities) {
  const keys = dataPlaneKeys();
  for (const name of ['provider', 'consumer']) {
    const { did, clientId } = identities[`edc-${name}`];
    // Holds the data plane's signing key: readable by its owner only, and
    // the owner is the user that runtime runs as.
    const file = `${configDir}/${name}.properties`;
    const { uid } = programs[`edc-${name}`];
    await writeFile(file, edcSettings({ name, did, clientId, keys, tuned }), { mode: 0o600 });
    await chown(file, uid, uid);
  }
  console.log(`EDC settings written to ${configDir}${tuned ? ' (state machines tuned to 10 ms)' : ''}`);
}

// earlierSetUp tells what an earlier run of this job left: 'none', a
// 'complete' dataspace (docker compose up on a running stack starts this job
// again), or a 'partial' one, when some services kept their data and others
// started empty.
async function earlierSetUp() {
  if (!(await ok(`${services.issuerIdentity}/participants/issuer`, { headers: issuerKey }))) return 'none';
  for (const name of Object.keys(connectors)) {
    const held = await call('GET', `${services.walletIdentity}/participants/${name}/credentials`, { headers: walletKey }).catch(() => null);
    const secret = await ok(`${services.vault}/${name}/identities/${name}/wallet-secret`, { headers: { 'X-Vault-Token': vaultToken } });
    if ((held?.length ?? 0) < 3 || !secret) return 'partial';
  }
  return 'complete';
}

async function setUpDataspace() {
  await setUpIssuer();
  const identities = {};
  for (const c of Object.values(connectors)) identities[c.name] = await setUpWallet(c);
  for (const name of Object.keys(connectors)) await waitForCredentials(name);
  return identities;
}

// The identities setUpWallet returned the first time: the STS client of a
// wallet is its DID.
function earlierIdentities() {
  return Object.fromEntries(Object.keys(connectors).map((name) => [name, { did: walletDID(name), clientId: walletDID(name) }]));
}

await waitFor('the IssuerService', `${services.issuerIdentity}/participants`, issuerKey);
await waitFor('the IdentityHub', `${services.walletIdentity}/participants`, walletKey);
await waitFor('BDRS', services.bdrsHealth);
const earlier = await earlierSetUp();
if (earlier === 'partial') {
  console.error('An earlier run left part of the dataspace behind. Start it afresh:\n'
    + '  docker compose -f deploy/speed-demo/compose.yaml down -v\n'
    + '  docker compose -f deploy/speed-demo/compose.yaml up --build');
  process.exit(1);
}
if (earlier === 'complete') console.log('the dataspace is set up already, by an earlier run');
await writeEDCSettings(earlier === 'complete' ? earlierIdentities() : await setUpDataspace());
console.log('identities ready: alice, bob, edc-provider and edc-consumer each hold a MembershipCredential, a DataExchangeGovernanceCredential and a BpnCredential');
