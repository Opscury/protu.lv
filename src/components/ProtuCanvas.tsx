import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties } from 'react'
import { ui } from '../data/ui'
import { cycle, findSkill, skills } from '../data/skills'
import type { NodeId } from '../data/skills'
import { onLinkClick } from '../router'
import type { Lang, Localized } from '../types'

type Work = {
  id: NodeId
  title: string
  image?: string
  alt?: Localized
  href: string
  external?: boolean
  /** Attēls iztur stāvo (0.82) kadrējumu: der augstajai vietai kreisajā augšējā stūrī. */
  tall?: boolean
  /** object-position; noklusējums ir augša (ekrānuzņēmumiem). */
  pos?: string
}

/** Darbi, kas var parādīties ap ievadlauku. Attēli — īsti ekrānuzņēmumi un foto no public/work. */
const WORK: Record<NodeId, Work> = {
  silva: {
    id: 'silva',
    title: 'Bistro Silva',
    image: '/work/silva/new-home-mobile.webp',
    alt: { lv: 'Bistro Silva jaunā sākumlapa telefonā', en: 'The rebuilt Bistro Silva home page on a phone' },
    href: '/darbi/silva/',
  },
  anda: {
    id: 'anda',
    title: 'Anda Viška',
    image: '/work/anda/new-home-desktop.webp',
    alt: { lv: 'Andas Viškas portfolio sākumlapa', en: 'Anda Viška’s portfolio home page' },
    href: '/darbi/anda/',
  },
  vizium: {
    id: 'vizium',
    title: 'VIZIUM',
    image: '/work/vizium/vizium-15.webp',
    alt: { lv: 'Interaktīvs eksponāts VIZIUM centrā', en: 'Interactive exhibit at VIZIUM' },
    href: '/darbi/vizium/',
  },
  senciems: {
    id: 'senciems',
    title: 'Senciems',
    image: '/work/senciems/senciems-poster.webp',
    alt: { lv: 'Senciems, ciema skats spēlē', en: 'Senciems, the village in the game' },
    href: 'https://senciems.protu.lv',
    external: true,
  },
  meiju: {
    id: 'meiju',
    title: 'Meiju Autoserviss',
    image: '/work/meiju/home-desktop.webp',
    alt: { lv: 'Meiju Autoserviss mājaslapa', en: 'The Meiju Autoserviss home page' },
    href: 'https://meijuserviss.lv',
    external: true,
  },
  clc: {
    id: 'clc',
    title: 'Couple Last Conductors',
    image: '/work/clc/clc-capsule.webp',
    alt: { lv: 'Couple Last Conductors, vilciena vagons naktī', en: 'Couple Last Conductors, a train car at night' },
    href: 'https://store.steampowered.com/app/1969040/Couple_Last_Conductors/',
    external: true,
  },
  dyp: {
    id: 'dyp',
    title: 'Defend Your Planet',
    image: '/work/dyp/dyp-planet.webp',
    alt: { lv: 'Smaidoša planēta spēlē Defend Your Planet', en: 'The grinning planet in Defend Your Planet' },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.DefendYourPlanet',
    external: true,
    tall: true,
    pos: '58% center',
  },
  cheeks: {
    id: 'cheeks',
    title: 'Cheeks and the Cat',
    image: '/work/cheeks/cheeks-screens.webp',
    alt: { lv: 'Cheeks and the Cat, kāmis ritenī un kaķis kastē', en: 'Cheeks and the Cat, a hamster in a wheel and a cat in a box' },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.Cheeks',
    external: true,
    pos: 'center',
  },
  rts3d: {
    id: 'rts3d',
    title: '2 Player RTS Game 3D',
    image: '/work/rts3d/rts3d-battle.webp',
    alt: { lv: 'Kauja trīs joslās spēlē 2 Player RTS Game 3D', en: 'A three-lane battle in 2 Player RTS Game 3D' },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.TwoPlayerRTSGamePremium',
    external: true,
    pos: 'center',
  },
  mail: { id: 'mail', title: 'mail.protu.lv', href: '#contact' },
}

