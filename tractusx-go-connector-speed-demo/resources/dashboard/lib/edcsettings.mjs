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

// The settings of the two Tractus-X EDC runtimes. They are the ones
// bench/archbench proved with make bench-cross-cx (writeEDCConfig,
// edcCXSettings, edcObjectStoreSettings, edcResponseSettings, -edc-tuned);
// keep the two in step.

import { generateKeyPairSync } from 'node:crypto';

import { services } from './participants.mjs';

// tunedSettings lower the wait between two runs of each EDC state machine
// from 1000 ms to 10 ms (bench-cross -edc-tuned).
export const tunedSettings = `edc.negotiation.state-machine.iteration-wait-millis=10
edc.transfer.state-machine.iteration-wait-millis=10
edc.dataplane.state-machine.iteration-wait-millis=10
`;

// dataPlaneKeys is a fresh P-256 key pair as JWKs, the form EDC reads its
// data plane token keys in.
export function dataPlaneKeys() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return {
    privateJwk: JSON.stringify({ kid: 'public-key', ...privateKey.export({ format: 'jwk' }) }),
    publicJwk: JSON.stringify({ kid: 'public-key', ...publicKey.export({ format: 'jwk' }) }),
  };
}

// edcSettings is the properties file of one runtime: name is "provider"
// (ports 1119x, 11291) or "consumer" (1219x, 12291); did and clientId are its
// identity in the IdentityHub.
export function edcSettings({ name, did, clientId, keys, tuned = false }) {
  const p = name === 'provider' ? 1 : 2;
  return `edc.participant.id=${did}
edc.runtime.id=${name}
edc.component.id=${name}
web.http.port=1${p}191
web.http.path=/api
web.http.management.port=1${p}193
web.http.management.path=/management
web.http.protocol.port=1${p}194
web.http.protocol.path=/protocol
web.http.control.port=1${p}192
web.http.control.path=/control
web.http.public.port=1${p}291
web.http.public.path=/public
edc.dsp.callback.address=http://localhost:1${p}194/protocol
edc.dataplane.api.public.baseurl=http://localhost:1${p}291/public
edc.dataplane.api.public.response.baseurl=http://localhost:1${p}291/public/responseChannel
edc.transfer.proxy.token.signer.privatekey.alias=private-key
edc.transfer.proxy.token.verifier.publickey.alias=public-key
private-key=${keys.privateJwk}
edc.iam.publickeys.dataplane.id=public-key
edc.iam.publickeys.dataplane.value=${keys.publicJwk}
edc.iam.sts.oauth.token.url=${services.walletSTS}
edc.iam.sts.oauth.client.id=${clientId}
edc.iam.sts.oauth.client.secret.alias=sts-client-secret
edc.iam.trusted-issuer.tractusx.id=${services.issuerDID}
edc.iam.did.web.use.https=false
edc.iam.dcp.scopes.membership.id=membership
edc.iam.dcp.scopes.membership.type=DEFAULT
edc.iam.dcp.scopes.membership.value=org.eclipse.dspace.dcp.vc.type:MembershipCredential:read
tx.edc.iam.dcp.bdrs.server.url=${services.bdrsDirectory}
tx.edc.iam.dcp.credentialservice.url=${services.walletCredentials}edc-${name}
edc.aws.endpoint.override=http://localhost:4566
edc.aws.access.key=test
edc.aws.secret.access.key=test
edc.blobstore.endpoint.template=http://127.0.0.1:10000/%s
` + (tuned ? tunedSettings : '');
}
