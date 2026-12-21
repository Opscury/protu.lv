import { type FormEvent, useState } from 'react'
import { servicesPage } from '../data/services'
import { CONTACT_EMAIL, sendForm } from '../contact'
import { track } from '../track'
import type { Lang, Localized } from '../types'

type Props = {
  lang: Lang
  /** Tāme, ko lasītājs izvēlējās sūtīt līdzi. */
  choice: Localized | null
  onDrop: () => void
}

/** The end of /pakalpojumi/: three fields for a free sketch, with the plain address beside them. */
function SketchForm({ lang, choice, onDrop }: Props) {
  const t = servicesPage.form
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const [sentTo, setSentTo] = useState('')
  const [copied, setCopied] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setStatus('sending')
    try {
      await sendForm(data)
      setSentTo(String(data.get('email')))
      setStatus('sent')
      form.reset()
      onDrop()
      track('sketch-sent')
    } catch {
      setStatus('failed')
      track('sketch-failed')
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
      track('email-copied')
    } catch {
      // No clipboard access: the address is on the page as selectable text.
    }
  }

  return (
    <section className="svo-close" id="contact" aria-labelledby="svo-close-title">
      <div className="svo-close-text">
        <h2 id="svo-close-title">{t.title[lang]}</h2>
        <p>{t.lead[lang]}</p>
        <div className="svo-direct">
          <span>{t.direct[lang]}</span>
          <a className="svo-email" href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          <button type="button" className="svo-copy" onClick={copy}>
            <span aria-live="polite">{(copied ? t.copied : t.copy)[lang]}</span>
          </button>
        </div>
      </div>

      <form className="contact-form svo-form" onSubmit={submit}>
        {choice && (
          <div className="svo-choice">
            <p>
              {t.chosen[lang]}: <strong>{choice[lang]}</strong>
            </p>
            <button type="button" onClick={onDrop}>
              {t.drop[lang]}
            </button>
            {/* Pastkastē vienmēr latviski. */}
            <input type="hidden" name="izvele" value={choice.lv} />
          </div>
        )}
        <input type="hidden" name="_subject" value="Pieteikums: bezmaksas skice" />
        <input className="svo-trap" type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <label>
          <span>{t.email[lang]}</span>
          <input required type="email" name="email" autoComplete="email" />
        </label>
        <label>
          <span>{t.link[lang]}</span>
          <input required name="lapa" autoComplete="off" aria-describedby="svo-link-hint" />
          <small id="svo-link-hint">{t.linkHint[lang]}</small>
        </label>
        <label>
          <span>
            {t.message[lang]} <small>({t.optional[lang]})</small>
          </span>
          <textarea name="message" rows={4} />
        </label>
        <button className="action action-primary" type="submit" disabled={status === 'sending'}>
          {(status === 'sending' ? t.sending : t.send)[lang]}
        </button>
        <p className={`contact-status ${status === 'sent' ? 'succeeded' : status}`} aria-live="polite">
          {status === 'sent' && `${t.sent[lang]} ${sentTo}.`}
          {status === 'failed' && t.failed[lang]}
        </p>
      </form>
    </section>
  )
}

export default SketchForm
