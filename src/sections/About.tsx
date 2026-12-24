import './About.css'
import { Arrow, Rise } from '../lib/ui'
import { media, showLook } from '../lib/looks'
import { scrollToId } from '../lib/motion'

const Brands = ({ hidden }: { hidden?: boolean }) => (
  <div className="strip__set" aria-hidden={hidden}>
    {['FocalPoint', 'Screentime', 'Segment', 'Shutterframe', 'Lightspeed', 'Mastermail'].map((n, i) => (
      <img key={n} src={media(`brand-${i + 1}.svg`)} alt={hidden ? '' : n} />
    ))}
  </div>
)

export function About() {
  return (
    <section className="about" id="about">
      <div className="strip"><div className="strip__run"><Brands /><Brands hidden /><Brands hidden /></div></div>
      <div className="about__word" aria-hidden="true"><span data-plx="80" data-axis="x">TRENDORA</span></div>
      <p className="label about__label" data-rv>About</p>
      <p className="num about__num">/01</p>
      <Rise className="about__title" text="WEARING Trendora IS ABOUT EXPRESSING MORE THAN STYLE." />
      <div className="about__copy" data-rv>
        <h3>/ LATEST PROJECT 2025</h3>
        <p>We believe fashion is more than trends—it’s a language. Every piece we create is about freedom, individuality, and authenticity. Together, we celebrate differences and turn them into a shared culture</p>
        <button className="link" onClick={() => scrollToId('quality')}>More About Us <Arrow /></button>
      </div>
      <button className="card card--a" data-rv data-cursor="Shop" onClick={() => scrollToId('products')}>
        <span className="card__meta"><strong>IDENTITY LINE</strong><span className="card__row"><span>T-Shirt Drop</span><span>Feb 25, 2025</span></span></span>
        <span className="card__pic"><img data-plx="26" src={media('photo-tshirt.webp')} alt="Man in a white t-shirt holding a road bike" /></span>
      </button>
      <button className="card card--b" data-rv data-cursor="See look 07" onClick={() => showLook('puffer')}>
        <span className="card__pic"><img data-plx="26" src={media('photo-jacket.webp')} alt="Woman in a mint puffer coat in front of an orange shutter" /></span>
        <span className="card__meta"><span className="card__row"><span>Jacket Release</span><span>May 10, 2025</span></span><strong>NOISE CONTROL</strong></span>
      </button>
    </section>
  )
}
