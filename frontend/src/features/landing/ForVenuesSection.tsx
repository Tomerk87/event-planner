import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarPlus,
  Check,
  CircleCheck,
  Info,
  LayoutGrid,
  Lock,
  Play,
  User,
  UserPlus,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../shared/ui/Button.tsx'
import styles from './ForVenuesSection.module.css'

const GETS = [
  { id: 'spaces', icon: LayoutGrid },
  { id: 'events', icon: CalendarPlus },
  { id: 'share', icon: UserPlus },
  { id: 'room', icon: Lock },
  { id: 'numbers', icon: BarChart3 },
  { id: 'team', icon: Users },
] as const

/** A small drawn plan for the section's picture: rows of round tables. */
function PlanSketch() {
  return (
    <div className={styles.plan} aria-hidden="true">
      <span className={styles.stage} />
      <div className={styles.tables}>
        {Array.from({ length: 15 }, (_, index) => (
          <span key={index} className={styles.table} />
        ))}
      </div>
    </div>
  )
}

/**
 * The landing page's section for venues (mockup #24), shown when the demo
 * has venues. Marketing only: what a venue gets, who does what, the steps,
 * and the venue demo. No pricing until billing is decided (D111).
 */
export function ForVenuesSection({
  onTryVenueDemo,
  starting,
}: {
  onTryVenueDemo: () => void
  starting: boolean
}) {
  const { t } = useTranslation()
  const tryButton = (
    <Button icon={<Play />} loading={starting} onClick={onTryVenueDemo}>
      {t('landing.venues.try')}
    </Button>
  )

  return (
    <div id="for-venues" className={styles.wrap}>
      <section className={styles.hero} aria-labelledby="for-venues-title">
        <div className={styles.heroText}>
          <span className={styles.tag}>
            <Building2 aria-hidden="true" />
            {t('landing.venues.tag')}
          </span>
          <h2 id="for-venues-title" className={styles.heroTitle}>
            {t('landing.venues.title')}
          </h2>
          <p className={styles.heroLead}>{t('landing.venues.lead')}</p>
          <ul className={styles.heroPoints}>
            {([1, 2, 3] as const).map((point) => (
              <li key={point}>
                <Check aria-hidden="true" />
                {t(`landing.venues.point${point}`)}
              </li>
            ))}
          </ul>
          <div className={styles.heroActions}>
            {tryButton}
            <a href="#venues-how" className={styles.howLink}>
              {t('landing.venues.how')}
            </a>
          </div>
          <p className={styles.heroNote}>
            <Lock aria-hidden="true" />
            {t('landing.venues.note')}
          </p>
        </div>
        <div className={styles.picture} aria-hidden="true">
          <div className={styles.window}>
            <div className={styles.windowBar}>
              <span className={styles.venuePill}>
                <Building2 />
                {t('landing.venues.picture.venue')}
              </span>
            </div>
            <div className={styles.windowBody}>
              <PlanSketch />
              <div className={styles.stats}>
                <span>
                  <strong>350</strong> {t('landing.venues.picture.chairs')}
                </span>
                <span>
                  <strong>212</strong> {t('landing.venues.picture.confirmed')}
                </span>
                <span>
                  <strong>3</strong> {t('landing.venues.picture.events')}
                </span>
              </div>
            </div>
          </div>
          <div className={styles.eventCard}>
            <CalendarCheck />
            <span>
              <strong>{t('landing.venues.picture.event')}</strong>
              <span className={styles.joined}>
                <CircleCheck />
                {t('venueEvents.status.CLIENT_JOINED')}
              </span>
            </span>
          </div>
        </div>
      </section>

      <section className={styles.block} aria-labelledby="venues-get-title">
        <p className={styles.kicker}>{t('landing.venues.get.kicker')}</p>
        <h2 id="venues-get-title" className={styles.blockTitle}>
          {t('landing.venues.get.title')}
        </h2>
        <p className={styles.blockLead}>{t('landing.venues.get.lead')}</p>
        <ul className={styles.gets}>
          {GETS.map(({ id, icon: Icon }) => (
            <li key={id} className={styles.get}>
              <span className={styles.getIcon} aria-hidden="true">
                <Icon />
              </span>
              <h3 className={styles.getTitle}>
                {t(`landing.venues.get.${id}.title`)}
              </h3>
              <p className={styles.muted}>
                {t(`landing.venues.get.${id}.body`)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="venues-roles-title">
        <p className={styles.kicker}>{t('landing.venues.roles.kicker')}</p>
        <h2 id="venues-roles-title" className={styles.blockTitle}>
          {t('landing.venues.roles.title')}
        </h2>
        <p className={styles.blockLead}>{t('landing.venues.roles.lead')}</p>
        <div className={styles.roles}>
          {(['venue', 'client'] as const).map((side) => (
            <div key={side} className={styles.role}>
              <h3 className={styles.roleTitle}>
                <span className={styles.getIcon} aria-hidden="true">
                  {side === 'venue' ? <Building2 /> : <User />}
                </span>
                {t(`landing.venues.roles.${side}.title`)}
              </h3>
              <ul className={styles.roleList}>
                {([1, 2, 3] as const).map((point) => (
                  <li key={point}>
                    <Check aria-hidden="true" />
                    {t(`landing.venues.roles.${side}.point${point}`)}
                  </li>
                ))}
              </ul>
              <p className={styles.roleNote}>
                <Info aria-hidden="true" />
                {t(`landing.venues.roles.${side}.note`)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        id="venues-how"
        className={styles.block}
        aria-labelledby="venues-how-title"
      >
        <p className={styles.kicker}>{t('landing.venues.steps.kicker')}</p>
        <h2 id="venues-how-title" className={styles.blockTitle}>
          {t('landing.venues.steps.title')}
        </h2>
        <ol className={styles.steps}>
          {([1, 2, 3] as const).map((step) => (
            <li key={step} className={styles.step}>
              <span className={styles.stepNumber} aria-hidden="true">
                {step}
              </span>
              <h3 className={styles.getTitle}>
                {t(`landing.venues.steps.step${step}.title`)}
              </h3>
              <p className={styles.muted}>
                {t(`landing.venues.steps.step${step}.body`)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.cta} aria-labelledby="venues-cta-title">
        <span className={styles.ctaIcon} aria-hidden="true">
          <Building2 />
        </span>
        <div className={styles.ctaText}>
          <h2 id="venues-cta-title" className={styles.ctaTitle}>
            {t('landing.venues.cta.title')}
          </h2>
          <p className={styles.muted}>{t('landing.venues.cta.body')}</p>
        </div>
        {tryButton}
      </section>
    </div>
  )
}
