// toolshed (T18 B, T19 0.1.1 and 0.1.2): MCP tools that are sent with every request but seldom used are moved behind ToolSearch.
// 0.1.2 changes only the README (the engine's own placement is MÅLT, and N1 under Limits) and the version.
// 0.2.1 (T24, Plugin 36) changes only the texts the person sees in plugin.json, adds the icon and a test that Snip's hent (new name and
// old) is never moved (T23 forslag 6), and the version.
// 0.2.2 (T28, Plugin 40): `liste` may begin with `+`: the standard list plus the prefixes after it. Without `+` it replaces the standard list as before.
// The ledger's `liste` is `pluss` then (a new fixed word); `standard` and `egen` are as before.
//
// At `tool.describe` the engine asks what the model shall see of a tool. It can ask about the same tool many times
// in a session (0.2.4, read in the engine code of 2.1.335: at a compaction, /clear and a rewind it forgets the hooks'
// answers and asks again). For a tool on the list the mod answers what the engine answered, with `isDeferred: true`:
// the tool's schema is then left out of the prompt's tool list, and loads when the model asks ToolSearch for it,
// so the tool can still be used. The mod never sets `breakPromptCache`, so a thread that has already sent the
// tool keeps it as it was; the move applies from the next new thread (and to a resumed thread never, as the
// engine sends what it recorded).
//
// The standard list (`liste` empty): mcp__claude-artifacts__* (0.2.5, T2: the visualize tools stay in front, the one group where a
// hidden description could change what Claude does; 0.2.4 moved them).
// 0.2.5 (T1): the docs tools (a connector server with a UUID name whose tool is `batch`, `guide` or `update`) are left in
// front by the standard list, as 0.2.4 left them only when their description did not start with the docs connector's words.
// No description can now make another connector's tool of those names move. A `liste` that names the connector's server
// still moves them; DOKUMENT and DOKUMENT_ORD then only decide whether the ledger counts a tool as `dokumenter` or `egen`.
// 0.2.4: left in front by the standard list is what the Claude app's own prompts call already loaded: the built-in
// browser's tools (mcp__Claude_Browser__*) and the artifacts tools db_get and db_list. `liste` can still name them.
// Never moved, whatever the list says:
// - the app's own tools, mcp__ccd_* (the app needs them every turn),
// - the dfo mods' own tools, mcp__dfo-* (snip's `hent` is kept in front on purpose),
// - anything whose name does not start with mcp__ (the built-in tools, ToolSearch among them),
// - a tool whose placement the answer beneath already gives (T19 R3-1, R3-6): behind ToolSearch (`isDeferred:
//   true`, by the engine or a hook) or held in front by a hook (`isDeferred: false`); it is left exactly as it is,
//   and not counted,
// - a tool named in the `tools` list of an agent file (T19 R3-7, R4-4): `tool.describe` does not say which loop
//   it is for (ToolDescribeInput has no agent), and a placement holds for the whole session, so an agent whose
//   fixed list names the tool and not ToolSearch could otherwise lose it. The agent files read are the
//   `.claude/agents/` folders of the session's folder and of each folder above it, and the user's agents folder
//   (`$CLAUDE_CONFIG_DIR/agents`, `$HOME/.claude/agents`, `%USERPROFILE%\.claude\agents`). A name, a `*` pattern
//   (`mcp__x__*`) and a server alone (`mcp__x`) count.
//   0.2.4: also the agents of the plugins on this machine. The engine gives no other plugin's folder, so they are
//   found as the engine keeps them: each `installPath` in `<config>/plugins/installed_plugins.json` that lies inside
//   one of the plugins folders (no `..`), and each `<config>/plugins/synced/<a>/<b>`; in each, `agents/` and the first
//   PLUGIN_STIER paths plugin.json's `agents` names. A plugin that is installed but off counts too (more stays in
//   front). At most PLUGIN_ROETTER folders are looked into, the synced `<a>` folders among them, and the listing
//   stops there. When any cap is reached (this one, PLUGIN_STIER, PLUGIN_FILER, PLUGIN_LISTINGER or PLUGIN_UNDER),
//   what was not read is not known, so it counts as if an agent named every MCP tool: nothing is moved (0.2.5). Agents given by the SDK, `--agents`, `--plugin-dir` or registered by a plugin in code are not read.
//
// A tool is looked at the first time it is described in a session, and every later time the mod gives that same
// answer (0.2.4): a tool it moved stays behind ToolSearch, also when it is described again as it is loaded, and a
// tool it left in front stays in front. A load is one more ask, with the full text, and the hook is not told that it
// is a load; `isDeferred: true` is what the engine itself answers for such a tool, and it can be called as usual. Read in
// the engine code of 2.1.335, and tried headless in lab T40 (2026-12-09: Claude Code 2.1.335, Sonnet 5.5, one synthetic
// MCP tool that the prompts named): 9 of 9 calls worked after ToolSearch, also after /compact; the hook answered
// `isDeferred: true` 24 of 24 times and the tool was never sent in front. After /compact (3 of 3 runs) and after /clear (2
// exploratory runs) Claude loaded the tool with ToolSearch again before using it: one extra request.
// Not tried: the Claude app, the tools on the standard list, other models, subagents, automatic compaction.
// So a tool the engine put behind ToolSearch itself is still left alone when it is loaded (T19 R3-1), and a placement
// the answer beneath gives at any time stands (R3-6).
// Only the first look counts a tool. The memory is emptied at session.start only.
//
// X4 (as snip 0.2.1): the mod is on only on an engine that has $.process.hookEnv and $.session.info
// (2.1.330 and newer, as plugin.json's engines says); on an older one it does nothing at all.
//
// The ledger holds numbers and fixed words only, never a tool's name: one `lastet` line at each session.start,
// and one line per session with how many tools were moved (`utsatt`, in paa) or would have been
// (`ville_utsatt`, in skygge), by group, and how many on the list were kept in front for an agent (`agent`).
// Each process keeps its own file, named by a UUID, in the folder of the app's session
// (regnskap/<app id|ukjent>/<UUID>.jsonl), and rewrites it whole, so a session's count line is one line that grows.
import type { Register } from 'claude-code'

