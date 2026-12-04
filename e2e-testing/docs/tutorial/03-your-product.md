<span class="route">Step 2 of 3 · Your product's test · chapter 3 of 10 · ● ● ● ○ ○ ○ ○ ○ ○ ○</span>

# 3 · Your product and its mock

> **Goal:** you know your product, the scenario your test will prove, your two connectors,
> and the mock your test talks to in this step.
> **Time:** 10 minutes

## Your handout

You got it at the end of chapter 2. Each box has one job:

| Box | What it holds |
| --- | --- |
| **A** | Your product, its repository and a suggested scenario |
| **B** | Your sign-in to the Test Suite and its IDE, where you build the test |
| **C** | Your side: the connector of the company that runs your product |
| **D** | The partner side: the connector your test runs from |
| **E** | Help: who to ask, and where |
| **M** | Your product's mock: its address, its Bruno collection and your Bruno environment. Most products have one; the four that run for real in the workshop do not |

Raise your hand if a box is empty. Do not go on without it.

> [!NOTE]
> **At the Tractus-X Community Days 2026, ARENA2036.** The IDE is the workshop's Test Suite,
> <https://test-suite-txcd.test.tractus-x.com>. Sign in with the account in box **B**: the
> first sign-in asks you to accept the privacy policy. One account per team; every
> teammate may sign in with it. It may offer two-factor authentication: press **Not now**,
> since the whole team shares the account. Close the welcome window that follows.

## Steps

1. Open your product's repository (box **A**) and read in its README what the product does.
2. Press **Fork** at the top right of the repository page, then **Create fork**.
   Leave the tab open; you need the [fork](../reference/glossary.md#fork-and-pull-request)
   in chapter 7.
3. Find your product in the [product catalog](../reference/catalog.md) and read its
   suggested scenario. It is the same as on the handout, box **A**: what a partner can
   do with your product, and what is refused. Your test proves both.

    Does your product have an [E2E spec](../specs/index.md)? Then read it instead: it
    says what each test must prove, which steps to use and what the finished TCK looks
    like. You don't need to work out the product's API yourself.
4. Look at boxes **C** and **D** of the handout. They are your two
   [connectors](../reference/glossary.md#connector):

    | Box | Plays | In the test it is called |
    | --- | --- | --- |
    | **C · Your side** | Your company, with your product | [SUT](../reference/glossary.md#sut), the system under test |
    | **D · Partner side** | Another company that uses your product | [Engine](../reference/glossary.md#engine), where the test runs from |

5. Box **M** on your handout? Then meet your product's mock, below.

## Your product's mock (box M)

In this step you do not test the real product. Most products need more than a workshop can
run, so your product is a [WireMock](../reference/glossary.md#mock) at the address in box
**M**: it answers every call your spec names exactly like the real product, refusals
included. The connectors, wallets and registry around it are real. In step 3 the same test
meets the real product, and only the addresses change.

You drive the mock with [Bruno](../reference/glossary.md#bruno), a small app for calling
APIs. Its collection plays the application around your product: it puts the mock into the
state a test starts from, and shows you every call. It tests nothing: your TCK does.

1. Install [Bruno](https://www.usebruno.com/downloads) and open it.
2. Get the collection: the link in box **M** leads to the folder
   `e2e-testing/mocks/<your-product>/bruno` of this repository. Download the repository as
   ZIP, or `git clone https://github.com/eclipse-tractusx/tutorial-resources.git`.
3. In Bruno, **Open Collection** and choose that `bruno` folder.
4. Import your environment: **Environments → Import** and choose
   `<your-team>.bruno-workshop.bru`, which you get from the Desk. Select it at the top right.
   It holds keys: never commit it.
5. Run **0 Mock control / Reset every scenario**. The mock starts from a clean state.
6. Click through the numbered folders once. Each folder is one test of your spec, with the
   number it has there, and its requests are the calls that test makes, in order. Each
   request's **Docs** tab names the TestLab step and what must be true. Read what each one
   answers, including the refusals. A step that goes through the connectors has no request:
   TestLab does it, and the folder's **Docs** tab names it.

Keep Bruno open: before every run in chapter 6, reset the mock again.

## You should now see

Your fork on GitHub, named `<your-user>/<your-product>`, and, with a box **M**, Bruno
showing your product's collection with the reset request answered `200`.

![The Fork button at the top right of a repository page on GitHub](../assets/screenshots/02-fork-button.png)

<details>
<summary>The pilot team's scenario</summary>

The pilot team got the **Digital Twin Registry**. Their scenario: a partner finds and
reads a twin through the owner's connector, and a twin that does not exist is refused
with "not found".

Their finished project is the [worked example](../reference/worked-example.md).

</details>

> [!TIP]
> **Stuck?**
>
> - **The scenario has no refusal:** "something that was never offered is not found" is
>   always true and always worth checking. The template starts with exactly that.
> - **Your product is not behind a connector:** then the partner calls its API directly.
>   The scenario stays the same; say so to the assistant in chapter 5.
> - **No box M, and your product is not the EDC, the Digital Twin Registry, the
>   IdentityHub or the BDRS:** your product has no mock yet. Build and compile today, and
>   let the developer toolbox run it in step 3. Tell a facilitator.
> - **Bruno says "connection refused" or answers 404 for every request:** check that your
>   workshop environment is selected at the top right, not `mock` (that one points to your
>   own machine).

---

[← Step 2 · Your product's test](step-2-your-product/index.md) · [Home](../index.md) · [Next: 4 · Choose your AI →](04-choose-your-ai/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
