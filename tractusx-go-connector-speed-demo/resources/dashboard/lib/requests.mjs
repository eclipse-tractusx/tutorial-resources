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

// What the dashboard's API accepts from the page: a small JSON object, and
// for the race only the choices the page offers.

// The page's choices of flows per pairing; the server takes no others.
export const flowChoices = [1, 3, 5];

export const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

// readJSON reads a JSON object of at most limit bytes; anything else is
// refused with 400 (or 413 when too large).
export async function readJSON(req, limit = 1024) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > limit) throw Object.assign(new Error('request too large'), { status: 413 });
  }
  if (!body) return {};
  let value;
  try {
    value = JSON.parse(body);
  } catch {
    throw badRequest('the body is not JSON');
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw badRequest('the body must be a JSON object');
  return value;
}

// raceOptions takes 1, 3 or 5 flows (3 when left out) and a true or false
// for one pairing at a time (false when left out).
export function raceOptions(body) {
  // Only a missing field takes the default: null is a wrong value.
  const flows = body.flows === undefined ? 3 : body.flows;
  const sequential = body.sequential === undefined ? false : body.sequential;
  if (!flowChoices.includes(flows)) throw badRequest(`flows must be one of ${flowChoices.join(', ')}`);
  if (typeof sequential !== 'boolean') throw badRequest('sequential must be true or false');
  return { flows, sequential };
}
