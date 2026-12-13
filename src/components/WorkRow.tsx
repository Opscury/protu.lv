import type { Work } from '../data/works'
import { skills } from '../data/skills'
import type { NodeId } from '../data/skills'
import { isPersonal } from '../site'
import { ui } from '../data/ui'
import { onLinkClick } from '../router'
import type { Lang } from '../types'

type Props = {
  work: Work
  lang: Lang
  active: string | null
  /** Kompaktā kartīte spēļu režģī: attēls augšā, teksts zem tā. */
  compact?: boolean
  /** Virsraksta līmenis: zem grupas virsraksta (h3) darbi ir h4. */
  level?: 'h3' | 'h4'
}

/** Viens darbs sākumlapā. Rinda: liels attēls, teksts blakus. Kartīte: attēls virs teksta.
 *  Klikšķināms ir viss elements. */
function WorkRow({ work, lang, active, compact, level = 'h3' }: Props) {
  const Title = level
  const t = ui[lang]
  // Prasmes, ko šis darbs pierāda — tās pašas, kas līnijām pirmajā skatā.
  const proves = skills.filter((s) => s.proof[work.id as NodeId])
  return (
    <li className={compact ? 'work work-card' : 'work'}>
      <div className="work-media">
        <img src={work.image} alt={work.imageAlt[lang]} loading="lazy" decoding="async" />
      </div>
      <div className="work-body">
        <p className="work-label" data-wip={work.wip || undefined}>{work.label[lang]}</p>
        <Title className="work-title">{work.title}</Title>
        {isPersonal && <p className="work-spec">{work.spec}</p>}
        {isPersonal && proves.length > 0 && (
          <ul className="work-skills" aria-label={t.provesLabel}>
            {proves.map((s) => (
              <li key={s.id} data-active={s.id === active || undefined}>
                {s.word[lang]}
              </li>
            ))}
          </ul>
        )}
        <p className="work-blurb">{work.blurb[lang]}</p>
        <a
          className="work-link"
          href={work.href}
          {...(work.external
            ? { target: '_blank', rel: 'noreferrer' }
            : { onClick: onLinkClick })}
        >
          {work.cta[lang]}
          <span className="sr-only">
            {', '}{work.title}
            {work.external && ` (${t.opensNew})`}
          </span>
        </a>
      </div>
    </li>
  )
}

export default WorkRow
