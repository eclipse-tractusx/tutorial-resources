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

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sleep } from '../lib/http.mjs';
import { connectors, pairings } from '../lib/participants.mjs';
import { Show, datasetIds, medianFlow } from '../lib/show.mjs';

// fakeDrivers records what the acts ask for; a Go consumer answers at once,
// an EDC consumer after a few milliseconds.
function fakeDrivers({ failFor = null, hangFor = null } = {}) {
  const log = { published: {}, accessed: [], onboarded: [], ready: [] };
  return {
    log,
    async ready(connector) { log.ready.push(connector.name); },
    async onboard(connector) { log.onboarded.push(connector.name); },
    async publish(provider, id) { (log.published[provider.name] ??= []).push(id); },
    async access(consumer, provider, dataset, { onPhase }) {
      if (consumer.name === failFor) throw new Error('refused');
      if (consumer.name === hangFor) await sleep(1_000);
      log.accessed.push(dataset);
      await sleep(consumer.kind === 'edc' ? 4 : 0);
      const catalogAt = performance.now();
      onPhase('catalog');
      const agreedAt = performance.now();
      onPhase('agreed');
      onPhase('ready');
      return { endpoint: 'http://dp', authorization: 'x', catalogAt, agreedAt };
    },
    async firstByte() { return 1024; },
  };
}

function newShow(options = {}) {
  const events = [];
  const drivers = fakeDrivers(options);
  const show = new Show({ connectors, pairings, drivers, docker: options.docker ?? null, emit: (e) => events.push(e), flowLimitMs: options.flowLimitMs });
  return { show, drivers, events };
}

test('the race runs the four pairings, each flow on a dataset of its own', async () => {
  const { show, drivers, events } = newShow();
  const result = await show.race({ flows: 3 });

  assert.deepEqual(result.lanes.map((l) => l.pairing), ['go-go', 'go-edc', 'edc-go', 'edc-edc']);
  for (const lane of result.lanes) {
    assert.equal(lane.timings.length, 3);
    assert.ok(lane.total >= lane.negotiation);
    assert.ok(lane.timings.every((t) => t.provision >= 0), 'each flow knows how long its dataset took to publish');
    assert.ok(lane.negotiation >= lane.catalog, 'the catalog request is part of the time until the contract');
  }
  assert.equal(new Set(drivers.log.accessed).size, 12, 'no dataset is used twice');
  assert.equal(drivers.log.published.alice.length, 6);
  assert.equal(drivers.log.published['edc-provider'].length, 6);
  assert.deepEqual(Object.keys(result.provisioning).sort(), ['alice', 'edc-provider']);
  assert.equal(events.filter((e) => e.type === 'lane').length, 4);
  assert.deepEqual(events.at(-1).state, 'finished');
  assert.equal(show.busy, null);
});

test('a lane shows the flow with the median time to data, so its phases add up', () => {
  const timings = [
    { negotiation: 100, transfer: 10, total: 115 },
    { negotiation: 20, transfer: 90, total: 120 },
    { negotiation: 60, transfer: 80, total: 150 },
  ];
  // The medians of each phase (60 and 80) would pass the median total (120).
  assert.deepEqual(medianFlow(timings), { negotiation: 20, transfer: 90, total: 120 });
  assert.deepEqual(medianFlow(timings.slice(0, 1)), timings[0]);
});

test('a failing pairing reports its error and the others still finish', async () => {
  const { show } = newShow({ failFor: 'edc-consumer' });
  const { lanes } = await show.race({ flows: 1 });
  const byId = Object.fromEntries(lanes.map((l) => [l.pairing, l]));
  assert.match(byId['edc-go'].error, /refused/);
  assert.match(byId['edc-edc'].error, /refused/);
  assert.equal(byId['go-go'].error, undefined);
  assert.equal(byId['go-go'].timings.length, 1);
});

test('a flow that takes longer than the limit fails its lane and says so', async () => {
  const { show, events } = newShow({ hangFor: 'edc-consumer', flowLimitMs: 50 });
  const { lanes } = await show.race({ flows: 1 });
  const byId = Object.fromEntries(lanes.map((l) => [l.pairing, l]));
  assert.match(byId['edc-edc'].error, /timed out: no data after 0.05 s/);
  assert.equal(byId['go-go'].error, undefined);
  assert.ok(events.some((e) => e.type === 'flow' && e.phase === 'failed' && /timed out/.test(e.error)));
});

test('one pairing after the other runs each lane alone', async () => {
  const { show, events } = newShow();
  await show.race({ flows: 1, sequential: true });
  const order = events.filter((e) => e.type === 'flow' && e.phase === 'requested').map((e) => e.pairing);
  assert.deepEqual(order, ['go-go', 'go-edc', 'edc-go', 'edc-edc']);
});

test('only one act runs at a time', async () => {
  const { show } = newShow();
  const first = show.race({ flows: 1 });
  await assert.rejects(show.race({ flows: 1 }), /race is running/);
  await first;
});

test('the cold start needs Docker, and says so', async () => {
  const { show } = newShow();
  await assert.rejects(show.coldStart(), /Docker socket/);
  assert.equal(show.busy, null);
});

test('the cold start stops all four before it starts any', async () => {
  const calls = [];
  const docker = {
    async stop(name) { calls.push(`stop ${name}`); },
    async start(name) { calls.push(`start ${name}`); },
  };
  const { show, drivers } = newShow({ docker });
  const boot = await show.coldStart();

  const firstStart = calls.findIndex((c) => c.startsWith('start'));
  assert.equal(calls.slice(0, firstStart).length, 4);
  assert.deepEqual(Object.keys(boot).sort(), Object.keys(connectors).sort());
  for (const b of Object.values(boot)) assert.ok(b.ms >= 0);
  assert.equal(drivers.log.onboarded.length, 4);
});

test('a connector is set up once after its start, not before every race', async () => {
  const { show, drivers } = newShow();
  await show.race({ flows: 1 });
  await show.race({ flows: 1 });
  assert.equal(drivers.log.onboarded.length, 4);
  // One of them stopped and came back: its set-up is due again.
  show.restarted('edc-provider');
  await show.race({ flows: 1 });
  assert.deepEqual(drivers.log.onboarded.slice(4), ['edc-provider']);
});

test('dataset ids name the batch, the pairing and the flow', () => {
  assert.deepEqual(datasetIds('demo-1', { id: 'go-go' }, 2), ['demo-1-go-go-0', 'demo-1-go-go-1']);
});
