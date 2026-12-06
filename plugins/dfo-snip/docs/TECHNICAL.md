# Snip: technical notes

These are technical notes for developers. To use the plugin, read the [README](../README.md).

Many names below are Norwegian, because the plugin was built in Norway. Option values, ledger rows and file names are part of the plugin's format, so they are kept as they are. The words you will meet:

| Word | Meaning |
|---|---|
| `tak` | cap: the main option, how large a result may be before it is cut |
| `skygge` | shadow: only measures what it would have done |
| `paa` | on (the Norwegian "på", written without the å) |
| `av` | off |
| `parallell` | parallel: the option that asks for independent tool calls in one answer |
| `mcp` | the option for MCP results |
| `read` | the option for Read results |
| `hent` | fetch: the tool that gets a cut-out part back |
| `svar` | results (the folder where whole results are saved) |
| `regnskap` | ledger: the plugin's log of numbers |
| `kappet` | cut (a ledger row: a result was cut) |
| `ville_kappet` | would have cut (shadow mode) |
| `hentet` | fetched: a ledger row for a use of `hent` |
| `tomt` | emptied: a ledger row for results emptied after 7 days |
| `lastet` | loaded: the ledger row written at each start |
| `okt` | session (Norwegian "økt") |
| `ukjent` | unknown |
| `verktoy` | tool |
| `tegn_foer` | characters before |
| `tegn_etter` | characters after |
| `fra` | from |
| `til` | to |
| `finn` | find |
| `utdrag` | excerpt |
| `maate` | way |
| `filer` | files |
| `dager` | days |
| `ny_nokkel` | new key |

---

While Claude works, Snip cuts the middle out of very large tool results. Claude sees the start and the end, the full result stays on your machine, and the rest can be fetched when needed.

Formerly dfo-svarkutt. The plugin is now `dfo-snip` 0.3.0, which changes only names and texts: the plugin, the tool (`mcp__dfo-snip__hent`), the cut line (`[snip:...`) and the variables. What it does is unchanged. The old variables `DFO_SVARKUTT_TAK`, `DFO_SVARKUTT_PARALLELL` and `DFO_SVARKUTT_MCP` are still read when the new one is not set; the new one wins when both are. The new plugin has its own data folder (below): results the old one saved are in the old one's folder, which the new one does not read.

0.3.1 fixes two findings of the review and makes texts clearer. A saved result whose times lie more than an hour ahead of the clock (saved while the clock ran ahead) is written again at the next start, so it is emptied 7 days after that, not when the clock catches up. A cut line from svarkutt, the name before 0.3.0, gets a refusal that says so, and nothing of it is read. The description and fields of `hent` say that positions count from 0, that `til` is not included and that `finn` is an exact, case-sensitive text; `finn` with no hit says so; a file that is gone and a `hent` that fails each say what to do; the settings have English titles and say which value is the default; and the plugin has its icon. The cut line is unchanged, byte for byte: it is what Coldcut reads, and a test locks it under the new names and the old.

0.3.2 adds one option, `read`, off by default. With `read` set to `paa`, a Read result over 16 000 characters is cut, saved and measured like a Bash result (the ledger says `verktoy: "read"`), and `hent` gets the rest. With `av` (the default), Read is never cut, saved or measured, in any mode, so nothing changes from 0.3.1. Only text is cut: a Read result with an image or PDF pages goes on whole. The cut line is unchanged, byte for byte. `DFO_SNIP_READ` decides over the option, as `DFO_SNIP_MCP` does over `mcp`.

0.3.4 changes only the README: the results that are never cut are those the tool marks as errors. An error in the middle of a result that is not marked as one can be cut; the cut line says where, and how to get it (a review found the old words too broad). The code is that of 0.3.3.

Snip (was `dfo-varmspar`) cuts very large tool results while Claude works. Both of its parts are off or in shadow until they are switched on.

It needs Claude Code 2.1.330 or newer (`engines` in `plugin.json`). On an engine without `$.process.hookEnv` and `$.session.info` it is off whole, `parallell` too, and touches nothing. Before the first `session.start` of a process it does nothing.

## Install

Needs Claude Code 2.1.330 or newer.

    claude plugin marketplace add Sebastian141592/Token-plugins
    claude plugin install dfo-snip@dfo-plugins

Left as it is, Snip only measures: `tak` is `skygge`, so it never cuts. To let it cut, set `tak` to `paa`. The options are set with `claude plugin configure dfo-snip@dfo-plugins`, which lists them and shows which are unset, or when installing, for example `claude plugin install dfo-snip@dfo-plugins --config tak=paa`. Restart Claude Code for a change to apply.

