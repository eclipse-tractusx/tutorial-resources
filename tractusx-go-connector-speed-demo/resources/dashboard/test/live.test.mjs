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

import { isReady, stillReady } from '../lib/live.mjs';
import { fakeServer } from './fake.mjs';

let server;
afterEach(async () => {
  await server?.close();
  server = null;
});

const edcAt = (url) => ({ kind: 'edc', health: `${url}/healthz`, mgmt: `${url}/management/v3` });
const answersAll = () => [200, []];

test('an EDC becomes ready once a management call works', async () => {
  server = await fakeServer(answersAll);
  assert.equal(await isReady(edcAt(server.url)), true);
  assert.deepEqual(server.requests.map((r) => r.path), ['/healthz', '/management/v3/assets/request']);
});

test('a ready EDC is asked for its health only, so its log stays quiet', async () => {
  server = await fakeServer(answersAll);
  assert.equal(await stillReady(edcAt(server.url)), true);
  assert.deepEqual(server.requests.map((r) => r.path), ['/healthz']);
});

test('a connector whose health fails is no longer ready', async () => {
  server = await fakeServer(() => [503, {}]);
  assert.equal(await stillReady(edcAt(server.url)), false);
});
