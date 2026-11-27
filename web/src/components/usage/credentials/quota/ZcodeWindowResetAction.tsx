import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IconGaugeReset } from '@/components/ui/icons'
import { resetUsageQuota } from '@/lib/api'
import type { QuotaResetCardDisplay } from '../credentialViewModels'
import styles from '../CredentialSections.module.scss'

// fork 特性：zcode 窗口行内重置按钮。
// 上游 v2.1.2 把 CredentialsSection 拆成 quota/ 等子模块，本组件原先内联在
// CredentialsSection.tsx 里；迁移时原样搬到独立模块，供 CredentialQuotaPanel 复用。
const ZCODE_RESETTABLE_WINDOWS = new Set(['five_hour', 'week'])

// ZcodeWindowResetAction 是 zcode 窗口行内的重置按钮：两段式确认，成功后触发行刷新。
export function ZcodeWindowResetAction({ authIndex, resetCard, onAfterReset }: {
  authIndex: string
  resetCard: QuotaResetCardDisplay
  onAfterReset?: (authIndex: string) => Promise<void>
}) {
  const { t } = useTranslation()
  const [phase, setPhase] = useState<'idle' | 'confirm' | 'submitting'>('idle')
  const [outcome, setOutcome] = useState<'success' | 'failed' | null>(null)

  if (!ZCODE_RESETTABLE_WINDOWS.has(resetCard.windowKey)) {
    return null
  }
  const hasCard = resetCard.count > 0
  const title = hasCard
    ? t('usage_stats.zcode_reset_available', { count: String(resetCard.count), earliest: resetCard.earliest || '-' })
    : t('usage_stats.zcode_reset_none')

  const handleExecute = async () => {
    setPhase('submitting')
    try {
      await resetUsageQuota(authIndex, undefined, undefined, undefined, resetCard.windowKey)
      setOutcome('success')
      setPhase('idle')
      try {
        await onAfterReset?.(authIndex)
      } catch {
        // 行刷新失败不影响重置成功提示。
      }
    } catch {
      setOutcome('failed')
      setPhase('idle')
    }
  }

  return (
    <span className={styles.zcodeResetAction} title={title}>
      {outcome === 'success' && <span className={styles.zcodeResetOutcome}>{t('usage_stats.zcode_reset_done')}</span>}
      {outcome === 'failed' && <span className={styles.zcodeResetOutcomeError}>{t('usage_stats.zcode_reset_failed')}</span>}
      {phase === 'confirm' ? (
        <>
          <span className={styles.zcodeResetConfirmLabel}>{t('usage_stats.zcode_reset_confirm')}</span>
          <button type="button" className={styles.zcodeResetButton} disabled={!hasCard} onClick={handleExecute}>{t('usage_stats.zcode_reset_execute')}</button>
          <button type="button" className={styles.zcodeResetButton} onClick={() => { setPhase('idle'); setOutcome(null) }}>{t('common.cancel')}</button>
        </>
      ) : (
        <button
          type="button"
          className={styles.zcodeResetButton}
          disabled={!hasCard || phase === 'submitting'}
          onClick={() => { setOutcome(null); setPhase('confirm') }}
        >
          <IconGaugeReset size={13} />
          {phase === 'submitting' ? t('usage_stats.zcode_reset_submitting') : t('usage_stats.zcode_reset_button', { count: String(resetCard.count) })}
        </button>
      )}
      {hasCard && resetCard.earliest && (
        <span className={styles.zcodeResetEarliest}>{t('usage_stats.zcode_reset_earliest', { earliest: resetCard.earliest })}</span>
      )}
    </span>
  )
}
