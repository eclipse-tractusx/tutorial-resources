<span class="route">Step 1 of 3 · Learn with a Hello World · chapter 1 of 10 · ● ○ ○ ○ ○ ○ ○ ○ ○ ○</span>

# 1 · Get your team ready

> **Goal:** you know the mission and the three steps, and your team is ready to write its
> first test.
> **Time:** 5 minutes

## The mission

Your team will get one Eclipse Tractus-X product. In the next hour you prove one thing that
product promises, with an [E2E test](../reference/glossary.md#e2e-test) that runs in the
product's own repository.

You win when your pull request shows a green check.

## Your hour in three steps

--8<-- "snippets/three-steps.md"

1. **Learn with a Hello World.** You write one small test by hand and run it on your laptop. No AI, and
   no product yet: you learn what a test is made of.
2. **Test your product against its mock.** When you show a facilitator your hello test, you get your
   team's **handout** with your product. An AI assistant builds the test with you, and you
   run it against a **mock** of your product: a stand-in that answers exactly like it.
3. **Run it against the real product.** The same test goes into the product's repository. There it runs
   against the real product, in GitHub Actions, and you open a pull request.

## Steps

1. Open this tutorial on the laptop you will work on.
2. In the same browser, sign in to **GitHub**.
3. Give out three roles. Swap them whenever you like.

    | Role | Does |
    | --- | --- |
    | **Driver** | Has the keyboard |
    | **Navigator** | Reads the steps aloud, keeps an eye on the clock |
    | **Skeptic** | Reads what the assistant writes and asks "can this check ever fail?" |

4. Open a terminal and check that you have Python 3.12 or newer: `python3 --version`.
   Chapter 2 installs TestLab with it.

## You should now see

GitHub open in the browser, a terminal open, and three roles given out. No handout yet: it
comes at the end of chapter 2.

> [!TIP]
> **Stuck?**
>
> - **No Python 3.12 on this laptop:** let a teammate whose laptop has it be the Driver.
>   No laptop has it? Chapter 2 has a fallback in the browser.
> - **No GitHub account, or no signed ECA:** let a teammate who has both be the Driver.
>   What the [ECA](../reference/glossary.md#eca) is and how to sign it is in
>   [Prerequisites](../reference/prepare.md).
> - **Words on these pages mean nothing to you:** that is fine. The
>   [glossary](../reference/glossary.md) explains each one in a line, and
>   [A dataspace in five minutes](../story/dataspace.md) draws the picture.

---

[← Step 1 · Learn with a Hello World](step-1-hello-world/index.md) · [Home](../index.md) · [Next: 2 · Write and run your first test →](02-hello-testlab.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
