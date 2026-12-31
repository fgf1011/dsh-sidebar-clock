/**
 * Host half of dsh-sidebar-clock.
 *
 * Owns the shared timer/alarm state, the `clock` agent tool, the HTTP surface
 * the right-sidebar panel polls, and a small host-side clock that rings and
 * delivers custom messages even when nobody is looking at the panel.
 */

import { randomUUID } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createSoundStore, defaultUserSoundsPath, EVENT_KEYS } from './sounds.js'

const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))

export const name = 'dsh-sidebar-clock'
export const inject = ['tools', 'webServer']

const ROUTE = '/dsh-clock'
const FOCUS_DEFAULT_MS = 25 * 60 * 1000
const BREAK_DEFAULT_MS = 5 * 60 * 1000
const MAX_MS = 24 * 60 * 60 * 1000
const MIN_REPEAT_MIN = 1 / 60 // 1 second, allows quick tool tests
const MAX_RING_MIN = 120
const MAX_GAP_MIN = 720
const MAX_TIMES = 20
const MAX_MESSAGE = 2000
const MAX_ALARMS = 50
const MAX_ALARM_AHEAD_MS = 366 * 24 * 60 * 60 * 1000

const EMPTY = {
  kind: 'idle',
  status: 'idle',
  phase: null,
  durationMs: 0,
  remainingMs: 0,
  endsAt: 0,
  focusMs: FOCUS_DEFAULT_MS,
  breakMs: BREAK_DEFAULT_MS,
  completedFocus: 0,
  message: '',
  sessionId: '',
  ringMinutes: 1,
  everyMinutes: 5,
  times: 1,
  ringsDone: 0,
  ringEndsAt: 0,
  nextRingAt: 0,
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

function fmt(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const s = total % 60
  const m = Math.floor(total / 60) % 60
  const h = Math.floor(total / 3600)
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`
}

function clockOf(epoch) {
  const d = new Date(epoch)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
}

function numberIn(value, min, max) {
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max ? n : null
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > 8192) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {})
      } catch {
        reject(new Error('invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

function parseRepeat(input) {
  const ringRaw = input.ringMinutes === undefined ? 1 : numberIn(input.ringMinutes, MIN_REPEAT_MIN, MAX_RING_MIN)
  const everyRaw = input.everyMinutes === undefined ? 5 : numberIn(input.everyMinutes, MIN_REPEAT_MIN, MAX_GAP_MIN)
  let timesRaw = 1
  if (input.times !== undefined) {
    const n = Number(input.times)
    timesRaw = Number.isInteger(n) && n >= 1 && n <= MAX_TIMES ? n : null
  }
  if (ringRaw === null || everyRaw === null || timesRaw === null) {
    throw new Error(`响铃设置超出范围：ringMinutes ${MIN_REPEAT_MIN}–${MAX_RING_MIN} 分钟，everyMinutes ${MIN_REPEAT_MIN}–${MAX_GAP_MIN} 分钟，times 1–${MAX_TIMES} 的整数。`)
  }
  return { ringMinutes: ringRaw, everyMinutes: everyRaw, times: timesRaw }
}

function weekday1(d) {
  const w = d.getDay()
  return w === 0 ? 7 : w
}

function parseRepeatRule(input) {
  const raw = input.repeat === undefined || input.repeat === null ? 'none' : String(input.repeat).trim().toLowerCase()
  if (raw === '' || raw === 'none' || raw === 'once') return null
  if (raw === 'daily') return { freq: 'daily' }
  if (raw === 'weekdays') return { freq: 'weekly', days: [1, 2, 3, 4, 5] }
  if (raw === 'weekly') {
    if (!Array.isArray(input.weekdays) || input.weekdays.length === 0) {
      throw new Error('repeat=weekly 要给 weekdays（1=周一 … 7=周日的数组）。')
    }
    const days = [...new Set(input.weekdays.map(Number))]
    if (days.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) {
      throw new Error('weekdays 要是 1–7 的整数（1=周一，7=周日）。')
    }
    days.sort((a, b) => a - b)
    return { freq: 'weekly', days }
  }
  if (raw === 'monthly') {
    let rawDays = []
    if (Array.isArray(input.monthDays) && input.monthDays.length) rawDays = input.monthDays
    else if (input.dayOfMonth !== undefined) rawDays = [input.dayOfMonth]
    else throw new Error('repeat=monthly 要给 monthDays（每月哪些天，1–31 的数组）或 dayOfMonth。')
    const days = [...new Set(rawDays.map(Number))]
    if (days.some((d) => !Number.isInteger(d) || d < 1 || d > 31)) {
      throw new Error('monthDays 要是 1–31 的整数（超过当月天数的那天按月末算）。')
    }
    days.sort((a, b) => a - b)
    return { freq: 'monthly', days }
  }
  throw new Error('repeat 只认 none / daily / weekdays / weekly / monthly。')
}

function parseTimeOfDay(input, now) {
  const raw = typeof input.at === 'string' ? input.at.trim() : ''
  if (!raw) throw new Error('重复闹钟要给 at（比如 "07:30"），用它的时分秒。')
  const hm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(raw)
  if (hm) {
    const hour = Number(hm[1])
    const minute = Number(hm[2])
    const second = hm[3] === undefined ? 0 : Number(hm[3])
    if (hour > 23 || minute > 59 || second > 59) throw new Error('时间不对：' + raw + '。用 24 小时制 HH:MM。')
    return { hour, minute, second }
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(raw)) {
    const ms = Date.parse(raw.replace(' ', 'T'))
    if (!Number.isFinite(ms)) throw new Error('认不出这个时间：' + raw + '。')
    const d = new Date(ms)
    return { hour: d.getHours(), minute: d.getMinutes(), second: d.getSeconds() }
  }
  throw new Error('认不出这个时间：' + raw + '。用 "HH:MM" 或 ISO 时间。')
}

function nextOccurrence(repeat, hms, afterMs) {
  const base = new Date(afterMs)
  for (let offset = 0; offset <= 800; offset++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, hms.hour, hms.minute, hms.second, 0)
    if (d.getTime() <= afterMs) continue
    if (repeat.freq === 'daily') return d.getTime()
    if (repeat.freq === 'weekly') {
      if (repeat.days.includes(weekday1(d))) return d.getTime()
    } else if (repeat.freq === 'monthly') {
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
      const allowed = new Set(repeat.days.map((x) => Math.min(x, last)))
      if (allowed.has(d.getDate())) return d.getTime()
    }
  }
  return 0
}

function repeatText(repeat) {
  if (!repeat) return ''
  if (repeat.freq === 'daily') return '每天'
  if (repeat.freq === 'weekly') {
    if (repeat.days.length === 5 && [1, 2, 3, 4, 5].every((d) => repeat.days.includes(d))) return '工作日'
    const names = ['一', '二', '三', '四', '五', '六', '日']
    return '每周' + repeat.days.map((d) => names[d - 1]).join('、')
  }
  if (repeat.freq === 'monthly') return '每月 ' + repeat.days.join('、') + ' 日'
  return ''
}

function fullWhen(epoch, now) {
  const d = new Date(epoch)
  const n = new Date(now)
  const date = d.toDateString() === n.toDateString()
    ? '今天'
    : (d.getFullYear() === n.getFullYear()
      ? (d.getMonth() + 1) + '-' + pad2(d.getDate())
      : d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()))
  return date + ' ' + clockOf(epoch)
}

function parseWhen(input, now) {
  if (input.inSeconds !== undefined) {
    const sec = numberIn(input.inSeconds, 1, MAX_ALARM_AHEAD_MS / 1000)
    if (sec === null) throw new Error('inSeconds 要在 1 秒到 366 天之间。')
    return Math.round(now + sec * 1000)
  }
  const raw = typeof input.at === 'string' ? input.at.trim() : ''
  if (!raw) throw new Error('设闹钟要给 at（比如 "07:30"）或 inSeconds。')
  const hm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(raw)
  if (hm) {
    const hh = Number(hm[1])
    const mm = Number(hm[2])
    const ss = hm[3] === undefined ? 0 : Number(hm[3])
    if (hh > 23 || mm > 59 || ss > 59) throw new Error('时间不对：' + raw + '。用 24 小时制 HH:MM。')
    const d = new Date(now)
    d.setHours(hh, mm, ss, 0)
    if (d.getTime() <= now) d.setDate(d.getDate() + 1)
    return d.getTime()
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(raw)) {
    const ms = Date.parse(raw.replace(' ', 'T'))
    if (!Number.isFinite(ms)) throw new Error('认不出这个时间：' + raw + '。用 "HH:MM" 或 ISO 时间（2026-12-30T07:30:00+08:00）。')
    if (ms <= now) throw new Error('这个时间已经过去了：' + raw + '。')
    if (ms - now > MAX_ALARM_AHEAD_MS) throw new Error('闹钟最多设到 366 天以后。')
    return ms
  }
  throw new Error('认不出这个时间：' + raw + '。用 "HH:MM"（下一次到这个点）或 ISO 时间。')
}

export function apply(ctx) {
  const soundStore = createSoundStore({
    defaultPath: join(PLUGIN_DIR, 'sounds.json'),
    userPath: defaultUserSoundsPath(),
  })
  const soundApi = {
    get: () => soundStore.get(),
    set: (patch) => soundStore.set(patch),
    register: (sound, selectEvent) => soundStore.register(sound, selectEvent),
    remove: (id) => soundStore.remove(id),
    reset: () => soundStore.reset(),
    describe: () => soundStore.describe(),
    events: EVENT_KEYS,
  }
  try { globalThis[Symbol.for('dsh-clock.sounds')] = soundApi } catch { /* ignore */ }
  ctx.effect(() => () => {
    try { if (globalThis[Symbol.for('dsh-clock.sounds')] === soundApi) delete globalThis[Symbol.for('dsh-clock.sounds')] } catch { /* ignore */ }
  })
  let state = { ...EMPTY }
  let alarms = []
  let alarmCounter = 0
  let lastDelivery = null
  // Monotonic counter of automatic transitions; the panel uses it for chimes
  // that are not part of the continuous ringing loop (pomodoro handovers).
  let seq = 0
  let lastEvent = null
  function note(kind, at) {
    seq += 1
    lastEvent = { seq, kind, at }
  }

  function service(key) {
    try {
      const v = typeof ctx.get === 'function' ? ctx.get(key) : undefined
      if (v) return v
    } catch { /* fall through */ }
    try { return ctx[key] } catch { return undefined }
  }

  function defaultSessionId() {
    try {
      const reg = service('agents')
      if (!reg) return ''
      const list = typeof reg.roots === 'function' ? reg.roots() : typeof reg.list === 'function' ? reg.list() : []
      const live = (Array.isArray(list) ? list : []).filter(Boolean)
      if (!live.length) return ''
      const score = (a) => {
        const s = a.session || {}
        const h = s.header || {}
        const v = h.updatedAt ?? h.createdAt ?? s.updatedAt ?? s.createdAt
        const n = typeof v === 'number' ? v : Date.parse(String(v ?? '')) || 0
        return Number.isFinite(n) ? n : 0
      }
      live.sort((a, b) => score(b) - score(a))
      const best = live[0]
      return String(best?.session?.header?.id ?? best?.id ?? '')
    } catch {
      return ''
    }
  }

  async function deliverToSession(text, sessionId, meta) {
    const body = String(text ?? '').trim()
    if (!body) return
    let sid = String(sessionId || '').trim()
    if (!sid) sid = defaultSessionId()
    const record = { at: Date.now(), sessionId: sid, text: body, ok: false }
    if (!sid) {
      record.error = '没有可投递的会话'
      lastDelivery = record
      return
    }
    let agent = null
    const sc = service('sessionController')
    try {
      if (typeof sc?.resolveAgent === 'function') {
        const resolved = await sc.resolveAgent(sid)
        if (resolved?.agent) agent = resolved.agent
        else if (resolved?.error) throw resolved.error
      }
    } catch (error) {
      record.error = error instanceof Error ? error.message : String(error)
    }
    if (!agent) {
      const reg = service('agents')
      if (typeof reg?.get === 'function') agent = reg.get(sid) ?? null
    }
    if (!agent || typeof agent.followup !== 'function') {
      record.error = record.error || '找不到会话 ' + sid
      lastDelivery = record
      return
    }
    const source = { kind: 'clock-alarm' }
    if (meta?.kind === 'alarm') source.label = meta.label ? '小钟闹钟：' + meta.label : '小钟闹钟'
    else source.label = '小钟倒计时'
    const message = {
      id: 'clock-' + randomUUID(),
      role: 'user',
      content: [{ type: 'text', text: body }],
      source,
    }
    agent.followup(message)
    try {
      const store = service('sessions')
      if (store && typeof store.flush === 'function' && agent.session) await store.flush(agent.session)
    } catch { /* delivery already queued */ }
    record.ok = true
    lastDelivery = record
  }

  function deliverMessage(text, sessionId, meta) {
    if (!String(text ?? '').trim()) return
    void deliverToSession(text, sessionId, meta).catch((error) => {
      lastDelivery = { at: Date.now(), sessionId: String(sessionId || ''), text: String(text), ok: false, error: error instanceof Error ? error.message : String(error) }
    })
  }

  function ringMs() { return Math.round(state.ringMinutes * 60000) }
  function everyMs() { return Math.round(state.everyMinutes * 60000) }

  function advanceCountdownRing(now) {
    if (state.kind !== 'countdown') return
    let guard = 0
    while (guard++ < 2000) {
      if (state.status === 'ringing') {
        if (state.ringEndsAt > now) break
        const ended = state.ringEndsAt
        if (state.ringsDone < state.times) {
          state.status = 'waiting'
          state.ringEndsAt = 0
          state.nextRingAt = ended + everyMs()
          note('countdown-ring-end', ended)
          continue
        }
        state.status = 'finished'
        state.ringEndsAt = 0
        state.nextRingAt = 0
        note('countdown-ended', ended)
        break
      }
      if (state.status === 'waiting') {
        if (state.nextRingAt > now) break
        const started = state.nextRingAt
        state.ringsDone += 1
        state.status = 'ringing'
        state.nextRingAt = 0
        state.ringEndsAt = started + ringMs()
        note('countdown-ring', started)
        continue
      }
      break
    }
  }

  function rescheduleRecurring(a, fromMs) {
    if (!a.repeat) return false
    const next = nextOccurrence(a.repeat, a.hms, Math.max(a.at, fromMs))
    if (!next) return false
    a.at = next
    a.status = 'scheduled'
    a.ringsDone = 0
    a.ringEndsAt = 0
    a.nextRingAt = 0
    note('alarm-next', next)
    return true
  }

  function advanceAlarms(now) {
    if (!alarms.length) return
    const keep = []
    for (const a of alarms) {
      if (!a.enabled) { keep.push(a); continue }
      if (a.status === 'scheduled' && a.at <= now) {
        a.status = 'ringing'
        a.ringsDone = 1
        a.ringEndsAt = a.at + a.ringMs
        note('alarm-ring', a.at)
        deliverMessage(a.message, a.sessionId, { kind: 'alarm', label: a.label })
      }
      let guard = 0
      while (guard++ < 2000) {
        if (a.status === 'ringing') {
          if (a.ringEndsAt > now) break
          const ended = a.ringEndsAt
          if (a.ringsDone < a.times) {
            a.status = 'waiting'
            a.ringEndsAt = 0
            a.nextRingAt = ended + a.everyMs
            note('alarm-ring-end', ended)
            continue
          }
          note('alarm-done', ended)
          if (a.repeat) {
            // keep the alarm and schedule its next occurrence
            const next = nextOccurrence(a.repeat, a.hms, Math.max(a.at, now))
            if (next) {
              a.at = next
              a.status = 'scheduled'
              a.ringsDone = 0
              a.ringEndsAt = 0
              a.nextRingAt = 0
              note('alarm-next', next)
            } else {
              a.status = 'done'
            }
          } else {
            a.status = 'done'
          }
          break
        }
        if (a.status === 'waiting') {
          if (a.nextRingAt > now) break
          const started = a.nextRingAt
          a.ringsDone += 1
          a.status = 'ringing'
          a.ringEndsAt = started + a.ringMs
          a.nextRingAt = 0
          note('alarm-ring', started)
          continue
        }
        break
      }
      if (a.status !== 'done') keep.push(a)
    }
    alarms.length = 0
    for (const a of keep) alarms.push(a)
  }

  function advance(now) {
    if (state.status === 'running') {
      if (state.kind === 'countdown') {
        if (state.endsAt <= now) {
          const ended = state.endsAt
          state.status = 'ringing'
          state.ringsDone = 1
          state.remainingMs = 0
          state.endsAt = 0
          state.ringEndsAt = ended + ringMs()
          state.nextRingAt = 0
          note('countdown-done', ended)
          deliverMessage(state.message, state.sessionId, { kind: 'countdown' })
        }
      } else if (state.kind === 'pomodoro') {
        let guard = 0
        while (state.endsAt <= now) {
          const ended = state.endsAt
          if (state.phase === 'focus') {
            state.completedFocus += 1
            state.phase = 'break'
            state.durationMs = state.breakMs
            state.endsAt = ended + state.breakMs
            note('focus-done', ended)
          } else {
            state.phase = 'focus'
            state.durationMs = state.focusMs
            state.endsAt = ended + state.focusMs
            note('break-done', ended)
          }
          if (++guard > 400) {
            state.endsAt = now + state.durationMs
            break
          }
        }
        state.remainingMs = Math.max(0, state.endsAt - now)
      }
    }
    advanceCountdownRing(now)
    advanceAlarms(now)
  }

  function snapshot(now = Date.now()) {
    const running = state.status === 'running'
    const timerRinging = state.kind === 'countdown' && state.status === 'ringing'
    const alarmList = alarms.map((a) => ({
      id: a.id,
      label: a.label,
      message: a.message,
      at: a.at,
      status: a.enabled ? a.status : 'disabled',
      enabled: a.enabled !== false,
      sessionId: a.sessionId,
      sessionCustom: a.sessionCustom === true,
      ringsDone: a.ringsDone,
      times: a.times,
      ringMinutes: a.ringMinutes,
      everyMinutes: a.everyMinutes,
      repeat: a.repeat
        ? (a.repeat.freq === 'monthly'
          ? { freq: 'monthly', monthDays: a.repeat.days }
          : a.repeat.freq === 'weekly'
            ? { freq: 'weekly', weekdays: a.repeat.days }
            : { freq: a.repeat.freq })
        : null,
      ringLeftMs: a.status === 'ringing' ? Math.max(0, a.ringEndsAt - now) : 0,
      nextRingMs: a.status === 'waiting' ? Math.max(0, a.nextRingAt - now) : a.status === 'scheduled' ? Math.max(0, a.at - now) : 0,
      nextAt: a.status === 'waiting' ? a.nextRingAt : a.status === 'scheduled' ? a.at : 0,
    }))
    return {
      kind: state.kind,
      status: state.status,
      phase: state.phase,
      durationMs: state.durationMs,
      remainingMs: running ? Math.max(0, state.endsAt - now) : state.remainingMs,
      endsAt: running ? state.endsAt : 0,
      focusMs: state.focusMs,
      breakMs: state.breakMs,
      completedFocus: state.completedFocus,
      message: state.message,
      ringMinutes: state.ringMinutes,
      everyMinutes: state.everyMinutes,
      times: state.times,
      ringsDone: state.ringsDone,
      timerRinging,
      ringLeftMs: timerRinging ? Math.max(0, state.ringEndsAt - now) : 0,
      nextRingMs: state.kind === 'countdown' && state.status === 'waiting' ? Math.max(0, state.nextRingAt - now) : 0,
      nextRingAt: state.kind === 'countdown' && state.status === 'waiting' ? state.nextRingAt : 0,
      ringing: timerRinging || alarmList.some((a) => a.status === 'ringing'),
      alarms: alarmList,
      sounds: soundStore.get(),
      lastDelivery,
      now,
      seq,
      lastEvent,
    }
  }

  function describeAlarm(a, now) {
    const label = a.label ? ' ' + a.label : ''
    const tag = '[' + a.id + ']'
    const rep = repeatText(a.repeat)
    const repPrefix = rep ? rep + ' ' : ''
    if (!a.enabled) {
      return `闹钟 ${tag}${label} ${repPrefix}已停用（原定 ${fullWhen(a.at, now)}；用 update-alarm enabled:true 启用）。`
    }
    if (a.status === 'scheduled') {
      return `闹钟 ${tag}${label} ${repPrefix}${fullWhen(a.at, now)} 响（还有 ${fmt(a.at - now)}；响 ${a.ringMinutes} 分钟，停 ${a.everyMinutes} 分钟再响，共 ${a.times} 轮）。`
    }
    if (a.status === 'ringing') {
      return `闹钟 ${tag}${label} ${repPrefix}正在响（第 ${a.ringsDone}/${a.times} 轮，还响 ${fmt(a.ringEndsAt - now)}）。用 dismiss 关掉。`
    }
    if (a.status === 'waiting') {
      return `闹钟 ${tag}${label} ${repPrefix}第 ${a.ringsDone}/${a.times} 轮响过，${fmt(a.nextRingAt - now)} 后（${clockOf(a.nextRingAt)}）再响。`
    }
    return ''
  }

  function describe(now = Date.now()) {
    const s = snapshot(now)
    const parts = []
    if (s.kind === 'idle') parts.push('小钟空着，没有在计时。')
    else if (s.kind === 'countdown') {
      const msg = s.message ? `到点会发消息：「${s.message}」。` : ''
      if (s.status === 'running') parts.push(`倒计时 ${fmt(s.remainingMs)}，到 ${clockOf(s.endsAt)} 结束。${msg}`)
      else if (s.status === 'paused') parts.push(`倒计时已暂停，还剩 ${fmt(s.remainingMs)}。${msg}`)
      else if (s.status === 'ringing') parts.push(`倒计时时间到，正在响铃（第 ${s.ringsDone}/${s.times} 轮，还响 ${fmt(s.ringLeftMs)}）。用 dismiss 关掉。`)
      else if (s.status === 'waiting') parts.push(`倒计时时间到，已响 ${s.ringsDone}/${s.times} 轮；${fmt(s.nextRingMs)} 后（${clockOf(s.nextRingAt)}）再响。用 dismiss 关掉。`)
      else if (s.status === 'finished') parts.push('倒计时已结束。')
      else parts.push(`倒计时停在 ${fmt(s.remainingMs)}，还没开始。`)
    } else {
      const phase = s.phase === 'break' ? '休息' : '专注'
      const done = `已完成 ${s.completedFocus} 个专注段`
      if (s.status === 'running') parts.push(`番茄钟：${phase} ${fmt(s.remainingMs)}，到 ${clockOf(s.endsAt)} 结束；${done}。`)
      else if (s.status === 'paused') parts.push(`番茄钟已暂停：${phase}，还剩 ${fmt(s.remainingMs)}；${done}。`)
      else parts.push(`番茄钟停在${phase} ${fmt(s.remainingMs)}，还没开始；${done}。`)
    }
    if (s.alarms.length) {
      parts.push(`闹钟 ${s.alarms.length} 个：`)
      for (const a of alarms) {
        const t = describeAlarm(a, now)
        if (t) parts.push(t)
      }
    }
    if (lastDelivery && !lastDelivery.ok && lastDelivery.error) {
      parts.push(`上一次消息没发出去：${lastDelivery.error}。`)
    }
    return parts.join(' ')
  }

  function perform(raw, context = {}) {
    const input = raw && typeof raw === 'object' ? raw : {}
    const action = String(input.action ?? 'status')
    const now = Date.now()
    advance(now)
    const inputSession = typeof input.sessionId === 'string' ? input.sessionId.trim() : ''
    const callerSession = inputSession || (typeof context.sessionId === 'string' ? context.sessionId : '')

    if (action === 'status') return { ok: true, text: describe(now) }

    if (action === 'sounds') return { ok: true, text: soundStore.describe() }

    if (action === 'set-sound') {
      const rawEvent = String(input.event ?? '').trim()
      const event = rawEvent === 'ring' ? 'alarm' : rawEvent
      if (!EVENT_KEYS.includes(event)) throw new Error('set-sound 要给 event：countdown / alarm / focusDone / breakDone。')
      const patch = { events: {} }
      if (input.soundId !== undefined) patch.events[event] = String(input.soundId ?? '').trim()
      if (input.volume !== undefined) patch.volume = Number(input.volume)
      soundStore.set(patch)
      return { ok: true, text: soundStore.describe() }
    }

    if (action === 'register-sound') {
      const raw = { id: input.soundId, label: input.soundLabel }
      if (Array.isArray(input.tones)) raw.tones = input.tones
      if (input.soundUrl !== undefined) raw.url = input.soundUrl
      const selectEvent = input.event === undefined ? '' : String(input.event).trim()
      if (input.volume !== undefined) soundStore.set({ volume: Number(input.volume) })
      soundStore.register(raw, selectEvent)
      return { ok: true, text: soundStore.describe() }
    }

    if (action === 'reset-sounds') {
      soundStore.reset()
      return { ok: true, text: soundStore.describe() }
    }

    if (action === 'countdown' || action === 'start-countdown') {
      let ms = null
      if (input.seconds !== undefined) {
        const sec = numberIn(input.seconds, 1, MAX_MS / 1000)
        if (sec !== null) ms = Math.round(sec * 1000)
      } else if (input.minutes !== undefined) {
        const min = numberIn(input.minutes, 1 / 60, MAX_MS / 60000)
        if (min !== null) ms = Math.round(min * 60000)
      }
      if (ms === null) throw new Error('countdown 的时长要在 1 秒到 24 小时之间（给 minutes 或 seconds）。')
      const repeat = parseRepeat(input)
      const message = input.message === undefined ? '' : String(input.message).slice(0, MAX_MESSAGE).trim()
      state = {
        ...EMPTY,
        focusMs: state.focusMs,
        breakMs: state.breakMs,
        kind: 'countdown',
        status: 'running',
        durationMs: ms,
        remainingMs: ms,
        endsAt: now + ms,
        message,
        sessionId: message ? callerSession : '',
        ...repeat,
      }
      return { ok: true, text: describe(now) }
    }

    if (action === 'pomodoro' || action === 'start-pomodoro') {
      const focusMin = input.minutes === undefined ? 25 : numberIn(input.minutes, 1, 180)
      const breakMin = input.breakMinutes === undefined ? 5 : numberIn(input.breakMinutes, 1, 60)
      if (focusMin === null || breakMin === null) throw new Error('番茄钟的分钟数超出范围：专注 1–180，休息 1–60。')
      const focusMs = Math.round(focusMin * 60000)
      const breakMs = Math.round(breakMin * 60000)
      state = {
        ...EMPTY,
        focusMs,
        breakMs,
        kind: 'pomodoro',
        status: 'running',
        phase: 'focus',
        durationMs: focusMs,
        remainingMs: focusMs,
        endsAt: now + focusMs,
      }
      return { ok: true, text: describe(now) }
    }

    if (action === 'alarm' || action === 'set-alarm') {
      if (alarms.length >= MAX_ALARMS) throw new Error(`闹钟最多 ${MAX_ALARMS} 个，先取消一些。`)
      const ringCfg = parseRepeat(input)
      const rule = parseRepeatRule(input)
      let at = 0
      let hms = null
      if (rule) {
        if (input.inSeconds !== undefined) throw new Error('重复闹钟用 at 给时间（HH:MM），不要用 inSeconds。')
        hms = parseTimeOfDay(input, now)
        at = nextOccurrence(rule, hms, now - 1)
        if (!at) throw new Error('算不出下一次时间，检查 repeat 设置。')
      } else {
        at = parseWhen(input, now)
      }
      const label = input.label === undefined ? '' : String(input.label).slice(0, 80).trim()
      const message = input.message === undefined ? '' : String(input.message).slice(0, MAX_MESSAGE).trim()
      alarmCounter += 1
      const id = 'alarm-' + alarmCounter
      alarms.push({
        id,
        label,
        message,
        at,
        repeat: rule,
        hms,
        status: 'scheduled',
        ringsDone: 0,
        times: ringCfg.times,
        ringMinutes: ringCfg.ringMinutes,
        everyMinutes: ringCfg.everyMinutes,
        ringMs: Math.round(ringCfg.ringMinutes * 60000),
        everyMs: Math.round(ringCfg.everyMinutes * 60000),
        ringEndsAt: 0,
        nextRingAt: 0,
        sessionId: message ? callerSession : '',
        sessionCustom: message ? (input.sessionCustom === false ? false : Boolean(inputSession)) : false,
        enabled: true,
        createdAt: now,
      })
      return { ok: true, text: describe(now) }
    }

    if (action === 'cancel-alarm') {
      if (input.all === true) {
        const count = alarms.length
        alarms = []
        return { ok: true, text: count ? `已取消 ${count} 个闹钟。` : '本来就没有闹钟。' }
      }
      const id = String(input.id ?? '').trim()
      if (!id) throw new Error('cancel-alarm 要给 id（用 status 看现有闹钟的编号）。')
      const idx = alarms.findIndex((a) => a.id === id)
      if (idx < 0) throw new Error('没有这个闹钟：' + id + '（用 status 看现有的）。')
      alarms.splice(idx, 1)
      return { ok: true, text: `已取消闹钟 [${id}]。` + (alarms.length ? `还剩 ${alarms.length} 个。` : '现在没有闹钟了。') }
    }

    if (action === 'dismiss') {
      const id = String(input.id ?? '').trim()
      let changed = []
      if (id) {
        const idx = alarms.findIndex((a) => a.id === id)
        if (idx < 0) throw new Error('没有这个闹钟：' + id + '（用 status 看现有的）。')
        const a = alarms[idx]
        if (a.status === 'scheduled') throw new Error('这个闹钟还没响；要取消用 cancel-alarm。')
        if (a.repeat && rescheduleRecurring(a, now)) {
          changed.push('闹钟 [' + id + ']（下次 ' + fullWhen(a.at, now) + '）')
        } else {
          alarms.splice(idx, 1)
          changed.push('闹钟 [' + id + ']')
        }
      } else {
        if (state.kind === 'countdown' && (state.status === 'ringing' || state.status === 'waiting')) {
          state.status = 'finished'
          state.ringEndsAt = 0
          state.nextRingAt = 0
          note('countdown-dismissed', now)
          changed.push('倒计时')
        }
        const keep = []
        for (const a of alarms) {
          if (a.status === 'ringing' || a.status === 'waiting') {
            if (a.repeat && rescheduleRecurring(a, now)) {
              changed.push('闹钟 [' + a.id + ']')
              keep.push(a)
            } else {
              changed.push('闹钟 [' + a.id + ']')
            }
          } else keep.push(a)
        }
        alarms = keep
      }
      if (!changed.length) return { ok: true, text: '现在没有在响的闹钟或倒计时。' }
      return { ok: true, text: `已关闭：${changed.join('、')}。` }
    }

    if (action === 'pause') {
      if (state.status === 'running') {
        state.remainingMs = Math.max(0, state.endsAt - now)
        state.endsAt = 0
        state.status = 'paused'
      }
      return { ok: true, text: describe(now) }
    }

    if (action === 'resume') {
      if (state.status === 'paused') {
        state.endsAt = now + state.remainingMs
        state.status = 'running'
      }
      return { ok: true, text: describe(now) }
    }

    if (action === 'reset') {
      if (state.kind === 'countdown') {
        state.status = 'idle'
        state.remainingMs = state.durationMs
        state.endsAt = 0
        state.ringsDone = 0
        state.ringEndsAt = 0
        state.nextRingAt = 0
      } else if (state.kind === 'pomodoro') {
        state.phase = 'focus'
        state.durationMs = state.focusMs
        state.remainingMs = state.focusMs
        state.status = 'idle'
        state.endsAt = 0
      }
      return { ok: true, text: describe(now) }
    }

    if (action === 'stop') {
      state = { ...EMPTY, focusMs: state.focusMs, breakMs: state.breakMs }
      return { ok: true, text: describe(now) + (alarms.length ? ' 闹钟还在。' : '') }
    }

    if (action === 'set-session') {
      const sid = typeof input.sessionId === 'string' ? input.sessionId.trim() : ''
      let n = 0
      if (state.kind === 'countdown') { state.sessionId = sid; n += 1 }
      for (const a of alarms) {
        if (a.sessionCustom) continue
        a.sessionId = sid
        n += 1
      }
      return {
        ok: true,
        text: n
          ? `已把 ${n} 个倒计时/默认闹钟的消息会话改成 ${sid || '默认（最近活跃会话）'}（单独指定过会话的闹钟没动）。`
          : '现在没有可以同步的倒计时或默认闹钟（单独指定过会话的闹钟没动）。',
      }
    }

    if (action === 'update-alarm') {
      const id = String(input.id ?? '').trim()
      if (!id) throw new Error('update-alarm 要给 id（用 status 看现有闹钟的编号）。')
      const a = alarms.find((x) => x.id === id)
      if (!a) throw new Error('没有这个闹钟：' + id + '（用 status 看现有的）。')
      if (input.label !== undefined) a.label = String(input.label ?? '').slice(0, 80).trim()
      if (input.message !== undefined) {
        a.message = String(input.message ?? '').slice(0, MAX_MESSAGE).trim()
        if (a.message && !a.sessionId) a.sessionId = callerSession
      }
      if (input.sessionId !== undefined) {
        const sid = typeof input.sessionId === 'string' ? input.sessionId.trim() : ''
        a.sessionId = sid
        a.sessionCustom = input.sessionCustom === false ? false : sid !== ''
      }
      if (input.enabled !== undefined) {
        const want = Boolean(input.enabled)
        if (want !== a.enabled) {
          a.enabled = want
          a.status = 'scheduled'
          a.ringsDone = 0
          a.ringEndsAt = 0
          a.nextRingAt = 0
          if (want && a.repeat && a.hms && a.at <= now) {
            const next = nextOccurrence(a.repeat, a.hms, now)
            if (next) a.at = next
          }
        }
      }
      return { ok: true, text: describe(now) }
    }

    throw new Error('不认识的 action：' + action + '（可用 status / countdown / pomodoro / alarm / update-alarm / cancel-alarm / dismiss / pause / resume / reset / stop / set-session / sounds / set-sound / register-sound / reset-sounds）')
  }

  const tool = {
    name: 'clock',
    description: '控制右侧栏「小钟」插件：倒计时、番茄钟、闹钟（到点提醒，可重复响铃，可按每天/每周/工作日/每月多天重复）以及到点发给 agent 的自定义消息（类似自动化任务，可指定目标 session）。倒计时和闹钟的铃声可以各自设置（sounds / set-sound / register-sound）。同一时间只有一个倒计时/番茄钟，但可以设多个闹钟。',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['status', 'countdown', 'pomodoro', 'alarm', 'update-alarm', 'cancel-alarm', 'dismiss', 'pause', 'resume', 'reset', 'stop', 'set-session', 'sounds', 'set-sound', 'register-sound', 'reset-sounds'],
          description: 'status 看状态（含闹钟列表）；countdown 开始倒计时（minutes 或 seconds）；pomodoro 开始番茄钟（默认 25/5 自动轮换）；alarm 设闹钟（at 或 inSeconds）；update-alarm 改某个闹钟（给 id，可选 sessionId / label / message / enabled）；cancel-alarm 取消闹钟（id 或 all:true）；dismiss 关掉正在响的倒计时/闹钟（可带 id）；pause/resume 暂停或继续；reset 回到本段起点；stop 清空计时器（不动闹钟）；set-session 把倒计时和未单独指定会话的闹钟的消息目标改到指定 sessionId（传空串=清掉指定，退回最近活跃会话）；sounds 看铃声设置；set-sound 改某个事件的铃声或音量（event + soundId/volume）；register-sound 注册自定义铃声（soundId + tones 或 soundUrl，可带 soundLabel 和 event 立即选用）；reset-sounds 恢复默认铃声配置。',
        },
        minutes: { type: 'number', description: 'countdown 的时长（分钟）；或 pomodoro 的专注时长（默认 25）。' },
        seconds: { type: 'number', description: 'countdown 的时长（秒，给了它就不看 minutes）。' },
        breakMinutes: { type: 'number', description: 'pomodoro 的休息时长（分钟，默认 5）。' },
        at: { type: 'string', description: 'alarm 的时间："HH:MM" 或 "HH:MM:SS"（下一次到这个点，过了就是明天），或 ISO 时间（如 2026-12-30T07:30:00+08:00）。' },
        inSeconds: { type: 'number', description: 'alarm 的另一种给法：多少秒后响（1 秒起）。和 at 二选一。' },
        label: { type: 'string', description: 'alarm 的名称/备注（显示在界面和状态里）。' },
        message: { type: 'string', description: '到点时发给发起这次计时/闹钟的会话（agent）的自定义消息；不填就不发。' },
        ringMinutes: { type: 'number', description: '每轮持续响铃多少分钟（默认 1，最小 1 秒，最大 120）。' },
        everyMinutes: { type: 'number', description: '一轮响完后停多少分钟再响下一轮（默认 5，最小 1 秒，最大 720）。' },
        times: { type: 'integer', description: '最多响几轮（默认 1，1–20）。中途 dismiss 就不再响。' },
        id: { type: 'string', description: 'cancel-alarm / dismiss 指定的闹钟编号（如 alarm-1）。' },
        all: { type: 'boolean', description: 'cancel-alarm 时传 true 表示取消全部闹钟。' },
        repeat: { type: 'string', enum: ['none', 'daily', 'weekdays', 'weekly', 'monthly'], description: 'alarm 的重复规则：none（默认，一次性）/ daily 每天 / weekdays 工作日（周一到周五）/ weekly 每周（配合 weekdays 数组）/ monthly 每月（配合 dayOfMonth）。重复闹钟只认 at 给的时间点（HH:MM），响过或关闭后自动排下一次。' },
        weekdays: { type: 'array', items: { type: 'integer', minimum: 1, maximum: 7 }, description: 'repeat=weekly 时选哪几天：1=周一 … 7=周日。' },
        dayOfMonth: { type: 'integer', minimum: 1, maximum: 31, description: 'repeat=monthly 时每月几号（单选）；当月没有这一天时按月末算。' },
        monthDays: { type: 'array', items: { type: 'integer', minimum: 1, maximum: 31 }, description: 'repeat=monthly 时每月哪几天（可多选，1–31）；超过当月天数的日子按月末算。' },
        sessionId: { type: 'string', description: '自定义消息目标会话 id。countdown/alarm 里不填默认绑定调用它的当前会话，填了发到指定会话；update-alarm 里改这个闹钟自己的会话；set-session 里同步倒计时和没单独指定过会话的闹钟。' },
        enabled: { type: 'boolean', description: 'update-alarm 时启用（true）或停用（false）这个闹钟；停用的闹钟留在列表里但不响，可以同时启用多个闹钟。' },
        event: { type: 'string', enum: ['countdown', 'alarm', 'focusDone', 'breakDone'], description: 'set-sound / register-sound 的事件：countdown（倒计时响铃）/ alarm（闹钟响铃）/ focusDone（番茄钟专注结束）/ breakDone（番茄钟休息结束）。旧值 ring 视同 alarm。' },
        soundId: { type: 'string', description: 'set-sound 选的铃声 id；register-sound 新铃声的 id（1–48 位字母数字 _ . -）。' },
        soundLabel: { type: 'string', description: 'register-sound 新铃声的显示名（可选）。' },
        soundUrl: { type: 'string', description: 'register-sound 用音频 URL 作为铃声（和 tones 二选一）。' },
        tones: {
          type: 'array',
          description: 'register-sound 用 Web Audio 合成音定义铃声，每项 { f:频率20-20000, d:时长0.02-5秒, at?:开始秒, g?:音量0-2, wave?:sine/square/sawtooth/triangle }。',
          items: {
            type: 'object',
            properties: {
              f: { type: 'number' },
              at: { type: 'number' },
              d: { type: 'number' },
              g: { type: 'number' },
              wave: { type: 'string', enum: ['sine', 'square', 'sawtooth', 'triangle'] },
            },
            required: ['f', 'd'],
            additionalProperties: false,
          },
        },
        volume: { type: 'number', description: '音量 0–1（set-sound / register-sound 时可选）。' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          text: { type: 'string' },
          state: { type: 'object', additionalProperties: true },
        },
        additionalProperties: true,
      },
      render: (_args, value) => [{ type: 'text', text: value && typeof value.text === 'string' ? value.text : '小钟没有回话。' }],
    },
    async execute(args, exec) {
      const sessionId = String(exec?.agent?.id ?? exec?.agent?.session?.header?.id ?? '')
      const r = perform(args, { sessionId })
      return { ok: r.ok, text: r.text, state: snapshot() }
    },
  }
  ctx.effect(() => ctx.tools.register(tool))

  ctx.effect(() => {
    const id = setInterval(() => {
      try { advance(Date.now()) } catch (error) { console.error('[dsh-clock]', error) }
    }, 500)
    return () => clearInterval(id)
  })

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE,
    handler: async (req, res) => {
      const json = (code, value) => {
        if (res.writableEnded) return
        res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
        res.end(JSON.stringify(value))
      }
      try {
        const url = new URL(req.url ?? '/', 'http://localhost')
        if (req.method === 'GET' && url.pathname === ROUTE + '/state') {
          const now = Date.now()
          advance(now)
          return json(200, snapshot(now))
        }
        if (req.method === 'POST' && url.pathname === ROUTE + '/action') {
          const body = await readBody(req)
          const panelSessionId = typeof body.panelSessionId === 'string' ? body.panelSessionId : ''
          try {
            const r = perform(body, { sessionId: panelSessionId })
            return json(200, { ...r, state: snapshot() })
          } catch (error) {
            return json(400, { ok: false, error: error instanceof Error ? error.message : String(error) })
          }
        }
        if (url.pathname === ROUTE + '/sounds') {
          if (req.method === 'GET') return json(200, { ok: true, config: soundStore.get() })
          if (req.method === 'POST') {
            try {
              const body = await readBody(req)
              const action = String(body.action ?? '')
              let config
              if (action === 'set') config = soundStore.set({ volume: body.volume, events: body.events })
              else if (action === 'register') config = soundStore.register(body.sound, body.select || body.event || '')
              else if (action === 'remove') config = soundStore.remove(String(body.id ?? '').trim())
              else if (action === 'reset') config = soundStore.reset()
              else return json(400, { ok: false, error: '不认识的 action（可用 set / register / remove / reset）。' })
              return json(200, { ok: true, config })
            } catch (error) {
              return json(400, { ok: false, error: error instanceof Error ? error.message : String(error) })
            }
          }
        }
        return json(404, { ok: false, error: 'not found' })
      } catch {
        return json(500, { ok: false, error: 'internal error' })
      }
    },
  }))
}
