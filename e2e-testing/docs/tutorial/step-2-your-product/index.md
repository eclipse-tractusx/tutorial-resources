<span class="route">Step 2 of 3 · Test your product against its mock · chapters 3 to 6</span>

# Step 2 · Test your product against its mock

> **Goal:** a test for your team's product that compiles and runs green, built with an AI
> assistant.
> **Time:** about 45 minutes

--8<-- "snippets/three-steps.md"

## What changes from step 1

- **You now have the handout.** It names your product (box **A**), your sign-in to the
  Test Suite IDE (box **B**), your connectors (boxes **C** and **D**) and, for most
  products, your product's mock (box **M**).
- **An AI assistant writes the test.** You say what must be proven; it writes how. The
  Skeptic on your team reads every line.
- **You do not test the real product yet.** Most products need more than a workshop can run.
  So in this step your product is a **WireMock**: a stand-in at the address in box **M**
  that answers every call exactly like the real product, refusals included. The connectors,
  wallets and registry around it are real.

Four products run for real in the workshop and have no box **M**: the Tractus-X EDC, the
Digital Twin Registry, the IdentityHub and the BDRS. Their teams test the real thing already
in this step.

## What you do

| Chapter | You do | Minutes |
| --- | --- | --- |
| [3 · Get to know your product and its mock](../03-your-product.md) | Read your scenario, fork the repository, meet the mock in Bruno | 10 |
| [4 · Connect an AI assistant](../04-choose-your-ai/index.md) | Connect an assistant: API key, local model, or your own AI tool | 5–10 |
| [5 · Build your product's test with AI](../05-build-the-test.md) | Plan, build and compile your test | 15 |
| [6 · Run your test against the mock](../06-run-it.md) | Run it against the mock: green, then red on purpose | 10 |

## Done when

Your test runs green against the mock (or the real product, for the four above), and you
have seen it fail on purpose.

---

[Home](../../index.md) · [Next: 3 · Get to know your product and its mock →](../03-your-product.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
