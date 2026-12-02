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

// What a captured call is, in words a person reads: which API of the
// receiver it went to, its path with the ids taken out (so that the same
// call of two flows reads the same), and the participant it is about.

import { namedBy, programs } from './programs.mjs';

// The APIs of the trust services, by port.
const apiOfPort = {
  18180: 'DID document', 18182: 'Token service (STS)', 18183: 'Credential service', 18185: 'Identity API',
  18190: 'DID document', 18193: 'Issuance', 18199: 'Revocation list',
  18271: 'BPN directory', 18272: 'BDRS management',
  28200: 'Secrets', 18090: 'Data source', 18091: 'Data source',
};
// A Tractus-X EDC runtime has a port per API: 1x191 to 1x194, and 1x291.
const edcAPIOfLastDigits = { 191: 'Health', 192: 'Control API', 193: 'Management API', 194: 'DSP', 291: 'Data plane' };

// A Go connector serves everything on one port: the path tells.
function goAPI(path) {
  if (path.startsWith('/management/')) return 'Management API';
  if (path.startsWith('/t/')) return 'DSP';
  if (path === '/healthz' || path.startsWith('/api/check/')) return 'Health';
  return 'Data plane';
}

// apiOf names the API of program `to` that a call to port and path uses.
export function apiOf(to, port, path) {
  const kind = programs[to]?.kind;
  if (kind === 'go') return goAPI(path);
  if (kind === 'edc') return edcAPIOfLastDigits[port % 1000] ?? 'API';
  return apiOfPort[port] ?? programs[to]?.label ?? 'API';
}

const isConnector = (name) => ['go', 'edc'].includes(programs[name]?.kind);

// planesOf says which half of a connector each end of a call is: its data
// plane serves the data and fetches it from the backend (or from the other
// connector's data plane); everything else is its control plane: the
// management API, the protocol, tokens, credentials and secrets. Null for
// an end that is no connector.
export function planesOf({ from, to, api }) {
  const toPlane = isConnector(to) ? (api === 'Data plane' ? 'data' : 'control') : null;
  const carriesData = toPlane === 'data' || Boolean(programs[to]?.dataOf);
  return { fromPlane: isConnector(from) ? (carriesData ? 'data' : 'control') : null, toPlane };
}

// isNoise tells the calls the page leaves out: health checks, the Vault
// client's own status calls, and the dashboard asking who is ready (it
// tags those itself, see http.mjs).
export function isNoise({ api, path, flow }) {
  return api === 'Health' || flow === 'probe' || path.startsWith('/v1/sys/');
}

const uuid = /(urn:uuid:)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
const dataset = /\b(demo|step-by-step)-[a-z0-9-]+/g;
// An id nobody reads: 24 or more characters without a slash (EDC's offer
// ids, the Go connector's access ids).
const opaque = /[A-Za-z0-9=_:%.~-]{24,}/g;
const vaultSecret = /^\/v1\/secret\/(data|metadata)\/.*/;

// templateOf is the path as documentation writes it: no query, and {id},
// {dataset} or {path} where this call had a value of its own.
export function templateOf(uri) {
  const path = uri.split('?')[0];
  if (vaultSecret.test(path)) return path.replace(vaultSecret, '/v1/secret/$1/{path}');
  return path.replace(uuid, '{id}').replace(dataset, '{dataset}').replace(opaque, '{id}');
}

const inPath = [/\/participants\/([a-z-]+)\//, /^\/([a-z-]+)\/did\.json$/, /^\/t\/([a-z-]+)\//];

// subjectOf is the participant a call is about, if it names one: the wallet
// asked for a presentation, the owner of a DID document, the tenant of a
// DSP address, or the audience of a token request. With the sender and the
// receiver it tells which pairing a call belongs to.
export function subjectOf(path, formBody = '') {
  for (const pattern of inPath) {
    const name = pattern.exec(path)?.[1];
    if (name && Object.hasOwn(programs, name)) return name;
  }
  const audience = new URLSearchParams(formBody).get('audience');
  return audience ? namedBy(audience) : null;
}

// issuerOf reads who issued the bearer token of an Authorization header:
// the caller, for the self-issued tokens of DSP and DCP. Only to name the
// caller on the page; nothing is verified here and the token is not kept.
export function issuerOf(authorization = '') {
  const payload = authorization.split(' ').at(-1).split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof claims.iss === 'string' ? claims.iss : null;
  } catch {
    return null;
  }
}
