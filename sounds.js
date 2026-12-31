/**
 * Sound/ringtone configuration store for @local/dsh-clock.
 *
 * Layering:
 *   - bundled defaults:  sounds.json next to this file
 *   - user overrides:   ~/.dsh/dsh-clock/sounds.json (or $DSH_CLOCK_SOUNDS)
 *
 * A sound is either { id, label, tones: [{ f, at, d, g?, wave? }] } (Web Audio
 * synthesized) or { id, label, url } (an audio URL played by the browser).
 * Other plugins / users can register or select sounds through this store
 * (exposed as HTTP /dsh-clock/sounds, the clock tool, and well-known globals).
 */

import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const EVENT_KEYS = ['countdown', 'alarm', 'focusDone', 'breakDone']
const EVENT_LABELS = { countdown: '倒计时响铃', alarm: '闹钟响铃', focusDone: '番茄钟专注结束', breakDone: '番茄钟休息结束' }
function eventKeyOf(raw) {
  const key = String(raw ?? '').trim()
  return key === 'ring' ? 'alarm' : key
}
const WAVES = new Set(['sine', 'square', 'sawtooth', 'triangle'])
const ID_RE = /^[A-Za-z0-9_.-]{1,48}$/
const FALLBACK = {
  volume: 0.8,
  events: { countdown: 'countdown-done', alarm: 'bell-ring', focusDone: 'focus-down', breakDone: 'break-up' },
  sounds: [
    { id: 'bell-ring', label: '小铃（默认）', tones: [{ f: 1040, at: 0, d: 0.18, g: 0.28 }, { f: 1318, at: 0.2, d: 0.18, g: 0.28 }, { f: 1040, at: 0.4, d: 0.3, g: 0.28 }] },
    { id: 'focus-down', label: '专注结束（下行）', tones: [{ f: 784, at: 0, d: 0.25, g: 0.22 }, { f: 587, at: 0.32, d: 0.45, g: 0.24 }] },
    { id: 'break-up', label: '休息结束（上行）', tones: [{ f: 587, at: 0, d: 0.25, g: 0.22 }, { f: 880, at: 0.3, d: 0.45, g: 0.24 }] },
  ],
}

function num(v, min, max) {
  const n = Number(v)
  return Number.isFinite(n) && n >= min && n <= max ? n : null
}

function normalizeSound(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('sound 要是一个对象。')
  const id = String(raw.id ?? '').trim()
  if (!ID_RE.test(id)) throw new Error('sound.id 只能是 1–48 位的字母、数字、_ . -。')
  const label = String(raw.label ?? id).slice(0, 80).trim() || id
  if (Array.isArray(raw.tones) && raw.tones.length > 0) {
    if (raw.tones.length > 64) throw new Error('tones 最多 64 个。')
    const tones = raw.tones.map((t, i) => {
      const f = num(t?.f, 20, 20000)
      const at = t?.at === undefined ? 0 : num(t.at, 0, 30)
      const d = num(t?.d, 0.02, 5)
      const g = t?.g === undefined ? 0.25 : num(t.g, 0, 2)
      if (f === null || at === null || d === null || g === null) throw new Error(`tones[${i}] 要有 f(20–20000)、d(0.02–5)，at(0–30)、g(0–2) 可选。`)
      const wave = t?.wave === undefined ? 'sine' : String(t.wave)
      if (!WAVES.has(wave)) throw new Error(`tones[${i}].wave 只认 sine/square/sawtooth/triangle。`)
      return { f, at, d, g, wave }
    })
    return { id, label, tones }
  }
  if (typeof raw.url === 'string' && raw.url.trim()) {
    const url = raw.url.trim()
    if (url.length > 4000) throw new Error('url 太长了。')
    return { id, label, url }
  }
  throw new Error('sound 要有 tones 数组或 url。')
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
}

