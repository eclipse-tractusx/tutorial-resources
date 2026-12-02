# Ready JSON schemas for E2E tests

Copy the ones your spec names (`tck.schemas`, column *Copy it from*) into your TCK's
`schemas/` folder. They check documents that have no OpenAPI of their own; answers of an API
with an OpenAPI are checked with `labs/validate/api_response` instead.

| Schema | Checks |
| --- | --- |
| `did_document.json` | A did:web DID document: DID context, verification methods with a public JWK, a CredentialService. |
| `verifiable_credential.json` | A W3C verifiable credential (1.1 or 2.0): context, types, DID issuer, subject, validity dates. |
| `membership_credential.json` | A Catena-X membership credential, with the member's BPN as holderIdentifier. |
| `verifiable_presentation.json` | A verifiable presentation with at least one credential, embedded or as a JWT. |
| `dcat_catalog.json` | A connector's DSP catalog: datasets with an id and at least one ODRL offer. |
| `edr.json` | The data address of a started transfer: data plane endpoint and token. |
| `shell_descriptor.json` | An AAS v3 shell descriptor as the Digital Twin Registry answers it. |
| `sparql_results.json` | SPARQL 1.1 JSON results: bindings for SELECT, a boolean for ASK. |
| `jwt_access_token.json` | An OAuth 2.0 token answer whose access token is a JWT. |

They are strict where the standard is and let everything else through, so that a product
adding fields of its own does not fail.

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
