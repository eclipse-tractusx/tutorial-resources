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

// The dataspace map: the shared trust services on top, the four connectors
// below them, and a line per pairing that moves while the pairing runs and
// carries its time when done. Two hand-drawn layouts: wide, and narrow for
// a phone held upright.

import { formatMiB, formatMs, formatPercent, svg } from './dom.js';

const trustServices = [
  { key: 'issuer', label: 'IssuerService', sub: 'issues the Catena-X credentials' },
  { key: 'identityhub', label: 'IdentityHub', sub: 'the wallets of all four' },
  { key: 'bdrs', label: 'BDRS', sub: 'finds the DID of a BPN' },
];

const layouts = {
  wide: {
    viewBox: '0 0 1000 458',
    sublines: true,
    services: { issuer: [110, 20, 220, 64], identityhub: [390, 20, 220, 64], bdrs: [670, 20, 220, 64] },
    bus: 'M 125 130 H 875 M 220 84 V 130 M 500 84 V 130 M 780 84 V 130',
    busLabel: [500, 122],
    groups: { consumer: [15, 174], provider: [515, 174] },
    nodes: { bob: [15, 185, 220, 122], 'edc-consumer': [265, 185, 220, 122], alice: [515, 185, 220, 122], 'edc-provider': [765, 185, 220, 122] },
    trust: { bob: 'M 125 185 V 130', 'edc-consumer': 'M 375 185 V 130', alice: 'M 625 185 V 130', 'edc-provider': 'M 875 185 V 130' },
    links: {
      'go-go': ['M 105 307 C 105 418, 605 418, 605 307', 0.5],
      'go-edc': ['M 145 307 C 145 473, 855 473, 855 307', 0.5],
      'edc-go': ['M 355 307 C 355 368, 645 368, 645 307', 0.5],
      'edc-edc': ['M 395 307 C 395 428, 895 428, 895 307', 0.5],
    },
  },
  narrow: {
    viewBox: '0 0 400 604',
    sublines: false,
    services: { issuer: [5, 10, 126, 56], identityhub: [137, 10, 126, 56], bdrs: [269, 10, 126, 56] },
    bus: 'M 2 96 H 398 M 68 66 V 96 M 200 66 V 96 M 332 66 V 96',
    busLabel: null,
    groups: { consumer: [5, 128], provider: [5, 466] },
    nodes: { bob: [5, 138, 190, 122], 'edc-consumer': [205, 138, 190, 122], alice: [5, 476, 190, 122], 'edc-provider': [205, 476, 190, 122] },
    trust: { bob: 'M 100 138 V 96', 'edc-consumer': 'M 300 138 V 96', alice: 'M 5 537 H 2 V 96', 'edc-provider': 'M 395 537 H 398 V 96' },
    links: {
      'go-go': ['M 70 260 V 476', 0.5],
      'go-edc': ['M 130 260 C 130 368, 270 368, 270 476', 0.3],
      'edc-go': ['M 270 260 C 270 368, 130 368, 130 476', 0.7],
      'edc-edc': ['M 330 260 V 476', 0.5],
    },
  },
};

const stateText = { ready: 'ready', off: 'not reachable', stopping: 'stopping', stopped: 'stopped', starting: 'starting' };

export function statusText(state, upTime) {
  return state === 'ready' && upTime !== undefined ? `ready, up in ${formatMs(upTime)}` : stateText[state];
}

export class DataspaceMap {
  constructor(root) {
    this.root = root;
    this.keep = [...root.children]; // <title> and <desc>
    this.nodes = new Map();
    this.links = new Map();
    this.narrow = window.matchMedia('(max-width: 720px)');
    this.narrow.addEventListener('change', () => this.configure(this.setup));
  }

  configure(setup) {
    this.setup = setup;
    const layout = this.narrow.matches ? layouts.narrow : layouts.wide;
    this.layout = layout;
    this.root.setAttribute('viewBox', layout.viewBox);
    this.nodes.clear();
    this.links.clear();
    // Drawing the nodes records their first state: keep a copy of the last one.
    const remembered = structuredClone(this.memory ?? {});
    this.root.replaceChildren(...this.keep,
      svg('path', { class: 'bus', d: layout.bus }),
      ...Object.values(layout.trust).map((d) => svg('path', { class: 'bus', d })),
      layout.busLabel ? svg('text', { class: 'map__caption', x: layout.busLabel[0], y: layout.busLabel[1], 'text-anchor': 'middle', text: 'DIDs, credentials and BPN lookups' }) : null,
      ...trustServices.map((service) => this.service(service, layout)),
      ...Object.entries(layout.groups).map(([role, [x, y]]) => svg('text', { class: 'map__group', x, y, text: role === 'consumer' ? 'CONSUMERS' : 'PROVIDERS' })),
      ...setup.pairings.map((pairing) => this.link(pairing, layout)),
      ...Object.keys(layout.nodes).map((name) => this.node(setup.connectors[name], layout)));
    for (const [name, ms] of Object.entries(remembered.upTime ?? {})) this.setUpTime(name, ms);
    for (const [name, state] of Object.entries(remembered.state ?? {})) this.setState(name, state);
    for (const [name, value] of Object.entries(remembered.metrics ?? {})) this.setMetrics(name, value);
    for (const [id, ms] of Object.entries(remembered.done ?? {})) this.linkDone(id, ms);
  }

