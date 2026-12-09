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

Toolshed puts seldom-used tools behind ToolSearch to make requests smaller. Claude loads them with ToolSearch when it needs them.

Formerly dfo-lett. The plugin is now `dfo-toolshed` 0.2.0, which changes only names and texts: the plugin, its texts and its variables. What it does is unchanged. The old variables `DFO_LETT_MODUS` and `DFO_LETT_LISTE` are still read when the new one is not set; the new one wins when both are.

0.2.1 changes only the texts of the settings (English titles, the default named, and the whole list of what is never moved), and adds the icon. A test locks that Snip's `hent`, under its new name and its old, is never moved.

0.2.4 leaves in front what the Claude app calls already loaded (the built-in browser's tools, and the artifacts tools `db_get` and `db_list`), reads the agents of installed and app-synced plugins and of Windows users, and recognizes the docs tools by their descriptions as well as their names. The standard list moves less than before, so the saving is smaller; `+mcp__Claude_Browser__` in `liste` brings the browser back. It looks into an installed plugin's folder only when it lies inside a plugins folder, takes at most 50 agent paths from one `plugin.json`, stops listing `plugins/synced` at its cap of 200 folders, and drops a name from a folder listing that is not a single part of a path.

0.2.5 leaves the docs connector's tools in front and the visualize tools (the standard list now moves only the artifacts tools, except `db_get` and `db_list`), takes an `installPath` only when it has the same kind as the plugins folder it lies in (a network share path is no longer taken for a POSIX folder), counts the caps on the reading of plugins' agents before it lists (at most 200 plugin folders, 2000 folder listings in all, and 50 folders under one folder of a plugin's agents), moves nothing when one of those caps stops the reading, and tells in the code what the lab showed about loading. The move itself, the ledger and the settings' keys, types, options and defaults are as in 0.2.4.

0.2.2 lets `liste` begin with `+`. `+mcp__terminal__,mcp__x__` is the standard list plus those two prefixes, so adding one prefix no longer means writing the whole standard list again. Without `+` the list replaces the standard list, as before, so nothing changes for a list that does not begin with `+`. What is never moved is never moved, with or without `+`. The ledger's `liste` says `pluss` for such a list (`standard` and `egen` are as before).

Toolshed moves MCP tools that are sent with every request but seldom used behind ToolSearch. Their schemas then start out outside the prompt's tool list, and the model loads one when it asks ToolSearch for it. A tool can be used once the model has loaded it. Toolshed answers the same way each time Claude Code asks about a tool in a session, also after a compaction or `/clear`. It is off (in shadow) until it is switched on.

It needs Claude Code 2.1.330 or newer (`engines` in `plugin.json`). On an engine without `$.process.hookEnv` and `$.session.info` it does nothing at all and writes nothing.

## Install

Needs Claude Code 2.1.330 or newer.

    claude plugin marketplace add Sebastian141592/Token-plugins
    claude plugin install dfo-toolshed@dfo-plugins

Left as it is, Toolshed only counts: `modus` is `skygge`, so it moves nothing. To let it move tools, set `modus` to `paa`. The options are set with `claude plugin configure dfo-toolshed@dfo-plugins`, which lists them and shows which are unset, or when installing, for example `claude plugin install dfo-toolshed@dfo-plugins --config modus=paa`. Restart Claude Code for a change to apply.

## What it moves

The standard list (when `liste` is empty):

- `mcp__claude-artifacts__*`, except `mcp__claude-artifacts__db_get` and `mcp__claude-artifacts__db_list`

**Left in front on purpose.** The standard list does not move what the Claude app's own prompts call already loaded: the built-in browser's tools (`mcp__Claude_Browser__*`; the app's system prompt for the Code tab says so, read in the app's program) and the artifacts tools `db_get` and `db_list` (the app's artifacts text says so). Moving them would make those texts untrue, and a direct call would fail until Claude loaded the tool with ToolSearch. Earlier versions moved the browser. Your own `liste` still can, for example `+mcp__Claude_Browser__`, and a list that names these tools moves them.

Nor does it move the visualize tools (`mcp__visualize__*`, 0.2.5). They are the one group whose description a person cannot see and that could change what Claude does with them, and the saving they gave is small. A `liste` that names `mcp__visualize__` moves them, and the ledger counts them as `visualize`.

Nor does it move the docs connector's tools (0.2.5): a connector server named by a UUID whose tool is exactly `batch`, `guide` or `update` (`mcp__<uuid>__batch`, `__guide`, `__update`). Up to 0.2.4 it moved them when their description started as the docs connector's do, which left a way for another connector's tool of those names to be moved if its description began the same. Now no description can do that. A `liste` that names the connector's server moves them, and the ledger counts a tool there as `dokumenter` when its name and the first words of its description match the docs connector's, and as `egen` otherwise.

Never moved, whatever the list says:

- the app's own tools, `mcp__ccd_*`, which the app needs every turn
- the dfo mods' own tools, `mcp__dfo-*` (Snip's `hent` is kept in front on purpose)
- any tool whose name does not start with `mcp__`: the built-in tools, ToolSearch among them
- a tool whose placement the answer beneath already gives: put behind ToolSearch by the engine or a hook (`isDeferred: true`), or held in front by a hook (`isDeferred: false`). It is left exactly as it is and not counted.
- a tool named in the `tools` list of an agent file the mod reads (see below).

## How

At `tool.describe` the engine asks what the model shall see of a tool, and it can ask about the same tool many times in a session: at a compaction, `/clear` or a rewind it forgets the answers and asks again (read in the engine code of 2.1.335). For a tool on the list the mod answers what the engine answered, with `isDeferred: true`. It never sets `breakPromptCache`, so the prompt cache is never rewritten. As the types of 2.1.330 say, a placement then applies from the next new thread (or `/clear`). A thread that has already sent the tool keeps it, and a resumed thread sends what it recorded.

A tool is looked at the first time it is described in a session, and the mod gives that same answer every time it is asked again, until the next `session.start`: a tool it moved stays behind ToolSearch, and a tool it left in front stays in front. A placement that the engine or another hook gives, at any time, stands as it is, so a tool the engine put behind ToolSearch itself is left alone, also when it is described again as it is loaded. A tool is counted once.

## Agents with a fixed tools list

`tool.describe` does not say which loop it is for, and a placement holds for the whole session, subagents included. An agent whose `tools` list names a tool, but not ToolSearch, could lose that tool if it were moved. So a tool named in the `tools` list of an agent file the mod reads is never moved. In `skygge` and `paa` the mod reads, at each `session.start`:

- `.claude/agents/` in the session's folder and in each folder above it. Windows paths (a drive such as `C:\`, with `\` or `/`) work too.
- `$CLAUDE_CONFIG_DIR/agents`, `$HOME/.claude/agents` and `%USERPROFILE%\.claude\agents`
- the agents of the plugins on the machine. The engine gives a plugin no other plugin's folder, so they are found the way Claude Code keeps them: every `installPath` in `plugins/installed_plugins.json` under the config folder that lies inside a plugins folder (with no `..` in it) and is a path of the same kind as that folder: a POSIX path inside a POSIX folder, a drive path inside a drive folder, a network share path only inside the same share (0.2.5; before, `\\home\ola\...` was taken for `/home/ola/...`), and every `plugins/synced/<a>/<b>` folder (plugins the app syncs). In each, `agents/` and the first 50 paths that `plugin.json`'s `agents` names (relative paths inside the plugin only). A plugin that is installed but switched off counts too, which only keeps more in front. At most 200 plugin folders are looked into (the installed plugins first; each synced `<a>` folder counts as one too), at most 500 plugin agent files are read, at most 2000 folders are listed in all (counted before each listing; the listings in the owner's own and the project's agents folders count in it but are never refused, a plugin's is refused when it is used up; the synced `<a>` folders and each `agents` folder among them), and at most 50 folders are entered under one folder of a plugin's agents (0.2.5; the folders of your own and the project's agents have none of these caps), because session start waits for the reading. When the reading stops at one of these caps (0.2.5), what was not read is not known, so it counts as if an agent named every MCP tool (`mcp__*` is added to the names that stay in front): nothing is moved in that session start, `paa` and `skygge` alike, and the ledger counts the held tools as `agent`. This layout is Claude Code's own and not a documented interface, so a later version could move it; then those agents are simply not found.

Every `*.md` file in an agents folder, and in folders under it three levels down, counts. Only the `tools` list in the frontmatter (between the first two `---` lines) is read, on the `tools:` line and the lines under it. A name (`mcp__Claude_Browser__navigate`), a pattern (`mcp__Claude_Browser__*`) and a server alone (`mcp__Claude_Browser`) all count. An agent without a `tools` list has every tool, ToolSearch too, and keeps nothing in front. Not read: agents given through the SDK or `--agents`, agents of plugins loaded with `--plugin-dir`, agents a plugin registers in code (`$.agent.register`), agent files on a network share (the engine's file calls refuse those), and an installed plugin whose folder lies outside the plugins folders. Windows paths are tested with made-up paths on macOS only.

This costs part of the saving in a project whose agents name such tools. The tools stay in front for the main conversation too.

## Options

| `modus` | What it does |
|---|---|
| `skygge` (default) | Changes nothing. Writes one `ville_utsatt` line per session with how many tools it would have moved. |
| `paa` | Moves the tools on the list behind ToolSearch and writes one `utsatt` line per session. |
| `av` | Does nothing and writes nothing. |

`liste`: comma-separated name prefixes, such as `mcp__terminal__,mcp__x__`. Only prefixes that start with `mcp__` count. Empty, or no such prefix, means the standard list. An own list replaces the standard list. A list that begins with `+` adds to it instead: `+mcp__terminal__,mcp__x__` moves the standard list and every tool whose name starts with `mcp__terminal__` or `mcp__x__`. The `+` counts only at the very start of the value.

`DFO_TOOLSHED_MODUS` and `DFO_TOOLSHED_LISTE` override the options (for the lab); `DFO_TOOLSHED_LISTE` follows the same rule for `+`. When one is not set, its name before 0.2.0 (`DFO_LETT_MODUS`, `DFO_LETT_LISTE`) is read. A change applies to new sessions.

## What is stored, where, and how to delete it

Only numbers and fixed words, never a tool's name. Each process keeps one file in the mod's data folder:

    <data folder>/regnskap/<the app's session id, or ukjent>/<a UUID for the process>.jsonl

It holds a `lastet` line at each `session.start` (version, mode, `standard`, `egen` or `pluss` list, engine version, the engine's session id, and `agentmonstre`, how many tool names and patterns the agents' lists hold), and one count line per session, which is rewritten as the count grows:

    {"t":…,"hendelse":"utsatt","antall":7,"browser":2,"visualize":1,"artifacts":1,"dokumenter":3,"egen":0,"agent":0,"tegn":415}

`antall` is the sum of the groups. `agent` is how many tools on the list were kept in front for an agent.

`tegn` is the length of the moved tools' descriptions, as a rough measure of what left the prompt. The schemas are not counted. The ledger is never emptied or rotated: each process adds one small file, and nothing deletes old ones. Delete the `regnskap` folder to remove all of it. Removing the plugin, or `modus` `av`, stops it.

## Limits

- How many tokens it saves in the app has not been measured with this mod. In the lab, 10 synthetic tools held in front moved behind ToolSearch took the first request from 10 140 to 9 064 tokens.
- Whether Claude loads a moved tool as readily as it uses one in front has not been measured. A model might leave out a step (such as looking at the page in a browser) rather than load the tool first.
- A thread's tools are fixed when it starts: a thread begun before Toolshed was on keeps every tool it had, through compactions and resumes; a new thread applies the placement. The ledger counts what the mod answered, so it can say `utsatt` for tools an older thread still sends.
- The mod moves a tool only when the answer beneath leaves `isDeferred` out. That the engine's own answer leaves it out for a tool it lists in front is checked for 2.1.330 and 2.1.334: it was read in the engine code of both binaries (round 2 of the review of Toolshed). The engine's core answer to `tool.describe` is `{ description }` for a tool in front and `{ description, isDeferred: true }` only for a tool already behind ToolSearch, and `isDeferred:!1` (an answer of `false`) is found nowhere in either binary. Only another plugin's hook beneath Toolshed could answer `false`, and the mod then moves nothing for that tool, which is safe but saves nothing; the count line shows it (`antall` 0). Later engine versions have not been read.
- The agent files are read at `session.start`. An agent file added or changed during a session counts from the next session.
- The docs connector's tools are on no standard list since 0.2.5. They are recognized (a UUID server, the exact tool names, and how the description starts) only to count them in the ledger when a `liste` names their server: `dokumenter` for a match, `egen` for anything else. The words are the docs connector's as it described itself when 0.2.4 was made.
- A tool the mod moved is answered `isDeferred: true` also when it is described again as it is loaded from ToolSearch, and the loaded text is passed on unchanged. The engine does not tell the hook that the tool is being loaded, `isDeferred: true` is what the engine itself answers for a tool it keeps behind ToolSearch, and such a tool can be called as usual. This was read in the engine code of 2.1.335; it has not been tried in a real session in the Claude app. A headless lab run is described two points down.
- The same can happen after the module is loaded afresh (an assumption, not seen). `session.start` fires once per process and then once per fresh load of the module (enable, a new worker, a reload), and a fresh load starts with an empty memory of which tools the mod has looked at. If the engine then describes a tool it put behind ToolSearch earlier, without `isDeferred` (for example when the tool is loaded), the mod takes it as new: in `paa` it answers `isDeferred: true` and counts it as moved, in `skygge` it counts it as `ville_utsatt`. Most likely the engine gives `isDeferred: true` for such a tool then too, and the mod leaves it alone; that has not been tested, as it needs a real reload.
- Loading a moved tool was tried in a headless lab on 2026-12-09: Claude Code 2.1.335, Sonnet 5.5, one synthetic MCP tool that the prompts named. In three runs all nine calls of the tool worked, also after `/compact`; the mod answered `isDeferred: true` all 24 times it was asked, and the tool was never sent in front. After `/compact` Claude loaded the tool with ToolSearch again before using it in all three runs, which takes one extra request; whether a call would have worked without that was not tried. `/clear` was tried only as an exploratory extra, in two runs that each stayed in one process, and went the same way. Not tried: the Claude app, the tools on the standard list, many moved tools at once, other models and engine versions, subagents, automatic compaction, and cuts made by other plugins.
