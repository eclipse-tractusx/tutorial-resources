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

// The providers' backend: a plain HTTP server that holds their data, the
// way a company's own system would. A provider's connector fetches a
// dataset from here for a consumer with a contract; no connector is needed
// to put data in.
//
//   PUT /alice/brakes   stores a JSON document for Alice
//   GET /alice/brakes   gives it back; a name nothing was stored under
//                       gives Alice's standard parts list
//
// It listens on the loopback interface only, keeps everything in memory and
// has no access control: it stands for a system inside the provider's own
// network. Development only.

import { createServer } from 'node:http';

export const documentLimit = 64 * 1024;
const documentsKept = 200;

// partsOf is the data a provider has when nobody stored anything else: a
// parts list of about 1 KiB, the size of the small dataset of bench/archbench.
export function partsOf(owner) {
  const names = ['Brake caliper', 'Brake disc', 'Wheel hub', 'Control arm', 'Tie rod end', 'Ball joint', 'Shock absorber', 'Coil spring'];
  return {
    owner,
    catenaXId: 'urn:uuid:5f6a7b8c-1d2e-4f30-8a9b-0c1d2e3f4a5b',
    parts: names.map((name, index) => ({
      partNumber: `${owner.slice(0, 1).toUpperCase()}-${1001 + index}`, name, quantity: 40 * (index + 1), unit: 'pieces', material: 'steel', weightKg: 2 + index,
    })),
  };
}

async function bodyOf(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export class Backend {
  // owners: the names of the providers that have data here.
  constructor({ owners }) {
    this.owners = owners;
    this.documents = new Map(); // "/owner/name" → JSON text
  }

  // ownerOf is the provider a path belongs to: /alice/anything → alice.
  ownerOf(path) {
    const [, owner, name] = /^\/([a-z-]+)\/([A-Za-z0-9._-]+)$/.exec(path) ?? [];
    return name && this.owners.includes(owner) ? owner : null;
  }

  async handle(req, res) {
    const path = new URL(req.url, 'http://backend').pathname;
    const owner = this.ownerOf(path);
    const answer = (status, text = '') => {
      res.writeHead(status, text ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text) } : {});
      res.end(text);
    };
    if (!owner) return answer(404, JSON.stringify({ error: 'no such data' }));
    if (req.method === 'GET') return answer(200, this.documents.get(path) ?? JSON.stringify(partsOf(owner)));
    if (req.method !== 'PUT') return answer(405, JSON.stringify({ error: 'GET or PUT' }));
    const text = await bodyOf(req, documentLimit);
    if (text === null) return answer(413, JSON.stringify({ error: `at most ${documentLimit} bytes` }));
    try {
      JSON.parse(text);
    } catch {
      return answer(400, JSON.stringify({ error: 'the document must be JSON' }));
    }
    this.store(path, text);
    return answer(204);
  }

  store(path, text) {
    this.documents.delete(path);
    this.documents.set(path, text);
    // The oldest go first: a demo that runs for days stays small.
    for (const oldest of this.documents.keys()) {
      if (this.documents.size <= documentsKept) break;
      this.documents.delete(oldest);
    }
  }

  listen(url) {
    const { port, hostname } = new URL(url);
    return createServer((req, res) => {
      this.handle(req, res).catch(() => res.destroy());
    }).listen(Number(port), hostname);
  }
}
