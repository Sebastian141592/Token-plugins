# Coldcut

When a session has sat idle and its cache has expired, Coldcut shortens the conversation before the next message, so it costs less to continue. Runs on your machine without a model call, and cut parts can be looked up again.

## What it does, and when it helps

Claude Code sends the whole conversation with every message and keeps it in a prompt cache. If you leave a long session alone for a while, the cache expires, and your next message writes the whole conversation to the cache again, at full price. Coldcut uses that moment to shorten the conversation first:

- it keeps a short **head** (what was asked and answered at the start) and the newest messages (the **tail**) word for word
- the rest stays in the session's transcript file, and the shortened conversation tells Claude how to look it up (`oppslag.py`)
- it does this only when it is sure of what it needs, and at most once per quiet period

**It helps** when you leave long sessions idle and come back to them. **It does not help** with short sessions (by default no cold cut is made below 160 000 tokens of context), with sessions you work in without a pause (the cache never expires; only the optional warm cut applies), or while a subagent or background task is running (it waits).

## Install

Needs Claude Code 2.1.330 or newer (`claude --version`; `claude update` if it is older).

```
claude plugin marketplace add Sebastian141592/Token-plugins
claude plugin install dfo-coldcut@dfo-plugins
```

## Turn it on

Installed as it is, Coldcut only **measures**: `modus` is `skygge` (shadow), so it never cuts. To let it cut, set `modus` to `kutt` (cut), either when installing:

```
claude plugin install dfo-coldcut@dfo-plugins --config modus=kutt
```

or later (`claude plugin configure dfo-coldcut@dfo-plugins` alone lists the options and shows which are unset):

```
echo '{"modus":"kutt"}' | claude plugin configure dfo-coldcut@dfo-plugins --values-stdin
```

Restart Claude Code for a change to apply.

## Options

| Key (title) | Values | Default |
|---|---|---|
| `modus` (Mode) | `skygge` shadow: only measures what it would have cut · `kutt` cut: cuts a cold, large, idle session · `av` off: does nothing | `skygge` |
| `varm` (Warm cut) | `av` off · `skygge` measure only · `kutt` cut. A second cut, at the end of a turn, for a session that grows large while you use it. Needs `modus` at `skygge` or `kutt` | `av` |
| `varm_min` (Warm cut: threshold) | tokens, 100 000 to 2 000 000 | 300 000 |
| `slakk` (Cold cut: slack) | minutes after the cache expires, 1 to 10 | 5 |
| `hale` (Cut: tail) | tokens of the newest messages kept word for word, 10 000 to 40 000 | 40 000 |
| `hode` (Cut: head) | tokens of the head kept, 3 000 to 12 000 | 12 000 |
| `kald_min` (Cold cut: minimum context) | tokens the context must reach before a cold cut, 100 000 to 160 000 | 160 000 |
| `stubber` (Cut: stubs) | `paa` on: a large tool result in an older turn of the tail keeps its first 2 000 and last 1 000 characters, with the way back · `av` off | `av` |

A number outside its range counts as the default. A smaller tail or head saves more and keeps less of the conversation word for word. Keep a project from ever being cut by putting an empty file named `.dfo-coldcut-av` in its folder.

## What is stored, where, and how to delete it

- **A ledger** of numbers and fixed words (token counts, times, the reason for each decision), never message text, names or paths. It is in `plugins/data/dfo-coldcut-dfo-plugins/regnskap/` under your Claude config folder, by default `~/.claude/plugins/data/dfo-coldcut-dfo-plugins/regnskap/`. Nothing is stored in your projects.
- **Shortened conversations:** in `kutt` mode Coldcut asks Claude Code to compact the conversation and shows one dim line after a cut. The cut-out part stays in the session's own transcript file.
- **Delete it:** move the `regnskap` folder to the trash. `claude plugin uninstall dfo-coldcut@dfo-plugins` removes the plugin's data folder too, unless you add `--keep-data`.

## Limits, and what is not measured

- Whether a shorter conversation changes the quality of Claude's answers is **not measured**. A smaller `hale` or `hode`, a lower `kald_min` and `stubber` are all unmeasured in that respect.
- How much it saves in real use is not measured. In a lab run (synthetic sessions, Haiku), the first request after a resume went from 165 861 to 23 038 tokens.
- It relies on the transcript format, which Claude Code does not document. It is assumed stable (checked against 2.1.330). Where Claude Code lacks what it needs, it stays off.
- Cuts that fail or are not certain are skipped, and the conversation stays as it is.

More detail (the rules, the ledger rows, the numbers in the code): [docs/TECHNICAL.md](docs/TECHNICAL.md).

## Uninstall

```
claude plugin uninstall dfo-coldcut@dfo-plugins
```

## License

Copyright (c) 2026 Sebastian Swahn. Licensed under [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/legalcode): use and share unchanged copies with credit; no warranty, and no liability. See [LICENSE](LICENSE).
