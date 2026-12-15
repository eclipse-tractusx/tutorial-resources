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

// The names and numbers of the dataspace view: page elements laid over the
// scene, so the text is as sharp as the rest of the page. Each time the view
// turns, every label is given a place where it covers no other
// (arrange.js): a program's name above its block, or below, or beside it; a
// connection's number somewhere along its line, or left out when there is
// no room.

import { arrange } from './arrange.js';
import { el } from './dom.js';

// How far a name stands from its block, in pixels.
const clearance = 7;
// A label that changes its place glides there: each frame it covers this
// part of what is left.
const glide = 0.3;

export class Labels {
  constructor(host) {
    this.layer = el('div', { class: 'space__labels', 'aria-hidden': 'true' });
    host.append(this.layer);
    this.names = new Map(); // program → label
    this.tags = new Map(); // a connector's plane → the small label that says which
    this.titles = [];
    this.numbers = new Map(); // connection → label
    this.unmeasured = true;
  }

  // A new label is out of the picture until it is given its place.
  add(node) {
    node.classList.add('is-out');
    this.layer.append(node);
    this.unmeasured = true;
    return { node, width: 0, height: 0, at: null, spot: -1, shift: { x: 0, y: 0 } };
  }

  name(program, { label, sub, kind }) {
    this.names.set(program, this.add(el('div', { class: `space__name space__name--${kind}` },
      el('span', { class: 'space__name-title', text: label }), el('span', { class: 'space__name-sub', text: sub }))));
  }

  tag(program, text) {
    this.tags.set(program, this.add(el('div', { class: 'space__plane', text })));
  }

  title(text) {
    this.titles.push(this.add(el('div', { class: 'space__deck', text })));
  }

  // setRoomy shows every program's second line when the scene is wide.
  setRoomy(roomy) {
    this.layer.classList.toggle('is-roomy', roomy);
    this.unmeasured = true;
  }

  // keepNumbers drops the numbers of connections that are gone.
  keepNumbers(keys) {
    for (const [key, label] of this.numbers) {
      if (keys.has(key)) continue;
      label.node.remove();
      this.numbers.delete(key);
    }
  }

  number(key, kind) {
    if (!this.numbers.has(key)) this.numbers.set(key, this.add(el('div', { class: `space__number space__number--${kind}` })));
    return this.numbers.get(key);
  }

  measure() {
    if (!this.unmeasured) return;
    this.unmeasured = false;
    for (const label of [...this.names.values(), ...this.tags.values(), ...this.titles, ...this.numbers.values()]) {
      label.width = label.node.offsetWidth;
      label.height = label.node.offsetHeight;
    }
  }

  setClass(label, name, on) {
    if (label.node.classList.contains(name) === on) return;
    label.node.classList.toggle(name, on);
    this.unmeasured = true;
  }

  setText(label, text) {
    if (label.node.textContent === text) return;
    label.node.textContent = text;
    this.unmeasured = true;
  }

