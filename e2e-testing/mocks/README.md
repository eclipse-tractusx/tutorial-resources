# Mocks for the workshop

For a product that does not run in the workshop, a WireMock behaves like the product. Your TCK
tests the mock in the workshop, and later the real product in the developer toolbox, with the
same tests: only the address changes.

| Folder | What it is |
| --- | --- |
| `<product>/wiremock/mappings/` | How the mock answers, built from the product's OpenAPI. Stateful: a part you create can be read, changed and deleted, and is then gone (404). |
| `<product>/bruno/` | A [Bruno](https://www.usebruno.com/) collection that plays the application: it puts the mock into the state a test starts from, shows what your TCK called, and makes the calls the application would make on its own (as a consumer, or when it publishes a twin). One folder per test of the product's spec, `<n> <test-id>` with the test's number there, holds the calls that test makes in order; each request's docs name the TestLab step and the spec's checks. It does not test your product: TestLab does. |
| `<product>/mock.json` | The mock's base path, the address a team's TCK calls. For a product that asks for an API key, also `apiKey`: the TCK's `variable`, the `bruno` variable, the `header` it is sent in and the workshop `value`. The handout prints it in box M and fills it into the team's Bruno environment. |

## Run it on your machine

```bash
docker run --rm -p 8089:8080 -v "$PWD/industry-core-hub/wiremock:/home/wiremock" \
  wiremock/wiremock:3.13.2 --global-response-templating
```

Then open `industry-core-hub/bruno` in Bruno, pick the environment `mock`, and run
**0 Mock control / Reset every scenario**. It puts only this product's scenarios back to
`Started`: in the workshop every product shares one WireMock, and a global reset would also reset
the other teams' runs. Its script lists the product's scenario names; `deploy/build_mappings.py`
fails when that list and the mappings disagree, or when two products use the same scenario name.

## Deploy them for the workshop

One WireMock serves every product: `mocks/deploy` (see the [deployment guide](../docs/admin/deploy.md#the-product-mocks)).

## The addresses are already set

Every Bruno collection has two environments:

| Environment | For | What it holds |
| --- | --- | --- |
| `mock` | Your machine | The mock on localhost:8089. |
| `workshop` | Community Days | The mocks on the engine's host (`test-suite-engine-txcd.test.tractus-x.com/mock/…`), our side's connector `AI-Test-Dev-2` and BPN `BPNL000000000MQ6`, TestLab's partner connector `AI-Test-Dev-1` and BPN `BPNL000000000LQV`, and the registry sandbox. Only the secrets are left: the connector's API key and the registry sandbox's client secret (a mock's own API key, such as PURIS's, is fixed in its `mock.json`); *0 Mock control / Get a registry token* logs in with it. |

When the handouts are built, each team whose product has a Bruno collection also gets
`out/<team>.bruno-workshop.bru`: the same environment with every value from the inventory,
the API key and the connectors' DIDs included. Import it into Bruno as an environment; it stays
out of Git.

## Requests that go to a real connector

Some requests do not talk to the mock but to a Tractus-X EDC, through its Management API v3:

| Collection | Folder | What it does |
| --- | --- | --- |
| Industry Core Hub | *0 Connector setup* | Offers the registry on the owner's connector, as the hub does: client secret, access and usage policy, asset of type `DigitalTwinRegistry`, contract definition. And removes them again. Run it once before tests *1 register-and-share* and *5 serialized-part-share-and-unshare*. |
| Industry Core Hub | *8 application-fetches-from-testlab* | Not a test of the spec but a helper after its last test (7): the hub as a consumer, by hand: dataset request, negotiation through `/v3/edrs`, agreement, EDR, data address, and the call through the data plane. |
| Tractus-X EDC | *0 Connector control*, *1 partner-pulls-data* | Shows what is on your connector, and puts the offer of `partner_pulls_data.yaml` on it or takes it away, to try it by hand or to clean up after a failed run. |

The connectors speak DSP 2025-1 (`dataspace-protocol-http:2025-1`), where a connector is named by
its **DID**, not its BPN: `counterPartyId` and the offer's `assigner` are `testlabDid`. The offer
is signed exactly as the catalog returned it; EDC compares the two term by term and terminates the
negotiation on any difference, after it has already answered 200. So check the negotiation's state
and the EDR, never only the first answer.

## How a team works with it

We provide the running mock and the Bruno collection that configures it. The TCK is the team's own work: they write it in the Test Suite, from their spec.

1. **Prepare** the mock: *0 Mock control / Reset every scenario*. Click through the folder of
   your test once to see the calls it makes, then reset again.
2. **Run** your TCK in the Test Suite against the mock's address on your handout.
3. When a check fails, **look** at *0 Mock control / What did my test call* and *Calls nothing
   answered*: an unmatched call is a path or body the real product would not accept either.
4. For a step the application takes on its own (*As the application: …*), run that Bruno
   request at the point your test waits for it.

## Check the collections

Every test folder must pass against the mock, with the `mock` environment and with the
`workshop` one pointed at a local WireMock. CI runs:

```bash
npm install --global @usebruno/cli
mocks/deploy/check_bruno.sh            # or: mocks/deploy/check_bruno.sh portal puris
```

It starts one WireMock with the cluster set (`mocks/deploy/mappings`, so run
`deploy/build_mappings.py` first) and runs each folder from fresh scenarios. A request that calls a
real connector or registry, not the mock, carries the tag `connector` and is skipped. Keep the
requests to the variables of the committed `workshop` environment: teams import their environment
once. A constant a test needs goes into its folder's `vars:pre-request`. Scripts run in Bruno's
safe mode: no `URL`, no `require`.

## Done

| Product | Mock | Bruno |
| --- | --- | --- |
| Industry Core Hub | ✓ | ✓ |
| SD Factory | ✓ | ✓ |
| Item Relationship Service | ✓ | ✓ |
| Managed Service Orchestrator | ✓ | ✓ |
| Data Exchange Test Service | ✓ | ✓ |
| Discovery Finder | ✓ | ✓ |
| BPN Discovery | ✓ | ✓ |
| Semantic Hub | ✓ | ✓ |
| SSI DIM Wallet Stub | ✓ | ✓ |
| SSI Credential Issuer | ✓ | ✓ |
| Dataspace Management | ✓ | ✓ |
| Portal | ✓ | ✓ |
| BPDM | ✓ | ✓ |
| Traceability FOSS | ✓ | ✓ |
| PURIS | ✓ | ✓ |
| Knowledge Agents | ✓ | ✓ |
| Simple Data Exchanger | ✓ | ✓ |
| Tractus-X EDC | runs for real | ✓ |

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
