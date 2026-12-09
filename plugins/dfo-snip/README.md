# Snip

While Claude works, Snip cuts the middle out of very large tool results. Claude sees the start and the end, the full result stays on your machine, and the rest can be fetched when needed.

Version 0.3.6.

## What it does, and when it helps

A tool result goes into the conversation and is sent again with every later message. Snip keeps a large Bash result out of that: when the cut would save at least 4 000 characters (a result of about 18 500 or more), Claude gets the first 10 000 and the last 4 000 characters, and one line in between that says how to get the rest. The whole result is saved in a file on your machine for 7 days (you can choose fewer), and Claude fetches any part of it with the tool `hent` (fetch) when it needs it, without a permission prompt. A smaller result is not worth cutting: it goes on whole.

**It helps** in sessions where commands print a lot (build logs, test runs, big listings). **It does not help** when results are small. Results the tool marks as errors, images, results in subagents and tools other than Bash are never cut (MCP and Read results only if you switch them on, see the options). Noise can still be taken out of some of them; see below. An error in the middle of a result that the tool did not mark as one can be cut; see the next section for how Snip shows it.

## Noise that can be taken out

This is off by default: a result that is not cut reaches Claude exactly as the tool gave it, and a cut result keeps all the lines of its start and end. While Snip is on (`tak` is `paa`), you can switch on the removal of three things:

- **Equal lines in a result that is cut** (option `rens`, off by default): five or more in a row are shown once, as `the line (repeated 40 times, lines 101–140)`. The line numbers count from 1 in the saved result, which keeps every line.
- **Indentation of JSON from MCP tools** (option `rens`, and only when `mcp` is `paa`): the same JSON without the white space between its parts. Every string, number and key stays as written. Tools whose name has `file` in it are left alone, because the layout of a file matters.
- **Color codes and written-over progress lines in Bash results** (option `terminal`, **off by default**). Colors, styles and line erasing are removed; codes that move the cursor, and links, are kept. Of a line that a progress bar wrote over with a carriage return, only the last version stays: a version is removed only when it looks like progress (a percentage, a bar, a time, a count), the next one says the same words, and it names no error or warning. Windows line ends (CR and LF) are kept.

What can be lost: with `terminal` on, what is removed from a result that is not cut is not saved anywhere, so run the command again, with the output to a file, if you need it. If you are testing that a program prints colors, leave it off. A file with old Mac line ends (CR alone) whose lines look like progress could lose lines in what Claude reads. In a cut Bash result the saved file is the output as it came, with everything. With `rens` on, JSON from MCP is saved without its indentation.

## Errors in the part that is cut out

A build log that ends well can have an error in the middle. When Snip cuts the middle, it looks through the cut-out part for lines that look like errors: lines with one of the whole words `error`, `fail`, `exception`, `traceback` or `panic` (also `errors`, `failed`, `TypeError` and the like, and names such as `FailedMount`, `ERROR_SHARING_VIOLATION` and `job-failed`), or with `fatal:`, `ERR!`, `Segmentation fault`, `not ok` or `Permission denied`, in any case, and lines that start with `E: ` (the error line of apt). Up to 10 of them are quoted under the cut line, each cut to about 200 characters and with its character position, so Claude can fetch the text around one with `hent` (give the position as `fra`). When there are more than 10, the block says how many there are, and Claude can look for the others with `finn`.

The lines are quoted from the tool result, and the block says so; Snip does not write them. The pick is made by words, not by understanding. A word inside another word (`errorHandler`, `-Werror`, `failover`, `no_failure`), in a flag (`--fail-on-warn`) or in a compound (`fail-fast`), and a count of zero (`0 errors`, `failures: 0`) do not count (0.3.6). A harmless line can still take a place (`error.log`, `no errors found`), and an error that uses none of the words is not listed. The first 10 are shown, in the order they stand.

## Finding text in a saved result

`hent` with `finn` looks for an exact text. It is case-sensitive; with `ignore_case` set to true it finds the text in any case.

## Permission rules and `hent`

Claude Code answers a call to a plugin's own tool before it checks permissions, so Snip asks for the verdict itself. With a rule (or a hook) that denies `mcp__dfo-snip__hent`, `hent` reads nothing and Snip stops cutting, so every result goes on whole. A rule that asks does not make `hent` ask you first. If you do not want `hent` at all, set `tak` to `av` or uninstall Snip. If the check itself cannot be made, `hent` works as it did before. This follows from Claude Code's plugin documentation and is tested against a stand-in verdict; it has not been tried with a rule in a live session.

## Secrets are not saved

