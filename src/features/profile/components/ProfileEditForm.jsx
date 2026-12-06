import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { MediaUploadButton } from '@/components/common/MediaUploadButton'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { Button } from '@/components/ui/button'
import { useUpdateProfile } from '@/features/profile/hooks/useUpdateProfile'
import { editProfileSchema } from '@/features/profile/schemas/editProfileSchema'
import { normalizeFileUrl } from '@/services/files/fileUrl'

/**
 * @param {{
 *  profile: { fullName: string, phone?: string | null, avatarUrl?: string | null, address?: string | null },
 *  onSaved: () => void
 * }}
 */
export function ProfileEditForm({ profile, onSaved }) {
  const { t } = useTranslation()
  const { mutateAsync, error } = useUpdateProfile()
  const [avatarPreview, setAvatarPreview] = useState(() => normalizeFileUrl(profile.avatarUrl))
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [avatarUploadError, setAvatarUploadError] = useState('')
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isDirty, dirtyFields, isSubmitting },
  } = useForm({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: profile.fullName ?? '',
      phone: profile.phone ?? '',
      avatarFileId: undefined,
      address: profile.address ?? '',
    },
    mode: 'onTouched',
  })

  const initial = profile.fullName?.trim().charAt(0).toUpperCase() || 'M'

  async function onSubmit(values) {
    if (!isDirty) return

    const payload = {
      fullName: values.fullName,
      phone: values.phone,
      ...(values.avatarFileId !== undefined ? { avatarFileId: values.avatarFileId } : {}),
      ...(dirtyFields.address || values.address ? { address: values.address ?? '' } : {}),
    }

    try {
      await mutateAsync(payload)
    } catch (error) {
      if (error?.status === 409 && error.code === 'PHONE_ALREADY_EXISTS') {
        setError(
          'phone',
          { message: 'profile.edit.phoneTaken' },
          {
            shouldFocus: true,
          },
        )
      } else if (error?.status !== 403) {
        setError('root.server', { message: 'profile.edit.submitError' })
      }
      return
    }

    onSaved()
  }

  if (error?.status === 403) {
    return (
      <>
        <ForbiddenState />
        <Button asChild variant="outline">
          <Link to="/profile">{t('profile.edit.back')}</Link>
        </Button>
      </>
    )
  }

  return (
    <form
      className="profile-edit-form"
      noValidate
      aria-busy={isSubmitting}
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="profile-edit-field">
        <span className="profile-edit-field-label">{t('profile.edit.avatarLabel')}</span>
        <div className="flex flex-wrap items-center gap-4">
          {avatarPreview ? (
            <img
              src={avatarPreview}
              alt={profile.fullName}
              className="size-16 rounded-full border border-border object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex size-16 items-center justify-center rounded-full bg-primary font-heading text-xl font-semibold text-primary-foreground"
            >
              {initial}
            </span>
          )}

          <MediaUploadButton
            purpose="USER_AVATAR"
            allowVideo={false}
            // Resolve the stored file to a browser-viewable URL after upload,
            // matching the product media flow.
            resolveDownloadUrl
            showHint={false}
            disabled={isSubmitting || isUploadingAvatar}
            onUploadingChange={setIsUploadingAvatar}
            onUploadError={setAvatarUploadError}
            onUploadResult={(result, file) => {
              setAvatarUploadError('')
              setValue('avatarFileId', result.fileId, { shouldDirty: true, shouldValidate: true })
              setAvatarPreview(normalizeFileUrl(result.url) || URL.createObjectURL(file))
            }}
          />
        </div>
        {isUploadingAvatar && (
          <p className="profile-edit-hint" role="status">
            {t('profile.edit.avatarUploading')}
          </p>
        )}
        {avatarUploadError && (
          <p className="profile-edit-error" role="alert">
            {t(avatarUploadError)}
          </p>
        )}
      </div>

      <div className="profile-edit-field">
        <label htmlFor="profile-full-name">{t('profile.fullName')}</label>
        <input
          id="profile-full-name"
          autoComplete="name"
          required
          readOnly={isSubmitting}
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={errors.fullName ? 'profile-full-name-error' : undefined}
          {...register('fullName')}
        />
        {errors.fullName && (
          <p id="profile-full-name-error" className="profile-edit-error" role="alert">
            {t(errors.fullName.message)}
          </p>
        )}
      </div>

      <div className="profile-edit-field">
        <label htmlFor="profile-phone">{t('profile.edit.phone')}</label>
        <input
          id="profile-phone"
          type="tel"
          autoComplete="tel"
          readOnly={isSubmitting}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={
            errors.phone ? 'profile-phone-hint profile-phone-error' : 'profile-phone-hint'
          }
          {...register('phone')}
        />
        <p id="profile-phone-hint" className="profile-edit-hint">
          {t('profile.edit.phoneHint')}
        </p>
        {errors.phone && (
          <p id="profile-phone-error" className="profile-edit-error" role="alert">
            {t(errors.phone.message)}
          </p>
        )}
      </div>

      <div className="profile-edit-field">
        <label htmlFor="profile-address">{t('profile.edit.address')}</label>
        <textarea
          id="profile-address"
          rows={3}
          autoComplete="street-address"
          readOnly={isSubmitting}
          placeholder={t('profile.edit.addressPlaceholder')}
          aria-invalid={Boolean(errors.address)}
          aria-describedby={
            errors.address ? 'profile-address-hint profile-address-error' : 'profile-address-hint'
          }
          {...register('address')}
        />
        <p id="profile-address-hint" className="profile-edit-hint">
          {t('profile.edit.addressHint')}
        </p>
        {errors.address && (
          <p id="profile-address-error" className="profile-edit-error" role="alert">
            {t(errors.address.message)}
          </p>
        )}
      </div>

      {errors.root?.server?.message && (
        <p className="profile-edit-error" role="alert">
          {t(errors.root.server.message)}
        </p>
      )}

      <div className="profile-edit-actions">
        <Button
          type="submit"
          disabled={!isDirty || isSubmitting || isUploadingAvatar || Boolean(avatarUploadError)}
        >
          {t(isSubmitting ? 'profile.edit.saving' : 'profile.edit.save')}
        </Button>
        <Button asChild variant="outline">
          <Link to="/profile">{t('profile.edit.back')}</Link>
        </Button>
      </div>
    </form>
  )
}
