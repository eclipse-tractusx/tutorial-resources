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

// The race: one lane per pairing, all on one time axis, so a flow that
// takes 400 times longer is a bar 400 times longer. Every flow of a pairing
// has a bar of its own, which grows phase by phase while the flow runs (the
// catalog request dotted, negotiation solid, transfer striped, the data
// request plain) and stays when the next flow starts. When the pairing is
// done, a last bar shows the flow with the median time. A flow's bar is a
// button: it chooses the flow whose steps and calls the lane shows.

import { medianIndex } from './calls.js';
import { animate, el, formatMs, formatRatio, niceCeil } from './dom.js';

// What a lane counts. Providing and consuming data happen at different
// times: a provider publishes its offer once, and partners come for it
// later. So the lane shows the consumer's side unless asked otherwise.
export const views = ['consumption', 'provisioning', 'both'];

// The steps of a flow, and the side each belongs to.
const steps = [
  ['published', 'Offer published'],
  ['catalog', 'Catalog'],
  ['agreed', 'Contract agreed'],
  ['ready', 'Data address'],
  ['firstByte', 'First byte'],
];

const noPhases = Object.freeze({ prov: 0, cat: 0, neg: 0, trf: 0, read: 0, total: 0 });

export class Lanes {
  // onSelect is called when the flow a lane shows was chosen by hand.
  constructor(root, { onSelect = () => {} } = {}) {
    this.root = root;
    this.onSelect = onSelect;
    this.lanes = new Map();
    this.ticking = false;
    this.view = 'consumption';
  }

  // setView changes what the lanes count; the axis starts over, as the
  // bars are other bars now.
  setView(view) {
    if (!views.includes(view)) return;
    this.view = view;
    this.axisReached = 0;
    this.draw();
  }

  // configure builds one lane per pairing; names come from the connectors.
  configure({ pairings, connectors, kindName }) {
    this.lanes.clear();
    const lanes = pairings.map((pairing) => this.buildLane(pairing, connectors, kindName));
    this.axis = { half: el('span', {}), end: el('span', {}) };
    const axis = el('div', { class: 'lanes__axis', 'aria-hidden': 'true' },
      el('span', { text: '0' }), this.axis.half, this.axis.end);
    this.root.replaceChildren(...lanes, el('div', { class: 'lanes__axis-row' }, el('span', {}), axis, el('span', {})));
    this.reset();
  }

  buildLane(pairing, connectors, kindName) {
    const consumer = connectors[pairing.consumer];
    const provider = connectors[pairing.provider];
    const parts = {
      steps: new Map(steps.map(([key, label]) => [key, el('li', { class: 'step' },
        el('span', { class: 'step__label', text: label }), el('span', { class: 'step__time' }))])),
      rows: el('div', { class: 'lane__rows' }),
      rowParts: new Map(),
      total: el('strong', { class: 'lane__total' }),
      sub: el('span', { class: 'lane__sub tx-muted' }),
      ratio: el('span', { class: 'lane__ratio' }),
      // The calls behind the flow the lane shows; the page fills them in.
      calls: { title: el('span', {}), count: el('span', { class: 'tx-muted' }), body: el('div', {}) },
    };
    parts.calls.details = el('details', { class: 'lane__calls', open: true, hidden: true },
      el('summary', {}, parts.calls.title, parts.calls.count), parts.calls.body);
    parts.node = el('article', { class: 'lane tx-card', 'aria-label': `${kindName[consumer.kind]} → ${kindName[provider.kind]}` },
      el('div', { class: 'lane__who' },
        el('p', { class: 'lane__names' },
          el('span', { class: `dot dot--${consumer.kind}`, 'aria-hidden': 'true' }), consumer.label,
          el('span', { class: 'lane__arrow', text: '→' }),
          el('span', { class: `dot dot--${provider.kind}`, 'aria-hidden': 'true' }), provider.label),
        el('p', { class: 'lane__kinds tx-muted', text: `${kindName[consumer.kind]} → ${kindName[provider.kind]}` })),
      el('div', { class: 'lane__mid' },
        el('ol', { class: 'steps' }, ...parts.steps.values()),
        parts.rows),
      el('div', { class: 'lane__time' }, parts.total, parts.sub, parts.ratio),
      parts.calls.details);
    this.lanes.set(pairing.id, { id: pairing.id, parts, state: null });
    return parts.node;
  }

