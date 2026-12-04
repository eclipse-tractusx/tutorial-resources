<span class="route">Step 3 of 3 · Run it against the real product · chapter 8 of 10 · ● ● ● ● ● ● ● ● ○ ○</span>

# 8 · Shape the developer toolbox

> **Goal:** the dataspace your workflow starts has the participants, credentials and charts
> your test needs.
> **Time:** 10 minutes. **Optional:** skip to [chapter 9](09-link-and-pull-request.md) if
> the default fits.

The workflow runs your test in the
[Eclipse Tractus-X developer toolbox](../reference/toolbox.md). Out of the box, it starts
two participants:

| Participant | Role in your test | Connector | Digital Twin Registry |
| --- | --- | --- | --- |
| `provider` | Your side, the [SUT](../reference/glossary.md#sut) | yes | yes |
| `consumer` | The partner, the [engine](../reference/glossary.md#engine) | yes | no |

That is enough for most first tests. Configure the toolbox when your test needs more:

| Your test needs | Change in the configuration |
| --- | --- |
| A third partner, or a second registry | Add a participant to `participants` |
| A partner that is **refused** (a negative test) | Give that participant fewer `credentials` |
| A credential of your own | Add it to `credentials`, and its value to the participant's `claims` |
| The code of **this** pull request, not the last release | Add your Helm chart to `applications` |
| Another Umbrella, IdentityHub or connector version | Change it under `dataspace` |

## Steps

1. Open the
   [Starter Kit configurator](https://eclipse-tractusx.github.io/tractusx-starter-kit/#/configure?target=toolbox)
   with the target **Developer Toolbox**.
2. In **Set up the participants**, keep `provider` and `consumer`, and add what your
   test needs with **Add a participant**. Switch **Connector** and **Digital Twin
   Registry** on or off for each one.
3. In **Set up testing**, keep the stand-ins your test uses. Under **TestLab**, set
   **System under test** to the participant that plays your product, and **Driven by
   TestLab** to its partner. Leave the TestLab version as it is: the workflow installs its
   own.
4. Press **Download ZIP**. Of the four files, you need only `toolbox.yaml`. You already
   have the workflow from chapter 7, so leave `e2e.yaml` out.
5. In the terminal of chapter 7, inside your repository, put the file next to your test,
   with the licence header in front of it:

    ```bash
    mkdir -p tck/e2e/ci
    unzip -p ~/Downloads/tractusx-developer-toolbox.zip tractusx-developer-toolbox/toolbox.yaml > /tmp/toolbox.yaml
    cat /tmp/license-header.txt /tmp/toolbox.yaml > tck/e2e/ci/toolbox.yaml
    ```

6. Open `.github/workflows/e2e-test.yml` and add one line under `tck-directory`:

    ```yaml
        with:
          tck-directory: tck/e2e
          toolbox-config: tck/e2e/ci/toolbox.yaml
    ```

7. Commit, with a sign-off:

    ```bash
    git add tck/e2e/ci/toolbox.yaml .github/workflows/e2e-test.yml
    git commit -s -m "test: configure the developer toolbox for the E2E test"
    ```

You can also write `toolbox.yaml` by hand. It is merged over the toolbox's
[default `toolbox.yaml`](https://github.com/eclipse-tractusx/tractusx-starter-kit/blob/main/developer-toolbox/toolbox.yaml),
so it needs only the keys you change. A list such as `participants` replaces the default
list as a whole. This one adds a partner that may not negotiate:

```yaml
participants:
  - name: provider
    bpn: BPNL000000000001
    dtr: true
  - name: consumer
    bpn: BPNL000000000002
  - name: stranger
    bpn: BPNL0000000000BB
    # No DataExchangeGovernanceCredential: its negotiations are refused.
    credentials: [MembershipCredential, BpnCredential]

testlab:
  sut: provider
  engine: consumer
```

## You should now see

```bash
git show --stat HEAD
```

```text
    test: configure the developer toolbox for the E2E test

    Signed-off-by: Your Name <you@example.org>

 .github/workflows/e2e-test.yml |  1 +
 tck/e2e/ci/toolbox.yaml        | ...
```

On the next run, the job **Run in Eclipse Tractus-X developer toolbox** logs your
participants in the step **Start the Eclipse Tractus-X developer toolbox**.

## Try it on your laptop first

The same file starts the same dataspace on your machine, in about five minutes. You need
Docker with about 6 GB of memory, Python 3.10 or later, and `curl`:

```bash
curl -fsSL https://raw.githubusercontent.com/eclipse-tractusx/tractusx-starter-kit/main/developer-toolbox/install.sh | bash
tx-toolbox up --config tck/e2e/ci/toolbox.yaml
tx-toolbox info      # the participants, their URLs, DIDs and API keys
tx-toolbox down      # removes it again
```

> [!TIP]
> **Stuck?**
>
> - **Your test now fails at the registry:** the participant set as **System under test**
>   needs **Digital Twin Registry** switched on, and `dtr: true` in the file.
> - **`provider` or `consumer` is gone:** your `participants` list replaced the default. Add
>   both back, or point `testlab.sut` and `testlab.engine` at participants you kept.
> - **Your test needs a third participant's address:** the roles stay
>   `infrastructure.sut.*` and `infrastructure.engine.*`. Every participant is also in the
>   toolbox's variables file by name, see
>   [The variables file](https://github.com/eclipse-tractusx/tractusx-starter-kit/tree/main/developer-toolbox#the-variables-file).
> - **The deploy step times out:** each further connector needs about 2 vCPUs and 4 GB.
>   `ubuntu-latest` holds the default two. See
>   [Sizing](https://github.com/eclipse-tractusx/tractusx-starter-kit/tree/main/developer-toolbox#sizing).
> - **You want your own chart in it:** see the `applications` key in the
>   [toolbox documentation](https://github.com/eclipse-tractusx/tractusx-starter-kit/tree/main/developer-toolbox#configure-it).

---

[← 7 · Add the test to your product's repository](07-add-to-repository.md) · [Home](../index.md) · [Next: 9 · Link the test and open the pull request →](09-link-and-pull-request.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
