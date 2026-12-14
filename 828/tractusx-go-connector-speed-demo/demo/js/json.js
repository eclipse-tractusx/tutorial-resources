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

// JSON as an API client prints it: indented by two spaces, with keys,
// strings, numbers and literals told apart. Built from the value itself
// into text nodes and spans, so nothing in an answer is ever read as HTML.

import { el } from './dom.js';

const step = '  ';
const token = (kind, text) => el('span', { class: `json-${kind}`, text });

// jsonNodes returns the nodes that print value, its nested lines starting
// at indent.
export function jsonNodes(value, indent = '') {
  if (value === null || typeof value === 'boolean') return [token('literal', String(value))];
  if (typeof value === 'number') return [token('number', String(value))];
  if (typeof value === 'string') return [token('string', JSON.stringify(value))];
  if (Array.isArray(value)) return block('[', ']', value.map((item) => [item]), indent);
  if (typeof value === 'object') return block('{', '}', Object.entries(value).filter(([, v]) => v !== undefined), indent);
  return [token('literal', 'null')];
}

// block prints an array (entries of [item]) or an object (entries of
// [key, value]) one entry per line.
function block(open, close, entries, indent) {
  if (!entries.length) return [token('punct', open + close)];
  const inner = indent + step;
  const nodes = [token('punct', open), '\n'];
  entries.forEach((entry, index) => {
    nodes.push(inner);
    if (entry.length === 2) nodes.push(token('key', JSON.stringify(entry[0])), token('punct', ': '));
    nodes.push(...jsonNodes(entry[entry.length - 1], inner));
    if (index < entries.length - 1) nodes.push(token('punct', ','));
    nodes.push('\n');
  });
  nodes.push(indent, token('punct', close));
  return nodes;
}
