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

// The three acts of the demo, each timed and reported as events while it
// runs:
//
//   coldStart  stop the four connectors, start them together, and time
//              each one until it serves requests;
//   provision  publish the offers the race needs at both providers, one
//              dataset after the other, each timed;
//   race       the four pairings get data, flow by flow, each on a
//              dataset of its own (no agreement is reused). A flow is what
//              an application does: ask the catalog for the offer, get
//              access, read the data. Its time counts all three.
//
// The connector calls come in as `drivers`, so tests can run the acts
// without a dataspace.

import { flow } from './http.mjs';
import { percentile } from './stats.mjs';

const now = () => performance.now();

// medianFlow is the flow with the median time to data. A lane shows its
// phases, not the median of each phase: those are taken from different
// flows, so the contract could come out agreed after the first byte.
export function medianFlow(timings) {
  const total = percentile(timings.map((t) => t.total), 0.5);
  return timings.find((t) => t.total === total);
}

export function datasetIds(batch, pairing, flows) {
  return Array.from({ length: flows }, (_, i) => `${batch}-${pairing.id}-${i}`);
}

export class Show {
  // drivers: {ready(connector), onboard(connector), publish(provider, id),
  //           access(consumer, provider, dataset, {onPhase}), firstByte(grant)};
  // docker: {stop(service), start(service)} or null; emit(event).
  constructor({ connectors, pairings, drivers, docker = null, emit = () => {}, flowLimitMs = flowLimit }) {
    Object.assign(this, { connectors, pairings, drivers, docker, emit, flowLimitMs });
    this.busy = null;
    // The connectors that were given what they need since their last start.
    this.onboarded = new Set();
    // How long each dataset of the running race took to publish, by id.
    this.published = new Map();
  }

  // onboardOnce does a connector's set-up after its start, once: an EDC
  // runtime is handed its wallet's secret, which it keeps in memory. Not
  // before every race: that would be a call no exchange makes.
  async onboardOnce(name) {
    if (this.onboarded.has(name)) return;
    await flow.run('setup', () => this.drivers.onboard(this.connectors[name]));
    this.onboarded.add(name);
  }

  // restarted says that a connector stopped: its set-up is due again.
  restarted(name) {
    this.onboarded.delete(name);
  }

  // exclusive runs one act at a time: a second click while a race runs
  // would measure two races fighting for the same CPU.
  async exclusive(name, act) {
    if (this.busy) throw new Error(`${this.busy} is running`);
    this.busy = name;
    this.emit({ type: 'act', act: name, state: 'started' });
    try {
      const result = await act();
      this.emit({ type: 'act', act: name, state: 'finished', result });
      return result;
    } catch (err) {
      this.emit({ type: 'act', act: name, state: 'failed', error: err.message });
      throw err;
    } finally {
      this.busy = null;
    }
  }

  coldStart() {
    return this.exclusive('coldStart', async () => {
      if (!this.docker) throw new Error('the cold start needs the Docker socket (see README.md)');
      const names = Object.keys(this.connectors);
      await Promise.all(names.map(async (name) => {
        this.restarted(name);
        this.emit({ type: 'boot', name, phase: 'stopping' });
        await this.docker.stop(name);
        this.emit({ type: 'boot', name, phase: 'stopped' });
      }));
      const results = await Promise.all(names.map((name) => this.bootOne(name)));
      return Object.fromEntries(results.map((r) => [r.name, r]));
    });
  }

  async bootOne(name) {
    const connector = this.connectors[name];
    const start = now();
    await this.docker.start(name);
    this.emit({ type: 'boot', name, phase: 'starting' });
    await this.drivers.ready(connector);
    const ms = now() - start;
    this.emit({ type: 'boot', name, phase: 'ready', ms });
    await this.onboardOnce(name);
    return { name, kind: connector.kind, ms };
  }