/** Četras vietas ap ievadlauku (nosauktas pēc darba, kas tur stāv sākumā) un pasta čips.
 *  Vietas nekustas, tāpēc līnijas paliek uz vietas; mainās tikai tas, kurš darbs vietā redzams. */
const SLOTS = ['silva', 'anda', 'vizium', 'senciems'] as const
type SlotId = (typeof SLOTS)[number] | 'mail'
const PLACES: SlotId[] = [...SLOTS, 'mail']
/** Darbi bez savas vietas: ienāk, kad ierakstītā prasme tos pierāda, bet vietas saimnieks ne. */
const EXTRA: NodeId[] = ['meiju', 'clc', 'dyp', 'cheeks', 'rts3d']
/** Kurā secībā brīvās vietas piepilda; augstā (silva) pēdējā, ja nav stāvam kadram derīga darba. */
const FILL: SlotId[] = ['vizium', 'anda', 'senciems', 'silva']

type Proof = Partial<Record<NodeId, Localized>>
type Seats = Record<SlotId, NodeId>
const HOME: Seats = { silva: 'silva', anda: 'anda', vizium: 'vizium', senciems: 'senciems', mail: 'mail' }

/** Kurš darbs stāv kurā vietā, kad ierakstīta prasme: saimnieki, kas to pierāda, paliek;
 *  pārējās vietās ienāk citi pierādījumi. Tā "Protu spēles" parāda spēles, nevis pelēkas mājaslapas. */
function seat(proof: Proof): Seats {
  const out: Seats = { ...HOME }
  const free = FILL.filter((slot) => !proof[slot as NodeId])
  const extra = EXTRA.filter((id) => proof[id])
  if (free.includes('silva')) {
    const i = extra.findIndex((id) => WORK[id].tall)
    if (i >= 0) {
      out.silva = extra.splice(i, 1)[0]
      free.splice(free.indexOf('silva'), 1)
    }
  }
  for (const slot of free) {
    const next = extra.shift()
    if (!next) break
    out[slot] = next
  }
  return out
}

type Tuning = { hold: number; settle: number; fade: number }
/** Cik ilgi vārds stāv, cik ilgi prasmei jānostāv, pirms darbi mainās vietām, un cik gara ir maiņa. */
const TUNING: Tuning = { hold: 3600, settle: 220, fade: 420 }
const TUNE_KEY = 'protu-canvas-tuner-v1'
const DEV = import.meta.env.DEV

function loadTuning(): Tuning {
  if (!DEV) return TUNING
  try {
    return { ...TUNING, ...JSON.parse(localStorage.getItem(TUNE_KEY) ?? '{}') }
  } catch {
    return TUNING
  }
}

/** room: cik rakstzīmju uzrakstam ir vietas, pirms tas uzkāpj blakus darbam (Infinity = nav šķēršļu). */
type Wire = { id: SlotId; d: string; lx: number; ly: number; align: 'start' | 'end' | 'center'; room: number }

const TYPE_MS = 70
const ERASE_MS = 35

/** Nosaukums pelēkajai līnijai, kad darbs ierakstīto prasmi nepierāda. */
const NAME: Partial<Record<NodeId, Localized>> = {
  silva: { lv: 'Bistro Silva · koncepts', en: 'Bistro Silva · concept' },
  anda: { lv: 'Anda Viška · portfolio', en: 'Anda Viška · portfolio' },
  vizium: { lv: 'VIZIUM · eksponāti', en: 'VIZIUM · exhibits' },
  senciems: { lv: 'Senciems · spēle', en: 'Senciems · game' },
  meiju: { lv: 'Meiju Autoserviss · vietne', en: 'Meiju Autoserviss · website' },
  clc: { lv: 'Couple Last Conductors · Steam', en: 'Couple Last Conductors · Steam' },
  dyp: { lv: 'Defend Your Planet · spēle', en: 'Defend Your Planet · game' },
  cheeks: { lv: 'Cheeks and the Cat · spēle', en: 'Cheeks and the Cat · game' },
  rts3d: { lv: '2 Player RTS 3D · spēle', en: '2 Player RTS 3D · game' },
  mail: { lv: 'pasta serveris', en: 'mail server' },
}

