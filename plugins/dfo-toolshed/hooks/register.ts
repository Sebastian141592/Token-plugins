// toolshed (T18 B, T19 0.1.1 and 0.1.2): MCP tools that are sent with every request but seldom used are moved behind ToolSearch.
// 0.1.2 changes only the README (the engine's own placement is MÅLT, and N1 under Limits) and the version.
// 0.2.1 (T24, Plugin 36) changes only the texts the person sees in plugin.json, adds the icon and a test that Snip's hent (new name and
// old) is never moved (T23 forslag 6), and the version.
// 0.2.2 (T28, Plugin 40): `liste` may begin with `+`: the standard list plus the prefixes after it. Without `+` it replaces the standard list as before.
// The ledger's `liste` is `pluss` then (a new fixed word); `standard` and `egen` are as before.
//
// At `tool.describe` the engine asks once per tool, at the first render of its schema in a session, what the
// model shall see. For a tool on the list the mod answers what the engine answered, with `isDeferred: true`:
// the tool's schema is then left out of the prompt's tool list, and loads when the model asks ToolSearch for it,
// so the tool can still be used. The mod never sets `breakPromptCache`, so a thread that has already sent the
// tool keeps it as it was; the move applies from the next new thread (and to a resumed thread never, as the
// engine sends what it recorded).
//
// The standard list (`liste` empty): mcp__Claude_Browser__*, mcp__visualize__*, mcp__claude-artifacts__*, and the
// docs tools: a connector server with a UUID name whose tool is exactly `batch`, `guide` or `update`.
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
//   (`$CLAUDE_CONFIG_DIR/agents` and `$HOME/.claude/agents`). A name, a `*` pattern (`mcp__x__*`) and a server
//   alone (`mcp__x`) count. A plugin's own agents are not read.
//
// A tool is looked at the first time it is described in a session, moved or not, so when it is described again in
// the same session (an MCP tool behind ToolSearch is described a second time, when it is loaded) the engine's
// answer stands (T19 R3-1).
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

export const VERSJON = '0.2.3'
export const STANDARD = ['mcp__Claude_Browser__', 'mcp__visualize__', 'mcp__claude-artifacts__'] as const
// the docs connector: a server named by a UUID, and the tool name is exactly batch, guide or update
export const DOKUMENT = /^mcp__[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}__(?:batch|guide|update)$/
export const ALDRI = ['mcp__ccd_', 'mcp__dfo-'] as const
const LOKAL = /^local_[0-9a-f-]{36}$/
const OKT_ID = /^[0-9A-Za-z_-]{1,128}$/
const MCP_ORD = /mcp__[A-Za-z0-9_*-]+/g        // an MCP tool's name or pattern in an agent's tools list
const DYBDE = 3                                  // folders under an agents folder that are read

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

/** The fixed group of a tool on the standard list, or undefined. */
function fast_gruppe(navn: string): Exclude<Gruppe, 'egen'> | undefined {
  if (navn.startsWith(STANDARD[0])) return 'browser'
  if (navn.startsWith(STANDARD[1])) return 'visualize'
  if (navn.startsWith(STANDARD[2])) return 'artifacts'
  if (DOKUMENT.test(navn)) return 'dokumenter'
  return undefined
}

/**
 * The group of a tool the mod moves, or undefined for one it leaves. `liste` undefined: the standard list. `pluss` (T28, 0.2.2): the list is
 * added to the standard list, so a tool on either is moved; without it (the default) the list replaces the standard list. What is never moved
 * (ALDRI) is never moved either way.
 */
