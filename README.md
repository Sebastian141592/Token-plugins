# Coldcut, Snip and Toolshed

Three plugins for Claude Code that keep long sessions from carrying more than they need to. All three run on your machine: they make no model calls and contain no network code, and they write only small files in their own data folder (see "What is stored, and where").

| Plugin | Version | What it does | Default | To switch it on |
|---|---|---|---|---|
| [Coldcut](plugins/dfo-coldcut) | 0.5.3 | Shortens a long conversation after an idle pause | measures only (`modus` = `skygge`) | set `modus` to `kutt` |
| [Snip](plugins/dfo-snip) | 0.3.2 | Cuts the middle out of very large tool results | measures only (`tak` = `skygge`) | set `tak` to `paa` |
| [Toolshed](plugins/dfo-toolshed) | 0.2.2 | Keeps seldom-used MCP tools out of every request | counts only (`modus` = `skygge`) | set `modus` to `paa` |

## What each one does

**Coldcut.** When a session has sat idle until its prompt cache has expired, the whole conversation is written to the cache again at the next message. Coldcut uses that moment to shorten the conversation: it keeps a short head and the newest messages word for word, and the rest stays in the transcript file, where it can be searched again. It does this locally, without a model call, only when everything it needs is known for certain, and at most once per pause. A second, optional cut for a session that grows large while it is in use (`varm`) is off by default.

**Snip.** While Claude works, a Bash result of more than 16 000 characters is cut to its first 10 000 and last 4 000 characters. The whole result is kept in a file on your machine for 7 days, and Claude gets the middle back, when it needs it, with the tool `hent`. MCP results and Read results are cut only if you switch on the options `mcp` and `read`.

**Toolshed.** Some MCP tools are sent with every request but seldom used. Toolshed moves them behind ToolSearch, so their descriptions stay out of the prompt until Claude asks for one. All tools still work. By default it moves the browser, visualize and artifacts tools and the docs connector; the option `liste` changes the list. Restart Claude Code for a change to apply.

## The default: measure first

Installed as they are, the plugins change nothing. In `skygge` ("shadow") mode each plugin only writes down what it would have done, so you can see that before you switch anything on. The values of an option are `av` (off), `skygge` (measure only), and `paa` or `kutt` (on). Each plugin's own README has the full list of options and what they do.

## Install

Needs Claude Code 2.1.330 or newer.

    claude plugin marketplace add Sebastian141592/Token-plugins
    claude plugin install dfo-coldcut@dfo-plugins
    claude plugin install dfo-snip@dfo-plugins
    claude plugin install dfo-toolshed@dfo-plugins

To switch a plugin on, or to change any other option, use `claude plugin configure <plugin>@dfo-plugins` (it lists the options and shows which are unset), or set them when installing, for example `claude plugin install dfo-snip@dfo-plugins --config tak=paa`. Restart Claude Code for a change to apply.

## What is stored, and where

Everything stays on your machine, in each plugin's own data folder under your Claude config folder (`plugins/data/`, by default `~/.claude/plugins/data/`). Nothing is stored inside your projects.

- **Coldcut** keeps a ledger of numbers and fixed words (token counts, times, the reason for a decision), never message text, names or paths. In `kutt` mode it also asks Claude Code to compact the conversation, and it can show a one-line note after a cut. You can keep one project from ever being cut by putting an empty file named `.dfo-coldcut-av` in its folder.
- **Snip** keeps a ledger of numbers, and the whole cut-out results themselves (`svar/`), with whatever they contain. They are emptied after 7 days. To delete them earlier, move that folder to the trash.
- **Toolshed** keeps a small ledger of numbers and fixed words, never a tool's name.

Setting a plugin's mode to `av` turns it off, and removing it stops it.

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): you may use and share unchanged copies with credit, you may not share modified versions, and changing the plugins' options does not count as a modification. The plugins are provided "as is", without warranty of any kind, and the author takes no responsibility or liability for any harm or loss that comes from using them, to the extent the law allows. See [LICENSE](LICENSE); the license text governs.
