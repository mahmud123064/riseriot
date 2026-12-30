import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { Square, Volume2 } from 'lucide-react-native'
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { prayerLabel } from '../constants/prayers'
import { subscribeToAdhan } from '../notifications'
import {
  getActiveAdhan,
  startAdhan,
  stopAdhan,
  subscribeActiveAdhan,
} from '../store/activeAdhan'
import { Text } from './Text'

const FAJR_ADHAN_SOURCE = require('../../assets/adhan_sound/fazr_adhan.mp3')
const REGULAR_ADHAN_SOURCE = require('../../assets/adhan_sound/azan.mp3')

/**
 * Root-level player for prayer-time Adhan.
 * - Plays special `fazr_adhan.mp3` for Fajr prayer.
 * - Plays standard `azan.mp3` for Dhuhr, Asr, Maghrib, and Isha.
 * - Displays a top floating HUD with a prominent 'Stop Adhan' button so the user can stop it anytime.
 */
export function AdhanSound() {
  const insets = useSafeAreaInsets()
  const activeAdhan = useSyncExternalStore(subscribeActiveAdhan, getActiveAdhan)
  const player = useAudioPlayer()
  const status = useAudioPlayerStatus(player)

  // Listen for background/foreground incoming notifications
  useEffect(() => {
    const unsub = subscribeToAdhan((prayerId) => {
      startAdhan(prayerId)
    })
    return unsub
  }, [])

  // Manage playback when active adhan state changes
  useEffect(() => {
    if (!activeAdhan) {
      try {
        player.pause()
        void player.seekTo(0)
      } catch {
        // Player already paused or disposed
      }
      return
    }

    const isFajr = activeAdhan.prayerId === 'fajr'
    const source = isFajr ? FAJR_ADHAN_SOURCE : REGULAR_ADHAN_SOURCE

    void (async () => {
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMix',
        })
        player.replace(source)
        player.play()
      } catch {
        // Playback failed or audio interrupted
      }
    })()
  }, [activeAdhan, player])

  // Automatically dismiss when the audio finishes naturally
  useEffect(() => {
    if (activeAdhan && status.currentTime > 0 && status.duration > 0) {
      if (status.currentTime >= status.duration - 0.5) {
        stopAdhan()
      }
    }
  }, [activeAdhan, status.currentTime, status.duration])

  const handleStop = useCallback(() => {
    try {
      player.pause()
      void player.seekTo(0)
    } catch {
      // ignore
    }
    stopAdhan()
  }, [player])

  if (!activeAdhan) {
    return null
  }

  const label = prayerLabel(activeAdhan.prayerId)
  const isFajr = activeAdhan.prayerId === 'fajr'

  return (
    <View
      style={{
        position: 'absolute',
        top: insets.top + 8,
        left: 16,
        right: 16,
        zIndex: 9999,
        elevation: 10,
      }}
      className="flex-row items-center justify-between rounded-2xl border border-emerald-500/40 bg-zinc-950/95 p-3.5 shadow-2xl backdrop-blur-xl"
    >
      <View className="flex-1 flex-row items-center gap-3 mr-2">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20">
          <Volume2 size={20} color="#34d399" />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-bold text-white">
            {isFajr ? 'Fajr Adhan' : `${label} Adhan`}
          </Text>
          <Text className="text-xs text-zinc-400">
            Prayer time • Tap to stop audio
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Stop Adhan audio"
        onPress={handleStop}
        hitSlop={10}
        className="flex-row items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2.5 shadow-lg active:bg-rose-700"
      >
        <Square size={13} color="#ffffff" fill="#ffffff" />
        <Text className="text-xs font-bold text-white">Stop Adhan</Text>
      </Pressable>
    </View>
  )
}