/** Zem darba nosaukuma uzrakstam nevajag atkārtot projekta vārdu. */
const SHORT: Partial<Record<NodeId, string>> = {
  silva: 'Silva',
  anda: 'Anda',
  vizium: 'VIZIUM',
  senciems: 'Senciems',
  meiju: 'Meiju',
  clc: 'Couple Last Conductors',
  dyp: 'Defend Your Planet',
  cheeks: 'Cheeks and the Cat',
  rts3d: '2 Player RTS 3D',
}
const short = (text: string, id: NodeId): string => (SHORT[id] && text.startsWith(SHORT[id] + ' · ') ? text.slice(SHORT[id]!.length + 3) : text)

/** Uzraksts pie līnijas. Ja pilnajam nav vietas: pelēkajam paliek projekta vārds, pierādījumam teksts bez vārda. */
function fit(text: string, id: NodeId, room: number, kind: 'name' | 'proof'): string {
  if (text.length <= room) return text
  if (kind === 'name') return SHORT[id] ?? text.split(' · ')[0]
  return short(text, id)
}

/** Rāmis ar attēlu. Kad vietā ienāk cits darbs, iepriekšējais attēls paliek fonā, kamēr jaunais uzpeld. */
function Frame({ work, lang }: { work: Work; lang: Lang }) {
  const [pair, setPair] = useState<{ cur: Work; prev: Work | null }>({ cur: work, prev: null })
  if (pair.cur.id !== work.id) setPair({ cur: work, prev: pair.cur })
  const prev = pair.prev
  return (
    <span className="protu-frame">
      <span
        className="protu-shot"
        style={prev?.image ? { backgroundImage: `url(${prev.image})`, backgroundPosition: prev.pos ?? 'top' } : undefined}
      >
        <img
          key={work.id}
          className={prev ? 'protu-swap' : undefined}
          src={work.image}
          alt={work.alt?.[lang] ?? ''}
          decoding="async"
          style={work.pos ? { objectPosition: work.pos } : undefined}
        />
      </span>
    </span>
  )
}

function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Elkoņa līnija ar noapaļotu stūri: vertikāli no virsraksta, tad horizontāli uz darbu. */
function elbow(sx: number, sy: number, ex: number, ey: number) {
  const r = Math.min(16, Math.abs(ex - sx) / 2, Math.abs(ey - sy) / 2)
  const dx = Math.sign(ex - sx)
  const dy = Math.sign(ey - sy)
  return `M${sx},${sy} V${ey - dy * r} Q${sx},${ey} ${sx + dx * r},${ey} H${ex}`
}

/** Tikai izstrādes režīmā (npm run dev:valdis): slīdņi vārda turēšanai un darbu maiņai. */
function CanvasTuner({ value, onChange }: { value: Tuning; onChange: (v: Tuning) => void }) {
  const set = (k: keyof Tuning, n: number) => {
    const next = { ...value, [k]: n }
    try {
      localStorage.setItem(TUNE_KEY, JSON.stringify(next))
    } catch {
      // Bez krātuves slīdņi strādā līdz pārlādei.
    }
    onChange(next)
  }
  const rows: [keyof Tuning, string, number, number, number][] = [
    ['hold', 'word hold, ms', 1200, 8000, 100],
    ['settle', 'swap delay, ms', 0, 800, 10],
    ['fade', 'swap fade, ms', 0, 1500, 10],
  ]
  return (
    <div
      style={{
        position: 'absolute', zIndex: 20, right: 12, bottom: 12, width: 230, padding: '10px 12px',
        borderRadius: 10, background: 'rgb(17 18 20 / 0.92)', color: '#ddd', font: '12px/1.3 system-ui, sans-serif',
      }}
    >
      <strong>Canvas tuner (dev only)</strong>
      {rows.map(([k, label, min, max, step]) => (
        <label key={k} style={{ display: 'block', marginTop: 8 }}>
          {label}: {value[k]}
          <input
            type="range" min={min} max={max} step={step} value={value[k]}
            onChange={(e) => set(k, Number(e.target.value))}
            style={{ display: 'block', width: '100%' }}
          />
        </label>
      ))}
      <button type="button" onClick={() => onChange(TUNING)} style={{ marginTop: 8 }}>reset</button>
    </div>
  )
}