  service({ key, label, sub }, layout) {
    const [x, y, w, h] = layout.services[key];
    return svg('g', { class: 'service' },
      svg('rect', { x, y, width: w, height: h, rx: 10 }),
      svg('text', { class: 'service__label', x: x + w / 2, y: y + (layout.sublines ? 28 : 33), 'text-anchor': 'middle', text: label }),
      layout.sublines ? svg('text', { class: 'service__sub', x: x + w / 2, y: y + 48, 'text-anchor': 'middle', text: sub }) : null);
  }

  link(pairing, layout) {
    const [d] = layout.links[pairing.id];
    const path = svg('path', { class: 'link', d });
    const label = svg('g', { class: 'link__label' });
    const group = svg('g', { class: 'link-group' }, path, label);
    this.links.set(pairing.id, { path, label, at: layout.links[pairing.id][1] });
    return group;
  }

  node(connector, layout) {
    const [x, y, w, h] = layout.nodes[connector.name];
    // A line of its own: next to the name it ran into long names.
    const status = svg('text', { class: 'node__status', x: x + 18, y: y + h - 14 });
    const metrics = svg('text', { class: 'node__metrics', x: x + 18, y: y + 88 });
    const group = svg('g', { class: `node node--${connector.kind}` },
      svg('rect', { class: 'node__box', x, y, width: w, height: h, rx: 10 }),
      svg('rect', { class: 'node__stripe', x, y: y + 12, width: 4, height: h - 24, rx: 2 }),
      svg('text', { class: 'node__label', x: x + 18, y: y + 27, text: connector.label }),
      svg('text', { class: 'node__kind', x: x + 18, y: y + 46, text: `${this.setup.kindName[connector.kind]} · ${connector.role}` }),
      svg('text', { class: 'node__bpn', x: x + 18, y: y + 64, text: connector.bpn }),
      metrics, status);
    this.nodes.set(connector.name, { group, status, metrics });
    this.setState(connector.name, connector.ready ? 'ready' : 'off');
    metrics.textContent = 'CPU – · memory –';
    return group;
  }

  remember(kind, key, value) {
    this.memory ??= { state: {}, upTime: {}, metrics: {}, done: {} };
    if (value === undefined) delete this.memory[kind][key];
    else this.memory[kind][key] = value;
  }

  // setState: ready, off, stopping, stopped or starting.
  setState(name, state) {
    const node = this.nodes.get(name);
    if (!node) return;
    this.remember('state', name, state);
    for (const s of Object.keys(stateText)) node.group.classList.toggle(`is-${s}`, s === state);
    node.status.textContent = statusText(state, this.memory.upTime[name]);
  }

  // setUpTime records how long the connector took to start, at its last
  // cold start. A ready node keeps showing it: the status poll that sees
  // the connector come back says only "ready".
  setUpTime(name, ms) {
    this.remember('upTime', name, ms);
    const state = this.memory.state[name];
    if (state) this.setState(name, state);
  }

  setMetrics(name, metrics) {
    const node = this.nodes.get(name);
    if (!node) return;
    this.remember('metrics', name, metrics);
    node.metrics.textContent = metrics
      ? `CPU ${formatPercent(metrics.cpu)} · ${formatMiB(metrics.memoryMiB)}`
      : 'CPU – · memory –';
  }

  linkActive(id, active) {
    const link = this.links.get(id);
    if (!link) return;
    link.path.classList.toggle('is-active', active);
    if (active) {
      link.path.classList.remove('is-done');
      link.label.replaceChildren();
      this.remember('done', id, undefined);
    }
  }

  // linkDone leaves the pairing's time on its line.
  linkDone(id, ms) {
    const link = this.links.get(id);
    if (!link) return;
    this.remember('done', id, ms);
    link.path.classList.remove('is-active');
    link.path.classList.add('is-done');
    const point = link.path.getPointAtLength(link.path.getTotalLength() * link.at);
    const text = svg('text', { x: point.x, y: point.y + 5, 'text-anchor': 'middle', text: formatMs(ms) });
    const width = 14 + 8.5 * text.textContent.length;
    link.label.replaceChildren(svg('rect', { x: point.x - width / 2, y: point.y - 13, width, height: 26, rx: 13 }), text);
  }

  clearLinks() {
    for (const id of this.links.keys()) {
      const link = this.links.get(id);
      link.path.classList.remove('is-active', 'is-done');
      link.label.replaceChildren();
      this.remember('done', id, undefined);
    }
  }
}
