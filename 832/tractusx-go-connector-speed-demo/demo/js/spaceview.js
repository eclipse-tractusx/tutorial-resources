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

// "Who calls whom": the dataspace view and the lists under it. The view
// draws the connections (space.js); the lists compare the four pairings,
// name every connection, and show the calls of the one that is chosen.
// Everything the view offers by pointer the lists offer by keyboard. The
// whole section opens as a full view (fullview.js).
//
// A connector takes part with its control plane or with its data plane, so
// the view has two shapes for it and a line ends at the one a call uses.

import { broughtData, comparison, destinations, endOf, endsOf, linksOf } from './calls.js';
import { CallList } from './calllist.js';
import { el, formatMs, prefersLessMotion } from './dom.js';
import { dataURL, isRecorded } from './recorded.js';

const shortKind = { go: 'Go', edc: 'TX-EDC' };
// How often the connections are drawn anew while calls come in, and how
// often the totals since the start are asked for.
const drawEvery = 400;
const totalsEvery = 5000;
const keyOf = (call) => endsOf(call).join('>');
const clock = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// nodesOf lists what the view draws: every program, and a connector twice.
function nodesOf(programs) {
  const nodes = {};
  for (const [name, program] of Object.entries(programs)) {
    const isConnector = program.kind === 'go' || program.kind === 'edc';
    for (const plane of isConnector ? ['control', 'data'] : [null]) nodes[endOf(name, plane)] = { ...program, program: name, plane };
  }
  return nodes;
}

export class SpaceView {
  // parts: {scene, side, chips, caption, scope, others} elements; book: the
  // CallBook; onOpen(id) shows one call in full.
  constructor({ parts, programs, pairings, connectors, book, onOpen }) {
    Object.assign(this, { parts, programs, pairings, connectors, book, onOpen });
    this.nodes = nodesOf(programs);
    this.filter = 'all';
    this.scope = 'race'; // the last race, or 'ever': everything since the dashboard started
    this.ever = { since: null, totals: [] };
    this.selected = null; // the chosen connection, "from>to"
    this.program = null; // or the chosen program (a connector's plane)
    this.space = null;
    this.seen = { sent: new Set(), back: new Set() }; // ids of the calls a dot was sent for
    this.buildChips();
    this.wireOptions();
    book.onChange((told) => this.changed(told));
    this.draw();
  }

  // start loads the three-dimensional view. Without WebGL (or without
  // three.js) the lists still work: it says so and goes on.
  async start() {
    try {
      const { Space } = await import('./space.js');
      this.space = new Space(this.parts.scene, { programs: this.nodes, onPick: (pick) => this.choose(pick) });
    } catch (err) {
      this.parts.scene.replaceChildren(el('p', { class: 'space__missing tx-muted', text: `The three-dimensional view could not start (${err.message}). The list below holds every connection.` }));
    }
    this.draw();
    this.askTotals();
    // A recorded run never changes, so there is nothing to ask for again.
    if (!isRecorded()) setInterval(() => this.askTotals(), totalsEvery);
  }