  // provision publishes flows datasets per pairing, each timed, and adds
  // the times up per provider. A provider publishes one dataset after the
  // other; the two providers work at the same time.
  async provisionUntimed(batch, flows) {
    // Each dataset with the flow it is for: its calls say so in the call
    // log, so the page can show them with that flow.
    const providers = {};
    for (const pairing of this.pairings) {
      const datasets = datasetIds(batch, pairing, flows).map((id, index) => ({ id, tag: `publish:${pairing.id}/${index}` }));
      (providers[pairing.provider] ??= []).push(...datasets);
    }
    for (const name of Object.keys(this.connectors)) await this.onboardOnce(name);
    const results = await Promise.all(Object.entries(providers).map(async ([name, datasets]) => {
      const provider = this.connectors[name];
      this.emit({ type: 'provision', name, phase: 'started', count: datasets.length });
      const start = now();
      for (const { id, tag } of datasets) {
        const from = now();
        await flow.run(tag, () => this.drivers.publish(provider, id));
        this.published.set(id, now() - from);
      }
      const ms = now() - start;
      this.emit({ type: 'provision', name, phase: 'finished', count: datasets.length, ms });
      return { name, kind: provider.kind, count: datasets.length, ms };
    }));
    return Object.fromEntries(results.map((r) => [r.name, r]));
  }

  provision(flows) {
    return this.exclusive('provision', () => this.provisionUntimed(newBatch(), flows));
  }

  // race provisions fresh datasets, then runs the pairings, together or one
  // after the other.
  race({ flows = 3, sequential = false } = {}) {
    return this.exclusive('race', async () => {
      const batch = newBatch();
      this.published.clear();
      const provisioning = await this.provisionUntimed(batch, flows);
      const runOne = (pairing) => this.runPairing(pairing, batch, flows);
      let lanes;
      if (sequential) {
        lanes = [];
        for (const pairing of this.pairings) lanes.push(await runOne(pairing));
      } else {
        lanes = await Promise.all(this.pairings.map(runOne));
      }
      return { batch, flows, sequential, provisioning, lanes };
    });
  }

  async runPairing(pairing, batch, flows) {
    const consumer = this.connectors[pairing.consumer];
    const provider = this.connectors[pairing.provider];
    const timings = [];
    try {
      for (const dataset of datasetIds(batch, pairing, flows)) {
        timings.push(await this.runFlow(pairing, consumer, provider, dataset, timings.length));
      }
    } catch (err) {
      this.emit({ type: 'flow', pairing: pairing.id, phase: 'failed', error: err.message });
      return { pairing: pairing.id, timings, error: err.message };
    }
    const { provision, catalog, negotiation, transfer, total } = medianFlow(timings);
    const lane = { pairing: pairing.id, timings, provision, catalog, negotiation, transfer, total };
    this.emit({ type: 'lane', ...lane });
    return lane;
  }

  // runFlow is pair.Flow of bench/archbench: from the request until the
  // first byte, read straight from the provider's data plane.
  runFlow(pairing, consumer, provider, dataset, index) {
    // Every call of this flow says so in a header, for the call log.
    const timed = () => this.timeFlow(pairing, consumer, provider, dataset, index);
    return flow.run(`${pairing.id}/${index}`, () => withinLimit(timed(), this.flowLimitMs));
  }

  async timeFlow(pairing, consumer, provider, dataset, index) {
    const start = now();
    const at = () => now() - start;
    const say = (phase, extra = {}) => this.emit({ type: 'flow', pairing: pairing.id, index, phase, ms: at(), ...extra });
    // The dataset was published before the race, at another time than it
    // is consumed: its time is told with the flow, and not part of total.
    const provision = this.published.get(dataset) ?? 0;
    say('requested', { provision });
    const grant = await this.drivers.access(consumer, provider, dataset, { onPhase: (phase) => say(phase) });
    const ready = now();
    await this.drivers.firstByte(grant);
    // catalog and negotiation both count from the start: the contract is
    // agreed `negotiation` after the request, the catalog request included.
    const timing = { provision, catalog: grant.catalogAt - start, negotiation: grant.agreedAt - start, transfer: ready - grant.agreedAt, total: at() };
    say('firstByte', { timing });
    return timing;
  }
}

// flowLimit is how long one flow may take before its lane gives up and
// says so: a demo that waits in silence looks broken. Any connector here
// gets data within a few seconds; the calls of a flow that gives up still
// end on their own (drivers.mjs gives each wait a minute).
export const flowLimit = 50_000;

async function withinLimit(work, limitMs) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out: no data after ${limitMs / 1000} s`)), limitMs);
  });
  try {
    return await Promise.race([work, late]);
  } finally {
    clearTimeout(timer);
  }
}

let batches = 0;
// newBatch names a round of offers; unique within one dashboard process,
// and the time part keeps it unique across restarts.
function newBatch() {
  batches += 1;
  return `demo-${Date.now().toString(36)}-${batches}`;
}
