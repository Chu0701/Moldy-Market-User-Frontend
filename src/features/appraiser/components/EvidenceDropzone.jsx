import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_SIZE_BYTES = 5 * 1024 * 1024
const MAX_FILES = 10
const MIN_DIMENSION = 200
const PRESET_LABELS = ['Mặt trước', 'Mặt sau', 'Màn hình', 'Pin', 'IMEI / Serial', 'Phụ kiện']

function readImageDimensions(file) {
  return new Promise((resolve) => {
    if (typeof URL.createObjectURL !== 'function' || typeof Image !== 'function') {
      resolve(null)
      return
    }
    const previewUrl = URL.createObjectURL(file)
    const image = new Image()
    let settled = false
    const finish = (dimensions) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ previewUrl, dimensions })
    }
    const timer = setTimeout(() => finish(null), 350)
    image.onload = () => {
      finish({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      finish({ invalid: true })
    }
    image.src = previewUrl
  })
}

/**
 * Drag-and-drop image evidence uploader with MIME/size/dimension validation and per-image captions.
 * @param {{
 *   items: Array<{ id: string, file: File, previewUrl: string, caption: string }>,
 *   onChange: (nextItems: Array<{ id: string, file: File, previewUrl: string, caption: string }>) => void,
 *   disabled?: boolean,
 * }} props
 */
export function EvidenceDropzone({ items, onChange, disabled = false }) {
  const { t } = useTranslation()
  const inputId = useId()
  const inputRef = useRef(null)
  const itemsRef = useRef(items)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(
    () => () => {
      if (typeof URL.revokeObjectURL === 'function') {
        itemsRef.current.forEach((item) => {
          if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
        })
      }
    },
    [],
  )

  async function addFiles(fileList) {
    if (disabled) return
    const candidates = Array.from(fileList ?? [])
    if (!candidates.length) return
    setLocalError('')

    const existingKeys = new Set(
      items.map((item) => `${item.file.name}:${item.file.size}:${item.file.lastModified}`),
    )
    const next = [...items]
    const errors = []

    for (const file of candidates) {
      if (next.length >= MAX_FILES) {
        errors.push(t('appraiser.evidenceDropzone.maxFilesError', { max: MAX_FILES }))
        break
      }
      const key = `${file.name}:${file.size}:${file.lastModified}`
      if (existingKeys.has(key)) continue

      if (!ALLOWED_TYPES.has(file.type)) {
        errors.push(t('appraiser.evidenceDropzone.typeError', { name: file.name }))
        continue
      }
      if (file.size > MAX_SIZE_BYTES) {
        errors.push(t('appraiser.evidenceDropzone.sizeError', { name: file.name }))
        continue
      }

      const probe = await readImageDimensions(file)
      const previewUrl =
        probe?.previewUrl ||
        (typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '')

      if (probe?.dimensions?.invalid) {
        if (previewUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(previewUrl)
        errors.push(t('appraiser.evidenceDropzone.corruptError', { name: file.name }))
        continue
      }
      if (
        probe?.dimensions &&
        (probe.dimensions.width < MIN_DIMENSION || probe.dimensions.height < MIN_DIMENSION)
      ) {
        if (previewUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(previewUrl)
        errors.push(
          t('appraiser.evidenceDropzone.dimensionError', {
            name: file.name,
            min: MIN_DIMENSION,
          }),
        )
        continue
      }

      existingKeys.add(key)
      next.push({
        id: key,
        file,
        previewUrl,
        caption: '',
      })
    }

    if (errors.length) setLocalError(errors[0])
    onChange(next)
  }

  function removeItem(id) {
    const removed = items.find((item) => item.id === id)
    if (removed?.previewUrl && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(removed.previewUrl)
    }
    onChange(items.filter((item) => item.id !== id))
  }

  function updateCaption(id, caption) {
    onChange(items.map((item) => (item.id === id ? { ...item, caption } : item)))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-foreground">
          {t('appraiser.evidenceDropzone.label')}
        </label>
        <span className="text-xs text-muted-foreground tabular-nums">
          {items.length}/{MAX_FILES}
        </span>
      </div>

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void addFiles(event.dataTransfer?.files)
        }}
        className={cn(
          'appraisal-dropzone',
          dragging && 'appraisal-dropzone-active',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <ImagePlus aria-hidden="true" className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">{t('appraiser.evidenceDropzone.cta')}</p>
        <p className="text-xs text-muted-foreground">{t('appraiser.evidenceDropzone.hint')}</p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={disabled}
          className="sr-only"
          onChange={(event) => {
            void addFiles(event.target.files)
            event.target.value = ''
          }}
        />
      </div>

      {localError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {localError}
        </p>
      )}

      {items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3"
            >
              <div className="flex items-start gap-3">
                <div className="size-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                  {item.previewUrl ? (
                    <img
                      src={item.previewUrl}
                      alt={item.caption || item.file.name}
                      className="size-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    #{index + 1} · {item.file.name}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => removeItem(item.id)}
                  aria-label={t('appraiser.evidenceDropzone.removePhoto', {
                    name: item.file.name,
                  })}
                >
                  <Trash2 aria-hidden="true" className="size-4 text-destructive" />
                </Button>
              </div>
              <input
                type="text"
                maxLength={80}
                value={item.caption}
                disabled={disabled}
                placeholder={t('appraiser.evidenceDropzone.captionPlaceholder')}
                onChange={(event) => updateCaption(item.id, event.target.value)}
                className="min-h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap gap-1">
                {PRESET_LABELS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={disabled}
                    onClick={() => updateCaption(item.id, preset)}
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-[11px] transition-colors',
                      item.caption === preset
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border bg-surface-subtle text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
