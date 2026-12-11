import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Reveal, SectionHeading } from '../showcase/Section'

// The 38s Kime demo film. Vertical, so it sits in a phone-shaped frame next
// to the copy on desktop and fills the width on mobile.
export function DemoVideo() {
  const { t } = useTranslation()
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  const play = () => {
    const v = ref.current
    if (!v) return
    v.muted = false
    void v.play()
  }

  return (
    <section id="demo" className="scroll-mt-16 px-5 py-20 sm:py-28">
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[1fr_auto]">
        <div>
          <SectionHeading kanji="映" title={t('demoVideo.title')} tone="kin" inverted />
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-lg text-shiro/65">{t('demoVideo.body')}</p>
            <ul className="mt-6 space-y-2 text-sm text-shiro/70">
              {(t('demoVideo.points', { returnObjects: true }) as string[]).map((p) => (
                <li key={p} className="flex gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-aka" />
                  {p}
                </li>
              ))}
            </ul>
            <a
              href={(import.meta.env.VITE_EXAMPLE_SITE_URL as string | undefined) ?? 'https://kimeclub.tatamistudio.net'}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-block rounded-full border border-shiro/20 px-6 py-3 font-display text-sm uppercase tracking-wider text-shiro transition-colors hover:border-straw hover:text-straw"
            >
              {t('demoVideo.cta')}
            </a>
          </Reveal>
        </div>
        <Reveal delay={0.15} className="order-first mx-auto w-full max-w-[300px] md:order-none md:max-w-[340px]">
          <div className="relative overflow-hidden rounded-[2.5rem] border-[10px] border-[#0e0c0a] bg-[#0e0c0a] shadow-[0_50px_100px_-40px_rgba(194,54,31,0.55)]">
            <video
              ref={ref}
              src="/media/kime-demo.mp4"
              poster="/media/kime-demo-poster.jpg"
              playsInline
              preload="metadata"
              controls={playing}
              onPlay={() => setPlaying(true)}
              className="block aspect-[9/16] w-full"
            />
            {!playing && (
              <button
                type="button"
                onClick={play}
                aria-label={t('demoVideo.play')}
                className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/10"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-aka shadow-[0_14px_40px_-10px_rgba(194,54,31,0.9)]">
                  <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8 fill-shiro"><path d="M8 5v14l11-7z" /></svg>
                </span>
              </button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
