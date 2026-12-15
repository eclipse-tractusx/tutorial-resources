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

// Horizontal bars on one shared axis, each labelled with its value at its
// end. A row may tick while it runs (a connector starting, a provider
// publishing) and stops at its final value.
//
// A row: {key, kind, label, sub, value} or, while it runs,
// {key, kind, label, sub, startedAt, finalMs?} with startedAt on the
// performance.now() clock.

import { animate, el, formatMs, niceCeil } from './dom.js';

export class Bars {
  constructor(root, { format = formatMs, empty = '' } = {}) {
    Object.assign(this, { root, format, empty });
    this.rows = new Map();
    this.drawn = new Map();
    this.ticking = false;
    this.onDone = null;
    this.draw();
  }

  clear(empty = this.empty) {
    this.empty = empty;
    this.rows.clear();
    this.draw();
  }

  set(rows, empty = this.empty) {
    this.empty = empty;
    this.rows = new Map(rows.map((row) => [row.key, row]));
    this.drawn.clear(); // labels may differ under the same key: build anew
    this.draw();
  }

  update(key, patch) {
    this.rows.set(key, { ...this.rows.get(key), key, ...patch });
    this.tick();
  }

  // play shows rows that tick until their finalMs, then calls onDone.
  play(rows, onDone) {
    this.onDone = onDone;
    this.set(rows);
    this.tick();
  }

  running() {
    return [...this.rows.values()].some((row) => this.isRunning(row));
  }

  isRunning(row) {
    if (row.startedAt === undefined) return false;
    return row.finalMs === undefined || performance.now() - row.startedAt < row.finalMs;
  }

  valueOf(row) {
    if (row.startedAt === undefined) return row.value;
    const elapsed = performance.now() - row.startedAt;
    return row.finalMs === undefined ? elapsed : Math.min(elapsed, row.finalMs);
  }

  tick() {
    if (this.ticking) return this.draw();
    this.ticking = true;
    animate(() => this.draw(), () => {
      const still = this.running();
      if (!still) {
        this.ticking = false;
        this.finish();
      }
      return still;
    });
    return undefined;
  }

  finish() {
    const done = this.onDone;
    this.onDone = null;
    if (done) done();
  }

  draw() {
    if (this.rows.size === 0) {
      this.drawn.clear();
      this.root.replaceChildren(el('p', { class: 'empty tx-muted', text: this.empty }));
      return;
    }
    const values = [...this.rows.values()].map((row) => this.valueOf(row) ?? 0);
    const axisMax = niceCeil(Math.max(...values));
    if (this.drawn.size !== this.rows.size || [...this.rows.keys()].some((key) => !this.drawn.has(key))) this.build();
    for (const [key, row] of this.rows) {
      const parts = this.drawn.get(key);
      const value = this.valueOf(row) ?? 0;
      parts.fill.style.width = `${Math.max(0.4, (value / axisMax) * 100)}%`;
      parts.value.style.left = `${Math.min(100, (value / axisMax) * 100)}%`;
      parts.value.textContent = this.format(value);
      parts.row.classList.toggle('is-running', this.isRunning(row));
    }
    this.axisEnd.textContent = this.format(axisMax);
  }

  build() {
    this.drawn.clear();
    const rows = [...this.rows.values()].map((row) => {
      const fill = el('div', { class: 'bar-row__fill' });
      const value = el('span', { class: 'bar-row__value' });
      const node = el('div', { class: 'bar-row' },
        el('div', { class: 'bar-row__label' },
          el('span', { class: `dot dot--${row.kind}`, 'aria-hidden': 'true' }),
          el('span', {}, el('strong', { text: row.label }), row.sub ? el('span', { class: 'tx-muted', text: ` ${row.sub}` }) : null)),
        el('div', { class: 'bar-row__track' }, fill, value));
      this.drawn.set(row.key, { row: node, fill, value });
      return node;
    });
    this.axisEnd = el('span', {});
    this.root.replaceChildren(...rows, el('div', { class: 'axis', 'aria-hidden': 'true' }, el('span', { text: '0' }), this.axisEnd));
  }
}
