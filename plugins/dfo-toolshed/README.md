# Toolshed

Toolshed keeps seldom-used tools out of every request and loads each one the moment Claude needs it. All tools still work.

## What it does, and when it helps

Every tool that comes from an MCP server (a connector, a browser tool and so on) has a description that is sent with every request, whether Claude uses the tool or not. Toolshed moves the seldom-used ones behind ToolSearch: only their names stay in the request, and Claude loads a tool's full description when it asks ToolSearch for it. Nothing stops working.

**It helps** when you have many MCP tools you rarely use. **It does not help** if you have few, or if you use them all the time. A tool that an agent file names in its `tools` list is never moved.

By default it moves these: the browser tools (`mcp__Claude_Browser__*`), `mcp__visualize__*`, `mcp__claude-artifacts__*` and the docs connector's `batch`, `guide` and `update`. It never moves the app's own tools (`mcp__ccd_*`), these plugins' own tools (`mcp__dfo-*`) or the built-in tools.

## Install

Needs Claude Code 2.1.330 or newer (`claude --version`; `claude update` if it is older).

```
claude plugin marketplace add Sebastian141592/Token-plugins
claude plugin install dfo-toolshed@dfo-plugins
```

## Turn it on

Installed as it is, Toolshed only **counts**: `modus` is `skygge` (shadow), so it moves nothing. To let it move tools, set `modus` to `paa` (on), either when installing:

```
claude plugin install dfo-toolshed@dfo-plugins --config modus=paa
```

or later (`claude plugin configure dfo-toolshed@dfo-plugins` alone lists the options and shows which are unset):

```
echo '{"modus":"paa"}' | claude plugin configure dfo-toolshed@dfo-plugins --values-stdin
```

It applies from the next new session; a resumed session keeps its tools as they were. Restart Claude Code for a change to apply.

## Options

| Key (title) | Values | Default |
|---|---|---|
| `modus` (Move seldom-used tools) | `paa` on: move the tools on the list behind ToolSearch · `skygge` shadow: move nothing, only count what `paa` would move · `av` off: do nothing | `skygge` |
| `liste` (Tool list) | comma-separated name prefixes of the MCP tools to move, such as `mcp__terminal__`. Empty: the standard list above. A list replaces the standard list; start it with `+` to add to it instead, for example `+mcp__terminal__,mcp__x__` | empty |

## What is stored, where, and how to delete it

A small ledger of numbers and fixed words (how many tools were moved, never a tool's name) in `plugins/data/dfo-toolshed-dfo-plugins/regnskap/` under your Claude config folder, by default `~/.claude/plugins/data/dfo-toolshed-dfo-plugins/regnskap/`. Nothing is stored in your projects. To delete it, move the `regnskap` folder to the trash. `claude plugin uninstall dfo-toolshed@dfo-plugins` removes the whole data folder too, unless you add `--keep-data`.

## Limits, and what is not measured

- How many tokens it saves in the Claude app has not been measured. In the lab, 10 synthetic tools moved behind ToolSearch took the first request from 10 140 to 9 064 tokens.
- It reads agent files (`.claude/agents/` and `~/.claude/agents`) when a session starts, so a change to them counts from the next session.
- The docs tools are recognized by name, so another connector with a tool named exactly `batch`, `guide` or `update` may be moved too. It can still be used through ToolSearch.
- What the engine does when it describes a tool was read in the code of Claude Code 2.1.330 and 2.1.334. Later versions have not been read.

More detail (how the move works, the ledger line, edge cases): [docs/TECHNICAL.md](docs/TECHNICAL.md).

## Uninstall

```
claude plugin uninstall dfo-toolshed@dfo-plugins
```

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): use and share unchanged copies with credit; no warranty, and no liability. See [LICENSE](LICENSE).
