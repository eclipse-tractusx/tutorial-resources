# One green check for every product

**7th Eclipse Tractus-X Community Days · 3–4 December 2026 · ARENA2036, Stuttgart**

<div class="tx-hero" markdown>
<div class="tx-hero__text" markdown>

In about an hour your team builds an end-to-end test for one Eclipse Tractus-X product,
with an AI assistant doing the typing and you doing the thinking. You leave with a
pull request in that product's repository and a test that runs on every change.

No test framework to learn. No code to write. A laptop and curiosity are enough.

</div>

![Eclipse Tractus-X SDK TestLab](assets/testlab/testlab-logo-light.png#only-light){ .tx-hero__logo width="200" }
![Eclipse Tractus-X SDK TestLab](assets/testlab/testlab-logo-dark.png#only-dark){ .tx-hero__logo width="200" }

</div>

[Start with step 1](tutorial/step-1-hello-world/index.md){ .md-button .md-button--primary }
[New here? Read the introduction first](story/why.md){ .md-button }

## The problem we solve together

Tractus-X has about thirty products. Each one tests itself.
Whether they work **together**, the way a partner uses them, is checked by people,
by hand, in the three weeks before a release.

That is late, and it does not scale. So here is the plan:

> Every product keeps an [E2E test](reference/glossary.md#e2e-test) in its own repository.
> It is written in one common, tool-independent format, a [TCK](reference/glossary.md#tck).
> It runs in GitHub Actions on every pull request.

Today you write the first one for your product.

## Your hour in three steps

--8<-- "snippets/three-steps.md"

| Step | You do | You need | Done when |
| --- | --- | --- | --- |
| [**1 · Learn with a Hello World**](tutorial/step-1-hello-world/index.md) | Write one small test by hand and run it with TestLab on your laptop. No AI. | This page and a laptop with Python 3.12+ | You show a facilitator your test green, then red. **You get your handout.** |
| [**2 · Test your product against its mock**](tutorial/step-2-your-product/index.md) | Build a test for your team's product with an AI assistant, and run it in the Test Suite. | The handout | It runs green against your product's **mock**, a WireMock that answers like the real product |
| [**3 · Run it against the real product**](tutorial/step-3-the-real-product/index.md) | Put the same test in the product's repository; the developer toolbox runs it against the real product in GitHub Actions. | Your fork | Your pull request shows the check |

### Every chapter

| Step | | Chapter | Minutes | At the end you have |
| --- | --- | --- | --- | --- |
| **1** | 1 | [Get your team ready](tutorial/01-start-here.md) | 5 | The mission, your roles, GitHub open |
| | 2 | [Write and run your first test, by hand](tutorial/02-hello-testlab.md) | 15 | A test you wrote yourself, green and red. Then your handout |
| **2** | 3 | [Connect an AI assistant](tutorial/03-choose-your-ai/index.md): [A · API key](tutorial/03a-api-key.md), [B · local model](tutorial/03b-local-model.md) or [C · your own AI tool](tutorial/03c-your-own-ai-tool.md) | 5–10 | An assistant that answers |
| | 4 | [Get to know your product and its mock](tutorial/04-your-product.md) | 10 | Your fork, your scenario, and the mock answering in Bruno |
| | | *Route C connects your own AI tool and builds the test in one go: it replaces chapter 5* | *15* | |
| | 5 | [Build your product's test with AI](tutorial/05-build-the-test.md) | 15 | A test project that compiles |
| | 6 | [Run your test against the mock](tutorial/06-run-it.md) | 10 | A green run against the mock, for the right reasons |
| **3** | 7 | [Add the test to your product's repository](tutorial/07-add-to-repository.md) | 10 | The test and its workflow, committed |
| | 8 | [Shape the developer toolbox](tutorial/08-configure-the-toolbox.md) *(optional)* | 10 | A dataspace shaped like your product's: more partners, your own chart |
| | 9 | [Link the test and open the pull request](tutorial/09-link-and-pull-request.md) | 5 | A pull request with a green check |
| | 10 | [Plan your next test](tutorial/10-what-comes-next.md) | 5 | A plan for the second test |
| | | | **about 80** | |

The minutes are a guide for a team that has done it before. A first-time reader in our dry
run needed closer to 90: if your session is longer, spend the extra time on chapters 5 and 6.

## Where to start

| You are | Go to |
| --- | --- |
| A participant, ten minutes before the workshop | [Prerequisites](reference/prepare.md) |
| A participant, and the clock is running | [Step 1 · Learn with a Hello World](tutorial/step-1-hello-world/index.md) |
| Curious about the words on the slides | [Glossary](reference/glossary.md) and [the introduction](story/why.md) |
| An administrator of the session | [For administrators](admin/index.md) |

## What you work with

| Thing | What it is |
| --- | --- |
| **TestLab** | The open-source test engine of Eclipse Tractus-X. It reads a TCK and runs it. |
| **A TCK project** | A folder of YAML files that describes your test. This is what you commit. |
| **The Test Suite IDE** | A browser tool for building TCK projects with blocks and an AI assistant, used in step 2. One way to get there faster; the files it produces are plain YAML you could also write by hand. |
| **Your product's mock** | A [WireMock](reference/glossary.md#mock) that answers like your product, for the products that cannot run in the workshop. You drive it with a [Bruno](reference/glossary.md#bruno) collection. |
| **A reusable workflow** | A few lines of GitHub Actions that validate, compile and run your test. |
| ![](assets/toolbox/toolbox-app-icon-small.png){ width="28" style="vertical-align: middle" } **The developer toolbox** | The small Eclipse Tractus-X dataspace the workflow starts in the GitHub runner. [What is in it](reference/toolbox.md) |

The IDE in this workshop is provided by the Catena-X Association. The TCK format and
TestLab are not tied to one dataspace: the same approach works for tests of other
dataspaces and other standards.

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 LKS Next
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
