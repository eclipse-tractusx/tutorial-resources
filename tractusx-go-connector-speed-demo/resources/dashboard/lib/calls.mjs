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

// The call log: every HTTP call the capture saw between the programs of the
// demo, with who sent it, who answered, how long that took, and which
// pairing of the race it belongs to. The page shows it under each lane and
// in the dataspace view.
//
// A call is kept in two parts. The summary (a few short fields) goes to the
// page as it happens; the bodies, with their secrets taken out (shown.mjs),
// stay here until the page asks for one call.

import { flowHeader } from './http.mjs';
import { apiOf, isNoise, issuerOf, planesOf, subjectOf, templateOf } from './naming.mjs';
import { applicationOf, dashboardUID, listensOn, namedBy, programs, runsAs } from './programs.mjs';
import { shownBody } from './shown.mjs';
import { socketOwner } from './sockets.mjs';

// A race of five flows per pairing is some 4000 calls.
export const callsKept = 12_000;
// A request whose answer has not come after this long counts as never
// answered; after the longer time it is given up, and a late answer with it.
const lostAfter = 10_000;
const answerWithin = 60_000;
// The different kinds of call the totals tell apart, at most.
const totalsKept = 5_000;
// Calls still arrive a moment after a flow has its first byte (the transfer
// completes, secrets are deleted): they count for that flow.
const flowLingers = 1_500;
const batchEvery = 100; // ms between two batches of summaries for the page

const isConnector = (name) => ['go', 'edc'].includes(programs[name]?.kind);

// keyOf names the kind of a call: one line of the totals.
const keyOf = ({ from, fromPlane, to, toPlane, api, method, path, lane }) => [from, fromPlane, to, toPlane, api, method, path, lane].join('|');

export class CallLog {
  // pairings: [{id, consumer, provider}]; owner(clientPort, serverPort) is
  // the user id of the calling socket; emit sends an event to the page.
  constructor({ pairings, emit = () => {}, owner = socketOwner, now = Date.now }) {
    Object.assign(this, { pairings, emit, owner, now });
    this.calls = new Map(); // id → {summary, request, answer}, oldest first
    this.waiting = new Map(); // tshark's frame number of a request → its call
    this.flows = new Map(); // pairing id → {index, endedAt} of its current flow
    this.changed = new Map(); // summaries the page has not been told yet
    this.owners = new Map(); // tshark's number of a connection → the uid that owns it
    this.totals = new Map(); // every kind of call since the start → how often, how long
    // id → the newest call of a kind that is older than the calls kept: a
    // line of the totals opens it, however long ago it was made.
    this.latest = new Map();
    this.since = now();
    this.lastFrame = 0;
    this.nextID = 1;
    this.race = 0; // counts the races, so the page can show the last one's calls
  }

  // sees takes one message of the capture.
  sees(message) {
    // tshark numbers its frames from 1 again when it starts afresh: the
    // answers to what was asked before will not be matched any more.
    if (message.frame < this.lastFrame) {
      this.waiting.clear();
      this.owners.clear(); // it numbers the connections anew as well
    }
    this.lastFrame = message.frame;
    if (message.kind === 'request') this.asked(message);
    else this.answered(message);
  }

  asked(message) {
    const to = listensOn(message.serverPort);
    if (!to) return;
    const path = message.uri.split('?')[0];
    const api = apiOf(to, message.serverPort, path);
    const flow = message.headers[flowHeader] ?? null;
    if (isNoise({ api, path, flow })) return;

    const sender = this.senderOf(message, { to, api, flow });
    const formBody = /urlencoded/.test(message.type ?? '') && message.bodyHex ? Buffer.from(message.bodyHex, 'hex').toString('utf8') : '';
    const summary = {
      id: this.nextID,
      race: this.race,
      at: message.at,
      ...sender,
      to,
      ...planesOf({ from: sender.from, to, api }),
      api,
      method: message.method,
      path: templateOf(message.uri),
      status: null,
      ms: null,
      ...this.laneOf({ from: sender.from, to, subject: subjectOf(path, formBody), flow }),
    };
    this.nextID += 1;
    const call = { summary, request: shownBody({ to, type: message.type, bodyHex: message.bodyHex }), answer: null, askedAt: this.now(), total: this.count(summary) };
    this.calls.set(summary.id, call);
    this.waiting.set(message.frame, call);
    this.forget();
    this.tell(summary);
  }