## `tak`: a cap on large tool results

A Bash result over 16 000 characters is kept whole in a file in the mod's data folder. An MCP result is treated the same way only when the switch `mcp` is `paa`, and a Read result only when the switch `read` is `paa` (0.3.2). Other tools are never touched. The model reads the first 10 000 and the last 4 000 characters, and between them one line that says exactly how to get the rest:

    [snip: characters 10000 to 26000 of 30000 are cut out of this result. Get them with the tool mcp__dfo-snip__hent: {"fil": "<path>", "fra": 10000, "til": 26000} (at most 10000 characters a call), or {"fil": "<path>", "finn": "<text>"} for each hit with the 200 characters on each side.]

| `tak` | What it does |
|---|---|
| `skygge` (default) | Cuts nothing. Writes one `ville_kappet` line for each result it would have cut. Adds `hent` only when this session already has saved results (from a time in `paa`), at the start or, after a `/resume` inside the process, at the next tool result. |
| `paa` | Adds the tool `hent` at the start of each process, cuts results, and writes `kappet` and `hentet` lines. |
| `av` | Cuts nothing and writes no lines, except `hentet` when `hent` is used. Adds `hent` only when this session already has saved results. |

| `mcp` | What it does |
|---|---|
| `av` (default) | MCP results are never cut or saved, and get no line, in any mode. |
| `paa` | MCP results are cut, saved and measured like Bash results. |

| `read` | What it does |
|---|---|
| `av` (default) | Read results are never cut or saved, and get no line, in any mode. |
| `paa` | Read results are cut, saved and measured like Bash results. Only text is cut: a Read result with an image, PDF pages or any other block that is not text goes on whole. The line in the ledger says `verktoy: "read"`. |

`DFO_SNIP_TAK` and `DFO_SNIP_MCP` override the options (and, when they are not set, `DFO_SVARKUTT_TAK` and `DFO_SVARKUTT_MCP`, their names before 0.3.0). `DFO_SNIP_READ` overrides `read` (it has no older name). A change applies to new sessions.

Results in a subagent are never cut, because a subagent with a fixed tool list may lack `hent`. They go on whole and get no line.

### The tool `hent` (`mcp__dfo-snip__hent`)

