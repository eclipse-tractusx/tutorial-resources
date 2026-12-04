# Community Days 2026

The session at the 7th Eclipse Tractus-X Community Days, 3–4 December 2026, ARENA2036,
Stuttgart: where everything is, which team has which product, and how the accounts were
made.

[Home](../index.md) · [For administrators](index.md)

## The addresses

| What | Address | Reached by |
| --- | --- | --- |
| Test Suite with the IDE | <https://test-suite-txcd.test.tractus-x.com> | Participants' browsers |
| Sign-in | `https://test-suite-auth-txcd.test.tractus-x.com` | Participants' browsers, through the Test Suite |
| Hello service (chapter 3) | `https://test-suite-engine-txcd.test.tractus-x.com/hello-service` | Browsers, laptops and the engine |
| Your side: connector `AI-Test-Dev-2` | DSP `https://edc-ai-test-dev-2.test.tractus-x.com/api/v1/dsp/2025-1`, BPN `BPNL000000000MQ6` | The engine and the partner |
| Your side: Digital Twin Registry, the sandbox | `https://test-suite-engine-txcd.test.tractus-x.com/dtr-sandbox/api/v3`, OAuth2 | The engine |
| Partner side: connector `AI-Test-Dev-1` | DSP `https://edc-ai-test-dev-1.test.tractus-x.com/api/v1/dsp/2025-1`, BPN `BPNL000000000LQV` | The engine runs every test from it |

