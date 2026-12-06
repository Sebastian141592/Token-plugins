# Toolshed: technical notes

These are technical notes for developers. To use the plugin, read the [README](../README.md).

Many names below are Norwegian, because the plugin was built in Norway. Option values, ledger rows and file names are part of the plugin's format, so they are kept as they are. The words you will meet:

| Word | Meaning |
|---|---|
| `modus` | mode (the main option) |
| `skygge` | shadow: only counts what it would have moved |
| `paa` | on (the Norwegian "på", written without the å) |
| `av` | off |
| `liste` | list: the option for which tools to move |
| `standard` | the standard list |
| `egen` | own list |
| `pluss` | plus: a list that starts with `+` |
| `regnskap` | ledger: the plugin's log of numbers |
| `utsatt` | moved behind ToolSearch |
| `ville_utsatt` | would have moved (shadow mode) |
| `antall` | count |
| `tegn` | characters |
| `lastet` | loaded: the ledger row written at each start |
| `agentmonstre` | agent patterns |

---

Toolshed keeps seldom-used tools out of every request and loads each one the moment Claude needs it. All tools still work.

Formerly dfo-lett. The plugin is now `dfo-toolshed` 0.2.0, which changes only names and texts: the plugin, its texts and its variables. What it does is unchanged. The old variables `DFO_LETT_MODUS` and `DFO_LETT_LISTE` are still read when the new one is not set; the new one wins when both are.

0.2.1 changes only the texts of the settings (English titles, the default named, and the whole list of what is never moved), and adds the icon. A test locks that Snip's `hent`, under its new name and its old, is never moved.

0.2.2 lets `liste` begin with `+`. `+mcp__terminal__,mcp__x__` is the standard list plus those two prefixes, so adding one prefix no longer means writing the whole standard list again. Without `+` the list replaces the standard list, as before, so nothing changes for a list that does not begin with `+`. What is never moved is never moved, with or without `+`. The ledger's `liste` says `pluss` for such a list (`standard` and `egen` are as before).

Toolshed moves MCP tools that are sent with every request but seldom used behind ToolSearch. Their schemas then stay out of the prompt's tool list and load only when the model asks ToolSearch for one of them. The tools can still be used. It is off (in shadow) until it is switched on.

It needs Claude Code 2.1.330 or newer (`engines` in `plugin.json`). On an engine without `$.process.hookEnv` and `$.session.info` it does nothing at all and writes nothing.

## Install

Needs Claude Code 2.1.330 or newer.

    claude plugin marketplace add Sebastian141592/Token-plugins
    claude plugin install dfo-toolshed@dfo-plugins

Left as it is, Toolshed only counts: `modus` is `skygge`, so it moves nothing. To let it move tools, set `modus` to `paa`. The options are set with `claude plugin configure dfo-toolshed@dfo-plugins`, which lists them and shows which are unset, or when installing, for example `claude plugin install dfo-toolshed@dfo-plugins --config modus=paa`. Restart Claude Code for a change to apply.

## What it moves

The standard list (when `liste` is empty):

- `mcp__Claude_Browser__*`
- `mcp__visualize__*`
- `mcp__claude-artifacts__*`
- the docs tools: a connector server named by a UUID whose tool is exactly `batch`, `guide` or `update` (`mcp__<uuid>__batch`, `__guide`, `__update`). A tool such as `__update_event` is not on the list.

Never moved, whatever the list says:

- the app's own tools, `mcp__ccd_*`, which the app needs every turn
- the dfo mods' own tools, `mcp__dfo-*` (Snip's `hent` is kept in front on purpose)
- any tool whose name does not start with `mcp__`: the built-in tools, ToolSearch among them
- a tool whose placement the answer beneath already gives: put behind ToolSearch by the engine or a hook (`isDeferred: true`), or held in front by a hook (`isDeferred: false`). It is left exactly as it is and not counted.
- a tool named in the `tools` list of an agent file (see below).

## How

At `tool.describe` the engine asks once per tool, at the first render of its schema in a session, what the model shall see. For a tool on the list the mod answers what the engine answered, with `isDeferred: true`. It never sets `breakPromptCache`, so the prompt cache is never rewritten. As the types of 2.1.330 say, a placement then applies from the next new thread (or `/clear`). A thread that has already sent the tool keeps it, and a resumed thread sends what it recorded.

A tool is looked at the first time it is described in a session, whether it is moved or not. When it is described again in the same session, the engine's answer stands. An MCP tool behind ToolSearch is described a second time when it is loaded, and the mod does not stand in the way of that, also when the engine put it there itself.

## Agents with a fixed tools list

`tool.describe` does not say which loop it is for, and a placement holds for the whole session, subagents included. An agent whose `tools` list names a tool, but not ToolSearch, could lose that tool if it were moved. So a tool named in the `tools` list of an agent file is never moved. In `skygge` and `paa` the mod reads, at each `session.start`:

