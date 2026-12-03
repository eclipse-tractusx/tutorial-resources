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

// A list of calls as the page shows it in two places: under a lane of the
// race and beside the dataspace view. Each row is one call (or one call
// made several times), with a mark for its state: sent, answered, failed.
// A row is a button: it opens what was sent and what came back.

import { sectionsOf } from './calls.js';
import { el, formatMs } from './dom.js';

const marks = {
  waiting: { text: '…', label: 'sent, no answer yet' },
  failed: { text: '✕', label: 'answered with an error' },
  // Sent on a connection the other side had closed, say: the sender then
  // sends it again, and that one is a call of its own.
  lost: { text: '∅', label: 'never answered' },
  done: { text: '✓', label: 'answered' },
};

function stateOf(row) {
  if (row.lost > 0 && row.lost === row.failed) return 'lost';
  if (row.failed > 0) return 'failed';
  return row.waiting > 0 ? 'waiting' : 'done';
}

function timeOf(row) {
  const answered = row.count - row.waiting - row.lost;
  if (answered <= 0) return row.lost > 0 ? 'never answered' : '';
  return row.count === 1 ? formatMs(row.ms) : `${formatMs(row.ms / answered)} each`;
}

export class CallList {
  // programs: {name: {label, kind}}; onOpen(id) shows one call.
  constructor({ programs, onOpen }) {
    Object.assign(this, { programs, onOpen });
    this.node = el('div', { class: 'calls' });
    this.groups = new Map(); // "from>to>api" → {node, list, rows: Map}
  }

  nameOf(program) {
    return this.programs[program]?.label ?? 'Unknown sender';
  }

  // show draws calls; rows that are there already are updated in place, so
  // a button keeps the focus while its count goes up.
  show(calls) {
    const sections = sectionsOf(calls);
    const wanted = new Set(sections.map((s) => `${s.from}>${s.to}>${s.api}`));
    for (const [key, group] of this.groups) {
      if (wanted.has(key)) continue;
      group.node.remove();
      this.groups.delete(key);
    }
    for (const section of sections) this.showSection(section);
  }

  showSection(section) {
    const key = `${section.from}>${section.to}>${section.api}`;
    let group = this.groups.get(key);
    if (!group) {
      const list = el('ul', { class: 'calls__rows' });
      const node = el('section', { class: 'calls__group' },
        el('h4', { class: 'calls__who' },
          el('span', { class: `dot dot--${this.programs[section.from]?.kind ?? 'unknown'}`, 'aria-hidden': 'true' }),
          `${this.nameOf(section.from)} → ${this.nameOf(section.to)}`,
          el('span', { class: 'calls__api', text: section.api })),
        list);
      group = { node, list, rows: new Map() };
      this.groups.set(key, group);
      this.node.append(node);
    }
    for (const row of section.rows) this.showRow(group, row);
  }

  showRow(group, row) {
    const key = `${row.method} ${row.path}`;
    let parts = group.rows.get(key);
    if (!parts) {
      parts = {
        mark: el('span', { class: 'call__mark' }),
        count: el('span', { class: 'call__count' }),
        time: el('span', { class: 'call__time' }),
      };
      parts.button = el('button', { class: 'call', type: 'button' },
        parts.mark, el('span', { class: 'call__method', text: row.method }), el('code', { class: 'call__path', text: row.path }), parts.count, parts.time);
      parts.button.addEventListener('click', () => this.onOpen(parts.lastID));
      group.rows.set(key, parts);
      group.list.append(el('li', {}, parts.button));
    }
    const state = stateOf(row);
    parts.lastID = row.lastID;
    parts.mark.textContent = marks[state].text;
    parts.mark.className = `call__mark is-${state}`;
    parts.mark.setAttribute('aria-label', marks[state].label);
    parts.count.textContent = row.count > 1 ? `× ${row.count}` : '';
    parts.time.textContent = timeOf(row);
  }
}
