// dfo-coldcut: when a session has been quiet so long that its prompt cache has expired, the whole conversation is written again at the next message.
// Right then it costs nothing extra to replace it with something shorter: the mod runs /compact itself and answers session.compact with a short
// verbatim head and the engine's own newest rows, so no model call is made. Only a cold, large, idle session is cut, never one at work. skygge writes
// what it would have done; kutt does it. A compaction the mod did not start always goes on unchanged; its own never reaches the engine: when anything
// is not as it was when the mod fired, or anything fails, it is skipped and the conversation stays as it is. The README has the rules and the lines.
// This file holds the state and the hooks; the rules are in regel.ts, what is kept in plan.ts, what the last turn is known from in kilde.ts, and the
// ledger in regnskap.ts.
import type { Register, SessionMessage } from 'claude-code'
import { les_ende, motor_felt, velg, type Kilde, type Motor } from './kilde'
import { kommando, les_api, plan, type Melding } from './plan'
import { er_eget, etter_avvist, les_hale, les_hode_valg, les_kald_min, les_slakk, les_stubber, les_varm_min, modus, naer, stopp_grunn, ttl, vurder, vurder_varm, GRENSE_MS, HALE, HODE, MERKE, MIN_TOKENS, SLAKK_MS, UT_MAKS, VARM_MIN, type Modus, type Okt, beskjed, foreldre, SPERRE, SPERRE_GAMMEL } from './regel'
import { OPPSLAG, PROVE, VERKTOY, hindret_av, sok_i_loggen } from './oppslag'
import { bruk_av, forbruk_rad, hoppet_rad, legg_til, okt_navn, periode_rad, skriv_linje, start_rad, stopp_rad, tall, tom, VEKKES, type Rad, type Ved } from './regnskap'

const VERSJON = '0.5.9'                               // the manifest's (test_versjon.py)
const TIKK_MS = 30000
const HVILER = ['completed', 'failed', 'killed', 'idle']
const SKIP = { skip: 'coldcut: left as it is' }
const KILDER = ['startup', 'resume', 'clear', 'compact']

type Kald = Extract<ReturnType<typeof plan>, { grunn: 'kald' }>
// A quiet period that has begun to get its line, until the model's first answer after it. fra: when the last turn before it ended. etter: how it ended,
// unknown while the mod's own cut is on its way. eget: the engine's SessionStart for that cut is still to come.
type Stille = { fra: number; etter?: string; eget: boolean; svar?: { t: number; sendt: number; bruk: ReturnType<typeof bruk_av> } }
// A cut sent and not answered yet. nr: the start that waits for it, 0 for the timer. grense: its 'tidsgrense' line, if the start stopped waiting.
type Sendt = { nr: number; rad: Rad; grense?: Rad }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dollar = any

let innstilt: Modus = 'av'
let varm: Modus = 'av'                                // the warm cut's switch (M1): DFO_COLDCUT_VARM, else the option; nothing while innstilt is av
let slakk = SLAKK_MS                                  // T24: what the cache may live past its lifetime before the cold cut: DFO_COLDCUT_SLAKK, else the option slakk
let kald_min = MIN_TOKENS                             // T27 (0.5.3): the smallest context a cold cut is made at: the option kald_min, else MIN_TOKENS
let hale_valg = HALE                                  // T27 (0.5.3): the tail and the head in real tokens: the options hale and hode, else HALE and HODE
let hode_valg = HODE
let stubber_valg = false                              // T27 (0.5.3): the option stubber: large tool results in the tail become stubs (plan.ts stubb_hale)
let varm_min = VARM_MIN                               // its floor: the option varm_min (T18 A), DFO_COLDCUT_VARM_MIN in the lab
let varm_grense = VARM_MIN                            // what the context must reach for the next warm cut
let varm_forsok = 0                                   // T27 (0.5.3): the new tries made after an 'avvist' warm cut in this step of growth (etter_avvist)
let okt: Okt = { sett: false, opptatt: false, forsokt: false, t: 0, ttl_ms: 3600000, bakgrunn: undefined }
let kilde: Kilde = 'minne'                            // what the last turn is known from
let kjent_tokens: number | undefined                  // the count of the last answer, while kilde is 'logg' or 'motor'
let kjent_inn: number | undefined                     // its input side, what session.usage counts (X6, T16 F2)
let kjent_ut = 0                                      // T19 R1-4: how much of kjent_inn may be output: the engine's fields alone count it in
let fortsatt = false                                  // the conversation began as a resume or a fork: one was known before it (B1-feil)
let motor: Motor | undefined                          // what the engine said at the last SessionStart, kept whatever the mode, for the start to read
let ny_start = false                                  // a conversation began in this process without a turn seen: what it is known from is to be read
let provd: number | undefined                         // the end of a last turn, read from the transcript, that has been decided at already
let turer_her = 0                                     // main turns this process has started: with none, no background task of its own runs
let rort = 0                                          // counts prompts and turns: has anything happened since the mod fired?
let mitt: { merke: string; rort: number; varm?: boolean } | undefined // the one compaction the mod has started; varm: a warm cut (T24 KC-2)
let levert: Kald | undefined                          // the plan the mod's own compaction was answered with
let eget_start = false                                // X7b: that plan was just given; the next SessionStart is the mod's own compaction's
let sendt: Sendt | undefined
let forsok = 0                                        // the start that waits for its cut; a later number gives up one that has not sent its cut yet
let tikker = false                                    // the timer or a start is deciding
let klokke: { cancel(): void } | undefined
let venter: Rad | undefined                           // the line of this quiet period, until the next turn's usage is known
let hoppet = false                                    // this quiet period has its 'hoppet' line
let stille: Stille | undefined                        // this quiet period, until its 'vekket' line is written or can no longer be
const OKT_ID = /^[0-9A-Za-z_-]{1,128}$/              // X5: okt is an id only (the transcript's name), never a path or other text
const meldt = new Set<string>()                       // the session ids this process has written its 'lastet' line for
let hoved = tom()                                     // the requests since the last 'forbruk' line: the main conversation's,
let under = tom()                                     //   the subagents',
let komp = tom()                                      //   and the engine's own compactions'

