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

// What the page may see of a captured body. The capture reads everything
// that crosses localhost, tokens, credentials and secrets included, so
// every body goes through here before it is kept: secrets are replaced,
// tokens lose their signature, the rest is cut to a size a person reads.

import { hidden } from './exchange.mjs';

export const shownLimit = 8 * 1024;
// How much of a body is looked at; what lies beyond is never kept.
const readLimit = 256 * 1024;

// Anything that starts like a JWT or like base64 of a JSON object: access
// tokens, ID tokens, credentials and presentations. Whole or cut off.
const signedToken = /eyJ[\w-]{16,}(?:\.[\w-]*){0,2}/g;
const secretField = /"(client_?secret|access_?token|refresh_?token|token|authorization|secret|password|api_?key)"(\s*:\s*)"(?:[^"\\]|\\.)*"/gi;
const secretParameter = /\b(client_secret|access_token|refresh_token|token|password)=[^&\s]*/gi;
// A secret handed to an EDC runtime through its management API
// (POST /v3/secrets): its value is the secret.
const edcSecret = /"@type"\s*:\s*"(?:[^"]*[/#:])?Secret"/;
const valueField = /"value"(\s*:\s*)"(?:[^"\\]|\\.)*"/g;
const textual = /json|text|xml|urlencoded|jwt|javascript/i;
const hiddenToken = '(a signed token, hidden on the page)';

// hideSecrets replaces every token and every field or form parameter that
// carries a credential.
export function hideSecrets(text) {
  return (edcSecret.test(text) ? text.replace(valueField, (_, colon) => `"value"${colon}"${hidden}"`) : text)
    .replace(secretField, (_, name, colon) => `"${name}"${colon}"${hidden}"`)
    .replace(secretParameter, (_, name) => `${name}=${hidden}`)
    .replace(signedToken, hiddenToken);
}

// A whole signed token (JWS compact form), with or without "Bearer ".
const wholeToken = /^(?:Bearer\s+)?(eyJ[\w-]*)\.([\w-]+)\.[\w-]+$/;
const secretName = /^(client_?secret|access_?token|refresh_?token|token|authorization|secret|password|api_?key)$/i;
const leftOut = '(left out: without it the token cannot be used)';

const partOf = (part) => {
  try {
    const value = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return value && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
};

// unsignedToken shows what a token says, its header and its claims, and
// leaves out the signature. That is what the demo is about (who signed what
// for whom, with which credentials), and what is left on the page is no
// token any more: nobody can send it anywhere. Tokens inside the claims (the
// access token in a self-issued ID token, the credentials in a
// presentation) are opened the same way.
function unsignedToken(text) {
  const match = wholeToken.exec(text);
  const header = match && partOf(match[1]);
  const claims = match && partOf(match[2]);
  if (!header || !claims) return null;
  return { header, claims: shownValue(claims), signature: leftOut };
}

// The same EDC secret as edcSecret above, once the body is parsed; its
// value field may be written out as a full IRI.
const isEdcSecret = (object) => /^(?:.*[/#:])?Secret$/.test(String(object['@type'] ?? ''));
const isValueField = (key) => /^(?:.*[/#:])?value$/.test(key);

// shownValue walks a parsed JSON body: tokens are opened without their
// signature, every other value of a secret field is hidden.
function shownValue(value, name = '') {
  if (Array.isArray(value)) return value.map((item) => shownValue(item, name));
  if (value && typeof value === 'object') {
    const secret = isEdcSecret(value);
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, secret && isValueField(key) ? hidden : shownValue(item, key)]));
  }
  if (typeof value !== 'string') return value;
  return unsignedToken(value) ?? (secretName.test(name) ? hidden : hideSecrets(value));
}

function formValue(name, value) {
  const shown = shownValue(value, name);
  return typeof shown === 'string' ? shown : JSON.stringify(shown, null, 2);
}

// readable sets JSON on lines of its own, and a form's fields one a line.
// Text that is neither, or JSON cut off, keeps no token at all.
function readable(text, type) {
  if (/urlencoded/i.test(type ?? '')) {
    return [...new URLSearchParams(text)].map(([name, value]) => `${name} = ${formValue(name, value)}`).join('\n');
  }
  try {
    return JSON.stringify(shownValue(JSON.parse(text)), null, 2);
  } catch {
    return hideSecrets(text);
  }
}

// shownBody turns a captured body (hex, as tshark prints it) into what the
// page shows: its size, its type and its text without secrets. The Vault's
// bodies are secrets as a whole and are not shown at all.
export function shownBody({ to, from, type, bodyHex }) {
  if (!bodyHex) return null;
  const bytes = Buffer.from(bodyHex, 'hex');
  const body = { size: bytes.length, type, text: '', cut: false };
  if (to === 'vault' || from === 'vault') return { ...body, text: `(a secret in the Vault: ${hidden})` };
  if (type && !textual.test(type)) return { ...body, text: `(${bytes.length} bytes, not text)` };
  const text = readable(bytes.subarray(0, readLimit).toString('utf8'), type);
  return { ...body, text: text.slice(0, shownLimit), cut: text.length > shownLimit || bytes.length > readLimit };
}
