# Mocks for the workshop

For a product that does not run in the workshop, a WireMock behaves like the product. Your TCK
tests the mock in the workshop, and later the real product in the developer toolbox, with the
same tests: only the address changes.

| Folder | What it is |
| --- | --- |
| `<product>/wiremock/mappings/` | How the mock answers, built from the product's OpenAPI. Stateful: a part you create can be read, changed and deleted, and is then gone (404). |
| `<product>/bruno/` | A [Bruno](https://www.usebruno.com/) collection that plays the application: it puts the mock into the state a test starts from, shows what your TCK called, and makes the calls the application would make on its own (as a consumer, or when it publishes a twin). It does not test anything: TestLab does. |
| `<product>/tck-sample/` | A small TCK that passes against the mock, to show the shape. |

## Run it on your machine

```bash
docker run --rm -p 8089:8080 -v "$PWD/industry-core-hub/wiremock:/home/wiremock" \
  wiremock/wiremock:3.13.2 --global-response-templating
```

Then open `industry-core-hub/bruno` in Bruno, pick the environment `mock`, and run
**0 Mock control / Reset every scenario**. The sample TCK passes:

```bash
cd industry-core-hub/tck-sample && testlab run index.yaml --yes
```

## Deploy them for the workshop

One WireMock serves every product: `mocks/deploy` (see the [deployment guide](../docs/admin/deploy.md#the-product-mocks)). All 17 sample TCKs pass against it.

## How a team works with it

1. **Prepare** the mock with the folder of your test in Bruno.
2. **Run** your TCK in the Test Suite against the mock's address on your handout.
3. When a check fails, **look** at *0 Mock control / What did my test call* and *Calls nothing
   answered*: an unmatched call is a path or body the real product would not accept either.
4. For a step the application takes on its own (*As the application: …*), run that Bruno
   request at the point your test waits for it.

## Done

| Product | Mock | Bruno | Sample TCK |
| --- | --- | --- | --- |
| Industry Core Hub | ✓ | ✓ | ✓ passes |
| SD Factory | ✓ | ✓ | ✓ passes |
| Item Relationship Service | ✓ | ✓ | ✓ passes |
| Managed Service Orchestrator | ✓ | ✓ | ✓ passes |
| Data Exchange Test Service | ✓ | ✓ | ✓ passes |
| Discovery Finder | ✓ | ✓ | ✓ passes |
| BPN Discovery | ✓ | ✓ | ✓ passes |
| Semantic Hub | ✓ | ✓ | ✓ passes |
| SSI DIM Wallet Stub | ✓ | ✓ | ✓ passes |
| SSI Credential Issuer | ✓ | ✓ | ✓ passes |
| Dataspace Management | ✓ | ✓ | ✓ passes |
| Portal | ✓ | ✓ | ✓ passes |
| BPDM | ✓ | ✓ | ✓ passes |
| Traceability FOSS | ✓ | ✓ | ✓ passes |
| PURIS | ✓ | ✓ | ✓ passes |
| Knowledge Agents | ✓ | ✓ | ✓ passes |
| Simple Data Exchanger | ✓ | ✓ | ✓ passes |

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
