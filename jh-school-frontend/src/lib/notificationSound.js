import { parseJsonResponse } from './utils'

const LOCAL_SOUND_KEY = 'jh-notification-sound-settings'

export const NOTIFICATION_SOUND_PRESETS = [
  { id: 'warm_chime', label: 'Warm Chime (Default)', description: 'Gentle two-tone notification chime' },
  { id: 'school_bell', label: 'School Bell', description: 'Bright classic school bell ring' },
  { id: 'crystal_ping', label: 'Crystal Ping', description: 'Crisp high-clarity alert tone' },
  { id: 'soft_ding', label: 'Soft Ding', description: 'Minimal subtle single ding' },
  { id: 'ascending_notes', label: 'Ascending Notes', description: 'Three uplifting harmonic notes' },
  { id: 'custom', label: 'Custom Uploaded Audio', description: 'Play your uploaded MP3, WAV, or OGG sound' },
  { id: 'silent', label: 'Silent (Mute)', description: 'Show visual notification only' },
]

export const DEFAULT_SOUND_SETTINGS = {
  homeworkNotificationsEnabled: true,
  soundPreset: 'warm_chime',
  customSoundName: '',
  customSoundMime: '',
  customSoundData: '',
}

let sharedAudioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx()
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {})
  }
  return sharedAudioCtx
}

function playToneNotes(notes) {
  const ctx = getAudioContext()
  if (!ctx) return false
  const now = ctx.currentTime
  notes.forEach(({ freq, delay = 0, duration = 0.24, type = 'sine', gain = 0.18 }) => {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now + delay)

    amp.gain.setValueAtTime(0.0001, now + delay)
    amp.gain.exponentialRampToValueAtTime(Math.max(0.01, gain), now + delay + 0.02)
    amp.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration)

    osc.connect(amp)
    amp.connect(ctx.destination)
    osc.start(now + delay)
    osc.stop(now + delay + duration + 0.03)
  })
  return true
}

export function playPresetTone(presetId = 'warm_chime') {
  switch (presetId) {
    case 'silent':
      return false
    case 'school_bell':
      return playToneNotes([
        { freq: 880, delay: 0, duration: 0.22, type: 'triangle', gain: 0.2 },
        { freq: 1174.66, delay: 0.08, duration: 0.22, type: 'triangle', gain: 0.16 },
        { freq: 880, delay: 0.24, duration: 0.3, type: 'triangle', gain: 0.2 },
        { freq: 1174.66, delay: 0.32, duration: 0.35, type: 'sine', gain: 0.15 },
      ])
    case 'crystal_ping':
      return playToneNotes([
        { freq: 1318.51, delay: 0, duration: 0.28, type: 'sine', gain: 0.18 },
        { freq: 1975.53, delay: 0.07, duration: 0.32, type: 'sine', gain: 0.12 },
      ])
    case 'soft_ding':
      return playToneNotes([
        { freq: 783.99, delay: 0, duration: 0.26, type: 'sine', gain: 0.16 },
      ])
    case 'ascending_notes':
      return playToneNotes([
        { freq: 523.25, delay: 0, duration: 0.18, type: 'sine', gain: 0.15 },
        { freq: 659.25, delay: 0.12, duration: 0.18, type: 'sine', gain: 0.16 },
        { freq: 783.99, delay: 0.24, duration: 0.28, type: 'sine', gain: 0.18 },
      ])
    case 'warm_chime':
    default:
      return playToneNotes([
        { freq: 659.25, delay: 0, duration: 0.22, type: 'sine', gain: 0.17 },
        { freq: 987.77, delay: 0.13, duration: 0.32, type: 'sine', gain: 0.18 },
      ])
  }
}

export async function playNotificationSound(settings = DEFAULT_SOUND_SETTINGS, overridePreset) {
  const cfg = { ...DEFAULT_SOUND_SETTINGS, ...(settings || {}) }
  if (!cfg.homeworkNotificationsEnabled && !overridePreset) return false
  const preset = overridePreset || cfg.soundPreset || 'warm_chime'
  if (preset === 'silent') return false

  if (preset === 'custom' && cfg.customSoundData) {
    try {
      const audio = new Audio(cfg.customSoundData)
      audio.volume = 0.85
      await audio.play()
      return true
    } catch {
      return playPresetTone('warm_chime')
    }
  }

  return playPresetTone(preset)
}

export function getCachedSoundSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_SOUND_KEY) || 'null')
    if (raw && typeof raw === 'object') {
      return { ...DEFAULT_SOUND_SETTINGS, ...raw }
    }
  } catch {
    // ignore storage parse failure
  }
  return { ...DEFAULT_SOUND_SETTINGS }
}

export function cacheSoundSettings(settings) {
  const merged = { ...DEFAULT_SOUND_SETTINGS, ...(settings || {}) }
  try {
    localStorage.setItem(LOCAL_SOUND_KEY, JSON.stringify(merged))
  } catch {
    // ignore storage quota errors
  }
  return merged
}

export async function fetchSoundSettings() {
  try {
    const response = await fetch('/api/notifications/sound-settings', { credentials: 'same-origin' })
    if (!response.ok) return getCachedSoundSettings()
    const data = await parseJsonResponse(response, 'Unable to load sound preferences.')
    if (data?.settings) {
      return cacheSoundSettings(data.settings)
    }
  } catch {
    // fall back to local cache
  }
  return getCachedSoundSettings()
}

export async function saveSoundSettings(nextSettings, { applyAsDefault = false } = {}) {
  const payload = { ...DEFAULT_SOUND_SETTINGS, ...(nextSettings || {}), applyAsDefault }
  const cached = cacheSoundSettings(payload)
  const response = await fetch('/api/notifications/sound-settings', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await parseJsonResponse(response, 'Unable to save sound settings.')
  if (!response.ok) {
    throw new Error(data?.message || 'Unable to save sound settings.')
  }
  const saved = cacheSoundSettings(data?.settings || cached)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('jh-sound-settings-changed', { detail: saved }))
  }
  return saved
}

export function readCustomAudioFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No audio file selected.'))
      return
    }
    const maxBytes = 1024 * 1024 // 1 MB raw file (~1.35 MB base64)
    if (file.size > maxBytes) {
      reject(new Error('Audio file must be 1 MB or smaller.'))
      return
    }
    const validExt = /\.(mp3|wav|ogg|m4a|aac|webm)$/i.test(file.name || '')
    const validType = String(file.type || '').startsWith('audio/')
    if (!validType && !validExt) {
      reject(new Error('Please select a valid audio file (MP3, WAV, OGG, M4A, or AAC).'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      resolve({
        name: file.name,
        mime: file.type || 'audio/mpeg',
        dataUrl: String(reader.result || ''),
      })
    }
    reader.onerror = () => reject(new Error('Failed to read the audio file.'))
    reader.readAsDataURL(file)
  })
}
