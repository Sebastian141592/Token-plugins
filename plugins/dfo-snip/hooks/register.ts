// snip (T15, was varmspar): two small savings while the model works.
//
// M2, "tak": a Bash or MCP answer over TAK characters is kept whole in a file in this mod's data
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
import type { Register } from 'claude-code'

export const VERSJON = '0.3.2'
export const TAK = 16000
export const HODE = 10000
export const HALE = 4000
export const MAKS = 10000                    // the most characters one call of `hent` gives
export const VINDU = 200                     // characters shown on each side of a hit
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
export function utlopt(naa: number, navn: number, egen: number): boolean | 'framtid' {
  const t = [navn, egen].filter(x => x <= naa + FRAMTID)
  return t.length === 0 ? 'framtid' : naa - Math.max(...t) > LEVETID
}

export const HENT = {
  name: 'hent',
  description: 'Gets text that Snip cut out of a large tool result. Give `fil`, the path in the cut line, and either `fra` and `til` (character positions counted from 0, `til` not included; at most 10000 characters a call) or `finn` (an exact text, case-sensitive; gives each hit with its character position and the 200 characters on each side, as many as fit in 10000 characters). Reads only the files Snip saved in this session.',
  inputSchema: {
    type: 'object',
    properties: {
      fil: { type: 'string', description: 'The path in the cut line' },
      fra: { type: 'integer', minimum: 0, description: 'First character position, counted from 0' },
      til: { type: 'integer', minimum: 0, description: 'Character position after the last one wanted' },
      finn: { type: 'string', description: 'An exact text to look for (case-sensitive), instead of fra and til' },
    },
    required: ['fil'],
  },
  isDeferred: false,
} as const

const velg = <T extends string>(lovlige: readonly T[], vanlig: T, ...verdier: unknown[]): T =>
  (verdier.find(v => lovlige.includes(v as T)) as T | undefined) ?? vanlig
export const tak_modus = (env: unknown, valg: unknown) => velg(['av', 'skygge', 'paa'] as const, 'skygge', env, valg)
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

