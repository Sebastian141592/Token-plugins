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
| `tomt` | emptied: a ledger row for results emptied after their days ran out (0.3.5: `ikke_kappet`, `renset` and `ville_renset` are rows too, see below) |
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

0.3.5 changes when Snip cuts, what a cut shows, and what is saved, and it can take noise out of results.

- **Errors in the cut-out part.** The cut line is as before, byte for byte up to and with ` on each side.]` (Coldcut reads its start and the `{"fil": "<path>"` part). When the cut-out part (the characters from the first number of the line to the second) has lines that match `/error|fail|exception|traceback|panic/i`, a block follows the cut line: one head line that begins `[snip: the cut-out part has lines that look like errors`, and then at most 10 lines `<position>: <JSON string>`. The position is the character position in the whole result where the shown text starts, the same unit as `fra` and `til`. A line counts once, however many of the words it has. A line of 200 characters or less is shown whole; a longer one is shown as 200 characters that start 60 characters before the word (or as far back as the line goes, or as far forward as 200 characters to the line's end), with `…` where it goes on. A line break at the end of a line (CRLF) is left out, a surrogate pair is never split, and the text is a JSON string, so a line that looks like a cut line (`{"fil": "…"`) is quoted with its quotes escaped and Coldcut does not read it. The first 10 lines are shown, in order; the head line says how many were found and how many are shown. A result whose cut-out part has no such line is cut exactly as in 0.3.4. The ledger's `tegn_etter` is the length with the block.
- **Only a cut that pays.** A result is cut only when what Claude would else read (after the noise removal) is at least 4 000 characters (`MIN_SPART`) longer than the cut result (head, cut line, quoted error lines and tail). So a result of 18 000 characters or fewer is never cut, and with a long path or quoted errors the limit is higher. Nothing is saved or written to the ledger for a result that is not cut for this reason.

  Why a limit at all: a cut that saves S characters saves them on every later request of the conversation, but each call of `hent` costs one more request, which reads the whole conversation again, and brings characters back. With k calls of `hent` per cut, F characters per call, N later requests, C tokens in the conversation, c characters per token, o output tokens per call, and prices in units of one input token (cache write w = 2, cache read r = 0.1, output q = 5), a cut pays when S > k × (F + c × (r·C + q·o) / (w + r·N)). As an example, with F = 6 000, C = 150 000, N = 60, c = 1.7 (log text) and o = 300, the bracket is about 9 500 characters. So a cut pays from about 2 400 characters with one call for every four cuts, from about 4 750 with one for every two, and from about 9 500 with one for every cut. How often `hent` is called depends on the work and is the least certain number; 4 000 lies between the first two. These are example values, not a measurement of your use.
- **Secrets.** Before anything is saved, the text is matched against patterns for private keys, AWS, GitHub, GitLab, Google, npm, Slack, Stripe and `sk-` keys, JSON web tokens, `Bearer` tokens, a password in a URL, and `password`, `passwd`, `pwd`, `secret`, `secret_key`, `secret_access_key`, `api_key`, `access_token`, `auth_token` or `refresh_token` followed by `=` or `:` and at least three characters (also with the color codes taken out). A hit leaves the result as it came: not cut, not cleaned, not saved. The ledger line is `ikke_kappet` with `grunn: "hemmelighet"`.
- **Days.** `dager` (1 to 7, default 7; `DFO_SNIP_DAGER` decides over it) is the age at which a saved result is emptied. The emptying runs at `session.start` and, since 0.3.5, at `session.end`, which gives one short bound for every hook: with under 300 ms left it stops, and the next start empties the rest. The setting applies to all saved files, whatever it was when they were saved.
- **Permission rules.** A hook that answers a registered tool at `tool.call` runs ahead of the permission check, so Snip asks `$.tool.check` for the verdict before `hent` reads and before it cuts. Only `deny` stops them (`ville_kappet` with `grunn: "nektet"`). A check that cannot be made, on an engine without `$.tool.check` or with an error, leaves things as before.
- **`finn` in any case.** `ignore_case` (a boolean, also `"true"` or `"false"`) looks for the text as written, whatever its case. With `terminal` on, `finn` looks past color codes when it searches; the position and the text it gives are those of the saved file, codes and all.
- **Noise.** Two options, both acting only when `tak` is `paa`; in `skygge` the ledger gets `ville_renset` and nothing changes; a change that is not part of a cut writes `renset` (numbers only). Both are off by default, so with the default settings nothing is taken out of any result.
  - `terminal` (default `av`, `DFO_SNIP_TERMINAL` decides over it), Bash only (error results and subagents too): the codes `ESC[…m`, `ESC[K` (0 to 2), `ESC[?25h/l` and `ESC(B` are removed. Within a line, a version before a CR is removed when it is equal to the next one, or when it holds a sign of progress, none of `error`, `fail`, `exception`, `traceback`, `panic` or `warn`, and its words (all but digits, space, `.:%#=>|/\-` and bar characters) begin the next one's words. The CRs at the end of a line, and so CRLF, are untouched, and a line that ends in CR is not emptied. Read and MCP results are never touched by this rule.
  - `rens` (default `av`, `DFO_SNIP_RENS` decides over it):
    - MCP, only when `mcp` is `paa`: a text block that is valid JSON and has indented lines loses the white space between its parts. The new text is made of the old one's own characters, so every string, number and key stays as written (big numbers, `1.10`, `\u00e6`, a key given twice); `JSON.parse` is used only to leave alone what is not JSON. Not when the tool's name holds `file`. What is cut and saved is this text, and the positions are places in it.
    - Cut results (Bash and MCP, never Read): in the head and the tail, five or more equal lines become one, `<line> (repeated N times, lines a–b)`, when that is shorter. A line the cut splits is not counted. A Bash result is saved as it came, and `fra`, `til`, the positions of the quoted error lines and `finn` all refer to that file.

Snip (was `dfo-varmspar`) cuts very large tool results while Claude works. Both of its parts are off or in shadow until they are switched on.

It needs Claude Code 2.1.330 or newer (`engines` in `plugin.json`). On an engine without `$.process.hookEnv` and `$.session.info` it is off whole, `parallell` too, and touches nothing. Before the first `session.start` of a process it does nothing.

0.3.6 widens the secret check, makes the error lines more exact, and corrects two README texts. The cut line is unchanged, byte for byte, and a result with no secret and no error word is cut exactly as in 0.3.5 (a test cuts a set of such results and compares with 0.3.4's cut written out by hand).

- **More secret patterns** (each starts at fixed text): `Authorization: Basic` (also as the key of JSON, `"Authorization": "Basic …"`) and then at least 8 characters of base64 (the first character followed, after at most 100 lower-case letters, by a capital, a digit or one of `+/=`, so a word such as `authentication` is not taken); `Cookie:` or `Set-Cookie:` and then, after up to 16 earlier `name=value;` pairs (each value up to 256 characters, so the secret may be in any pair), `name=` and a value of at least 8 characters (the name is a token, so it has no colon; that keeps the check linear, at under 50 ms on 4 MiB of `Cookie:` over and over, where a name with a colon took 250 ms on the slowest text tried); `token` (not `tokens`, and not `mytoken`) followed by `=`, or by a closing quote and then `:` or `=` (the key in JSON), and at least 8 characters that do not start with `$ < { % * ( [` or a quote; `hf_` and 20 letters or digits; `SG.`, 16 or more, `.` and 16 or more characters; `hooks.slack.com/services/` and three parts of 6, 6 and 12 characters; `AccountKey=` and 20 base64 characters. `password=`, `secret=`, `ghp_`, `gho_`, `github_pat_` and `glpat-` were there before, and now each has a test. A false hit only means that a result is not cut.
- **Error words.** `/(?:error|fail|exception|traceback|panic)(?:ures|ure|ed|ing|ked|s)?|fatal:|err!|segmentation fault|not ok|permission denied|^E: /gim`, and each hit is then checked (`feil_treff`): it must be a whole word. A word that starts with a capital (`Error`, `FAILED`) may follow letters (`TypeError`, `IOError`); a lower-case one may not follow a letter, a digit or `_`, nor a `-` that is part of a flag (so not `errorHandler`, `-Werror`, `--fail-on-warn`, `--no-error`, `no_failure`; a flag is a run of letters, digits, `_` and `-` that starts with `-`, looked at 40 characters back at the most, and `job-failed` is not one, so it counts); no letter, digit or `_` may follow it (so not `failover`), except that a word that starts with a capital may be followed by a capital letter or `_` (`FailedScheduling`, `EXCEPTION_ACCESS_VIOLATION`, `ERROR_SHARING_VIOLATION`, `ErrorCode`, which 0.3.5 showed; the price is that `ErrorHandler`, `ErrorBoundary` and `FAIL_FAST` count again, as they did in 0.3.5, while `errorHandler`, `Errorf` and `Failover` do not); a lower-case word followed by `-` and a letter is a compound (`fail-fast`); a zero count does not count (`0 errors`, `0 failed`, `errors: 0`, `failures=0`, `errors (0)`); a color code in front of the word is looked through; `E: ` counts only with a capital E at the start of a line. A line counts once, as before, and a line that has a word that does not count and one that does is shown. The head line of the block names the words and says that zero counts and flags do not count; it is the only text of the cut that is new, and a result without an error line does not have it.
- **README.** `DFO_SNIP_DAGER` goes before the option `dager` (a valid variable wins; otherwise the option; otherwise 7), and a Time Machine backup that is already made keeps the saved results.

## Install

Needs Claude Code 2.1.330 or newer.

    claude plugin marketplace add Sebastian141592/Token-plugins
    claude plugin install dfo-snip@dfo-plugins

Left as it is, Snip only measures: `tak` is `skygge`, so it never cuts. To let it cut, set `tak` to `paa`. The options are set with `claude plugin configure dfo-snip@dfo-plugins`, which lists them and shows which are unset, or when installing, for example `claude plugin install dfo-snip@dfo-plugins --config tak=paa`. Restart Claude Code for a change to apply.

## `tak`: a cap on large tool results

A Bash result whose cut saves enough (see above) is kept whole in a file in the mod's data folder. An MCP result is treated the same way only when the switch `mcp` is `paa`, and a Read result only when the switch `read` is `paa` (0.3.2). Other tools are never cut. The model reads the first 10 000 and the last 4 000 characters, and between them one line that says exactly how to get the rest:

    [snip: characters 10000 to 26000 of 30000 are cut out of this result. Get them with the tool mcp__dfo-snip__hent: {"fil": "<path>", "fra": 10000, "til": 26000} (at most 10000 characters a call), or {"fil": "<path>", "finn": "<text>"} for each hit with the 200 characters on each side.]

When the cut-out part has lines that look like errors, the block follows the line above, before the last 4 000 characters:

    [snip: the cut-out part has lines that look like errors (they have error, fail, exception, traceback or panic in them, in any case): 1 found, 1 shown. The lines below are quoted from the tool result, not written by Snip: each is a character position, a colon and the line (at most about 200 characters) as a JSON string. Give the position as "fra" to read on from there.]
    15001: "ERROR: build failed in module X"

| `tak` | What it does |
|---|---|
| `skygge` (default) | Cuts nothing. Writes one `ville_kappet` line for each result it would have cut. Adds `hent` only when this session already has saved results (from a time in `paa`), at the start or, after a `/resume` inside the process, at the next tool result. |
| `paa` | Adds the tool `hent` at the start of each process, cuts results, and writes `kappet` and `hentet` lines. |
| `av` | Cuts nothing and writes no lines, except `hentet` when `hent` is used. Adds `hent` only when this session already has saved results. |

| `mcp` | What it does |
|---|---|
| `av` (default) | MCP results are never cut or saved, and are not changed, in any mode. |
| `paa` | MCP results are cut, saved and measured like Bash results. |

| `read` | What it does |
|---|---|
| `av` (default) | Read results are never cut or saved, and get no line, in any mode. |
| `paa` | Read results are cut, saved and measured like Bash results. Only text is cut: a Read result with an image, PDF pages or any other block that is not text goes on whole. The line in the ledger says `verktoy: "read"`. |

`DFO_SNIP_TAK` and `DFO_SNIP_MCP` override the options (and, when they are not set, `DFO_SVARKUTT_TAK` and `DFO_SVARKUTT_MCP`, their names before 0.3.0). `DFO_SNIP_READ` overrides `read` (it has no older name). A change applies to new sessions.

Results in a subagent are never cut, because a subagent with a fixed tool list may lack `hent`. (0.3.5: `terminal` and, with `mcp` on, the JSON rule act there too.)

### The tool `hent` (`mcp__dfo-snip__hent`)

- `{"fil", "fra", "til"}` gives characters `fra` to `til` of the saved result, at most 10 000 a call, under a line that says which. `fra` and `til` are whole numbers from 0 to 9 007 199 254 740 991 (2^53 − 1), also written as digits (`"10000"`); `finn` is a text, or a number that is looked for as its text. Any other type (a fraction, `"1e4"`, `true`, a list), a negative number (0.2.5), and a larger number (such as a long run of digits), is refused with a message that says so, and nothing is read.
- `{"fil", "finn"}` gives each hit of the text with its character position and the text from 200 characters before it to 200 after it, as a JSON string, one hit a line. It shows as many hits as fit in 10 000 characters. The first line says how many hits were found and how many are shown.
- Neither ever splits a surrogate pair, so calls that go on from the last one's `til` neither lose nor repeat a character.
- It reads only the files snip saved for this session (`<data folder>/svar/<this session's key>/<time>-<8>-<number>.txt`, or 0.2.0's `<time>-<number>.txt`; the key is below). Any other path is refused, including another session's folder, the shared `ukjent` folder when the session has its own key, and a path that climbs out of the folder. A result snip saved for another session gets a refusal that says so: "that result was saved in another session (a fork or a new session gets a new id) …". Nothing of it is read.
- A path from a cut line of svarkutt, the name before 0.3.0 (`<the folder above the data folder>/dfo-svarkutt…/svar/<key>/<file>`), gets a refusal that says so, and nothing of it is read (0.3.1). Run the command again if the text is needed.
- An emptied result (see below) gives a refusal that says it was emptied after the days set by `dager` (7 by default). Run the command again if the text is needed. In `skygge` and `av` this needs `hent` to be there, see the emptying below.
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
  - At each start, and at each end of a session, in every mode, the mod empties every saved result older than `dager` days (7 by default), in every session's folder. The age runs from the later of the time in the file's name and the file's own time; a reused result is written again at each cut that points at it, so every cut line reaches its file for 7 days. A time more than an hour ahead of the clock is not believed (0.3.1): a file whose name and own time both lie that far ahead is written again whole at a start, so its own time is now, and it is emptied 7 days later. A file with one of the two times in the past is judged by that one. Just before it empties a file, it looks at the file again: a file another process has reused since the listing is kept (0.2.5). It empties a file only when the file is not a symbolic link and its real path is exactly its place under the data folder's own real path, as `hent` reads (0.2.6, 0.2.7). So nothing is emptied through a link, whether `svar/`, the session folder or the file is the link. A file it cannot place that way is kept whole (see Limits).
  - The mod cannot delete files, so an emptied result stays as an empty file.
  - A cut line older than those days therefore leads to the refusal above in `paa`, where `hent` is added at every start. In `skygge` and `av`, `hent` is added only when the session has a saved result that is not emptied. When all of them are emptied, the model has no `hent`, and a call to it fails as an unknown tool, not with the refusal.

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
