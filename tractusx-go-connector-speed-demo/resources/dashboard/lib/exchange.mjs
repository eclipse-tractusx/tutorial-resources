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

// One HTTP call as the walkthrough shows it: whatever the status, with a
// bounded read of the answer, and with every token taken out before the
// answer goes to the page.

import { tagged } from './http.mjs';

export const answerLimit = 64 * 1024;
export const hidden = '(hidden on the page)';

// exchange sends one request and returns status, Location, Link (the fast
// mode names its access there), the time it took and the answer's bytes (at
// most limit of them; cut says there were more).
export async function exchange({ method, url, headers = {}, body }, { limit = answerLimit, timeout = 30_000 } = {}) {
  const started = performance.now();
  const response = await fetch(url, {
    method,
    headers: tagged(body === undefined ? headers : { 'Content-Type': 'application/json', ...headers }),
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'manual',
    signal: AbortSignal.timeout(timeout),
  });
  const { bytes, cut } = await readAtMost(response, limit);
  return {
    status: response.status,
    location: response.headers.get('location'),
    link: response.headers.get('link'),
    ms: performance.now() - started,
    bytes,
    cut,
  };
}

async function readAtMost(response, limit) {
  if (!response.body) return { bytes: Buffer.alloc(0), cut: false };
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    chunks.push(chunk);
    size += chunk.byteLength;
    if (size > limit) {
      await response.body.cancel().catch(() => {});
      return { bytes: Buffer.concat(chunks).subarray(0, limit), cut: true };
    }
  }
  return { bytes: Buffer.concat(chunks), cut: false };
}

// The names under which the Simple Management API (and the DSP data address
// it may carry) hands out credentials.
const secretKeys = /^(token|authorization|refreshToken|.*\/refreshToken)$/i;
const secretProperty = /authorization|token/i;

// redact returns a copy of value with every credential replaced: fields named
// like one, and {name, value} endpoint properties whose name is one.
export function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value === null || typeof value !== 'object') return value;
  const copy = {};
  for (const [key, inner] of Object.entries(value)) {
    copy[key] = secretKeys.test(key) && typeof inner === 'string' ? hideSecret(inner) : redact(inner);
  }
  if (typeof value.name === 'string' && secretProperty.test(value.name) && typeof value.value === 'string') {
    copy.value = hideSecret(value.value);
  }
  return copy;
}

// hideSecret keeps the scheme, so the page still says it is a bearer token.
const hideSecret = (secret) => (/^Bearer\s/i.test(secret) ? `Bearer ${hidden}` : hidden);