/** The first HODE and last HALE characters and the line between them; a surrogate pair is never split. */
export function kapp(s: string, sti: string): string {
  let h = HODE
  let t = s.length - HALE
  if (hoy(s, h - 1)) h--
  if (lav(s, t)) t++
  const fil = JSON.stringify(sti)
  return `${s.slice(0, h)}\n[snip: characters ${h} to ${t} of ${s.length} are cut out of this result. ` +
    `Get them with the tool ${VERKTOY}: {"fil": ${fil}, "fra": ${h}, "til": ${t}} (at most ${MAKS} characters a call), ` +
    `or {"fil": ${fil}, "finn": "<text>"} for each hit with the ${VINDU} characters on each side.]\n${s.slice(t)}`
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
export function finn(s: string, q: string): string {
  // T24-T3: no hit says so, and that finn is exact; with hits the head is as before
  const hode = (funnet: number, vist: number) => funnet === 0 ? '[snip finn: 0 found. finn looks for the exact text, case-sensitive.]'
    : `[snip finn: ${funnet} found, ${vist} shown. Each line is the character position of a hit and the text from ${VINDU} characters before it to ${VINDU} after it, as a JSON string; fra and til give more.]`
  const treff: number[] = []
  for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + q.length)) treff.push(i)
  const ut: string[] = []
  let lengde = 0
  for (const i of treff) {
    let a = Math.max(0, i - VINDU)
    let b = Math.min(s.length, i + q.length + VINDU)
    if (a > 0 && lav(s, a)) a--
    if (b < s.length && hoy(s, b - 1)) b++
    const linje = `${i}: ${JSON.stringify(s.slice(a, b))}`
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
async function rydd($: Dollar, dir: string, naa: number): Promise<number> {
  const liste = (sti: string): Promise<Oppforing[]> => $.fs.list(sti).then((l: Oppforing[]) => l, () => [])
  let n = 0
  for (const okt of await liste(`${dir}/svar`)) {
    if (okt.kind !== 'dir') continue
    for (const f of await liste(`${dir}/svar/${okt.name}`)) {
      const m = EGEN_FIL.exec(f.name)
      // R2-1: from the later of the name's time and the file's own (a reused result is written again)
      if (f.kind !== 'file' || f.size === 0 || !m || utlopt(naa, Number(m[1]), f.mtimeMs ?? 0) === false) continue   // KS-1: a time far ahead is not believed
      const sti = `${dir}/svar/${okt.name}/${f.name}`
      // R6-7: the file's time again, just before: another process may have reused it since the listing
      const st: { mtimeMs?: number; isLink?: boolean; realPath?: string } | undefined = await stat_ekte($, sti)
      const u = st === undefined ? false : utlopt(naa, Number(m[1]), st.mtimeMs ?? 0)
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

/** One block of a tool's row: the block to keep, which is the one given unless it was cut. */
async function tak($: Dollar, modus: 'skygge' | 'paa', kat: 'bash' | 'read' | 'mcp', blokk: Blokk): Promise<Blokk> {
  if (blokk.type !== 'tool_result' || blokk.is_error === true) return blokk
  const s = tekst_av(blokk.content)
  if (s === undefined || s.length <= TAK) return blokk
  const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
  if (!dir) return blokk
  const t: number = await $.clock.now()
  const mappe = `${dir}/svar/${await svar_nokkel($)}`
  const navn = () => `${mappe}/${t}-${PROSESS.slice(0, 8)}-${++nr}.txt`
  const ny = navn()
  if (modus === 'skygge' || !klar) {         // without the tool the middle could not be had: measure only
    await skriv($, dir, { t, hendelse: 'ville_kappet', verktoy: kat, tegn_foer: s.length, tegn_etter: kapp(s, ny).length })
    return blokk
  }
  if (!(await mappe_trygg($, dir, mappe))) { // R6-1: hent would refuse a file reached through a link, so measure only and write nothing
    await skriv($, dir, { t, hendelse: 'ville_kappet', verktoy: kat, tegn_foer: s.length, tegn_etter: kapp(s, ny).length, grunn: 'lenke' })
    return blokk
  }
  const lik = await samme_fil($, mappe, s)   // X3: a result read back from a saved file (cat with Bash) is not saved again
  let sti = lik ?? ny
  if (lik === undefined) {                   // X5: never over a file that is there; after FORSOK names the answer stays whole
    for (let i = 0; await $.fs.exists(sti); i++) {
      if (i + 1 >= FORSOK) return blokk
      sti = navn()
    }
  }
  const kort = kapp(s, sti)
  await $.fs.write(sti, s)                   // the whole answer first: if it cannot be kept, nothing is cut; a reused one is written again (R2-1)
  await skriv($, dir, { t, hendelse: 'kappet', verktoy: kat, tegn_foer: s.length, tegn_etter: kort.length, ...(lik === undefined ? {} : { gjenbrukt: true }) })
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
async function hent($: Dollar, e: Record<string, unknown>): Promise<{ result: string } | { deny: string }> {
  const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
  const fil = e.fil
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
  // R2-5: never through a symbolic link, the file's own or its folder's
  const st = await $.fs.stat(fil, { resolve: true }).catch(() => undefined)
  if (st === undefined) return { deny: 'snip: that file is not there any more, so the cut-out text is gone; run the command again if it is needed' }
  const mappe_st = await $.fs.stat(rot.slice(0, -1)).catch(() => undefined)
  // R6-4: and where the file lands (realPath) is its place under the data folder, so a link on the way (svar/ too) is refused
  if (st.isLink !== false || st.kind !== 'file' || mappe_st?.isLink !== false || !(await paa_plass($, dir, fil, st))) return { deny: 'snip: hent reads only plain files Snip saved itself, never through a symbolic link' }
  const s = String(await $.fs.read(fil))
  if (s === '') return { deny: `snip: that result was emptied ${DAGER} days after it was saved, so the cut-out text is gone; run the command again if it is needed` }
  const sok = q !== ''
  const svar = sok ? finn(s, q) : utdrag(s, fra, til)
  await skriv($, dir, { t: await $.clock.now(), hendelse: 'hentet', maate: sok ? 'finn' : 'utdrag', tegn: svar.length })
  return { result: svar }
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
        const modus = tak_modus((await $.env.get('DFO_SNIP_TAK')) ?? await $.env.get('DFO_SVARKUTT_TAK'), options?.tak)
        const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
        if (modus !== 'av' && dir) {
          const motor = await $.session.version().then((v: { version?: unknown }) => typeof v?.version === 'string' ? v.version : null, () => null)
          const okt = await okt_id($)        // X5: the engine's session id, so a child process and its parent can be told apart
          await skriv($, dir, { t: await $.clock.now(), hendelse: 'lastet', versjon: VERSJON, modus, motor, okt })
        }
        // X3: in every mode, before X10 looks, so a session whose files are all old gets no tool
        if (dir) {
          const naa: number = await $.clock.now()
          const tomt = await rydd($, dir, naa)
          if (tomt > 0 && modus !== 'av') await skriv($, dir, { t: naa, hendelse: 'tomt', filer: tomt, dager: DAGER })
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

  on('tool.call', { tool: VERKTOY }, ($, e) => hent($, e as unknown as Record<string, unknown>))
    .catch(() => ({ deny: 'snip: hent failed, so nothing is given back; try again, or run the command again if the text is needed' }))

  on('session.append', { door: 'tool-result' }, async ($, e, next) => {
    if (!aktiv) return next(e)
    if (e.agentId !== undefined) return next(e)  // a subagent may lack hent (a fixed tool list): its rows stay whole (X8)
    if (!klar) await se_igjen($).catch(() => { /* the row goes on as it is */ })
    const kat = e.origin.kind === 'tool' ? kategori(e.origin.tool) : undefined
    if (!kat) return next(e)
    if (kat === 'mcp' && mcp_modus((await $.env.get('DFO_SNIP_MCP')) ?? await $.env.get('DFO_SVARKUTT_MCP'), options?.mcp) !== 'paa') return next(e)  // X3: MCP stays whole and unsaved
    if (kat === 'read' && read_modus(await $.env.get('DFO_SNIP_READ'), options?.read) !== 'paa') return next(e)   // T28: Read stays whole, unsaved and unmeasured, in every mode, unless `read` is paa
    const modus = tak_modus((await $.env.get('DFO_SNIP_TAK')) ?? await $.env.get('DFO_SVARKUTT_TAK'), options?.tak)
    if (modus === 'av') return next(e)
    const innhold: Blokk[] = []
    for (const blokk of e.message.content as Blokk[]) innhold.push(await tak($, modus, kat, blokk).catch(() => blokk))
    return next(innhold.some((b, i) => b !== e.message.content[i]) ? { ...e, message: { ...e.message, content: innhold } } : e)
  }).catch(($, e, next) => next(e))

  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    if (!aktiv || parallell_modus((await $.env.get('DFO_SNIP_PARALLELL')) ?? await $.env.get('DFO_SVARKUTT_PARALLELL'), options?.parallell) !== 'paa') return r
    return { sections: [...r.sections, { id: 'dfo-snip:parallell', text: PARALLELL, scope: 'session' as const }] }
  }).catch(($, e, next) => next(e))
}
