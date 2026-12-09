<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="bilder/cut-banner.svg">
    <source media="(prefers-color-scheme: light)" srcset="bilder/cut-banner-lys.svg">
    <img src="bilder/cut-banner.svg" alt="Cut: Coldcut, Snip and Toolshed. Carry less. Keep it in reach.">
  </picture>
</p>

# Coldcut, Snip and Toolshed

Together the three are called **Cut**. *Carry less. Keep it in reach.*

[![license: CC BY-ND 4.0](https://img.shields.io/badge/license-CC_BY--ND_4.0-lightgrey)](LICENSE)
[![Claude Code 2.1.330+](https://img.shields.io/badge/Claude_Code-2.1.330+-informational)](#quick-start)
[![local: no model calls · no network code](https://img.shields.io/badge/local-no_model_calls_·_no_network_code-success)](#what-is-stored-and-where)

Three small plugins for Claude Code that keep long sessions from carrying more than they need to. They run on your machine, make no model calls and contain no network code.

| Plugin | What it does | Within Claude's reach through |
|---|---|---|
| [Coldcut](plugins/dfo-coldcut) | When a session has sat idle and its cache has expired, Coldcut shortens the conversation before the next message, so it costs less to continue. | `mcp__dfo-coldcut__oppslag` |
| [Snip](plugins/dfo-snip) | While Claude works, Snip cuts the middle out of very large tool results. | `hent` |
| [Toolshed](plugins/dfo-toolshed) | Toolshed puts seldom-used tools behind ToolSearch to make requests smaller. | ToolSearch |

Website: [sebastian141592.github.io/Token-plugins](https://sebastian141592.github.io/Token-plugins/) (coming soon).

## Quick start

Add the marketplace and install all three (they only **measure** until you switch them on, see below):

```
claude plugin marketplace add Sebastian141592/Token-plugins
for p in dfo-coldcut dfo-snip dfo-toolshed; do claude plugin install "$p@dfo-plugins"; done
```

To install them **switched on** instead:

```
claude plugin install dfo-coldcut@dfo-plugins --config modus=kutt
claude plugin install dfo-snip@dfo-plugins --config tak=paa
claude plugin install dfo-toolshed@dfo-plugins --config modus=paa
```

Restart Claude Code afterwards. Run the commands in a terminal. The plugins then work both in Claude Code in the terminal and in the Code tab of the Claude app, because both use the same `~/.claude` folder.

**Requirements:** Claude Code 2.1.330 or newer. Check with `claude --version`, and run `claude update` if it is older (an older version refuses the install and tells you to run `claude update`).

| Plugin | What it does | Measures only until you set | Switched on with |
|---|---|---|---|
| [Coldcut](plugins/dfo-coldcut) 0.5.9 | After an idle pause, shortens a long conversation before your next message | `modus` = `skygge` (shadow: measure only) | `modus` = `kutt` (cut) |
| [Snip](plugins/dfo-snip) 0.3.6 | Cuts the middle out of very large tool results and lets Claude fetch it when needed | `tak` = `skygge` | `tak` = `paa` (on) |
| [Toolshed](plugins/dfo-toolshed) 0.2.5 | Puts seldom-used MCP tools behind ToolSearch to make requests smaller | `modus` = `skygge` | `modus` = `paa` |

The values are Norwegian words: `av` is off, `skygge` is shadow (measure only, change nothing), `paa` is on and `kutt` is cut. Each plugin's README lists every option.

## What each one does

<img src="bilder/coldcut.svg" alt="Coldcut" width="640">

**Coldcut.** When a session has sat idle until its prompt cache has expired, the whole conversation is written to the cache again at the next message. Coldcut uses that moment to shorten it: it keeps a short head and the newest messages word for word, and the rest stays in the transcript file, where Claude can search it with the plugin's own tool, `mcp__dfo-coldcut__oppslag`. It works locally, without a model call, only when everything it needs is known, and at most once per pause. From 0.5.9 it does not cut a session where that tool is denied, so what it cuts always stays within Claude's reach.

<img src="bilder/snip.svg" alt="Snip" width="640">

**Snip.** When cutting a Bash result would save at least 4 000 characters (a result of about 18 500 characters or more), it is cut to its first 10 000 and last 4 000 characters. The whole result is kept in a file on your machine for up to 7 days, and Claude gets the middle back with the tool `hent` (fetch) when it needs it. A result that looks like it holds a secret is neither cut nor saved.

<img src="bilder/toolshed.svg" alt="Toolshed" width="640">

**Toolshed.** Some MCP tools are sent with every request but seldom used. Toolshed moves them behind ToolSearch: a moved tool starts out with only its name in the request, and Claude loads its full description when it asks ToolSearch for it.

## Change an option later

`claude plugin configure dfo-coldcut@dfo-plugins` lists a plugin's options and shows which are unset. To save a value:

```
echo '{"modus":"kutt"}' | claude plugin configure dfo-coldcut@dfo-plugins --values-stdin
```

Restart Claude Code for a change to apply.

## Update

```
claude plugin marketplace update dfo-plugins
claude plugin update dfo-coldcut@dfo-plugins
claude plugin update dfo-snip@dfo-plugins
claude plugin update dfo-toolshed@dfo-plugins
```

Restart Claude Code to apply the update. Your options are kept.

## Uninstall

```
claude plugin uninstall dfo-coldcut@dfo-plugins
claude plugin uninstall dfo-snip@dfo-plugins
claude plugin uninstall dfo-toolshed@dfo-plugins
```

This also removes the plugin's data folder (see below). Add `--keep-data` to keep it.

## What is stored, and where

Everything stays on your machine, in each plugin's data folder under your Claude config folder (`plugins/data/`, by default `~/.claude/plugins/data/`). Nothing is stored inside your projects.

- **Coldcut** keeps a ledger of numbers and fixed words (token counts, times, the reason for a decision), never message text, names or paths. You can keep one project from ever being cut by putting an empty file named `.dfo-coldcut-av` in its folder.
- **Snip** keeps a ledger of numbers, and the whole cut-out results (in `svar/`), with whatever they contain. Each one is emptied once it is older than 7 days (or the number of days set with `dager`), when a session starts or ends. To delete them earlier, move that folder to the trash.
- **Toolshed** keeps a small ledger of numbers and fixed words, never a tool's name.

## Troubleshooting

- **"Run `claude update`" when installing.** Your Claude Code is older than 2.1.330. Run `claude update`, then install again.
- **Nothing seems to happen.** Installed as they are, the plugins only measure. Switch them on (see Quick start), then restart Claude Code. `claude plugin configure <name>@dfo-plugins` shows what is set.
- **An update does not change the version.** Run `claude plugin marketplace update dfo-plugins` first, then `claude plugin update <name>@dfo-plugins`, then restart. `claude plugin list` shows the installed versions.
- **A plugin does not seem to run.** Check that it is enabled in `claude plugin list`, or run `claude plugin enable <name>@dfo-plugins`.

## Numbers

Lab figures only, from synthetic sessions, not from real use:

- Coldcut: the first request after a resume went from 165 861 to 23 038 tokens (Haiku).
- Snip: a synthetic Bash result of 28 000 characters left about 14 500 characters in the conversation.
- Toolshed: 10 synthetic tools moved behind ToolSearch took the first request from 10 140 to 9 064 tokens.

How much each saves in real use, and whether it changes the quality of Claude's answers, has not been measured.

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): you may use and share unchanged copies with credit, you may not share modified versions, and changing the plugins' options does not count as a modification. The plugins are provided "as is", without warranty of any kind, and the author takes no responsibility or liability for any harm or loss that comes from using them, to the extent the law allows. See [LICENSE](LICENSE); the license text governs.