let verktoy: string | undefined                       // T34 (0.5.6): the lookup tool, when this process registered it; else the Bash line of 0.5.5
let kjede: Promise<void> = Promise.resolve()
// One line at a time, in order; a failed write never stands in the way of the session. `gammel` is the line this one replaces, where it stands.
function skriv($: Dollar, rad: object, gammel?: object): Promise<void> {
  kjede = kjede.then(() => skriv_linje($, rad, gammel)).catch(() => { /* measuring only */ })
  return kjede
}

// Proof that the app loads the mod: one line for each session id in this process, with the engine's version (X4) and its session id (X5), null
// when it is not known.
async function meld($: Dollar): Promise<void> {
  try {
    const navn = await okt_navn($)
    if (meldt.has(navn)) return
    meldt.add(navn)
    let versjon: string | null = null
    try { versjon = (await $.session.version()).version ?? null } catch { /* not known */ }
    let oktid: string | null = null                    // X5: the engine's session id (the transcript's name), so a child and its parent can be told apart
    try { const i: unknown = await $.session.id(); oktid = typeof i === 'string' && OKT_ID.test(i) ? i : null } catch { /* not known */ }
    await skriv($, { t: await $.clock.now(), hendelse: 'lastet', versjon: VERSJON, modus: innstilt, motor: versjon, okt: oktid })
  } catch { /* measuring only */ }
}

// X4 (T16 F7): an engine older than 2.1.330 has neither (MÅLT: 2.1.325's binary holds neither name). Without them there is no ledger line and no
// lookup line, and a cut without them is what X4 forbids: so the mod stays off when either fails at the start. They are called, since $ is only ever
// spelled $.noun.event(...) (MÅLT: validate refuses $.process read as a value); a call the build lacks throws a TypeError where it is made (the
// engine's types), and the test engine throws 'no implementation for <call>' both when a call is missing and when its hook fails (MÅLT), so a
// failure and a missing call are one here. plugin.json's `engines` keeps an older engine from installing the mod at all.
async function motor_klar($: Dollar): Promise<boolean> {
  try {
    await $.process.hookEnv()
    await $.session.info()
    return true
  } catch { return false }
}

// The 'vekket' line, once both are known: how the quiet period ended, and the first answer after it. None after a cut that was turned away.
async function skriv_vekket($: Dollar): Promise<void> {
  const s = stille
  if (!s?.etter || !s.svar) return
  stille = undefined
  if (VEKKES.includes(s.etter)) await skriv($, { t: s.svar.t, hendelse: 'vekket', etter: s.etter, stille_ms: s.svar.sendt - s.fra, ...s.svar.bruk })
}

// Writes the line of the quiet period; with it, how the period ended is known, and an answer that has come already gets its line after it.
async function skriv_stille($: Dollar, s: Stille, rad: Rad, gammel?: Rad): Promise<void> {
  const skrevet = skriv($, rad, gammel)
  s.etter = rad.hendelse
  await skriv_vekket($)
  await skrevet
}