A result that looks like it holds a secret is neither cut nor saved: it goes on whole, as it would without Snip. Snip looks for private keys, cloud and service keys (such as `AKIA…`, `ghp_…`, `sk-…`, `xox…`), JSON web tokens, `Bearer` tokens, passwords in a URL, `Authorization: Basic …`, cookies with a value (`Cookie:` and `Set-Cookie:`), Hugging Face (`hf_…`), SendGrid (`SG.…`) and GitLab (`glpat-…`) keys, a Slack webhook (`hooks.slack.com/services/…`), Azure's `AccountKey=…`, and settings such as `password=…`, `token=…` (also `"token": "…"` in JSON), `secret=…` or `api_key: …`. This is a check by patterns, so it is not complete: it can miss a secret that looks like ordinary text, and it can leave a harmless result uncut.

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
| `tak` (Cut large results) | `paa` on: cut and save results whose cut saves at least 4 000 characters, and add the tool `hent` · `skygge` shadow: cut nothing, only measure what `paa` would cut · `av` off: cut nothing | `skygge` |
| `mcp` (MCP results) | `paa` on: the same cut applies to MCP results · `av` off: MCP results are never cut | `av` |
| `read` (Read results) | `paa` on: the same cut applies to Read results (text only; an image or PDF is never cut) · `av` off | `av` |
| `dager` (Days saved results are kept) | `1` to `7`: how many days a saved result stays on your machine | `7` |
| `rens` (Remove noise) | `paa` on: show equal lines in a cut result once, and take the indentation out of JSON from MCP tools (see above) · `av` off | `av` |
| `terminal` (Terminal noise) | `paa` on: take color codes and written-over progress lines out of Bash results · `av` off | `av` |
| `parallell` (Parallel tool calls) | `paa` on: adds one line to the system prompt asking Claude to send independent tool calls in the same answer · `av` off | `av` |

`mcp`, `read`, `rens` and `terminal` only matter when `tak` is `paa`. A change applies to new sessions.

An environment variable goes before the option with the same name: `DFO_SNIP_DAGER` (1 to 7) before `dager`, and in the same way `DFO_SNIP_TAK`, `DFO_SNIP_MCP`, `DFO_SNIP_READ`, `DFO_SNIP_RENS`, `DFO_SNIP_TERMINAL` and `DFO_SNIP_PARALLELL`. If `DFO_SNIP_DAGER` is set to a number from 1 to 7, the option `dager` is not used; any other value of the variable is ignored.

## What is stored, where, and how to delete it

Everything is in `plugins/data/dfo-snip-dfo-plugins/` under your Claude config folder, by default `~/.claude/plugins/data/dfo-snip-dfo-plugins/`. Nothing is stored in your projects.

- **`svar/`** (results) holds **the whole cut results**, with whatever they contain (a secret that the check above misses is in them). Each file is emptied once it is older than 7 days (or the `dager` you choose; the environment variable `DFO_SNIP_DAGER` goes before the option), when a session starts or ends. Snip cannot delete a file, so an emptied result stays as an empty file. Results saved by an older version of Snip are not checked for secrets; they are emptied the same way.
- **`regnskap/`** (ledger) holds numbers and fixed words (character counts, times, a session id), never message text, names or paths. Snip never empties it: it grows until you delete it.
- **Delete it:** move `svar/` (and `regnskap/`) out of the data folder, for example to the trash. `claude plugin uninstall dfo-snip@dfo-plugins` removes the whole data folder too, unless you add `--keep-data`.
- **Backups:** the folder is part of your home folder, so Time Machine backs it up, saved results included. The exclusion below keeps the folder out of new backups only. Backups that are already made keep the results, also those Snip has emptied since (Snip cannot reach them), and have to be deleted in Time Machine if that matters. To keep the folder out of backups on macOS:

```
tmutil addexclusion ~/.claude/plugins/data/dfo-snip-dfo-plugins
```

## Limits, and what is not measured

- Snip does not understand what it cuts. It lists lines by the words above, so it can list a line that is harmless and miss an error that uses other words.
- A result that would save little by being cut (under 4 000 characters, so up to about 18 500 characters long) goes on whole.
- How much it saves in real use is not measured with a model. A synthetic Bash result of 28 000 characters leaves about 14 500 characters in the conversation. In an ordinary session the effect is probably much smaller.
- `hent` only reads results saved in the same session. After a fork (`--fork-session`) it refuses an older result, and the command has to be run again.
- A result older than the days you chose (7 by default) has been emptied, and `hent` says so.
- That `hent` gets the middle back without a permission prompt was tested in the lab with Haiku (2 of 2). It has not yet been tested in the Claude app or with Opus.

## What changed in 0.3.6

The secret check knows more patterns (see above), the error lines are picked by whole words and with more words, and the README says that old backups keep the saved results and that `DFO_SNIP_DAGER` goes before `dager`. A result with no secret and no error word is cut exactly as in 0.3.5, and the cut line is unchanged.

More detail (cut line, ledger rows, edge cases): [docs/TECHNICAL.md](docs/TECHNICAL.md).

## Uninstall

```
claude plugin uninstall dfo-snip@dfo-plugins
```

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): use and share unchanged copies with credit; no warranty, and no liability. See [LICENSE](LICENSE).
