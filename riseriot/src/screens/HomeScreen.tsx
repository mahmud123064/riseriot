import { LinearGradient } from 'expo-linear-gradient'
import { Bell, ChevronRight, Flame, Heart, Moon, Sun, Sunset } from 'lucide-react-native'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Image, Pressable, View } from 'react-native'

import { Text } from '../components/Text'
import { Toggle } from '../components/Toggle'
import { UpcomingAlarmsModal } from '../components/UpcomingAlarmsModal'
import { getChallenge } from '../constants/challenges'
import { prayerLabel } from '../constants/prayers'
import { readAlarmHistory, type AlarmHistoryEntry } from '../db/history'
import { useActiveAlarm } from '../store/activeAlarm'
import { getAlarms, subscribeAlarms, toggleAlarm } from '../store/alarms'
import { getPrayers, subscribePrayers } from '../store/prayers'
import { useTheme } from '../theme/ThemeProvider'
import type { TabId } from '../types'
import { formatAlarmDays, formatAlarmTime, getNextAlarm } from '../utils/alarms'
import { getDayPeriod, localDateKey } from '../utils/time'

const PERIOD = {
  morning: { Icon: Sun, greeting: 'Good morning', color: '#ffd36b' },
  afternoon: { Icon: Sunset, greeting: 'Good afternoon', color: '#ffb46b' },
  night: { Icon: Moon, greeting: 'Good evening', color: '#e5c7ff' },
} as const

function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `in ${minutes}m`
  if (minutes === 0) return `in ${hours}h`
  return `in ${hours}h ${minutes}m`
}

function computeWakeStreak(entries: AlarmHistoryEntry[], nowMs: number): number {
  const completedDays = new Set(
    entries
      .filter((entry) => entry.dismissedWith === 'completed')
      .map((entry) => localDateKey(entry.firedAt)),
  )
  if (completedDays.size === 0) return 0

  const DAY_MS = 24 * 60 * 60 * 1000
  let cursor = nowMs
  // If user has not completed an alarm yet today, count the streak ending yesterday.
  if (!completedDays.has(localDateKey(cursor))) {
    cursor -= DAY_MS
  }

  let streak = 0
  while (completedDays.has(localDateKey(cursor))) {
    streak += 1
    cursor -= DAY_MS
  }
  return streak
}

