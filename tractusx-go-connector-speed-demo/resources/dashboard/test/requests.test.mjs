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
import { Readable } from 'node:stream';
import { test } from 'node:test';

import { raceOptions, readJSON } from '../lib/requests.mjs';

const request = (text) => Readable.from(text ? [Buffer.from(text)] : []);

test('the race takes the choices the page offers and nothing else', () => {
  assert.deepEqual(raceOptions({}), { flows: 3, sequential: false });
  assert.deepEqual(raceOptions({ flows: 5, sequential: true }), { flows: 5, sequential: true });
  for (const flows of [0, 2, 10, 1000, -1, 3.5, '3', null, [3]]) {
    assert.throws(() => raceOptions({ flows }), { status: 400 }, `flows ${JSON.stringify(flows)}`);
  }
  for (const sequential of ['true', 1, 'yes', {}, null]) {
    assert.throws(() => raceOptions({ sequential }), { status: 400 }, `sequential ${JSON.stringify(sequential)}`);
  }
});

test('readJSON takes a small JSON object only', async () => {
  assert.deepEqual(await readJSON(request('')), {});
  assert.deepEqual(await readJSON(request('{"flows":3}')), { flows: 3 });
  for (const text of ['null', '3', '"x"', '[1]', '{bad']) {
    await assert.rejects(readJSON(request(text)), { status: 400 }, text);
  }
  await assert.rejects(readJSON(request(`{"x":"${'a'.repeat(2000)}"}`)), { status: 413 });
});
