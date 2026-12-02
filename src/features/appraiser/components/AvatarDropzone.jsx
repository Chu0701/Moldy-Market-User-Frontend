import { ChevronDown, ImagePlus, Trash2, Upload } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { UserAvatar } from '@/components/common/UserAvatar'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_AVATAR_BYTES = 5 * 1024 * 1024

/**
 * Custom drag-and-drop avatar uploader with circular preview and collapsible advanced URL fallback.
 *
 * @param {{
 *   file: File | null,
 *   existingUrl?: string,
 *   userName?: string,
 *   onFileSelect: (file: File | null) => void,
 *   onClearAll: () => void,
 *   avatarUrlProps: Record<string, any>,
 *   avatarUrlError?: string,
 *   disabled?: boolean,
 * }} props
 */
export function AvatarDropzone({
  file,
  existingUrl = '',
  userName = '',
  onFileSelect,
  onClearAll,
  avatarUrlProps,
  avatarUrlError,
  disabled = false,
}) {
  const { t } = useTranslation()
  const inputId = useId()
  const urlInputId = useId()
  const fileInputRef = useRef(null)
  const [isDragActive, setIsDragActive] = useState(false)
  const [fileError, setFileError] = useState('')

  const objectUrl = useMemo(() => {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return ''
    }
    return URL.createObjectURL(file)
  }, [file])

  useEffect(() => {
    return () => {
      if (objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [objectUrl])

  const activePreviewUrl = objectUrl || existingUrl.trim()
  const hasAvatar = Boolean(file || existingUrl.trim())

  function validateAndSelect(candidate) {
    if (!candidate) return
    if (candidate.type && !ACCEPTED_MIME_TYPES.has(candidate.type)) {
      setFileError(t('appraiser.profile.avatarTypeError'))
      return
    }
    if (candidate.size > MAX_AVATAR_BYTES) {
      setFileError(t('appraiser.profile.avatarSizeError'))
      return
    }
    setFileError('')
    onFileSelect(candidate)
  }

  function handleInputChange(event) {
    const picked = event.target.files?.[0] ?? null
    if (picked) {
      validateAndSelect(picked)
    }
    // Reset value so re-selecting the same file still fires onChange.
    event.target.value = ''
  }

  function handleDrop(event) {
    event.preventDefault()
    setIsDragActive(false)
    if (disabled) return
    const dropped = event.dataTransfer?.files?.[0] ?? null
    if (dropped) {
      validateAndSelect(dropped)
    }
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleInputChange}
        className="sr-only"
      />

      <div
        role="region"
        aria-label={t('appraiser.profile.avatarSectionLabel')}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setIsDragActive(true)
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          'appraiser-dropzone',
          isDragActive && 'border-foreground bg-accent/60',
          (fileError || avatarUrlError) && 'border-destructive',
        )}
      >
        {hasAvatar ? (
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <UserAvatar src={activePreviewUrl} name={userName} size="xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="truncate text-sm font-medium text-foreground">
                  {file ? file.name : t('appraiser.profile.avatarCurrentLabel')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('appraiser.profile.avatarDropHint')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={disabled}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus aria-hidden="true" className="size-3.5" />
                  <span>{t('appraiser.profile.avatarChange')}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={disabled}
                  onClick={() => {
                    setFileError('')
                    onClearAll()
                  }}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>{t('appraiser.profile.avatarRemove')}</span>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 py-2 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span
              aria-hidden="true"
              className="inline-flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground"
            >
              <Upload className="size-5" />
            </span>
            <span className="text-sm font-medium text-foreground">
              {t('appraiser.profile.avatarDropTitle')}
            </span>
            <span className="text-xs text-muted-foreground">
              {t('appraiser.profile.avatarDropHint')}
            </span>
          </button>
        )}
      </div>

      {fileError && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {fileError}
        </p>
      )}

      <details
        open={Boolean(avatarUrlError)}
        className="group rounded-lg border border-border/80 bg-surface-subtle px-3.5 py-2.5"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span>{t('appraiser.profile.avatarAdvancedToggle')}</span>
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 shrink-0 transition-transform duration-150 group-open:rotate-180"
          />
        </summary>
        <div className="mt-3 grid gap-1.5 border-t border-border pt-3">
          <label htmlFor={urlInputId} className="text-xs font-medium text-foreground">
            {t('appraiser.profile.avatarUrl')}
          </label>
          <input
            id={urlInputId}
            type="url"
            maxLength={255}
            disabled={disabled}
            placeholder="https://example.com/avatar.jpg"
            aria-invalid={Boolean(avatarUrlError)}
            className={cn(
              'min-h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-foreground/60 focus-visible:ring-2 focus-visible:ring-ring',
              avatarUrlError && 'border-destructive',
            )}
            {...avatarUrlProps}
          />
          {avatarUrlError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {avatarUrlError}
            </p>
          )}
        </div>
      </details>
    </div>
  )
}
