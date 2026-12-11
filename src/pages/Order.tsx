import { motion } from 'framer-motion'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AuthShell, FormError, inputClass, labelClass, primaryButton } from '../components/AuthShell'
import { ClubSetupFields, emptySetup, type ClubSetup } from '../components/ClubSetupFields'
import { useAuth } from '../hooks/useAuth'
import { useCreateOrder, usePaddle, useSubmitInquiry, type DomainOption } from '../hooks/useOrders'
import { DOMAIN_EUR, PLANS, planById, type PlanId } from '../lib/paddle'

// Online payment is still being set up: until VITE_ONLINE_PAYMENTS=true every
// order is an inquiry and is paid after we've talked.
const ONLINE_PAYMENTS = import.meta.env.VITE_ONLINE_PAYMENTS === 'true'

const DOMAINS: DomainOption[] = ['subdomain', 'own', 'new']

export function Order() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const navigate = useNavigate()
  const createOrder = useCreateOrder()
  const submitInquiry = useSubmitInquiry()
  const [sent, setSent] = useState(false)
  // The club's setup (halls, groups, coaches...) for plans with the app.
  const [setup, setSetup] = useState<ClubSetup>(emptySetup)
  const { ready, openCheckout } = usePaddle(() => navigate('/account?paid=1'))

  const [form, setForm] = useState({
    contact_name: (session?.user.user_metadata?.full_name as string | undefined) ?? '',
    email: '',
    phone: '',
    club_name: '',
    website: '',
    city: '',
    student_count: '',
    domain: '',
    notes: '',
  })
  const [params] = useSearchParams()
  const [planId, setPlanId] = useState<PlanId>(planById(params.get('plan')).id)
  const plan = planById(planId)
  const [domainOption, setDomainOption] = useState<DomainOption>('subdomain')
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const monthly = plan.monthly + (domainOption === 'new' ? DOMAIN_EUR : 0)
  const today = plan.setup + monthly
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const [mode, setMode] = useState<'inquiry' | 'pay'>('inquiry')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const paying = mode === 'pay' && !plan.quoted
    if (form.notes.trim().length < 10) return setError(t('order.errors.notes'))
    if (paying && !accepted) return setError(t('order.errors.terms'))
    if (paying && !ready) return setError(t('order.errors.payments'))
    if (paying && !session) return navigate('/login?next=/order')
    setError(null)
    const email = session?.user.email ?? form.email.trim()
    const details = {
      contact_name: form.contact_name.trim(),
      email,
      phone: form.phone.trim() || null,
      club_name: form.club_name.trim(),
      city: form.city.trim() || null,
      student_count: form.student_count ? Number(form.student_count) : null,
      domain_option: domainOption,
      domain: domainOption === 'subdomain' ? null : form.domain.trim().toLowerCase() || null,
      notes: form.notes.trim() || null,
      plan: plan.id,
    }
    try {
      if (paying) {
        const id = await createOrder.mutateAsync({ ...details, status: 'pending_payment' })
        openCheckout({ id, email, domain_option: domainOption, plan: plan.id })
      } else {
        // A request goes through the server, signed in or not.
        const withApp = plan.id === 'club' || plan.id === 'club_pro' || plan.id === 'app'
        await submitInquiry.mutateAsync({ ...details, website: form.website, setup: withApp ? setup : undefined })
        if (session) navigate('/account?inquiry=1')
        else setSent(true)
      }
    } catch (err) {
      setError(err instanceof Error && err.message.includes('Too many') ? err.message : t('order.errors.generic'))
    }
  }

  if (sent) {
    return (
      <AuthShell title={t('order.sentTitle')}>
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 leading-relaxed text-shiro/70">
          {t('order.sentBody', { email: form.email.trim() })}
        </motion.p>
        <Link to="/" className={`${primaryButton} mt-8 flex items-center justify-center`}>
          {t('order.backHome')}
        </Link>
      </AuthShell>
    )
  }

  const pending = createOrder.isPending || submitInquiry.isPending

  return (
    <AuthShell title={t('order.title')} wide>
      <p className="mt-2 text-shiro/60">{t('order.subtitle')}</p>
      <form onSubmit={onSubmit} className="mt-7 space-y-5">
        <fieldset>
          <legend className={labelClass}>{t('order.plan')}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {PLANS.map((p) => {
              const active = p.id === planId
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanId(p.id)}
                  aria-pressed={active}
                  className={`relative rounded-2xl border px-3 py-3 text-left transition-colors ${
                    active ? 'border-straw bg-straw/10' : 'border-shiro/10 hover:border-shiro/30'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="plan-ring"
                      className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-straw"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    />
                  )}
                  <span className="block font-display text-sm uppercase tracking-wide text-shiro">{t(`plans.${p.id}.name`)}</span>
                  <span className="mt-1 block text-xs text-straw">
                    {p.quoted ? t('plans.from') + ' ' : ''}
                    {p.monthly} €{t('plans.perMonth')}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-xs text-shiro/50">{t(`plans.${plan.id}.tagline`)}</p>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>{t('order.contactName')}</span>
            <input required maxLength={120} value={form.contact_name} onChange={set('contact_name')} className={inputClass} />
          </label>
          {!session && (
            <label className="block">
              <span className={labelClass}>{t('order.email')}</span>
              <input required type="email" maxLength={200} autoComplete="email" value={form.email} onChange={set('email')} className={inputClass} />
            </label>
          )}
          <label className="block">
            <span className={labelClass}>{t('order.phone')}</span>
            <input type="tel" maxLength={40} value={form.phone} onChange={set('phone')} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>{t('order.clubName')}</span>
            <input required maxLength={120} value={form.club_name} onChange={set('club_name')} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>{t('order.city')}</span>
            <input maxLength={80} value={form.city} onChange={set('city')} className={inputClass} />
          </label>
          {/* Honeypot: hidden from people, filled in by bots. */}
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          <label className={`block ${session ? 'sm:col-span-2' : ''}`}>
            <span className={labelClass}>{t('order.students')}</span>
            <input type="number" min={0} max={5000} value={form.student_count} onChange={set('student_count')} className={inputClass} />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>{t('order.notes')}</span>
          <textarea
            rows={5}
            required
            minLength={10}
            maxLength={2000}
            placeholder={t('order.notesPlaceholder')}
            value={form.notes}
            onChange={set('notes')}
            className={`${inputClass} py-3`}
          />
          <span className="mt-2 block rounded-xl border border-straw/20 bg-straw/5 px-4 py-3 text-xs leading-relaxed text-shiro/60">
            {t('order.extrasNote')}
          </span>
        </label>

        {(plan.id === 'club' || plan.id === 'club_pro' || plan.id === 'app') && (
          <div className="rounded-3xl border border-straw/20 bg-straw/[0.03] p-5">
            <ClubSetupFields value={setup} onChange={setSetup} />
          </div>
        )}

        <fieldset>
          <legend className={labelClass}>{t('pricing.domainTitle')}</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {DOMAINS.map((d) => {
              const active = domainOption === d
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDomainOption(d)}
                  aria-pressed={active}
                  className={`relative rounded-2xl border p-4 pr-9 text-left transition-colors ${
                    active ? 'border-straw bg-straw/10' : 'border-shiro/10 hover:border-shiro/30'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="domain-check"
                      className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-straw text-[11px] text-night"
                    >
                      ✓
                    </motion.span>
                  )}
                  <span className="block font-display text-sm uppercase tracking-wide text-shiro">
                    {t(`pricing.domains.${d}.title`)}
                  </span>
                  <span className="mt-1 block text-xs text-straw">{t(`pricing.domains.${d}.price`)}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        {domainOption !== 'subdomain' && (
          <label className="block">
            <span className={labelClass}>{t('order.domain')}</span>
            <input
              maxLength={120}
              placeholder={t('order.domainPlaceholder')}
              value={form.domain}
              onChange={set('domain')}
              pattern="[A-Za-z0-9.\-]+"
              className={inputClass}
            />
          </label>
        )}

        <div className="flex items-center justify-between rounded-2xl border border-straw/25 bg-night px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.15em] text-shiro/50">
              {plan.quoted || !ONLINE_PAYMENTS ? t('order.quotedSummary') : t('order.summary')}
            </p>
            <p className="mt-1 text-xs text-shiro/40">
              {plan.quoted
                ? t('order.quotedHint', { setup: plan.setup, monthly })
                : t('order.breakdown', { setup: plan.setup, monthly })}
            </p>
          </div>
          <motion.p key={`${plan.id}-${today}`} initial={{ scale: 1.15 }} animate={{ scale: 1 }} className="shrink-0 font-display text-3xl text-shiro">
            {plan.quoted && <span className="mr-1 text-base text-shiro/50">{t('plans.from')}</span>}
            {today} <span className="text-straw">€</span>
          </motion.p>
        </div>

        {!ONLINE_PAYMENTS && (
          <p className="rounded-2xl border border-straw/30 bg-straw/10 px-4 py-3 text-sm leading-relaxed text-shiro/85">{t('order.paymentsSoon')}</p>
        )}

        {!plan.quoted && ONLINE_PAYMENTS && (
        <label className="flex items-start gap-3 text-sm text-shiro/65">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 h-4 w-4 accent-aka" />
          <span>
            {t('order.acceptTerms')}{' '}
            <Link to="/terms" target="_blank" className="text-straw hover:underline">
              {t('footer.terms')}
            </Link>
          </span>
        </label>
        )}

        <FormError message={error} />
        <div className={`grid gap-3 ${plan.quoted || !ONLINE_PAYMENTS ? '' : 'sm:grid-cols-2'}`}>
          <button
            type="submit"
            onClick={() => setMode('inquiry')}
            disabled={pending}
            className={primaryButton}
          >
            {pending && mode === 'inquiry' ? '...' : t('order.sendInquiry')}
          </button>
          {!plan.quoted && ONLINE_PAYMENTS && (
          <button
            type="submit"
            onClick={() => setMode('pay')}
            disabled={pending}
            className="min-h-12 w-full rounded-full border border-straw/50 px-6 font-display text-sm uppercase tracking-wider text-straw transition-colors hover:bg-straw hover:text-night disabled:opacity-60"
          >
            {pending && mode === 'pay' ? t('order.processing') : t('order.submit')}
          </button>
          )}
        </div>
        <p className="text-center text-xs text-shiro/40">{t('order.inquiryHint')}</p>
      </form>
    </AuthShell>
  )
}
