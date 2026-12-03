# Handouts

One printable page per team: team name, product and repository, their connectors, the IDE
address and where to get help.

[Home](../index.md) · [For administrators](index.md)

![A sample handout built from invented data](../assets/screenshots/01-handout.png)

## What goes in

| Source | Gives the handout |
| --- | --- |
| [`catalog/products.json`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/catalog/products.json) | Product, repository, scenario |
| [`specs/<product>.yaml`](../specs/index.md) | The link to the product's E2E spec (with a QR code), what the test proves, the spec's status and what a run needs from the developer toolbox |
| [`catalog/assignments.json`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/catalog/assignments.json) | Which team has which product |
| Your **connector inventory** | The IDE address, the hello service (`helloUrl`), the account, both connectors of each team, and the sign-in of the registry (`dtrAuthUrl`, `dtrRealm`, `dtrClientId`, `dtrClientSecret`) |

The inventory is a JSON file you write. Start from the sample:
[`admin/handouts/inventory.sample.json`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/inventory.sample.json).
Its fields are described in
[`inventory.schema.json`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/inventory.schema.json).

## Build them

From the folder `e2e-testing`:

```bash
pip install -r requirements.txt
cp admin/handouts/inventory.sample.json admin/handouts/inventory.json
```

Edit `admin/handouts/inventory.json`: one entry under `teams` for every team in
`assignments.json`. Then:

```bash
python admin/handouts/build_handouts.py --inventory admin/handouts/inventory.json
```

With the team list of an event in its own file, name it:
`--assignments catalog/assignments.<event>.json`.

```text
team-01: team-01.html, team-01.pdf
team-02: team-02.html, team-02.pdf
```

The pages are written to `admin/handouts/out/`. The PDFs need a Chrome, Chromium or Edge
on the machine. If none is found, name one with `--browser <path>`, or open the HTML pages
and print them yourself.

## The five boxes

| Box | Holds | Used in |
| --- | --- | --- |
| **A** | Team, product, repository, the product's E2E spec (link and QR code), what the test proves, whether it runs in the workshop | Chapters 1 and 2 |
| **B** | IDE address, account and the hello service | Chapters 3 and 4 |
| **C** | Your side: the provider connector, its registry with the registry's OAuth2 sign-in, and the product behind it | Chapter 6 |
| **D** | Partner side: the connector the test runs from | Chapter 6, for reference |
| **E** | Help | Always |

## Keep the keys out of Git

> [!CAUTION]
> The real inventory and the handouts hold addresses and keys.
>
> - `admin/handouts/.gitignore` ignores `inventory.json` and `out/`. Keep it that way.
> - The repository only ever holds `inventory.sample.json`, with invented hosts under
>   `example.org` and invented keys.
> - Use keys that exist only for the event, and revoke them afterwards.

A registry needs a sign-in to be tested, so box C prints its OAuth2 client: auth server URL,
realm, client ID and client secret, in the fields of the IDE's **Register a registry** form.
For a sandbox every team shares, set `dtrAuthUrl`, `dtrRealm`, `dtrClientId` and
`dtrClientSecret` once at the top of the inventory. A team whose registry has its own client
sets the same keys on its `sut` side, and they win. A side without `dtrUrl` gets none.
Use a client that can reach only the sandbox, and rotate its secret after the event.

## The sample

[`admin/handouts/sample/team-01.pdf`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/sample/team-01.pdf)
was built with the command above from the sample inventory.

## Change the layout

The page is [`admin/handouts/template.html`](https://github.com/eclipse-tractusx/tutorial-resources/blob/main/e2e-testing/admin/handouts/template.html):
plain HTML and CSS, one A4 page. Words that start with `$` are filled in by the generator.

---

[← Assign products](assign.md) · [Home](../index.md) · [Run of show →](run-of-show.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
