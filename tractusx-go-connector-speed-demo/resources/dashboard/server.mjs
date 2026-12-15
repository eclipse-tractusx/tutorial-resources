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

// The speed demo's dashboard: the page in public/, an API that runs the acts
// of lib/show.mjs, a stream of events (Server-Sent Events) the page draws
// live, and the backend that holds both providers' data.
//
// Without the dataspace (node server.mjs on a laptop) the page still works:
// it says the connectors are not reachable and replays measured numbers.

import { existsSync } from 'node:fs';
import { createServer } from 'node:http';

import { Backend } from './lib/backend.mjs';
import { CallLog, callsKept } from './lib/calls.mjs';
import { Capture } from './lib/capture.mjs';
import { Docker, cpuPercent, sample } from './lib/docker.mjs';
import { flow } from './lib/http.mjs';
import { isReady, liveDrivers, stillReady } from './lib/live.mjs';
import { connectors, kindName, pairings, services } from './lib/participants.mjs';
import { programs } from './lib/programs.mjs';
import { Show } from './lib/show.mjs';
import { raceOptions, readJSON } from './lib/requests.mjs';
import { serveStatic } from './lib/static.mjs';
import { Walkthrough, WalkthroughError, stepIDs, trackIDs } from './lib/walkthrough.mjs';

const port = Number(process.env.DASHBOARD_PORT ?? 8800);
// Loopback unless told otherwise: compose.yaml sets 0.0.0.0, as Docker
// forwards the published port (bound to 127.0.0.1 on the host) to the
// container's own interface.
const host = process.env.DASHBOARD_HOST ?? '127.0.0.1';
const socketPath = process.env.DOCKER_SOCKET ?? '/var/run/docker.sock';
const publicDir = new URL('./public/', import.meta.url).pathname;
// The official logo stays where the repository keeps it
// (docs/website/assets/images, see NOTICE.md); compose.yaml mounts that
// folder. The page ships no font files: it uses system fonts.
const assetDirs = {
  '/images/': process.env.IMAGES_DIR ?? new URL('../../../docs/website/assets/images/', import.meta.url).pathname,
};
const historySize = 20;
const samplesKept = 120;

// --- events -----------------------------------------------------------------

const listeners = new Set();
function emit(event) {
  const line = `data: ${JSON.stringify({ at: Date.now(), ...event })}\n\n`;
  for (const res of listeners) res.write(line);
}

// --- state ------------------------------------------------------------------

const names = Object.keys(connectors);
const state = {
  status: Object.fromEntries(names.map((n) => [n, { ready: false }])),
  samples: Object.fromEntries(names.map((n) => [n, []])), // {at, cpu, memoryMiB}
  // Every reading since the dashboard started, summed: the page's savings
  // estimate averages over these, so a reload shows the same figure.
  sums: Object.fromEntries(names.map((n) => [n, { cpu: 0, memoryMiB: 0, count: 0 }])),
  lastBoot: null,
  history: [],
};

const docker = existsSync(socketPath)
  ? new Docker({ socketPath, project: process.env.COMPOSE_PROJECT ?? 'speed-demo', allowed: names })
  : null;
// The calls between the programs, as the capture sees them. The log
// follows the race's events to know which flow a call belongs to.
const calls = new CallLog({ pairings, emit });
const capture = new Capture({ onMessage: (message) => calls.sees(message) }).start();
const emitAct = (event) => {
  calls.follows(event);
  emit(event);
};
const show = new Show({ connectors, pairings, drivers: liveDrivers({ vaultToken: process.env.VAULT_TOKEN ?? 'dev-token' }), docker, emit: emitAct });
const walkthrough = new Walkthrough({ provider: connectors.alice, consumer: connectors.bob, backend: services.backends.alice });

// --- the loops that watch the connectors --------------------------------------