export const VERSJON = '0.2.5'
// the prefixes that have a group of their own in the ledger. The standard list moves only the second (0.2.5: standard_gruppe leaves visualize in front)
export const STANDARD = ['mcp__visualize__', 'mcp__claude-artifacts__'] as const
export const BROWSER = 'mcp__Claude_Browser__'
// besides the browser: the tools the app's artifacts text says are already loaded
export const LASTET_I_APPEN = ['mcp__claude-artifacts__db_get', 'mcp__claude-artifacts__db_list'] as const
// the docs connector: a server named by a UUID, and the tool name is exactly batch, guide or update
export const DOKUMENT = /^mcp__[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}__(?:batch|guide|update)$/
// and the description starts as the docs connector's tool of that name does, so another connector's `update` stays
export const DOKUMENT_ORD: Readonly<Record<string, RegExp>> = { batch: /^Create a doc\b/, guide: /^Docs guides\b/, update: /^Edit a tab['’]s contents\b/ }
export const ALDRI = ['mcp__ccd_', 'mcp__dfo-'] as const
const LOKAL = /^local_[0-9a-f-]{36}$/
const OKT_ID = /^[0-9A-Za-z_-]{1,128}$/
const MCP_ORD = /mcp__[A-Za-z0-9_*-]+/g        // an MCP tool's name or pattern in an agent's tools list
const DYBDE = 3                                  // folders under an agents folder that are read
const PLUGIN_ROETTER = 200                       // the most plugin folders looked into (the synced <a> folders count too)
const PLUGIN_STIER = 50                          // the most paths one plugin.json's `agents` gives
const PLUGIN_FILER = 500                         // the most agent files read from plugins (session.start waits for the reading)
const PLUGIN_LISTINGER = 2000                    // 0.2.5: the most folders listed in one session.start, counted before each listing; the owner's own count but are never cut
const PLUGIN_UNDER = 50                          // 0.2.5: the most folders entered under one folder of a plugin's agents

export type Gruppe = 'browser' | 'visualize' | 'artifacts' | 'dokumenter' | 'egen'
export const GRUPPER: readonly Gruppe[] = ['browser', 'visualize', 'artifacts', 'dokumenter', 'egen']

const velg = <T extends string>(lovlige: readonly T[], vanlig: T, ...verdier: unknown[]): T =>
  (verdier.find(v => lovlige.includes(v as T)) as T | undefined) ?? vanlig
export const toolshed_modus = (env: unknown, valg: unknown) => velg(['av', 'skygge', 'paa'] as const, 'skygge', env, valg)

/**
 * The prefixes of `liste`: the environment's first, then the option's. Comma-separated, each trimmed; only those
 * that start with mcp__ count. No such prefix (empty, or only other names): undefined, which is the standard list.
 * T28 (0.2.2): a value that begins with `+` (after spaces) means the standard list plus these prefixes, `pluss: true`; the `+` is
 * read only at the very start of the value, and each source carries its own. Without it the list replaces the standard list, as before.
 */
export function liste_valg(env: unknown, valg: unknown): { liste: string[]; pluss: boolean } | undefined {
  for (const v of [env, valg]) {
    if (typeof v !== 'string') continue
    const t = v.trim()
    const pluss = t.startsWith('+')
    const l = (pluss ? t.slice(1) : t).split(',').map(x => x.trim()).filter(x => x.startsWith('mcp__'))
    if (l.length > 0) return { liste: l, pluss }
  }
  return undefined
}

/** The prefixes of `liste` (see liste_valg), or undefined for the standard list. */
export function prefikser(env: unknown, valg: unknown): string[] | undefined {
  return liste_valg(env, valg)?.liste
}

/** Whether it is one of the docs connector's tools: by its name and by the words its description starts with. */
function er_dokument(navn: string, beskrivelse: unknown): boolean {
  return DOKUMENT.test(navn) && typeof beskrivelse === 'string' && (DOKUMENT_ORD[navn.slice(navn.lastIndexOf('__') + 2)]?.test(beskrivelse) ?? false)
}

/** The group a tool counts in by its name (and for a docs tool its description), or undefined for one of no fixed group. */
function navne_gruppe(navn: string, beskrivelse?: unknown): Exclude<Gruppe, 'egen'> | undefined {
  if (navn.startsWith(BROWSER)) return 'browser'
  if (navn.startsWith(STANDARD[0])) return 'visualize'
  if (navn.startsWith(STANDARD[1])) return 'artifacts'
  if (er_dokument(navn, beskrivelse)) return 'dokumenter'
  return undefined
}

/** The group of a tool on the standard list, or undefined. What the app says is loaded is not on it, and nor are the docs tools and the visualize tools (0.2.5, T1 and T2). */
function standard_gruppe(navn: string, beskrivelse?: unknown): Exclude<Gruppe, 'egen'> | undefined {
  if (navn.startsWith(BROWSER) || (LASTET_I_APPEN as readonly string[]).includes(navn)) return undefined
  const g = navne_gruppe(navn, beskrivelse)
  return g === 'dokumenter' || g === 'visualize' ? undefined : g
}

/**
 * The group of a tool the mod moves, or undefined for one it leaves. `liste` undefined: the standard list. `pluss` (T28, 0.2.2): the list is
 * added to the standard list, so a tool on either is moved; without it (the default) the list replaces the standard list. What is never moved
 * (ALDRI) is never moved either way.
 */
export function gruppe(navn: string, liste?: readonly string[], pluss = false, beskrivelse?: unknown): Gruppe | undefined {
  if (ALDRI.some(p => navn.startsWith(p))) return undefined
  if (liste === undefined) return standard_gruppe(navn, beskrivelse)
  const egen = liste.some(p => navn.startsWith(p)) ? navne_gruppe(navn, beskrivelse) ?? 'egen' : undefined
  return pluss ? standard_gruppe(navn, beskrivelse) ?? egen : egen
}

/**
 * T19 R3-7: the mcp__ names and patterns in the `tools` list of an agent file's frontmatter (the lines between the
 * first two `---` lines): on the `tools:` line and on the lines under it until the next key. None when the file has
 * no frontmatter or no tools list (such an agent has every tool, ToolSearch among them).
 */
export function agent_verktoy(tekst: string): string[] {
  const linjer = tekst.replace(/\r\n?/g, '\n').split('\n')
  if (linjer[0]?.trim() !== '---') return []
  const ut: string[] = []
  let i_tools = false
  for (const l of linjer.slice(1)) {
    if (l.trim() === '---') break
    const nokkel = /^["']?([A-Za-z_][\w-]*)["']?\s*:(.*)$/.exec(l)
    if (nokkel) i_tools = nokkel[1] === 'tools'
    if (i_tools) ut.push(...(nokkel ? nokkel[2] ?? '' : l).match(MCP_ORD) ?? [])
  }
  return ut
}

/** T19 R3-7: whether an agent's tools list names the tool: by name, by a `*` pattern, or by its server alone. */
export function i_agentliste(navn: string, monstre: readonly string[]): boolean {
  return monstre.some(m => m.endsWith('*') ? navn.startsWith(m.slice(0, -1))
    : m === navn || (m.split('__').length === 2 && navn.startsWith(m + '__')))
}

/** Whether a path is absolute: POSIX, a Windows drive, or a network share. */
const absolutt = (s: string): boolean => /^(?:\/|[A-Za-z]:[\\/]|\\\\)/.test(s)

/** A path under a folder, with the folder's own separator. */
function under(mappe: string, ...del: string[]): string {
  return [mappe.replace(/[\\/]+$/, ''), ...del].join(mappe.includes('\\') ? '\\' : '/')
}

const satt = (v: unknown): v is string => typeof v === 'string' && v !== ''

/** The agents folders to read: of the session's folder and each folder above it, and the user's. */
export function agent_mapper(cwd: unknown, config: unknown, home: unknown, userprofile?: unknown): string[] {
  const ut: string[] = []
  if (typeof cwd === 'string' && absolutt(cwd)) {
    const rot = /^(?:\\\\[^\\]+\\[^\\]+|[A-Za-z]:[\\/]|\/)/.exec(cwd)?.[0] ?? '/'   // '/', 'C:\' or '\\server\share'
    const skille = rot !== '/' && cwd.includes('\\') ? '\\' : '/'
    const deler = cwd.slice(rot.length).split(rot === '/' ? '/' : /[\\/]/).filter(x => x !== '')
    const forst = /[\\/]$/.test(rot) ? rot : rot + skille
    for (let k = deler.length; k >= 0; k--) ut.push(`${forst}${deler.slice(0, k).map(d => d + skille).join('')}.claude${skille}agents`)
  } else ut.push('.claude/agents')
  if (satt(config)) ut.push(under(config, 'agents'))
  for (const h of [home, userprofile]) if (satt(h)) ut.push(under(h, '.claude', 'agents'))
  return [...new Set(ut)]
}

/** The parts of a path, with either slash. */
const ledd = (s: string): string[] => s.split(/[\\/]/).filter(x => x !== '' && x !== '.')

/** The form of an absolute path: POSIX, a Windows drive, or a network share (UNC). */
type Rotform = 'posix' | 'disk' | 'unc'
const rotform = (s: string): Rotform | undefined => /^[A-Za-z]:[\\/]/.test(s) ? 'disk' : s.startsWith('\\\\') ? 'unc' : s.startsWith('/') ? 'posix' : undefined

/** The parts of a path of a form: only `/` separates in a POSIX path (a backslash is part of a name there), either slash in the others. */
const deler = (s: string, k: Rotform): string[] => k === 'posix' ? s.split('/').filter(x => x !== '' && x !== '.') : ledd(s)

/**
 * Whether an absolute path lies inside one of the folders, with no `..` in it. Windows paths without regard to case.
 * 0.2.5 (T7): only a folder of the same form counts. `\\home\ola\.claude\plugins\u` has the parts of `/home/ola/.claude/plugins/u`
 * but is a path on a network share, so it is not inside a POSIX folder (nor `\\C:\...` inside a drive folder).
 * 0.2.5 (F1): the comparison splits a POSIX path on `/` only, but Windows splits it on either slash, so a `..` between backslashes
 * (`/home/ola/.claude/plugins/x\..\..\etc`) leaves the folder there. A `..` as a part with either slash refuses the path, as in 0.2.4.
 */
function inni(sti: string, mapper: readonly string[]): boolean {
  const k = rotform(sti)
  if (k === undefined) return false
  const s = deler(sti, k)
  if (s.includes('..') || ledd(sti).includes('..')) return false
  const form: (d: string) => string = k === 'posix' ? d => d : d => d.toLowerCase()
  return mapper.some(m => { const l = deler(m, k); return rotform(m) === k && s.length > l.length && l.every((d, i) => form(d) === form(s[i] as string)) })
}

/** Every `installPath` in the text of installed_plugins.json that lies inside a plugins folder, at most `grense` (0.2.5: it stops collecting there). Anything else, or no JSON, gives none. */
export function plugin_roetter(tekst: string, baser: readonly string[], grense = PLUGIN_ROETTER): string[] {
  const ut = new Set<string>()
  const gaa = (v: unknown, dybde: number): void => {
    if (typeof v !== 'object' || v === null || dybde > 5) return
    for (const [k, x] of Object.entries(v)) {
      if (ut.size >= grense) return
      if (k === 'installPath') { if (satt(x) && inni(x, baser)) ut.add(x) }
      else gaa(x, dybde + 1)
    }
  }
  try { gaa(JSON.parse(tekst), 0) } catch { /* not a list of plugins */ }
  return [...ut]
}

/** The paths plugin.json's `agents` names, each as its parts: relative paths inside the plugin only. The first PLUGIN_STIER, and whether there were more. */
function plugin_agentstier(tekst: string): { stier: string[][]; mer: boolean } {
  try {
    const a: unknown = (JSON.parse(tekst) as { agents?: unknown } | null)?.agents
    const alle = (Array.isArray(a) ? a : [a]).flatMap((p: unknown) => {
      if (!satt(p) || absolutt(p)) return []
      const deler = ledd(p)
      return deler.length === 0 || deler.includes('..') ? [] : [deler]
    })
    return { stier: alle.slice(0, PLUGIN_STIER), mer: alle.length > PLUGIN_STIER }
  } catch { return { stier: [], mer: false } }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dollar = any
/** The budget of the reading of the plugins' agents: listings left, and whether a cap was reached so that not everything was read. */
type Bud = { igjen: number; ufullt: boolean }
type Oppforing = { name: string; kind: string }
export const PROSESS: string = crypto.randomUUID()   // this process, in the name of its ledger
let aktiv: boolean | undefined                        // the engine has what the mod needs (X4)
let svar = new Map<string, Promise<boolean>>()        // by tool: whether the mod moves it, settled at its first description in this session
let tall = nye_tall()
let ferdige: string[] = []                            // the ledger's lines that are done
let naa: string | undefined                           // this session's count line
let agenter: Promise<string[]> | undefined            // T19 R3-7: the names and patterns in the agents' tools lists
let kjede: Promise<void> = Promise.resolve()

function nye_tall(): Record<Gruppe, number> & { agent: number; tegn: number } {
  return { browser: 0, visualize: 0, artifacts: 0, dokumenter: 0, egen: 0, agent: 0, tegn: 0 }
}

async function sjekk($: Dollar): Promise<boolean> {
  try {
    await $.process.hookEnv()
    await $.session.info()
    return true
  } catch { return false }                            // an engine before 2.1.330
}

// a name in a listing is one part of a path: anything else is dropped
const ett_ledd = (f: Oppforing): boolean => f.name !== '.' && f.name !== '..' && !/[\\/]/.test(f.name)
const les_mappe = ($: Dollar, sti: string): Promise<Oppforing[]> => $.fs.list(sti).then((l: Oppforing[]) => l.filter(ett_ledd), () => [])
const les_tekst = ($: Dollar, sti: string): Promise<string> => $.fs.read(sti).then((t: unknown) => String(t), () => '')

/** The folders of the plugins on this machine: see the note at the top. */
async function plugin_mapper($: Dollar, config: unknown, home: unknown, userprofile: unknown, listinger: Bud): Promise<string[]> {
  const liste = (sti: string): Promise<Oppforing[]> => {   // the budget is taken before the listing
    if (listinger.igjen-- > 0) return les_mappe($, sti)
    listinger.ufullt = true
    return Promise.resolve([])
  }
  const baser = new Set<string>()
  if (satt(config)) baser.add(under(config, 'plugins'))
  for (const h of [home, userprofile]) if (satt(h)) baser.add(under(h, '.claude', 'plugins'))
  const ut = new Set<string>()
  let grupper = 0                                       // synced <a> folders listed: they count toward the cap
  const full = (): boolean => ut.size + grupper >= PLUGIN_ROETTER
  for (const b of baser) {                              // the installed plugins first, so synced ones never crowd them out
    for (const r of plugin_roetter(await les_tekst($, under(b, 'installed_plugins.json')), [...baser], PLUGIN_ROETTER + 1)) {
      if (!full()) ut.add(r)
      else if (!ut.has(r)) listinger.ufullt = true             // one more than the cap: not looked into, and not known
    }
  }
  for (const b of baser) {
    const synk = under(b, 'synced')
    for (const x of await liste(synk)) {
      if (x.kind !== 'dir') continue
      grupper++
      if (full()) { listinger.ufullt = true; break }     // this group's place reaches the cap: nothing is listed under it, and what is there is not known
      for (const y of await liste(under(synk, x.name))) if (y.kind === 'dir') { if (!full()) ut.add(under(synk, x.name, y.name)); else listinger.ufullt = true }
    }
  }
  return [...ut]
}

async function okt_mappe($: Dollar): Promise<unknown> {
  try { return await $.session.cwd() } catch { return undefined }
}

/** T19 R3-7: reads every agent file (`*.md`, DYBDE folders down) in the agents folders. A folder or file that cannot be read is let be. */
async function les_agenter($: Dollar, cwd: unknown): Promise<string[]> {
  const ut = new Set<string>()
  let plugin_igjen = PLUGIN_FILER
  const listinger: Bud = { igjen: PLUGIN_LISTINGER, ufullt: false }   // 0.2.5: listings left for the plugins' folders, and whether a cap stopped the reading
  const les_fil = async (sti: string): Promise<void> => { for (const m of agent_verktoy(await les_tekst($, sti))) ut.add(m) }
  const les = async (mappe: string, dybde: number, fra_plugin: boolean): Promise<void> => {
    if (listinger.igjen-- <= 0 && fra_plugin) { listinger.ufullt = true; return }   // every listing counts; a plugin's folder is listed only while the budget lasts (the owner's own are never cut)
    let barn = PLUGIN_UNDER
    for (const f of await les_mappe($, mappe)) {
      const sti = under(mappe, f.name)
      if (f.kind === 'dir') {
        if (dybde >= DYBDE) continue
        if (!fra_plugin || barn-- > 0) await les(sti, dybde + 1, fra_plugin)
        else listinger.ufullt = true                                  // a folder under a plugin's agents that is not entered: not known
      } else if (f.name.endsWith('.md')) {
        if (!fra_plugin || plugin_igjen-- > 0) await les_fil(sti)
        else listinger.ufullt = true                                  // an agent file of a plugin that is not read
      }
    }
  }
  const [config, home, userprofile] = [await $.env.get('CLAUDE_CONFIG_DIR'), await $.env.get('HOME'), await $.env.get('USERPROFILE')]
  const hvor = cwd ?? await okt_mappe($) ?? await $.env.get('PWD')
  for (const m of agent_mapper(hvor, config, home, userprofile)) await les(m, 0, false)
  for (const rot of await plugin_mapper($, config, home, userprofile, listinger)) {
    await les(under(rot, 'agents'), 0, true)
    const { stier, mer } = plugin_agentstier(await les_tekst($, under(rot, '.claude-plugin', 'plugin.json')))
    if (mer) listinger.ufullt = true                             // paths beyond the first PLUGIN_STIER: not read, and not known
    for (const d of stier) {
      const sti = under(rot, ...d)
      if (!sti.endsWith('.md')) await les(sti, 0, true)
      else if (plugin_igjen-- > 0) await les_fil(sti)
      else listinger.ufullt = true
    }
  }
  if (listinger.ufullt) ut.add('mcp__*')    // 0.2.5: a cap stopped the reading. What was not read is not known, so it counts as if an agent named every MCP tool: nothing is moved
  return [...ut]
}

async function okt_navn($: Dollar): Promise<string> {
  const id = await $.env.get('CLAUDE_CODE_HOST_SESSION_ID')
  return typeof id === 'string' && LOKAL.test(id) ? id : 'ukjent'
}

/** Writes the ledger whole: the lines that are done and this session's count line. Measuring only: a failure is let be. */
function skriv($: Dollar): Promise<void> {
  const linjer = naa === undefined ? [...ferdige] : [...ferdige, naa]
  kjede = kjede.then(async () => {
    const dir: string | undefined = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
    if (!dir) return
    await $.fs.write(`${dir}/regnskap/${await okt_navn($)}/${PROSESS}.jsonl`, linjer.map(l => l + '\n').join(''))
  }).catch(() => { /* measuring only */ })
  return kjede
}

/** The first look at a tool in a session: whether the mod moves it. The only place a tool is counted. */
async function forste_blikk($: Dollar, e: Dollar, r: Dollar, modus: 'skygge' | 'paa', valg: unknown): Promise<boolean> {
  const lv = liste_valg((await $.env.get('DFO_TOOLSHED_LISTE')) ?? await $.env.get('DFO_LETT_LISTE'), valg)
  const g = gruppe(e.tool, lv?.liste, lv?.pluss, e.description)
  // not on the list, or placed already beneath (R3-1: behind ToolSearch; R3-6: held in front by a hook): not the mod's to move
  if (g === undefined || e.isDeferred === true || r.isDeferred !== undefined) return false
  const holdt = i_agentliste(e.tool, await (agenter ??= les_agenter($, undefined).catch(() => [])))
  if (holdt) tall.agent++                                       // R3-7: an agent's fixed list names it: kept in front
  else {
    tall[g]++
    tall.tegn += typeof r.description === 'string' ? r.description.length : 0
  }
  const antall = GRUPPER.reduce((n, x) => n + tall[x], 0)
  naa = JSON.stringify({ t: await $.clock.now(), hendelse: modus === 'paa' ? 'utsatt' : 'ville_utsatt', antall, ...tall })
  await skriv($)
  return modus === 'paa' && !holdt
}

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    aktiv = await sjekk($)
    if (naa !== undefined) ferdige.push(naa)          // the last session's count line is done
    naa = undefined
    svar = new Map()
    tall = nye_tall()
    if (aktiv) {
      try {
        const modus = toolshed_modus((await $.env.get('DFO_TOOLSHED_MODUS')) ?? await $.env.get('DFO_LETT_MODUS'), options?.modus)
        if (modus !== 'av') {
          agenter = les_agenter($, e.cwd).catch(() => [])
          const motor = await $.session.version().then((v: { version?: unknown }) => typeof v?.version === 'string' ? v.version : null, () => null)
          let okt: string | null = null
          try { const i: unknown = await $.session.id(); okt = typeof i === 'string' && OKT_ID.test(i) ? i : null } catch { /* not known */ }
          const lv = liste_valg((await $.env.get('DFO_TOOLSHED_LISTE')) ?? await $.env.get('DFO_LETT_LISTE'), options?.liste)
          const liste = lv === undefined ? 'standard' : lv.pluss ? 'pluss' : 'egen'    // T28: `pluss` is a new fixed word, written only when the list begins with +
          ferdige.push(JSON.stringify({ t: await $.clock.now(), hendelse: 'lastet', versjon: VERSJON, modus, liste, motor, okt, agentmonstre: (await agenter).length }))
          await skriv($)
        }
      } catch { /* measuring only */ }
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.describe', async ($, e, next) => {
    const r = await next(e)
    try {
      if (aktiv === undefined) aktiv = await sjekk($)               // described before the first session.start
      if (!aktiv) return r
      const modus = toolshed_modus((await $.env.get('DFO_TOOLSHED_MODUS')) ?? await $.env.get('DFO_LETT_MODUS'), options?.modus)
      if (modus === 'av') return r
      let flytt = svar.get(e.tool)
      const forste = flytt === undefined
      if (forste) svar.set(e.tool, flytt = forste_blikk($, e, r, modus, options?.liste).catch(() => false))
      // 0.2.4: the same answer every time the engine asks; a placement the answer beneath gives now stands (R3-1, R3-6)
      return (await flytt) && e.isDeferred !== true && r.isDeferred === undefined ? { ...r, isDeferred: true } : r
    } catch { return r }
  }).catch(($, e, next) => next(e))
}
