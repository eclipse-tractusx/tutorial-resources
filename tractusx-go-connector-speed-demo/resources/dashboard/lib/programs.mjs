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

// Every program of the demo that speaks HTTP: the ports it listens on and
// the user id compose.yaml runs it as. All of them share one network
// namespace and call each other on localhost, so the port tells who a call
// goes to and the user id of the calling socket tells who sent it
// (sockets.mjs). Keep the user ids in step with compose.yaml.

// What this demo's set-up means for a program's calls, said where the page
// shows the program: so that a missing line is not taken for a missing call.
const secretsInMemory = 'In this demo it keeps its secrets in memory, inside its own process (TX-EDC\'s InMemoryVault), so it makes no calls to the Vault. The dashboard hands it its wallet\'s secret once after each start, through the management API.';

const range = (first, count) => Array.from({ length: count }, (_, i) => first + i);

// Every company has an application of its own: the provider's puts data
// into the backend and publishes offers, the consumer's asks for data and
// reads it. This dashboard plays all four, so they have no port and no
// user id of their own; lib/calls.mjs tells from a call which one made it.
const playedHere = 'Played by this dashboard, which makes the calls of all four companies\' applications. A call is drawn from the application of the company it is made for.';
const application = (company, sub) => ({ label: `${programsLabel[company]} application`, sub, kind: 'app', note: playedHere, uid: null, ports: [], appOf: company });
const programsLabel = { alice: 'Alice\'s', bob: 'Bob\'s', 'edc-provider': 'TX-EDC provider\'s', 'edc-consumer': 'TX-EDC consumer\'s' };

// The user id the dashboard runs as (compose.yaml).
export const dashboardUID = 0;

// applicationOf names the application of a company (by its connector).
export const applicationOf = (company) => `${company}-app`;

// kind: 'go' and 'edc' are the connectors, 'trust' the services they share,
// 'store' where secrets and data lie, 'app' a company's application.
export const programs = {
  'alice-app': application('alice', 'publishes offers'),
  'bob-app': application('bob', 'asks for data and reads it'),
  'edc-provider-app': application('edc-provider', 'publishes offers'),
  'edc-consumer-app': application('edc-consumer', 'asks for data and reads it'),
  alice: { label: 'Alice', sub: 'Go connector · provider', kind: 'go', uid: 10001, ports: [8080] },
  bob: { label: 'Bob', sub: 'Go connector · consumer', kind: 'go', uid: 10002, ports: [9080] },
  'edc-provider': { label: 'TX-EDC provider', sub: 'Tractus-X EDC · provider', kind: 'edc', note: secretsInMemory, uid: 10011, ports: [...range(11191, 4), 11291] },
  'edc-consumer': { label: 'TX-EDC consumer', sub: 'Tractus-X EDC · consumer', kind: 'edc', note: secretsInMemory, uid: 10012, ports: [...range(12191, 4), 12291] },
  identityhub: { label: 'IdentityHub', sub: 'the wallets of all four', kind: 'trust', note: 'It serves each participant\'s DID document, issues their tokens and presents their credentials. To check a token it fetches the sender\'s DID document over HTTP, from itself too. It keeps its keys in memory, inside its own process.', uid: 10021, ports: range(18180, 10) },
  issuer: { label: 'IssuerService', sub: 'issues the Catena-X credentials', kind: 'trust', uid: 10022, ports: range(18190, 10) },
  bdrs: { label: 'BDRS', sub: 'finds the DID of a BPN', kind: 'trust', note: 'A connector downloads the whole directory and keeps it (the Go connector for 15 minutes), so most races make no call here. "Since the start" shows the calls there were.', uid: 10023, ports: range(18270, 10) },
  vault: { label: 'Vault', sub: 'keys and secrets', kind: 'store', note: 'The Go connectors keep their secrets here, each under a path of its own. The other programs of this demo keep theirs in memory.', uid: 100, ports: [28200] },
  // dataOf: the provider whose data a backend holds. Both run inside the
  // dashboard's process, each on a port of its own.
  'alice-backend': { label: 'Alice\'s backend', sub: 'her data, a plain HTTP server', kind: 'store', uid: null, ports: [18090], dataOf: 'alice' },
  'edc-provider-backend': { label: 'TX-EDC provider\'s backend', sub: 'its data, a plain HTTP server', kind: 'store', uid: null, ports: [18091], dataOf: 'edc-provider' },
};

const byPort = new Map(Object.entries(programs).flatMap(([name, program]) => program.ports.map((port) => [port, name])));
const byUID = new Map(Object.entries(programs).filter(([, program]) => program.uid !== null).map(([name, program]) => [program.uid, name]));

// listensOn names the program a call to port goes to, or null.
export const listensOn = (port) => byPort.get(port) ?? null;

// runsAs names the program whose sockets belong to the user id, or null.
export const runsAs = (uid) => byUID.get(uid) ?? null;

// namedBy finds the participant a DID or a path names: the last part of
// did:web:host:alice, or null when it is none of the demo's programs.
export function namedBy(did) {
  const name = String(did ?? '').split(':').at(-1);
  return Object.hasOwn(programs, name) ? name : null;
}
