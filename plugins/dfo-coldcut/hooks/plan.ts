// What a cut keeps (T13): a short verbatim head of what was asked and answered before it, and the engine's own newest rows as the tail. Pure: no `$`.
import { ANDEL, BRIEF_TEGN, FORSTE_TEGN, HALE, HODE, MERKE, MERKE_GAMMEL, SPORSMAL_TEGN, STI_TOKENS, STUB_FORST, STUB_SIST, STUB_STOR, SVAR_TEGN, TEGN_PER_TOKEN } from './regel'

// The part of the engine's SessionMessage the rules read.
export type Melding = {
  readonly role: 'user' | 'assistant'
  readonly text: string
  readonly toolUses: readonly { readonly tool_use_id: string; readonly tool?: string; readonly text?: string; readonly result?: unknown; readonly input: Readonly<Record<string, unknown>> }[]
  readonly toolResults?: readonly { readonly tool_use_id: string; readonly text: string; readonly isError: boolean }[]
  readonly handle?: string
}
// ref (T19 R4-1): the answers that are tool_reference blocks alone (ToolSearch's), built again as the names of the tools they loaded
export type Api = { gruppe: Map<string, number>; svar: Map<string, string>; etter: Map<string, string[]>; ref?: Set<string> }
export type Par = { q: string; a: string }
export type Hode = { forste: Par; turer: Par[]; stier: string[]; inni: boolean; oppslag: string; varm?: boolean }   // varm: T24 KC-2
// hode_tokens and beholdt are real tokens: the estimate times the calibration
export type Plan = { grunn: 'kald'; start: number; inni: boolean; hode: string; faktor: number; hode_anslag: number; hode_tokens: number; hale: Melding[]; beholdt_anslag: number; beholdt: number } | { grunn: 'uten_start' | 'uten_hode' | 'for_lite' }

export function er_prompt(m: Melding): boolean {
  return m.role === 'user' && !m.toolResults?.length && m.text.trim() !== ''
}

export function tokens_av(m: Melding): number {
  let n = m.text.length
  for (const u of m.toolUses) n += JSON.stringify(u.input).length
  for (const r of m.toolResults ?? []) n += r.text.length
  return Math.ceil(n / TEGN_PER_TOKEN)
}

// Real tokens per estimated token: the context as the engine counts it over the estimate of the whole conversation. Characters / 3.5 counts far too
// few. The system prompt, the tools and the thinking are in the real count and not in
// the estimate, so the factor is too large rather than too small: the tail and the head then hold less, never more. Never below 1.
export function faktor(ms: readonly Melding[], tokens: number): number {
  const n = ms.reduce((s, m) => s + tokens_av(m), 0)
  return n > 0 && tokens / n > 1 ? tokens / n : 1
}

// What the rows do not say, from the conversation as the API gets it (measured 2026-12-01):
//   gruppe: which assistant message a call belongs to (the engine lays the calls of one message out as call, result, call, result)
//   svar:   an answer as the model read it, with what the engine put behind it: reminders, and what a person sent while the turn worked
//   etter:  text behind the last answer of a message (a skill's text)
// An answer that is not text alone is left out: it cannot be built again. One of tool_reference blocks alone (ToolSearch's, T19 R4-1) is built again
// as the names of the tools, one a line, so a tail that uses a tool it loaded keeps the row that loaded it.
export function les_api(api: unknown): Api | undefined {
  if (!Array.isArray(api)) return undefined
  const ut: Api = { gruppe: new Map(), svar: new Map(), etter: new Map(), ref: new Set() }
  api.forEach((m, i) => {
    if (!Array.isArray(m?.content)) return
    let siste: string | undefined
    const tekster: string[] = []
    const svar = new Map<string, string>()
    const ref = new Set<string>()                                            // R1-13 (0.4.5): kept only with svar, when the message is rent
    let rent = true
    for (const b of m.content) {
      if (b?.type === 'tool_use' && m.role === 'assistant') ut.gruppe.set(b.id, i)
      else if (b?.type === 'tool_result') {
        siste = b.tool_use_id
        if (typeof b.content === 'string') svar.set(b.tool_use_id, b.content)
        else if (Array.isArray(b.content) && b.content.length > 0 && b.content.every((x: { type?: string }) => x?.type === 'text')) svar.set(b.tool_use_id, b.content.map((x: { text: string }) => x.text).join('\n'))
        else if (Array.isArray(b.content) && b.content.length > 0 && b.content.every((x: { type?: string; tool_name?: unknown }) => x?.type === 'tool_reference' && typeof x.tool_name === 'string')) {
          svar.set(b.tool_use_id, b.content.map((x: { tool_name: string }) => x.tool_name).join('\n'))
          ref.add(b.tool_use_id)
        }
      } else if (b?.type === 'text') tekster.push(b.text)
      else rent = false
    }
    if (siste === undefined || !rent) return
    for (const [id, t] of svar) ut.svar.set(id, t)
    for (const id of ref) ut.ref!.add(id)
    if (tekster.length) ut.etter.set(siste, tekster)
  })
  return ut
}