  // reset empties every lane; flows is the number of flows per pairing, if known.
  reset(flows = null, { replay = false } = {}) {
    for (const lane of this.lanes.values()) {
      lane.state = { flows, replay, index: -1, selected: null, provision: undefined, startedAt: undefined, marks: {}, timings: [], result: null, error: null };
    }
    this.axisReached = 0;
    this.draw();
  }

  // provision: how long the flow's dataset took to publish, before the race.
  flowStarted(id, index, provision = 0) {
    const lane = this.lanes.get(id);
    if (!lane) return;
    Object.assign(lane.state, { index, provision, startedAt: performance.now(), marks: {} });
    this.tick();
  }

  phase(id, phase, ms) {
    const lane = this.lanes.get(id);
    if (lane && lane.state.startedAt !== undefined) lane.state.marks[phase] = ms;
  }

  flowDone(id, timing) {
    const lane = this.lanes.get(id);
    if (!lane) return;
    lane.state.timings.push(timing);
    lane.state.marks.firstByte = timing.total;
    lane.state.startedAt = undefined;
  }

  laneDone(id, result) {
    const lane = this.lanes.get(id);
    if (!lane) return;
    Object.assign(lane.state, { result, startedAt: undefined });
    this.draw();
  }

  laneFailed(id, error) {
    const lane = this.lanes.get(id);
    if (!lane) return;
    Object.assign(lane.state, { error: String(error).slice(0, 160), startedAt: undefined });
    this.draw();
  }

  result(id) {
    return this.lanes.get(id)?.state.result ?? null;
  }

  // callsOf is where the page puts the calls of a lane: {details, title,
  // count, body}.
  callsOf(id) {
    return this.lanes.get(id)?.parts.calls ?? null;
  }

  // flowShown is the flow whose steps and calls a lane shows now: the one
  // chosen by hand, else the one that runs, then the one with the median
  // time; null before the first flow.
  flowShown(id) {
    const state = this.lanes.get(id)?.state;
    return state ? Lanes.flowOf(state, this.view) : null;
  }

  static flowOf(state, view = 'consumption') {
    if (state.selected !== null) return state.selected;
    if (state.startedAt === undefined && state.result) return Lanes.shownIndex(state.result, view) ?? state.index;
    if (state.index >= 0) return state.index;
    return state.timings.length > 0 ? state.timings.length - 1 : null;
  }

  // select chooses the flow a lane shows; null lets the lane follow the
  // race again.
  select(id, index) {
    const lane = this.lanes.get(id);
    if (!lane) return;
    lane.state.selected = index;
    this.draw();
    this.onSelect(id, index);
  }

  running() {
    return [...this.lanes.values()].some((lane) => lane.state.startedAt !== undefined);
  }

  tick() {
    if (this.ticking) return;
    this.ticking = true;
    animate(() => this.draw(), () => {
      this.ticking = this.running();
      if (!this.ticking) this.draw();
      return this.ticking;
    });
  }

  // totalOf is what a flow's timing counts in a view.
  static totalOf(timing, view = 'consumption') {
    const provision = timing.provision ?? 0;
    if (view === 'provisioning') return provision;
    return view === 'both' ? provision + timing.total : timing.total;
  }