  // askTotals fetches the totals since the dashboard started: the calls
  // themselves are kept for some minutes only.
  async askTotals() {
    const res = await fetch(dataURL('/api/calls/totals'), { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return;
    this.ever = await res.json();
    if (this.scope === 'ever') this.draw();
  }

  shortName(pairing) {
    return `${shortKind[this.connectors[pairing.consumer].kind]} → ${shortKind[this.connectors[pairing.provider].kind]}`;
  }

  // The buttons that choose whose calls show. A pairing's button also says
  // its time to data, once the race has it.
  buildChips() {
    const choices = [['all', 'All pairings'], ...this.pairings.map((p) => [p.id, this.shortName(p)]), ['shared', 'Not one pairing']];
    this.times = new Map();
    this.chips = choices.map(([id, text]) => {
      const time = el('span', { class: 'space__time', hidden: true });
      const chip = el('button', { class: 'toggle__option space__chip', type: 'button', 'aria-pressed': String(id === this.filter) }, text, time);
      chip.addEventListener('click', () => {
        this.filter = id;
        for (const [other, node] of this.chips) node.setAttribute('aria-pressed', String(other === id));
        this.draw();
      });
      this.times.set(id, time);
      return [id, chip];
    });
    this.parts.chips.replaceChildren(...this.chips.map(([, chip]) => chip));
  }

  // The two choices under the pairings: which calls count, and whether a
  // program that has none of them shows.
  wireOptions() {
    this.parts.scope.addEventListener('click', (event) => {
      const button = event.target.closest('[data-scope]');
      if (!button) return;
      this.scope = button.dataset.scope;
      for (const other of this.parts.scope.querySelectorAll('[data-scope]')) other.setAttribute('aria-pressed', String(other === button));
      this.selected = null;
      this.draw();
      if (this.scope === 'ever') this.askTotals();
    });
    this.parts.others.addEventListener('change', () => this.draw());
  }

  // setTimes takes each pairing's time to data, {pairing id: ms or null},
  // and marks the fastest.
  setTimes(times) {
    const known = Object.values(times).filter((ms) => ms > 0);
    const fastest = known.length > 1 ? Math.min(...known) : null;
    for (const [id, ms] of Object.entries(times)) {
      const time = this.times.get(id);
      if (!time) continue;
      time.hidden = !(ms > 0);
      time.textContent = ms > 0 ? `${formatMs(ms)}${ms === fastest ? ' · fastest' : ''}` : '';
      time.classList.toggle('is-fastest', ms === fastest);
    }
  }

  // raceCalls are the calls of the last race, or every call kept when no
  // race ran yet (the walkthrough alone makes calls too).
  raceCalls() {
    const race = this.book.lastRace();
    const all = this.book.all();
    return race > 0 ? all.filter((call) => call.race === race) : all;
  }

  // shown are the calls the view draws: of the last race or, as totals,
  // since the start, and of the chosen pairing.
  shown() {
    const calls = this.scope === 'ever' ? this.ever.totals : this.raceCalls();
    if (this.filter === 'all') return calls;
    if (this.filter === 'shared') return calls.filter((call) => call.lane === null);
    return calls.filter((call) => call.lane === this.filter);
  }

  // changed sends a dot along the connection of every new call, and an
  // orange one back when an answer brings a provider's data.
  changed(told) {
    if (this.space && !prefersLessMotion()) {
      for (const call of told) {
        if (!this.seen.sent.has(call.id)) {
          this.seen.sent.add(call.id);
          this.space.pulse(keyOf(call));
        }
        if (broughtData(call) && !this.seen.back.has(call.id)) {
          this.seen.back.add(call.id);
          this.space.pulse(keyOf(call), { back: true });
        }
      }
      if (this.seen.sent.size > 20_000) this.seen = { sent: new Set(), back: new Set() };
    }
    this.timer ??= setTimeout(() => {
      this.timer = undefined;
      if (this.scope === 'race') this.draw();
    }, drawEvery);
  }

  // choose takes what was pressed: {link} a connection, {program} a
  // program, or null for neither.
  choose(pick) {
    this.selected = pick?.link ?? null;
    this.program = pick?.program ?? null;
    this.draw();
  }

  draw() {
    const calls = this.shown();
    const links = linksOf(calls, endsOf);
    // The connections an answer with data came back on.
    const back = new Set(calls.filter(broughtData).map(keyOf));
    if (this.selected && !links.some((link) => link.key === this.selected)) this.selected = null;
    this.space?.setLinks(links.map((link) => ({ ...link, back: back.has(link.key) })));
    this.space?.select(this.selected);
    this.space?.focus(this.program);
    // A connector shows whole or not at all: both its planes.
    const programOf = (node) => this.nodes[node]?.program ?? node;
    const takingPart = new Set(links.flatMap((link) => [link.from, link.to]).map(programOf));
    const everyone = this.parts.others.checked || links.length === 0;
    this.space?.show((node) => everyone || takingPart.has(programOf(node)));
    this.drawSide(links, back);
  }

  nameOf(node) {
    const known = this.nodes[node];
    if (!known) return 'Unknown sender';
    return known.plane ? `${known.label} · ${known.plane} plane` : known.label;
  }

  // sinceText says what the calls shown are of.
  scopeText() {
    if (this.scope === 'race') return 'in the last race';
    return this.ever.since ? `since the dashboard started at ${clock(this.ever.since)}` : 'since the dashboard started';
  }

  drawSide(links, back) {
    // A list entry that is drawn anew can't say that the pointer left it.
    if (this.pointing) this.space?.point(null);
    this.pointing = false;
    const chosen = links.find((link) => link.key === this.selected);
    // The calls of one connection take the panel's whole width.
    this.parts.side.classList.toggle('is-calls', Boolean(chosen));
    this.caption(chosen ? `${this.nameOf(chosen.from)} → ${this.nameOf(chosen.to)}: ${chosen.count} requests ${this.scopeText()}. Its calls are in the list.` : null);
    if (chosen) return this.drawConnection(chosen, back.has(chosen.key));
    this.list = null;
    if (this.program) return this.drawProgram(links);
    if (links.length === 0 && this.raceCalls().length === 0) {
      return this.parts.side.replaceChildren(el('p', { class: 'tx-muted', text: 'Start a race: every call between the programs shows here as it happens.' }));
    }
    return this.parts.side.replaceChildren(this.comparisonTable(), this.connectionList(`Connections ${this.scopeText()}`, links));
  }

  backButton() {
    const back = el('button', { class: 'tx-btn tx-btn--ghost space__back', type: 'button', text: '← All connections' });
    back.addEventListener('click', () => this.choose(null));
    return back;
  }

  // drawProgram shows the connections of the chosen program: whom it calls
  // and who calls it.
  drawProgram(links) {
    const node = this.nodes[this.program] ?? { label: 'Unknown sender', sub: 'not named by the capture' };
    const name = this.nameOf(this.program);
    const calls = links.filter((link) => link.from === this.program);
    const called = links.filter((link) => link.to === this.program);
    const requests = (list) => list.reduce((sum, link) => sum + link.count, 0);
    const counts = `It sent ${requests(calls)} requests and answered ${requests(called)} ${this.scopeText()}.`;
    this.caption(`${name}: sent ${requests(calls)} requests, answered ${requests(called)} ${this.scopeText()}. Its connections are in the list.`);
    return this.parts.side.replaceChildren(
      el('div', { class: 'space__block' }, this.backButton(),
        el('h3', { text: name }),
        el('p', { class: 'tx-muted', text: `${node.sub}. ${counts}` }),
        node.note ? el('p', { class: 'space__note', text: node.note }) : null,
        this.earlier(calls.length + called.length)),
      this.connectionList(`${name} calls`, calls),
      this.connectionList(`Calls to ${name}`, called));
  }

  // earlier says, for a program without calls in the last race, when it
  // last took part: a call made once in a quarter of an hour is no call
  // that was never made.
  earlier(connections) {
    if (this.scope !== 'race' || connections > 0) return null;
    const own = this.ever.totals.filter((total) => endsOf(total).includes(this.program));
    if (own.length === 0) return el('p', { class: 'space__note', text: 'No call from it or to it since the dashboard started.' });
    const last = own.reduce((a, b) => (a.at > b.at ? a : b));
    const count = own.reduce((sum, total) => sum + total.count, 0);
    return el('p', { class: 'space__note', text: `No call in the last race. Since the dashboard started it took part in ${count}; the last was ${last.method} ${last.path} at ${clock(last.at)}, from ${this.nameOf(endsOf(last)[0])}. "Since the start" shows them.` });
  }

  // comparisonTable: where the requests of one flow go, pairing by pairing.
  comparisonTable() {
    const rows = comparison(this.raceCalls(), this.pairings);
    const cell = (value) => el('td', { text: String(value) });
    return el('section', { class: 'space__block' },
      el('h3', { text: 'Requests of one flow' }),
      el('table', { class: 'space__table' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'On the wire' }), ...this.pairings.map((p) => el('th', { scope: 'col', text: this.shortName(p) })))),
        el('tbody', {},
          el('tr', { class: 'space__sum' }, el('th', { scope: 'row', text: 'All requests' }), ...rows.map((row) => cell(row.requests))),
          ...destinations.map((d) => el('tr', {}, el('th', { scope: 'row', text: d.label }), ...rows.map((row) => cell(row.to[d.key])))))),
      el('p', { class: 'tx-muted space__small', text: 'The average over the flows of the last race: a race runs every pairing several times, each time on a new dataset. A state that is asked until it is reached counts every time; the application asks every 10 ms.' }));
  }

  connectionList(title, links) {
    const items = links.map((link) => {
      const button = el('button', { class: 'space__link', type: 'button' },
        el('span', { class: `dot dot--${this.nodes[link.from]?.kind ?? 'unknown'}`, 'aria-hidden': 'true' }),
        el('span', { text: `${this.nameOf(link.from)} → ${this.nameOf(link.to)}` }),
        el('span', { class: 'space__count', text: String(link.count) }));
      button.addEventListener('click', () => this.choose({ link: link.key }));
      // Pointing at a connection in the list lights it in the view.
      for (const on of ['pointerenter', 'focus']) button.addEventListener(on, () => this.point({ link: link.key }));
      for (const off of ['pointerleave', 'blur']) button.addEventListener(off, () => this.point(null));
      return el('li', {}, button);
    });
    return el('section', { class: 'space__block' },
      el('h3', { text: `${title} (${links.length})` }),
      links.length ? el('ul', { class: 'space__links' }, ...items) : el('p', { class: 'tx-muted space__small', text: 'None in these calls.' }));
  }

  // caption says in the scene what is chosen, as the list may be out of
  // sight below it.
  caption(text) {
    this.parts.caption.hidden = text === null;
    this.parts.caption.textContent = text ?? '';
  }

  point(pick) {
    this.pointing = pick !== null;
    this.space?.point(pick);
  }

  // drawConnection shows the calls of the chosen connection. The list is
  // kept while its connection stays chosen, so it updates in place.
  drawConnection(link, broughtBack) {
    const calls = this.shown().filter((call) => keyOf(call) === link.key);
    if (this.list?.key !== link.key) {
      this.list = { key: link.key, calls: new CallList({ programs: this.programs, onOpen: this.onOpen }), facts: el('p', { class: 'tx-muted' }) };
      this.parts.side.replaceChildren(this.backButton(),
        el('h3', { text: `${this.nameOf(link.from)} → ${this.nameOf(link.to)}` }), this.list.facts, this.list.calls.node);
    }
    const errors = link.failed > 0 ? `, ${link.failed} without a good answer` : '';
    const flows = new Set(calls.map((call) => call.flow).filter((flow) => flow !== null && flow !== undefined)).size;
    const perFlow = this.scope === 'race' && flows > 1 ? ` The race ran ${flows} flows, so a call of a flow shows ${flows} times.` : '';
    const data = broughtBack ? ' The orange line is the data on its way back.' : '';
    this.list.facts.textContent = `${link.count} requests ${this.scopeText()}${errors}, ${formatMs(link.ms)} in all.${perFlow}${data} Press a call to see what was sent and what came back.`;
    this.list.calls.show(calls);
    return undefined;
  }
}