// What the engine put behind an answer; undefined when the API form has another answer. The engine trims an answer it puts something behind.
function bak(r: { tool_use_id: string; text: string }, api: Api | undefined): string | undefined {
  if (api?.ref?.has(r.tool_use_id) && api.svar.has(r.tool_use_id)) return ''   // R4-1: nothing behind it; the row's own text is not the API form's. R1-13: only with the answer
  const s = api?.svar.get(r.tool_use_id)
  for (const t of [r.text, r.text.trim()]) if (s?.startsWith(t)) return s.slice(t.length)
  return undefined
}

// Can the row stand in the tail? One without answers can, as the engine's own. One with answers must be built again, and only when they are known.
function kan(m: Melding, api: Api | undefined): boolean {
  return (m.toolResults ?? []).every(r => bak(r, api) !== undefined)
}

// The tail. A row with answers keeps no handle: the engine hangs it under the call from before the cut, and --resume then reads the conversation as if
// it was never cut (measured 2026-12-01). It is built from what the model read; every other row is the engine's own, untouched.
export function bygg_hale(ms: readonly Melding[], api: Api | undefined): Melding[] | undefined {
  if (!ms.every(m => kan(m, api))) return undefined
  const sagt = new Set(ms.filter(m => m.text.trim()).map(m => m.text.trim()))
  return ms.map(m => {
    if (!m.toolResults?.length) return m
    const toolResults = m.toolResults.map(r => ({ tool_use_id: r.tool_use_id, text: api!.svar.get(r.tool_use_id)!, isError: r.isError }))
    const mer = m.toolResults.flatMap(r => api!.etter.get(r.tool_use_id) ?? []).filter(t => !sagt.has(t.trim()))
    return { role: m.role, text: [m.text, ...mer].filter(Boolean).join('\n\n'), toolUses: [], toolResults }
  })
}

// What a person sent while a turn worked: it stands only in what the engine put behind an answer, never in the answer itself.
function sendt_imens(m: Melding, api: Api | undefined): string[] {
  const tekster = (m.toolResults ?? []).flatMap(r => [bak(r, api) ?? '', ...(api?.etter.get(r.tool_use_id) ?? [])])
  return tekster.flatMap(t => [...t.matchAll(/The user sent a new message while you were working:\n([\s\S]*?)\n(?:\nThis is how Claude Code|<\/system-reminder>)/g)].map(x => x[1]!.trim()))
}

// Where the verbatim tail starts: at a prompt; or inside a turn when that is all the tail has room for, or a tail from a prompt would be less than half full.
export function finn_start(ms: readonly Melding[], api: Api | undefined, hale: number): { start: number; inni: boolean } | undefined {
  const g = api?.gruppe
  let sum = 0
  let lav = ms.length
  const fra: number[] = []
  while (lav > 0 && sum + tokens_av(ms[lav - 1]!) <= hale && kan(ms[lav - 1]!, api)) { lav--; sum += tokens_av(ms[lav]!); fra[lav] = sum }
  if (lav === 0) return undefined                                            // everything fits: nothing to cut

  // a call is never parted from its answer
  const lovlig = (i: number) => {
    const for_ = new Set<string>()
    const svar = new Set<string>()
    for (const m of ms.slice(0, i)) { for (const u of m.toolUses) for_.add(u.tool_use_id); for (const r of m.toolResults ?? []) svar.add(r.tool_use_id) }
    for (const id of for_) if (!svar.has(id)) return false
    const etter = new Set<string>()
    for (const m of ms.slice(i)) {
      for (const u of m.toolUses) etter.add(u.tool_use_id)
      for (const r of m.toolResults ?? []) if (!etter.has(r.tool_use_id)) return false
    }
    return true
  }
  // nor an assistant message from itself: the rows that begin here hold a call of a message that has no call before
  const hel = (i: number) => {
    if (!g || ms[i]!.role !== 'assistant' || ms[i - 1]!.role !== 'user') return false
    const ids: string[] = []
    for (let j = i; j < ms.length && ms[j]!.role === 'assistant'; j++) for (const u of ms[j]!.toolUses) ids.push(u.tool_use_id)
    const for_ = new Set(ms.slice(0, i).flatMap(m => m.toolUses.map(u => g.get(u.tool_use_id))))
    return ids.length > 0 && ids.every(id => g.has(id) && !for_.has(g.get(id)))
  }

  let prompt: number | undefined
  for (let i = lav; i < ms.length && prompt === undefined; i++) if (er_prompt(ms[i]!) && lovlig(i)) prompt = i
  if (prompt !== undefined && fra[prompt]! >= hale / 2) return { start: prompt, inni: false }
  for (let i = lav; i < (prompt ?? ms.length); i++) if (hel(i) && lovlig(i)) return { start: i, inni: true }
  return prompt === undefined ? undefined : { start: prompt, inni: false }
}

