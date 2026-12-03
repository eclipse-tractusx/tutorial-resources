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

// Where the names and numbers of the dataspace view go, so that none
// covers another: every label lists the spots it could take, best first,
// and takes the first one that is free. No DOM here, so the tests run it
// in Node.

const overlap = (a, b, gap) => a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;

const rectAt = (spot, width, height) => ({
  left: spot.x - width / 2, right: spot.x + width / 2, top: spot.y - height / 2, bottom: spot.y + height / 2,
});

const inside = (rect, area) => rect.left >= 0 && rect.top >= 0 && rect.right <= area.width && rect.bottom <= area.height;

// arrange places labels in the order given, which is their order of
// importance. labels: [{width, height, spots: [{x, y}], must}], a spot being
// the label's centre; area: {width, height}; taken: rectangles no label may
// cover (the boxes of the programs). It returns, per label, the index of the
// spot it got, or -1 for a label that found none and is left out. A label
// that must show takes its first spot then, covered or not.
export function arrange(labels, area, { taken = [], gap = 4 } = {}) {
  const placed = [...taken];
  return labels.map(({ width, height, spots, must = false }) => {
    const rects = spots.map((spot) => rectAt(spot, width, height));
    let index = rects.findIndex((rect) => inside(rect, area) && !placed.some((other) => overlap(rect, other, gap)));
    if (index < 0 && must) index = Math.max(0, rects.findIndex((rect) => inside(rect, area)));
    if (index >= 0) placed.push(rects[index]);
    return index;
  });
}