  answered(message) {
    const call = this.waiting.get(message.answerTo);
    if (!call) return;
    this.waiting.delete(message.answerTo);
    Object.assign(call.summary, { status: message.status, ms: message.ms });
    if (call.summary.lost) {
      delete call.summary.lost;
      call.total.failedCount -= 1;
    }
    call.total.ms += message.ms;
    call.total.failedCount += message.status >= 400 ? 1 : 0;
    call.answer = shownBody({ from: call.summary.to, type: message.type, bodyHex: message.bodyHex });
    this.tell(call.summary);
  }

  // senderOf names who sent a request. The dashboard's own calls carry its
  // tag, and most calls of a race are those: asking the kernel about each
  // would hold up the very polling the race times. For the others the owner
  // of the calling socket is the truth; if that connection is closed
  // already, the issuer of the caller's own token is the next best thing.
  senderOf(message, { to, api, flow }) {
    if (message.headers[flowHeader]) return { from: this.applicationFor({ to, api, flow }), how: 'tag' };
    const socketOwnerID = this.ownerOf(message);
    if (socketOwnerID === dashboardUID) return { from: this.applicationFor({ to, api, flow }), how: 'socket' };
    const bySocket = runsAs(socketOwnerID);
    if (bySocket) return { from: bySocket, how: 'socket' };
    const byToken = namedBy(issuerOf(message.headers.authorization));
    if (byToken) return { from: byToken, how: 'token' };
    // A backend holds one provider's data, and only that provider's
    // connector fetches it.
    const owner = programs[listensOn(message.serverPort)]?.dataOf;
    if (owner) return { from: owner, how: 'address' };
    return { from: 'unknown', how: null };
  }

  // applicationFor names the application a call of the dashboard is made
  // for. The dashboard plays the applications of all four companies: a
  // call to a company's connector or backend is that company's
  // application at work. Reading data from a provider's data plane is the
  // consumer's application, the one of the call's pairing.
  applicationFor({ to, api, flow }) {
    const backendOf = programs[to]?.dataOf;
    if (backendOf) return applicationOf(backendOf);
    if (!isConnector(to)) return 'unknown';
    if (api !== 'Data plane') return applicationOf(to);
    const pairing = /^([a-z-]+)\/\d+$/.exec(flow ?? '')?.[1];
    const reads = this.pairings.find((p) => p.id === pairing) ?? this.pairings.find((p) => p.provider === to);
    return reads ? applicationOf(reads.consumer) : 'unknown';
  }

  // ownerOf asks the kernel once per connection, which tshark numbers
  // (stream). The programs keep their connections open and send many calls
  // over each. And a connection the other side has closed is gone from the
  // kernel's table when its last request is seen here: a program that
  // writes to such a connection gets no answer and sends the request again
  // on a new one. The owner is then known from the calls before.
  ownerOf({ stream, clientPort, serverPort }) {
    if (this.owners.has(stream)) return this.owners.get(stream);
    const uid = this.owner(clientPort, serverPort);
    if (uid !== null && Number.isInteger(stream)) this.owners.set(stream, uid);
    if (this.owners.size > 5000) this.owners.clear();
    return uid;
  }

  // count adds a call to the totals: one line for each kind of call (who,
  // to whom, which path, for which pairing) since the dashboard started.
  // The calls themselves are kept for some minutes of racing only; a call
  // made once in a quarter of an hour, like the download of the BPN
  // directory, would be gone from the page without this.
  count(summary) {
    const { from, fromPlane, to, toPlane, api, method, path, lane } = summary;
    const key = keyOf(summary);
    const total = this.totals.get(key) ?? { from, fromPlane, to, toPlane, api, method, path, lane, count: 0, failedCount: 0, ms: 0 };
    if (this.totals.size < totalsKept) this.totals.set(key, total);
    this.latest.delete(total.id); // a newer call of this kind takes its place
    Object.assign(total, { count: total.count + 1, at: summary.at, id: summary.id });
    return total;
  }

  // ever is the totals as the page gets them.
  ever() {
    return { since: this.since, totals: [...this.totals.values()] };
  }