export function kutt_tekst(t: string, grense: number): string {
  const maks = Math.floor(grense)                                           // X1 (T16 F1): whole characters, or t[maks - 1] below is undefined
  if (t.length <= maks) return t
  const n = /[\ud800-\udbff]/.test(t[maks - 1]!) ? maks - 1 : maks           // never half a character
  return t.slice(0, n) + `\n[... ${t.length - n} characters left out here ...]`
}

const sitat = (s: string) => `'${s.replaceAll("'", `'\\''`)}'`

// How the rest can be looked up; nothing when the mod or the log cannot be named.
export function kommando(rot: string | undefined, logg: string | undefined): string | undefined {
  return rot && logg ? `python3 ${sitat(rot + '/oppslag.py')} ${sitat(logg)}` : undefined
}

// ---------------------------------------------------------------- the head: one user message, written so that the next cut can read it back
const INN = 'The older part of this conversation was cut away after a long pause, without a summary. Everything after this message is verbatim. '
  + 'This message is not a new request: it repeats, word for word, what was asked before the cut and what was answered. '
  + 'Every task in it was already done and answered at the time: do not do one again, and do not speak of one as not done or not verified because its work is no longer visible. '
  + 'Rules and preferences the person gave in it still hold.'
// T24 KC-2: a warm cut comes at the end of a large turn, with no pause, and its head says so. It is as long as INN, so a warm plan keeps the same
// numbers whichever of the two it is made with.
const INN_VARM = INN.replace('after a long pause', 'when it grew large')
const AAPEN = '(not answered yet at the cut: the work on it goes on right after this message)'
const UTEN = '(no text was answered)'
const F = '\n\n## The first message of the conversation\n'
const FA = '\n\n## What was answered to the first message\n'
const Q = '\n\n### Asked\n'
const A = '\n\n### Answered\n'
const S = '\n\n## Files used before the cut, the newest first\n'
const O = '\n\n## Everything else\nIt is in the log of this session, with everything that was read and done, also from files that were changed, moved or deleted since. When something from before the cut is needed, search the log first, with words you are looking for (a name, a path, a number):\n'
const T = '\n\n## Asked and answered before the cut, the oldest first'

export function skriv_hode(h: Hode): string {
  const sist = h.turer.length - 1                                             // the one the tail goes on with, when it starts inside a turn
  const svar = (p: Par, i: number) => p.a || (h.inni && i === sist ? AAPEN : UTEN)
  const aapen = (i: number) => h.inni && i === sist && h.turer.length > 0
  const tekst = (p: Par, i: number) => Q + p.q + A + (aapen(i) && p.a ? p.a + '\n' + AAPEN : svar(p, i))
  const forste = F + h.forste.q + FA + (h.inni && sist < 0 ? (h.forste.a ? h.forste.a + '\n' + AAPEN : AAPEN) : h.forste.a || UTEN)
  return `[dfo-coldcut 1 F${h.forste.q.length}/${h.forste.a.length} T${h.turer.map(p => `${p.q.length}/${p.a.length}`).join(',')} S${h.stier.join('\n').length} I${h.inni ? 1 : 0} O${h.oppslag.length}]\n`
    + (h.varm ? INN_VARM : INN) + forste + (h.turer.length ? T + h.turer.map(tekst).join('') : '') + (h.stier.length ? S + h.stier.map(s => '- ' + s).join('\n') : '') + (h.oppslag ? O + h.oppslag + ' <words>' : '')
}

// Reads a head back; anything that is not exactly what the mod writes is read as plain text instead.
// T22: a head written before the names changed (`[dfo-kaldkutt 1 ...`) is read the same way, as if it had the new name.
const GAMMELT_HODE = '[dfo-kaldkutt '
export function les_hode(t: string): Hode | undefined {
  if (t.startsWith(GAMMELT_HODE)) t = '[dfo-coldcut ' + t.slice(GAMMELT_HODE.length)
  const m = /^\[dfo-coldcut 1 F(\d+)\/(\d+) T([\d/,]*) S(\d+) I([01]) O(\d+)\]\n/.exec(t)
  if (!m) return undefined
  const inni = m[5] === '1'
  const par = m[3]!.split(',').filter(Boolean).map(x => x.split('/').map(Number))
  const varm = t.startsWith(INN_VARM, m[0].length)                         // T24 KC-2: a warm cut's head
  let i = m[0].length + (varm ? INN_VARM : INN).length
  const ta = (n: number) => { i += n; return t.slice(i - n, i) }
  // the text an answer stands as, from its length: skriv_hode below checks that it fits
  const lest = (foran: string, q: number, mellom: string, a: number, aapen: boolean): Par => {
    ta(foran.length); const p: Par = { q: ta(q), a: '' }; ta(mellom.length); p.a = ta(a)
    ta(aapen ? (a ? 1 + AAPEN.length : AAPEN.length) : a ? 0 : UTEN.length)
    return p
  }
  const forste = lest(F, Number(m[1]), FA, Number(m[2]), inni && par.length === 0)
  if (par.length) ta(T.length)
  const turer = par.map((p, n) => lest(Q, p[0] ?? 0, A, p[1] ?? 0, inni && n === par.length - 1))
  const linjer: string[] = []
  if (Number(m[4])) { ta(S.length); for (let n = Number(m[4]); n > 0;) { ta(2); const s = t.slice(i).split('\n')[0]!; if (!s) return undefined; linjer.push(s); ta(s.length + 1); n -= s.length + 1; if (n <= 0) i-- } }
  if (Number(m[6])) ta(O.length)
  const h: Hode = { forste, turer, stier: linjer, inni, oppslag: Number(m[6]) ? ta(Number(m[6])) : '', ...(varm ? { varm } : {}) }
  return skriv_hode(h) === t ? h : undefined
}

// T19 R4-2: Snip's tool and its cut line (0.2.2: `[snip: characters h to t of n are cut out of this result. Get them with the tool
// mcp__dfo-snip__hent: {"fil": "<path>", ...`); the path is the JSON string after "fil". In the head, the path says how to get it.
// T22: Svarkutt's cut line and tool, the names before Snip (`[svarkutt: ...` and mcp__dfo-svarkutt__hent), as sessions begun before have them.
const SNIP = 'mcp__dfo-snip__hent'
const SNIP_GAMMEL = 'mcp__dfo-svarkutt__hent'
const SNIP_LINJE = /\[(snip|svarkutt): [^\n]*?\{"fil": ("(?:[^"\\\n]|\\.)*")/g
// T24 KC-3: the move to Snip takes Svarkutt and its saved results away (T22), so an old cut gets no tool to get it with: its middle is gone.
const GAMMEL_MERK = '(a result cut by dfo-svarkutt before it became dfo-snip: its cut-out part is no longer kept, so run the command again if it is needed)'
function snip_sti(json: string, gammel = false): string | undefined {
  try { const s: unknown = JSON.parse(json); return typeof s === 'string' && s !== '' ? `${s} ${gammel ? GAMMEL_MERK : `(a result cut by dfo-snip: get it with ${SNIP})`}` : undefined } catch { return undefined }
}

// Rows the engine writes about commands run beside the conversation.
const sporlos = (t: string) => t.startsWith('<local-command-') || (t.startsWith('<command-') && (t.includes(MERKE) || t.includes(MERKE_GAMMEL)))

// T27 (0.5.3, T23 #3): the tail with its large tool results made into stubs, the option stubber. The newest turn (from the last prompt of the tail on; with no
// prompt in the tail it is all of it) stays whole. A result of more than STUB_STOR characters becomes its first STUB_FORST and last STUB_SIST characters and a line
// of the way back: a result Snip cut keeps its path and `hent`; a Read (a call of `alle` that the result answers) the file's path and to read it again; any other
// result oppslag.py, and when that cannot be named (oppslag undefined) the result stays whole, since it would have no way back. A row that changes is a new row; any
// other is the same row. A stub is always shorter than STUB_STOR, so a later cut never makes a stub of a stub.
export function stubb_hale(hale: readonly Melding[], alle: readonly Melding[], oppslag: string | undefined): Melding[] {
  const kall = new Map<string, { tool?: string; input: Readonly<Record<string, unknown>> }>()
  for (const m of alle) for (const u of m.toolUses) kall.set(u.tool_use_id, u)
  const ny = hale.findLastIndex(er_prompt)
  return hale.map((m, i) => {
    if (i >= ny || !m.toolResults?.some(r => r.text.length > STUB_STOR)) return m
    return { ...m, toolResults: m.toolResults.map(r => ({ ...r, text: stubb(r.text, kall.get(r.tool_use_id), oppslag) })) }
  })
}

function stubb(t: string, kall: { tool?: string; input: Readonly<Record<string, unknown>> } | undefined, oppslag: string | undefined): string {
  if (t.length <= STUB_STOR) return t
  const snip = [...t.matchAll(SNIP_LINJE)].map(x => snip_sti(x[2]!, x[1] === 'svarkutt')).find(x => x !== undefined)
  const fil = kall?.tool === 'Read' ? kall.input['file_path'] : undefined
  const vei = snip ? `the rest is in ${snip}`
    : typeof fil === 'string' && fil !== '' && !fil.includes('\n') ? `this was a Read of ${fil}: read the file again (with offset and limit) if the left out part is needed`
    : oppslag ? `search the log of this session for it: ${oppslag} <words>` : undefined
  if (vei === undefined) return t
  const a = t.slice(0, /[\ud800-\udbff]/.test(t[STUB_FORST - 1]!) ? STUB_FORST - 1 : STUB_FORST)                  // never half a character
  const b = t.slice(t.length - STUB_SIST + (/[\udc00-\udfff]/.test(t[t.length - STUB_SIST]!) ? 1 : 0))
  const ut = `${a}\n[... ${t.length - a.length - b.length} characters left out here by dfo-coldcut: ${vei} ...]\n${b}`
  return ut.length < t.length ? ut : t
}

export function lag_hode(klippet: readonly Melding[], inni: boolean, oppslag: string | undefined, api?: Api, f = 1, varm = false, hode_tokens = HODE): string {
  const par: Par[] = []
  for (const m of klippet) {
    if (er_prompt(m)) { if (!sporlos(m.text)) par.push({ q: m.text, a: '' }) }
    else if (m.role === 'assistant' && m.text.trim() && par.length) par[par.length - 1]!.a = m.text
    else if (par.length) for (const t of sendt_imens(m, api)) par[par.length - 1]!.q += '\n\n(sent while it was being worked on:) ' + t
  }
  const apning = par.shift()
  if (!apning) return ''
  const stier: string[] = []
  const legg = (s: unknown) => { if (typeof s === 'string' && s !== '' && !s.includes('\n') && !stier.includes(s)) stier.push(s) }
  for (const m of [...klippet].reverse()) {
    // T19 R4-2, K-a: a result Snip cut, from its cut line and from hent's fil, so hent can still get it after the cut
    for (const r of [...m.toolResults ?? []].reverse()) for (const x of [...r.text.matchAll(SNIP_LINJE)].reverse()) legg(snip_sti(x[2]!, x[1] === 'svarkutt'))
    for (const u of [...m.toolUses].reverse()) {
      if (u.tool === SNIP || u.tool === SNIP_GAMMEL) legg(snip_sti(JSON.stringify(u.input['fil']), u.tool === SNIP_GAMMEL))
      for (const k of ['file_path', 'notebook_path', 'path']) legg(u.input[k])
    }
  }
  const kort = (p: Par): Par => ({ q: kutt_tekst(p.q, SPORSMAL_TEGN), a: kutt_tekst(p.a, SVAR_TEGN) })
  const budsjett = hode_tokens * TEGN_PER_TOKEN / f                          // characters for the head's real tokens (HODE, or the option hode, T27)
  // X1 (T16 F6): the first message keeps BRIEF_TEGN at least, however high the faktor; plan() still says for_lite past ANDEL
  let turer = par.map(kort)
  const gammelt = les_hode(apning.q)
  if (gammelt) {                                                              // the head of an earlier cut: the turns in it stand before these
    const siste = gammelt.turer.at(-1) ?? gammelt.forste
    if (gammelt.inni && apning.a) siste.a = kutt_tekst(apning.a, SVAR_TEGN)   // what the earlier tail went on with
    turer = [...gammelt.turer, ...turer]
    for (const s of gammelt.stier) if (!stier.includes(s)) stier.push(s)
  }
  const lengde = (p: Par) => Q.length + p.q.length + A.length + (p.a.length || UTEN.length) + 12
  // T19 K5-1 (0.4.6): when the tail starts inside the newest turn, that turn (cut by kort) is in the head before the first message gets its room:
  // the tail goes on with it, so without it the question is in neither. The first message keeps BRIEF_TEGN at least all the same.
  const ny = inni && turer.length ? lengde(turer.at(-1)!) + T.length + AAPEN.length : 0
  const rom = (q: string) => kutt_tekst(q, Math.max(BRIEF_TEGN, Math.min(FORSTE_TEGN, budsjett - skriv_hode({ forste: { q: '', a: '' }, turer: [], stier: [], inni: true, oppslag: oppslag ?? '' }).length - SVAR_TEGN - 300 - ny)))
  const forste: Par = gammelt ? { ...gammelt.forste, q: rom(gammelt.forste.q) } : { q: rom(apning.q), a: kutt_tekst(apning.a, SVAR_TEGN) }
  const h: Hode = { forste, turer: [], stier: [], inni: false, oppslag: oppslag ?? '' }
  // with a lookup line and the longest labels; what is left is shared by the paths (a third at most) and the turns
  let rest = budsjett - skriv_hode(h).length - T.length - S.length - AAPEN.length - 200
  const plass = Math.min(STI_TOKENS * TEGN_PER_TOKEN, rest / 3)
  let n = 0
  for (const s of stier) { if (n + s.length + 3 > plass) break; n += s.length + 3; h.stier.push(s) }
  rest -= n
  // K5-1: the paths give way to the newest turn when the tail goes on with it; if it still does not fit there is no head (uten_hode), never one
  // without the question the tail goes on with
  const nyeste = turer.at(-1)
  while (ny && nyeste && lengde(nyeste) > rest && h.stier.length) rest += h.stier.pop()!.length + 3
  for (const [i, p] of turer.reverse().entries()) {
    const l = lengde(p)
    if (l > rest) { if (i === 0 && ny) return ''; break }
    rest -= l
    h.turer.unshift(p)
  }
  h.inni = inni
  if (varm) h.varm = true                                                     // T24 KC-2
  return skriv_hode(h)
}

// hale_tokens and hode_tokens (T27, 0.5.3): the tail and the head in real tokens; HALE and HODE, or what the options hale and hode say
// stubber (T27, 0.5.3): the tail's large tool results become stubs (stubb_hale), after the start is chosen
export function plan(ms: readonly Melding[], api: Api | undefined, tokens: number, oppslag?: string, varm = false, hale_tokens = HALE, hode_tokens = HODE, stubber = false): Plan {
  const f = faktor(ms, tokens)
  const s = finn_start(ms, api, hale_tokens / f)
  const hel = s && bygg_hale(ms.slice(s.start), api)
  const hale = hel && stubber ? stubb_hale(hel, ms, oppslag) : hel
  if (!s || !hale) return { grunn: 'uten_start' }
  const hode = lag_hode(ms.slice(0, s.start), s.inni, oppslag, api, f, varm, hode_tokens)
  if (!hode) return { grunn: 'uten_hode' }
  const hode_anslag = Math.ceil(hode.length / TEGN_PER_TOKEN)
  const beholdt_anslag = hode_anslag + hale.reduce((n, m) => n + tokens_av(m), 0)
  const beholdt = Math.ceil(beholdt_anslag * f)
  return beholdt > ANDEL * tokens ? { grunn: 'for_lite' }
    : { grunn: 'kald', ...s, hode, faktor: f, hode_anslag, hode_tokens: Math.ceil(hode_anslag * f), hale, beholdt_anslag, beholdt }
}
