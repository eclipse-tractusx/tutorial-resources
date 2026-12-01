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

// A recorded run. On a static host (the tutorial's website) no dashboard
// server answers, so the page reads a run that record.mjs saved from a
// live dashboard, out of recorded/ next to the page, and plays it back.

export const recordedDir = 'recorded/';

// The recording's meta.json, or null while a server answers.
let recording = null;

export const isRecorded = () => recording !== null;
export const recordingMeta = () => recording;

export async function findRecording() {
  const res = await fetch(`${recordedDir}meta.json`, { cache: 'no-store' }).catch(() => null);
  recording = res?.ok ? await res.json().catch(() => null) : null;
  return recording;
}

// dataURL is where a recording keeps what the server answers on path:
// /api/calls/totals?x=1 becomes recorded/calls/totals.json.
export function dataURL(path) {
  if (!recording) return path;
  return `${recordedDir}${path.replace(/^\/api\//, '').replace(/\?.*$/, '')}.json`;
}

// runOf turns a recorded race into what js/replay.js plays.
export function runOf(race) {
  return { lanes: Object.fromEntries(race.lanes.map((lane) => [lane.pairing, lane])) };
}