const previous = {};
async function readStats() {
  if (!docker) return;
  if (docker.ids.size < names.length) await docker.discover().catch(() => []);
  const now = {};
  await Promise.all(names.map(async (name) => {
    try {
      const s = sample(await docker.stats(name));
      const cpu = previous[name] ? cpuPercent(previous[name], s) : 0;
      previous[name] = s;
      const kept = state.samples[name];
      kept.push({ at: s.at, cpu, memoryMiB: s.memoryMiB, cpuNs: s.cpuNs });
      if (kept.length > samplesKept) kept.shift();
      const sum = state.sums[name];
      sum.cpu += cpu;
      sum.memoryMiB += s.memoryMiB;
      sum.count += 1;
      now[name] = { cpu, memoryMiB: s.memoryMiB, cpuSeconds: s.cpuNs / 1e9 };
    } catch {
      now[name] = null;
    }
  }));
  emit({ type: 'stats', stats: now });
}

async function readStatus() {
  // The EDC check is a management call: keep it out of a running race.
  if (show.busy === 'race') return;
  await Promise.all(names.map(async (name) => {
    const check = state.status[name].ready ? stillReady : isReady;
    // Tagged, so that the call log leaves these questions out.
    const ready = await flow.run('probe', () => check(connectors[name]));
    if (ready !== state.status[name].ready) {
      if (!ready) show.restarted(name);
      state.status[name] = { ready };
      emit({ type: 'status', name, ready });
    }
  }));
  announceWhenAllReady();
}

// Once, when all four connectors first answer: the line that tells whoever
// runs docker compose up where to go next, as the last line of the log.
let announced = false;
function announceWhenAllReady() {
  if (announced || !names.every((name) => state.status[name].ready)) return;
  announced = true;
  const rule = '='.repeat(64);
  console.log(`\n${rule}\n  The speed demo is ready. Open http://localhost:${port}\n${rule}\n`);
}

function every(ms, task) {
  let running = false;
  setInterval(async () => {
    if (running) return;
    running = true;
    try { await task(); } finally { running = false; }
  }, ms).unref();
}
every(1_000, readStats);
every(1_500, readStatus);

// --- the API ----------------------------------------------------------------

function publicState() {
  return {
    docker: Boolean(docker),
    busy: show.busy,
    // Whether the TX-EDC runtimes run with EDC_TUNED=true (their state
    // machines wait 10 ms instead of 1000 ms), so the page can say which.
    edcTuned: process.env.EDC_TUNED === 'true',
    connectors: Object.fromEntries(names.map((n) => {
      const { name, label, role, bpn, kind } = connectors[n];
      return [n, { name, label, role, bpn, kind, kindName: kindName[kind], ...state.status[n] }];
    })),
    pairings,
    // Who talks to whom: the nodes of the dataspace view. Without a capture
    // (problem says why) the page shows no calls.
    programs: Object.fromEntries(Object.entries(programs).map(([name, { label, sub, kind, note }]) => [name, { label, sub, kind, note }])),
    capture: { problem: capture.problem },
    callsSince: calls.since, // which run of the dashboard the call ids are from
    samples: state.samples,
    sums: state.sums,
    lastBoot: state.lastBoot,
    history: state.history,
  };
}

const send =(res, status, value) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
};

// Acts change the containers. A custom header makes a browser ask before a
// cross-site page may send it (a CORS preflight this server never allows),
// so only the dashboard's own page can start one.
function fromThisPage(req) {
  return req.headers['x-speed-demo'] === '1';
}

// startAct answers at once and runs the act in the background; the page
// follows it through the event stream.
function startAct(res, act, onResult) {
  if (show.busy) return send(res, 409, { error: `${show.busy} is running` });
  if (walkthrough.running) return send(res, 409, { error: 'a step of the walkthrough is running' });
  act().then(onResult, (err) => console.error(err.message));
  send(res, 202, { started: true });
}

// --- the walkthrough: one exchange, a call at a time ---------------------------

const goReady = () => state.status.alice.ready && state.status.bob.ready;
const walkthroughState = () => ({ ...walkthrough.view(), ready: goReady() });

