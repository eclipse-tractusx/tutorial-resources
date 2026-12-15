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

// What the page shows when the dataspace is not running: numbers measured
// before, copied from the reports named in `source`, played back in real
// time. Change a number here only together with its report.

// The race was measured on this demo's own dataspace: Tractus-X EDC and
// real DCP. The footprint comes from an older run against upstream EDC 0.17
// with mock identity, so its bars name that side "EDC 0.17".
export const replayKindName = { go: 'Go connector', edc: 'Tractus-X EDC' };
export const footprintKindName = { go: 'Go connector', edc: 'EDC 0.17' };

// Per pairing, the flow with the median time to data, in milliseconds, as
// the live race shows it: provision is publishing the dataset (not part of
// total), catalog and negotiation count from the request, total ends with
// the data read.
export const races = {
  default: {
    title: 'The speed demo\'s dataspace, TX-EDC with its default settings',
    source: 'bench/results-2026-11-20-speed-demo.md',
    conditions: 'Measured on 2026-11-20 on one Apple silicon laptop, busy with other work, over localhost: '
      + 'this demo\'s stack with Tractus-X EDC, real DCP through one IdentityHub, and TX-EDC\'s default settings; '
      + '5 flows per pairing, one pairing at a time, a new dataset for each flow. '
      + 'Compare the ratios, not the absolute numbers. '
      + 'A time to data counts the consumer\'s catalog request, the contract, the transfer and the data read; '
      + 'publishing the offer is counted apart.',
    lanes: {
      'go-go': { provision: 2.2, catalog: 13, negotiation: 54, transfer: 25, total: 83 },
      'go-edc': { provision: 27, catalog: 55, negotiation: 2159, transfer: 868, total: 3032 },
      'edc-go': { provision: 4.7, catalog: 28, negotiation: 3825, transfer: 1215, total: 5047 },
      'edc-edc': { provision: 18, catalog: 57, negotiation: 4325, transfer: 2716, total: 7060 },
    },
  },
};

// Per kind: two processes (a consumer and a provider), after the run.
export const footprint = {
  source: 'docs/from-edc/benchmarks.md',
  conditions: 'Measured on 2026-11-07 on one 4-vCPU Linux machine: the Go connector (go-embedded) '
    + 'against upstream EDC 0.17 with its default settings, mock identity, in-memory stores, '
    + 'two processes each.',
  go: { startMs: 22, memoryMiB: 32, cpuPerFlowMs: 5.7 },
  edc: { startMs: 2130, memoryMiB: 952, cpuPerFlowMs: 1270 },
};

// playRace drives `lanes` the way the live event stream does, from the
// measured medians: together, or one pairing after the other.
export function playRace({ lanes, pairings, run, sequential, onDone }) {
  const timers = [];
  let offset = 0;
  let longest = 0;
  for (const pairing of pairings) {
    const measured = run.lanes[pairing.id];
    const at = (ms, task) => timers.push(setTimeout(task, offset + ms));
    at(0, () => lanes.flowStarted(pairing.id, 0, measured.provision));
    at(measured.catalog, () => lanes.phase(pairing.id, 'catalog', measured.catalog));
    at(measured.negotiation, () => lanes.phase(pairing.id, 'agreed', measured.negotiation));
    at(measured.negotiation + measured.transfer, () => lanes.phase(pairing.id, 'ready', measured.negotiation + measured.transfer));
    at(measured.total, () => {
      lanes.phase(pairing.id, 'firstByte', measured.total);
      lanes.laneDone(pairing.id, measured);
    });
    longest = Math.max(longest, offset + measured.total);
    if (sequential) offset += measured.total + 400;
  }
  timers.push(setTimeout(onDone, longest + 50));
  return () => timers.forEach(clearTimeout);
}

// playBoot ticks two start-ups, one per kind, until their measured time.
export function playBoot({ bars, onDone }) {
  const started = performance.now();
  const rows = ['go', 'edc'].map((kind) => ({
    key: kind,
    kind,
    label: footprintKindName[kind],
    sub: 'consumer and provider, until ready',
    startedAt: started,
    finalMs: footprint[kind].startMs,
  }));
  bars.play(rows, onDone);
}
