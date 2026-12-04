<span class="route">Step 3 of 3 · Run it against the real product · chapters 7 to 10</span>

# Step 3 · Run it against the real product

> **Goal:** the same test runs against the real product in GitHub Actions, and you open a
> pull request with it.
> **Time:** about 30 minutes

--8<-- "snippets/three-steps.md"

## What changes from step 2

- **The test does not change.** You built it against the mock; now it meets the real
  product. Only the addresses in its variables change.
- **The real product runs in the developer toolbox.** The workflow you add to your fork
  starts a small Eclipse Tractus-X dataspace in the GitHub runner, deploys your product
  from its Helm chart, and runs your test against it. There is no other real environment.
- **You hand it to the product's maintainers.** The test lands in the product's own
  repository as a pull request, and runs on every change from then on.

## What you do

| Chapter | You do | Minutes |
| --- | --- | --- |
| [7 · Add the test to your product's repository](../07-add-to-repository.md) | Export the test, commit it with the workflow | 10 |
| [8 · Shape the developer toolbox](../08-configure-the-toolbox.md) *(optional)* | Shape the toolbox: more partners, your own chart | 10 |
| [9 · Link the test and open the pull request](../09-link-and-pull-request.md) | Link the test in `.tractusx`, open the pull request | 5 |
| [10 · Plan your next test](../10-what-comes-next.md) | Plan the second test | 5 |

## Done when

Your pull request shows the workflow's check. Green is the goal; a draft with a red check
that you can explain still counts.

---

[Home](../../index.md) · [Next: 7 · Add the test to your product's repository →](../07-add-to-repository.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
