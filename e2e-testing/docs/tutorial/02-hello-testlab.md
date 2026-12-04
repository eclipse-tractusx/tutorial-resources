<span class="route">Step 1 of 3 · Learn with a Hello World · chapter 2 of 10 · ● ● ○ ○ ○ ○ ○ ○ ○ ○</span>

# 2 · Write and run your first test, by hand

> **Goal:** write one small test yourself, run it on your laptop, see it pass, then see it
> fail. No AI, and no handout yet: you get it when you show your test.
> **Time:** 15 minutes

## The service you test

The **hello service** is a tiny API that answers everyone.

> [!NOTE]
> **At the Tractus-X Community Days 2026** its address is
> `https://test-suite-engine-txcd.test.tractus-x.com/hello-service`. Try
> [`/hello`](https://test-suite-engine-txcd.test.tractus-x.com/hello-service/hello) in the
> browser: it says hello.

| Call | Answers |
| --- | --- |
| `GET /hello` | `{"message": "Hello, Tractus-X!"}` |
| `GET /parts` | The parts `P-1001` and `P-1002` |
| `GET /parts/{partId}` | That part, or `404` |
| `GET /health` | `{"status": "UP"}` |

??? info "Full specification (OpenAPI)"

    ```yaml
    --8<-- "hello-service/site/openapi.yaml:20:"
    ```

Not at the workshop? Run it with Docker as its
[README](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/e2e-testing/hello-service)
shows, at `http://localhost:8080`.

## The test

```yaml title="tests/says_hello.yaml"
--8<-- "examples/hello/tck/hello/tests/says_hello.yaml:21:"
```

- `uses` picks the action: one HTTP request.
- `with` gives its inputs. `${{ env.service_url }}` is the address, taken from the manifest.
- `returns` names the outputs you check.
- `validate` holds the checks. The step passes only if all of them hold.

The [syntax cheat sheet](../reference/syntax.md) explains every part.

## Steps

Do it **on your laptop**, with TestLab on the command line. That is the tool that runs your
test in GitHub Actions in step 3, so you see now what it does there. The browser IDE is a
fallback for a laptop that cannot install TestLab.

[Download hello-start.zip](../downloads/hello-start.zip){ .md-button .md-button--primary download="hello-start.zip" }

The start project: an `index.yaml` with the address of the hello service as a variable, and
no tests yet. From a terminal:

```bash
curl -LO https://eclipse-tractusx.github.io/tutorial-resources/e2e-testing/downloads/hello-start.zip
```

=== "On your laptop (recommended)"

    1. Install TestLab (Python 3.12 or newer). Already done in the
       [prerequisites](../reference/prepare.md#5-testlab-on-the-command-line), and
       `testlab --help` answers? Skip this. You install it once for the whole tutorial:

        ```bash
        pip install "tractusx-testlab==1.0.0a25"
        ```

    2. Unpack the [`hello-start.zip`](../downloads/hello-start.zip) you downloaded above into a folder `hello` and
       open it in your editor. VS Code with the extension **YAML** by Red Hat gives you
       autocomplete; any editor works.
    3. In `index.yaml`, set `service_url` to the address of the hello service above.
    4. Create `tests/says_hello.yaml` with the test above. Its first line turns on
       autocomplete:

        ```yaml
        # yaml-language-server: $schema=https://raw.githubusercontent.com/eclipse-tractusx/tractusx-testlab/v1-alpha25/src/tractusx_testlab/compiler/schemas/tck_test.schema.json
        ```

    5. In `index.yaml`, replace `tests: []` with:

        ```yaml
        tests:
          - id: says_hello.yaml
            name: The service says hello
        ```

    6. Run:

        ```bash
        testlab validate index.yaml
        testlab run index.yaml --yes
        ```

=== "Fallback: in the browser IDE"

    Only if no laptop of your team can install TestLab. Ask a facilitator for your team's
    sign-in to the Test Suite.

    1. Open the Test Suite, <https://test-suite-txcd.test.tractus-x.com> at the Community
       Days, sign in, and click the **Test Suite IDE** icon on the left.
    2. Click **Open File** and choose [`hello-start.zip`](../downloads/hello-start.zip).

        ![The IDE welcome screen](../assets/screenshots/03-ide-welcome.png)

    3. **☰ → Environment → Variables → `service_url`**: enter the address of the hello service.
    4. **New ▾ → New Test**, then click `new-test.yaml`.
    5. Open the **YAML Editor** at the right edge, click **Edit**, paste the test, click
       **Save**. The blocks appear.

        ![The test as blocks and as YAML](../assets/screenshots/03-ide-yaml-and-blocks.png)

    6. Click **Compile**, then **Run**. Save the draft, and click **Run** again if it does
       not start. Pick any app under test (or **Register an app**), click **Next** to the
       end, then **Run**.

    More on every button: [The Test Suite IDE](../reference/ide.md).

## You should now see

```text
  ✓ The service says hello                              PASS
RESULT: PASS  |  1 passed  0 failed  0 skipped
```

![The IDE after the run: passed](../assets/screenshots/03-ide-run-passed.png)

## Make it fail

1. Change the expected greeting to `Hello, world!` and run. It fails with
   `Expected 'Hello, world!', got 'Hello, Tractus-X!'`.
2. Change it back. Green again.

## Your turn

Write `tests/unknown_part_is_not_found.yaml`: ask for part `P-9999`, expect `404`.
Register it and run.

??? tip "Solution"

    ```yaml title="tests/unknown_part_is_not_found.yaml"
    --8<-- "examples/hello/tck/hello/tests/unknown_part_is_not_found.yaml:21:"
    ```

??? example "More time? Check the shape of a part"

    ```yaml title="tests/reads_a_part.yaml"
    --8<-- "examples/hello/tck/hello/tests/reads_a_part.yaml:21:"
    ```

    The finished project is in
    [`examples/hello`](https://github.com/eclipse-tractusx/tutorial-resources/tree/main/e2e-testing/examples/hello/tck/hello).

## Show it, and get your handout

Call a facilitator. Show your test **green**, break it so it turns **red**, and fix it again.

You get your team's **handout**: your product, your sign-in to the Test Suite IDE, your
connectors and, for most products, your product's mock. That is the start of step 2.

> [!TIP]
> **Stuck?**
>
> - **`testlab` is not found:** the `pip install` went into another Python. Try
>   `python3 -m pip install "tractusx-testlab==1.0.0a25"` and open a new terminal.
> - **YAML error:** check the indentation (two spaces, no tabs).
> - **Service unreachable:** open `<address>/health` in the browser.
> - **No blocks in the IDE:** click **Save** in the YAML editor.

---

[← 1 · Get your team ready](01-start-here.md) · [Home](../index.md) · [Next: Step 2 · Test your product against its mock →](step-2-your-product/index.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 LKS Next
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
