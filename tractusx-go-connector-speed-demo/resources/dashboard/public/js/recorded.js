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

// There can be two recordings: TX-EDC on its default settings in recorded/,
// and TX-EDC tuned (EDC_TUNED=true) in recorded/tuned/. ?edc=tuned in the
// address picks the second.
const recordings = { default: 'recorded/', tuned: 'recorded/tuned/' };
export const wantedRecording = new URLSearchParams(location.search).get('edc') === 'tuned' ? 'tuned' : 'default';
export let recordedDir = recordings[wantedRecording];

// The recording's meta.json, or null while a server answers.
let recording = null;
let shown = wantedRecording;
const available = new Set();

export const isRecorded = () => recording !== null;
export const recordingMeta = () => recording;
// shownRecording is 'default' or 'tuned'; recordingsAvailable lists both
// when both were recorded.
export const shownRecording = () => shown;
export const recordingsAvailable = () => [...available];

const readMeta = async (dir) => {
  const res = await fetch(`${dir}meta.json`, { cache: 'no-store' }).catch(() => null);
  return res?.ok ? res.json().catch(() => null) : null;
};

export async function findRecording() {
  const metas = Object.fromEntries(await Promise.all(Object.entries(recordings).map(async ([name, dir]) => [name, await readMeta(dir)])));
  for (const [name, meta] of Object.entries(metas)) if (meta) available.add(name);
  // Asked for the tuned run and there is none: show the default one.
  shown = metas[wantedRecording] ? wantedRecording : 'default';
  recordedDir = recordings[shown];
  recording = metas[shown];
  return recording;
}

// dataURL is where a recording keeps what the server answers on path:
// /api/calls/totals?x=1 becomes recorded/calls-totals.json.
export function dataURL(path) {
  if (!recording) return path;
  return `${recordedDir}${path.replace(/^\/api\//, '').replace(/\?.*$/, '').replaceAll('/', '-')}.json`;
}

// callDetails reads one call's details. A recording keeps them all in one
// file, and only for one call of each kind (EDC polls the same address
// thousands of times), so a repeat shows the call it repeats.
let details = null;
export async function callDetails(id, query = '') {
  if (!recording) return fetch(`/api/calls/${encodeURIComponent(id)}${query}`, { cache: 'no-store' }).catch(() => null);
  details ??= fetch(`${recordedDir}details.json`).then((res) => res.json()).catch(() => ({}));
  const all = await details;
  const call = all[recording.sameAs?.[id] ?? id];
  return new Response(JSON.stringify(call ?? { reason: 'not recorded' }), { status: call ? 200 : 404 });
}

// runOf turns a recorded race into what js/replay.js plays.
export function runOf(race) {
  return { lanes: Object.fromEntries(race.lanes.map((lane) => [lane.pairing, lane])) };
}
