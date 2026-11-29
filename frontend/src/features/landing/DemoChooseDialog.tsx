import {
  ArrowRight,
  Building2,
  CalendarHeart,
  Check,
  Lock,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../shared/ui/Button.tsx'
import { cx } from '../../shared/ui/cx.ts'
import { Dialog } from '../../shared/ui/Dialog.tsx'
import styles from './DemoChooseDialog.module.css'

export type DemoChoice = 'event' | 'venue'

const CHOICES = [
  { id: 'event', icon: CalendarHeart, points: [1, 2, 3] },
  { id: 'venue', icon: Building2, points: [1, 2, 3] },
] as const

/**
 * "Try Demo" with venues on (mockup #22): planning one's own event, or
 * running a venue. Both open the same sample data; the choice decides where
 * the demo starts, and the other side is a click away inside it.
 */
export function DemoChooseDialog({
  open,
  onClose,
  onStart,
  starting,
  initial = 'event',
}: {
  open: boolean
  onClose: () => void
  onStart: (choice: DemoChoice) => void
  starting: boolean
  initial?: DemoChoice
}) {
  const { t } = useTranslation()
  const [choice, setChoice] = useState<DemoChoice>(initial)

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('landing.choose.title')}
      wide
      footer={
        <div className={styles.footer}>
          <span className={styles.safe}>
            <Lock aria-hidden="true" />
            {t('landing.choose.safe')}
          </span>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            icon={<ArrowRight className={styles.directional} />}
            iconPosition="end"
            loading={starting}
            onClick={() => onStart(choice)}
          >
            {t('landing.choose.start')}
          </Button>
        </div>
      }
    >
      <p className={styles.lead}>{t('landing.choose.lead')}</p>
      <div
        className={styles.choices}
        role="radiogroup"
        aria-label={t('landing.choose.title')}
      >
        {CHOICES.map(({ id, icon: Icon, points }) => {
          const selected = choice === id
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={cx(styles.choice, selected && styles.selected)}
              onClick={() => setChoice(id)}
            >
              <span className={styles.top}>
                <span className={styles.icon} aria-hidden="true">
                  <Icon />
                </span>
                <span className={styles.heading}>
                  <span className={styles.name}>
                    {t(`landing.choose.${id}.title`)}
                    {id === 'venue' && (
                      <span className={styles.new}>
                        <Sparkles aria-hidden="true" />
                        {t('landing.choose.new')}
                      </span>
                    )}
                  </span>
                  <span className={styles.muted}>
                    {t(`landing.choose.${id}.who`)}
                  </span>
                </span>
                <span className={styles.radio} aria-hidden="true" />
              </span>
              <span className={styles.points}>
                {points.map((point) => (
                  <span key={point} className={styles.point}>
                    <Check aria-hidden="true" />
                    {t(`landing.choose.${id}.point${point}`)}
                  </span>
                ))}
              </span>
              <span className={styles.sample}>
                {t(`landing.choose.${id}.sample`)}
              </span>
            </button>
          )
        })}
      </div>
      <p className={styles.switchNote}>{t('landing.choose.switchNote')}</p>
    </Dialog>
  )
}
