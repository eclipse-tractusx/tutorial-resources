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

// One data exchange through the Go connector's Simple Management API, one
// call at a time: Alice puts her data into her backend and publishes an
// offer for it, Bob gets the data, either step by step or in the fast mode
// (POST /data, ADR-0037). The page only names
// the next step; the server holds the dataset and access ids and builds
// every request itself, so the page cannot point a call anywhere else.

import { randomUUID } from 'node:crypto';

import { partsOf } from './backend.mjs';
import { goAccessRequest, goOffer, simpleAPI } from './drivers.mjs';
import { exchange, redact } from './exchange.mjs';

// What a Bearer key looks like on the page: the keys are dev keys, but the
// page is meant to be shown on a projector and recorded.
const keyShown = (connector) => `Bearer <${connector.label}'s API key>`;
const accessPlaceholder = '{access id from step 4}';
const shownTextLimit = 8 * 1024;
const unfinished = ['PENDING', 'NEGOTIATING', 'TRANSFERRING'];
// The fast mode waits for the connection; this is shorter than exchange()'s
// 30 s timeout, so a slow set-up answers 202 instead of timing out.
const fastWait = '25s';

// The first step goes to Alice's backend, not to a connector: that is
// where a company's data lies before it shares any of it.
const store = {
  id: 'store', actor: 'provider', to: 'backend', title: 'Alice puts her data into her backend',
  why: 'No connector yet: the data lies in Alice\'s own backend, a plain HTTP server in her network. Her connector fetches it from there for those who hold a contract.',
  request: (w) => ({ method: 'PUT', path: `/alice/${w.datasetId}`, body: partsOf('Alice') }),
};
const publish = {
  id: 'publish', actor: 'provider', title: 'Alice publishes an offer',
  why: 'One call: the dataset, where its data lies (the address of step 1), and the Catena-X policies for access and usage.',
  request: (w) => ({ method: 'PUT', path: `/offers/${w.datasetId}`, body: goOffer(w.datasetId, `${w.backend}/alice/${w.datasetId}`) }),
};
const catalog = {
  id: 'catalog', actor: 'consumer', title: 'Bob looks into Alice\'s catalog',
  why: 'This is how Bob\'s application finds the offer: which dataset Alice has for him and under which policy. Without it he would not know what to ask for.',
  request: (w) => ({ method: 'POST', path: '/catalog/query', body: catalogQuery(w.provider.peer) }),
};
const fastRead = (w) => ({ method: 'POST', path: `/data?wait=${fastWait}`, body: goAccessRequest(w.provider.peer, w.datasetId) });

// The steps of each track, in order. optional: the exchange works without it.
const tracks = {
  steps: [store, publish, catalog, {
    // Asked again, this is a new access: the steps after it start over.
    id: 'access', actor: 'consumer', startsAccess: true, title: 'Bob asks for access',
    why: 'One call starts it all: Bob\'s connector picks the offer, negotiates the contract and starts a pull transfer.',
    request: (w) => ({ method: 'POST', path: '/access', body: goAccessRequest(w.provider.peer, w.datasetId) }),
  }, {
    id: 'check', actor: 'consumer', title: 'Bob checks the access',
    why: 'Ask again until the state is READY. The answer carries the agreement and the transfer.',
    request: (w) => ({ method: 'GET', path: `/access/${w.accessId ?? accessPlaceholder}` }),
  }, {
    id: 'read', actor: 'consumer', title: 'Bob reads the data',
    why: 'Through his own connector, which adds the token: Bob\'s application never handles one.',
    request: (w) => ({ method: 'GET', path: `/access/${w.accessId ?? accessPlaceholder}/data` }),
  }, {
    id: 'end', actor: 'consumer', optional: true, title: 'Bob ends the access',
    why: 'Optional clean-up: the transfer ends and Alice\'s connector revokes the token.',
    request: (w) => ({ method: 'DELETE', path: `/access/${w.accessId ?? accessPlaceholder}` }),
  }],
  fast: [store, publish, catalog, {
    id: 'data', actor: 'consumer', title: 'Bob asks for the data',
    why: 'The fast mode: one call. Bob\'s connector negotiates, starts the transfer, waits until it is ready and answers with the data itself.',
    request: fastRead,
  }, {
    id: 'again', actor: 'consumer', title: 'Bob asks again',
    why: 'The same call. The connection is open: Bob\'s connector holds the agreement, the transfer and the token, and goes straight to Alice\'s data plane.',
    request: fastRead,
  }],
};

