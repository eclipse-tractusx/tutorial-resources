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

// The same numbers as the charts, as tables: for reading them out, for
// screen readers, and for copying into notes.

import { el, formatMs } from './dom.js';

export function table(caption, headers, rows) {
  if (rows.length === 0) return null;
  return el('table', { class: 'table' },
    el('caption', { text: caption }),
    el('thead', {}, el('tr', {}, ...headers.map((h) => el('th', { scope: 'col', text: h })))),
    el('tbody', {}, ...rows.map((cells) => el('tr', {}, ...cells.map((c, i) => (i === 0 ? el('th', { scope: 'row', text: c }) : el('td', { text: c })))))));
}

// raceTable: one row per pairing with the median of each phase.
export function raceTable(caption, pairings, resultOf) {
  const rows = pairings.map((p) => [p.label, resultOf(p.id)]).filter(([, r]) => r)
    .map(([label, r]) => [label, r.provision === undefined ? '–' : formatMs(r.provision), formatMs(r.catalog), formatMs(r.negotiation - r.catalog), formatMs(r.transfer), formatMs(r.total - r.negotiation - r.transfer), formatMs(r.total)]);
  return table(caption, ['Consumer → provider', 'Publishing the offer (not in the time to data)', 'Catalog request', 'Negotiation', 'Transfer start', 'Reading the data', 'Time to data'], rows);
}

// historyTable: the last live races, newest first.
export function historyTable(history, pairings) {
  const rows = history.map((race) => [
    new Date(race.at).toLocaleTimeString('en-GB'),
    `${race.flows}${race.sequential ? ', one at a time' : ''}`,
    ...pairings.map((p) => {
      const lane = race.lanes.find((l) => l.pairing === p.id);
      if (!lane) return '–';
      return lane.error ? 'failed' : formatMs(lane.total);
    }),
  ]);
  return table('Last races (time to data, median)', ['Time', 'Flows per pairing', ...pairings.map((p) => p.label)], rows);
}