export function gruppe(navn: string, liste?: readonly string[], pluss = false): Gruppe | undefined {
  if (ALDRI.some(p => navn.startsWith(p))) return undefined
  if (liste === undefined) return fast_gruppe(navn)
  if (pluss) return fast_gruppe(navn) ?? (liste.some(p => navn.startsWith(p)) ? 'egen' : undefined)
  return liste.some(p => navn.startsWith(p)) ? fast_gruppe(navn) ?? 'egen' : undefined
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
    const nokkel = /^([A-Za-z_][\w-]*)\s*:(.*)$/.exec(l)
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

/** The agents folders to read: of the session's folder and each folder above it, and the user's. */
export function agent_mapper(cwd: unknown, config: unknown, home: unknown): string[] {
  const ut: string[] = []
  if (typeof cwd === 'string' && cwd.startsWith('/')) {
    const deler = cwd.split('/').filter(x => x !== '')
    for (let k = deler.length; k >= 0; k--) ut.push(`/${deler.slice(0, k).map(d => d + '/').join('')}.claude/agents`)
  } else ut.push('.claude/agents')
  if (typeof config === 'string' && config !== '') ut.push(`${config}/agents`)
  if (typeof home === 'string' && home !== '') ut.push(`${home}/.claude/agents`)
  return [...new Set(ut)]
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dollar = any
type Oppforing = { name: string; kind: string }
export const PROSESS: string = crypto.randomUUID()   // this process, in the name of its ledger
let aktiv: boolean | undefined                        // the engine has what the mod needs (X4)
let sett = new Set<string>()                          // the tools on the list looked at in this session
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

/** T19 R3-7: reads every agent file (`*.md`, DYBDE folders down) in the agents folders. A folder or file that cannot be read is let be. */
async function les_agenter($: Dollar, cwd: unknown): Promise<string[]> {
  const liste = (sti: string): Promise<Oppforing[]> => $.fs.list(sti).then((l: Oppforing[]) => l, () => [])
  const ut = new Set<string>()
  const les = async (mappe: string, dybde: number): Promise<void> => {
    for (const f of await liste(mappe)) {
      const sti = `${mappe}/${f.name}`
      if (f.kind === 'dir' && dybde < DYBDE) await les(sti, dybde + 1)
      else if (f.kind !== 'dir' && f.name.endsWith('.md')) {
        for (const m of await $.fs.read(sti).then((t: unknown) => agent_verktoy(String(t)), () => [])) ut.add(m)
      }
    }
  }
  const mapper = agent_mapper(cwd ?? await $.env.get('PWD'), await $.env.get('CLAUDE_CONFIG_DIR'), await $.env.get('HOME'))
  for (const m of mapper) await les(m, 0)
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

export const register: Register = (on, options) => {
  on('session.start', async ($, e, next) => {
    aktiv = await sjekk($)
    if (naa !== undefined) ferdige.push(naa)          // the last session's count line is done
    naa = undefined
    sett = new Set()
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
      const lv = liste_valg((await $.env.get('DFO_TOOLSHED_LISTE')) ?? await $.env.get('DFO_LETT_LISTE'), options?.liste)
      const g = gruppe(e.tool, lv?.liste, lv?.pluss)
      if (g === undefined) return r
      const forste = !sett.has(e.tool)
      sett.add(e.tool)                                              // R3-1: a tool already placed too, so its next description stands
      // described again, or placed already beneath (R3-1: behind ToolSearch; R3-6: held in front by a hook): left as it is
      if (!forste || e.isDeferred === true || r.isDeferred !== undefined) return r
      const holdt = i_agentliste(e.tool, await (agenter ??= les_agenter($, undefined).catch(() => [])))
      if (holdt) tall.agent++                                       // R3-7: an agent's fixed list names it: kept in front
      else {
        tall[g]++
        tall.tegn += typeof r.description === 'string' ? r.description.length : 0
      }
      const antall = GRUPPER.reduce((n, x) => n + tall[x], 0)
      naa = JSON.stringify({ t: await $.clock.now(), hendelse: modus === 'paa' ? 'utsatt' : 'ville_utsatt', antall, ...tall })
      await skriv($)
      return modus === 'paa' && !holdt ? { ...r, isDeferred: true } : r
    } catch { return r }
  }).catch(($, e, next) => next(e))
}