export function HomeScreen({ go }: { go: (tab: TabId) => void }) {
  const { tokens } = useTheme()
  const alarms = useSyncExternalStore(subscribeAlarms, getAlarms)
  const prayers = useSyncExternalStore(subscribePrayers, getPrayers)
  const activeAlarm = useActiveAlarm()
  const [now, setNow] = useState(() => new Date())
  const [upcomingModalOpen, setUpcomingModalOpen] = useState(false)
  const [history, setHistory] = useState<AlarmHistoryEntry[]>([])

  // Refresh every 10s so the countdown, greeting, and next alarm stay current.
  useEffect(() => {
    const id = setInterval(() => {
      setNow(new Date())
    }, 10000)
    return () => clearInterval(id)
  }, [])

  // Load real wake-up history for streak and insights cards.
  useEffect(() => {
    let cancelled = false
    void readAlarmHistory()
      .then((rows) => {
        if (!cancelled) setHistory(rows)
      })
      .catch(() => {
        if (!cancelled) setHistory([])
      })
    return () => {
      cancelled = true
    }
  }, [activeAlarm])

  const next = getNextAlarm(alarms, now.getTime())

  const nextPrayer = (() => {
    const enabledPrayers = prayers.filter((p) => p.enabled)
    if (enabledPrayers.length === 0) return null
    let best: { label: string; time: string; meridiem: string; occursAt: number } | null = null
    for (const p of enabledPrayers) {
      const candidate = new Date(now)
      candidate.setHours(p.hour, p.minute, 0, 0)
      if (candidate.getTime() <= now.getTime()) candidate.setDate(candidate.getDate() + 1)
      const ms = candidate.getTime()
      if (!best || ms < best.occursAt) {
        const formatted = formatAlarmTime(p.hour, p.minute)
        best = {
          label: prayerLabel(p.id),
          time: formatted.time,
          meridiem: formatted.meridiem,
          occursAt: ms,
        }
      }
    }
    return best
  })()

  const activeAlarmCount = alarms.filter((a) => a.enabled).length
  const wakeStreak = computeWakeStreak(history, now.getTime())
  const completedCount = history.filter((entry) => entry.dismissedWith === 'completed').length

  const { Icon, greeting, color } = PERIOD[getDayPeriod(now.getHours())]
  const date = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(now)

  const nextTime = next ? formatAlarmTime(next.alarm.hour, next.alarm.minute) : null
  const challenge = next ? getChallenge(next.alarm.challenge) : null
  const ChallengeIcon = challenge?.Icon

  return (
    <View className="gap-6">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Image
            source={require('../../assets/icon.png')}
            style={{ width: 44, height: 44, borderRadius: 12 }}
            resizeMode="contain"
          />
          <View>
            <Text className="text-sm text-app-muted">{date}</Text>
            <Text
              variant="display"
              className="mt-0.5 text-[24px] font-bold tracking-[-.04em] text-app-ink"
            >
              {greeting}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Upcoming alarms"
          onPress={() => setUpcomingModalOpen(true)}
          className="relative rounded-full border border-app-line bg-app-surface p-3"
        >
          <Bell size={19} color={tokens.ink} />
          {next ? (
            <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-app-accent-strong" />
          ) : null}
        </Pressable>
      </View>

      <View style={tokens.heroShadow} className="rounded-[30px]">
        <LinearGradient
          colors={tokens.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 30,
            overflow: 'hidden',
            paddingTop: 28,
            paddingBottom: 28,
            paddingLeft: 28,
            paddingRight: 32,
          }}
        >
          <View
            style={{ right: -40, top: -56 }}
            className="absolute h-36 w-36 rounded-full border-[22px] border-white/10"
          />
          {next && nextTime ? (
            <View>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Icon size={20} color={color} fill={color} />
                  <Text className="text-xs font-bold uppercase tracking-[.18em] text-white/65">
                    Next wake-up
                  </Text>
                </View>
                <Toggle active={next.alarm.enabled} onClick={() => toggleAlarm(next.alarm.id)} />
              </View>

              <View className="mt-5 flex-row items-baseline gap-2.5">
                <Text variant="display" className="text-7xl font-bold tracking-[.1em] text-white">
                  {nextTime.time}
                </Text>
                <Text variant="display" className="text-xl font-semibold text-white/70">
                  {nextTime.meridiem}
                </Text>
              </View>
              <Text className="mt-2 text-sm text-white/65">
                {formatCountdown(next.occursAt - now.getTime())} · {formatAlarmDays(next.alarm.days)}
              </Text>
              <View className="mt-7 flex-row items-center justify-between border-t border-white/15 pt-4">
                <View className="flex-row items-center gap-2">
                  {ChallengeIcon ? <ChallengeIcon size={16} color="#fff" fill="#fff" /> : null}
                  <Text className="text-sm font-medium text-white">{challenge?.label}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => go('alarms')}
                  className="flex-row items-center gap-1"
                >
                  <Text className="text-sm font-medium text-white">Edit</Text>
                  <ChevronRight size={16} color="#fff" />
                </Pressable>
              </View>
            </View>
          ) : (
            <View>
              <View className="flex-row items-center gap-2">
                <Icon size={20} color={color} fill={color} />
                <Text className="text-xs font-bold uppercase tracking-[.18em] text-white/65">
                  Next wake-up
                </Text>
              </View>
              <Text variant="display" className="mt-4 text-4xl font-bold text-white">
                No alarms set
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => go('alarms')}
                className="mt-4 flex-row items-center gap-1 self-start rounded-full bg-white/15 px-4 py-2"
              >
                <Text className="text-sm font-medium text-white">Add alarm</Text>
                <ChevronRight size={16} color="#fff" />
              </Pressable>
            </View>
          )}
        </LinearGradient>
      </View>

      <View className="flex-row gap-3">
        <Pressable
          accessibilityRole="button"
          onPress={() => go(nextPrayer ? 'settings' : 'alarms')}
          className="flex-1 rounded-[22px] border border-app-line bg-app-card p-4"
        >
          <Moon size={19} color={tokens.accentIcon} />
          <Text className="mt-5 text-xs text-app-muted">
            {nextPrayer ? `Next prayer · ${nextPrayer.label}` : 'Active alarms'}
          </Text>
          <Text className="mt-1 font-medium text-app-ink">
            {nextPrayer
              ? `${nextPrayer.time} ${nextPrayer.meridiem}`
              : `${activeAlarmCount} ${activeAlarmCount === 1 ? 'alarm' : 'alarms'}`}
          </Text>
          <Text className="mt-2 text-xs text-app-accent-icon">
            {nextPrayer
              ? formatCountdown(nextPrayer.occursAt - now.getTime())
              : activeAlarmCount > 0
                ? 'Scheduled'
                : 'Tap to add'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => go('history')}
          className="flex-1 rounded-[22px] border border-app-line bg-app-card p-4"
        >
          <Flame size={19} color={tokens.amber} fill={tokens.amber} />
          <Text className="mt-5 text-xs text-app-muted">Wake streak</Text>
          <Text className="mt-1 font-medium text-app-ink">
            {wakeStreak} {wakeStreak === 1 ? 'day' : 'days'}
          </Text>
          <Text className="mt-2 text-xs text-app-amber">
            {wakeStreak > 0 ? 'Keep it going!' : 'Start today'}
          </Text>
        </Pressable>
      </View>

      <View>
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-lg font-semibold text-app-ink">Today&apos;s focus</Text>
          <Pressable accessibilityRole="button" onPress={() => go('history')}>
            <Text className="text-sm text-app-muted">View insights</Text>
          </Pressable>
        </View>
        <View className="flex-row items-center gap-4 rounded-[22px] border border-app-line bg-app-card p-4">
          <Heart size={24} color={tokens.accentIcon} />
          <View className="flex-1">
            <Text className="font-medium text-app-ink">
              {completedCount > 0 ? 'You’ve got this' : 'Ready to rise'}
            </Text>
            <Text className="mt-1 text-sm text-app-muted">
              {completedCount > 0
                ? `${completedCount} wake-up ${completedCount === 1 ? 'challenge' : 'challenges'} completed in the last 30 days.`
                : 'Complete a wake-up challenge to build your morning streak.'}
            </Text>
          </View>
        </View>
      </View>
      <UpcomingAlarmsModal
        visible={upcomingModalOpen}
        onClose={() => setUpcomingModalOpen(false)}
        onManage={() => go('alarms')}
      />
    </View>
  )
}
