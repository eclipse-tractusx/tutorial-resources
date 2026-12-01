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

// The drivers of the running dataspace: the calls of drivers.mjs plus when
// a connector counts as ready, and the one thing an EDC runtime needs after
// each start (its STS secret).

import { access, firstByte, edcContext, publish, storeSTSSecret } from './drivers.mjs';
import { call, ok, until } from './http.mjs';
import { services } from './participants.mjs';

// isReady tells whether a connector serves requests now. A Go connector is
// ready when /healthz answers. EDC's protocol port answers before the
// management API is registered, so EDC is ready once a management call works,
// as runEDCWith in bench/archbench waits.
export async function isReady(connector) {
  if (!(await ok(connector.health))) return false;
  if (connector.kind === 'go') return true;
  try {
    await call('POST', `${connector.mgmt}/assets/request`, { body: { '@context': edcContext, '@type': 'QuerySpec' }, timeout: 2_000 });
    return true;
  } catch {
    return false;
  }
}

// stillReady tells whether a connector that was ready still is. Its health
// endpoint is enough, as a restart takes it down. isReady's management call
// would make Tractus-X EDC log a deprecation warning every time the
// dashboard asks, and bury the dashboard's own lines in the log.
export async function stillReady(connector) {
  return ok(connector.health);
}

export function liveDrivers({ vaultToken }) {
  return {
    ready: (connector) => until(`${connector.name} ready`, () => isReady(connector), { interval: 20, limit: 180_000 }),
    // onboard hands an EDC runtime the STS secret the seed job put into the
    // Vault; EDC keeps it in memory, so after every start.
    async onboard(connector) {
      if (connector.kind !== 'edc') return;
      const stored = await call('GET', `${services.vault}/${connector.name}/identities/${connector.name}/wallet-secret`, {
        headers: { 'X-Vault-Token': vaultToken },
      });
      await storeSTSSecret(connector, stored.data.data.value);
    },
    publish,
    access,
    firstByte,
  };
}
