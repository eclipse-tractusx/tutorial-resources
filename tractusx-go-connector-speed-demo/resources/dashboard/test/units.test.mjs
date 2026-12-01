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

// The small pure pieces: statistics, Docker's numbers, safe paths, the EDC
// settings, and the page's formatting.

import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

import { Docker, cpuPercent, memoryMiB, sample } from '../lib/docker.mjs';
import { dataPlaneKeys, edcSettings } from '../lib/edcsettings.mjs';
import { safePath } from '../lib/static.mjs';
import { median, percentile } from '../lib/stats.mjs';
import { formatMs, formatRatio, niceCeil } from '../public/js/dom.js';
import { Lanes } from '../public/js/lanes.js';
import { statusText } from '../public/js/map.js';
import { CallBook, broughtData, comparison, endsOf, linksOf, medianIndex, sectionsOf, totalsOf } from '../public/js/calls.js';
import { races } from '../public/js/replay.js';
import { sparkPoints } from '../public/js/resources.js';
import { fakeServer } from './fake.mjs';

test('percentile takes index floor(n·p) of the sorted values, as report.go does', () => {
  const cases = [
    { values: [], p: 0.5, want: 0 },
    { values: [7], p: 0.5, want: 7 },
    { values: [3, 1, 2], p: 0.5, want: 2 },
    { values: [4, 1, 3, 2], p: 0.5, want: 3 },
    { values: [1, 2, 3, 4], p: 0.95, want: 4 },
  ];
  for (const { values, p, want } of cases) assert.equal(percentile(values, p), want, `${values} at ${p}`);
  assert.equal(median([5, 1, 9]), 5);
});

test('memoryMiB leaves out the page cache, on cgroup v2 and v1', () => {
  const MiB = 1 << 20;
  const cases = [
    { memory: { usage: 100 * MiB, stats: { inactive_file: 20 * MiB } }, want: 80 },
    { memory: { usage: 100 * MiB, stats: { total_inactive_file: 30 * MiB } }, want: 70 },
    { memory: { usage: 10 * MiB }, want: 10 },
    { memory: {}, want: 0 },
    { memory: undefined, want: 0 },
  ];
  for (const { memory, want } of cases) assert.equal(memoryMiB(memory), want);
});

test('cpuPercent counts one full core as 100 %', () => {
  const before = { cpuNs: 1e9, systemNs: 10e9, cpus: 4 };
  assert.equal(cpuPercent(before, { cpuNs: 1.5e9, systemNs: 12e9, cpus: 4 }), 100);
  assert.equal(cpuPercent({ ...before, cpuNs: 0 }, { cpuNs: 1.5e9, systemNs: 12e9, cpus: 4 }), 0, 'no reading before');
  assert.equal(cpuPercent(before, { cpuNs: 0.5e9, systemNs: 12e9, cpus: 4 }), 0, 'restarted container');
  const s = sample({ cpu_stats: { cpu_usage: { total_usage: 5 }, system_cpu_usage: 9, online_cpus: 2 }, memory_stats: { usage: 1 << 20 } }, 42);
  assert.deepEqual(s, { at: 42, cpuNs: 5, systemNs: 9, cpus: 2, memoryMiB: 1, running: true });
});

