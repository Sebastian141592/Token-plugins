# Toolshed

Toolshed puts seldom-used tools behind ToolSearch to make requests smaller. Claude loads them with ToolSearch when it needs them.

## What it does, and when it helps

A tool's description and settings are sent with every request that Claude gets, whether Claude uses the tool or not. Claude Code already keeps many tools from MCP servers (connectors and so on) out of the request by itself, but some stay in front. Toolshed moves seldom-used ones of those behind ToolSearch: a moved tool starts out with only its name in the request, and Claude loads its full description when it asks ToolSearch for it. Claude can use a moved tool once it has loaded it. Toolshed answers the same way each time Claude Code asks about a tool in a session, also after a compaction or `/clear`. In three lab runs, Claude loaded the moved tool with ToolSearch again after `/compact` before using it, which takes one extra request. It did the same after `/clear` in two exploratory runs. The lab ran headless (Claude Code 2.1.335, Sonnet 5.5, one synthetic MCP tool that the prompts named); it has not been tried yet in the Claude app or with the tools on the standard list. Whether Claude loads a moved tool as readily as it uses one in front has not been measured.

**It helps** when Claude Code keeps tools in front that you rarely use. **It does not help** if those are few, or if you use them all the time. A tool named in the `tools` list of an agent file is not moved when Toolshed can read it (the file). Which agent files it can read, and where its reading stops, are listed under Limits.

By default it moves these: `mcp__claude-artifacts__*` (but not `db_get` and `db_list`). The docs connector's `batch`, `guide` and `update` stay in front, and so do the visualize tools; `liste` can still name them. It never moves the app's own tools (`mcp__ccd_*`), these plugins' own tools (`mcp__dfo-*`) or the built-in tools.

**The built-in browser stays in front.** The Claude app tells Claude that the browser's tools (`mcp__Claude_Browser__*`) are already loaded, and says the same of the artifacts tools `db_get` and `db_list`, so Toolshed leaves them where the app put them. This costs part of the saving. If you would rather move the browser too, set `liste` to `+mcp__Claude_Browser__`.

**What 0.2.5 changes.** The docs connector's tools and the visualize tools now stay in front too, a network share path is no longer taken for a plugin folder on your own disk, and the reading of other plugins' agents has caps on how many folders it lists (see Limits); if one is reached, nothing is moved in that session start. What Toolshed moves, and the settings, are otherwise as in 0.2.4.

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

**A long chat keeps its old tools.** A chat that was started before Toolshed was turned on keeps the tools it started with for as long as it lives, also after its history is compacted. Start a new chat to get the saving.

## Options

| Key (title) | Values | Default |
|---|---|---|
| `modus` (Move seldom-used tools) | `paa` on: move the tools on the list behind ToolSearch · `skygge` shadow: move nothing, only count what `paa` would move · `av` off: do nothing | `skygge` |
| `liste` (Tool list) | comma-separated name prefixes of the MCP tools to move, such as `mcp__terminal__`. Empty: the standard list above. A list replaces the standard list; start it with `+` to add to it instead, for example `+mcp__terminal__,mcp__x__` | empty |

## What is stored, where, and how to delete it

A small ledger of numbers and fixed words (how many tools were moved, never a tool's name) in `plugins/data/dfo-toolshed-dfo-plugins/regnskap/` under your Claude config folder, by default `~/.claude/plugins/data/dfo-toolshed-dfo-plugins/regnskap/`. Nothing is stored in your projects. It is never emptied: each session adds a few lines and nothing removes old files. To delete it, move the `regnskap` folder to the trash. `claude plugin uninstall dfo-toolshed@dfo-plugins` removes the whole data folder too, unless you add `--keep-data`. The count in the ledger is what Toolshed asked for; a chat that already had a tool in front keeps it all the same.

## Limits, and what is not measured

- How many tokens it saves in the Claude app has not been measured. In the lab, 10 synthetic tools moved behind ToolSearch took the first request from 10 140 to 9 064 tokens.
- Whether Claude loads a moved tool as readily as it would use one that stays in front has not been measured.
- Other large tools that the app keeps in front, such as the iOS Simulator tool (`mcp__Claude_Code_iOS_Simulator__`), are not on the standard list. The Claude app tells Claude to call the iOS Simulator tool directly, so moving it behind ToolSearch can make things worse; this has not been measured. If you want to move it all the same, add it with `liste`, for example `+mcp__Claude_Code_iOS_Simulator__`.
- A tool that an agent file names in its `tools` list is never moved when Toolshed reads that file. At each session start it reads, and never changes: `.claude/agents/` in your folder and the folders above it; your own agents folder (`~/.claude/agents`, on Windows also under `%USERPROFILE%`); and the agents of installed and app-synced plugins (found through Claude Code's list of installed plugins and its `plugins/synced` folder). A change counts from the next session.
- It does **not** see: agents given through the SDK or `--agents`; agents of plugins loaded with `--plugin-dir`; agents a plugin creates in its own code; agent files on a network share; files more than three folders below an agents folder; plugin folders after the first 200 (the app's synced groups count too); agent paths after the first 50 in one plugin's `plugin.json`; folder listings for plugins after the first 2000 in one session start (your own and the project's agents folders count in the 2000 too, but are always read); folders under one of a plugin's agents folders after the first 50; agent files after the first 500 from plugins; and an installed plugin whose folder lies outside Claude Code's plugins folder (a path of another kind than that folder, such as a network share path, counts as outside). Where the reading stops at one of the caps (the plugin folders, agent paths, folder listings, folders under an agents folder and agent files counted above), Toolshed knows it did not read everything, so it does not move a tool it could not check: it moves no tool in that session start, and all stay in front. An agent it cannot know of, with a fixed tools list and without ToolSearch, could miss a moved tool. If you use one, set `liste` so that its tools are not on it.
- Windows paths are tested with made-up paths only, not on a Windows machine.
- The docs connector's tools (`batch`, `guide` and `update`) are left in front by the standard list, and so are another connector's tools of the same names. That gives up a little of the saving. A `liste` that names the docs connector's server moves them.
- What the engine does when it describes a tool was read in the code of Claude Code 2.1.330 and 2.1.334. Later versions have not been read.

More detail (how the move works, the ledger line, edge cases): [docs/TECHNICAL.md](docs/TECHNICAL.md).

## Uninstall

```
claude plugin uninstall dfo-toolshed@dfo-plugins
```

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): use and share unchanged copies with credit; no warranty, and no liability. See [LICENSE](LICENSE).
