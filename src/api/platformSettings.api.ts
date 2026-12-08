import { apiCall } from '@/api/auth.api'

type GuestAccessResponse = {
  status: number
  message: string
  data: { enabled: boolean }
}

export const getGuestAccessSetting = () =>
  apiCall<GuestAccessResponse>(api => api.get('/superadmin/platform-settings/guest-access'))

export const updateGuestAccessSetting = (enabled: boolean) =>
  apiCall<GuestAccessResponse>(api =>
    api.put('/superadmin/platform-settings/guest-access', { enabled }),
  )

export type LiveAccessSetting = {
  enabled: boolean
  updatedAt?: string
  updatedBy?: {
    id: string
    name: string
    email: string
  } | null
}

type LiveAccessResponse = {
  status: number
  message: string
  data: LiveAccessSetting
}

export const getLiveAccessSetting = () =>
  apiCall<LiveAccessResponse>(api =>
    api.get('/superadmin/platform-settings/live-access'),
  )

export const updateLiveAccessSetting = (enabled: boolean) =>
  apiCall<LiveAccessResponse>(api =>
    api.put('/superadmin/platform-settings/live-access', {enabled}),
  )

type CardDetailsResponse = {
  status: number
  message: string
  data: {homeEnabled: boolean; libraryEnabled: boolean}
}

export const getCardDetailsSetting = () =>
  apiCall<CardDetailsResponse>(api =>
    api.get('/superadmin/platform-settings/card-details'),
  )

export const updateCardDetailsSetting = (updates: {
  homeEnabled?: boolean
  libraryEnabled?: boolean
}) =>
  apiCall<CardDetailsResponse>(api =>
    api.put('/superadmin/platform-settings/card-details', updates),
  )

export type SplashSoundSetting = {
  enabled: boolean
  soundName: string | null
  soundUrl: string | null
  version: string
  updatedAt?: string
}

type SplashSoundResponse = {
  status: number
  message: string
  data: SplashSoundSetting
}

export const getSplashSoundSetting = () =>
  apiCall<SplashSoundResponse>(api =>
    api.get('/superadmin/platform-settings/splash-sound'),
  )

export const updateSplashSoundEnabled = (enabled: boolean) =>
  apiCall<SplashSoundResponse>(api =>
    api.put('/superadmin/platform-settings/splash-sound', {enabled}),
  )

export const uploadSplashSound = (sound: File) => {
  const formData = new FormData()
  formData.append('sound', sound)
  return apiCall<SplashSoundResponse>(api =>
    api.post('/superadmin/platform-settings/splash-sound', formData),
  )
}

export const restoreBundledSplashSound = () =>
  apiCall<SplashSoundResponse>(api =>
    api.delete('/superadmin/platform-settings/splash-sound'),
  )

type GiftCardAuthorizationStatusResponse = {
  status: number
  message: string
  data: {configured: boolean}
}

export const getGiftCardAuthorizationStatus = () =>
  apiCall<GiftCardAuthorizationStatusResponse>(api =>
    api.get('/superadmin/giftcard/authorization-code'),
  )

export const changeGiftCardAuthorizationCode = (newCode: string) =>
  apiCall<{status: number; message: string}>(api =>
    api.put('/superadmin/giftcard/authorization-code', {newCode}),
  )
