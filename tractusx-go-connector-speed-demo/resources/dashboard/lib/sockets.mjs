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

// Who owns a TCP connection. All programs of the demo share one network
// namespace, so a call from one to another comes from localhost and its
// address says nothing. The kernel knows more: /proc/net/tcp lists every
// connection of the namespace with the user id of the process that opened
// it, and compose.yaml runs each program as a user of its own
// (programs.mjs).

import { readFileSync } from 'node:fs';

const tables = ['/proc/net/tcp', '/proc/net/tcp6'];

// portOf reads the port of an address like "0100007F:1F90".
const portOf = (address) => Number.parseInt(address.slice(address.lastIndexOf(':') + 1), 16);

// connections lists the rows of one table: the local and the remote port
// and the owner's user id. The columns are those of the kernel's
// tcp4_seq_show: sl, local, remote, state, queues, timer, retransmits, uid.
export function connections(table) {
  return table.split('\n').slice(1)
    .map((line) => line.trim().split(/\s+/))
    .filter((columns) => columns.length > 7)
    .map((columns) => ({ local: portOf(columns[1]), remote: portOf(columns[2]), uid: Number(columns[7]) }));
}

// ownerIn finds the user id of the client's end of a connection: the socket
// whose own port is clientPort and whose other end is serverPort. The
// server's end of the same connection has the two the other way round.
export function ownerIn(tableTexts, clientPort, serverPort) {
  for (const table of tableTexts) {
    const found = connections(table).find((c) => c.local === clientPort && c.remote === serverPort);
    if (found) return found.uid;
  }
  return null;
}

function readTables() {
  return tables.map((file) => {
    try {
      return readFileSync(file, 'utf8');
    } catch {
      return ''; // not Linux, or no such table: nobody is found
    }
  });
}

// socketOwner is the user id that called from clientPort to serverPort, or
// null when that connection is closed already.
export const socketOwner = (clientPort, serverPort) => ownerIn(readTables(), clientPort, serverPort);
