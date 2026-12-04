<span class="route">Step 2 of 3 · Test your product against its mock · chapter 3, route C · ● ● ● ○ ○ ○ ○ ○ ○ ○</span>

# 3C · Build with your own AI tool

> **Goal:** a test project for your product that compiles, built in the IDE by the AI
> assistant you already have.
> **Time:** 15 minutes. It replaces chapter 5.

> [!NOTE]
> **Do chapter 4 first.** This route builds your test right away, so it needs your scenario
> and your fork. Do [4 · Get to know your product and its mock](04-your-product.md), then
> come back here.

Take this route when you have **no API key** for the assistant in the IDE, but you do have
an assistant of your own that speaks [MCP](../reference/glossary.md#mcp): Claude (desktop
or claude.ai), Claude Code, GitHub Copilot in VS Code, Cursor or Codex. A subscription is
enough. Nothing to install: your assistant works straight in your open IDE, and you watch
every step it takes.

## Steps

1. Check that the [TestLab](../reference/glossary.md#testlab) command line you installed
   in chapter 2 still answers. Your assistant uses it to check its own work:

    ```bash
    testlab --help
    ```

2. Clone the [fork](../reference/glossary.md#fork-and-pull-request) you made in chapter 4
   and start a branch:

    ```bash
    git clone https://github.com/<your-user>/<your-product>.git
    cd <your-product>
    git switch -c test/e2e-test
    ```

3. Get the tutorial's files next to it, and install the skill for your tool. Use
   `claude`, `copilot`, `cursor` or `codex`:

    ```bash
    git clone --depth 1 https://github.com/eclipse-tractusx/tutorial-resources.git ../tutorial-resources
    ../tutorial-resources/e2e-testing/agent-kit/install.sh claude
    ```

    Another tool, or a chat app? See [Set up your AI tool](../reference/ai-tool-setup.md).

4. Copy the template into your repository:

    ```bash
    mkdir -p tck .github/workflows
    cp -R ../tutorial-resources/e2e-testing/template/tck/e2e tck/e2e
    ```

5. Open the repository folder in your assistant, start a **new** chat and send this, with
   your product and the scenario from the handout, box **A**:

    ```text
    Use the testlab-ide tools. They act on my open TestLab IDE project.

    My product is "<product name>" (<repository URL>).
    The test must prove: "<the scenario>"
    Read the project first, then show me your plan and wait for my yes.
    Compile the project after every change.
    ```

6. Read the plan. The Skeptic asks: does each test prove a promise, and is the negative
   test a real refusal? Correct it in plain words, then say yes.
7. Watch the card in the IDE while your assistant works: every call appears there, with
   the file it changed and whether it worked. The changed files open in the editor as
   usual, and you can undo them from the changes bar.
8. When it says it is done, press **Compile** yourself.

Now continue with [chapter 6](06-run-it.md).

## You should now see

In the card **Your own AI**: a green status, and a list of calls with check marks.
In the IDE: your tests in the explorer on the left and the message **Compilation passed**.

> [!NOTE]
> The link is personal and only works while your IDE tab is open. Closing the tab, or
> pressing **Disconnect**, ends it. Press **Connect** again for a new link.

> [!TIP]
> **Stuck?**
>
> - **The status stays orange:** the link was not added, or your assistant has not used
>   it yet. Ask it: `List the tools of the testlab-ide server.`
> - **"Another tab took over this session":** the IDE is open twice. Close the other tab
>   and press **Connect** again.
> - **A call shows a red mark "changed after this request started":** you edited the
>   same file meanwhile. Ask your assistant to read the file again and retry.
> - **Your assistant cannot add MCP servers:** take [route A](03a-api-key.md), or build
>   on your laptop as in [Set up your AI tool](../reference/ai-tool-setup.md).

---

[← 3 · Connect an AI assistant](03-choose-your-ai/index.md) · [Home](../index.md) · [Next: 6 · Run your test against the mock →](06-run-it.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 LKS Next
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