All of it runs on ARENA2036's cluster. The two connectors are ARENA2036's, one **shared
pair** for every team (the fallback in [Deploy](deploy.md#one-pair-per-team)): each team
names its asset and policy ids after its product, so the teams do not collide.

Two addresses on the handout are not public, by design. They are what the provider's
connector reaches, and the engine only puts them into the offer it creates:

| Handout, box C | Value | Why |
| --- | --- | --- |
| Product, as the connector reaches it | The hello service | A stand-in API for the template, for every product that is not a registry |
| Registry, as the connector reaches it | `http://dtr-sandbox-internal:8080/dtr-sandbox/api/v3` | The sandbox registry without sign-in, inside the cluster. The engine allows exactly this host. |

The sandbox registry's public address needs a sign-in. Box C prints it, so a team that has
to register the registry itself (chapter 6) can:

| Handout, box C | Value | Enter it in the IDE as |
| --- | --- | --- |
| Registry auth server URL | `https://test-suite-auth-txcd.test.tractus-x.com` | Auth server URL |
| Registry realm | `dtr-sandbox` | Realm |
| Registry client ID | `dtr-sandbox` | Client ID |
| Registry client secret | Cluster Secret `dtr-sandbox`, key `client-secret` | Client secret |

In the inventory these are `dtrAuthUrl`, `dtrRealm`, `dtrClientId` and `dtrClientSecret`, set
once at the top for every team.

A mocked product that asks for its own API key refuses only a call without one, so its key is
fixed in its `mocks/<product>/mock.json` and printed in box M: `workshop-puris-key` for PURIS
(`puris_api_key`) and `workshop-agent-key` for Knowledge Agents (`agent_api_key`).

## Enough products?

Yes: all 21 products with an [E2E spec](../specs/index.md) are handed out, and no product twice
in the same session. Each session has three teams on a product that runs with what ARENA2036
provides (a connector pair, wallets, a registry, a BDRS: **Digital Twin Registry**, **Tractus-X
EDC**, **IdentityHub**, **BDRS**) and six on a product that is built and compiled in the
workshop and run where it is deployed. The Digital Twin Registry, the worked example and the
only spec proven so far, is in every session; EDC, IdentityHub, BDRS and the Portal are in two
each.

The column **Needs from the toolbox** is what a run needs next to the product, from each spec's
`tck.toolbox.needs`; [the specs page](../specs/index.md#what-the-developer-toolbox-has-to-provide)
adds up what the developer toolbox still lacks.

More teams than nine in a session? Give a second team one of that session's products that
runs in the workshop.

## Teams

Nine teams per session, three people each (Driver, Navigator, Skeptic).

The roles apply only to the team's spec work. Everybody does the Hello World part on their own first. For the spec, each person takes one role, and the team can swap roles between chapters:

| Role | What they do |
| --- | --- |
| Driver | Has the keyboard and writes the test in the IDE. |
| Navigator | Reads the spec and the handout and tells the Driver what to do next. |
| Skeptic | Questions every step and checks that the test really proves what the spec says, failure cases included. |

The three people of a team share one account in the Test Suite IDE, the team's account on their handout. They save their test there as drafts and upload them, so all three see the latest version and can improve it together.
 The list is
[`catalog/assignments.community-days-2026.json`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/catalog/assignments.community-days-2026.json);
the handouts were built from it with `--assignments`. Each handout links to the team's spec,
with a QR code for it in box **A**.

| Session | Team | Product and its spec | Needs from the toolbox | Runs in the workshop | The test proves |
| --- | --- | --- | --- | --- | --- |
| Session 1 | `team-01` | [Digital Twin Registry](../specs/sldt-digital-twin-registry.md) | Connector, Wallet, BDRS, Digital Twin Registry | Yes | A partner finds a twin by its part number and reads it through the owner's connector, and a twin that does not exist is not found. |
| Session 1 | `team-02` | [Tractus-X EDC (connector)](../specs/tractusx-edc.md) | Connector, Wallet, BDRS | Yes | A partner finds an offer in the catalog, negotiates a contract and gets the data, and without a token it gets nothing. |
| Session 1 | `team-03` | [Tractus-X IdentityHub (wallet and IssuerService)](../specs/tractusx-identityhub.md) | Connector, Wallet, BDRS | Yes | A partner whose wallet holds the right credentials gets the contract, and an offer meant for another company stays invisible to it. |
| Session 1 | `team-04` | [BPN Discovery](../specs/sldt-bpn-discovery.md) | None: API tests | Build and compile | A part number a member registers resolves to the member's BPN, and once it is removed it resolves to nothing. |
| Session 1 | `team-05` | [Business Partner Data Management (BPDM)](../specs/bpdm.md) | None: API tests | Build and compile | A business partner a member uploads to the Gate can be read back, and the Gate refuses a caller without a token. |
| Session 1 | `team-06` | [Portal](../specs/portal.md) | None: API tests | Build and compile | A company's technical user reads its own company data and its connectors, and cannot read another company's. |
| Session 1 | `team-07` | [Industry Core Hub](../specs/industry-core-hub.md) | Connector, Wallet, BDRS, Digital Twin Registry, Submodel server | Build and compile | A part registered in the hub and shared with a partner becomes a twin the partner finds and reads through the owner's connector. |
| Session 1 | `team-08` | [Item Relationship Service (IRS)](../specs/item-relationship-service.md) | Connector, Wallet, BDRS, Digital Twin Registry, Submodel server, Discovery Finder, BPN Discovery | Build and compile | A job for a known part completes and returns its tree of parts; a job for an unknown part ends without relationships; a bad request is refused. |
| Session 1 | `team-09` | [PURIS](../specs/puris.md) | Connector, Wallet, BDRS, Digital Twin Registry | Build and compile | A supplier's PURIS offers its stock and forecasts through its connector, and the customer's PURIS finds those offers and reads the item stock for a shared material. |
| Session 2 | `team-10` | [Digital Twin Registry](../specs/sldt-digital-twin-registry.md) | Connector, Wallet, BDRS, Digital Twin Registry | Yes | A partner finds a twin by its part number and reads it through the owner's connector, and a twin that does not exist is not found. |
| Session 2 | `team-11` | [Tractus-X EDC (connector)](../specs/tractusx-edc.md) | Connector, Wallet, BDRS | Yes | A partner finds an offer in the catalog, negotiates a contract and gets the data, and without a token it gets nothing. |
| Session 2 | `team-12` | [BPN-DID Resolution Service (BDRS)](../specs/bpn-did-resolution-service.md) | Connector, Wallet, BDRS | Yes | A partner is found and its catalog is reached with nothing but its BPN, and it resolves to the right identity. |
| Session 2 | `team-13` | [Discovery Finder](../specs/sldt-discovery-finder.md) | None: API tests | Build and compile | A caller asks which discovery services exist for an identifier type and gets their addresses; a caller without a token is refused. |
| Session 2 | `team-14` | [Self-Description Factory](../specs/sd-factory.md) | Wallet | Build and compile | A self-description requested for a legal person comes back as a signed verifiable credential, and an incomplete request is refused. |
| Session 2 | `team-15` | [SSI DIM Wallet Stub](../specs/ssi-dim-wallet-stub.md) | Connector | Build and compile | A participant gets a token from the stub's STS, its DID document resolves, and a wrong client secret is refused. |
| Session 2 | `team-16` | [Portal](../specs/portal.md) | None: API tests | Build and compile | A company's technical user reads its own company data and its connectors, and cannot read another company's. |
| Session 2 | `team-17` | [Trace-X (Traceability FOSS)](../specs/traceability-foss.md) | Connector, Wallet, BDRS, Digital Twin Registry, Submodel server, IRS | Build and compile | A user reads the company's as-built parts, and a quality notification sent to a supplier arrives there. |
| Session 2 | `team-18` | [Knowledge Agents](../specs/knowledge-agents.md) | Connector, Wallet, BDRS | Build and compile | A federated SPARQL query sent to the consumer's agent is answered with data from the provider's graph, and a malformed query is refused. |
| Session 3 | `team-19` | [Digital Twin Registry](../specs/sldt-digital-twin-registry.md) | Connector, Wallet, BDRS, Digital Twin Registry | Yes | A partner finds a twin by its part number and reads it through the owner's connector, and a twin that does not exist is not found. |
| Session 3 | `team-20` | [Tractus-X IdentityHub (wallet and IssuerService)](../specs/tractusx-identityhub.md) | Connector, Wallet, BDRS | Yes | A partner whose wallet holds the right credentials gets the contract, and an offer meant for another company stays invisible to it. |
| Session 3 | `team-21` | [BPN-DID Resolution Service (BDRS)](../specs/bpn-did-resolution-service.md) | Connector, Wallet, BDRS | Yes | A partner is found and its catalog is reached with nothing but its BPN, and it resolves to the right identity. |
| Session 3 | `team-22` | [Semantic Hub](../specs/sldt-semantic-hub.md) | None: API tests | Build and compile | A published aspect model can be read by its URN, its JSON schema can be generated, and an unknown URN is not found. |
| Session 3 | `team-23` | [Dataspace Management](../specs/dataspace-mgm.md) | None: API tests | Build and compile | A participant's data is read through the dataspace management services, and a caller without a token is refused. |
| Session 3 | `team-24` | [SSI Credential Issuer](../specs/ssi-credential-issuer.md) | Wallet, Portal backend | Build and compile | A company asks for a framework credential, sees its request, and an unknown credential type is refused. |
| Session 3 | `team-25` | [Managed Simple Data Exchanger (SDE)](../specs/managed-simple-data-exchanger.md) | Connector, Wallet, BDRS, Digital Twin Registry | Build and compile | Serial part data uploaded to the exchanger becomes a twin and an offer that a partner finds and reads through the connector. |
| Session 3 | `team-26` | [Managed Service Orchestrator](../specs/managed-service-orchestrator.md) | None: API tests | Build and compile | A request to provision a service for a company is accepted and reported, and a request for an unknown offer is refused. |
| Session 3 | `team-27` | [E2E Data Exchange Test Service](../specs/data-exchange-test-service.md) | Connector, Wallet, BDRS, Portal backend | Build and compile | The test service runs a data exchange check against a participant's connector and reports the result. |

## The handouts

Ready to print, one A4 page per team, nine per file:

| Session | Handouts |
| --- | --- |
| Session 1 · Thu 3 Dec, 14:15 | [Teams 01–09](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/community-days-2026/session-1-teams-01-09.pdf) |
| Session 2 · Thu 3 Dec, after the coffee break | [Teams 10–18](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/community-days-2026/session-2-teams-10-18.pdf) |
| Session 3 · Fri 4 Dec, 09:30 | [Teams 19–27](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/community-days-2026/session-3-teams-19-27.pdf) |

Box **B** holds the team's account and password, and box **C** the registry sandbox's client
secret, so a handout is all a team needs.

> [!WARNING]
> These passwords and the registry's client secret are public in this repository, by the
> organisers' choice: the accounts
> exist only for the workshop and run nothing but TCKs against the workshop's sandbox. They
> are deleted after the event (below).

## Accounts and organizations

| Per team | Value |
| --- | --- |
| Organization | `CD26 Team NN`, on the plan with the IDE |
| Account | One, organization administrator. Its name and password are in box **B** of the handout. |
| First sign-in | Accept the privacy policy. No mail is sent, no authenticator app is asked for. |
| App under test | The team's product, version `workshop` |
| EDC connector | `AI-Test-Dev-2 (workshop provider)`, registered with its Management API, so the tests create their own offers (option A of [Configure](configure.md#2-tests-that-prepare-their-own-offers)) |
| Digital Twin Registry | `DTR sandbox`, registered with its OAuth2 client |

The Test Suite's operators create all of this with one script from the team list and a
password file that is never committed. The handouts are built from the same file with
[`build_handouts.py`](handouts.md).

## After the event

- [ ] Delete the 27 organizations and their accounts.
- [ ] Delete the accounts before anything else: their passwords are in the handouts here.
- [ ] Rotate the client secret of the Keycloak client `dtr-sandbox`: it is in the handouts too.
- [ ] Tell the committers of each product how many pull requests are waiting.

---

[← Run of show](run-of-show.md) · [Home](../index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