test('Docker touches only the allowed services of its project', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sd-'));
  const socket = await fakeServer((method, path) => {
    if (path.startsWith('/v1.43/containers/json')) {
      return [200, [
        { Id: 'c-alice', Labels: { 'com.docker.compose.service': 'alice' } },
        { Id: 'c-vault', Labels: { 'com.docker.compose.service': 'vault' } },
      ]];
    }
    if (method === 'POST' && path === '/v1.43/containers/c-alice/start') return [304, undefined];
    return null;
  }, { path: join(dir, 'd.sock') });
  try {
    const docker = new Docker({ socketPath: join(dir, 'd.sock'), project: 'speed-demo', allowed: ['alice', 'bob'] });
    assert.deepEqual(await docker.discover(), ['alice']);
    assert.match(decodeURIComponent(socket.requests[0].path), /com\.docker\.compose\.project=speed-demo/);
    await docker.start('alice'); // 304, already running, is fine
    assert.throws(() => docker.id('vault'), /not a connector/);
    assert.throws(() => docker.id('bob'), /no container/);
  } finally {
    await socket.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('safePath stays inside its folder and serves only known file types', () => {
  const root = resolve('/srv/public');
  const cases = [
    { path: '/', want: join(root, 'index.html') },
    { path: '/js/app.js', want: join(root, 'js/app.js') },
    { path: '/../secret.html', want: null },
    { path: '/%2e%2e/secret.html', want: null },
    { path: '/..%2fsecret.html', want: null },
    { path: '/../public-other/x.html', want: null },
    { path: '/a%00.html', want: null },
    { path: '/%E0%A4%A', want: null },
    { path: '/state.json', want: null },
    { path: '/js', want: null },
  ];
  for (const { path, want } of cases) assert.equal(safePath(root, path), want, path);
});

test('the EDC settings give each runtime its ports, its wallet and, if asked, the tuned waits', () => {
  const keys = dataPlaneKeys();
  const provider = edcSettings({ name: 'provider', did: 'did:web:localhost%3A18180:edc-provider', clientId: 'cid', keys });
  const consumer = edcSettings({ name: 'consumer', did: 'did:web:localhost%3A18180:edc-consumer', clientId: 'cid', keys, tuned: true });
  assert.match(provider, /^web\.http\.management\.port=11193$/m);
  assert.match(provider, /^edc\.dsp\.callback\.address=http:\/\/localhost:11194\/protocol$/m);
  assert.match(provider, /tx\.edc\.iam\.dcp\.credentialservice\.url=.*\/participants\/edc-provider$/m);
  assert.doesNotMatch(provider, /iteration-wait-millis/);
  assert.match(consumer, /^web\.http\.management\.port=12193$/m);
  assert.match(consumer, /^edc\.negotiation\.state-machine\.iteration-wait-millis=10$/m);

  const privateJwk = JSON.parse(keys.privateJwk);
  const publicJwk = JSON.parse(keys.publicJwk);
  assert.equal(privateJwk.kid, 'public-key');
  assert.equal(publicJwk.crv, 'P-256');
  assert.ok(privateJwk.d);
  assert.equal(publicJwk.d, undefined, 'the public key holds no private part');
});

test('the page prints durations as the reports do', () => {
  const cases = [[0, '0.0 ms'], [5.7, '5.7 ms'], [13, '13 ms'], [3020, '3.02 s'], [12_345, '12.3 s'], [Number.NaN, '–']];
  for (const [ms, want] of cases) assert.equal(formatMs(ms), want);
  assert.equal(formatRatio(6050 / 13), '465×');
  assert.equal(formatRatio(2.31), '2.3×');
  assert.deepEqual([0.3, 7, 13, 450, 6050].map(niceCeil), [0.5, 10, 20, 500, 10000]);
});

test('a finished lane splits its bar into the four phases', () => {
  // negotiation counts from the request, so the catalog request is its start.
  const phases = Lanes.phases({ result: { catalog: 300, negotiation: 2010, transfer: 1000, total: 3020 }, timings: [] });
  assert.deepEqual(phases, { prov: 0, cat: 300, neg: 1710, trf: 1000, read: 10, total: 3020 });
  assert.equal(Lanes.resultMark('catalog', { catalog: 300, negotiation: 2010, transfer: 1000, total: 3020 }), 300);
  // Medians per phase can add up to more than the median total (tuned
  // EDC → EDC: 2.06 s + 54 ms against 2.11 s); the bar still ends at the total.
  const medians = Lanes.phases({ result: { catalog: 0, negotiation: 2060, transfer: 54, total: 2110 }, timings: [] });
  assert.deepEqual(medians, { prov: 0, cat: 0, neg: 2060, trf: 50, read: 0, total: 2110 });
  const idle = Lanes.phases({ result: null, timings: [], startedAt: undefined, marks: {} });
  assert.equal(idle.total, 0);
});

test('a lane counts the consumer\'s side, the provider\'s side, or both', () => {
  const flow = { provision: 400, catalog: 300, negotiation: 2000, transfer: 900, total: 3000 };
  const state = { result: flow, timings: [] };
  assert.equal(Lanes.phases(state).total, 3000, 'consumption is what a lane shows when nothing is chosen');
  assert.deepEqual(Lanes.phases(state, 'provisioning'), { prov: 400, cat: 0, neg: 0, trf: 0, read: 0, total: 400 });
  assert.deepEqual(Lanes.phases(state, 'both'), { prov: 400, cat: 300, neg: 1700, trf: 900, read: 100, total: 3400 });
  assert.equal(Lanes.resultMark('catalog', flow, 'both'), 700, 'with both sides the catalog answers after the offer is published');
  assert.deepEqual(['published', 'catalog'].map((step) => Lanes.stepIn(step, 'consumption')), [false, true]);
  assert.deepEqual(['published', 'catalog'].map((step) => Lanes.stepIn(step, 'provisioning')), [true, false]);
});

test('a lane says how its time stands to the fastest lane', () => {
  assert.equal(Lanes.fastest([83, 0, null]), null, 'one finished lane compares with nothing');
  const fastest = Lanes.fastest([83, 3032, null, 7060]);
  assert.equal(fastest, 83);
  assert.equal(Lanes.proportion(83, fastest), 'the fastest');
  assert.equal(Lanes.proportion(7060, fastest), '85× the fastest');
  assert.equal(Lanes.proportion(null, fastest), '');
});

test('each view shows the flow with its own median', () => {
  const timings = [{ provision: 30, total: 100 }, { provision: 10, total: 300 }, { provision: 20, total: 200 }];
  const result = { ...timings[2], timings };
  assert.equal(Lanes.shown(result, 'consumption').total, 200);
  assert.equal(Lanes.shown(result, 'provisioning').provision, 20);
  assert.equal(Lanes.totalOf(Lanes.shown(result, 'both'), 'both'), 220);
});

test('the time axis grows with the bars and does not shrink until the lanes are reset', () => {
  assert.equal(Lanes.axisEnd(0, [107, 0]), 200);
  const grown = Lanes.axisEnd(200, [107, 2050]);
  assert.equal(grown, 5000);
  // The slow flow starts over at 12 ms: the axis stays where it was.
  assert.equal(Lanes.axisEnd(grown, [107, 12]), 5000);
});

test('while a later flow runs, the lane keeps the last finished one', () => {
  const timings = [{ negotiation: 3200, transfer: 1950, total: 5160 }];
  const state = { flows: 3, index: 1, selected: null, startedAt: performance.now(), marks: {}, timings, result: null };
  const rows = Lanes.rowsOf(state);
  assert.deepEqual(rows.map((row) => [row.label, row.started]), [['Flow 1', true], ['Flow 2', true], ['Flow 3', false]]);
  assert.equal(rows[0].phases.total, 5160, 'a finished flow keeps its bar while the next one runs');
  assert.equal(Lanes.flowOf(state), 1, 'the lane follows the flow that runs');
  assert.equal(Lanes.flowOf({ ...state, selected: 0 }), 0, 'until another flow is chosen');
  const done = { ...state, startedAt: undefined, timings: [...timings, timings[0]], result: { ...timings[0], timings: [...timings, timings[0]] } };
  assert.deepEqual(Lanes.rowsOf(done).map((row) => row.label), ['Flow 1', 'Flow 2', 'Flow 3', 'Median']);
  assert.deepEqual(Lanes.rowsOf({ ...done, flows: null, timings: [], result: timings[0] }).map((row) => row.label), ['Median'], 'a replay has the median only');
});

test('a ready connector on the map says how long it took to come up', () => {
  assert.equal(statusText('ready', 239), 'ready, up in 239 ms');
  assert.equal(statusText('ready', undefined), 'ready');
  // Down again: the last start-up time no longer describes it.
  assert.equal(statusText('off', 5250), 'not reachable');
});

test('a finished lane reaches no step after its first byte', () => {
  const medians = { catalog: 40, negotiation: 2060, transfer: 54, total: 2110 };
  assert.deepEqual(['catalog', 'agreed', 'ready', 'firstByte'].map((step) => Lanes.resultMark(step, medians)), [40, 2060, 2110, 2110]);
});

test('the replay numbers hold together', () => {
  for (const run of Object.values(races)) {
    assert.deepEqual(Object.keys(run.lanes), ['go-go', 'go-edc', 'edc-go', 'edc-edc']);
    for (const lane of Object.values(run.lanes)) {
      // Each is a median of its own, so only each phase is bounded by the total.
      assert.ok(lane.catalog > 0 && lane.catalog <= lane.negotiation, JSON.stringify(lane));
      assert.ok(lane.negotiation <= lane.total && lane.transfer <= lane.total, JSON.stringify(lane));
    }
  }
});

test('a sparkline fits its box and needs two points', () => {
  assert.equal(sparkPoints([1], 5), '');
  const points = sparkPoints([0, 5, 10], 5).split(' ').map((p) => p.split(',').map(Number));
  assert.equal(points.at(-1)[0], 120);
  assert.equal(points.at(-1)[1], 2);
  assert.ok(points.every(([x, y]) => x >= 0 && x <= 120 && y >= 0 && y <= 36));
});

// --- the calls between the programs -------------------------------------------

const someCalls = [
  { id: 1, race: 1, lane: 'go-go', flow: 0, from: 'bob-app', to: 'bob', api: 'Management API', method: 'POST', path: '/access', status: 201, ms: 4 },
  { id: 2, race: 1, lane: 'go-go', flow: 0, from: 'bob-app', to: 'bob', api: 'Management API', method: 'GET', path: '/access/{id}', status: 200, ms: 1 },
  { id: 3, race: 1, lane: 'go-go', flow: 0, from: 'bob-app', to: 'bob', api: 'Management API', method: 'GET', path: '/access/{id}', status: null, ms: null },
  { id: 4, race: 1, lane: 'go-go', flow: 0, from: 'bob', to: 'alice', api: 'DSP', method: 'POST', path: '/negotiations/request', status: 500, ms: 9 },
  { id: 5, race: 1, lane: 'go-go', flow: 1, from: 'bob', to: 'identityhub', api: 'Token service (STS)', method: 'POST', path: '/api/sts/token', status: 200, ms: 3 },
];

test('the same call made several times is one row, and says if one still waits or failed', () => {
  const sections = sectionsOf(someCalls.filter((c) => c.flow === 0));
  assert.deepEqual(sections.map((s) => `${s.from}>${s.to} ${s.api} ${s.requests}`), ['bob-app>bob Management API 3', 'bob>alice DSP 1']);
  const [post, polled] = sections[0].rows;
  assert.deepEqual({ count: post.count, waiting: post.waiting, failed: post.failed }, { count: 1, waiting: 0, failed: 0 });
  assert.deepEqual({ count: polled.count, waiting: polled.waiting, ms: polled.ms, lastID: polled.lastID }, { count: 2, waiting: 1, ms: 1, lastID: 3 });
  assert.equal(sections[1].rows[0].failed, 1);
  assert.deepEqual(totalsOf(someCalls.filter((c) => c.flow === 0)), { requests: 4, different: 3 });
});

test('connections count their calls, the busiest first', () => {
  assert.deepEqual(linksOf(someCalls).map((l) => `${l.key} ${l.count} ${l.failed}`), ['bob-app>bob 3 0', 'bob>alice 1 1', 'bob>identityhub 1 0']);
});

test('in the dataspace view a call ends at a connector\'s control plane or its data plane', () => {
  const read = { id: 6, from: 'bob-app', fromPlane: null, to: 'alice', toPlane: 'data', method: 'GET', path: '/data', status: 200, ms: 5 };
  const fetched = { id: 7, from: 'alice', fromPlane: 'data', to: 'alice-backend', toPlane: null, method: 'GET', path: '/alice/parts', status: 200, ms: 2 };
  const offered = { id: 8, from: 'alice-app', fromPlane: null, to: 'alice', toPlane: 'control', method: 'PUT', path: '/offers/{dataset}', status: 200, ms: 3 };
  assert.deepEqual(linksOf([read, fetched, offered], endsOf).map((l) => l.key), ['bob-app>alice:data', 'alice:data>alice-backend', 'alice-app>alice:control']);
  // An answer brings data when a read at a data plane or a backend went well.
  assert.deepEqual([read, fetched, offered, { ...read, status: 403 }, { ...fetched, status: null }].map(broughtData), [true, true, false, false, false]);
});

test('a line of the totals stands for as many calls as it counts, and a call never answered is no call still waiting', () => {
  const totals = [
    { id: 9, from: 'bob', fromPlane: 'control', to: 'bdrs', toPlane: null, api: 'BPN directory', method: 'GET', path: '/api/directory/bpn-directory', count: 4, failedCount: 1, ms: 80 },
    { id: 10, from: 'bob-app', fromPlane: null, to: 'alice', toPlane: 'data', api: 'Data plane', method: 'GET', path: '/data', count: 6, failedCount: 0, ms: 30 },
  ];
  assert.deepEqual(linksOf(totals, endsOf).map((l) => `${l.key} ${l.count} ${l.failed}`), ['bob-app>alice:data 6 0', 'bob:control>bdrs 4 1']);
  const [section] = sectionsOf(totals);
  assert.deepEqual({ requests: section.requests, count: section.rows[0].count, failed: section.rows[0].failed }, { requests: 4, count: 4, failed: 1 });
  assert.deepEqual(totals.map(broughtData), [false, true]);
  const lost = sectionsOf([{ id: 11, from: 'identityhub', to: 'identityhub', api: 'DID document', method: 'GET', path: '/alice/did.json', status: null, ms: null, lost: true }])[0].rows[0];
  assert.deepEqual({ waiting: lost.waiting, failed: lost.failed, lost: lost.lost }, { waiting: 0, failed: 1, lost: 1 });
});

test('the comparison gives the requests of one flow and where they went', () => {
  const [goGo, empty] = comparison(someCalls, [{ id: 'go-go', label: 'Go → Go' }, { id: 'edc-edc', label: 'EDC → EDC' }]);
  // Five requests over two flows.
  assert.equal(goGo.requests, 3);
  assert.deepEqual({ app: goGo.to.app, dsp: goGo.to.dsp, identityhub: goGo.to.identityhub }, { app: 2, dsp: 1, identityhub: 1 });
  assert.equal(empty.requests, 0);
});

test('a call book keeps the newest state of a call and knows the last race', () => {
  const book = new CallBook();
  let told = 0;
  book.onChange(() => { told += 1; });
  book.take(someCalls);
  book.take([{ ...someCalls[2], status: 200, ms: 2 }, { ...someCalls[0], id: 9, race: 2 }]);
  assert.equal(book.all().length, 6);
  assert.equal(book.all().find((c) => c.id === 3).status, 200);
  assert.equal(book.lastRace(), 2);
  assert.equal(told, 2);
});

test('a finished lane shows the calls of its median flow', () => {
  const result = { total: 120, timings: [{ total: 115 }, { total: 120 }, { total: 150 }] };
  assert.equal(medianIndex(result), 1);
  assert.equal(medianIndex(null), null);
});

test('yearlyCost prices memory and CPU held the whole year', async () => {
  const { yearlyCost } = await import('../public/js/savings.js');
  const prices = { perGiBHour: 0.01, perVcpuHour: 0.1 };
  assert.ok(Math.abs(yearlyCost({ memoryMiB: 1024, cpuCores: 0 }, prices) - 87.6) < 1e-9);
  assert.ok(Math.abs(yearlyCost({ memoryMiB: 0, cpuCores: 0.5 }, prices) - 438) < 1e-9);
});

test('averageByKind averages each kind of connector over its samples', async () => {
  const { averageByKind } = await import('../public/js/savings.js');
  const connectors = { a: { name: 'a', kind: 'go' }, b: { name: 'b', kind: 'go' }, c: { name: 'c', kind: 'edc' } };
  const samples = {
    a: [{ cpu: 0, memoryMiB: 10 }, { cpu: 2, memoryMiB: 20 }],
    b: [{ cpu: 0, memoryMiB: 30 }],
    c: [{ cpu: 50, memoryMiB: 900 }],
  };
  assert.deepEqual(averageByKind(connectors, samples), {
    go: { memoryMiB: 22.5, cpuCores: 0.005 },
    edc: { memoryMiB: 900, cpuCores: 0.5 },
  });
});
