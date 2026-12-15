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

// The speed demo's dataspace: who takes part, where each one listens, and
// the four pairings the race measures. Every address is on localhost, as all
// containers share one network namespace (compose.yaml).

export const services = {
  issuerDID: 'did:web:localhost%3A18190:issuer',
  issuerIdentity: 'http://localhost:18195/api/identity/v1alpha',
  issuerAdmin: 'http://localhost:18196/api/issuer/v1alpha/participants/issuer',
  issuerIssuance: 'http://localhost:18193/api/issuance/v1alpha/participants/issuer',
  walletIdentity: 'http://localhost:18185/api/identity/v1alpha',
  walletSTS: 'http://localhost:18182/api/sts/token',
  walletCredentials: 'http://localhost:18183/api/credentials/v1/participants/',
  walletDIDHost: 'localhost%3A18180',
  bdrsHealth: 'http://localhost:18270/api/check/health',
  bdrsDirectory: 'http://localhost:18271/api/directory',
  bdrsManagement: 'http://localhost:18272/api/management',
  vault: 'http://127.0.0.1:28200/v1/secret/data',
  // Each provider's own backend, where its data lies (backend.mjs).
  backends: { alice: 'http://127.0.0.1:18090', 'edc-provider': 'http://127.0.0.1:18091' },
};

export const walletDID = (name) => `did:web:${services.walletDIDHost}:${name}`;

const goConnector = (name, label, role, bpn, port) => {
  const url = `http://localhost:${port}`;
  return {
    name, label, role, bpn, kind: 'go', url,
    key: `Bearer ${name}-key`,
    health: `${url}/healthz`,
    peer: { id: bpn, did: walletDID(name), root: `${url}/t/${name}`, base: `${url}/t/${name}/catena-x/2025-1` },
  };
};

const edcRuntime = (name, label, role, bpn, index) => {
  const protocol = `http://localhost:1${index}194/protocol`;
  return {
    name, label, role, bpn, kind: 'edc',
    mgmt: `http://localhost:1${index}193/management/v3`,
    protocol,
    health: `${protocol}/.well-known/dspace-version`,
    peer: { id: bpn, did: walletDID(name), root: protocol, base: `${protocol}/2025-1` },
  };
};

// The keys are the compose service names.
export const connectors = {
  alice: goConnector('alice', 'Alice', 'provider', 'BPNL000000000001', 8080),
  bob: goConnector('bob', 'Bob', 'consumer', 'BPNL000000000002', 9080),
  'edc-provider': edcRuntime('edc-provider', 'TX-EDC provider', 'provider', 'BPNL00000000E001', 1),
  'edc-consumer': edcRuntime('edc-consumer', 'TX-EDC consumer', 'consumer', 'BPNL00000000E002', 2),
};

export const kindName = { go: 'Go connector', edc: 'Tractus-X EDC' };

// The four pairings, consumer → provider. The same-vendor pairings are the
// baseline for the mixed ones.
export const pairings = [
  { id: 'go-go', consumer: 'bob', provider: 'alice' },
  { id: 'go-edc', consumer: 'bob', provider: 'edc-provider' },
  { id: 'edc-go', consumer: 'edc-consumer', provider: 'alice' },
  { id: 'edc-edc', consumer: 'edc-consumer', provider: 'edc-provider' },
].map((p) => ({
  ...p,
  label: `${kindName[connectors[p.consumer].kind]} → ${kindName[connectors[p.provider].kind]}`,
}));
