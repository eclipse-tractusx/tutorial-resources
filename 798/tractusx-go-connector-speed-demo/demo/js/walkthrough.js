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

// The exchange call by call, step by step or in the fast mode (POST /data),
// laid out like an API client (Bruno, Postman):
// the calls on the left; for the chosen one its method and URL with a Send
// button, the request's headers and body, and the answer on the right.
// The server builds and sends the calls (lib/walkthrough.mjs); the page
// only names the step to send. Without Alice and Bob it shows the requests
// and no answers: it never makes one up.

import { el, formatMs } from './dom.js';
import { jsonNodes } from './json.js';

export class WalkthroughView {
  // list: the <ol> of calls; pane: where the chosen call is drawn; tracks:
  // the buttons with a data-track (step by step, fast mode); onSend(id)
  // sends a step, onTrack(track) starts over on a track.
  constructor({ list, pane, reset, tracks, status, onSend, onTrack }) {
    this.list = list;
    this.pane = pane;
    this.resetButton = reset;
    this.tracks = tracks;
    this.status = status;
    this.onSend = onSend;
    this.onTrack = onTrack;
    this.sending = false;
    this.sent = null; // the step whose call is on its way
    this.blockedBy = null; // a race or cold start
    this.selected = null;
  }

  // show draws the server's state of the walkthrough.
  show(state) {
    this.state = state;
    const known = state.steps.some((s) => s.id === this.selected);
    // A fresh start (nothing sent yet) begins at the first call.
    if (!known || !state.steps.some((s) => s.result)) this.selected = state.next ?? state.steps[0].id;
    this.draw();
  }

  // problem says why the server refused a step, in place of the status.
  problem(message) {
    this.status.textContent = message;
  }

  setReady(ready) {
    if (!this.state || this.state.ready === ready) return;
    this.state.ready = ready;
    this.draw();
  }

  setBlocked(act) {
    this.blockedBy = act;
    if (this.state) this.draw();
  }

  // setSending: step is the one whose call is on its way, or null when the
  // walkthrough starts over.
  setSending(sending, step = null) {
    this.sending = sending;
    this.sent = step;
    if (this.state) this.draw();
  }

  select(id, focus) {
    this.selected = id;
    this.draw(focus);
  }

  // draw renders the list and the chosen call, keeping the keyboard focus
  // on the same control.
  draw(focus = focusedKey(this.list, this.pane)) {
    if (!this.state) return;
    const { steps } = this.state;
    this.list.replaceChildren(...steps.map((step, index) => this.item(step, index)));
    const index = steps.findIndex((s) => s.id === this.selected);
    this.pane.replaceChildren(...this.call(steps[index], index));
    this.resetButton.disabled = this.sending;
    for (const button of this.tracks.querySelectorAll('[data-track]')) {
      button.setAttribute('aria-pressed', String(button.dataset.track === this.state.track));
      button.disabled = this.sending;
    }
    this.status.textContent = this.statusText();
    this.refocus(focus);
  }

  // refocus puts the focus back where it was. Send is disabled while its
  // call runs, so after a send the focus goes to "Next" when the exchange
  // moved on, and back to Send otherwise.
  refocus(focus) {
    if (this.sending) return;
    const wanted = focus ?? this.afterSend;
    this.afterSend = null;
    if (!wanted) return;
    const find = (key) => this.pane.parentElement.querySelector(`[data-focus="${key}"]:not(:disabled)`);
    (find(wanted) ?? find('send'))?.focus();
  }

  indexOf(id) {
    return this.state.steps.findIndex((s) => s.id === id);
  }

  isDone(step, index) {
    const next = this.state.next === null ? Infinity : this.indexOf(this.state.next);
    return Boolean(step.result) && index < next;
  }

  item(step, index) {
    const done = this.isDone(step, index);
    const isNext = step.id === this.state.next;
    const chosen = step.id === this.selected;
    const classes = ['client__step', done ? 'is-done' : '', isNext ? 'is-next' : ''].filter(Boolean).join(' ');
    return el('li', {},
      el('button', { class: classes, type: 'button', 'aria-current': chosen ? 'true' : null, 'data-focus': `step-${step.id}` },
      el('span', { class: 'client__num', 'aria-hidden': 'true', text: done ? '✓' : String(index + 1) }),
      methodBadge(step.request.method),
      el('span', { class: 'client__name' }, step.title, step.optional ? el('span', { class: 'client__optional', text: ' (optional)' }) : null),
      step.result ? el('span', { class: 'client__code', text: String(step.result.status) }) : null));
  }

