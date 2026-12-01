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

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { arrange } from '../public/js/arrange.js';

const area = { width: 400, height: 300 };
const label = (spots, extra = {}) => ({ width: 80, height: 20, spots, ...extra });

test('a label takes its first spot when nothing is in the way', () => {
  assert.deepEqual(arrange([label([{ x: 100, y: 100 }, { x: 100, y: 140 }])], area), [0]);
});

test('a label moves to its next spot instead of covering one placed before it', () => {
  const first = label([{ x: 100, y: 100 }]);
  const second = label([{ x: 130, y: 105 }, { x: 130, y: 140 }]);
  assert.deepEqual(arrange([first, second], area), [0, 1]);
  // The order is the importance: the other way round, the first one moves.
  assert.deepEqual(arrange([second, label([{ x: 100, y: 100 }, { x: 100, y: 60 }])], area), [0, 1]);
});

test('labels keep a gap between them', () => {
  const beside = (x) => arrange([label([{ x: 100, y: 100 }]), label([{ x, y: 100 }])], area, { gap: 6 });
  assert.deepEqual(beside(183), [0, -1]);
  assert.deepEqual(beside(187), [0, 0]);
});

test('a label without a free spot is left out, unless it must show', () => {
  const first = label([{ x: 100, y: 100 }]);
  assert.deepEqual(arrange([first, label([{ x: 110, y: 100 }])], area), [0, -1]);
  assert.deepEqual(arrange([first, label([{ x: 110, y: 100 }], { must: true })], area), [0, 0]);
});

test('no label covers a taken rectangle or leaves the area', () => {
  const taken = [{ left: 60, right: 140, top: 90, bottom: 110 }];
  assert.deepEqual(arrange([label([{ x: 100, y: 100 }, { x: 100, y: 130 }])], area, { taken }), [1]);
  // Half outside on the left: the spot inside wins.
  assert.deepEqual(arrange([label([{ x: 10, y: 100 }, { x: 60, y: 100 }])], area), [1]);
  // A label that must show and fits nowhere inside still shows, at its first spot.
  assert.deepEqual(arrange([label([{ x: 10, y: 100 }, { x: 395, y: 100 }], { must: true })], area), [0]);
});
