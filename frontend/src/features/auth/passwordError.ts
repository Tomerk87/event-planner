import type { TFunction } from 'i18next'
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../domain/accounts.ts'
import { isDomainError } from '../../domain/errors.ts'

/**
 * What to tell someone whose new password was refused (D126), by the reason
 * the rules give, from the page's own check or from the server's.
 */
export function passwordError(t: TFunction, error: unknown): string {
  const reason = isDomainError(error, 'VALIDATION')
    ? error.details['reason']
    : undefined
  switch (reason) {
    case 'long':
      return t('auth.errors.passwordLong', { max: PASSWORD_MAX_LENGTH })
    case 'common':
      return t('auth.errors.passwordCommon')
    case 'personal':
      return t('auth.errors.passwordPersonal')
    default:
      return t('auth.errors.passwordLength', { min: PASSWORD_MIN_LENGTH })
  }
}
