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

// CPU and memory: a card per connector with its numbers now and the last
// two minutes as sparklines, memory of all four on one axis, and the CPU
// time each one spent in the last race. In replay the measured footprint
// of the benchmark instead. Below, what that footprint costs in a year.

import { Bars } from './bars.js';
import { el, formatMiB, formatMs, formatPercent, svg } from './dom.js';
import { footprint, footprintKindName } from './replay.js';
import { Savings, averageByKind } from './savings.js';

const kept = 120;

export class Resources {
  constructor(root) {
    this.root = root;
    this.samples = {};
    this.latest = {};
    this.raceStart = null;
  }

  configure(setup) {
    this.setup = setup;
    this.cards = new Map();
    const memoryRoot = el('div', { class: 'bars' });
    const cpuRoot = el('div', { class: 'bars' });
    this.memoryTitle = el('h3', {});
    this.cpuTitle = el('h3', {});
    this.memory = new Bars(memoryRoot, { format: formatMiB });
    this.cpu = new Bars(cpuRoot, { format: formatMs, empty: 'Start a race to see the CPU time each connector spends on it.' });
    this.savings = new Savings();
    const cards = Object.values(setup.connectors).map((connector) => this.card(connector));
    this.root.replaceChildren(
      el('div', { class: 'resources__cards' }, ...cards),
      el('div', { class: 'tx-card resources__summary' }, this.memoryTitle, memoryRoot, this.cpuTitle, cpuRoot),
      this.savings.node);
  }

  card(connector) {
    const metric = (label) => {
      const value = el('strong', { class: 'metric__value', text: '–' });
      const line = svg('polyline', { class: 'spark__line', points: '' });
      const node = el('div', { class: 'metric' },
        el('span', { class: 'metric__label tx-muted', text: label }), value,
        svg('svg', { class: 'spark', viewBox: '0 0 120 36', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, line));
      return { node, value, line };
    };
    const cpu = metric('CPU');
    const memory = metric('Memory');
    const node = el('article', { class: `tx-card res-card res-card--${connector.kind}` },
      el('header', { class: 'res-card__head' },
        el('span', { class: `dot dot--${connector.kind}`, 'aria-hidden': 'true' }),
        el('strong', { text: connector.label }),
        el('span', { class: 'tx-muted', text: this.setup.kindName[connector.kind] })),
      el('div', { class: 'res-card__metrics' }, cpu.node, memory.node));
    this.cards.set(connector.name, { cpu, memory });
    return node;
  }

  // live shows Docker's readings; samples are the ones the server kept.
  live(samples = {}) {
    this.mode = 'live';
    this.memoryTitle.textContent = 'Memory now';
    this.cpuTitle.textContent = 'CPU time spent in the last race';
    this.cpu.clear();
    this.memory.clear();
    for (const [name, list] of Object.entries(samples)) {
      this.samples[name] = list.map((s) => ({ cpu: s.cpu, memoryMiB: s.memoryMiB }));
      const last = list.at(-1);
      if (last) this.latest[name] = { cpu: last.cpu, memoryMiB: last.memoryMiB, cpuSeconds: last.cpuNs / 1e9 };
    }
    this.draw();
  }

  replay() {
    this.mode = 'replay';
    const kinds = ['go', 'edc'];
    this.memoryTitle.textContent = 'Memory of two processes, measured';
    this.memory.set(kinds.map((kind) => ({ key: kind, kind, label: footprintKindName[kind], sub: 'consumer and provider', value: footprint[kind].memoryMiB })));
    this.cpuTitle.textContent = 'CPU time per flow, measured';
    this.cpu.set(kinds.map((kind) => ({ key: kind, kind, label: footprintKindName[kind], sub: 'negotiation and transfer', value: footprint[kind].cpuPerFlowMs })));
    for (const card of this.cards.values()) {
      for (const metric of [card.cpu, card.memory]) {
        metric.value.textContent = '–';
        metric.line.setAttribute('points', '');
      }
    }
    // The benchmark measured memory, not idle CPU: count memory alone.
    this.savings.set({
      go: { memoryMiB: footprint.go.memoryMiB, cpuCores: 0 },
      edc: { memoryMiB: footprint.edc.memoryMiB, cpuCores: 0 },
    }, 'From the measured memory of the benchmark, CPU left out.');
  }

  // stats takes one reading per connector: {cpu, memoryMiB, cpuSeconds} or null.
  stats(readings) {
    for (const [name, reading] of Object.entries(readings)) {
      if (!reading) continue;
      this.latest[name] = reading;
      const list = (this.samples[name] ??= []);
      list.push({ cpu: reading.cpu, memoryMiB: reading.memoryMiB });
      if (list.length > kept) list.shift();
    }
    if (this.waitingForRaceEnd) this.closeRace();
    if (this.mode === 'live') this.draw();
  }

  raceStarted() {
    this.raceStart = Object.fromEntries(Object.entries(this.latest).map(([name, r]) => [name, r.cpuSeconds]));
    this.waitingForRaceEnd = false;
  }

  // raceFinished waits for the next reading, so the last second counts.
  raceFinished() {
    if (this.raceStart) this.waitingForRaceEnd = true;
  }

  closeRace() {
    this.waitingForRaceEnd = false;
    const rows = Object.values(this.setup.connectors)
      .filter((c) => this.raceStart[c.name] !== undefined && this.latest[c.name])
      .map((c) => ({ key: c.name, kind: c.kind, label: c.label, sub: this.setup.kindName[c.kind], value: (this.latest[c.name].cpuSeconds - this.raceStart[c.name]) * 1000 }));
    this.raceStart = null;
    this.cpu.set(rows);
  }

  draw() {
    const rows = [];
    for (const connector of Object.values(this.setup.connectors)) {
      const card = this.cards.get(connector.name);
      const reading = this.latest[connector.name];
      const list = this.samples[connector.name] ?? [];
      card.cpu.value.textContent = reading ? formatPercent(reading.cpu) : '–';
      card.memory.value.textContent = reading ? formatMiB(reading.memoryMiB) : '–';
      card.cpu.line.setAttribute('points', sparkPoints(list.map((s) => s.cpu), 5));
      card.memory.line.setAttribute('points', sparkPoints(list.map((s) => s.memoryMiB), 16));
      if (reading) rows.push({ key: connector.name, kind: connector.kind, label: connector.label, sub: this.setup.kindName[connector.kind], value: reading.memoryMiB });
    }
    // update, not set: the bars keep their elements and glide to new values.
    if (rows.length) rows.forEach((row) => this.memory.update(row.key, row));
    else this.memory.clear('Docker reports nothing yet: the dashboard needs the Docker socket (README.md).');
    this.savings.set(averageByKind(this.setup.connectors, this.samples), 'From the average CPU and memory of these containers over the last two minutes, races included.');
  }
}

// sparkPoints scales values to the 120 × 36 box, from 0 up to their maximum
// (at least floor, so an idle connector draws a flat line, not noise).
export function sparkPoints(values, floor) {
  if (values.length < 2) return '';
  const top = Math.max(floor, ...values);
  const step = 120 / (kept - 1);
  const start = 120 - step * (values.length - 1);
  return values.map((v, i) => `${(start + i * step).toFixed(1)},${(34 - (v / top) * 32).toFixed(1)}`).join(' ');
}