type Props = { lang: Lang; onSkill?: (id: string | null) => void }

function ProtuCanvas({ lang, onSkill }: Props) {
  const t = ui[lang]
  const [reduced] = useState(reducedMotion)
  const first = skills.find((s) => s.id === cycle[0])!
  const [value, setValue] = useState(() => (reduced ? first.word[lang] : ''))
  const [auto, setAuto] = useState(!reduced)
  const [tune, setTune] = useState<Tuning>(loadTuning)
  const [wires, setWires] = useState<Wire[]>([])
  // Rakstīšana notiek tikai tad, kad pirmais skats ir redzams.
  const [onScreen, setOnScreen] = useState(true)

  const canvas = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const center = useRef<HTMLDivElement>(null)
  const help = useRef<HTMLParagraphElement>(null)
  const verb = useRef<HTMLSpanElement>(null)
  const field = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)
  // Vidējā ekrānā: viena līnija no vārda pasvītrojuma līdz saraksta mugurkaulam.
  const [link, setLink] = useState<string | null>(null)
  const nodes = useRef<Partial<Record<SlotId, HTMLElement | null>>>({})

  const skill = findSkill(value)
  const proof: Proof = skill?.proof ?? {}
  // Vietas maina tikai prasme, kas brīdi nostāvējusi: rakstot "de…" pa ceļam trāpās "devops",
  // un darbiem nav jālēkā katram burtam līdzi. Kad lauks ir tukšs, pēdējie darbi paliek.
  const [seated, setSeated] = useState<string | null>(null)
  const seats = seat(skills.find((s) => s.id === seated)?.proof ?? {})
  const proofAt = (slot: SlotId) => proof[seats[slot]]
  const skillId = skill?.id ?? null
  useEffect(() => {
    if (!skillId || skillId === seated) return
    const timer = window.setTimeout(() => setSeated(skillId), reduced ? 0 : tune.settle)
    return () => window.clearTimeout(timer)
  }, [skillId, seated, reduced, tune.settle])

  // Pārējie attēli ielādējas pēc lapas, lai maiņa nav tukšs rāmis.
  useEffect(() => {
    let idle = 0
    const warm = () => {
      idle = window.setTimeout(() => {
        for (const id of EXTRA) {
          const src = WORK[id].image
          if (src) new Image().src = src
        }
      }, 1200)
    }
    if (document.readyState === 'complete') warm()
    else window.addEventListener('load', warm, { once: true })
    return () => {
      window.clearTimeout(idle)
      window.removeEventListener('load', warm)
    }
  }, [])
  const typedSomething = value.trim().length >= 2

  useEffect(() => {
    onSkill?.(skill?.id ?? null)
  }, [skill?.id, onSkill])

  // Automātiskā rakstīšana: ieraksta vārdu, pagaida, izdzēš, nākamais.
  // Apstājas, tiklīdz apmeklētājs pieskaras laukam.
  useEffect(() => {
    if (!auto || !onScreen) return
    let alive = true
    let timer = 0
    let index = 0
    const words = cycle.map((id) => skills.find((s) => s.id === id)!.word[lang])
    const wait = (ms: number) => new Promise<void>((r) => { timer = window.setTimeout(r, ms) })

    ;(async () => {
      await wait(500)
      while (alive) {
        const word = words[index % words.length]
        for (let i = 1; i <= word.length && alive; i++) {
          setValue(word.slice(0, i))
          await wait(TYPE_MS)
        }
        await wait(tune.hold)
        for (let i = word.length - 1; i >= 0 && alive; i--) {
          setValue(word.slice(0, i))
          await wait(ERASE_MS)
        }
        await wait(260)
        index++
      }
    })()

    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [auto, lang, onScreen, tune.hold])

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  function takeOver() {
    if (!auto) return
    setAuto(false)
    // Atstāj pašreizējo vārdu, lai apmeklētājs var to labot vai dzēst.
    if (!findSkill(value)) setValue('')
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    setAuto(false)
    setValue(e.target.value)
  }

  // Līnijas: izmēra izkārtojumu un uzzīmē ceļu no ievadlauka uz katru darbu.
  // Ģeometrija nav atkarīga no ierakstītā vārda — līnijas stāv uz vietas,
  // mainās tikai to krāsa un uzraksts. Tāpēc pārmēra tikai, mainoties izmēram vai valodai.
  const measure = useCallback(() => {
    const box = canvas.current?.getBoundingClientRect()
    const h = head.current?.getBoundingClientRect()
    const v = verb.current?.getBoundingClientRect()
    const hp = help.current?.getBoundingClientRect()
    if (box && window.matchMedia('(min-width: 40rem) and (max-width: 63.99rem)').matches) {
      setWires([])
      const fr = field.current?.getBoundingClientRect()
      const lr = list.current?.getBoundingClientRect()
      if (!fr || !lr) {
        setLink(null)
        return
      }
      const spineX = lr.left - box.left + parseFloat(getComputedStyle(list.current!).getPropertyValue('--spine-x')) * 16
      const y = fr.bottom - box.top - 1
      const top = lr.top - box.top
      // No vārda sākuma pa pasvītrojumu uz labo pusi, tad ar noapaļotu stūri līdz sarakstam.
      const x0 = fr.left - box.left
      const dy = Math.sign(top - y)
      const r = Math.min(14, Math.abs(top - y), Math.abs(spineX - x0) / 2)
      setLink(r < 2 ? `M${x0},${y} H${spineX}` : `M${x0},${y} H${spineX - r} Q${spineX},${y} ${spineX},${y + dy * r} V${top}`)
      return
    }
    setLink(null)
    if (!box || !h || !v || !hp || !window.matchMedia('(min-width: 64rem)').matches) {
      setWires([])
      return
    }
    // Iedomāta virsraksta kaste: "Protu" + garākā vārda vieta aiz tā.
    const hx = v.left - box.left
    const hw = v.width * 2.3
    const hy = h.top - box.top
    const hcx = hx + hw / 2
    const hcy = hy + h.height / 2
    const below = hp.bottom - box.top + 4
    const clampX = (x: number) => Math.min(Math.max(x, hx + 24), hx + hw - 24)
    const clampHint = (x: number) => Math.min(Math.max(x, hx + 10), hx + hw * 0.8)
    // Uzraksta vieta: garākais teksts, kas šim darbam jebkad var parādīties.
    const tagSize = Math.min(13.5, Math.max(12, box.width * 0.0095)) // = --tag-size clamp(12px, 0.95cqw, 13.5px)
    // Vietā var stāvēt jebkurš darbs, tāpēc rēķina ar garāko uzrakstu no visiem.
    const longest = Math.max(
      ...(Object.keys(WORK) as NodeId[]).map((id) =>
        Math.max((NAME[id]?.[lang] ?? '').length, ...skills.map((sk) => sk.proof[id]?.[lang].length ?? 0)),
      ),
    )
    const charW = tagSize * 0.6
    const tagW = longest * charW + 40
    const next: Wire[] = []

    for (const id of PLACES) {
      const el = nodes.current[id]
      if (!el) continue
      const r = el.getBoundingClientRect()
      const t = { l: r.left - box.left, r: r.right - box.left, t: r.top - box.top, b: r.bottom - box.top }
      const tcx = (t.l + t.r) / 2
      const tcy = (t.t + t.b) / 2
      const left = tcx < hcx

      if (tcy < hcy) {
        // Augšā: no virsraksta augšmalas uz augšu, tad uz sāniem.
        const ex = left ? t.r + 12 : t.l - 12
        // Kreisā augšējā līnija vienmēr paliek pa kreisi no labās, lai tās nekad nekrustojas.
        const sx = left
          ? Math.min(clampX(Math.max(hx + hw * 0.3, ex + tagW)), hx + hw * 0.42)
          : Math.max(clampX(Math.min(hx + hw * 0.62, ex - tagW)), hx + hw * 0.52)
        const sy = hy - 6
        const ey = Math.min(t.t + (t.b - t.t) * 0.22, sy - 56)
        next.push({ id, d: elbow(sx, sy, ex, ey), lx: left ? ex + 10 : ex - 10, ly: ey, align: left ? 'start' : 'end', room: Infinity })
      } else if (t.l < hx + hw && t.r > hx) {
        // Tieši zem virsraksta: līkne uz leju, uzraksts virs rāmja.
        const sx = clampHint(tcx + 60)
        const sy = below
        const ey = t.t - 40
        next.push({
          id,
          d: `M${sx},${sy} C${sx},${(sy + ey) / 2} ${tcx},${(sy + ey) / 2 - 10} ${tcx},${ey}`,
          lx: tcx,
          ly: t.t - 22,
          align: 'center',
          room: (t.r - t.l + 48) / charW,
        })
      } else {
        // Zemāk sānos: uz leju, tad uz sāniem līdz darbam.
        const ex = left ? t.r + 12 : t.l - 12
        // Vertikālā līnija nedrīkst iet cauri citam darbam zem virsraksta.
        const others = (Object.keys(nodes.current) as SlotId[])
          .filter((o) => o !== id)
          .map((o) => nodes.current[o]?.getBoundingClientRect())
          .filter((o): o is DOMRect => Boolean(o) && o!.top - box.top > below)
        const wall = left
          ? Math.min(Infinity, ...others.map((o) => o.left - box.left).filter((x) => x > ex)) - 18
          : Math.max(-Infinity, ...others.map((o) => o.right - box.left).filter((x) => x < ex)) + 18
        let sx = clampHint(left ? Math.max(hx + hw * 0.2, ex + tagW) : Math.min(hx + hw * 0.85, ex - tagW))
        sx = clampHint(left ? Math.min(sx, wall) : Math.max(sx, wall))
        const sy = below
        const ey = Math.max(t.t + (t.b - t.t) * 0.5, sy + 40)
        next.push({ id, d: elbow(sx, sy, ex, ey), lx: left ? ex + 10 : ex - 10, ly: ey, align: left ? 'start' : 'end', room: (Math.abs(ex - sx) + 2) / charW })
      }
    }
    setWires(next)
  }, [lang])

  useLayoutEffect(measure, [measure])

  useEffect(() => {
    const ro = new ResizeObserver(() => measure())
    if (canvas.current) ro.observe(canvas.current)
    if (center.current) ro.observe(center.current)
    // Burtu forma maina virsraksta izmēru; darbi uzpeld ar kustību — pārmēra pēc tam.
    document.fonts?.ready.then(() => measure())
    window.addEventListener('load', measure)
    window.addEventListener('resize', measure)
    const settle = window.setTimeout(measure, 1400)
    return () => {
      ro.disconnect()
      window.clearTimeout(settle)
      window.removeEventListener('load', measure)
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  const lastMatch = PLACES.reduce((last, slot, i) => (proofAt(slot) ? i : last), -1)
  const state = (slot: SlotId) => (!typedSomething ? 'idle' : proofAt(slot) ? 'on' : 'off')

  return (
    <header className="protu" ref={canvas} style={{ '--swap-ms': `${tune.fade}ms` } as CSSProperties}>
      <svg className="protu-wires" aria-hidden="true">
        <defs>
          {(['on', 'off'] as const).map((k) => (
            <marker key={k} id={`protu-arrow-${k}`} className={`protu-arrow-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1,1 L9,5 L1,9" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          ))}
        </defs>
        {link && <path className={`protu-wire protu-link${lastMatch >= 0 ? ' is-on' : ''}`} d={link} pathLength={1} />}
        {wires.map((w, i) => (
          <path
            key={w.id}
            className={`protu-wire${proofAt(w.id) ? ' is-on' : ''}`}
            d={w.d}
            pathLength={1}
            markerEnd={`url(#protu-arrow-${proofAt(w.id) ? 'on' : 'off'})`}
            style={{ animationDelay: `${i * 90}ms` }}
          />
        ))}
      </svg>

      {wires.map((w, i) => (
        <span
          key={w.id}
          className={`protu-tag protu-tag-${w.align}`}
          data-on={proofAt(w.id) ? true : undefined}
          aria-hidden="true"
          style={{ left: w.lx, top: w.ly, animationDelay: `${180 + i * 90}ms` }}
        >
          <span className="protu-tag-name">{fit(NAME[seats[w.id]]?.[lang] ?? '', seats[w.id], w.room, 'name')}</span>
          <span className="protu-tag-proof">{fit(proofAt(w.id)?.[lang] ?? '', seats[w.id], w.room, 'proof')}</span>
        </span>
      ))}

      <div className="protu-center" ref={center}>
        <h1 className="protu-head" ref={head}>
          <label className="protu-line">
            <span className="protu-verb" ref={verb}>Protu</span>
            <span className="protu-field" ref={field}>
              <span className="protu-mirror" aria-hidden="true">{value || ' '}</span>
              <input
                className="protu-input"
                type="text"
                value={value}
                onChange={onChange}
                onFocus={takeOver}
                onPointerDown={takeOver}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                enterKeyHint="done"
                size={1}
                aria-label={t.inputLabel}
                aria-describedby="protu-help"
              />
              {auto && <span className="protu-caret" aria-hidden="true" />}
            </span>
          </label>
        </h1>
        <p className="protu-help" id="protu-help" ref={help}>
          {typedSomething && !skill ? (
            <>
              {t.noMatch} <a href="#contact">{t.noMatchLink}</a>
            </>
          ) : (
            t.tryHint
          )}
        </p>
        <p className="sr-only" aria-live="polite">
          {skill && !auto
            ? Object.keys(proof)
                .map((id) => proof[id as NodeId]?.[lang])
                .join('. ')
            : ''}
        </p>
      </div>

      {/* Platā ekrānā saraksts "izšķīst" (display: contents) un darbi stāv ap ievadlauku;
          telefonā tas ir kolonna ar vertikālu mugurkaulu un atzariem uz atbilstošajiem darbiem. */}
      <div className="protu-list" ref={list} data-on={lastMatch >= 0 || undefined}>
        {PLACES.map((slot, i) => {
          const n = WORK[seats[slot]]
          const p = proofAt(slot)
          return (
            <a
              key={slot}
              ref={(el) => { nodes.current[slot] = el }}
              className={`protu-node protu-node-${slot}`}
              data-state={state(slot)}
              data-spine={lastMatch < 0 ? undefined : i < lastMatch ? 'through' : i === lastMatch ? 'end' : undefined}
              href={n.href}
              {...(n.external ? { target: '_blank', rel: 'noreferrer' } : n.image ? { onClick: onLinkClick } : {})}
            >
              <span className="protu-rail" aria-hidden="true" />
              {n.image ? (
                <Frame work={n} lang={lang} />
              ) : (
                <span className="protu-chip">
                  <span className="protu-chip-dot" aria-hidden="true" />
                  <span className="protu-chip-text">{n.title}</span>
                </span>
              )}
              <span className="protu-node-text">
                <span className="protu-node-title">
                  {n.title}
                  {n.external && <span className="sr-only"> ({t.opensNew})</span>}
                </span>
                <span className="protu-node-proof" aria-hidden="true">
                  {p ? short(p[lang], n.id) : (NAME[n.id]?.[lang].split(' · ').slice(1).join(' · ') ?? '')}
                </span>
              </span>
            </a>
          )
        })}
      </div>

      <div className="protu-intro">
        <p>{t.intro}</p>
        {t.gloss && <p className="protu-gloss">{t.gloss}</p>}
        <a className="protu-mail" href="mailto:valdis@protu.lv">valdis@protu.lv</a>
      </div>

      {DEV && <CanvasTuner value={tune} onChange={setTune} />}
    </header>
  )
}

export default ProtuCanvas
