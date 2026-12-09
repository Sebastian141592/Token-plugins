// snip (T15, was varmspar): two small savings while the model works.
//
// M2, "tak": a Bash or MCP answer over TAK characters whose cut saves at least MIN_SPART is kept whole in a file in this mod's data
// folder, and the model reads its first HODE and last HALE characters and one line that says how
// to get the rest: the mod's own tool `hent` (mcp__dfo-snip__hent), which reads only the
// mod's own files. The mod answers that tool itself at tool.call, ahead of the permission check,
// so the middle comes back without a permission prompt and without any rule of the person's
// being changed. Read is touched only when `read` is paa (0.3.2), and other tools never are. Errors, images and anything that is not
// plain text go on unchanged, and so does every answer whose file cannot be written. In `paa` an
// answer is cut only when the tool was registered at the start of the process.
//
// The cut is made where the row is kept (session.append, door tool-result), not at tool.call on
// Bash or MCP tools: the types say a hook that may match a tool at tool.call turns off the move
// to the background for that tool, and "skygge" must change nothing.
//
// M3, "parallell": one short section last in the system prompt that asks for independent tool
// calls in one answer.
//
// 0.2.1 (T17): the mod is on only after a session.start on an engine that has $.process.hookEnv
// and $.session.info (2.1.330 and newer, as plugin.json's engines says); on an older one it is
// off whole. Its start line names the engine's version.
//
// The ledger holds numbers and fixed words. The saved files hold the answers themselves, so (X3):
// each session.start empties (the mod cannot delete) every saved file older than LEVETID, judged by
// the time in its name; a result equal to a file already saved for the session is pointed at that
// file, not saved again; and MCP results are cut only when the switch `mcp` is `paa` (default `av`).
//
// X5 (T16 T8): each process keeps its own ledger file, named by a UUID, in the folder of the app's session
// (regnskap/<app id|ukjent>/<UUID>.jsonl), so two processes of one session (a window and a lab run started
// from it) never write the same file and no line is lost. A saved result is named <ms>-<the UUID's first 8>-<nr>.txt
// and a new result is never written over a file that is there (a reused one is written again with the same text, R2-1).
// The start line holds the engine's session id (okt), so a child process and its parent can be told apart.
//
// X2b (0.2.2, L0 prøve 8): the saved results are kept under the engine's session id, which a resume keeps, so hent
// finds them after a resume in another app session or in -p; only when that id is not known, under the app's id,
// and else under ukjent. A fork or a new session has a new id, and hent then says the result is another session's.
//
// 0.2.3 (T19, R2 and K-d): a reused result is written again, and a result is emptied 7 days after the later of the
// time in its name and the file's own time, so every cut line reaches its file for 7 days (R2-1). hent takes whole
// numbers written as text, refuses other types (R2-2), and does not follow a symbolic link (R2-5). The cut line
// says what finn gives (R2-3). When the session's key changes inside a process (a /resume), the new folder is looked
// at again (R2-4). The ledger is kept under the same key as the results (K-d); the folders 0.2.2 wrote are left.
//
// 0.2.4 (T19 round 2): hent refuses a position that is not a safe whole number (over 2^53 - 1, or digits that make
// Infinity), with the message for a wrong type, instead of giving the start of the result (N-3). After a change of key
// inside the process, the first line written under the new key comes after a `lastet` line again, marked
// `ny_nokkel: true`, so each ledger file can be read on its own (N-2).
//
// 0.2.5 (T19 round 3): a result is not cut when its session folder, or svar/ above it, does not lie where its spelling
// says (a symbolic link on the way): it is measured as ville_kappet with grunn "lenke", and nothing is written through
// the link (R6-1). hent compares the file's realPath with the data folder's realPath plus the file's place under it, so a
// link anywhere on the way (svar/ too) is refused (R6-4). A negative position is refused (R6-2). The emptying looks at a
// file's time again just before it empties it, so a file another process has just reused is kept (R6-7).
//
// 0.3.1 (T24, Plugin 36): two findings of the review fixed: a time more than an hour ahead of the clock is not believed when results are
// emptied (KS-1), and a cut line from svarkutt gets a refusal that says so (KS-2). Clearer texts the model reads (hent's description and
// fields, finn with no hit, two refusals), the icon, and a test that locks the contract with Coldcut: the cut line and the name of hent,
// new and old (T23 forslag 6). The cut line is unchanged.
//
// 0.3.2 (T28, Plugin 40): the option `read` (av by default, or paa; DFO_SNIP_READ decides over it): with paa a Read result is cut, saved and
// measured like a Bash result (ledger: verktoy "read"); with av Read is never cut, saved or measured, in any mode, as before. Only text is cut,
// as for every tool: a Read result with an image, PDF pages or another block that is not text goes on whole. The cut line is unchanged.
//
// 0.3.5: the cut line quotes error-like lines of the cut-out part; a result is cut only when that saves MIN_SPART characters; a
// result that looks like it holds a secret is never saved; `dager` (1 to 7) and an emptying at session.end; `finn` can ignore
// case; hent and the cut obey a deny verdict ($.tool.check). Noise: with `rens` (off), equal lines in a cut result and, when MCP
// results are on, the indentation of JSON from MCP; with `terminal` (off), color codes and written-over progress lines of Bash.
// The cut line is unchanged, byte for byte.
//
// 0.3.6: more patterns in the secret check (Authorization: Basic, Cookie and Set-Cookie with a value, token=, hf_, SG., a Slack
// webhook, AccountKey=); more words that make a line look like an error (ERR!, fatal:, Segmentation fault, not ok, Permission denied, and E: at
// the start of a line), and a word counts only as a whole word: not inside errorHandler or -Werror, not in a flag like --fail-on-warn, not as a
// zero count like 0 errors or failures: 0. A result with no secret and no error word is cut as in 0.3.5, byte for byte. The cut line is unchanged.
import type { Register } from 'claude-code'

export const VERSJON = '0.3.6'
export const HODE = 10000
export const HALE = 4000
export const MAKS = 10000                    // the most characters one call of `hent` gives
export const VINDU = 200                     // characters shown on each side of a hit
// T35 point 2 (S2): a cut is made only when it saves at least MIN_SPART characters. A cut that saves S characters saves them on
// every later request; each `hent` costs one more request that reads the whole conversation, and brings F characters back. With
// k calls of `hent` per cut it pays when S > k × (F + a share for the extra request). The sum, and why 4 000: docs/TECHNICAL.md,
// "Only a cut that pays".
export const MIN_SPART = 4000
/** T35 point 2: whether a cut is worth it: `uten` characters Claude would else read, `med` with the cut. */
export const lonner_seg = (uten: number, med: number): boolean => uten - med >= MIN_SPART
export const TAK = HODE + HALE + MIN_SPART   // a result of this many characters or fewer is never cut: the cut would save less than MIN_SPART
export const VERKTOY = 'mcp__dfo-snip__hent'
export const PARALLELL = 'When several tool calls do not depend on each other, send them in the same response.'
const LOKAL = /^local_[0-9a-f-]{36}$/
const OKT_ID = /^[0-9A-Za-z_-]{1,128}$/     // X5: okt is an id only (the transcript's name), never a path or other text
// a saved result's name, in the folder of its session: <ms>-<8>-<nr>.txt (X5), or <ms>-<nr>.txt as 0.2.0 named it; the first number is the time it was saved
const EGEN_FIL = /^(\d+)-(?:[0-9a-f]{8}-)?\d+\.txt$/
const FORSOK = 10                            // X5: names tried for one result before it is left whole
export const DAGER = 7                       // X3: how long a saved result is kept
export const LEVETID = DAGER * 24 * 60 * 60 * 1000
export const FRAMTID = 60 * 60 * 1000                // KS-1 (T24): a time more than an hour ahead of the clock is not believed
/**
 * KS-1 (T24): whether a saved result is older than LEVETID at `naa`, from the later of the time in its name and its own time, leaving out a
 * time more than FRAMTID ahead of naa (saved while the clock ran ahead). 'framtid' when both are such times: rydd then writes the file again
 * whole, so its own time is now and its 7 days run from there.
 */