  // shown is the flow a finished lane shows in a view: the one with the
  // median of what the view counts. The lane's own result is that flow for
  // consumption, and all a replay has.
  static shown(result, view = 'consumption') {
    const timings = result.timings ?? [];
    if (view === 'consumption' || timings.length === 0) return result;
    const sorted = [...timings].sort((a, b) => Lanes.totalOf(a, view) - Lanes.totalOf(b, view));
    return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length / 2))];
  }

  // shownIndex is which of a finished lane's flows that is.
  static shownIndex(result, view = 'consumption') {
    if (view === 'consumption') return medianIndex(result);
    const index = (result.timings ?? []).indexOf(Lanes.shown(result, view));
    return index < 0 ? null : index;
  }

  // split gives the segments of a finished flow's bar, in milliseconds:
  // publishing the offer, then the four phases of getting the data.
  static split(timing, view = 'consumption') {
    const prov = view === 'consumption' ? 0 : timing.provision ?? 0;
    if (view === 'provisioning') return { ...noPhases, prov, total: prov };
    // The phases of one flow add up; if they did not, the bar would still
    // end at the total.
    const { catalog, negotiation, transfer, total } = timing;
    const agreed = Math.min(negotiation, total);
    const cat = Math.min(catalog, agreed);
    const trf = Math.min(transfer, total - agreed);
    return { prov, cat, neg: agreed - cat, trf, read: total - agreed - trf, total: prov + total };
  }

  // phases is what the lane as a whole stands at: the flow that runs, the
  // last one between two flows, the median flow once it is done.
  static phases(state, view = 'consumption') {
    const settled = state.result ? Lanes.shown(state.result, view) : state.timings.at(-1);
    if (settled && (state.result || state.startedAt === undefined)) return Lanes.split(settled, view);
    return Lanes.runningPhases(state, view);
  }

  // runningPhases is the bar of the flow that runs, as far as it got.
  static runningPhases(state, view = 'consumption') {
    const none = noPhases;
    if (state.startedAt === undefined) return none;
    const prov = view === 'consumption' ? 0 : state.provision ?? 0;
    if (view === 'provisioning') return { ...none, prov, total: prov };
    const elapsed = performance.now() - state.startedAt;
    const catalog = state.marks.catalog ?? elapsed;
    const agreed = state.marks.agreed ?? elapsed;
    const ready = state.marks.ready ?? elapsed;
    return {
      prov,
      cat: Math.min(elapsed, catalog),
      neg: Math.max(0, Math.min(elapsed, agreed) - catalog),
      trf: Math.max(0, Math.min(elapsed, ready) - agreed),
      read: Math.max(0, elapsed - ready),
      total: prov + elapsed,
    };
  }

  // rowsOf lists the bars of a lane: one per flow, in the order they run,
  // and the median flow once the lane is done. A replay has the median only.
  static rowsOf(state, view = 'consumption') {
    const running = state.startedAt !== undefined;
    const count = Math.max(state.flows ?? 0, state.timings.length, running ? state.index + 1 : 0);
    const rows = [];
    for (let index = 0; index < count; index += 1) {
      const timing = state.timings[index];
      const runsNow = !timing && running && index === state.index;
      const phases = timing ? Lanes.split(timing, view) : runsNow ? Lanes.runningPhases(state, view) : noPhases;
      rows.push({ key: `flow-${index}`, index, label: `Flow ${index + 1}`, phases, started: Boolean(timing) || runsNow });
    }
    if (state.result) rows.push({ key: 'median', index: null, label: 'Median', phases: Lanes.split(Lanes.shown(state.result, view), view), started: true });
    return rows;
  }

  // shownTotal is the time a finished lane shows in the current view.
  shownTotal(id) {
    const result = this.result(id);
    return result ? Lanes.totalOf(Lanes.shown(result, this.view), this.view) : null;
  }

  // fastest is the shortest of the finished lanes' times, or null while
  // fewer than two are done: one lane alone compares with nothing.
  static fastest(totals) {
    const done = totals.filter((total) => total > 0);
    return done.length > 1 ? Math.min(...done) : null;
  }

  // proportion says how a lane's time stands to the fastest lane's.
  static proportion(total, fastest) {
    if (!(total > 0) || fastest === null) return '';
    return total === fastest ? 'the fastest' : `${formatRatio(total / fastest)} the fastest`;
  }

  // axisEnd is where the time axis ends: a round number past the longest
  // bar, and never less than it reached before.
  static axisEnd(reached = 0, totals = []) {
    return niceCeil(Math.max(10, reached, ...totals));
  }

  draw() {
    const phases = new Map([...this.lanes].map(([id, lane]) => [id, Lanes.phases(lane.state, this.view)]));
    const rows = new Map([...this.lanes].map(([id, lane]) => [id, Lanes.rowsOf(lane.state, this.view)]));
    // The axis only grows until the next reset: a bar that is drawn keeps
    // its length.
    const totals = [...rows.values()].flat().map((row) => row.phases.total);
    const axisMax = Lanes.axisEnd(this.axisReached, totals);
    this.axisReached = axisMax;
    const fastest = Lanes.fastest([...this.lanes.keys()].map((id) => this.shownTotal(id)));
    for (const [id, lane] of this.lanes) {
      this.drawLane(lane, phases.get(id));
      lane.parts.ratio.textContent = Lanes.proportion(this.shownTotal(id), fastest);
      this.drawRows(lane, rows.get(id), axisMax);
    }
    if (this.axis) {
      this.axis.half.textContent = formatMs(axisMax / 2);
      this.axis.end.textContent = formatMs(axisMax);
    }
  }

  // drawRows gives every row its bar. The rows are built when their list
  // changes (a race with another number of flows, the median arriving).
  drawRows(lane, rows, axisMax) {
    const { parts, state } = lane;
    const keys = rows.map((row) => row.key).join(' ');
    if (parts.rowKeys !== keys) {
      parts.rowKeys = keys;
      parts.rowParts = new Map(rows.map((row) => [row.key, this.buildRow(lane, row)]));
      parts.rows.replaceChildren(...[...parts.rowParts.values()].map((row) => row.node));
    }
    const shown = Lanes.flowOf(state, this.view);
    const share = (ms) => `${(ms / axisMax) * 100}%`;
    for (const row of rows) {
      const built = parts.rowParts.get(row.key);
      for (const [key, seg] of Object.entries(built.segs)) seg.style.width = share(row.phases[key]);
      built.value.style.left = share(row.phases.total);
      built.value.textContent = row.phases.total > 0 ? formatMs(row.phases.total) : '';
      built.node.disabled = !row.started;
      const chosen = row.index === null ? state.selected === null : row.index === shown;
      built.node.setAttribute('aria-pressed', String(chosen));
      built.node.classList.toggle('is-running', row.index !== null && state.startedAt !== undefined && row.index === state.index);
    }
  }

  buildRow(lane, row) {
    const segs = Object.fromEntries(['prov', 'cat', 'neg', 'trf', 'read'].map((key) => [key, el('span', { class: `seg seg--${key}` })]));
    const value = el('span', { class: 'lane__value' });
    const title = row.index === null ? 'Show the flow with the median time' : `Show the steps and calls of flow ${row.index + 1}`;
    const node = el('button', { class: `flowrow${row.index === null ? ' flowrow--median' : ''}`, type: 'button', title },
      el('span', { class: 'flowrow__label', text: row.label }),
      el('span', { class: 'flowrow__track' }, el('span', { class: 'lane__bar' }, ...Object.values(segs)), value));
    node.addEventListener('click', () => this.select(lane.id, row.index));
    return { node, segs, value };
  }

  drawLane({ parts, state }, phase) {
    const running = state.startedAt !== undefined;
    parts.node.classList.toggle('is-running', running);
    parts.node.classList.toggle('is-done', Boolean(state.result));
    parts.node.classList.toggle('is-failed', Boolean(state.error));
    parts.total.textContent = state.error ? 'failed' : (phase.total > 0 || running ? formatMs(phase.total) : '–');
    parts.sub.textContent = Lanes.caption(state);
    for (const [key, step] of parts.steps) {
      step.hidden = !Lanes.stepIn(key, this.view);
      const mark = Lanes.markOf(key, state, this.view);
      step.classList.toggle('is-done', mark !== undefined);
      step.lastChild.textContent = mark !== undefined ? formatMs(mark) : '';
    }
  }

  // markOf is when the flow a lane shows reached a step.
  static markOf(key, state, view = 'consumption') {
    const shown = Lanes.flowOf(state, view);
    const timing = state.timings[shown];
    if (timing) return Lanes.resultMark(key, timing, view);
    if (state.startedAt !== undefined && shown === state.index) return Lanes.runningMark(key, state, view);
    // A replay has the lane's result and no flows.
    return state.result && state.selected === null ? Lanes.resultMark(key, state.result, view) : undefined;
  }

  // stepIn tells whether a step belongs to what a view counts.
  static stepIn(key, view) {
    if (view === 'both') return true;
    return (key === 'published') === (view === 'provisioning');
  }

  // resultMark is when a finished lane reached a step; no step is later
  // than the first byte (see phases). With both sides counted, the
  // consumer's steps come after the offer is published.
  static resultMark(key, result, view = 'consumption') {
    const { provision = 0, catalog, negotiation, transfer, total } = Lanes.shown(result, view);
    if (key === 'published') return provision;
    const after = view === 'both' ? provision : 0;
    return after + { catalog: Math.min(catalog, negotiation, total), agreed: Math.min(negotiation, total), ready: Math.min(negotiation + transfer, total), firstByte: total }[key];
  }

  // runningMark is the same while a flow runs: undefined until reached.
  static runningMark(key, state, view) {
    if (key === 'published') return state.startedAt === undefined && state.timings.length === 0 ? undefined : state.provision;
    const mark = state.marks[key];
    if (mark === undefined) return undefined;
    return mark + (view === 'both' ? state.provision ?? 0 : 0);
  }

  static caption(state) {
    if (state.error) return state.error;
    if (state.result) {
      if (state.replay) return 'median of the measured run';
      const count = state.timings.length;
      return count === 1 ? 'one flow' : `median of ${count} flows`;
    }
    const of = state.flows ? ` of ${state.flows}` : '';
    if (state.startedAt !== undefined) return `flow ${state.index + 1}${of}`;
    if (state.timings.length > 0) return `flow ${state.timings.length}${of} done`;
    return 'waiting';
  }
}
