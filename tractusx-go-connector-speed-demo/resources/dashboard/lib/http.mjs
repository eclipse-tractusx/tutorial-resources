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

import { AsyncLocalStorage } from 'node:async_hooks';

// JSON calls with the standard fetch. Every call has a timeout, and a
// failed call says which request failed and what the other side answered.

export const pollEvery = 10; // ms, as bench/archbench polls

// The flow a call is made for: "go-go/0" for the first flow of a pairing,
// "publish:go-go/0" for publishing that flow's dataset, "probe" for asking who is ready. Every
// call made inside flow.run(tag, ...) carries it in a header, and the
// capture reads it there (calls.mjs): the connectors ignore the header.
export const flow = new AsyncLocalStorage();
export const flowHeader = 'x-speed-demo-flow';

// tagged adds the flow's header to the headers of a call, if there is one.
export function tagged(headers = {}) {
  const tag = flow.getStore();
  return tag ? { ...headers, [flowHeader]: tag } : headers;
}

export class CallError extends Error {
  constructor(method, url, status, body) {
    super(`${method} ${url}: ${status} ${String(body).slice(0, 300)}`);
    this.status = status;
  }
}

// call sends body as JSON and returns the parsed answer (or null when empty).
export async function call(method, url, { headers = {}, body, timeout = 30_000 } = {}) {
  const response = await fetch(url, {
    method,
    headers: tagged({ 'Content-Type': 'application/json', ...headers }),
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const text = await response.text();
  if (!response.ok) throw new CallError(method, url, response.status, text);
  return text ? JSON.parse(text) : null;
}

// ok tells whether url answers 2xx; any error counts as not ready.
export async function ok(url, init = {}) {
  try {
    const response = await fetch(url, { ...init, headers: tagged(init.headers), signal: AbortSignal.timeout(2_000) });
    await response.arrayBuffer();
    return response.ok;
  } catch {
    return false;
  }
}

// answers tells whether a server answers at url at all, with any status.
export async function answers(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2_000) });
    await response.arrayBuffer();
    return true;
  } catch {
    return false;
  }
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// until polls check every interval ms until it returns a truthy value, and
// returns that value; it throws after limit ms.
export async function until(what, check, { limit = 120_000, interval = pollEvery } = {}) {
  const deadline = Date.now() + limit;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > deadline) throw new Error(`${what}: timed out after ${limit / 1000} s`);
    await sleep(interval);
  }
}