export function utlopt(naa: number, navn: number, egen: number, levetid: number = LEVETID): boolean | 'framtid' {
  const t = [navn, egen].filter(x => x <= naa + FRAMTID)
  return t.length === 0 ? 'framtid' : naa - Math.max(...t) > levetid
}

export const HENT = {
  name: 'hent',
  description: 'Gets text that Snip cut out of a large tool result. Give `fil`, the path in the cut line, and either `fra` and `til` (character positions counted from 0, `til` not included; at most 10000 characters a call) or `finn` (an exact text, case-sensitive unless `ignore_case` is true; gives each hit with its character position and the 200 characters on each side, as many as fit in 10000 characters). Reads only the files Snip saved in this session.',
  inputSchema: {
    type: 'object',
    properties: {
      fil: { type: 'string', description: 'The path in the cut line' },
      fra: { type: 'integer', minimum: 0, description: 'First character position, counted from 0' },
      til: { type: 'integer', minimum: 0, description: 'Character position after the last one wanted' },
      finn: { type: 'string', description: 'An exact text to look for (case-sensitive unless ignore_case), instead of fra and til' },
      ignore_case: { type: 'boolean', description: 'With finn: true finds the text in any case' },
    },
    required: ['fil'],
  },
  isDeferred: false,
} as const

const velg = <T extends string>(lovlige: readonly T[], vanlig: T, ...verdier: unknown[]): T =>
  (verdier.find(v => lovlige.includes(v as T)) as T | undefined) ?? vanlig
/** T35 point 3: how many days saved results are kept, 1 to 7; DFO_SNIP_DAGER decides over the option, and anything else is DAGER. */
export const dager_valg = (env: unknown, valg: unknown): number =>
  Number(velg(['1', '2', '3', '4', '5', '6', '7'] as const, '7', String(env), String(valg)))

