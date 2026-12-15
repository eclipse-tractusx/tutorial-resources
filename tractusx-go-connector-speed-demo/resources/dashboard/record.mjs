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

// Records a run from a live dashboard for the page to play back where no
// server runs (public/js/recorded.js): the last race with its calls and
// what each call sent and got back, the last cold start, the CPU and memory
// readings, and the step-by-step exchange as it stands.
//
//   node record.mjs --out public/recorded --machine "Apple M3, 8 cores, 24 GB; Docker Desktop with 8 CPUs and 8 GB"
//
// Record a run with EDC_TUNED=true into public/recorded/tuned: the page
// then offers both, TX-EDC on its default settings and tuned.
//
// Run a race, a cold start and the walkthrough on the dashboard first.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({
  options: {
    dashboard: { type: 'string', default: 'http://localhost:8800' },
    out: { type: 'string', default: 'public/recorded' },
    machine: { type: 'string' },
  },
});
if (!options.machine) throw new Error('say on which machine the run was recorded: --machine "..."');

async function read(path) {
  const res = await fetch(new URL(path, options.dashboard));
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

async function save(name, value) {
  const file = join(options.out, `${name}.json`);
  await mkdir(options.out, { recursive: true });
  await writeFile(file, JSON.stringify(value));
}

const state = await read('/api/state');
const [race] = state.history;
if (!race) throw new Error('the dashboard has no race yet: run one first');
if (!state.lastBoot) console.warn('no cold start yet: the recording has none');

// Only the last race and its calls: the page shows that one.
const raceNumber = Math.max(...(await read('/api/calls')).calls.map((call) => call.race));
const kept = (await read('/api/calls')).calls.filter((call) => call.race === raceNumber);

await save('state', { ...state, busy: null, history: [race] });
await save('walkthrough', await read('/api/walkthrough'));
await save('calls', { calls: kept });
await save('calls-totals', await read('/api/calls/totals'));
// One call of each kind keeps its details; the repeats (EDC polling the
// same address thousands of times) point at it in meta.sameAs.
const firstOfKind = new Map();
const sameAs = {};
const details = {};
for (const call of kept) {
  const kind = [call.lane, call.from, call.to, call.method, call.path, call.status].join(' ');
  const first = firstOfKind.get(kind);
  if (first === undefined) {
    firstOfKind.set(kind, call.id);
    details[call.id] = await read(`/api/calls/${call.id}`);
  } else {
    sameAs[call.id] = first;
  }
}

const recordedAt = new Date(race.at);
const pairingTimes = race.lanes.map((lane) => `${lane.pairing} ${Math.round(lane.total)} ms`).join(', ');
const setting = state.edcTuned ? 'TX-EDC tuned (EDC_TUNED=true: its state machines wait 10 ms)' : 'TX-EDC on its default settings (its state machines wait 1000 ms)';
await save('meta', {
  recordedAt: recordedAt.toISOString(),
  tuned: Boolean(state.edcTuned),
  date: recordedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  machine: options.machine,
  conditions: `Recorded on ${recordedAt.toISOString().slice(0, 10)} on ${options.machine}, over localhost, with real DCP through one IdentityHub and ${setting}: `
    + `${race.flows} flows per pairing, ${race.sequential ? 'one pairing at a time' : 'all pairings at once'}. `
    + 'Compare the ratios, not the absolute times.',
  race: pairingTimes,
  sameAs,
});
await save('details', details);
console.log(`recorded race ${raceNumber}: ${kept.length} calls, ${firstOfKind.size} with details; ${pairingTimes}`);