export const trackIDs = Object.keys(tracks);
export const stepIDs = [...new Set(Object.values(tracks).flat().map((step) => step.id))];
// The steps whose answer is the provider's data, shown as its first characters.
const dataSteps = new Set(['read', 'data', 'again']);
// The fast-mode steps: a 202 means the connection is still being set up.
const fastSteps = new Set(['data', 'again']);

const catalogQuery = (peer) => ({ dataspace: 'catena-x', counterPartyId: peer.id, counterPartyAddress: peer.root });

const accepted = (answer) => answer.status >= 200 && answer.status <= 299;

export class WalkthroughError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export class Walkthrough {
  // provider and consumer are Go connectors from participants.mjs; backend
  // is the address of the provider's backend.
  constructor({ provider, consumer, backend, send = exchange }) {
    this.provider = provider;
    this.consumer = consumer;
    this.backend = backend;
    this.send = send;
    this.running = false;
    this.reset();
  }

  // reset starts over with a new dataset, on the named track or, without
  // one, on the same track.
  reset(track = this.track ?? 'steps') {
    if (!trackIDs.includes(track)) throw new WalkthroughError(400, 'No such track.');
    this.track = track;
    this.steps = tracks[track];
    this.datasetId = `step-by-step-${randomUUID().slice(0, 8)}`;
    this.accessId = null;
    this.next = 0;
    this.results = {};
    this.failed = null;
  }

  // view is what the page draws: every step with its request and, once run,
  // its answer.
  view() {
    return {
      track: this.track,
      tracks: trackIDs,
      datasetId: this.datasetId,
      next: this.steps[this.next]?.id ?? null,
      failed: this.failed,
      steps: this.steps.map((step, index) => ({
        id: step.id,
        title: step.title,
        why: step.why,
        optional: Boolean(step.optional),
        actor: this.connectorOf(step).label,
        role: step.actor,
        request: this.shownRequest(step),
        result: this.results[step.id] ?? null,
        blocked: this.blockedReason(index),
        startsOver: Boolean(step.startsAccess) && index < this.next,
      })),
    };
  }

  connectorOf(step) {
    return step.actor === 'provider' ? this.provider : this.consumer;
  }

  // addressOf is where a step's call goes and the key it carries: the
  // Simple Management API of the step's connector, or the backend, which
  // asks for no key.
  addressOf(step, path) {
    if (step.to === 'backend') return { url: `${this.backend}${path}`, key: null };
    const connector = this.connectorOf(step);
    return { url: `${connector.url}${simpleAPI}${path}`, key: connector.key };
  }

  shownRequest(step) {
    const { method, path, body } = step.request(this);
    const { url, key } = this.addressOf(step, path);
    // The headers exchange() sends, with the key replaced.
    const headers = {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(key ? { Authorization: keyShown(this.connectorOf(step)) } : {}),
    };
    return { method, url, headers, body: body ?? null };
  }

  // blockedReason says why the step at index can't be sent now, or null
  // when it can: the next step, and every step before it, again.
  blockedReason(index) {
    if (index > this.next) return `Send step ${this.next + 1} first.`;
    if (!this.failed || index < this.next || this.steps[index].startsAccess) return null;
    const access = this.steps.findIndex((step) => step.startsAccess);
    return access < 0 ? `${this.failed} Start over to try again.` : `${this.failed} Send step ${access + 1} again, or start over.`;
  }

