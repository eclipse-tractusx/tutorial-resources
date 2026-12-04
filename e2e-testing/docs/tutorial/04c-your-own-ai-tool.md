<span class="route">Getting Started · chapter 4, route C · ● ● ● ● ○ ○ ○ ○ ○</span>

# 4C · Build with your own AI tool

> **Goal:** a test project for your product that compiles, built in the IDE by the AI
> assistant you already have.
> **Time:** 15 minutes. It replaces chapters 4 and 5.

Take this route when you have **no API key** for the assistant in the IDE, but you do have
an assistant of your own that speaks [MCP](../reference/glossary.md#mcp): Claude (desktop
or claude.ai), Claude Code, GitHub Copilot in VS Code, Cursor or Codex. A subscription is
enough. Nothing to install: your assistant works straight in your open IDE, and you watch
every step it takes.

## Steps

1. Open the IDE: the address and the account are in box **B** of your handout. Click the
   **TestLab IDE** icon in the bar on the left and open your project as in chapter 3.
2. Open the assistant panel on the right. In the card **Your own AI**, press **Connect**.
   The status turns orange, **Waiting for your AI**, and a link appears.
3. Press the copy button next to the link.
4. Add the link to your assistant as a remote MCP server (a "custom connector" in Claude).
   See [Set up your AI tool](../reference/ai-tool-setup.md#connect-over-mcp) for each tool.
   When it connects, the status turns green and shows your assistant's name.
5. Start a **new** chat in your assistant and send this, with your product and the
   scenario from the handout, box **A**:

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
> - **Your assistant cannot add MCP servers:** take [route A](04a-api-key.md), or build
>   on your laptop as in [Set up your AI tool](../reference/ai-tool-setup.md).

---

[← 4 · Choose your AI](04-choose-your-ai/index.md) · [Home](../index.md) · [Next: 6 · Run it against your connectors →](06-run-it.md)

## NOTICE

This work is licensed under the [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode).

- SPDX-License-Identifier: CC-BY-4.0
- SPDX-FileCopyrightText: 2026 Contributors to the Eclipse Foundation
- SPDX-FileCopyrightText: 2026 Catena-X Automotive Network e.V.
- SPDX-FileCopyrightText: 2026 LKS Next
- Source URL: <https://github.com/eclipse-tractusx/tutorial-resources>
