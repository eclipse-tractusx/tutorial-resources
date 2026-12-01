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

// One call in full: who sent it to whom, how it was answered, how long that
// took, what was sent and what came back. The dashboard hides every token
// and secret before a body reaches the page (lib/shown.mjs).

import { el, formatMs } from './dom.js';
import { dataURL } from './recorded.js';

const sizeOf = (bytes) => (bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KiB`);

function pane(title, body, why) {
  const note = body ? `${body.type ?? 'no content type'} · ${sizeOf(body.size)}${body.cut ? ' · cut' : ''}` : 'no body';
  return el('section', { class: 'call-dialog__pane' },
    el('h4', {}, title, el('span', { class: 'tx-muted', text: note })),
    body ? el('pre', { class: 'code', tabindex: '0', text: body.text }) : null,
    !body && why ? el('p', { class: 'tx-muted call-dialog__empty', text: why }) : null);
}

// Why an answer has no body. An empty answer looks like a capture that
// missed it, so the dialog says what happened. DSP leaves the body of an
// acknowledgement open: the EDC sends none, the Go connector sends the
// process's state back.
function emptyAnswer(call) {
  if (call.status === null) return 'No answer has come back yet.';
  if (call.method === 'HEAD' || call.status === 204 || call.status === 304) return `The answer was ${call.status}, which never carries a body.`;
  if (call.api === 'DSP' && call.status < 300) {
    return `The receiver answered ${call.status} with an empty body: it took the message and acknowledged it with the status alone. DSP allows that; the EDC does it, the Go connector sends the process's state back instead.`;
  }
  return `The receiver answered ${call.status} with an empty body.`;
}

// How the dashboard knew the sender.
const howText = {
  socket: 'The sender is the program that owns the calling connection.',
  tag: 'The sender is this dashboard: it tags its own calls.',
  token: 'The connection was closed already: the sender is the one who issued the call\'s token.',
  address: 'The connection was closed already: the sender is the provider whose data was asked for.',
};

// Why a call cannot be shown, as the dashboard answers (server.mjs).
function missingText(reason, kept) {
  if (reason === 'dropped') {
    return `The dashboard keeps the last ${kept.toLocaleString('en-GB')} calls in memory, and this one is older. `
      + 'The newest call of each kind stays, so "Since the start" opens it; this one has a newer call of its kind.';
  }
  if (reason === 'restarted' || reason === 'unknown') {
    return 'The dashboard has restarted since this page loaded, and it keeps the calls in memory only. Reload the page to see the calls since then.';
  }
  return 'The dashboard did not answer. Is its server still running?';
}

export class CallDetail {
  // since says which run of the dashboard the page's call ids are from.
  constructor({ programs, since }) {
    Object.assign(this, { programs, since });
    this.body = el('div', { class: 'call-dialog__body' });
    const close = el('button', { class: 'tx-btn tx-btn--ghost', type: 'button', text: 'Close' });
    this.dialog = el('dialog', { class: 'call-dialog tx-card', 'aria-label': 'One call' }, this.body, el('div', { class: 'call-dialog__foot' }, close));
    close.addEventListener('click', () => this.dialog.close());
    // A click on the backdrop closes it, as people expect of a dialog.
    this.dialog.addEventListener('click', (event) => { if (event.target === this.dialog) this.dialog.close(); });
    document.body.append(this.dialog);
  }

  nameOf(program) {
    return this.programs[program]?.label ?? 'Unknown sender';
  }

  async open(id) {
    const query = this.since === undefined ? '' : `?since=${encodeURIComponent(this.since)}`;
    const res = await fetch(dataURL(`/api/calls/${encodeURIComponent(id)}${query}`), { cache: 'no-store' }).catch(() => null);
    const answer = res ? await res.json().catch(() => null) : null;
    const call = res?.ok ? answer : null;
    this.body.replaceChildren(...(call ? this.parts(call) : [el('p', { text: missingText(answer?.reason, answer?.kept ?? 0) })]));
    if (!this.dialog.open) this.dialog.showModal();
  }

  parts(call) {
    const answered = call.status === null ? 'no answer yet' : `${call.status} after ${formatMs(call.ms)}`;
    return [
      el('p', { class: 'tx-eyebrow', text: `${this.nameOf(call.from)} → ${this.nameOf(call.to)} · ${call.api}` }),
      el('h3', { class: 'call-dialog__title' }, el('span', { class: 'call__method', text: call.method }), el('code', { text: call.path })),
      el('p', { class: 'call-dialog__facts' },
        el('strong', { text: answered }), ` · sent at ${new Date(call.at).toLocaleTimeString('en-GB')}`,
        call.lane ? ` · flow ${call.flow + 1} of its pairing` : ''),
      el('p', { class: 'tx-muted call-dialog__how', text: howText[call.how] ?? 'The sender could not be told.' }),
      el('div', { class: 'call-dialog__panes' }, pane('Sent', call.request), pane('Came back', call.answer, emptyAnswer(call))),
    ];
  }
}
