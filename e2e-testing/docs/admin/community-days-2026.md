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

## Enough products?

Yes. Four products of the catalog run with what ARENA2036 provides (a connector pair, wallets,
a registry, a BDRS): **Digital Twin Registry**, **Tractus-X EDC**, **IdentityHub** and **BDRS**.
With their further scenarios that is nine different assignments, one for each of the nine
teams of a session. The three sessions reuse the nine, so every product gets pull requests
from three teams with three viewpoints.

More teams than nine in a session? In this order: a second team on the same product with
another scenario, then a product from the catalog's second table (build and compile, no
run), for example the Discovery Finder or the Semantic Hub.

## Teams

Nine teams per session, three people each (Driver, Navigator, Skeptic). The list is
[`catalog/assignments.community-days-2026.json`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/catalog/assignments.community-days-2026.json);
the handouts were built from it with `--assignments`.

| Session | Team | Product | Scenario |
| --- | --- | --- | --- |
| Session 1 | `team-01` | Digital Twin Registry | A twin its owner registers can be read back, and a partner finds and reads it through the owner's connector. |
| Session 1 | `team-02` | Digital Twin Registry | A partner only sees the twins and identifiers it is allowed to see. |
| Session 1 | `team-03` | Digital Twin Registry | A twin that does not exist is answered with 404. |
| Session 1 | `team-04` | Tractus-X EDC (connector) | A provider offers an asset under a policy, and a partner finds it in the catalog, negotiates a contract and pulls the data. |
| Session 1 | `team-05` | Tractus-X EDC (connector) | Data is served with a valid EDR token and refused without one. |
| Session 1 | `team-06` | Tractus-X EDC (connector) | A push transfer delivers the data to the partner's endpoint. |
| Session 1 | `team-07` | Tractus-X EDC (connector) | A partner without the required credential is refused the contract. |
| Session 1 | `team-08` | Tractus-X IdentityHub (wallet and IssuerService) | A participant presents its membership credential in a contract negotiation and is accepted, and a policy asking for a credential it does not hold is refused. |
| Session 1 | `team-09` | BPN-DID Resolution Service (BDRS) | A partner's BPN is resolved to its DID, and the partner's catalog is reached with nothing but that BPN. |
| Session 2 | `team-10` | Digital Twin Registry | A twin its owner registers can be read back, and a partner finds and reads it through the owner's connector. |
| Session 2 | `team-11` | Digital Twin Registry | A partner only sees the twins and identifiers it is allowed to see. |
| Session 2 | `team-12` | Digital Twin Registry | A twin that does not exist is answered with 404. |
| Session 2 | `team-13` | Tractus-X EDC (connector) | A provider offers an asset under a policy, and a partner finds it in the catalog, negotiates a contract and pulls the data. |
| Session 2 | `team-14` | Tractus-X EDC (connector) | Data is served with a valid EDR token and refused without one. |
| Session 2 | `team-15` | Tractus-X EDC (connector) | A push transfer delivers the data to the partner's endpoint. |
| Session 2 | `team-16` | Tractus-X EDC (connector) | A partner without the required credential is refused the contract. |
| Session 2 | `team-17` | Tractus-X IdentityHub (wallet and IssuerService) | A participant presents its membership credential in a contract negotiation and is accepted, and a policy asking for a credential it does not hold is refused. |
| Session 2 | `team-18` | BPN-DID Resolution Service (BDRS) | A partner's BPN is resolved to its DID, and the partner's catalog is reached with nothing but that BPN. |
| Session 3 | `team-19` | Digital Twin Registry | A twin its owner registers can be read back, and a partner finds and reads it through the owner's connector. |
| Session 3 | `team-20` | Digital Twin Registry | A partner only sees the twins and identifiers it is allowed to see. |
| Session 3 | `team-21` | Digital Twin Registry | A twin that does not exist is answered with 404. |
| Session 3 | `team-22` | Tractus-X EDC (connector) | A provider offers an asset under a policy, and a partner finds it in the catalog, negotiates a contract and pulls the data. |
| Session 3 | `team-23` | Tractus-X EDC (connector) | Data is served with a valid EDR token and refused without one. |
| Session 3 | `team-24` | Tractus-X EDC (connector) | A push transfer delivers the data to the partner's endpoint. |
| Session 3 | `team-25` | Tractus-X EDC (connector) | A partner without the required credential is refused the contract. |
| Session 3 | `team-26` | Tractus-X IdentityHub (wallet and IssuerService) | A participant presents its membership credential in a contract negotiation and is accepted, and a policy asking for a credential it does not hold is refused. |
| Session 3 | `team-27` | BPN-DID Resolution Service (BDRS) | A partner's BPN is resolved to its DID, and the partner's catalog is reached with nothing but that BPN. |

## The handouts

Ready to print, one A4 page per team, nine per file:

| Session | Handouts |
| --- | --- |
| Session 1 · Thu 3 Dec, 14:15 | [Teams 01–09](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/community-days-2026/session-1-teams-01-09.pdf) |
| Session 2 · Thu 3 Dec, after the coffee break | [Teams 10–18](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/community-days-2026/session-2-teams-10-18.pdf) |
| Session 3 · Fri 4 Dec, 09:30 | [Teams 19–27](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/community-days-2026/session-3-teams-19-27.pdf) |

Box **B** holds the team's account and password, so a handout is all a team needs.

> [!WARNING]
> These passwords are public in this repository, by the organisers' choice: the accounts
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
- [ ] Tell the committers of each product how many pull requests are waiting.

---

[← Run of show](run-of-show.md) · [Home](../index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
