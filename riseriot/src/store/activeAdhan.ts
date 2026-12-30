import type { PrayerId } from './prayers'

export type ActiveAdhanState = {
  prayerId: PrayerId
  isPlaying: boolean
} | null

let currentState: ActiveAdhanState = null
const listeners = new Set<(state: ActiveAdhanState) => void>()

export function getActiveAdhan(): ActiveAdhanState {
  return currentState
}

export function subscribeActiveAdhan(listener: (state: ActiveAdhanState) => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function startAdhan(prayerId: PrayerId) {
  currentState = { prayerId, isPlaying: true }
  listeners.forEach((listener) => listener(currentState))
}

export function stopAdhan() {
  if (!currentState) return
  currentState = null
  listeners.forEach((listener) => listener(null))
}
