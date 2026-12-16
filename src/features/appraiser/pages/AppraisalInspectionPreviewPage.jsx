import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { AppraiserPageShell } from '@/features/appraiser/components/AppraiserPageShell'
import { EvidenceDropzone } from '@/features/appraiser/components/EvidenceDropzone'

const STEPS = ['pricing', 'condition', 'evidence']
const CHECKS = ['exterior', 'display', 'power', 'connectivity', 'controls', 'accessories']
const RESULTS = ['PASS', 'FAIL', 'NOT_TESTED', 'NOT_APPLICABLE']

function PreviewField({ label, required = false, multiline = false, rows = 3 }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-foreground">
      <span>
        {label} {required && <span className="text-destructive">*</span>}
      </span>
      {multiline ? (
        <textarea
          rows={rows}
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      ) : (
        <input className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      )}
    </label>
  )
}

export function AppraisalInspectionPreviewPage() {
  const { t } = useTranslation()
  const [step, setStep] = useState('pricing')
  const [evidence, setEvidence] = useState([])
  return (
    <AppraiserPageShell
      title={t('appraiser.inspectionPreview.title')}
      description={t('appraiser.inspectionPreview.description')}
    >
      <div className="mx-auto max-w-5xl space-y-5">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t('appraiser.inspectionPreview.assignmentLabel')}
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                {t('appraiser.inspectionPreview.title')}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('appraiser.inspectionPreview.productNotLoaded')}
              </p>
            </div>
            <span className="rounded-full border border-info/30 bg-info/10 px-3 py-1 text-xs font-semibold text-info">
              {t('appraiser.inspectionPreview.previewBadge')}
            </span>
          </div>
          <div
            role="status"
            className="mt-5 rounded-xl border border-info/30 bg-surface-subtle px-4 py-3 text-sm leading-6 text-muted-foreground"
          >
            {t('appraiser.inspectionPreview.previewNotice')}
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {['productName', 'brandModel', 'category'].map((key) => (
              <div key={key} className="rounded-xl border border-border bg-background px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">
                  {t(`appraiser.inspectionPreview.fields.${key}`)}
                </dt>
                <dd className="mt-1 text-sm font-medium text-muted-foreground">
                  {t('appraiser.inspectionPreview.notLoaded')}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <nav
          className="grid grid-cols-3 gap-2"
          aria-label={t('appraiser.assignmentDetail.reportStepsLabel')}
        >
          {STEPS.map((stepKey, index) => (
            <button
              key={stepKey}
              type="button"
              aria-current={step === stepKey ? 'step' : undefined}
              onClick={() => setStep(stepKey)}
              className={`min-h-12 rounded-xl border px-3 py-2 text-left transition-colors sm:px-4 ${step === stepKey ? 'border-foreground bg-surface-subtle text-foreground ring-1 ring-foreground' : 'border-border bg-card text-muted-foreground hover:text-foreground'}`}
            >
              <span className="block text-[10px] uppercase tracking-wide opacity-70">
                {t('appraiser.assignmentDetail.stepLabel', { number: index + 1 })}
              </span>
              <span className="mt-0.5 block text-sm font-semibold">
                {t(`appraiser.assignmentDetail.steps.${stepKey}`)}
              </span>
            </button>
          ))}
        </nav>

        {step === 'pricing' && (
          <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {t('appraiser.assignmentDetail.steps.pricing')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('appraiser.inspectionPreview.pricingHint')}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <PreviewField label={t('appraiser.inspectionPreview.marketValue')} required />
              <PreviewField label={t('appraiser.inspectionPreview.inspectionDate')} required />
            </div>
            <PreviewField
              label={t('appraiser.inspectionPreview.valuationFactors')}
              required
              multiline
            />
            <PreviewField label={t('appraiser.inspectionPreview.valuationRemarks')} multiline />
            <PreviewField
              label={t('appraiser.inspectionPreview.overallAssessment')}
              required
              multiline
            />
          </section>
        )}

        {step === 'condition' && (
          <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {t('appraiser.inspectionPreview.physicalTitle')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('appraiser.checklist.helper')}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                <span>
                  {t('appraiser.inspectionPreview.overallCondition')}{' '}
                  <span className="text-destructive">*</span>
                </span>
                <select
                  defaultValue=""
                  className="min-h-11 rounded-lg border border-input bg-background px-3"
                >
                  <option value="" disabled>
                    {t('appraiser.inspectionPreview.selectCondition')}
                  </option>
                  {['EXCELLENT', 'GOOD', 'FAIR', 'POOR'].map((value) => (
                    <option key={value} value={value}>
                      {t(`appraiser.inspectionPreview.conditions.${value}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                <span>
                  {t('appraiser.inspectionPreview.packaging')}{' '}
                  <span className="text-destructive">*</span>
                </span>
                <select
                  defaultValue=""
                  className="min-h-11 rounded-lg border border-input bg-background px-3"
                >
                  <option value="" disabled>
                    {t('appraiser.inspectionPreview.selectPackaging')}
                  </option>
                  <option value="yes">{t('appraiser.inspectionPreview.yes')}</option>
                  <option value="no">{t('appraiser.inspectionPreview.no')}</option>
                </select>
              </label>
              {['exterior', 'damage', 'wear', 'missing'].map((key) => (
                <PreviewField
                  key={key}
                  label={t(`appraiser.inspectionPreview.physicalFields.${key}`)}
                  required
                  multiline
                  rows={2}
                />
              ))}
              <PreviewField
                label={t('appraiser.inspectionPreview.otherComponents')}
                required
                multiline
                rows={2}
              />
            </div>
            <div className="overflow-hidden rounded-xl border border-border px-3 sm:px-4">
              {CHECKS.map((item) => (
                <div
                  key={item}
                  className="grid gap-2 border-b border-border/70 py-3 last:border-b-0 sm:grid-cols-[minmax(10rem,1fr)_12rem_minmax(12rem,1.5fr)] sm:items-center"
                >
                  <label className="text-sm font-medium" htmlFor={`preview-check-${item}`}>
                    {t(`appraiser.inspectionPreview.checks.${item}`)}
                  </label>
                  <select
                    id={`preview-check-${item}`}
                    defaultValue=""
                    className="min-h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                  >
                    <option value="" disabled>
                      {t('appraiser.inspectionPreview.selectResult')}
                    </option>
                    {RESULTS.map((result) => (
                      <option key={result} value={result}>
                        {t(`appraiser.inspectionPreview.results.${result}`)}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label={t('appraiser.inspectionPreview.observation')}
                    placeholder={t('appraiser.inspectionPreview.observation')}
                    className="min-h-9 rounded-lg border border-input bg-background px-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {step === 'evidence' && (
          <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {t('appraiser.assignmentDetail.steps.evidence')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('appraiser.inspectionPreview.evidenceHint')}
              </p>
            </div>
            <EvidenceDropzone items={evidence} onChange={setEvidence} />
            <div className="grid gap-4 sm:grid-cols-2">
              <PreviewField
                label={t('appraiser.inspectionPreview.availableAccessories')}
                multiline
                rows={2}
              />
              <PreviewField
                label={t('appraiser.inspectionPreview.missingAccessories')}
                multiline
                rows={2}
              />
              <PreviewField
                label={t('appraiser.inspectionPreview.accessoryNotes')}
                multiline
                rows={2}
              />
              <PreviewField
                label={t('appraiser.inspectionPreview.recommendations')}
                multiline
                rows={2}
              />
              <PreviewField
                label={t('appraiser.inspectionPreview.additionalRemarks')}
                multiline
                rows={2}
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" disabled>
                {t('appraiser.inspectionPreview.previewReport')}
              </Button>
              <Button type="button" disabled>
                {t('appraiser.inspectionPreview.submitReport')}
              </Button>
            </div>
          </section>
        )}
      </div>
    </AppraiserPageShell>
  )
}
