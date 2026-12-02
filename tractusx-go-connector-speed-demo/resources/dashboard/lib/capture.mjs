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

// The HTTP calls between the programs of the demo, read off the loopback
// interface with tshark (Wireshark's command line). Everything in the demo
// is plain HTTP on localhost in one network namespace, so one capture sees
// every call: connector to connector, to the wallets, the issuer, BDRS, the
// Vault and the backend.
//
// tshark does the parsing (TCP reassembly, HTTP, chunked and compressed
// bodies) and prints one JSON line per request and per answer; this file
// only reads those lines. It needs the NET_RAW capability (compose.yaml).

import { spawn } from 'node:child_process';

// What tshark prints of each HTTP message. The request's header lines come
// whole: the call log reads the client, the token's issuer and the flow tag
// from them and keeps none.
const fields = [
  'frame.number', 'frame.time_epoch', 'tcp.srcport', 'tcp.dstport', 'tcp.stream',
  'http.request.method', 'http.request.uri', 'http.request.line',
  'http.response.code', 'http.time', 'http.request_in', 'http.content_type', 'http.file_data',
];

// Not the page's own traffic with this dashboard (8800), and not PostgreSQL.
const captureFilter = 'tcp and not port 8800 and not port 25432';
// tshark keeps every conversation it has seen; -M starts it afresh after
// this many packets, so its memory stays bounded however long the demo runs.
const packetsPerSession = 200_000;
// One line holds a whole body as hex: the 1 MiB dataset needs 2 MiB.
export const lineLimit = 8 * 1024 * 1024;

export const tsharkArgs = [
  '-i', 'lo', '-l', '-n', '-Q', '-M', String(packetsPerSession), '-f', captureFilter, '-Y', 'http', '-T', 'ek',
  ...fields.flatMap((field) => ['-e', field]),
];

const first = (layers, field) => layers[field]?.[0];

// headersOf turns "Name: value\r\n" lines into {name: value}, names in
// lower case; of a repeated header the first one counts.
function headersOf(lines = []) {
  const headers = {};
  for (const line of lines) {
    const colon = line.indexOf(':');
    if (colon < 1) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    headers[name] ??= line.slice(colon + 1).trim();
  }
  return headers;
}

// messageOf reads one line of tshark's output: a request, an answer, or
// null for anything else (tshark's index lines, a broken line).
export function messageOf(line) {
  let layers;
  try {
    layers = JSON.parse(line).layers;
  } catch {
    return null;
  }
  if (!layers) return null;
  const frame = Number(first(layers, 'frame_number'));
  const common = { frame, type: first(layers, 'http_content_type') ?? null, bodyHex: first(layers, 'http_file_data') ?? null };
  if (first(layers, 'http_request_method')) {
    return {
      ...common,
      kind: 'request',
      at: Math.round(Number(first(layers, 'frame_time_epoch')) * 1000),
      // tshark's number of the connection the request came on.
      stream: Number(first(layers, 'tcp_stream') ?? NaN),
      clientPort: Number(first(layers, 'tcp_srcport')),
      serverPort: Number(first(layers, 'tcp_dstport')),
      method: first(layers, 'http_request_method'),
      uri: first(layers, 'http_request_uri') ?? '/',
      headers: headersOf(layers.http_request_line),
    };
  }
  if (first(layers, 'http_response_code')) {
    return {
      ...common,
      kind: 'answer',
      answerTo: Number(first(layers, 'http_request_in')),
      status: Number(first(layers, 'http_response_code')),
      ms: Number(first(layers, 'http_time') ?? 0) * 1000,
    };
  }
  return null;
}

// lines calls onLine for each line of a stream. A line longer than limit is
// dropped whole, so a body of any size cannot fill the memory.
export function lines(stream, limit, onLine) {
  let kept = '';
  let dropping = false;
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    let rest = chunk;
    for (let end = rest.indexOf('\n'); end >= 0; end = rest.indexOf('\n')) {
      const line = kept + rest.slice(0, end);
      rest = rest.slice(end + 1);
      kept = '';
      if (!dropping && line.length <= limit) onLine(line);
      dropping = false;
    }
    if (dropping) return;
    kept += rest;
    if (kept.length > limit) {
      kept = '';
      dropping = true;
    }
  });
}

// Capture runs tshark for as long as the dashboard runs and hands every
// request and answer to onMessage. If tshark is not there (the dashboard on
// a laptop, without Docker) or may not capture, `problem` says so and the
// page shows no calls.
export class Capture {
  constructor({ onMessage, run = spawn, restartAfter = 2_000 }) {
    Object.assign(this, { onMessage, run, restartAfter });
    this.problem = 'not started';
    this.restarts = 0;
  }

  start() {
    const tshark = this.run('tshark', tsharkArgs, { stdio: ['ignore', 'pipe', 'pipe'] });
    const started = Date.now();
    this.problem = null;
    let complaint = '';
    tshark.stderr.setEncoding('utf8');
    tshark.stderr.on('data', (text) => { complaint = (complaint + text).slice(-400); });
    lines(tshark.stdout, lineLimit, (line) => {
      const message = messageOf(line);
      if (message) this.onMessage(message);
    });
    tshark.on('error', (err) => { this.problem = err.code === 'ENOENT' ? 'tshark is not installed' : err.message; });
    tshark.on('exit', (code) => {
      if (this.problem) return; // it never ran: don't try again
      this.restarts = Date.now() - started > 60_000 ? 1 : this.restarts + 1;
      // A capture that ends at once, again and again, will not get better.
      if (this.restarts > 5) {
        this.problem = `tshark stopped (${code}): ${complaint.trim().split('\n').at(-1) ?? ''}`;
        return;
      }
      setTimeout(() => this.start(), this.restartAfter).unref();
    });
    return this;
  }
}
