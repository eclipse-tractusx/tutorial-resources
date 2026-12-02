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

// A small HTTP server for the tests: answer(method, path, body) returns
// [status, json] or [status, json, headers] and every request is recorded.

import { createServer } from 'node:http';

export async function fakeServer(answer, listenOn = { port: 0, host: '127.0.0.1' }) {
  const requests = [];
  const server = createServer(async (req, res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : undefined;
    const path = req.url;
    requests.push({ method: req.method, path, body, headers: req.headers });
    const [status, json, headers = {}] = (await answer(req.method, path, body)) ?? [404, { error: 'not found' }];
    res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
    res.end(json === undefined ? '' : JSON.stringify(json));
  });
  await new Promise((resolve) => (listenOn.path ? server.listen(listenOn.path, resolve) : server.listen(listenOn.port, listenOn.host, resolve)));
  const address = server.address();
  return {
    url: typeof address === 'string' ? address : `http://127.0.0.1:${address.port}`,
    requests,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