- `.claude/agents/` in the session's folder and in each folder above it
- `$CLAUDE_CONFIG_DIR/agents` and `$HOME/.claude/agents`

Every `*.md` file there, and in folders under them three levels down, counts. Only the `tools` list in the frontmatter (between the first two `---` lines) is read, on the `tools:` line and the lines under it. A name (`mcp__Claude_Browser__navigate`), a pattern (`mcp__Claude_Browser__*`) and a server alone (`mcp__Claude_Browser`) all count. An agent without a `tools` list has every tool, ToolSearch too, and keeps nothing in front. A plugin's own agents are not read.

This costs part of the saving in a project whose agents name such tools. The tools stay in front for the main conversation too.

## Options

| `modus` | What it does |
|---|---|
| `skygge` (default) | Changes nothing. Writes one `ville_utsatt` line per session with how many tools it would have moved. |
| `paa` | Moves the tools on the list behind ToolSearch and writes one `utsatt` line per session. |
| `av` | Does nothing and writes nothing. |

`liste`: comma-separated name prefixes, such as `mcp__Claude_Browser__,mcp__terminal__`. Only prefixes that start with `mcp__` count. Empty, or no such prefix, means the standard list. An own list replaces the standard list. A list that begins with `+` adds to it instead: `+mcp__terminal__,mcp__x__` moves the standard list and every tool whose name starts with `mcp__terminal__` or `mcp__x__`. The `+` counts only at the very start of the value.

`DFO_TOOLSHED_MODUS` and `DFO_TOOLSHED_LISTE` override the options (for the lab); `DFO_TOOLSHED_LISTE` follows the same rule for `+`. When one is not set, its name before 0.2.0 (`DFO_LETT_MODUS`, `DFO_LETT_LISTE`) is read. A change applies to new sessions.

## What is stored, where, and how to delete it

Only numbers and fixed words, never a tool's name. Each process keeps one file in the mod's data folder:

    <data folder>/regnskap/<the app's session id, or ukjent>/<a UUID for the process>.jsonl

It holds a `lastet` line at each `session.start` (version, mode, `standard`, `egen` or `pluss` list, engine version, the engine's session id, and `agentmonstre`, how many tool names and patterns the agents' lists hold), and one count line per session, which is rewritten as the count grows:

    {"t":…,"hendelse":"utsatt","antall":7,"browser":2,"visualize":1,"artifacts":1,"dokumenter":3,"egen":0,"agent":0,"tegn":415}

`antall` is the sum of the groups. `agent` is how many tools on the list were kept in front for an agent.

`tegn` is the length of the moved tools' descriptions, as a rough measure of what left the prompt. The schemas are not counted. Delete the `regnskap` folder to remove all of it. Removing the plugin, or `modus` `av`, stops it.

## Limits

- How many tokens it saves in the app has not been measured with this mod. In the lab, 10 synthetic tools held in front moved behind ToolSearch took the first request from 10 140 to 9 064 tokens.
- The mod moves a tool only when the answer beneath leaves `isDeferred` out. That the engine's own answer leaves it out for a tool it lists in front is checked for 2.1.330 and 2.1.334: it was read in the engine code of both binaries (round 2 of the review of Toolshed). The engine's core answer to `tool.describe` is `{ description }` for a tool in front and `{ description, isDeferred: true }` only for a tool already behind ToolSearch, and `isDeferred:!1` (an answer of `false`) is found nowhere in either binary. Only another plugin's hook beneath Toolshed could answer `false`, and the mod then moves nothing for that tool, which is safe but saves nothing; the count line shows it (`antall` 0). Later engine versions have not been read.
- The agent files are read at `session.start`. An agent file added or changed during a session counts from the next session.
- The docs tools are recognized by name (a UUID server and the exact tool names). Another connector with a UUID name and a tool named exactly `batch`, `guide` or `update` would be moved too. It can still be used through ToolSearch.
- If a tool is loaded from ToolSearch in a later session of the same process, before it is described there, the mod treats that as the first description and answers `isDeferred: true`. That this does not stop the tool from loading is an assumption.
- The same can happen after the module is loaded afresh (an assumption, not seen). `session.start` fires once per process and then once per fresh load of the module (enable, a new worker, a reload), and a fresh load starts with an empty memory of which tools the mod has looked at. If the engine then describes a tool it put behind ToolSearch earlier, without `isDeferred` (for example when the tool is loaded), the mod takes it as new: in `paa` it answers `isDeferred: true` and counts it as moved, in `skygge` it counts it as `ville_utsatt`. Most likely the engine gives `isDeferred: true` for such a tool then too, and the mod leaves it alone; that has not been tested, as it needs a real reload.
