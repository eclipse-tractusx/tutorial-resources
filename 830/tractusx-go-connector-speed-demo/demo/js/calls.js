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

// The calls between the programs, as the page keeps them: the summaries the
// dashboard sends (lib/calls.mjs), and the ways the page groups them. No
// DOM here, so the tests run it in Node.

const callsKept = 12_000;

// CallBook holds every call the page was told about, by id. A call comes
// twice: when it is sent, and again with its status and time.
export class CallBook {
  constructor() {
    this.calls = new Map();
    this.listeners = new Set();
  }

  take(calls) {
    for (const call of calls) this.calls.set(call.id, call);
    // As many as the dashboard keeps; the oldest go first.
    for (const id of this.calls.keys()) {
      if (this.calls.size <= callsKept) break;
      this.calls.delete(id);
    }
    for (const listener of this.listeners) listener(calls);
  }

  onChange(listener) {
    this.listeners.add(listener);
  }

  all() {
    return [...this.calls.values()];
  }

  // lastRace is the number of the newest race that has calls, or 0.
  lastRace() {
    let last = 0;
    for (const call of this.calls.values()) last = Math.max(last, call.race);
    return last;
  }
}

// lost: a request that never got an answer (lib/calls.mjs gives it up
// after some seconds).
export const failed = (call) => Boolean(call.lost) || (call.status !== null && call.status >= 400);
const waiting = (call) => call.status === null && !call.lost;

// A line of the totals since the start stands for many calls (count says
// how many); a call of the last minutes stands for itself.
const isTotal = (call) => call.count !== undefined;
const weight = (call) => call.count ?? 1;
const failures = (call) => (isTotal(call) ? call.failedCount : Number(failed(call)));

// broughtData tells a call whose answer carried a provider's data: a read
// at a data plane or at a backend that was answered well.
export function broughtData(call) {
  if (call.method !== 'GET' || !(call.toPlane === 'data' || call.to.endsWith('-backend'))) return false;
  return isTotal(call) ? call.count > call.failedCount : call.status >= 200 && call.status <= 299;
}

// rowsOf folds the same call made several times (a state asked until it is
// reached) into one row: how often, how long in all, and whether every one
// was answered.
function rowsOf(calls) {
  const rows = new Map();
  for (const call of calls) {
    const key = `${call.method} ${call.path}`;
    const row = rows.get(key) ?? { method: call.method, path: call.path, count: 0, waiting: 0, failed: 0, lost: 0, ms: 0, lastID: call.id };
    row.count += weight(call);
    row.waiting += waiting(call) ? 1 : 0;
    row.failed += failures(call);
    row.lost += call.lost ? 1 : 0;
    row.ms += call.ms ?? 0;
    row.lastID = call.id;
    rows.set(key, row);
  }
  return [...rows.values()];
}

// sectionsOf groups calls as a reader follows them: one section per sender,
// receiver and API, in the order each was first used, with its rows.
export function sectionsOf(calls) {
  const sections = new Map();
  for (const call of calls) {
    const key = `${call.from}>${call.to}>${call.api}`;
    if (!sections.has(key)) sections.set(key, { from: call.from, to: call.to, api: call.api, calls: [] });
    sections.get(key).calls.push(call);
  }
  return [...sections.values()].map(({ calls: own, ...section }) => ({ ...section, requests: own.reduce((sum, call) => sum + weight(call), 0), rows: rowsOf(own) }));
}

// endsOf names the two ends of a call in the dataspace view, where a
// connector takes part with its control plane or with its data plane:
// "alice:data", and plainly "identityhub" for a program without planes.
export const endOf = (program, plane) => (plane ? `${program}:${plane}` : program);
export const endsOf = (call) => [endOf(call.from, call.fromPlane), endOf(call.to, call.toPlane)];
const programsOf = (call) => [call.from, call.to];

// linksOf counts the calls on each connection, sender to receiver. ends
// says what the two ends of a call are: the programs, or their planes.
export function linksOf(calls, ends = programsOf) {
  const links = new Map();
  for (const call of calls) {
    const [from, to] = ends(call);
    const key = `${from}>${to}`;
    const link = links.get(key) ?? { key, from, to, count: 0, failed: 0, ms: 0 };
    link.count += weight(call);
    link.failed += failures(call);
    link.ms += call.ms ?? 0;
    links.set(key, link);
  }
  return [...links.values()].sort((a, b) => b.count - a.count);
}

// totalsOf counts a list of calls: every request on the wire, and the
// different calls among them (a polled call counts once).
export function totalsOf(calls) {
  return { requests: calls.length, different: new Set(calls.map((c) => `${c.from}>${c.to} ${c.method} ${c.path}`)).size };
}

// medianIndex is the flow a finished lane shows: the one whose time to data
// is the lane's (lib/show.mjs takes the lane's numbers from it).
export function medianIndex(result) {
  const index = (result?.timings ?? []).findIndex((timing) => timing.total === result.total);
  return index < 0 ? null : index;
}

// The columns of the comparison: where a pairing's requests go.
export const destinations = [
  { key: 'app', label: 'From the application', test: (c) => c.from.endsWith('-app') },
  { key: 'dsp', label: 'Connector to connector', test: (c) => c.api === 'DSP' },
  { key: 'identityhub', label: 'To the IdentityHub', test: (c) => c.to === 'identityhub' },
  { key: 'issuer', label: 'To the IssuerService', test: (c) => c.to === 'issuer' },
  { key: 'bdrs', label: 'To BDRS', test: (c) => c.to === 'bdrs' },
  { key: 'vault', label: 'To the Vault', test: (c) => c.to === 'vault' },
  { key: 'backend', label: 'To the backend', test: (c) => c.to.endsWith('-backend') },
];

// comparison counts, for each pairing, the requests of one flow on average
// and where they went.
export function comparison(calls, pairings) {
  return pairings.map((pairing) => {
    const own = calls.filter((c) => c.lane === pairing.id);
    const flows = Math.max(1, new Set(own.map((c) => c.flow)).size);
    const perFlow = (list) => Math.round(list.length / flows);
    return {
      id: pairing.id,
      label: pairing.label,
      requests: perFlow(own),
      different: totalsOf(own.filter((c) => c.flow === own[0]?.flow)).different,
      to: Object.fromEntries(destinations.map((d) => [d.key, perFlow(own.filter(d.test))])),
    };
  });
}