  // laneOf finds the pairing and the flow a call belongs to. The
  // dashboard's own calls say it themselves (flow). A provider's call to
  // its backend belongs to the read it answers. A call between the two
  // connectors of a pairing, or from one of them about the other, belongs
  // to that pairing. A call that involves one connector only (a revocation
  // list, the BPN directory) belongs to the one pairing of that connector
  // that runs right now; if two of them run, nobody can tell, and it stays
  // without a lane.
  laneOf({ from, to, subject, flow }) {
    // "go-go/1" is a consumer's call of that flow, "publish:go-go/1" the
    // provider publishing that flow's dataset before the race.
    const tagged = /^(publish:)?([a-z-]+)\/(\d+)$/.exec(flow ?? '');
    if (tagged && this.pairings.some((p) => p.id === tagged[2])) {
      const found = { lane: tagged[2], flow: Number(tagged[3]) };
      return tagged[1] ? { ...found, step: 'publish' } : found;
    }
    if (flow) return { lane: null, flow: null, step: flow };
    const read = programs[to]?.dataOf ? this.readAt(from) : null;
    if (read) return { lane: read.lane, flow: read.flow };

    const involved = [...new Set([from, to, subject])].filter(isConnector);
    const candidates = this.pairings.filter((p) => involved.every((name) => name === p.consumer || name === p.provider));
    const running = candidates.filter((p) => this.runs(p.id));
    const found = involved.length === 2 ? candidates[0] : (involved.length === 1 && running.length === 1 ? running[0] : null);
    if (!found) return { lane: null, flow: null };
    return { lane: found.id, flow: this.flows.get(found.id)?.index ?? null };
  }

  // readAt is the read of a provider's data that waits for its answer: the
  // first byte of a flow, which the provider's connector fetches from the
  // backend before it answers. The newest one, if two flows read at once.
  readAt(provider) {
    const reads = [...this.waiting.values()].map((call) => call.summary)
      .filter((summary) => summary.to === provider && programs[summary.from]?.kind === 'app' && summary.lane !== null && summary.step !== 'publish');
    return reads.at(-1) ?? null;
  }

  runs(pairing) {
    const current = this.flows.get(pairing);
    return Boolean(current) && (current.endedAt === null || this.now() - current.endedAt < flowLingers);
  }

  // follows takes the race's own events (show.mjs), to know which flow of
  // which pairing runs.
  follows(event) {
    if (event.type === 'act' && event.act === 'race' && event.state === 'started') {
      this.race += 1;
      this.flows.clear();
    }
    if (event.type !== 'flow') return;
    if (event.phase === 'requested') this.flows.set(event.pairing, { index: event.index, endedAt: null });
    if (event.phase === 'firstByte' || event.phase === 'failed') {
      const current = this.flows.get(event.pairing);
      if (current) current.endedAt = this.now();
    }
  }

  forget() {
    for (const [id, call] of this.calls) {
      if (this.calls.size <= callsKept) break;
      this.calls.delete(id);
      if (this.isLatestOfItsKind(call)) this.latest.set(id, call);
    }
    for (const [frame, call] of this.waiting) {
      const age = this.now() - call.askedAt;
      if (age < lostAfter) break;
      if (!call.summary.lost) {
        call.summary.lost = true;
        call.total.failedCount += 1;
        this.tell(call.summary);
      }
      if (age >= answerWithin) this.waiting.delete(frame);
    }
  }

  // tell collects the summaries that changed and sends them together: a
  // race makes a few hundred calls a second.
  tell(summary) {
    this.changed.set(summary.id, summary);
    this.timer ??= setTimeout(() => this.flush(), batchEvery).unref();
  }

  flush() {
    this.timer = undefined;
    if (this.changed.size === 0) return;
    this.emit({ type: 'calls', calls: [...this.changed.values()] });
    this.changed.clear();
  }

  // list is every call kept, oldest first, as the page gets them.
  list() {
    return [...this.calls.values()].map((call) => call.summary);
  }

  // isLatestOfItsKind tells whether a line of the totals points at the
  // call. Only the lines the totals keep count: at most totalsKept calls
  // are kept this way.
  isLatestOfItsKind(call) {
    return call.total.id === call.summary.id && this.totals.get(keyOf(call.summary)) === call.total;
  }

  // detail is one call with what was sent and what came back, or null.
  detail(id) {
    const call = this.calls.get(id) ?? this.latest.get(id);
    return call ? { ...call.summary, request: call.request, answer: call.answer } : null;
  }

  // missing says why there is no detail for a call: 'dropped' for one
  // older than the calls kept, 'unknown' for an id this log never gave,
  // which a page has from before the dashboard restarted.
  missing(id) {
    return Number.isInteger(id) && id >= 1 && id < this.nextID ? 'dropped' : 'unknown';
  }
}