async function lag_plan($: Dollar, ms: readonly Melding[], tokens: number, varm = false) {
  let api: ReturnType<typeof les_api>
  try { api = les_api(await $.session.messages({ as: 'api' })) } catch { /* unknown: no row with answers can stand in the tail */ }
  let oppslag: string | undefined
  let bash: string | undefined
  try { bash = kommando((await $.process.hookEnv()).CLAUDE_PLUGIN_ROOT, (await $.session.info()).transcriptPath) } catch { /* no lookup line */ }
  oppslag = verktoy ?? bash                             // T34: the head names the tool, with no path (format 3); else 0.5.5's Bash line
  // T39: with the tool, 0.5.5's line too, so the head has 0.5.5's room, keeps what 0.5.5's kept and is no longer
  return plan(ms, api, tokens, oppslag, varm, hale_valg, hode_valg, stubber_valg, verktoy ? bash : undefined)
}

const agenter = async ($: Dollar): Promise<number> => (await $.agent.list()).filter((a: { status: string }) => !HVILER.includes(a.status)).length

// The engine's count of the context; while the last turn is known from the transcript or the engine's fields, that count, and only when the engine's
// is the same or none yet: session.usage counts the input side only, so it is held against that (X6).
async function tokens_ved($: Dollar): Promise<number | null> {
  const naa = (await $.session.usage()).context.tokens ?? null
  if (kilde === 'minne') return naa
  const samme = (n: number, inn: number) => naer(n, inn) || (n <= inn && n >= inn - kjent_ut)   // R1-4: the engine alone, less its last answer's output
  return naa === null || (kjent_inn !== undefined && samme(naa, kjent_inn)) ? kjent_tokens ?? null : null   // B1-feil: within AVVIK, not to the token
}

// A conversation that began in this process without a turn seen (a restart, a resume, a clear) takes its last turn from the engine's fields and the
// transcript (kilde.ts). In a process that has started no turn of its own no background task of its own runs, and one of an earlier process cannot
// reach it; in one that has, the list it knows stands.
// B1-feil: it says why, when the last turn stays unknown.
async function les_start($: Dollar): Promise<string | undefined> {
  ny_start = false
  if (okt.sett) return undefined
  const r = rort
  const mo = motor
  if (mo && mo.tokens < kald_min) return 'liten'   // T13f-B3: too small to be cut whatever the transcript says, so it is not read
  const ende = await les_ende($)
  const l = ende?.logg
  if (okt.sett || rort !== r) return 'prompt'        // a prompt or a turn came while it read: the transcript's end is not the last turn
  if (ende?.ferdig && !l) return 'ingen'             // T19 R1-5: the transcript says nothing is known (a compaction after the last answer)
  const k = velg(mo, l)
  if (!k) return mo && l ? 'avvik' : 'ingen'
  if (provd !== undefined && Math.abs(k.t - provd) < 1000) return 'provd'   // R1-6: the engine's seconds are whole, so its time may move by one
  const ny = turer_her === 0
  const neste: Okt = { ...okt, sett: true, opptatt: false, forsokt: false, t: k.t, ttl_ms: k.ttl_ms, bakgrunn: ny ? 0 : okt.bakgrunn, oppgaver: ny ? new Map() : okt.oppgaver }
  if (mo?.utgatt === false && vurder(neste, 0, Infinity, await $.clock.now(), slakk) === 'kald') return 'lever'   // the engine says its cache still lives: not known
  okt = neste
  kilde = k.kilde
  kjent_tokens = k.tokens
  kjent_inn = k.inn
  kjent_ut = l ? 0 : UT_MAKS
  return undefined
}

// cheap: everything that can be told without asking the engine
function grov(k: Okt, now: number): boolean {
  const g = vurder(k, 0, Infinity, now, slakk)
  return g === 'kald' || (g === 'bakgrunn' && !hoppet)
}

// What came of it: 'linje' when a line was written, else why not (B1-feil: the start writes it).
async function tikk($: Dollar, ved: Ved = 'tikk', nr = 0): Promise<string> {
  const hvorfor = ny_start ? await les_start($) : undefined
  const now: number = await $.clock.now()
  if (grov(okt, now)) return await avgjor($, now, okt, await tokens_ved($), ved, nr)
  return hvorfor ?? vurder(okt, 0, Infinity, now, slakk)
}

