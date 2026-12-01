--################################################################################
--  Copyright (c) 2026 Catena-X Automotive Network e.V.
--  Copyright (c) 2026 Contributors to the Eclipse Foundation
--
--  See the NOTICE file(s) distributed with this work for additional
--  information regarding copyright ownership.
--
--  This program and the accompanying materials are made available under the
--  terms of the Apache License, Version 2.0 which is available at
--  https://www.apache.org/licenses/LICENSE-2.0.
--
--  Unless required by applicable law or agreed to in writing, software
--  distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
--  WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
--  License for the specific language governing permissions and limitations
--  under the License.
--
--  AI Disclosure: This file was entirely AI-generated.
--  The AI-generated portions are made available under CC0-1.0 and not subject
--  to the project's license. The human contributor has reviewed and verified
--  that the code is correct.
--
--  SPDX-License-Identifier: Apache-2.0 AND CC0-1.0
--  Assisted-By: Claude Code (claude-opus-5-5)

-- The framework agreements each participant of the speed demo signed, by
-- BPNL: the two Go connectors (alice, bob) and the two Tractus-X EDC runtimes
-- (edc-provider, edc-consumer). The issuer's "agreements" attestation reads
-- this table, and the contract version goes into the
-- DataExchangeGovernanceCredential that Catena-X's FrameworkAgreement term
-- checks. PostgreSQL runs it on its first start.
CREATE TABLE framework_agreements (holder_id TEXT PRIMARY KEY, contract_version TEXT NOT NULL);
INSERT INTO framework_agreements VALUES
  ('BPNL000000000001', '1.0'), ('BPNL000000000002', '1.0'),
  ('BPNL00000000E001', '1.0'), ('BPNL00000000E002', '1.0');
