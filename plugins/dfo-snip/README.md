# Snip

While Claude works, Snip cuts the middle out of very large tool results. Claude sees the start and the end, the full result stays on your machine, and the rest can be fetched when needed.

## What it does, and when it helps

A tool result goes into the conversation and is sent again with every later message. Snip keeps a large Bash result out of that: when a Bash result is over 16 000 characters, Claude gets the first 10 000 and the last 4 000 characters, and one line in between that says how to get the rest. The whole result is saved in a file on your machine for 7 days, and Claude fetches any part of it with the tool `hent` (fetch) when it needs it, without a permission prompt.

**It helps** in sessions where commands print a lot (build logs, test runs, big listings). **It does not help** when results are small. Results the tool marks as errors, images, results in subagents and tools other than Bash are never cut (an error in the middle of a result that is not marked as one can be cut; the cut line says where, and how to get it) (MCP and Read results only if you switch them on, see the options).

## Install

Needs Claude Code 2.1.330 or newer (`claude --version`; `claude update` if it is older).

```
claude plugin marketplace add Sebastian141592/Token-plugins
claude plugin install dfo-snip@dfo-plugins
```

## Turn it on

Installed as it is, Snip only **measures**: `tak` is `skygge` (shadow), so it never cuts. To let it cut, set `tak` to `paa` (on), either when installing:

```
claude plugin install dfo-snip@dfo-plugins --config tak=paa
```

or later (`claude plugin configure dfo-snip@dfo-plugins` alone lists the options and shows which are unset):

```
echo '{"tak":"paa"}' | claude plugin configure dfo-snip@dfo-plugins --values-stdin
```

Restart Claude Code for a change to apply.

## Options

| Key (title) | Values | Default |
|---|---|---|
| `tak` (Cut large results) | `paa` on: cut and save results over 16 000 characters, and add the tool `hent` · `skygge` shadow: cut nothing, only measure what `paa` would cut · `av` off: cut nothing | `skygge` |
| `mcp` (MCP results) | `paa` on: the same cut applies to MCP results · `av` off: MCP results are never cut | `av` |
| `read` (Read results) | `paa` on: the same cut applies to Read results (text only; an image or PDF is never cut) · `av` off | `av` |
| `parallell` (Parallel tool calls) | `paa` on: adds one line to the system prompt asking Claude to send independent tool calls in the same answer · `av` off | `av` |

`mcp` and `read` only matter when `tak` is `paa`. A change applies to new sessions.

## What is stored, where, and how to delete it

Everything is in `plugins/data/dfo-snip-dfo-plugins/` under your Claude config folder, by default `~/.claude/plugins/data/dfo-snip-dfo-plugins/`. Nothing is stored in your projects.

- **`svar/`** (results) holds **the whole cut results**, with whatever they contain (command output can hold secrets). Each file is emptied after 7 days, when Snip next starts. Snip cannot delete a file, so an emptied result stays as an empty file.
- **`regnskap/`** (ledger) holds numbers and fixed words (character counts, times, a session id), never message text, names or paths.
- **Delete it:** move `svar/` (and `regnskap/`) out of the data folder, for example to the trash. `claude plugin uninstall dfo-snip@dfo-plugins` removes the whole data folder too, unless you add `--keep-data`.

## Limits, and what is not measured

- How much it saves in real use is not measured. In the lab, a synthetic Bash result of 28 000 characters left about 14 500 characters in the conversation. In an ordinary session the effect is probably much smaller.
- `hent` only reads results saved in the same session. After a fork (`--fork-session`) it refuses an older result, and the command has to be run again.
- A result older than 7 days has been emptied, and `hent` says so.
- That `hent` gets the middle back without a permission prompt was tested in the lab with Haiku (2 of 2). It has not yet been tested in the Claude app or with Opus.

More detail (cut line, ledger rows, edge cases): [docs/TECHNICAL.md](docs/TECHNICAL.md).

## Uninstall

```
claude plugin uninstall dfo-snip@dfo-plugins
```

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): use and share unchanged copies with credit; no warranty, and no liability. See [LICENSE](LICENSE).
