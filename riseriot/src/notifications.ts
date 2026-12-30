import { setAudioModeAsync } from 'expo-audio'
import type * as ExpoNotifications from 'expo-notifications'
import { Platform } from 'react-native'

import { prayerLabel } from './constants/prayers'
import { getPrayers, type PrayerId } from './store/prayers'

export const ADHAN_CHANNEL_ID = 'adhan'
export const ADHAN_FAJR_CHANNEL_ID = 'adhan_fajr'

export const ADHAN_REGULAR_SOUND = 'azan.mp3'
export const ADHAN_FAJR_SOUND = 'fazr_adhan.mp3'
export const ADHAN_SOUND = ADHAN_REGULAR_SOUND

export const ADHAN_DATA_TYPE = 'prayer-adhan'

/**
 * Expo Go on Android crashes the whole JS bundle when this package is imported:
 * `TopicSubscriptionModule.android` calls `requireNativeModule` for a module Expo
 * Go never registers. Loading it optionally lets the app still run there (without
 * notifications); a development build loads it normally.
 */
function loadNotifications(): typeof ExpoNotifications | null {
  try {
    // A static import would crash before this try/catch could run.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications') as typeof ExpoNotifications
  } catch {
    return null
  }
}

const Notifications = Platform.OS === 'web' ? null : loadNotifications()

/** Deterministic id so a reminder can be replaced after an app restart. */
function notificationId(id: PrayerId) {
  return `prayer-adhan-${id}`
}

if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      // The in-app player (AdhanSound) plays the full adhan while foregrounded.
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  })
}

/**
 * Registers a listener for reminder deliveries while the app is open.
 * Returns a no-op unsubscribe where notifications are unavailable.
 */
export function subscribeToAdhan(listener: (prayerId: PrayerId) => void) {
  if (!Notifications) return () => {}
  const sub1 = Notifications.addNotificationReceivedListener((notification) => {
    if (notification.request.content.data?.type !== ADHAN_DATA_TYPE) return
    const prayerId = (notification.request.content.data?.prayer as PrayerId) || 'fajr'
    listener(prayerId)
  })
  const sub2 = Notifications.addNotificationResponseReceivedListener((response) => {
    if (response.notification.request.content.data?.type !== ADHAN_DATA_TYPE) return
    const prayerId = (response.notification.request.content.data?.prayer as PrayerId) || 'fajr'
    listener(prayerId)
  })
  return () => {
    sub1.remove()
    sub2.remove()
  }
}

async function configureAudio() {
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    })
  } catch {
    // Audio mode is best-effort; playback still works with defaults.
  }
}

async function ensureChannel() {
  if (!Notifications || Platform.OS !== 'android') return

  // Regular Adhan channel for Dhuhr, Asr, Maghrib, Isha
  await Notifications.setNotificationChannelAsync(ADHAN_CHANNEL_ID, {
    name: 'Adhan (Dhuhr, Asr, Maghrib, Isha)',
    importance: Notifications.AndroidImportance.MAX,
    sound: ADHAN_REGULAR_SOUND,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#9b61ff',
  })

  // Dedicated Fajr Adhan channel with special Fajr call to prayer
  await Notifications.setNotificationChannelAsync(ADHAN_FAJR_CHANNEL_ID, {
    name: 'Fajr Adhan',
    importance: Notifications.AndroidImportance.MAX,
    sound: ADHAN_FAJR_SOUND,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#9b61ff',
  })
}

/** Checks the notification permission without prompting. */
export async function getNotificationPermission() {
  if (!Notifications) return false
  try {
    const current = await Notifications.getPermissionsAsync()
    return current.granted
  } catch {
    return false
  }
}

/** Prompts once (the OS only shows the dialog the first time). */
export async function ensureNotificationPermission() {
  if (!Notifications) return false
  try {
    const current = await Notifications.getPermissionsAsync()
    if (current.granted) return true
    const requested = await Notifications.requestPermissionsAsync()
    return requested.granted
  } catch {
    return false
  }
}

/**
 * Cancels the prayer's existing reminder, then schedules a repeating daily
 * notification when the prayer is enabled. Cancelling by the deterministic id
 * also cleans up reminders created before a restart.
 */
export async function reschedulePrayer(id: PrayerId) {
  if (!Notifications) return
  const identifier = notificationId(id)

  try {
    await Notifications.cancelScheduledNotificationAsync(identifier)
  } catch {
    // Nothing was scheduled under this id yet.
  }

  const prayer = getPrayers().find((entry) => entry.id === id)
  if (!prayer?.enabled) return

  const isFajr = id === 'fajr'
  const soundName = isFajr ? ADHAN_FAJR_SOUND : ADHAN_REGULAR_SOUND
  const channelId = isFajr ? ADHAN_FAJR_CHANNEL_ID : ADHAN_CHANNEL_ID
  const label = prayerLabel(id)

  await Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: `${label} prayer`,
      body: `It is time for ${label}.`,
      sound: soundName,
      data: { type: ADHAN_DATA_TYPE, prayer: id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: prayer.hour,
      minute: prayer.minute,
      ...(Platform.OS === 'android' ? { channelId } : {}),
    },
  })
}

export async function rescheduleAll() {
  for (const prayer of getPrayers()) {
    await reschedulePrayer(prayer.id)
  }
}

/** Called once at startup, after persisted prayer times have been loaded. */
export async function initNotifications() {
  await configureAudio()
  if (!Notifications) return
  try {
    await ensureChannel()
    await rescheduleAll()
    // Only ask if the user already opted in by enabling a prayer.
    if (getPrayers().some((prayer) => prayer.enabled)) {
      await ensureNotificationPermission()
    }
  } catch {
    // Notifications unavailable: the rest of the app still works.
  }
}