  // run sends the step named id: the next one of the track, or one that was
  // sent before. Only the next one moves the exchange on. Asking for access
  // again takes the exchange back to that step, as the steps after it
  // belong to the access before.
  async run(id) {
    if (this.running) throw new WalkthroughError(409, 'A step is still running.');
    const index = this.steps.findIndex((step) => step.id === id);
    if (index < 0) throw new WalkthroughError(404, 'No such step.');
    const blocked = this.blockedReason(index);
    if (blocked) throw new WalkthroughError(409, blocked);
    const step = this.steps[index];
    const { method, path, body } = step.request(this);
    const { url, key } = this.addressOf(step, path);
    this.running = true;
    try {
      const answer = await this.send({ method, url, headers: key ? { Authorization: key } : {}, body });
      const result = this.shown(step, answer);
      this.results[step.id] = result;
      if (step.startsAccess && accepted(answer)) this.backTo(index);
      if (index === this.next) this.advance(step, answer, result);
      return result;
    } finally {
      this.running = false;
    }
  }

  // backTo forgets what followed the step at index: the access and the
  // answers of the later steps.
  backTo(index) {
    this.next = index;
    this.accessId = null;
    this.failed = null;
    for (const later of this.steps.slice(index + 1)) delete this.results[later.id];
  }

  advance(step, answer, result) {
    if (!accepted(answer)) return;
    // 202 from the fast mode: the connection is not ready yet, ask again.
    if (fastSteps.has(step.id) && answer.status === 202) return;
    if (step.id === 'access') this.accessId = typeof result.json?.id === 'string' ? result.json.id : null;
    if (step.id === 'access' && !this.accessId) {
      this.failed = 'The answer had no access id.';
      return;
    }
    if (step.id === 'check') {
      const state = result.json?.state;
      if (unfinished.includes(state)) return; // ask again
      if (state !== 'READY') {
        this.failed = `The access ended as ${state ?? 'unknown'}${result.json?.error ? `: ${result.json.error}` : ''}.`;
        return;
      }
    }
    this.next += 1;
  }

  // shown turns an answer into what the page may see: JSON without tokens,
  // the catalog cut down to this walkthrough's dataset, data as its size and
  // its first characters.
  shown(step, answer) {
    const result = { status: answer.status, ms: Math.round(answer.ms * 10) / 10, location: answer.location ?? null, link: answer.link ?? null, size: answer.bytes.length, cut: answer.cut };
    const text = answer.bytes.toString('utf8');
    // A 2xx from a data step is the provider's data; a 202 or an error from
    // the fast mode is the connector's own JSON.
    const isData = dataSteps.has(step.id) && answer.status >= 200 && answer.status <= 299 && !(fastSteps.has(step.id) && answer.status === 202);
    if (isData) return { ...result, ...dataShown(text) };
    let json;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      return { ...result, text: preview(text) };
    }
    if (step.id === 'catalog') return { ...result, ...this.catalogShown(json) };
    const safe = redact(json);
    if ((JSON.stringify(safe) ?? '').length > shownTextLimit) {
      return { ...result, json: pick(safe), note: 'A long answer: shown are its id, state and error only.' };
    }
    return { ...result, json: safe };
  }

  catalogShown(json) {
    const datasets = Array.isArray(json?.datasets) ? json.datasets : null;
    if (!datasets) return { json: redact(json) };
    const ours = datasets.filter((d) => d?.id === this.datasetId);
    const others = datasets.length - ours.length;
    return {
      json: redact({ ...json, datasets: ours }),
      note: `Shown: this walkthrough's dataset${ours.length ? '' : ' (not in the catalog)'}. ${others} other dataset${others === 1 ? '' : 's'} left out.`,
    };
  }
}

// pick keeps the fields the walkthrough relies on, for an answer too long
// to show whole.
const pick = (json) => (json && typeof json === 'object' ? { id: json.id, state: json.state, error: json.error } : null);

const preview = (text) => (text.length > 64 ? `${text.slice(0, 64)}…` : text);

// dataShown is the provider's data on the page: as JSON when it is a JSON
// document of a size a person reads, else its first characters.
function dataShown(text) {
  if (text.length > shownTextLimit) return { text: preview(text) };
  try {
    const json = JSON.parse(text);
    return json !== null && typeof json === 'object' ? { json } : { text: preview(text) };
  } catch {
    return { text: preview(text) };
  }
}
