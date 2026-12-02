# The developer toolbox

<div class="tx-hero" markdown>
<div class="tx-hero__text" markdown>

An E2E test needs a small dataspace: two companies, each with a connector and a wallet. The
**Eclipse Tractus-X developer toolbox** is that dataspace. It is part of the
[Eclipse Tractus-X Starter Kit](https://github.com/eclipse-tractusx/tractusx-starter-kit#developer-toolbox).
The [workflow](workflow.md) builds it inside the GitHub runner for every run and deletes it
afterwards.

</div>

![Eclipse Tractus-X Developer Toolbox](../assets/toolbox/toolbox-app-icon.png){ .tx-hero__logo width="200" }

</div>

[Home](../index.md) · [The workflow](workflow.md)

## What is in it

```mermaid
flowchart LR
    TL["TestLab"] --> CC
    subgraph kind["kind cluster in the GitHub runner"]
        CC["Partner connector<br/>(engine)"] <-- "catalog, contract, data" --> PC["Your connector<br/>(SUT)"]
        PC --> P["Your product<br/>or the echo service"]
        ISS["Issuer + BDRS"] -. "credentials" .-> CC
        ISS -. "credentials" .-> PC
    end
```

- **Two connectors with wallets**: yours (the [SUT](glossary.md#sut)) and a partner's (the
  [engine](glossary.md#engine)).
- **Trust services**: the IssuerService hands out the Catena-X credentials; BDRS maps a BPN
  to a DID.
- **Digital Twin Registry** and an **echo service** that stands in for your product.

It is the [Tractus-X Umbrella](glossary.md#umbrella) chart `26.03.00` on a kind cluster.
Every version is pinned.

## Where it lives

The toolbox is the
[`developer-toolbox` action](https://github.com/eclipse-tractusx/tractusx-starter-kit/tree/main/developer-toolbox)
in the Tractus-X Starter Kit: the bring-up steps, the Helm values and the helper scripts.
You can use it in any workflow, not only this one:

```yaml
- uses: eclipse-tractusx/tractusx-starter-kit/developer-toolbox@main
  id: toolbox
- run: testlab run my.tck --config "${{ steps.toolbox.outputs.variables-file }}"
```

## Shape it for your test

Two participants are the default. A `toolbox.yaml` in your repository, named in the
workflow's `toolbox-config` input, adds participants, registries, credentials and your own
Helm charts. The [Starter Kit configurator](https://eclipse-tractusx.github.io/tractusx-starter-kit/#/configure?target=toolbox)
writes one for you; [chapter 8](../tutorial/08-configure-the-toolbox.md) walks through it.

## How a run works

```mermaid
flowchart LR
    A["Your repo<br/>12-line workflow"] --> B["1 · Validate and compile<br/>~30 s"] --> C["2 · Toolbox: deploy,<br/>credentials, preflight, run<br/>~6 min"] --> D["Check on the PR"]
```

1. **Validate and compile** your project into a `.tck` package.
2. **Build the toolbox**, issue credentials, check every service answers.
3. **Run** the package and report the result on the pull request.

Your repository holds only the test and 12 lines of workflow. The workflow lives in this
repository and the toolbox in the
[Starter Kit](https://github.com/eclipse-tractusx/tractusx-starter-kit/tree/main/developer-toolbox),
so one change there updates every product.

If a run fails, download the artifacts: `e2e-test-run-…` has every request and answer,
`toolbox-diagnostics-…` the logs of every pod.

## Your test never names a host

It asks for a side and a capability, for example `${{ infrastructure.sut.connector.dsp_url }}`.
The workflow fills in the addresses ([list](workflow.md#values-your-test-gets-for-free)). So
the same test runs in the toolbox, at the workshop and in your own environment.

## Limits

- It runs released images. To test your pull request's code, add your chart to
  `applications` in a [toolbox configuration](../tutorial/08-configure-the-toolbox.md), or see
  [the workflow](workflow.md#test-the-image-from-your-pull-request).
- Only products in the Umbrella chart run there. Others set `run-in-toolbox: false`.

---

[← The workflow](workflow.md) · [Home](../index.md) · [The .tractusx link →](metafile.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