export function createSoundStore({ defaultPath, userPath }) {
  let cache = { stamp: '', config: null }
  function stampOf(path) {
    try {
      const st = statSync(path)
      return path + ':' + st.mtimeMs + ':' + st.size
    } catch {
      return path + ':missing'
    }
  }
  function readUser() {
    const raw = readJson(userPath)
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  }
  function writeUser(user) {
    mkdirSync(dirname(userPath), { recursive: true })
    writeFileSync(userPath, JSON.stringify(user, null, 2) + '\n', 'utf8')
    cache.stamp = ''
  }
  function build() {
    const baseRaw = readJson(defaultPath) || FALLBACK
    const user = readUser()
    const byId = new Map()
    const add = (list) => {
      if (!Array.isArray(list)) return
      for (const raw of list) {
        try {
          const s = normalizeSound(raw)
          byId.set(s.id, s)
        } catch { /* skip bad bundled entry */ }
      }
    }
    add(baseRaw.sounds)
    add(user.sounds)
    const sounds = [...byId.values()]
    const events = {}
    for (const key of EVENT_KEYS) {
      const candidates = key === 'countdown'
        ? [user.events?.countdown, user.events?.ring, baseRaw.events?.countdown, baseRaw.events?.ring, baseRaw.events?.alarm]
        : key === 'alarm'
          ? [user.events?.alarm, user.events?.ring, baseRaw.events?.alarm, baseRaw.events?.ring, baseRaw.events?.countdown]
          : [user.events?.[key], baseRaw.events?.[key]]
      const pick = [...candidates, sounds[0]?.id].find((id) => typeof id === 'string' && byId.has(id))
      events[key] = pick || ''
    }
    const rawVol = user.volume !== undefined ? user.volume : baseRaw.volume
    const volume = num(rawVol, 0, 1) ?? 0.8
    return { volume, events, sounds }
  }
  function get() {
    const stamp = stampOf(defaultPath) + '|' + stampOf(userPath)
    if (!cache.config || stamp !== cache.stamp) {
      cache = { stamp, config: build() }
    }
    return cache.config
  }
  function set(patch = {}) {
    const current = get()
    const user = readUser()
    if (Array.isArray(user.sounds)) {
      user.sounds = user.sounds.filter((s) => { try { normalizeSound(s); return true } catch { return false } })
    }
    if (patch.volume !== undefined) {
      const v = num(patch.volume, 0, 1)
      if (v === null) throw new Error('volume 要在 0–1 之间。')
      user.volume = v
    }
    if (patch.events && typeof patch.events === 'object') {
      user.events = user.events && typeof user.events === 'object' ? user.events : {}
      const ids = new Set(current.sounds.map((s) => s.id))
      for (const [rawKey, val] of Object.entries(patch.events)) {
        const key = eventKeyOf(rawKey)
        if (!EVENT_KEYS.includes(key)) throw new Error('event 只认 countdown / alarm / focusDone / breakDone。')
        const id = String(val ?? '').trim()
        if (!ids.has(id)) throw new Error('没有这个铃声：' + id + '（先用 sounds 看列表）。')
        user.events[key] = id
      }
    }
    writeUser(user)
    return get()
  }
  function register(rawSound, selectEvent = '') {
    const sound = normalizeSound(rawSound)
    const user = readUser()
    const list = Array.isArray(user.sounds) ? user.sounds.filter((s) => s && s.id !== sound.id) : []
    list.push(sound)
    user.sounds = list
    if (selectEvent) {
      const key = eventKeyOf(selectEvent)
      if (!EVENT_KEYS.includes(key)) throw new Error('event 只认 countdown / alarm / focusDone / breakDone。')
      user.events = user.events && typeof user.events === 'object' ? user.events : {}
      user.events[key] = sound.id
    }
    writeUser(user)
    return get()
  }
  function remove(id) {
    const user = readUser()
    if (Array.isArray(user.sounds)) user.sounds = user.sounds.filter((s) => s && s.id !== id)
    if (user.events && typeof user.events === 'object') {
      for (const key of Object.keys(user.events)) if (user.events[key] === id) delete user.events[key]
    }
    writeUser(user)
    return get()
  }
  function reset() {
    try { rmSync(userPath, { force: true }) } catch { /* ignore */ }
    cache.stamp = ''
    return get()
  }
  function describe() {
    const cfg = get()
    const ids = cfg.sounds.map((s) => s.id).join(' / ')
    const lines = EVENT_KEYS.map((k) => `${EVENT_LABELS[k]}=${cfg.events[k] || '（无）'}`).join('；')
    return `铃声：${lines}；音量 ${Math.round(cfg.volume * 100)}%。可用铃声：${ids}。自定义铃声写到 ${userPath}，或用 HTTP POST /dsh-clock/sounds（register/set/remove/reset）或 clock 工具 register-sound/set-sound。`
  }
  return { get, set, register, remove, reset, describe, userPath, defaultPath }
}

export function defaultUserSoundsPath() {
  return process.env.DSH_CLOCK_SOUNDS || join(homedir(), '.dsh', 'dsh-clock', 'sounds.json')
}
