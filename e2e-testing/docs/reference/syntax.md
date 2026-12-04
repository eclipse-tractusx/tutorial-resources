# Syntax cheat sheet

The parts of a TCK project on one page. Full reference:
[TestLab TCK syntax](https://eclipse-tractusx.github.io/tractusx-testlab/tck-syntax/).

[Home](../index.md) · [2 · Hello, TestLab](../tutorial/02-hello-testlab.md)

## The folder

```text
tck/e2e/
├── index.yaml      the manifest
├── tests/          one file per test
├── apis/           OpenAPI 3.0/3.1 documents, only if a test calls an operation by operationId
├── schemas/        JSON schemas, only if a test validates against one
└── testdata/       payloads and fixtures, only if a test sends or compares one
```

## The manifest, `index.yaml`

```yaml
kind: tck
syntax: v1-alpha
id: my-product-e2e              # every test repeats this as `namespace`
metadata:
  name: "My Product — E2E test"
  version: "v0.1.0"
env:
  variables:
    - ...
tests:                          # a test not listed here does not run
  - id: says_hello.yaml
    name: The service says hello
```

## A test

```yaml
kind: test
syntax: v1-alpha
namespace: my-product-e2e       # = the manifest's id
id: says-hello
metadata:
  name: "The service says hello"
  version: "v0.1.0"
setup: []                       # optional
execution:                      # the steps
  - id: say_hello
    uses: http/http_request     # the action
    with:                       # its inputs
      url: "${{ env.service_url }}/hello"
    returns:                    # the outputs you use
      status_code: { type: integer }
    validate:                   # the checks
      - uses: validate/assert
        with: { input: status_code, operator: equals, value: 200 }
teardown: []                    # optional, runs even after a failure
```

See an action's inputs and outputs with `testlab docs -s http/http_request -o -`, or in the
IDE's toolbox.

## References

| Write | To get |
| --- | --- |
| `${{ env.<id> }}` | A variable from the manifest |
| `${{ execution.<step>.<output> }}` | An output of an earlier step (`setup.` for setup steps) |
| `${{ infrastructure.sut.connector.dsp_url }}` | The connector under test |

## Variables

```yaml
- id: service_url
  uses: variable/type/string
  with:
    source: value               # or `input` with `scope: sut`, to ask at run time
    value: "http://localhost:8080"
  returns:
    value: { type: string }
```

A value that is a secret, such as a client secret, is an `input` with `secret: true` beside
`uses:`. It is read like any other value and shown as `***` in every record of the run. See
[A product behind a sign-in](#a-product-behind-a-sign-in).

## A product behind a sign-in

Many products answer only a caller with a token from their identity provider (Keycloak in
Tractus-X): BPDM, the Discovery Finder, the Portal and others. The test signs in itself, with
a client the product's operator gives you. The client's details are **input variables**, never
values in a file, and the secret is marked `secret: true`:

```yaml
# index.yaml, under env.variables
- id: token_url
  uses: variable/type/string
  name: Token endpoint of the product's identity provider
  description: >
    For Keycloak, e.g.
    https://auth.example.org/realms/CX-Central/protocol/openid-connect/token.
  with: { source: input, scope: sut }
  returns: { value: { type: string } }

- id: client_id
  uses: variable/type/string
  name: Client ID the test signs in with
  with: { source: input, scope: sut }
  returns: { value: { type: string } }

- id: client_secret
  uses: variable/type/string
  name: Client secret the test signs in with
  secret: true                  # shown as *** in every record of the run
  with: { source: input, scope: sut }
  returns: { value: { type: string } }
```

The test gets a token first and sends it with each call:

```yaml
execution:
  - id: get_token
    uses: security/oauth2/client_credentials
    name: Sign in as the test's client
    with:
      token_url: "${{ env.token_url }}"
      client_id: "${{ env.client_id }}"
      client_secret: "${{ env.client_secret }}"
    returns:
      access_token: { type: string }
    validate:
      - uses: validate/assert
        with: { input: access_token, operator: not_empty }

  - id: call_product
    uses: http/http_request
    name: Call the product with the token
    with:
      method: GET
      url: "${{ env.product_url }}/api/v1/things"
      headers:
        Authorization: "Bearer ${{ execution.get_token.access_token }}"
    returns:
      status_code: { type: integer }
    validate:
      - uses: validate/assert
        with: { input: status_code, operator: equals, value: 200 }
```

The same call **without** the `headers` and with `value: 401` is a good negative test: the
product refuses a caller that did not sign in.

- **Where the values come from.** In the IDE they are asked for in the **Variables** step of
  **Run**. In the workflow, put them in the file you pass as `config` (`variables:`), and keep
  the secret out of Git: write that file in a step before the run, from a repository secret.
- **A registry is different.** In the IDE, the Digital Twin Registry steps sign in on their
  own, with the OAuth2 client the registry is registered with (chapter 6). Do not fetch a token for them.
- **Any id that looks like a credential** (`…secret`, `…password`, `…token`, `…api_key`) is
  masked even without `secret: true`. Write the flag anyway, so a reader sees it.

## Checks

| `uses` | Checks |
| --- | --- |
| `validate/assert` | One output: `input`, `operator`, `value` |
| `validate/field` | A field inside an output: adds `path` |
| `validate/schema` | An output against a JSON schema |

Common operators: `equals`, `contains`, `not_empty`, `gt`, `lt`, `matches_regex`.

**A `path` into a list takes the index as a segment of its own:** `items.0.id`, and `0.quantity`
when the answer itself is a list. Brackets pick an element by a field instead:
`endpoints[interface='SUBMODEL-3.0']`. A path that leads nowhere is not an error: it yields
`None`, and the check fails with `Expected …, got None`. Seeing `got None` for a field you can see in
the answer means the path is wrong, not the product.

**Compare numbers with numbers.** A quantity the product answers as `20.0` does not equal the
string `"20"`. Give such a value a `variable/type/number`, or write it without quotes.

## Commands

```bash
testlab validate index.yaml
testlab compile index.yaml -o my.tck
testlab run index.yaml --yes
```

---

[← The worked example](worked-example.md) · [Home](../index.md) · [The Test Suite IDE →](ide.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