// A conversation that begins in this process (a start, a resume, a clear) is decided before the hook returns, so that a prompt the engine holds until
// then enters cut (T13f-B2). It waits GRENSE_MS at most; then the start goes on. A cut not sent by then is given up, and the timer or the prompt
// decides; one sent already goes on, and its line is 'sluppet', grunn 'tidsgrense', until its answer's line replaces it.
async function ved_start($: Dollar): Promise<void> {
  ny_start = true
  if (tikker) { await skriv_start($, 'klokke'); return }   // the timer is deciding: it reads the start at its next tick
  tikker = true
  const nr = ++forsok
  let ute = false
  let ur: { cancel(): void } | undefined
  const tid = new Promise<void>(res => {
    try { ur = $.clock.after(GRENSE_MS, () => { ute = true; res() }) } catch { ute = true; res() }   // no timer: the start does not wait
  })
  const utfall = await Promise.race([tikk($, 'start', nr).catch(() => 'feil'), tid.then(() => 'tidsgrense')])   // 'feil': not known for certain
  ur?.cancel()
  if (ute) forsok++                                   // given up, if its cut was not sent
  tikker = false
  const u = sendt
  if (ute && u?.nr === nr) {
    u.grense = { ...u.rad, hendelse: 'sluppet', grunn: 'tidsgrense' }
    await skriv($, u.grense)
  } else if (utfall !== 'linje') await skriv_start($, utfall)
}

// A prompt wakes a session that was due for a cut the mod has not made (the timer had not come round yet). The cut cannot come here, the engine
// refuses it, so the prompt goes on uncut; the line says what the cut would have kept, and the turn's usage and 'vekket' what it cost.
// T19 R1-7: the plan is made until frist at most (GRENSE_MS after the prompt); a plan not made by then is left out of the line.
// R1-14 (0.4.5): it decides from the session as it was when the prompt came (o), so a turn that began after the frist does not take the line away.
async function for_sent($: Dollar, frist: Promise<void>): Promise<void> {
  if (ny_start) await les_start($)
  const now: number = await $.clock.now()
  const o = okt
  if (vurder(o, 0, Infinity, now, slakk) !== 'kald') return
  const tokens = await tokens_ved($)
  const n = await agenter($)
  if (tokens === null || vurder(o, n, tokens, now, slakk, kald_min) !== 'kald') return
  if (kilde !== 'minne') provd = o.t                 // R1-6: either source of a start
  const p = await Promise.race([(async () => lag_plan($, await $.session.messages(), tokens))(), frist.then(() => undefined)])
  const sperr = await sperre($)                       // T19 K5-5 (0.4.6): a project kept uncut gets fyr's ikke_kuttet line in place of this one (README:137)
  // T19 K5-2 (0.4.6): a turn that ended since the prompt (the woken one) began a new quiet period; this line, stille and forsokt are not that period's,
  // so nothing is written. The woken turn only beginning (N3) keeps the line: the turn it is waiting for has not had its usage yet.
  if (okt.t !== o.t || !okt.sett) return            // T19 R7-1 (0.4.7): also after a SessionStart (compaction, /clear), which clears stille and venter (X7, X7b)
  okt = { ...okt, forsokt: true }
  const s: Stille = stille = { fra: o.t, eget: false }
  const rad = periode_rad(now, sperr ? 'ikke_kuttet' : 'sluppet', sperr ?? 'for_sent', tokens, o.t, 'prompt', kilde)
  if (p?.grunn === 'kald') Object.assign(rad, tall(p))
  venter = rad
  await skriv_stille($, s, rad)
}

// The timer decides with what is known of the last turn (k): a 'hoppet' line when a background task or a subagent stands in the way, else the cut.
async function avgjor($: Dollar, now: number, k: Okt, tokens: number | null, ved: Ved, nr: number): Promise<string> {
  const grunn = vurder(k, await agenter($), tokens, now, slakk, kald_min)
  if (tokens === null) return 'telling'               // the engine counts another context than the one known (B1-feil: beyond AVVIK)
  if ((grunn === 'bakgrunn' || grunn === 'agent') && !hoppet && tokens >= kald_min) {
    if (await sperre($)) return grunn                 // T19 K5-5 (0.4.6): in a project kept uncut no cut is due, so no hoppet line (fyr writes ikke_kuttet later)
    hoppet = true
    await skriv($, hoppet_rad(now, grunn, tokens, k, ved))
    return 'linje'
  }
  return grunn === 'kald' ? await fyr($, now, tokens, k.t, ved, nr) : grunn
}

// X12 (T16 D22-F7): the owner keeps a project from being cut with the file SPERRE in the session's folder or a folder above it. undefined: not
// kept; 'sperret': kept; 'sperre_ukjent': the folders could not be read, and what is not known for certain is not cut.
async function sperre($: Dollar): Promise<'sperret' | 'sperre_ukjent' | undefined> {
  try {
    const cwd: unknown = await $.session.cwd()
    if (typeof cwd !== 'string' || !/^([A-Za-z]:)?[\\/]/.test(cwd)) return 'sperre_ukjent'
    for (let dir = cwd; ; dir = foreldre(dir)) {
      for (const navn of [SPERRE, SPERRE_GAMMEL]) if (await $.fs.exists(`${dir.replace(/[\\/]+$/, '')}/${navn}`)) return 'sperret'
      if (foreldre(dir) === dir) return undefined
    }
  } catch { return 'sperre_ukjent' }
}