// walkthroughStep runs one step, or 'reset' with an optional {track}: the
// step-by-step calls or the fast mode.
async function walkthroughStep(res, id, body) {
  if (id === 'reset') {
    if (walkthrough.running) return send(res, 409, { error: 'A step is still running.' });
    if (body.track !== undefined && !trackIDs.includes(body.track)) return send(res, 400, { error: 'No such track.' });
    walkthrough.reset(body.track);
    return send(res, 200, walkthroughState());
  }
  if (!stepIDs.includes(id)) return send(res, 404, { error: 'No such step.' });
  if (show.busy) return send(res, 409, { error: `The ${show.busy === 'race' ? 'race' : 'cold start'} is running: wait until it is done.` });
  if (!goReady()) return send(res, 409, { error: 'Alice and Bob are not both running.' });
  try {
    await flow.run('walkthrough', () => walkthrough.run(id));
  } catch (err) {
    if (err instanceof WalkthroughError) return send(res, err.status, { error: err.message });
    return send(res, 502, { error: `The connector did not answer: ${err.message}` });
  }
  return send(res, 200, walkthroughState());
}

async function api(req, res, path, query) {
  if (req.method === 'GET' && path === '/api/state') return send(res, 200, publicState());
  if (req.method === 'GET' && path === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    listeners.add(res);
    req.on('close', () => listeners.delete(res));
    return undefined;
  }
  if (req.method === 'GET' && path === '/api/walkthrough') return send(res, 200, walkthroughState());
  if (req.method === 'GET' && path === '/api/calls') return send(res, 200, { calls: calls.list() });
  if (req.method === 'GET' && path === '/api/calls/totals') return send(res, 200, calls.ever());
  if (req.method === 'GET' && path.startsWith('/api/calls/')) {
    const id = Number(path.slice('/api/calls/'.length));
    // The page says which run of the dashboard gave it the id: after a
    // restart the same number is another call.
    const restarted = query.has('since') && Number(query.get('since')) !== calls.since;
    const call = restarted ? null : calls.detail(id);
    if (call) return send(res, 200, call);
    const reason = restarted ? 'restarted' : calls.missing(id);
    return send(res, 404, { error: 'This call is not kept.', reason, kept: callsKept });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });
  if (!fromThisPage(req)) return send(res, 403, { error: 'only the dashboard page may start an act' });
  const body = await readJSON(req);
  if (path.startsWith('/api/walkthrough/')) return walkthroughStep(res, path.slice('/api/walkthrough/'.length), body);
  if (path === '/api/coldstart') {
    return startAct(res, () => show.coldStart(), (boot) => { state.lastBoot = boot; });
  }
  if (path === '/api/race') {
    const options = raceOptions(body);
    return startAct(res, () => show.race(options), (result) => {
      state.history.unshift({ at: Date.now(), ...result });
      state.history.length = Math.min(state.history.length, historySize);
    });
  }
  return send(res, 404, { error: 'not found' });
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://dashboard');
  const path = url.pathname;
  try {
    if (path.startsWith('/api/')) return await api(req, res, path, url.searchParams);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method not allowed' });
    const prefix = Object.keys(assetDirs).find((p) => path.startsWith(p));
    if (prefix) return await serveStatic(res, assetDirs[prefix], path.slice(prefix.length - 1));
    return await serveStatic(res, publicDir, path);
  } catch (err) {
    return send(res, err.status ?? 500, { error: err.message });
  }
}).listen(port, host, () => console.log(`dashboard on http://localhost:${port}${docker ? '' : ' (no Docker socket: no CPU, memory or cold start)'}`));

// --- the data backend -------------------------------------------------------

// Where both providers keep their data (lib/backend.mjs). Only on the
// loopback interface.
// A backend of its own for each provider, as each is a company of its own.
for (const [owner, address] of Object.entries(services.backends)) new Backend({ owners: [owner] }).listen(address);
