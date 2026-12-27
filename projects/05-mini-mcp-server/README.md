<!-- Copied from a note. Change the note, then run: node core/events.mjs readmes -->

# 05 Mini MCP server

A stdio MCP server with two read-only tools, `notes_search_notes` and `notes_read_note`, over a folder of Markdown files. One skill says what good tools look like, one checks the server shape, and the third stops both from turning it into a framework.

It is hand written only to show tool design without an install. A real entry should use the official SDK.

**Pattern:** [Engine and brake](../README.md#eight-ways-skills-combine). **Check:** `node --test "projects/05-mini-mcp-server/*.test.mjs"` (4 tests)

## What it prints

`demo.mjs` plays the agent: one search, and one try to read a file outside the folder.

```console
$ node projects/05-mini-mcp-server/demo.mjs
notes_search_notes {"query":"rate limit"}
  rate-limits.md: # Rate limit plan
notes_read_note {"path":"../server.mjs"}
  refused: That path is outside the notes folder. Pass a relative path returned by notes_search_notes.
```

## The skills and their jobs

| Step | Skill | Repo | Job in this combo |
|---|---|---|---|
| 1 | `mcp-builder` | [anthropics/skills](https://github.com/anthropics/skills) | Engine: prefixed names, pagination, two output formats, output schemas, errors |
| 2 | `mcp-server-patterns` | [affaan-m/ECC](https://github.com/affaan-m/ECC) | Shape: protocol logic apart from the transport, documented parameters |
| 3 | `karpathy-guidelines` | [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | Brake: cut back to the brief, tests first |

## The handover

1. `mcp-builder` renamed both tools and added `offset`, pagination metadata, `response_format`, `outputSchema` and `structuredContent`.
2. `mcp-server-patterns` made `handle` return replies, so only the entry point touches stdio, and described `response_format`.
3. `karpathy-guidelines` removed those additions except the names, wrote the tests first, then simplified until all passed.

Against the first version: the names carry a `notes_` prefix, `limit` defaults to 20 with a maximum of 50 (was 5 and 20), the transport is separate, and links to outside no longer break search.

## Where they pull against each other

- `mcp-builder` asks for pagination metadata and both JSON and Markdown output. Karpathy wins: a `limit` and an "N more, narrow the query" line.
- `mcp-builder` asks for a service prefix on tool names. The brief said `search_notes` and `read_note`, but this run asked for names the skill's way, so the prefix stayed.
- The two MCP skills name different TypeScript packages. ECC shows `@modelcontextprotocol/sdk`. `mcp-builder` calls that v1 (fixes only) and says new servers use `@modelcontextprotocol/server`. Follow `mcp-builder`, and check the current docs.
- ECC describes resources as well as tools. None were added, because the brief asks for two tools.

## What the build showed

- All 4 tests pass.
- A new test with a link to a folder outside found that one such link made every search fail. The first version had the same code path. Outside files are now left out of the list.
- Path tricks with `..`, backslashes and absolute paths are refused in tests.
- Probably still open, not tested: a broken `.md` link inside the folder makes search fail. Unknown arguments are ignored.
- Could not run: documentation fetches and Context7, the official SDK with Zod, version pinning, MCP Inspector, and the 10 evaluation questions (file limit, needs a model).
- No real MCP client was tried. The server speaks the `initialize` handshake and answers 2025-06-18 or 2025-03-26. Check the current spec before reuse.

## What to type

Each line is its own message, in this order:

```text
/example-skills:mcp-builder a small MCP server that searches <a folder of notes>
/ecc:mcp-server-patterns check the shape of <server file>
/andrej-karpathy-skills:karpathy-guidelines simplify <server file>, nothing beyond the two tools
```

`node projects/05-mini-mcp-server/server.mjs <notes folder>` starts the server.

## Fits when

- The medium is agentic-web or devtool, and an agent needs a small, safe tool surface.
- A judging criterion rewards tool design, safety or helpful errors.
- AI tools are allowed or encouraged and prior_work is open or extend, so the server can sit over data you already have.

[All examples](../README.md)