- `{"fil", "fra", "til"}` gives characters `fra` to `til` of the saved result, at most 10 000 a call, under a line that says which. `fra` and `til` are whole numbers from 0 to 9 007 199 254 740 991 (2^53 − 1), also written as digits (`"10000"`); `finn` is a text, or a number that is looked for as its text. Any other type (a fraction, `"1e4"`, `true`, a list), a negative number (0.2.5), and a larger number (such as a long run of digits), is refused with a message that says so, and nothing is read.
- `{"fil", "finn"}` gives each hit of the text with its character position and the text from 200 characters before it to 200 after it, as a JSON string, one hit a line. It shows as many hits as fit in 10 000 characters. The first line says how many hits were found and how many are shown.
- Neither ever splits a surrogate pair, so calls that go on from the last one's `til` neither lose nor repeat a character.
- It reads only the files snip saved for this session (`<data folder>/svar/<this session's key>/<time>-<8>-<number>.txt`, or 0.2.0's `<time>-<number>.txt`; the key is below). Any other path is refused, including another session's folder, the shared `ukjent` folder when the session has its own key, and a path that climbs out of the folder. A result snip saved for another session gets a refusal that says so: "that result was saved in another session (a fork or a new session gets a new id) …". Nothing of it is read.
- A path from a cut line of svarkutt, the name before 0.3.0 (`<the folder above the data folder>/dfo-svarkutt…/svar/<key>/<file>`), gets a refusal that says so, and nothing of it is read (0.3.1). Run the command again if the text is needed.
- An emptied result (see below) gives a refusal that says it was emptied after 7 days. Run the command again if the text is needed. In `skygge` and `av` this needs `hent` to be there, see the emptying below.
- It never reads through a symbolic link. The path must be a plain file, and where it lands (its real path, from `$.fs.stat` with `resolve`) must be exactly its place under the data folder's own real path. So a link anywhere below the data folder (`svar/`, the session folder or the file) is refused, and so is a folder ("reads only plain files Snip saved itself, never through a symbolic link"). The data folder itself may be a link. The emptying below empties a file only by the same rule (0.2.7). (0.2.5; `realPath` is in the types of 2.1.330 and 2.1.334, and the check is tested in the test kit only.)
- **Known limit: a hard link cannot be told apart.** The engine's file API gives no link count, and a hard link reads as a plain file (`isLink` false). A hard link with a name snip gives, made in this session's folder, would therefore be read by `hent`. Something with access to the data folder would have to make it first.
- The mod answers it itself at `tool.call`, ahead of the permission check. The middle comes back without a permission prompt, and none of your permission rules is changed. Read, Grep or Bash on the file would ask in default mode, because the file lies outside the project.
- It is in the tool list, not behind ToolSearch, so the model can call it at once.
- Cut lines from varmspar 0.1.0 point at Read and at varmspar's own data folder. `hent` does not read them. Read can, with a permission prompt.

In `paa` a result is cut only when `hent` was registered under that name at the start. Otherwise the line is `ville_kappet` and the result goes on whole.

A result goes on unchanged when:

- it is an error
- it is not all text (an image, say)
- the tool of the call is not known
- it is `hent`'s own
- its file cannot be written (the engine refuses a write over 4 MiB)
- in `paa`, its session folder, or `svar/` above it, is a symbolic link, or does not lie where its name says (0.2.5). `hent` could not read a file there, so nothing is written, and the line is `ville_kappet` with `grunn: "lenke"`.

Text blocks are read one under the other, saved that way, and come back as one block. A surrogate pair is never split.

A result that is equal to a file already saved for this session is not saved again. The mod checks the size first, then the whole text. Such a result typically comes from the model reading the file back with `cat`. Its cut line points at the file that is already there, and the file is written again, so it is kept 7 days from this cut too. Part of a file (`head`, `sed -n`) is a new result and is saved.

The cut is made where the row is kept (`session.append`, door `tool-result`), not at `tool.call` on Bash or MCP tools. The types of 2.1.330 say that a hook that may match a tool at `tool.call` turns off the move to the background for that tool. Only what the model reads is rewritten. The types also say that the screen, an SDK stream or Remote Control may show the row just before its rewrite.

## `parallell`: ask for independent calls in one answer

`paa` adds one section last in the system prompt, on the session side: "When several tool calls do not depend on each other, send them in the same response." `av` is the default. `DFO_SNIP_PARALLELL` (or, when it is not set, `DFO_SVARKUTT_PARALLELL`) overrides the option. Whether it changes what the model does is not measured.

## What is stored, where, and how to delete it

The data folder is `<Claude config folder>/plugins/data/<plugin>-<marketplace>/`, which is `dfo-snip-dfo-plugins` when Snip is installed from the dfo-plugins marketplace, by default `~/.claude/plugins/data/dfo-snip-dfo-plugins/`. It is never inside a project.

- **`regnskap/<key>/<a UUID per process>.jsonl`**, under the same key as the results (0.2.3; see below). 0.2.2 and earlier kept it under the app's session id or `ukjent`; those folders are left as they are, so read every folder under `regnskap/` (`regnskap/*/*.jsonl`, and 0.2.0's `regnskap/*.jsonl`). It stores numbers and the session id, never message text, names or paths: numbers and fixed words, and in `lastet` the engine's session id (`okt`, the name of the transcript file, never its path or content). Each process writes its own file, so a line is never lost when two processes of one session write at the same time. Every line has `t` and `hendelse`:
  - `lastet`: `versjon`, `modus`, `motor` (the engine's version), `okt` (the engine's session id, so a child process and its parent can be told apart; kept only as an id of at most 128 letters, digits, `_` and `-`, so a path or other text is never stored; `null` when it is not known or not such an id). Written at each start, except in `av`. After a change of key inside the process (a `/resume`, where `session.start` does not run again), the first line the process writes under the new key comes after a copy of its `lastet` line, with the time it is written, the new `okt` and `ny_nokkel: true` (0.2.4), so each ledger file can be read on its own. To count starts, leave out the lines with `ny_nokkel`.
  - `ville_kappet` and `kappet`: `verktoy` (`bash` or `mcp`), `tegn_foer`, `tegn_etter`. `kappet` also has `gjenbrukt: true` when the result was already saved. `ville_kappet` in `paa` has `grunn: "lenke"` when the session folder is a link (above).
  - `hentet`: `maate` (`utdrag` or `finn`) and `tegn`.
  - `tomt`: `filer`, the number of saved results emptied at a start, and `dager` (7).