// T42 M1 (0.5.9): the head sends the model to the lookup tool, so a cut is made only when the engine says the tool may be called (hindret_av in
// oppslag.ts). A check that fails is not known for certain, and what is not known is not cut. Only where this process registered the tool: in skygge,
// and with 0.5.5's Bash line, there is no tool to ask about ($.tool.check rejects a name no tool has, MÅLT in the engine).
async function oppslag_hindret($: Dollar): Promise<'oppslag_nektet' | 'oppslag_ukjent' | undefined> {
  if (!verktoy) return undefined
  try { return hindret_av(await $.tool.check({ tool: verktoy, input: PROVE })) } catch { return 'oppslag_ukjent' }
}

// X12: the owner sees the cut: a dim line in the session's transcript that is not sent to the model ($.ui.log, in the engine's types from 2.1.330).
// A toast would be gone before anyone came back to an idle session. A line that cannot be shown never stands in the way of the cut.
function vis($: Dollar, varm: boolean, foer: number, beholdt: number): void {
  try { $.ui.log(beskjed(varm, foer, beholdt)) } catch { /* not shown */ }
}

// The cut, or in skygge what it would have kept. fra: when the last turn ended. A project kept uncut gets an 'ikke_kuttet' line in its place (X12),
// and so does a session where the lookup tool cannot be called (T42 M1).
async function fyr($: Dollar, now: number, tokens: number, fra: number, ved: Ved, nr: number): Promise<string> {
  const foer = rort
  let p: Awaited<ReturnType<typeof lag_plan>>
  try { p = await lag_plan($, await $.session.messages(), tokens) } catch (x) { okt = { ...okt, forsokt: true }; throw x }   // R1-13: a plan that fails is tried once a quiet period
  const sperr = p.grunn === 'kald' ? (await sperre($)) ?? (await oppslag_hindret($)) : undefined   // T42 M1: as a project kept uncut, with its own grunn
  if (rort !== foer) return 'prompt'                  // a prompt came while it planned
  if (nr && nr !== forsok) return 'tidsgrense'        // the start that waited for it has given it up
  if (kilde !== 'minne') provd = fra                   // R1-6
  okt = { ...okt, forsokt: true }
  const kald = p.grunn === 'kald' ? p : undefined
  const kutt = kald !== undefined && !sperr && innstilt === 'kutt'
  const s: Stille = stille = { fra, eget: kutt }
  const rad = periode_rad(now, sperr ? 'ikke_kuttet' : kald ? 'ville_kuttet' : 'sluppet', sperr ?? p.grunn, tokens, fra, ved, kilde)
  if (kald) Object.assign(rad, tall(kald))
  let grense: Rad | undefined
  let egen = true                                     // the next turn's usage is this line's
  if (kutt) {
    const min = mitt = { merke: MERKE + now, rort }
    levert = undefined
    const u: Sendt = sendt = { nr, rad: { ...rad } }
    try { await $.command.run({ command: 'compact', args: min.merke }) } catch { /* the conversation stays as it is */ }
    if (mitt === min) mitt = undefined
    if (sendt === u) sendt = undefined
    const k = levert as Kald | undefined
    Object.assign(rad, k ? { hendelse: 'kuttet', ...tall(k) } : { hendelse: 'avvist' })
    if (k) vis($, false, tokens, k.beholdt)
    grense = u.grense
    egen = rort === min.rort                          // a turn has run since: its usage is not this line's
  }
  if (egen) venter = rad
  await skriv_stille($, s, rad, grense)
  return 'linje'
}

// B1-feil: the line of a start that did not cut and wrote no line. A new conversation (nothing known of it, and it is no resume or fork) gets none.
async function skriv_start($: Dollar, grunn: string): Promise<void> {
  if (grunn === 'ingen' && !fortsatt) return
  const now: number = await $.clock.now()
  let naa: number | null = null
  try { naa = (await $.session.usage()).context.tokens ?? null } catch { /* not known */ }
  await skriv($, start_rad(now, grunn, kjent_tokens ?? null, naa, okt.sett ? now - okt.t : null, kilde))
}

