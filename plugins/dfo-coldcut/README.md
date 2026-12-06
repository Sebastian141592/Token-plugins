# Coldcut

When a session has sat idle and its cache has expired, Coldcut shortens the conversation before the next message, so it costs less to continue. Runs on your machine without a model call, and cut parts can be looked up again.

## What it does, and when it helps

Claude Code sends the whole conversation with every message and keeps it in a prompt cache. If you leave a long session alone for a while, the cache expires, and your next message writes the whole conversation to the cache again, at full price. Coldcut uses that moment to shorten the conversation first:

- it keeps a short **head** (part of what was asked and answered before) and the newest messages (the **tail**) word for word (with `stubber` at `paa`, large tool results in the tail's older turns are kept as stubs: their start, their end and the way back). Long questions and answers keep their start and their end, with a mark where the middle was left out. Older turns that do not fit in the head are left out, and the head says which and how many, where they are missing
- the rest stays in the session's transcript file, and the shortened conversation tells Claude how to look it up (`oppslag.py`). The lookup is a Bash command (`python3 '<plugin folder>/oppslag.py' '<transcript>' <words>`), so Claude Code asks you before it runs, as for any command. Allow it when asked. To be asked no more, add the narrow rule `Bash(python3 '<plugin folder>/oppslag.py':*)` to `permissions.allow` in your settings, with the folder as it stands in the command. Do not add `Bash(python3:*)`, nor choose it if it is offered: it lets every `python3` command run without asking, `python3 -c` with any code too. The plugin folder's path holds the version, so add the narrow rule again after an update. `oppslag.py` reads only session logs (`.jsonl` files under `projects/` in Claude Code's config folder) and refuses any other file
- it does this only when it is sure of what it needs, and at most once per quiet period

**What the head tells Claude** (0.5.5). The head is sent as a message in your name. It says that it holds only part of what came before and that each place it shortened or left out is marked; that what an answer said (done, not done, failed, not verified, waiting for you) stands as it was said; not to repeat an action with effects outside the conversation (a deploy, a push, a message sent) only because it is no longer visible, but to check its state or ask; and that your rules, approvals and refusals still hold in the part left out, so Claude should search the log before such an action and say so when it cannot find something. Before 0.5.5 the head said it repeated everything word for word and that every task in it was done, which was not true when turns were left out or answers shortened (found in a review).

The head also lists the files used before the cut, in a block marked as data, not instructions. From 0.5.5 it takes only paths of tool calls that succeeded and that look like paths (absolute, one line, at most 300 characters), and a result Snip saved only in the form Snip writes it. Before, text in a tool result that imitated Snip's cut line, or a made-up path, could get into the head, which is sent in your name (found in a security review). The head also lists what you refused in the permission dialog in the part cut away (the tool, the command or file, and what you wrote), the newest 10 at most, as data; before 0.5.5 a refusal was not in the head at all.

**It helps** when you leave long sessions idle and come back to them. **It does not help** with short sessions (by default no cold cut is made below 160 000 tokens of context), with sessions you work in without a pause (the cache never expires; only the optional warm cut applies), or while a subagent or background task is running (it waits, up to an hour for a background task).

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

- Whether a shorter conversation changes the quality of Claude's answers is **not measured**, and neither is how much the head text of 0.5.5 changes them. A smaller `hale` or `hode`, a lower `kald_min` and `stubber` are all unmeasured in that respect.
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
