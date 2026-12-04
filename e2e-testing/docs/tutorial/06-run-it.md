<span class="route">Step 2 of 3 · Test your product against its mock · chapter 6 of 10 · ● ● ● ● ● ● ○ ○ ○ ○</span>

# 6 · Run your test against the mock

> **Goal:** a green run, and one red run that you caused on purpose.
> **Time:** 10 minutes

With a box **M**, your product in this run is its mock. Everything else, the connectors on
both sides and the registry, is real. Before **every** run, reset the mock in Bruno with
**0 Mock control / Reset every scenario**, so it starts clean.

## Steps

1. Press **Run** at the top. The dialog **Run to debug** opens with five steps.

    | Step | You do |
    | --- | --- |
    | **Build** | Nothing. It ends with "Compiled — ready to run." Press **Next**. |
    | **Infrastructure** | Choose your product under **App under test** and your connector under **EDC Connector**. If your test uses a registry, choose it under **Digital Twin Registry**. Press **Next**. |
    | **Variables** | Click each value in the list. Fill in what is empty from box **C** of your handout: `product_internal_url` is "Product, as the connector reaches it", `dtr_internal_url` is "Registry, as the connector reaches it". With a box **M**, every address of your product itself (for example `puris_url`) is the **Address** in box **M**. A value named like a secret (`client_secret`, `…_token`, `…_password`) is shown as `***` once you paste it: that is right. Where the dialog offers a list, choose from it. Press **Next**. |
    | **SUT Setup** | Press **Start review**, then **Accept all** and **Confirm all**. Your test creates these offers itself, in its setup. Press **Next**. |
    | **Summary & Launch** | Check the list of tests. Press **Run** at the bottom right. |

    You type nothing from box **D**. The partner side is set up by the administrators.

2. Watch the **Console** at the bottom. Each step turns green or red as it finishes.
3. Wait for the result.
4. Now break it on purpose. Open your negative test, change the expected value of one
   check, for example `0` to `1` or `404` to `200`, and run again.
5. See it turn red **at that check**. Change it back and run once more.

A test that has never failed has proven nothing yet. Step 4 is the difference between a test
and a script that prints green.

## You should now see

The last step of the dialog, with your tests and your connector listed, and after the run
the status **Passed**.

![The Summary & Launch step of the Run to debug dialog](../assets/screenshots/05-run-summary.png)

The second step, **Infrastructure**, looks like this when your components are registered:

![The Infrastructure step of the Run to debug dialog, with a connector selected](../assets/screenshots/05a-run-infrastructure.png)

> [!NOTE]
> Nothing to choose under **Infrastructure**? Register it yourself, with the values of box
> **C**: **Register an app** (name and version of your product), **Register a connector**
> (name, DSP URL, Participant ID and DID) and **Register a registry** (name and base URL).
>
> A registry needs a sign-in to be tested: the Digital Twin Registry answers nobody without
> a token. When you register it, open **Authentication**, set **Method** to **OAuth2** and
> copy the four "Registry …" lines of box **C**:
>
> | Field | From box C |
> | --- | --- |
> | **Auth server URL** | Registry auth server URL |
> | **Realm** | Registry realm |
> | **Client ID** | Registry client ID |
> | **Client secret** | Registry client secret |
>
> The engine signs in with them before each call to the registry.

> [!TIP]
> **Stuck?**
>
> - **The run fails at once with "requires infrastructure that is not fully bound:
>   engine.connector":** the partner side is not set up for your team. Go to the Desk.
> - **The run waits:** give it a minute, then ask at the Desk whether your connectors are up.
> - **A value is refused as "not a public host name":** use the address from box **C**
>   exactly as printed.
> - **The registry answers 401 or 403:** it was registered without its sign-in, or with a
>   wrong one. Edit the registry, set **Authentication** to **OAuth2** and enter the four
>   "Registry …" lines of box **C** again. A secret copied from the PDF must not end in a space.
> - **Your product answers 401 and it is not a registry:** your test has to fetch a token
>   itself. See [A product behind a sign-in](../reference/syntax.md#a-product-behind-a-sign-in).
> - **Green against the mock once, red the second time:** the mock remembers what an earlier
>   run created. Reset it in Bruno (**0 Mock control / Reset every scenario**) and run again.
> - **The mock answers 404 to a call your test makes:** in Bruno, run
>   **0 Mock control / Calls nothing answered**. It lists the calls the mock did not
>   recognise, usually a path or a method that differs from the spec.
> - **A step is red:** open it and read the request and the answer. Decide which it is:
>     - **The environment.** Nothing answered, or a value is wrong. Fix the value or ask.
>     - **A finding.** The product answered, and not as your check expects. Either your
>       reading of the promise is wrong, or the product is. Both are worth knowing.
> - **Minute 40 and no green run:** go on to chapter 7. The workflow runs your test again
>   in CI, in a dataspace of its own.

---

[← 5 · Build your product's test with AI](05-build-the-test.md) · [Home](../index.md) · [Next: Step 3 · Run it against the real product →](step-3-the-real-product/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