// M1: the end of a main turn. A large session is cut before the next prompt, as a cold one is at its start, and the end of the turn waits GRENSE_MS
// at most for it. A cut that answers later still gets its line.
async function ved_slutt($: Dollar): Promise<void> {
  if (tikker) { await varm_stopp($, 'timer'); return }   // T27: the timer or a start is deciding
  tikker = true
  let ur: { cancel(): void } | undefined
  const tid = new Promise<void>(res => {
    try { ur = $.clock.after(GRENSE_MS, () => res()) } catch { res() }   // no timer: the turn does not wait
  })
  await Promise.race([varmt($).catch(() => { /* not known for certain: nothing is done */ }), tid])
  ur?.cancel()
  tikker = false
}

// T27 (0.5.3): the row of a warm cut that was due and stopped: the context is over the floor (varm_min), so a cut would have been tried, and one word says
// what stood in the way. Only there, at most one a turn, and not in a project kept uncut (no cut is due there, as for the 'hoppet' line). tokens: what
// the caller knows; else the engine's count, and a count that is not known gives no row, since it is not known to be over the floor.
async function varm_stopp($: Dollar, grunn: string, tokens?: number | null): Promise<void> {
  try {
    const t = tokens === undefined ? await tokens_ved($) : tokens
    if (t === null || t < varm_min || await sperre($)) return
    await skriv($, stopp_rad(await $.clock.now(), grunn, t, varm_grense))
  } catch { /* measuring only */ }
}

async function varmt($: Dollar): Promise<void> {
  const now: number = await $.clock.now()
  const tokens = await tokens_ved($)
  if (tokens === null) return
  const g = vurder_varm(okt, await agenter($), tokens, now, varm_grense)
  if (g !== 'klar') { await varm_stopp($, stopp_grunn(g, okt.bakgrunn), tokens); return }   // T27: the row says what stood in the way
  const foer = rort
  const p = await lag_plan($, await $.session.messages(), tokens)
  const sperr = p.grunn === 'kald' ? (await sperre($)) ?? (await oppslag_hindret($)) : undefined   // T42 M1: in kutt and in skygge
  if (rort !== foer) { await varm_stopp($, 'prompt', tokens); return }   // a prompt came while it planned
  const kald = p.grunn === 'kald' ? p : undefined
  const lofte = varm_min + tokens - (kald?.beholdt ?? 0)
  const forrige = varm_forsok
  varm_grense = lofte                                 // the next only after new growth, as if this had cut; a cut that lands starts it at varm_min
  varm_forsok = 0                                     // T27: a lifted limit is a new step of growth, with its own new tries
  if (sperr && kald) {                                // X12: a project kept uncut, in kutt and in skygge; T42 M1: or the lookup tool not to be called
    await skriv($, { ...periode_rad(now, 'ikke_kuttet', sperr, tokens, now, 'varm', kilde), ...tall(kald) })
    return
  }
  if (varm === 'skygge' || innstilt !== 'kutt') {     // T19 R1-1: modus skygge never cuts, whatever varm says
    if (kald) await skriv($, { t: now, hendelse: 'ville_varmkuttet', foer: tokens, beholdt: kald.beholdt })
    return
  }
  const rad = periode_rad(now, 'sluppet', kald ? 'varm' : p.grunn, tokens, now, 'varm', kilde)   // K-c: a warm cut's grunn is varm, not kald
  if (kald) {
    Object.assign(rad, tall(kald))
    const min = mitt = { merke: MERKE + now, rort, varm: true }
    levert = undefined
    try { await $.command.run({ command: 'compact', args: min.merke }) } catch { /* the conversation stays as it is */ }
    if (mitt === min) mitt = undefined
    const k = levert as Kald | undefined
    Object.assign(rad, k ? { hendelse: 'kuttet', ...tall(k) } : { hendelse: 'avvist' })
    if (k) vis($, true, tokens, k.beholdt)
    // T27 (0.5.3): an 'avvist' cut is tried again at the next end of a turn over the floor, up to VARM_NYE_FORSOK times per step of growth. Not when a
    // SessionStart (a resume, a clear) took the limit back to the floor while the cut was under way: that has its own count.
    else if (varm_grense === lofte) ({ grense: varm_grense, forsok: varm_forsok } = etter_avvist(varm_min, lofte, forrige))
    if (rort === min.rort) venter = rad              // the next turn's usage is this line's
  }
  await skriv($, rad)
}