// T35 point 1 and T37 B1: the codes of a terminal that only paint or erase (color and style, erase in line, cursor shown
// or hidden, the reset tput sends). Codes that move the cursor or name a link are left as they are.
const FARGE = /\u001b(?:\[[0-9;:]*m|\[[0-2]?K|\[\?25[hl]|\(B)/g
export const uten_farger = (s: string): string => s.replace(FARGE, '')

// T37 B1: a line a progress bar wrote over. A version is dropped only when the next one writes the same words (only numbers
// and the bar differ), it looks like progress (a share, a bar, a time, a count) and it names no failure or warning. So the
// lines of a file with only CR, and CRLF, stay as they are.
const FREMDRIFT = /%|--:--|\d ?\/ ?\d|\d:\d\d|\b\d+ of \d+\b|\.\.\.|\[[=># .-]{3,}|[\u2501\u2578-\u259f\u2800-\u28ff]/
const IKKE_KAST = /error|fail|exception|traceback|panic|warn/i
const skjelett = (x: string) => x.replace(/[\d\s.:%#=>|/\\\-\u2500-\u259f\u2800-\u28ff]+/g, '')
const overskrevet = (gammel: string, ny: string) =>
  gammel === ny || (FREMDRIFT.test(gammel) && !IKKE_KAST.test(gammel) && skjelett(ny).startsWith(skjelett(gammel)))
export function uten_overskrevne(s: string): string {
  if (!s.includes('\r')) return s
  return s.split('\n').map(linje => {
    let n = linje.length
    while (n > 0 && linje[n - 1] === '\r') n--           // CR before the line break is part of the break
    const kropp = linje.slice(0, n)
    if (!kropp.includes('\r')) return linje
    const igjen: [string, string][] = []                 // each version that stays: as written, and as seen
    let tatt = false
    for (const del of kropp.split('\r')) {
      const sett = uten_farger(del)
      if (sett === '') continue
      while (igjen.length > 0 && overskrevet(igjen[igjen.length - 1]![1], sett)) { igjen.pop(); tatt = true }
      igjen.push([del, sett])
    }
    return tatt ? igjen.map(x => x[0]).join('\r') + linje.slice(n) : linje
  }).join('\n')
}
export const rens_bash = (s: string): string => uten_farger(uten_overskrevne(s))

export const LIKE_MIN = 5
/**
 * T37 B2: five or more equal lines in a row become one, when that is shorter. `del` is a part of the saved result that is shown,
 * whose first piece is line `forste` of it; a first or last piece that is only part of a line is left as it is.
 */
export function samle_like(del: string, forste: number, hel_forst: boolean, hel_sist: boolean): string {
  const L = del.split('\n')
  const til = hel_sist ? L.length : L.length - 1
  const ut: string[] = []
  let i = 0
  if (!hel_forst && til > 0) ut.push(L[i++]!)
  while (i < til) {
    let j = i + 1
    while (j < til && L[j] === L[i]) j++
    const cr = L[i]!.endsWith('\r') ? '\r' : ''
    const kort = `${L[i]!.slice(0, L[i]!.length - cr.length)} (repeated ${j - i} times, lines ${forste + i}–${forste + j - 1})${cr}`
    if (j - i >= LIKE_MIN && kort.length < (L[i]!.length + 1) * (j - i) - 1) { ut.push(kort); i = j } else while (i < j) ut.push(L[i++]!)
  }
  while (i < L.length) ut.push(L[i++]!)
  return ut.join('\n')
}
/** How many line breaks s has before `t`. */
function skift_for(s: string, t: number): number {
  let n = 0
  for (let i = s.indexOf('\n'); i >= 0 && i < t; i = s.indexOf('\n', i + 1)) n++
  return n
}

/** T37 B3: JSON with indentation, without the space between its parts. Every string, number and key stays character for character; anything else is given back as it is. */
export function uten_luft(s: string): string {
  if (!/\n[ \t]/.test(s) || !/^\s*[[{]/.test(s)) return s
  try { JSON.parse(s) } catch { return s }
  let ut = ''
  let fra = 0
  let i_streng = false
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    if (i_streng) { if (c === 92) i++; else if (c === 34) i_streng = false }
    else if (c === 34) i_streng = true
    else if (c === 32 || c === 10 || c === 13 || c === 9) { ut += s.slice(fra, i); fra = i + 1 }
  }
  return ut + s.slice(fra)
}

/** The saved text without its codes, and for a place in it the place in the saved text. */
function uten_koder(s: string): [string, (i: number) => number] {
  const hull: [number, number][] = []                    // [place in the text without codes, characters taken out up to there]
  let tatt = 0
  for (const m of s.matchAll(FARGE)) { const her = m.index - tatt; tatt += m[0].length; hull.push([her, tatt]) }
  return [uten_farger(s), i => {
    let a = 0, b = hull.length
    while (a < b) { const m = (a + b) >> 1; if (hull[m]![0] <= i) a = m + 1; else b = m }
    return i + (a === 0 ? 0 : hull[a - 1]![1])
  }]
}

// T35 point 3 (6.2): what looks like a secret. Each pattern starts at fixed text, so a long run of letters costs no more.
// A false hit only means that a result is not cut.
export const HEMMELIG: readonly RegExp[] = [
  /-----BEGIN [A-Z0-9 ]{0,40}PRIVATE KEY/,                                  // PEM, OpenSSH, PGP private keys
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,                                          // AWS access key id
  /\b(?:gh[pousr]_[A-Za-z0-9]{20}|github_pat_[A-Za-z0-9_]{20})/,             // GitHub
  /\bsk-(?=[A-Za-z0-9_-]{0,200}\d)[A-Za-z0-9_-]{16}/,                        // API keys such as OpenAI's and Anthropic's
  /\b[sr]k_live_[A-Za-z0-9]{10}/,                                            // Stripe
  /\bxox[abposr]-[A-Za-z0-9-]{10}/,                                          // Slack
  /\b(?:glpat-[A-Za-z0-9_-]{20}|npm_[A-Za-z0-9]{36}|AIza[0-9A-Za-z_-]{35})/, // GitLab, npm, Google
  /\beyJ[A-Za-z0-9_-]{4,4096}\.eyJ[A-Za-z0-9_-]{4,8192}\.[A-Za-z0-9_-]{4}/,   // a JWT
  /:\/\/[^\s/:@'"]{1,128}:[^\s/@'"]{3,256}@/,                                 // a password in a URL
  /\bBearer\s{1,8}[A-Za-z0-9._~+/-]{20}/,
  // 0.3.6: Basic (the lookahead wants a capital, a digit or one of +/= after the first character, so the word `authentication`
  // does not count), a cookie with a value of 8 or more characters, token= (not tokens=, and not a placeholder such as <x> or $X), Hugging Face,
  // SendGrid, a Slack webhook, Azure. Each starts at fixed text.
  /\b[Aa]uthorization["']?:\s{0,8}["']?[Bb]asic\s{1,8}[A-Za-z0-9+/](?=[a-z]{0,100}[A-Z0-9+/=])[A-Za-z0-9+/=]{7}/,   // also the key of JSON
  /\bCookie:\s{0,8}(?:[^\s=;:]{1,64}=[^\s;:]{0,256};\s{0,8}){0,16}[^\s=;:]{1,64}=[^\s;]{8}/i,                                // also inside Set-Cookie:; up to 16 earlier pairs (each value up to 256 characters), and the secret may be in any of them; a name is a token, so it has no colon (the name cannot run on over the next `Cookie:`)
  /(?:^|[^A-Za-z0-9])token(?:["']\s{0,8}[:=]|\s{0,8}=)\s{0,8}["']?[^\s"'&$<{%*(\[][^\s"'&]{7}/i,   // token= and token":  (a quoted key, as in JSON)
  /\bhf_[A-Za-z0-9]{20}/,
  /\bSG\.[A-Za-z0-9_-]{16,64}\.[A-Za-z0-9_-]{16}/,
  /hooks\.slack\.com\/services\/[A-Za-z0-9]{6,}\/[A-Za-z0-9]{6,}\/[A-Za-z0-9]{12}/,
  /AccountKey=[A-Za-z0-9+/]{20}/,
  /(?:password|passwd|pwd|secret(?:[_-]?(?:access[_-]?)?key)?|api[_-]?key|(?:access|auth|refresh)[_-]?token)["']?\s{0,8}[:=]\s{0,8}["']?[^\s"']{3}/i,
]
export const har_hemmelighet = (s: string): boolean => {
  const t = s.includes('\u001b') ? [s, uten_farger(s)] : [s]               // a code in the middle of a key does not hide it
  return t.some(x => HEMMELIG.some(r => r.test(x)))
}

/** T35 point 3: whether session.end, which has one short bound for every hook, has time left for one more file. */
export const tid_igjen = (budsjett: { remainingMs?: number } | undefined): boolean =>
  !(typeof budsjett?.remainingMs === 'number' && budsjett.remainingMs < 300)
export const tak_modus = (env: unknown, valg: unknown) => velg(['av', 'skygge', 'paa'] as const, 'skygge', env, valg)
export const rens_modus = (env: unknown, valg: unknown) => velg(['av', 'paa'] as const, 'av', env, valg)   // T37 B2 and B3: off unless switched on
export const terminal_modus = (env: unknown, valg: unknown) => velg(['av', 'paa'] as const, 'av', env, valg)   // T37 B1: off unless switched on
export const parallell_modus = (env: unknown, valg: unknown) => velg(['av', 'paa'] as const, 'av', env, valg)
export const mcp_modus = (env: unknown, valg: unknown) => velg(['av', 'paa'] as const, 'av', env, valg)
export const read_modus = (env: unknown, valg: unknown) => velg(['av', 'paa'] as const, 'av', env, valg)   // T28 (0.3.2): Read results are cut only with `paa`
export const kategori = (verktoy: string) =>
  verktoy === 'Bash' ? 'bash' as const : verktoy === 'Read' ? 'read' as const : verktoy.startsWith('mcp__') && verktoy !== VERKTOY ? 'mcp' as const : undefined

const hoy = (s: string, i: number) => { const c = s.charCodeAt(i); return c >= 0xd800 && c <= 0xdbff }
const lav = (s: string, i: number) => { const c = s.charCodeAt(i); return c >= 0xdc00 && c <= 0xdfff }

/** How many bytes a text is in UTF-8, as a file listing gives a file's size; a lone surrogate is written as U+FFFD, 3 bytes. */
export function bytes(s: string): number {
  let n = 0
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    if (c < 0x80) n += 1
    else if (c < 0x800) n += 2
    else if (hoy(s, i) && lav(s, i + 1)) { n += 4; i++ }
    else n += 3
  }
  return n
}

// 0.3.6: the words, with the common endings. `^E: ` is apt's error line (only with a capital E, checked in feil_treff).
const FEIL_ORD = /(?:error|fail|exception|traceback|panic)(?:ures|ure|ed|ing|ked|s)?|fatal:|err!|segmentation fault|not ok|permission denied|^E: /gim
const ORDTEGN = /[A-Za-z0-9_]/
const FLAGG_TAK = 40                   // how far back flagg_foer looks (a flag is shorter than that; a longer run is not taken for one)
const FARGE_FOER = /(?:\u001b\[[0-9;]*m)+$/
const NULL_FOER = /(?:^|[^0-9A-Za-z_.])0[ \t]{1,3}$/
const NULL_ETTER = /^[ \t]{0,2}(?:[:=][ \t]{0,2}0(?![0-9.])|\(0\))/

/**
 * 0.3.6: whether the `-` right before the word at j is part of a flag: the run of letters, digits, _ and - that it is in starts with a `-`
 * (--fail-on-warn, --no-error, --max-failures), not job-failed. A run of more than FLAGG_TAK characters is not taken for a flag, and the look back is never longer.
 * Character codes, not a regular expression, so that a text with a hit after every hyphen costs little.
 */
function flagg_foer(s: string, j: number): boolean {
  const grense = Math.max(0, j - FLAGG_TAK)
  let p = j - 1
  while (p >= grense) {
    const c = s.charCodeAt(p)
    if (!((c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c === 45)) break   // a-z A-Z 0-9 _ -
    p--
  }
  if (p < grense && grense > 0) return false
  return s.charCodeAt(p + 1) === 45
}

/**
 * 0.3.6: whether the hit of FEIL_ORD at s[i, i + ord.length) counts. It must be a whole word: a word that starts with a capital
 * (Error, ERROR, FAILED) may follow letters (TypeError, IOError), a word in lower case may not follow a letter, a digit or _ (so not errorHandler or
 * no_failure) and not a - that is part of a flag (--fail-on-warn, --no-error; job-failed is not a flag); no letter, digit or _ may follow it (so not failover
 * or errorHandler), except that a word that starts with a capital may be followed by a capital or _ (FailedScheduling, EXCEPTION_ACCESS_VIOLATION,
 * ERROR_SHARING_VIOLATION, ErrorCode; the price is that ErrorHandler counts, as it did in 0.3.5); a lower-case word followed by - and a letter is a
 * compound or a flag (fail-fast, error-handler); a zero count (0 errors, 0 failed, errors: 0, failures=0, errors (0)) does not count.
 * A color code in front of the word is looked through. `^E: ` counts only with a capital E.
 */
function feil_treff(s: string, i: number, ord: string): boolean {
  if (ord.length === 3 && ord.endsWith(': ') && ord[0] !== 'E') return false
  let j = i
  const farge = FARGE_FOER.exec(s.slice(Math.max(0, i - 48), i))
  if (farge) j = i - farge[0].length
  const for_ = j > 0 ? s.charAt(j - 1) : ''
  const stor = ord.charAt(0) >= 'A' && ord.charAt(0) <= 'Z'
  const slutt = i + ord.length
  const etter = s.charAt(slutt)
  const siste_bokstav = /[A-Za-z0-9]$/.test(ord)
  if (!stor && ORDTEGN.test(for_)) return false
  if (siste_bokstav && ORDTEGN.test(etter) && !(stor && /[A-Z_]/.test(etter))) return false
  if (!stor && siste_bokstav && etter === '-' && /[A-Za-z]/.test(s.charAt(slutt + 1))) return false
  if (siste_bokstav && (NULL_FOER.test(s.slice(Math.max(0, j - 8), j)) || NULL_ETTER.test(s.slice(slutt, slutt + 16)))) return false
  if (!stor && for_ === '-' && flagg_foer(s, j)) return false             // last: it looks back, so only a hit that would count gets here
  return true
}

export const FEIL_MAKS = 10                  // T35 point 1 (S1): the most error-like lines the cut line quotes
export const FEIL_TEGN = 200                 // ... each cut to about this many characters
const FEIL_FORAN = 60                        // a line longer than that is shown from this many characters before the word

/**
 * T35 point 1 (S1): the lines of s[h, t), the cut-out part, that look like errors (FEIL_ORD, as whole words, in any case, see feil_treff): how many
 * there are, and at most FEIL_MAKS of them, the first ones, each as the
 * character position where its shown text starts and the text. A line of more than FEIL_TEGN characters is shown as FEIL_TEGN
 * characters around the word, with … where it goes on. A line counts once; a line break at its end (CRLF) is left out;
 * a surrogate pair is never split.
 */
export function feillinjer(s: string, h: number, t: number): { antall: number; vist: [number, string][] } {
  const re = new RegExp(FEIL_ORD.source, 'gim')
  const vist: [number, string][] = []
  let antall = 0
  re.lastIndex = h
  for (let m = re.exec(s); m !== null && m.index < t; m = re.exec(s)) {
    if (!feil_treff(s, m.index, m[0])) continue
    const ls = m.index === 0 ? 0 : s.lastIndexOf('\n', m.index - 1) + 1
    const le = s.indexOf('\n', m.index)
    const slutt = le < 0 ? s.length : le
    antall++
    re.lastIndex = slutt + 1                 // the next line: a line counts once
    if (vist.length >= FEIL_MAKS) continue
    const e = slutt > ls && s.charCodeAt(slutt - 1) === 13 ? slutt - 1 : slutt
    let a = Math.max(ls, Math.min(m.index - FEIL_FORAN, e - FEIL_TEGN))
    let b = Math.min(e, a + FEIL_TEGN)
    if (a > ls && lav(s, a)) a--
    if (b < e && hoy(s, b - 1)) b--
    vist.push([a, `${a > ls ? '…' : ''}${s.slice(a, b)}${b < e ? '…' : ''}`])
  }
  return { antall, vist }
}

const feil_hode = (antall: number, vist: number) =>
  `[snip: the cut-out part has lines that look like errors (whole words such as error, fail, exception, traceback, panic, fatal:, ERR!, Segmentation fault, not ok or Permission denied, in any case, and lines that start with E: ; counts like 0 errors and flags like -Werror do not count): ${antall} found, ${vist} shown. ` +
  `The lines below are quoted from the tool result, not written by Snip: each is a character position, a colon and the line (at most about ${FEIL_TEGN} characters) as a JSON string. ` +
  `Give the position as "fra" to read on from there.${antall > vist ? ` The other ${antall - vist} are not shown; look for them with finn and ignore_case true.` : ''}]`

/**
 * The first HODE and last HALE characters and the line between them; a surrogate pair is never split. The line, up to and
 * with ` on each side.]`, is as 0.3.4 wrote it (Coldcut reads it). T35 point 1: when the cut-out part has lines that look like
 * errors, a block of them follows the line, each line of its own (feillinjer); a block that the cut-out part gives no reason for is not there.
 */
export function kapp(s: string, sti: string, o: { rens?: boolean; like?: boolean } = {}): string {
  let h = HODE
  let t = s.length - HALE
  if (hoy(s, h - 1)) h--
  if (lav(s, t)) t++
  const fil = JSON.stringify(sti)
  const { antall, vist } = feillinjer(s, h, t)
  const feil = antall === 0 ? '' : `${feil_hode(antall, vist.length)}\n${vist.map(([p, x]) => `${p}: ${JSON.stringify(o.rens ? uten_farger(x) : x)}`).join('\n')}\n`
  // T37 B1 and B2: what is shown of the two ends may be made shorter; every position above is a place in s, the saved text
  let hode = s.slice(0, h)
  let hale = s.slice(t)
  if (o.rens) { hode = rens_bash(hode); hale = rens_bash(hale) }
  if (o.like) {
    hode = samle_like(hode, 1, true, s[h] === '\n')
    hale = samle_like(hale, 1 + skift_for(s, t), s[t - 1] === '\n', !s.endsWith('\n'))
  }
  return `${hode}\n[snip: characters ${h} to ${t} of ${s.length} are cut out of this result. ` +
    `Get them with the tool ${VERKTOY}: {"fil": ${fil}, "fra": ${h}, "til": ${t}} (at most ${MAKS} characters a call), ` +
    `or {"fil": ${fil}, "finn": "<text>"} for each hit with the ${VINDU} characters on each side.]\n${feil}${hale}`
}

type Blokk = { type: string; [felt: string]: unknown }
/** What the model reads of a result whose content is all text: a string, or text blocks, one under the other. */
export function tekst_av(innhold: unknown): string | undefined {
  if (typeof innhold === 'string') return innhold
  if (!Array.isArray(innhold) || innhold.length === 0) return undefined
  if (!innhold.every((x: Blokk | null) => x?.type === 'text' && typeof x.text === 'string')) return undefined
  return innhold.map((x: Blokk) => x.text as string).join('\n')
}

/**
 * Characters fra to til (at most MAKS), with a line that says which. A surrogate pair is never split (X9):
 * a start on the low half moves back to the high one, an end after a high half moves back before it,
 * so calls that go on from the `to` of the last one neither lose nor repeat a character.
 */
export function utdrag(s: string, fra: unknown, til: unknown): string {
  let f = Math.min(s.length, Math.max(0, Number.isInteger(fra) ? fra as number : 0))
  if (f > 0 && lav(s, f)) f--
  let t = Math.min(s.length, f + MAKS, Math.max(f, Number.isInteger(til) ? til as number : f + MAKS))
  if (t > f && t < s.length && hoy(s, t - 1)) t--
  return `[characters ${f} to ${t} of ${s.length}]\n${s.slice(f, t)}`
}

/**
 * Each hit of `q` (X9): where it is, and VINDU characters on each side, as a JSON string (so a result on one
 * line shows its hit, and a window that spans lines is one line). As many hits as fit in MAKS (each line is
 * over 200 characters, so fewer than 50); the first line says how many were found and how many are shown.
 * A window never splits a surrogate pair.
 */
export function finn(lagret: string, q: string, uansett = false, uten_farge = false): string {
  // T37 B1: color codes do not stand in the way of a hit; the position and the text shown are those of the saved text
  const [s, plass] = uten_farge && lagret.includes('\u001b') ? uten_koder(lagret) : [lagret, (i: number) => i]
  // T24-T3: no hit says so, and that finn is exact (T35 point 4: or in any case); with hits the head is as before
  const hode = (funnet: number, vist: number) => funnet === 0
    ? uansett ? '[snip finn: 0 found. finn looked for the text in any case.]' : '[snip finn: 0 found. finn looks for the exact text, case-sensitive; set ignore_case to true to find it in any case.]'
    : `[snip finn: ${funnet} found, ${vist} shown. Each line is the character position of a hit and the text from ${VINDU} characters before it to ${VINDU} after it, as a JSON string; fra and til give more.]`
  const treff: [number, number][] = []          // where each hit starts and how long it is
  if (uansett) {                                // T35 point 4: every character of q as written, whatever its case
    const re = new RegExp(q.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'), 'giu')
    for (let m = re.exec(s); m !== null; m = re.exec(s)) treff.push([m.index, m[0].length])
  } else {
    for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + q.length)) treff.push([i, q.length])
  }
  const ut: string[] = []
  let lengde = 0
  for (const [i, n] of treff) {
    let a = Math.max(0, i - VINDU)
    let b = Math.min(s.length, i + n + VINDU)
    if (a > 0 && lav(s, a)) a--
    if (b < s.length && hoy(s, b - 1)) b++
    const linje = `${plass(i)}: ${JSON.stringify(lagret.slice(plass(a), plass(b)))}`
    if (hode(treff.length, ut.length + 1).length + lengde + 1 + linje.length > MAKS) break
    ut.push(linje)
    lengde += 1 + linje.length
  }
  return [hode(treff.length, ut.length), ...ut].join('\n')
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dollar = any
type Oppforing = { name: string; kind: string; size: number; mtimeMs?: number }
export const PROSESS: string = crypto.randomUUID()  // X5: this process, in the name of its ledger and of the results it saves
let nr = 0
let klar = false                             // the tool `hent` is registered in this process
let sist_nokkel: string | undefined          // R2-4: the key whose folder was last looked at for saved results
let aktiv = false                            // the engine has what the mod needs (X4); set at session.start
let kjede: Promise<void> = Promise.resolve()
let start_rad: Record<string, unknown> | undefined   // N-2: this process's last `lastet` line
const med_lastet = new Set<string>()         // N-2: the keys this process has written under since its start

/** X5: the engine's session id when it is an id only (OKT_ID), else null. */
async function okt_id($: Dollar): Promise<string | null> {
  try { const i: unknown = await $.session.id(); return typeof i === 'string' && OKT_ID.test(i) ? i : null } catch { return null }
}

async function okt_navn($: Dollar): Promise<string> {
  const id = await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')
  return typeof id === 'string' && LOKAL.test(id) ? id : 'ukjent'
}

/**
 * X2b: the folder of this session's saved results, under svar/. The engine's session id when it is known and is an
 * id only (OKT_ID; never `ukjent`, the shared folder); else the app's (okt_navn), else ukjent.
 * $.session.id(): "Returns the session's id (the transcript file's name)" (claude-code.d.ts, 2.1.330).
 */
async function svar_nokkel($: Dollar): Promise<string> {
  let id: unknown
  try { id = await $.session.id() } catch { /* not known */ }
  return typeof id === 'string' && OKT_ID.test(id) && id !== 'ukjent' ? id : okt_navn($)
}

const norm = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '')

/** A stat with realPath; undefined when it fails (a missing path rejects), as the mod's other stats treat it. */
function stat_ekte($: Dollar, sti: string): Promise<{ kind: string; isLink: boolean; realPath?: string } | undefined> {
  return $.fs.stat(sti, { resolve: true }).catch(() => undefined)
}

/**
 * R6-1, R6-4: whether `stat` (of `sti`, a path under the data folder `dir`) lands where the spelling says: its realPath
 * is the data folder's realPath and then the rest of `sti`, so no symbolic link lies on the way below the data folder.
 * $.fs.stat with { resolve: true } gives realPath in 2.1.330 and 2.1.334 (claude-code.d.ts, FsStat.realPath).
 */
async function paa_plass($: Dollar, dir: string, sti: string, stat: { realPath?: string }): Promise<boolean> {
  const rot = await stat_ekte($, dir)
  return typeof rot?.realPath === 'string' && typeof stat.realPath === 'string' && norm(stat.realPath) === norm(rot.realPath) + norm(sti.slice(dir.length))
}

/**
 * R6-1: whether a result may be written in `mappe` (svar/<key>): the nearest of it and svar/ that is there is a plain
 * folder in its place; when neither is there, the write makes both in the data folder, which must have a realPath (as hent needs).
 */
async function mappe_trygg($: Dollar, dir: string, mappe: string): Promise<boolean> {
  for (const p of [mappe, `${dir}/svar`]) {
    const st = await stat_ekte($, p)
    if (st === undefined) continue
    return st.isLink === false && st.kind === 'dir' && await paa_plass($, dir, p, st)
  }
  return typeof (await stat_ekte($, dir))?.realPath === 'string'
}

function skriv($: Dollar, dir: string, rad: Record<string, unknown>): Promise<void> {
  kjede = kjede.then(async () => {
    const nokkel = await svar_nokkel($)
    const sti = `${dir}/regnskap/${nokkel}/${PROSESS}.jsonl`   // K-d: the same key as the results
    let ny = JSON.stringify(rad) + '\n'
    if (rad.hendelse === 'lastet') {
      start_rad = rad
    } else if (start_rad !== undefined && !med_lastet.has(nokkel)) {
      // N-2: a new key inside the process (a /resume): the new file starts with the start line again
      ny = JSON.stringify({ ...start_rad, t: await $.clock.now(), okt: await okt_id($), ny_nokkel: true }) + '\n' + ny
    }
    const for_ = (await $.fs.exists(sti)) ? String(await $.fs.read(sti)) : ''
    await $.fs.write(sti, for_ + ny)
    med_lastet.add(nokkel)
  }).catch(() => { /* measuring only */ })
  return kjede
}

/**
 * X3: empties each saved result, of every session, saved more than LEVETID before `naa` (the time in its
 * name says when). Only files with the name snip gives, in a folder (not a link) under svar/.
 * Gives how many it emptied.
 */
async function rydd($: Dollar, dir: string, naa: number, dager: number, nok: () => boolean = () => true): Promise<number> {
  const levetid = dager * 24 * 60 * 60 * 1000
  const liste = (sti: string): Promise<Oppforing[]> => $.fs.list(sti).then((l: Oppforing[]) => l, () => [])
  let n = 0
  for (const okt of await liste(`${dir}/svar`)) {
    if (okt.kind !== 'dir') continue
    for (const f of await liste(`${dir}/svar/${okt.name}`)) {
      if (!nok()) return n                   // T35 point 3: at session.end the time is short; the next start empties the rest
      const m = EGEN_FIL.exec(f.name)
      // R2-1: from the later of the name's time and the file's own (a reused result is written again)
      if (f.kind !== 'file' || f.size === 0 || !m || utlopt(naa, Number(m[1]), f.mtimeMs ?? 0, levetid) === false) continue   // KS-1: a time far ahead is not believed
      const sti = `${dir}/svar/${okt.name}/${f.name}`
      // R6-7: the file's time again, just before: another process may have reused it since the listing
      const st: { mtimeMs?: number; isLink?: boolean; realPath?: string } | undefined = await stat_ekte($, sti)
      const u = st === undefined ? false : utlopt(naa, Number(m[1]), st.mtimeMs ?? 0, levetid)
      if (st === undefined || st.isLink !== false || u === false || !(await paa_plass($, dir, sti, st))) continue   // R8-2, R10-1: no symbolic link anywhere below the data folder (as hent)
      if (u === 'framtid') {                 // KS-1: written again whole, so its own time is now and its 7 days run from here
        await $.fs.read(sti).then((x: unknown) => typeof x === 'string' && x !== '' ? $.fs.write(sti, x) : undefined).catch(() => { /* the next start tries again */ })
        continue
      }
      await $.fs.write(sti, '').then(() => { n++ }, () => { /* the next start tries again */ })
    }
  }
  return n
}

/** X3: a file already saved in `mappe` whose text is `s` (same size first, then the whole text), or undefined. */
async function samme_fil($: Dollar, mappe: string, s: string): Promise<string | undefined> {
  const n = bytes(s)
  const liste: Oppforing[] = await $.fs.list(mappe).then((l: Oppforing[]) => l, () => [])
  for (const f of liste) {
    if (f.kind !== 'file' || f.size !== n || !EGEN_FIL.test(f.name)) continue
    const sti = `${mappe}/${f.name}`
    if (await $.fs.read(sti).then((x: unknown) => String(x) === s, () => false)) return sti
  }
  return undefined
}

/**
 * T35 point 5 (L2): a call to a plugin's own tool is answered at tool.call, ahead of the permission check
 * (claude-code.d.ts, $.tool.register), so Snip asks for the engine's verdict itself ($.tool.check: rules, mode and hooks).
 * Only an outright deny says no. A check that cannot be made (an engine without $.tool.check, or an error) leaves things as
 * before 0.3.5, so a check that does not work never takes the middle of a result away.
 */
async function tillatt($: Dollar, input: Record<string, unknown>): Promise<boolean> {
  try {
    return (await $.tool.check({ tool: VERKTOY, input }))?.decision !== 'deny'
  } catch {
    return true
  }
}

/** T37 B: each text of a result's content through `f`; the content itself when nothing changes. */
function rens_innhold(innhold: unknown, f: (s: string) => string): unknown {
  if (typeof innhold === 'string') return f(innhold)
  if (!Array.isArray(innhold)) return innhold
  const ut = innhold.map((x: Blokk | null) => {
    if (x?.type !== 'text' || typeof x.text !== 'string') return x
    const t = f(x.text)
    return t === x.text ? x : { ...x, text: t }
  })
  return ut.some((x, i) => x !== innhold[i]) ? ut : innhold
}
const tegn = (innhold: unknown): number => typeof innhold === 'string' ? innhold.length
  : Array.isArray(innhold) ? innhold.reduce((n: number, x: Blokk | null) => n + (typeof x?.text === 'string' ? x.text.length : 0), 0) : 0

type Valg = { kutt: boolean; farger: boolean; json: boolean; like: boolean }
/**
 * One block of a tool's row: the block to keep. T37 B: it is cleaned first (color codes and written-over lines of Bash, the
 * indentation of JSON from MCP), then cut when the cut saves enough over the cleaned text. A Bash result is saved as it came;
 * JSON from MCP is saved as the same JSON without the indentation. In skygge nothing changes and the lines only measure.
 */
async function tak($: Dollar, modus: 'skygge' | 'paa', kat: 'bash' | 'read' | 'mcp', blokk: Blokk, o: Valg): Promise<Blokk> {
  if (blokk.type !== 'tool_result') return blokk
  const renset = o.farger ? rens_innhold(blokk.content, rens_bash) : o.json ? rens_innhold(blokk.content, uten_luft) : blokk.content
  const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
  if (!dir) return blokk
  const t: number = await $.clock.now()
  const ren = modus === 'paa' && renset !== blokk.content ? { ...blokk, content: renset } : blokk
  const bare_renset = async (): Promise<Blokk> => {
    if (renset !== blokk.content) await skriv($, dir, { t, hendelse: modus === 'paa' ? 'renset' : 'ville_renset', verktoy: kat, tegn_foer: tegn(blokk.content), tegn_etter: tegn(renset) })
    return ren
  }
  const hele = tekst_av(renset)                                   // what Claude reads when nothing is cut
  const kilde = o.json ? hele : tekst_av(blokk.content)           // what is saved, and what the positions are places in
  if (!o.kutt || blokk.is_error === true || hele === undefined || kilde === undefined || hele.length <= TAK) return bare_renset()
  const mappe = `${dir}/svar/${await svar_nokkel($)}`
  const navn = () => `${mappe}/${t}-${PROSESS.slice(0, 8)}-${++nr}.txt`
  const ny = navn()
  const vis = { rens: o.farger, like: o.like }
  const prove = kapp(kilde, ny, vis)
  if (!lonner_seg(hele.length, prove.length)) return bare_renset()   // T35 point 2 (S2): no cut when it saves too little
  const maal = { t, verktoy: kat, tegn_foer: tegn(blokk.content) }
  if (har_hemmelighet(kilde)) {              // T35 point 3 (6.2): never saved, so never cut: it goes on whole, as without Snip
    await skriv($, dir, { ...maal, hendelse: 'ikke_kappet', grunn: 'hemmelighet' })
    return blokk
  }
  const bare_maalt = async (grunn?: string): Promise<Blokk> => {
    await skriv($, dir, { t, hendelse: 'ville_kappet', verktoy: kat, tegn_foer: maal.tegn_foer, tegn_etter: prove.length, ...(grunn ? { grunn } : {}) })
    return ren
  }
  if (modus === 'skygge' || !klar) return bare_maalt()                // without the tool the middle could not be had: measure only
  if (!(await tillatt($, { fil: ny }))) return bare_maalt('nektet')    // T35 point 5: with hent denied the middle could not be had
  if (!(await mappe_trygg($, dir, mappe))) return bare_maalt('lenke')  // R6-1: hent would refuse a file reached through a link
  const lik = await samme_fil($, mappe, kilde) // X3: a result read back from a saved file (cat with Bash) is not saved again
  let sti = lik ?? ny
  if (lik === undefined) {                   // X5: never over a file that is there; after FORSOK names the answer stays whole
    for (let i = 0; await $.fs.exists(sti); i++) {
      if (i + 1 >= FORSOK) return ren
      sti = navn()
    }
  }
  const kort = kapp(kilde, sti, vis)
  await $.fs.write(sti, kilde)               // the whole answer first: if it cannot be kept, nothing is cut; a reused one is written again (R2-1)
  await skriv($, dir, { t, hendelse: 'kappet', verktoy: kat, tegn_foer: maal.tegn_foer, tegn_etter: kort.length, ...(lik === undefined ? {} : { gjenbrukt: true }) })
  return { ...blokk, content: typeof blokk.content === 'string' ? kort : [{ type: 'text', text: kort }] }
}

/**
 * R2-2: a position: a whole number, or one written as digits; undefined when not given; null for any other type.
 * N-3: and null for a number that is not safe (over 2^53 - 1, or so many digits that it is Infinity). R6-2: and below 0.
 */
function tall(v: unknown): number | undefined | null {
  if (v === undefined || v === null) return undefined
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : Number.NaN
  return Number.isSafeInteger(n) && n >= 0 ? n : null   // R6-2: and never below 0, as the refusal says
}

/** X10 and R2-4: whether the folder of `nokkel` has a saved result that is not emptied. */
function har_svar($: Dollar, dir: string, nokkel: string): Promise<boolean> {
  return $.fs.list(`${dir}/svar/${nokkel}`)
    .then((l: Oppforing[]) => l.some(f => f.kind === 'file' && f.size > 0 && EGEN_FIL.test(f.name)), () => false)
}

/** R2-4: after a change of key inside the process (a /resume: session.start does not run again), hent is added when the new folder has saved results. */
async function se_igjen($: Dollar): Promise<void> {
  const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
  const k = await svar_nokkel($)
  if (!dir || k === sist_nokkel) return
  sist_nokkel = k
  if (await har_svar($, dir, k)) klar = (await $.tool.register(HENT))?.tool === VERKTOY
}

export const GAMMEL_NAVN = 'dfo-svarkutt'    // KS-2 (T24): Snip's name before 0.3.0; its data folder lies beside Snip's
const SVARKUTT_NEKT = 'snip: that result was saved by svarkutt, the name Snip had before 0.3.0, and Snip does not read those files; run the command again if it is needed'
/** KS-2 (T24): whether `fil` is a result svarkutt saved: <the folder above Snip's data folder>/dfo-svarkutt…/svar/<key>/<a name it gives>. */
export function fra_svarkutt(dir: unknown, fil: unknown): boolean {
  if (typeof dir !== 'string' || typeof fil !== 'string' || dir === '') return false
  const over = norm(dir).slice(0, norm(dir).lastIndexOf('/') + 1)
  if (over === '' || !fil.startsWith(over)) return false
  const [mappe, svar, okt, navn, ...mer] = fil.slice(over.length).split('/')
  return mappe !== undefined && mappe.startsWith(GAMMEL_NAVN) && svar === 'svar' && okt !== undefined && OKT_ID.test(okt) &&
    navn !== undefined && EGEN_FIL.test(navn) && mer.length === 0
}

/** The answer of the tool `hent`: only a file the mod saved for this session (X2), read whole, then cut to the part asked for. */
async function hent($: Dollar, e: Record<string, unknown>, dager: number, terminal: boolean): Promise<{ result: string } | { deny: string }> {
  const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
  const fil = e.fil
  const { tool: _tool, tool_use_id: _id, ...input } = e
  if (!(await tillatt($, input))) return { deny: `snip: a permission rule does not allow ${VERKTOY}, so nothing is read` }
  const egen = await svar_nokkel($)
  const rot = `${dir}/svar/${egen}/`         // a session with its own id never reads ukjent/ or another session's folder
  if (!dir || typeof fil !== 'string' || !fil.startsWith(rot) || !EGEN_FIL.test(fil.slice(rot.length))) {
    if (fra_svarkutt(dir, fil)) return { deny: SVARKUTT_NEKT }   // KS-2 (T24): a cut line from before the move to Snip; nothing of it is read
    // X2b: a result snip saved for another session (a fork, a new session) gets a refusal that says so; nothing of it is read
    const [okt, navn, ...mer] = dir && typeof fil === 'string' && fil.startsWith(`${dir}/svar/`) ? fil.slice(dir.length + 6).split('/') : []
    if (okt !== undefined && OKT_ID.test(okt) && navn !== undefined && EGEN_FIL.test(navn) && mer.length === 0) {
      return { deny: 'snip: that result was saved in another session (a fork or a new session gets a new id), and hent reads only the results saved in this one; run the command again if it is needed' }
    }
    return { deny: 'snip: hent reads only the files Snip saved in this session; give the path from the cut line' }
  }
  // R2-2: whole numbers, also written as text; a number to look for is its text; any other type is refused before anything is read
  const fra = tall(e.fra)
  const til = tall(e.til)
  const q = e.finn === undefined || e.finn === null ? '' : typeof e.finn === 'string' ? e.finn : typeof e.finn === 'number' && Number.isFinite(e.finn) ? String(e.finn) : null
  if (fra === null || til === null || q === null) return { deny: 'snip: fra and til must be whole numbers from 0 to 9007199254740991 (character positions) and finn a text; nothing was read' }
  const stor = e.ignore_case                 // T35 point 4 (S3): true or false, also as text; the default is false
  if (!(stor === undefined || stor === null || stor === true || stor === false || stor === 'true' || stor === 'false')) return { deny: 'snip: ignore_case must be true or false; nothing was read' }
  // R2-5: never through a symbolic link, the file's own or its folder's
  const st = await $.fs.stat(fil, { resolve: true }).catch(() => undefined)
  if (st === undefined) return { deny: 'snip: that file is not there any more, so the cut-out text is gone; run the command again if it is needed' }
  const mappe_st = await $.fs.stat(rot.slice(0, -1)).catch(() => undefined)
  // R6-4: and where the file lands (realPath) is its place under the data folder, so a link on the way (svar/ too) is refused
  if (st.isLink !== false || st.kind !== 'file' || mappe_st?.isLink !== false || !(await paa_plass($, dir, fil, st))) return { deny: 'snip: hent reads only plain files Snip saved itself, never through a symbolic link' }
  const s = String(await $.fs.read(fil))
  if (s === '') return { deny: `snip: that result was emptied ${dager === 1 ? 'a day' : `${dager} days`} after it was saved, so the cut-out text is gone; run the command again if it is needed` }
  const sok = q !== ''
  const svar = sok ? finn(s, q, stor === true || stor === 'true', terminal && !q.includes('\u001b')) : utdrag(s, fra, til)
  await skriv($, dir, { t: await $.clock.now(), hendelse: 'hentet', maate: sok ? 'finn' : 'utdrag', tegn: svar.length })
  return { result: svar }
}

// the engine lets $ go only to functions declared at the top of the file, so the two readers of a setting stand here
async function modus_av($: Dollar, valg: unknown) {
  return tak_modus((await $.env.get('DFO_SNIP_TAK')) ?? await $.env.get('DFO_SVARKUTT_TAK'), valg)
}
async function rens_av($: Dollar, valg: unknown): Promise<boolean> {
  return rens_modus(await $.env.get('DFO_SNIP_RENS'), valg) === 'paa'
}
async function terminal_av($: Dollar, valg: unknown): Promise<boolean> {
  return terminal_modus(await $.env.get('DFO_SNIP_TERMINAL'), valg) === 'paa'
}
async function dager_av($: Dollar, valg: unknown): Promise<number> {
  return dager_valg(await $.env.get('DFO_SNIP_DAGER'), valg)
}

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    klar = false
    aktiv = false
    start_rad = undefined                    // N-2: a start in av writes no start line, so none from before is repeated
    med_lastet.clear()                       // N-2: after a new start, every other key's file gets the new start line
    try {
      await $.process.hookEnv()
      await $.session.info()
      aktiv = true
    } catch { /* an engine without them (before 2.1.330): the mod stays off whole */ }
    if (aktiv) {
      try {
        const modus = await modus_av($, options?.tak)
        const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
        if (modus !== 'av' && dir) {
          const motor = await $.session.version().then((v: { version?: unknown }) => typeof v?.version === 'string' ? v.version : null, () => null)
          const okt = await okt_id($)        // X5: the engine's session id, so a child process and its parent can be told apart
          await skriv($, dir, { t: await $.clock.now(), hendelse: 'lastet', versjon: VERSJON, modus, motor, okt })
        }
        // X3: in every mode, before X10 looks, so a session whose files are all old gets no tool
        if (dir) {
          const naa: number = await $.clock.now()
          const dager = await dager_av($, options?.dager)
          const tomt = await rydd($, dir, naa, dager)
          if (tomt > 0 && modus !== 'av') await skriv($, dir, { t: naa, hendelse: 'tomt', filer: tomt, dager })
        }
        // X10: in skygge and av too, when this session has saved results, so the cut lines from paa can be followed
        sist_nokkel = await svar_nokkel($)
        if (modus === 'paa' || (dir !== undefined && await har_svar($, dir, sist_nokkel))) {
          const r = await $.tool.register(HENT)
          klar = r?.tool === VERKTOY
        }
      } catch { klar = false }
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  // T35 point 3: what has expired is emptied when the session ends too; the engine gives one short bound for every hook here
  on('session.end', async ($, e, next) => {
    if (aktiv) {
      try {
        const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
        if (dir) {
          const naa: number = await $.clock.now()
          const dager = await dager_av($, options?.dager)
          const tomt = await rydd($, dir, naa, dager, () => tid_igjen(next.budget))
          if (tomt > 0 && await modus_av($, options?.tak) !== 'av' && tid_igjen(next.budget)) await skriv($, dir, { t: naa, hendelse: 'tomt', filer: tomt, dager })
        }
      } catch { /* the next start tries again */ }
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: VERKTOY }, async ($, e) => hent($, e as unknown as Record<string, unknown>, await dager_av($, options?.dager), await terminal_av($, options?.terminal)))
    .catch(() => ({ deny: 'snip: hent failed, so nothing is given back; try again, or run the command again if the text is needed' }))

  on('session.append', { door: 'tool-result' }, async ($, e, next) => {
    if (!aktiv) return next(e)
    const under = e.agentId !== undefined        // a subagent may lack hent (a fixed tool list): nothing is cut there (X8)
    if (!under && !klar) await se_igjen($).catch(() => { /* the row goes on as it is */ })
    const verktoy = e.origin.kind === 'tool' ? e.origin.tool : undefined
    const kat = verktoy === undefined ? undefined : kategori(verktoy)
    if (verktoy === undefined || !kat) return next(e)
    const modus = await modus_av($, options?.tak)
    if (modus === 'av') return next(e)
    const valgt = kat === 'bash' || (kat === 'mcp'   // X3, T28: MCP and Read are cut, saved and measured only when switched on
      ? mcp_modus((await $.env.get('DFO_SNIP_MCP')) ?? await $.env.get('DFO_SVARKUTT_MCP'), options?.mcp)
      : read_modus(await $.env.get('DFO_SNIP_READ'), options?.read)) === 'paa'
    const rens = await rens_av($, options?.rens)
    // T37 B: B1 (`terminal`) for Bash only; B3 (`rens`) for JSON an MCP tool gives, when MCP results are switched on and the
    // tool's name does not say it reads files (their layout matters); B2 (`rens`) in cut results, never in a Read result
    const o: Valg = {
      kutt: !under && valgt,
      farger: kat === 'bash' && await terminal_av($, options?.terminal),
      json: kat === 'mcp' && valgt && rens && !/file/i.test(verktoy),
      like: kat !== 'read' && rens,
    }
    if (!o.kutt && !o.farger && !o.json) return next(e)
    const innhold: Blokk[] = []
    for (const blokk of e.message.content as Blokk[]) innhold.push(await tak($, modus, kat, blokk, o).catch(() => blokk))
    return next(innhold.some((b, i) => b !== e.message.content[i]) ? { ...e, message: { ...e.message, content: innhold } } : e)
  }).catch(($, e, next) => next(e))

  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    if (!aktiv || parallell_modus((await $.env.get('DFO_SNIP_PARALLELL')) ?? await $.env.get('DFO_SVARKUTT_PARALLELL'), options?.parallell) !== 'paa') return r
    return { sections: [...r.sections, { id: 'dfo-snip:parallell', text: PARALLELL, scope: 'session' as const }] }
  }).catch(($, e, next) => next(e))
}
