import { useState, type FormEvent } from 'react'
import './Footer.css'
import { Arrow } from '../lib/ui'
import { media } from '../lib/looks'

export function Footer() {
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const v = String(new FormData(e.currentTarget).get('email') ?? '').trim()
    const valid = /^\S+@\S+\.\S+$/.test(v)
    setOk(valid)
    // TODO: send `v` to your mailing list service here. Nothing is stored yet.
    setMsg(valid ? 'Looks good. Sign-up is not connected yet.' : 'Enter an email address like name@mail.com.')
  }
  return (
    <footer className="footer" id="footer">
      <h2 className="footer__stay">Stay Update</h2>
      <form className="footer__form" noValidate onSubmit={submit}>
        <p>Join our world. Get early access to drops, exclusive collabs, and stories.</p>
        <label>
          <input name="email" type="email" autoComplete="email" placeholder="Enter your email" aria-label="Email" aria-describedby="mail-msg" onChange={() => msg && setMsg('')} />
          <button aria-label="Join"><Arrow /></button>
        </label>
        <p id="mail-msg" className={`footer__msg ${ok ? 'ok' : ''}`} role="status">{msg}</p>
      </form>
      <div className="footer__model" data-rv><img data-plx="50" src={media('look-scarlet.webp')} alt="Model in a red cap and roll neck" /></div>
      <div className="footer__word" data-rv aria-label="Trendora">
        {[...'TRENDORA'].map((c, i) => <span key={i} aria-hidden="true" className={i === 1 || i === 2 ? 'line' : ''} style={{ transitionDelay: `${i * 60}ms` }}>{c}</span>)}
      </div>
      <div className="footer__legal">
        <span>© 2025 Trendora — All Rights Reserved</span>
        <a href="#footer">Privacy Policy <Arrow /></a>
        <a href="#footer">Terms of Service <Arrow /></a>
      </div>
    </footer>
  )
}