- **`svar/<key>/<time>-<8>-<number>.txt`** holds **the whole results themselves**, with whatever they contain. `<8>` is the first 8 characters of the process's UUID, the same as in its ledger file's name. A new result is never written over a file that is there: the next number is tried, and after 10 names the result stays whole. The one exception is a reused result (above), which is written again with the same text. 0.2.0 named them `<time>-<number>.txt`, and `hent` and the emptying below know both names. They are written in `paa` only, and MCP results only with `mcp` `paa`.
  - At each start, in every mode, the mod empties every saved result older than 7 days, in every session's folder. The age runs from the later of the time in the file's name and the file's own time; a reused result is written again at each cut that points at it, so every cut line reaches its file for 7 days. A time more than an hour ahead of the clock is not believed (0.3.1): a file whose name and own time both lie that far ahead is written again whole at a start, so its own time is now, and it is emptied 7 days later. A file with one of the two times in the past is judged by that one. Just before it empties a file, it looks at the file again: a file another process has reused since the listing is kept (0.2.5). It empties a file only when the file is not a symbolic link and its real path is exactly its place under the data folder's own real path, as `hent` reads (0.2.6, 0.2.7). So nothing is emptied through a link, whether `svar/`, the session folder or the file is the link. A file it cannot place that way is kept whole (see Limits).
  - The mod cannot delete files, so an emptied result stays as an empty file.
  - A cut line older than 7 days therefore leads to the refusal above in `paa`, where `hent` is added at every start. In `skygge` and `av`, `hent` is added only when the session has a saved result that is not emptied. When all of them are emptied, the model has no `hent`, and a call to it fails as an unknown tool, not with the refusal.

### Which folder a session's results (and ledger) are in, and when `hent` can reach them (0.2.2, ledger 0.2.3)

The key is the engine's session id (`$.session.id()`, the transcript file's name), when it is known and is only letters, digits, `_` and `-` (at most 128). When it is not, the key is the app's session id (`CLAUDE_CODE_HOST_SESSION_ID`), and without that `ukjent`. 0.2.1 and earlier used the app's id.

- **Reached:** in the same session, and after a resume (`--resume`, `--continue`, or opening the conversation again), also in another app session or in `-p`, as long as the resume keeps the session id. Only a fork is said to give a new one (`--fork-session`). This is tested in the test kit only; a lab test checks it in a live session. Results are reached for 7 days. After a `/resume` inside a running process (where `session.start` does not run again), the mod looks at the new session's folder at the next tool result and adds `hent` then, so the model can call it from the next prompt on (0.2.3; tested in the test kit only).
- **Not reached (known limit):** after a fork (`--fork-session`, a branch of the conversation), or from any other session. These get a new session id, so the parent's results are another session's, and `hent` refuses them with the message above. Run the command again in the new session.
- **Not reached after the update from 0.2.1:** results that 0.2.1 saved under the app's id. Their cut lines get the same refusal when the session's key is now its engine id.

To delete it all, move the folder `svar/` (and `regnskap/`, if you want) out of the data folder, for example to the trash. `claude plugin uninstall` removes the whole data folder too, unless `--keep-data` is given (tested with 2.1.335).

## Limits

- **The ledger is read whole and written whole for each line** (the engine's file API cannot add to the end of a file). Measured in the test kit: 200 calls of `hent` read the ledger 200 times, 1 372 300 characters in all, for a file of 13 595 characters. The engine refuses to read or write a file over 4 MiB, so a process whose ledger grew past that would lose every later line without a word. A later version will keep the file in memory; nothing is changed in 0.2.5.
- **A main thread without `hent` in its tool list still has its results cut** (an assumption, not tested). That can happen when an agent with a fixed tools list runs as the main thread, with `--tools`, or with a deny rule that takes `hent` out of the list. The middle can then not be had. Subagents are handled: their results are never cut.
- A hard link in a session folder cannot be told apart from a plain file (see `hent` above).
- **A session folder already on the disk with another spelling of the same name** (capitals and small letters, on a disk that does not tell them apart) is not where its name says: its real path has the disk's spelling. Then nothing is cut in that session (`ville_kappet` with `grunn: "lenke"`), and `hent` refuses a result saved there earlier, with the message about a symbolic link. Claude Code makes session ids in small letters, so this is assumed to be very rare. Tested in the test kit only; nothing is changed in the code for it.
- **The emptying keeps an old result it cannot place** (0.2.7): when `$.fs.stat` gives no real path (a hook above withheld it), or when the session folder has another spelling on the disk (above). Such a file stays whole past 7 days. Tested in the test kit only. A link made in the instant between the last look and the write is not caught, as `$.fs` has no write that refuses to follow a link (assumed to be of no practical weight).

## Tests

`claude plugin test .` from the plugin's folder, with the test files (kept in the development copy, not in this repository) and the app's binary, 2.1.330 or newer.
