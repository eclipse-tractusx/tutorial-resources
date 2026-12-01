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

// The Docker Engine API over its Unix socket, for what `docker stats` shows
// (CPU and memory per container) and to stop and start a connector for the
// cold start race. Only the services in `allowed` of this compose project
// are ever touched: the socket gives full control of the Docker host.

import { request } from 'node:http';

const apiVersion = 'v1.43';

export class Docker {
  constructor({ socketPath = '/var/run/docker.sock', project, allowed }) {
    this.socketPath = socketPath;
    this.project = project;
    this.allowed = new Set(allowed);
    this.ids = new Map(); // service -> container id
  }

  // api sends one request and returns the parsed JSON answer, or null.
  api(method, path) {
    return new Promise((resolve, reject) => {
      const req = request({ socketPath: this.socketPath, method, path: `/${apiVersion}${path}`, timeout: 15_000 }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString();
          // 304: already started or stopped.
          if (res.statusCode >= 300 && res.statusCode !== 304) return reject(new Error(`docker ${method} ${path}: ${res.statusCode} ${text.slice(0, 200)}`));
          resolve(text ? JSON.parse(text) : null);
        });
      });
      req.on('timeout', () => req.destroy(new Error(`docker ${method} ${path}: timed out`)));
      req.on('error', reject);
      req.end();
    });
  }

  // discover finds the containers of the allowed services.
  async discover() {
    const filters = encodeURIComponent(JSON.stringify({ label: [`com.docker.compose.project=${this.project}`] }));
    const containers = await this.api('GET', `/containers/json?all=1&filters=${filters}`);
    for (const c of containers) {
      const service = c.Labels?.['com.docker.compose.service'];
      if (this.allowed.has(service)) this.ids.set(service, c.Id);
    }
    return [...this.ids.keys()];
  }

  id(service) {
    if (!this.allowed.has(service)) throw new Error(`${service} is not a connector of this demo`);
    const id = this.ids.get(service);
    if (!id) throw new Error(`no container for ${service}`);
    return id;
  }

  stats(service) {
    return this.api('GET', `/containers/${this.id(service)}/stats?stream=false&one-shot=true`);
  }

  stop(service) {
    return this.api('POST', `/containers/${this.id(service)}/stop?t=10`);
  }

  start(service) {
    return this.api('POST', `/containers/${this.id(service)}/start`);
  }
}

// sample is what the dashboard keeps of one stats answer.
export function sample(stats, at = Date.now()) {
  const cpu = stats?.cpu_stats ?? {};
  return {
    at,
    cpuNs: cpu.cpu_usage?.total_usage ?? 0,
    systemNs: cpu.system_cpu_usage ?? 0,
    cpus: cpu.online_cpus || cpu.cpu_usage?.percpu_usage?.length || 1,
    memoryMiB: memoryMiB(stats?.memory_stats),
    running: Boolean(stats?.memory_stats?.usage),
  };
}

// memoryMiB is the memory `docker stats` shows: usage without the page cache
// the kernel can drop (inactive_file on cgroup v2, total_inactive_file on v1).
export function memoryMiB(memory) {
  if (!memory?.usage) return 0;
  const stats = memory.stats ?? {};
  const cache = stats.inactive_file ?? stats.total_inactive_file ?? 0;
  return Math.max(0, memory.usage - cache) / (1 << 20);
}

// cpuPercent is the CPU use between two samples as `docker stats` shows it:
// 100 % is one full core.
export function cpuPercent(before, after) {
  const used = after.cpuNs - before.cpuNs;
  const system = after.systemNs - before.systemNs;
  if (!before.cpuNs || used < 0 || system <= 0) return 0;
  return (used / system) * after.cpus * 100;
}