  // call draws the chosen step: what it is for, the URL bar, the request
  // and the answer.
  call(step, index) {
    const reason = this.blockReason(step);
    // A step that was sent can be sent again; the hint says what that does.
    const hint = reason ?? this.againHint(step, index);
    const hintID = `walk-hint-${step.id}`;
    return [
      el('header', { class: 'client__head' },
        el('h3', {}, `${index + 1}. ${step.title}`, step.optional ? el('span', { class: 'tx-chip walk__optional', text: 'optional' }) : null),
        el('span', { class: 'client__actor' }, el('span', { class: 'dot dot--go', 'aria-hidden': 'true' }), `${step.actor} · ${step.role}`),
        el('p', { class: 'tx-muted client__why', text: step.why })),
      el('div', { class: 'urlbar' },
        methodBadge(step.request.method),
        el('code', { class: 'urlbar__url' }, ...urlNodes(step.request.url)),
        el('button', { class: 'tx-btn tx-btn--primary urlbar__send', type: 'button', 'data-focus': 'send', 'data-send': step.id,
          disabled: Boolean(reason), 'aria-describedby': hint ? hintID : null,
          text: this.sending && step.id === this.sent ? 'Sending…' : (step.result ? 'Send again' : 'Send') })),
      el('p', { class: 'urlbar__hint', id: hintID, text: hint ?? '' }),
      el('div', { class: 'client__panes' }, this.requestPane(step.request), this.responsePane(step, index)),
    ];
  }

  // blockReason says why this step can't be sent now, or null when it can.
  // The order of the steps is the server's to say (step.blocked).
  blockReason(step) {
    if (!this.state.ready) return 'Alice and Bob are not both running, so nothing can be sent. Start the stack to send the calls.';
    if (this.blockedBy) return `Wait: the ${this.blockedBy === 'race' ? 'race' : 'cold start'} is running.`;
    if (this.sending) return 'Sending…';
    return step.blocked;
  }

  // againHint says what sending a step a second time does, or null for a
  // step that was not sent yet.
  againHint(step, index) {
    if (!this.isDone(step, index)) return null;
    if (step.startsOver) return 'Sending this again asks for a new access: the steps after it start over.';
    return 'Sent. You can send it again; the exchange stays where it is.';
  }

  requestPane({ method, headers, body }) {
    return el('section', { class: 'pane', 'aria-label': 'Request' },
      el('h4', { class: 'pane__head' }, 'Request'),
      el('p', { class: 'pane__label', text: 'Headers' }),
      el('dl', { class: 'headers' }, ...Object.entries(headers).flatMap(([name, value]) => [el('dt', { text: name }), el('dd', { text: value })])),
      el('p', { class: 'pane__label' }, 'Body', body !== null ? el('span', { class: 'pane__type', text: 'JSON' }) : null),
      body !== null
        ? codeBlock('Request body', jsonNodes(body))
        : el('p', { class: 'pane__empty', text: `No body: a ${method} sends none.` }));
  }

  responsePane(step, index) {
    const { result } = step;
    if (!result) {
      const why = this.state.ready ? 'Press Send to see what comes back.' : 'Nothing sent: the connectors are not running.';
      return el('section', { class: 'pane', 'aria-label': 'Response' },
        el('h4', { class: 'pane__head' }, 'Response'),
        el('p', { class: 'pane__empty pane__empty--wait', text: why }));
    }
    const ok = result.status >= 200 && result.status <= 299;
    // The server sends a long text as its first characters and an ellipsis.
    const preview = result.text?.endsWith('…') ? `Shown: the first ${result.text.length - 1} characters of ${formatBytes(result.size)}.` : null;
    const notes = [result.note, preview, result.cut ? 'The answer was longer than the page reads (64 KiB).' : null].filter(Boolean);
    return el('section', { class: 'pane', 'aria-label': 'Response' },
      el('h4', { class: 'pane__head' }, 'Response',
        el('span', { class: 'pane__meta' },
          el('span', { class: `status-pill ${ok ? 'is-ok' : 'is-error'}`, text: `${result.status} ${statusWord(result.status)}` }),
          el('span', { text: formatMs(result.ms) }),
          el('span', { text: formatBytes(result.size) }))),
      answerHeaders(result),
      codeBlock('Response body', answerNodes(result)),
      notes.length ? el('p', { class: 'pane__note', text: notes.join(' ') }) : null,
      this.nextLink(step, index));
  }

  // nextLink offers the next call once this one moved the exchange on.
  nextLink(step, index) {
    const { steps, next } = this.state;
    if (!this.isDone(step, index) || next === null) return null;
    const nextIndex = this.indexOf(next);
    return el('div', { class: 'pane__foot' },
      el('button', { class: 'tx-btn tx-btn--secondary', type: 'button', 'data-focus': 'next', 'data-select': next,
        text: `Next: ${nextIndex + 1}. ${steps[nextIndex].title} →` }));
  }