  // place lays the labels out. programs: [{name, x, y, halfWidth,
  // halfHeight, lit, dim}], nearest first, the ones that show only; titles:
  // per ground its corners [{x, y}] (front left, front right, back left),
  // or null for a ground that does not show; links: [{key, kind, text, lit, alone, points}], the
  // most important first. area: the scene's {width, height} in pixels.
  place({ programs, titles, links }, area) {
    const named = programs.filter((program) => this.names.has(program.name));
    const tagged = programs.filter((program) => this.tags.has(program.name));
    for (const program of named) {
      const label = this.names.get(program.name);
      this.setClass(label, 'is-lit', program.lit);
      this.setClass(label, 'is-dim', program.dim);
    }
    for (const program of tagged) this.setClass(this.tags.get(program.name), 'is-dim', program.dim);
    // What does not show has no label.
    const showing = new Set(programs.map((program) => program.name));
    for (const [name, label] of [...this.names, ...this.tags]) if (!showing.has(name)) this.put(label, -1);
    titles.forEach((corners, index) => { if (!corners) this.put(this.titles[index], -1); });
    this.keepNumbers(new Set(links.map((link) => link.key)));
    for (const link of links) {
      const label = this.number(link.key, link.kind);
      this.setText(label, link.text);
      this.setClass(label, 'is-lit', link.lit);
    }
    this.measure();

    const name = (program) => ({ label: this.names.get(program.name), spots: around(program, this.names.get(program.name)), must: true });
    const number = (link) => ({ label: this.numbers.get(link.key), spots: link.points, must: link.alone });
    // What is lit comes first and always shows; the rest goes around it.
    const tag = (program) => ({ label: this.tags.get(program.name), spots: beside(program, this.tags.get(program.name)) });
    const wanted = [
      ...named.filter((program) => program.lit).map(name),
      ...links.filter((link) => link.alone).map(number),
      // A ground's title says whose it is: the names go around it.
      ...titles.map((corners, index) => (corners ? { label: this.titles[index], spots: atCorners(corners, this.titles[index]) } : null)).filter(Boolean),
      ...named.filter((program) => !program.lit).map(name),
      ...tagged.map(tag),
      ...links.filter((link) => !link.alone).map(number),
    ];
    const taken = programs.map(({ x, y, halfWidth, halfHeight }) => ({ left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight }));
    const spots = arrange(wanted.map(({ label, spots: offered, must }) => ({ width: label.width, height: label.height, spots: offered, must })), area, { taken, gap: 5 });
    wanted.forEach(({ label, spots: offered }, index) => this.put(label, spots[index], offered[spots[index]]));
  }

  // put moves a label to its place, or takes it out. A label that changes
  // sides (from above its block to below it) glides instead of jumping.
  put(label, spot, at) {
    label.node.classList.toggle('is-out', spot < 0);
    if (spot < 0) {
      label.at = null;
      return;
    }
    if (label.at && label.spot !== spot) {
      label.shift = { x: label.at.x + label.shift.x - at.x, y: label.at.y + label.shift.y - at.y };
    }
    // A scene that had no size yet gives places that are no numbers.
    if (!Number.isFinite(label.shift.x + label.shift.y)) label.shift = { x: 0, y: 0 };
    label.at = at;
    label.spot = spot;
    this.draw(label);
  }

  draw(label) {
    const left = Math.round(label.at.x + label.shift.x - label.width / 2);
    const top = Math.round(label.at.y + label.shift.y - label.height / 2);
    label.node.style.transform = `translate(${left}px, ${top}px)`;
  }

  // step moves the gliding labels on.
  step() {
    for (const label of [...this.names.values(), ...this.tags.values(), ...this.numbers.values()]) {
      if (!label.at || (label.shift.x === 0 && label.shift.y === 0)) continue;
      const settled = Math.abs(label.shift.x) + Math.abs(label.shift.y) < 1;
      label.shift = settled ? { x: 0, y: 0 } : { x: label.shift.x * (1 - glide), y: label.shift.y * (1 - glide) };
      this.draw(label);
    }
  }
}

// atCorners lists where a ground's title may stand: under the front edge,
// beginning at the left corner or ending at the right one, or over the
// back edge. corners: front left, front right, back left.
function atCorners([frontLeft, frontRight, backLeft], { width, height }) {
  const under = height / 2 + 14; // below the ground's thickness
  return [
    { x: frontLeft.x + width / 2, y: frontLeft.y + under },
    { x: frontRight.x - width / 2, y: frontRight.y + under },
    { x: backLeft.x + width / 2, y: backLeft.y - height / 2 - 4 },
  ];
}

// beside lists where the small label of a connector's plane may stand: to
// the right of its block, or to the left.
function beside({ x, y, halfWidth }, { width }) {
  const away = halfWidth + clearance + width / 2;
  return [{ x: x + away, y }, { x: x - away, y }];
}

// around lists where a program's name may stand: above its block, below
// it, or on either side.
function around({ x, y, halfWidth, halfHeight }, { width, height }) {
  const beside = halfWidth + clearance + width / 2;
  const over = halfHeight + clearance + height / 2;
  return [{ x, y: y - over }, { x, y: y + over }, { x: x + beside, y }, { x: x - beside, y }, { x, y: y - over - height - 4 }];
}
