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

// Why the footprint matters: a connector runs all day, every day, and spends
// most of that time waiting for the next request. What it costs is what it
// holds while it waits. This card turns the readings above into money per
// year, with the prices in plain sight and editable, so nobody has to take
// the figure on trust.

import { el, formatRatio } from './dom.js';

const hoursPerYear = 24 * 365;

// The defaults are AWS Fargate's on-demand list prices in Frankfurt
// (eu-central-1), the usual reference for "a container in the cloud".
export const defaultPrices = { perGiBHour: 0.00511, perVcpuHour: 0.04656 };

// yearlyCost is what one connector costs in a year when it holds memoryMiB
// and uses cpuCores (1 is one full core) the whole time.
export function yearlyCost({ memoryMiB, cpuCores }, prices = defaultPrices) {
  const memory = (memoryMiB / 1024) * prices.perGiBHour * hoursPerYear;
  const cpu = cpuCores * prices.perVcpuHour * hoursPerYear;
  return memory + cpu;
}

// averageByKind folds the per-connector samples into one footprint per kind
// of connector: the mean memory and the mean CPU in cores.
export function averageByKind(connectors, samples) {
  const byKind = {};
  for (const connector of Object.values(connectors)) {
    const list = samples[connector.name] ?? [];
    if (!list.length) continue;
    const kind = (byKind[connector.kind] ??= { memory: 0, cpu: 0, count: 0 });
    kind.memory += list.reduce((sum, s) => sum + s.memoryMiB, 0) / list.length;
    kind.cpu += list.reduce((sum, s) => sum + s.cpu, 0) / list.length / 100;
    kind.count += 1;
  }
  return Object.fromEntries(Object.entries(byKind).map(([kind, k]) => [kind, { memoryMiB: k.memory / k.count, cpuCores: k.cpu / k.count }]));
}

const money = (amount) => amount.toLocaleString('en', { style: 'currency', currency: 'USD', maximumFractionDigits: amount < 100 ? 2 : 0 });

export class Savings {
  constructor() {
    this.footprints = null;
    this.headline = el('p', { class: 'savings__headline' });
    this.detail = el('p', { class: 'savings__detail tx-muted' });
    this.count = numberInput(100, 1, 1);
    this.perGiB = numberInput(defaultPrices.perGiBHour, 0, 0.0001);
    this.perVcpu = numberInput(defaultPrices.perVcpuHour, 0, 0.0001);
    for (const input of [this.count, this.perGiB, this.perVcpu]) input.addEventListener('input', () => this.draw());
    this.node = el('div', { class: 'tx-card savings' },
      el('h3', { text: 'Why it matters: cheaper and greener to run' }),
      el('p', {},
        'A connector is on around the clock, but most of the time it is waiting for the next request. '
        + 'The Go connector waits at almost no CPU and in a few tens of MiB, and it is back to idle within '
        + 'milliseconds of a transfer. Tractus-X EDC keeps a Java virtual machine of about a gigabyte warm the '
        + 'whole time, and spends seconds of CPU on each flow.'),
      el('p', {},
        'What you pay a cloud provider, and the energy a data centre draws, follow what a service holds, not '
        + 'what it does. Less memory and idle CPU mean smaller and fewer machines: a lower bill, less power, '
        + 'and less hardware to build and cool. That makes the Go connector the more sustainable choice for a '
        + 'dataspace where every company runs one.'),
      this.headline,
      this.detail,
      el('div', { class: 'savings__inputs' },
        field('Connectors', this.count),
        field('USD per GiB-hour', this.perGiB),
        field('USD per vCPU-hour', this.perVcpu)),
      el('p', { class: 'savings__note tx-muted', text:
        'Default prices: AWS Fargate on demand, Frankfurt. The estimate counts only the connector containers '
        + 'with the footprint shown here, always on; databases, vaults and traffic are the same for both and left out.' }));
    this.draw();
  }

  // set takes {go, edc}, each {memoryMiB, cpuCores}, and where they come from.
  set(footprints, source) {
    this.footprints = footprints;
    this.source = source;
    this.draw();
  }

  prices() {
    return { perGiBHour: Number(this.perGiB.value) || 0, perVcpuHour: Number(this.perVcpu.value) || 0 };
  }

  draw() {
    const go = this.footprints?.go;
    const edc = this.footprints?.edc;
    if (!go || !edc) {
      this.headline.textContent = 'The estimate appears once both kinds of connector report their footprint.';
      this.detail.textContent = '';
      return;
    }
    const count = Math.max(1, Math.round(Number(this.count.value) || 1));
    const prices = this.prices();
    const goCost = yearlyCost(go, prices);
    const edcCost = yearlyCost(edc, prices);
    const saved = (edcCost - goCost) * count;
    this.headline.replaceChildren(
      `Running ${count.toLocaleString('en')} Go connectors instead of Tractus-X EDC saves about `,
      el('strong', { text: `${money(Math.max(0, saved))} a year` }), '.');
    this.detail.textContent = `One connector a year: ${money(goCost)} for Go, ${money(edcCost)} for Tractus-X EDC`
      + (goCost > 0 ? ` (${formatRatio(edcCost / goCost)} as much). ` : '. ')
      + `${this.source}`;
  }
}

function numberInput(value, min, step) {
  return el('input', { class: 'savings__input', type: 'number', value, min, step, inputmode: 'decimal' });
}

const field = (label, input) => el('label', { class: 'savings__field' }, el('span', { class: 'tx-muted', text: label }), input);