  statusText() {
    const { ready, failed, steps, next } = this.state;
    if (!ready) return 'Alice and Bob are not running: these are the calls the exchange makes. Start the stack to send them.';
    if (this.blockedBy) return `Waiting: the ${this.blockedBy === 'race' ? 'race' : 'cold start'} is running.`;
    if (this.sending) return this.sent ? `Sending step ${this.indexOf(this.sent) + 1}…` : 'Starting over…';
    if (failed) return steps[this.indexOf(next)]?.blocked ?? `${failed} Start over to try again.`;
    if (next === null) return this.doneText();
    const nextIndex = this.indexOf(next);
    const step = steps[nextIndex];
    const status = step.result?.status;
    if (status !== undefined && (status < 200 || status > 299)) return `Step ${nextIndex + 1} was answered with ${status}: see the response. You can send it again.`;
    if (step.id === 'check' && step.result) return `The access is ${step.result.json?.state ?? 'not ready'} yet: send step ${nextIndex + 1} again.`;
    if (status === 202) return `Bob's connector is still opening the connection: send step ${nextIndex + 1} again.`;
    return nextIndex === 0 ? 'Press Send to make the first call.' : `Step ${nextIndex} done. Next: step ${nextIndex + 1}.`;
  }

  doneText() {
    const { steps, track } = this.state;
    if (track === 'fast') {
      const ms = (id) => formatMs(steps.find((s) => s.id === id).result.ms);
      return `Done: Bob has Alice's data. Step 4 took ${ms('data')}; step 5, the same call through the connection that was already open, took ${ms('again')}.`;
    }
    const sent = steps.filter((s) => s.result);
    const ms = sent.reduce((sum, s) => sum + s.result.ms, 0);
    return `Done: Bob has Alice's data after ${sent.length} calls, ${formatMs(ms)} of waiting for answers in all.`;
  }

  // wire handles the clicks in the list and the pane (choosing a call,
  // sending it, going on to the next) and the track buttons.
  wire() {
    this.tracks.addEventListener('click', (event) => {
      const button = event.target.closest('[data-track]');
      if (button && !button.disabled && button.dataset.track !== this.state?.track) this.onTrack(button.dataset.track);
    });
    this.list.addEventListener('click', (event) => {
      const button = event.target.closest('[data-focus^="step-"]');
      if (button) this.select(button.dataset.focus.slice('step-'.length), button.dataset.focus);
    });
    this.pane.addEventListener('click', (event) => {
      const send = event.target.closest('[data-send]');
      if (send && !send.disabled) {
        // The next step moves the exchange on: "Next" is then the button
        // to press. A step sent again leaves the focus on Send.
        this.afterSend = send.dataset.send === this.state.next ? 'next' : 'send';
        return this.onSend(send.dataset.send);
      }
      const next = event.target.closest('[data-select]');
      if (next) this.select(next.dataset.select, 'send');
      return undefined;
    });
  }
}

// statusWord names a status on the pill: 202 is the connector saying "not
// yet, ask again", not an error and not the data.
const statusWord = (status) => {
  if (status === 202) return 'Accepted';
  return status >= 200 && status <= 299 ? 'OK' : 'error';
};

// answerHeaders lists the headers the walkthrough reads: Location (where the
// access is) and Link (the access the fast mode used).
function answerHeaders({ location, link }) {
  const shown = [['Location', location], ['Link', link]].filter(([, value]) => value);
  if (!shown.length) return null;
  return el('dl', { class: 'headers headers--answer' }, ...shown.flatMap(([name, value]) => [el('dt', { text: name }), el('dd', { text: value })]));
}

const methodBadge = (method) => el('span', { class: `method method--${method.toLowerCase()}`, text: method });

// urlNodes marks a part of the URL that is filled in later, such as
// {access id from step 4}, as Bruno marks its variables.
function urlNodes(url) {
  return url.split(/(\{[^}]+\})/).filter(Boolean).map((part) => (part.startsWith('{') ? el('span', { class: 'urlbar__var', text: part }) : part));
}

function answerNodes(result) {
  if (result.json !== undefined) return result.json === null ? [el('span', { class: 'json-punct', text: '(empty)' })] : jsonNodes(result.json);
  if (!result.text) return [el('span', { class: 'json-punct', text: '(empty)' })];
  return [result.text];
}

// codeBlock is focusable, so a keyboard can scroll a long body.
const codeBlock = (label, nodes) => el('pre', { class: 'code', tabindex: '0', 'aria-label': label }, el('code', {}, ...nodes));

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '';
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KiB`;
}

function focusedKey(...roots) {
  const active = document.activeElement;
  return roots.some((root) => root.contains(active)) ? active.dataset.focus ?? null : null;
}