export const register: Register = (on, options) => {

  on('session.start', async ($, e, next) => {
    const r = await next(e)
    innstilt = modus((await $.env.get('DFO_COLDCUT')) ?? await $.env.get('DFO_KALDKUTT'), options?.modus)
    if (innstilt !== 'av' && !(await motor_klar($))) innstilt = 'av'
    klokke?.cancel()
    klokke = undefined
    verktoy = undefined
    if (innstilt !== 'av') {
      // T34: the lookup tool, in the tool list from the next prompt on, before anything can be cut; a registration that fails leaves the Bash line.
      // Only in kutt: skygge writes no head that names it, and the tool in the list would cost each request its description (T37)
      if (innstilt === 'kutt') try { verktoy = (await $.tool.register(OPPSLAG))?.tool === VERKTOY ? VERKTOY : undefined } catch { /* the Bash line of 0.5.5 */ }
      slakk = les_slakk(await $.env.get('DFO_COLDCUT_SLAKK'), options?.slakk)   // T24: before the timer or the start decides anything
      kald_min = les_kald_min(options?.kald_min)       // T27: the same for the smallest context a cold cut is made at
      hale_valg = les_hale(options?.hale)              // T27: and for what a cut keeps
      hode_valg = les_hode_valg(options?.hode)
      stubber_valg = les_stubber(options?.stubber)
      varm = modus((await $.env.get('DFO_COLDCUT_VARM')) ?? await $.env.get('DFO_VARM'), options?.varm)
      if (varm !== 'av') varm_min = varm_grense = les_varm_min((await $.env.get('DFO_COLDCUT_VARM_MIN')) ?? await $.env.get('DFO_VARM_MIN'), options?.varm_min)
      await meld($)
      klokke = $.clock.every(TIKK_MS, () => {
        if (tikker) return
        tikker = true
        void tikk($).catch(() => { /* not known for certain: nothing is done */ }).then(() => { tikker = false })
      })
      if (!okt.sett) await ved_start($)               // decided before the start goes on, GRENSE_MS at most
    }
    return r
  })

  // another conversation in the same process (resume, clear), or a compacted one: no turn of it is seen yet
  on('classic.SessionStart', async ($, e, next) => {
    motor = undefined
    fortsatt = e.source === 'resume' || e.source === 'fork'
    varm_grense = varm_min                               // a new context: the warm count starts again
    varm_forsok = 0                                      // T27: and so does the count of new tries after an 'avvist'
    let naa: number | undefined
    try {
      naa = await $.clock.now()
      const f = motor_felt(e)
      if (f) motor = { t: naa - f.sek * 1000, tokens: f.tokens, utgatt: f.utgatt }
    } catch { /* not known */ }
    // in another conversation every task is new to the mod: one it knows is first seen now (T19 R1-3: so it ages out, not stands until the next turn)
    const nye = okt.oppgaver && naa !== undefined ? new Map([...okt.oppgaver.keys()].map(id => [id, naa])) : undefined
    okt = { ...okt, sett: false, oppgaver: e.source === 'compact' ? okt.oppgaver : nye }
    kilde = 'minne'; kjent_tokens = undefined; kjent_inn = undefined
    const vent = e.source !== 'compact' && innstilt !== 'av'   // another conversation: what it is known from, decided before it goes on
    const eget = e.source === 'compact' && eget_start
    eget_start = false
    if (!eget) rort++                                    // the engine raises it for the mod's own cut too (measured 2026-12-01); X7c: only that one is its own, not one after it
    if (e.source === 'compact' && stille?.eget) stille.eget = false
    else stille = undefined                              // another conversation, or one somebody else compacted: its next answer wakes nothing
    if (!eget) venter = undefined                        // X7 (T16 F5), X7b: the first turn of another conversation, or after somebody else's compaction, is not the waiting line's usage
    if (innstilt !== 'av') {                             // where a conversation began, for the ledger
      try { await skriv($, { t: await $.clock.now(), hendelse: 'samtale', grunn: KILDER.includes(e.source) ? e.source : 'annen' }) } catch { /* measuring only */ }
    }
    const r = await next(e)
    if (vent) { try { await ved_start($) } catch { /* the timer reads it */ } }
    return r
  }).catch(($, e, next) => next(e))

  // A prompt is never held. One that wakes a session that was due gets its line; never while the timer decides, whose own checks see it.
  // T19 R1-7: it waits GRENSE_MS at most for that line. R1-8, R1-15: until the line is made the timer does not decide (tikker), so the period has one line.
  on('prompt.submit', async ($, e, next) => {
    if (innstilt !== 'av' && e.command === undefined && e.turnId === undefined && !tikker) {
      tikker = true
      let ur: { cancel(): void } | undefined
      const frist = new Promise<void>(res => {
        try { ur = $.clock.after(GRENSE_MS, () => res()) } catch { res() }   // no timer: the prompt does not wait
      })
      // R1-15 (0.4.5): the timer waits until for_sent is done, not only until the frist
      await Promise.race([for_sent($, frist).catch(() => { /* measuring only */ }).finally(() => { tikker = false }), frist])
      ur?.cancel()
    }
    rort++
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.start', async ($, e, next) => {
    if (!e.agentId) { rort++; turer_her++; okt = { ...okt, opptatt: true, bakgrunn: undefined } }
    return next(e)
  }).catch(($, e, next) => next(e))

  // The model's first answer in the main conversation after a quiet period: what that one request cost. The stream goes through untouched. Every
  // request's count goes into 'forbruk', main's and a subagent's apart.
  on('turn.step', async function* ($, e, next) {
    const s = stille && !stille.svar && !e.agentId ? stille : undefined
    const naar = s ? await $.clock.now() : 0
    const r = yield* next(e)
    try {
      if (innstilt !== 'av' && r.usage) legg_til(e.agentId ? under : hoved, r.usage)
      if (s && r.usage) {
        s.svar = { t: await $.clock.now(), sendt: naar, bruk: bruk_av(r.usage) }
        await skriv_vekket($)
      } else if (s && r.stopReason !== null) stille = undefined  // an answer without a count: no later one may stand in for it
    } catch { /* measuring only */ }
    return r
  }).catch(async function* ($, e, next) { return yield* next(e) })

  // the tasks listed now keep the time the mod first saw them; one that is no longer listed is forgotten. T19 R1-9: one id listed twice is one task.
  on('classic.Stop', async ($, e, next) => {
    const liste = e.background_tasks
    const now = await $.clock.now()
    okt = { ...okt, bakgrunn: liste ? new Set(liste.map(x => x.id)).size : undefined, oppgaver: liste ? new Map(liste.map(x => [x.id, okt.oppgaver?.get(x.id) ?? now])) : okt.oppgaver }
    return next(e)
  }).catch(($, e, next) => {
    okt = { ...okt, bakgrunn: undefined }                // a list that could not be noted is not known
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    if (innstilt !== 'av' && !e.agentId) {
      rort++
      hoppet = false
      if (stille && !stille.svar && e.usage) stille = undefined   // answers were counted that the mod did not see: a later one is not the first
      okt = { ...okt, sett: true, opptatt: false, forsokt: false, ttl_ms: ttl(e.usage, okt.ttl_ms), t: await $.clock.now() }
      kilde = 'minne'; kjent_tokens = undefined; kjent_inn = undefined; ny_start = false
      const rad = venter
      venter = undefined
      if (rad && e.usage) await skriv($, { ...rad, lest: e.usage.cache_read_input_tokens ?? null, skrevet: e.usage.cache_creation_input_tokens ?? null }, rad)
      const sum = forbruk_rad(okt.t, hoved, under, komp)
      hoved = tom(); under = tom(); komp = tom()
      await skriv($, sum)
      if (varm !== 'av') {
        if (e.reason === 'answer') await ved_slutt($)    // an interrupted turn may leave a tool call behind it: no warm cut
        else await varm_stopp($, 'avbrutt')              // T27: and it gets its row
      }
    }
    return r
  }).catch(($, e, next) => next(e))

  // T34 (0.5.6): the lookup tool, answered here, ahead of the permission check: it only reads this session's log (oppslag.ts)
  on('tool.call', { tool: VERKTOY }, ($, e) => sok_i_loggen($, e as unknown as Record<string, unknown>))
    .catch(() => ({ deny: 'coldcut: the lookup failed, so nothing was searched; try other words, or say that you cannot see it' }))

  // T19 R1-2: in av the mod does nothing, so every compaction goes on, also one whose text begins with the mark
  on('session.compact', async ($, e, next) => {
    if (innstilt === 'av' || !er_eget(e)) {
      const r = await next(e)
      try { if (innstilt !== 'av' && r.skip === undefined && r.usage) legg_til(komp, r.usage) } catch { /* measuring only */ }   // what the engine's summary cost
      return r
    }
    const min = mitt
    mitt = undefined
    const uendret = () => min !== undefined && rort === min.rort && !okt.opptatt && (e.instructions ?? '').trim() === min.merke
    if (!uendret() || e.messages.some(x => !x.handle)) return SKIP
    const tokens = await tokens_ved($)                   // the count the cut was decided with
    const p = tokens === null ? undefined : await lag_plan($, e.messages, tokens, min?.varm === true)   // T24 KC-2: a warm cut's head says so
    if (p?.grunn !== 'kald' || !uendret()) return SKIP
    levert = p
    eget_start = true
    return { messages: [{ role: 'user' as const, text: p.hode, toolUses: [] }, ...p.hale] as SessionMessage[] }
  }).catch(($, e, next) => er_eget(e) && innstilt !== 'av' ? SKIP : next(e))
}
