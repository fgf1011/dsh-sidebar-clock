window.__ModuleLoader__.load({
  id: 'dsh-sidebar-clock',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'dsh-clock'
    const TAB_ID = 'dsh-sidebar-clock'
    const TAB_KIND = 'dsh-clock'

    const DICTS = {
      zh: {
        tabTitle: '小钟',
        guideDesc: '倒计时、番茄钟和闹钟',
        now: '现在',
        countdown: '倒计时',
        pomodoro: '番茄钟',
        alarm: '闹钟',
        start: '开始',
        pause: '暂停',
        resume: '继续',
        reset: '重置',
        stop: '停止',
        again: '再来一次',
        minutes: '分钟',
        focus: '专注',
        rest: '休息',
        finished: '时间到',
        running: '进行中',
        paused: '已暂停',
        idle: '未开始',
        ringing: '响铃中',
        waiting: '等待再次响铃',
        scheduled: '待响',
        completedFocus: '已完成专注',
        startPomodoro: '开始番茄钟',
        autoNote: '专注和休息自动轮换',
        stopFirst: '先停止当前计时',
        loadError: '连不上小钟的后台',
        loading: '…',
        badMinutes: '分钟数要在 1–1440 之间',
        badPomodoro: '专注要在 1–180 分钟，休息 1–60 分钟',
        soundOn: '响铃已开',
        soundHint: '在面板里点一次按钮后，到点会响铃',
        messagePlaceholder: '到点发消息（可选）',
        alarmMessagePlaceholder: '到点发给 agent 的消息（可选）',
        alarmLabelPlaceholder: '名称（可选）',
        ringFor: '响',
        everyAfter: '停',
        upTo: '共',
        minUnit: '分',
        roundUnit: '次',
        setAlarm: '设闹钟',
        noAlarms: '没有闹钟',
        dismiss: '关闭',
        dismissAll: '全部关闭',
        cancelAlarm: '取消',
        badAlarmTime: '请填一个时间（HH:MM）',
        badRepeat: '响铃 1 秒–120 分钟，间隔 1 秒–720 分钟，次数 1–20',
        ringRound: '第',
        roundOf: '/',
        roundWord: '轮',
        ringLeft: '还响',
        againIn: '后再响',
        messagePrefix: '到点消息：',
        waitingNext: '后再响',
        repeatLabel: '重复',
        repeatNone: '不重复',
        repeatDaily: '每天',
        repeatWeekly: '每周',
        repeatWeekdays: '工作日',
        repeatMonthly: '每月',
        weekdayLabels: '一 二 三 四 五 六 日',
        monthlyPrefix: '每月 ',
        daySuffix: ' 日',
        calendarWeeklyHint: '点日历上的日期选星期几',
        calendarMonthlyHint: '点日历上的日期选每月哪几天（可多选）',
        badWeekdays: '每周至少选一天',
        badMonthDays: '每月至少选一天',
        sessionLabel: '消息会话',
        sessionPlaceholder: 'session id（留空 = 当前会话）',
        listSep: '、',
        sessionCustom: '已指定会话',
        sessionDefault: '默认：当前会话',
        sessionHelp: '给倒计时和未单独指定会话的闹钟用；留空 = 当前会话。改了会同步倒计时和默认闹钟。',
        sessionCurrent: '当前会话：',
        alarmCreate: '新建',
        alarmManage: '管理已设闹钟',
        alarmNone: '还没有闹钟',
        alarmMultiHint: '可以同时启用多个闹钟；每个闹钟有自己的消息会话。',
        enableAlarm: '启用',
        disableAlarm: '停用',
        disabled: '已停用',
        alarmSessionLabel: '闹钟会话',
        alarmSessionPlaceholder: 'session id（留空 = 默认会话）',
        alarmSessionSaved: '改了 session id 后失焦即保存',
        soundTitle: '铃声设置',
        soundCountdown: '倒计时响铃',
        soundAlarm: '闹钟响铃',
        soundFocus: '专注结束',
        soundBreak: '休息结束',
        soundVolume: '音量',
        preview: '试听',
        soundApiHint: '自定义铃声接口：POST /dsh-clock/sounds（register/set/remove/reset）、clock 工具 register-sound/set-sound，或编辑 ~/.dsh/dsh-clock/sounds.json；也可在控制台用 window.dshClockSounds。',
      },
      en: {
        tabTitle: 'Little clock',
        guideDesc: 'Countdown, pomodoro and alarm',
        now: 'Now',
        countdown: 'Countdown',
        pomodoro: 'Pomodoro',
        alarm: 'Alarm',
        start: 'Start',
        pause: 'Pause',
        resume: 'Resume',
        reset: 'Reset',
        stop: 'Stop',
        again: 'Again',
        minutes: 'min',
        focus: 'Focus',
        rest: 'Break',
        finished: "Time's up",
        running: 'Running',
        paused: 'Paused',
        idle: 'Idle',
        ringing: 'Ringing',
        waiting: 'Waiting for next ring',
        scheduled: 'Scheduled',
        completedFocus: 'Focus rounds done',
        startPomodoro: 'Start pomodoro',
        autoNote: 'Focus and break alternate automatically',
        stopFirst: 'Stop the current timer first',
        loadError: 'Cannot reach the clock host',
        loading: '…',
        badMinutes: 'Minutes must be between 1 and 1440',
        badPomodoro: 'Focus must be 1–180 minutes, break 1–60 minutes',
        soundOn: 'Chime on',
        soundHint: 'Click a button in this panel once so chimes can play',
        messagePlaceholder: 'Message to send when done (optional)',
        alarmMessagePlaceholder: 'Message for the agent at alarm time (optional)',
        alarmLabelPlaceholder: 'Label (optional)',
        ringFor: 'Ring',
        everyAfter: 'wait',
        upTo: 'x',
        minUnit: 'min',
        roundUnit: 'rounds',
        setAlarm: 'Set alarm',
        noAlarms: 'No alarms',
        dismiss: 'Dismiss',
        dismissAll: 'Dismiss all',
        cancelAlarm: 'Cancel',
        badAlarmTime: 'Enter a time (HH:MM)',
        badRepeat: 'Ring 1s–120min, gap 1s–720min, rounds 1–20',
        ringRound: 'round',
        roundOf: '/',
        roundWord: '',
        ringLeft: 'ringing',
        againIn: 'until next ring',
        messagePrefix: 'Message: ',
        waitingNext: 'until next ring',
        repeatLabel: 'Repeat',
        repeatNone: 'Once',
        repeatDaily: 'Daily',
        repeatWeekly: 'Weekly',
        repeatWeekdays: 'Weekdays',
        repeatMonthly: 'Monthly',
        weekdayLabels: 'Mon Tue Wed Thu Fri Sat Sun',
        monthlyPrefix: 'Monthly day ',
        daySuffix: '',
        calendarWeeklyHint: 'Click dates to toggle weekdays',
        calendarMonthlyHint: 'Click dates to toggle days of the month',
        badWeekdays: 'Pick at least one weekday',
        badMonthDays: 'Pick at least one day of the month',
        sessionLabel: 'Message session',
        sessionPlaceholder: 'session id (blank = current session)',
        listSep: ', ',
        sessionCustom: 'Custom session',
        sessionDefault: 'Default: current session',
        sessionHelp: 'Used by the countdown and alarms without their own session; blank = current session. Changing it syncs the countdown and default alarms.',
        sessionCurrent: 'Current session: ',
        alarmCreate: 'New',
        alarmManage: 'Manage alarms',
        alarmNone: 'No alarms yet',
        alarmMultiHint: 'Multiple alarms can be enabled at once; each alarm has its own message session.',
        enableAlarm: 'Enable',
        disableAlarm: 'Disable',
        disabled: 'Disabled',
        alarmSessionLabel: 'Alarm session',
        alarmSessionPlaceholder: 'session id (blank = default session)',
        alarmSessionSaved: 'Session id saves on blur',
        soundTitle: 'Sound settings',
        soundCountdown: 'Countdown ring',
        soundAlarm: 'Alarm ring',
        soundFocus: 'Focus finished',
        soundBreak: 'Break finished',
        soundVolume: 'Volume',
        preview: 'Preview',
        soundApiHint: 'Custom ringtone API: POST /dsh-clock/sounds (register/set/remove/reset), clock tool register-sound/set-sound, or edit ~/.dsh/dsh-clock/sounds.json; window.dshClockSounds is also available in the console.',
      },
    }

    function p2(n) {
      return String(n).padStart(2, '0')
    }

    function fmtLeft(ms) {
      const t = Math.max(0, Math.ceil(ms / 1000))
      const s = t % 60
      const m = Math.floor(t / 60) % 60
      const hr = Math.floor(t / 3600)
      return hr > 0 ? hr + ':' + p2(m) + ':' + p2(s) : p2(m) + ':' + p2(s)
    }

    function fmtNow(epoch) {
      const d = new Date(epoch)
      return p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds())
    }

    function fmtAt(epoch, now) {
      const d = new Date(epoch)
      const n = new Date(now)
      const hm = p2(d.getHours()) + ':' + p2(d.getMinutes())
      if (d.toDateString() === n.toDateString()) return hm
      return p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + hm
    }

    function mountPrefix() {
      try {
        const u = new URL(document.baseURI)
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return ''
        return u.pathname.replace(/\/+$/, '')
      } catch {
        return ''
      }
    }

    function api(leaf) {
      return mountPrefix() + '/dsh-clock/' + leaf
    }

    function ClockGlyph(props) {
      const size = (props && props.size) || 16
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('circle', { cx: 12, cy: 13, r: 7.5 }),
        h('path', { d: 'M12 8.5V13l3 1.8' }),
        h('path', { d: 'M9.5 2.8h5' })
      )
    }

    /** Configurable chime engine: plays sounds described by the host's sound config. */
    function makeSound() {
      let ctx = null
      let config = null
      function get() {
        if (ctx) return ctx
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
        if (!AC) return null
        try { ctx = new AC() } catch { ctx = null }
        return ctx
      }
      function unlock() {
        const c = get()
        if (c && c.state === 'suspended') c.resume().catch(() => {})
      }
      function setConfig(next) {
        config = next && typeof next === 'object' ? next : null
      }
      function eventKeyOf(kind) {
        if (kind === 'focus-done') return 'focusDone'
        if (kind === 'break-done') return 'breakDone'
        if (kind === 'countdown-ring' || kind === 'countdown-done') return 'countdown'
        return 'alarm'
      }
      function resolveSound(kind) {
        const event = eventKeyOf(kind)
        const list = config && Array.isArray(config.sounds) ? config.sounds : []
        const wanted = config && config.events ? config.events[event] : ''
        const fallbackId = event === 'countdown' ? 'countdown-done' : event === 'focusDone' ? 'focus-down' : event === 'breakDone' ? 'break-up' : 'bell-ring'
        return list.find((s) => s && s.id === wanted) || list.find((s) => s && s.id === fallbackId) || list[0] || null
      }
      function tone(c, freq, at, dur, peak, wave) {
        const osc = c.createOscillator()
        const g = c.createGain()
        osc.type = wave || 'sine'
        osc.frequency.setValueAtTime(freq, at)
        g.gain.setValueAtTime(0.0001, at)
        g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), at + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
        osc.connect(g)
        g.connect(c.destination)
        osc.start(at)
        osc.stop(at + dur + 0.05)
      }
      function playUrl(url, vol) {
        try {
          if (typeof Audio === 'undefined') return
          const a = new Audio(url)
          a.volume = Math.max(0, Math.min(1, vol))
          const p = a.play()
          if (p && typeof p.catch === 'function') p.catch(() => {})
        } catch { /* ignore */ }
      }
      function play(kind) {
        const c = get()
        if (!c) return
        unlock()
        const t = c.currentTime + 0.03
        const vol = config && typeof config.volume === 'number' ? config.volume : 0.8
        const snd = resolveSound(kind)
        if (snd && typeof snd.url === 'string' && snd.url) {
          playUrl(snd.url, vol)
          return
        }
        if (snd && Array.isArray(snd.tones) && snd.tones.length) {
          for (const def of snd.tones) {
            const peak = (typeof def.g === 'number' ? def.g : 0.25) * vol
            tone(c, def.f, t + (def.at || 0), def.d || 0.2, peak, def.wave || 'sine')
          }
          return
        }
        // Legacy fallback if no config has arrived yet.
        if (kind === 'focus-done') {
          tone(c, 784, t, 0.25, 0.22 * vol)
          tone(c, 587, t + 0.32, 0.45, 0.24 * vol)
        } else if (kind === 'break-done') {
          tone(c, 587, t, 0.25, 0.22 * vol)
          tone(c, 880, t + 0.3, 0.45, 0.24 * vol)
        } else {
          tone(c, 1040, t, 0.18, 0.28 * vol)
          tone(c, 1318, t + 0.2, 0.18, 0.28 * vol)
          tone(c, 1040, t + 0.4, 0.3, 0.28 * vol)
        }
      }
      return { unlock, play, setConfig }
    }

    const CSS = `
.dsh-clock-panel { display:flex; flex-direction:column; gap:12px; padding:16px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.5; height:100%; max-height:100%; box-sizing:border-box; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--dsw-alias-border-l2) transparent; }
.dsh-clock-panel::-webkit-scrollbar { width:8px; }
.dsh-clock-panel::-webkit-scrollbar-track { background:transparent; }
.dsh-clock-panel::-webkit-scrollbar-thumb { background:var(--dsw-alias-border-l2); border-radius:999px; }
.dsh-clock-panel > * { flex-shrink:0; }
.dsh-clock-now { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }
.dsh-clock-nowlabel { color:var(--dsw-alias-label-secondary); font-size:12px; }
.dsh-clock-nowtime { font-size:22px; font-weight:600; font-variant-numeric:tabular-nums; letter-spacing:.02em; }
.dsh-clock-problem { color:var(--dsw-alias-state-error-primary); font-size:12px; }
.dsh-clock-card { border:1px solid var(--dsw-alias-border-l1); border-radius:12px; padding:14px; display:flex; flex-direction:column; gap:10px; background:var(--dsw-alias-bg-layer-1); }
.dsh-clock-head { display:flex; align-items:center; gap:8px; }
.dsh-clock-title { font-size:13px; font-weight:600; }
.dsh-clock-badge { font-size:11px; color:var(--dsw-alias-brand-primary); border:1px solid var(--dsw-alias-brand-primary); border-radius:999px; padding:1px 8px; }
.dsh-clock-state { margin-left:auto; color:var(--dsw-alias-label-secondary); font-size:12px; }
.dsh-clock-time { font-size:34px; line-height:1.1; font-weight:600; font-variant-numeric:tabular-nums; letter-spacing:.02em; }
.dsh-clock-sub { color:var(--dsw-alias-label-secondary); font-size:12px; }
.dsh-clock-small { color:var(--dsw-alias-label-secondary); font-size:11px; }
.dsh-clock-row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
.dsh-clock-stack { display:flex; flex-direction:column; gap:6px; }
.dsh-clock-btn { appearance:none; border:1px solid var(--dsw-alias-border-l2); background:transparent; color:var(--dsw-alias-label-primary); border-radius:8px; padding:4px 10px; font:inherit; font-size:12px; cursor:pointer; }
.dsh-clock-btn:hover:not([disabled]) { background:var(--dsw-alias-bg-layer-2); }
.dsh-clock-btn[disabled] { opacity:.45; cursor:not-allowed; }
.dsh-clock-btn-accent { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); }
.dsh-clock-btn-quiet { border-color:transparent; color:var(--dsw-alias-label-secondary); }
.dsh-clock-input { width:56px; box-sizing:border-box; padding:4px 6px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }
.dsh-clock-input-wide { width:118px; box-sizing:border-box; padding:4px 6px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }
.dsh-clock-input-msg { flex:1 1 150px; min-width:120px; box-sizing:border-box; padding:4px 6px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }
.dsh-clock-alarm { border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:6px 8px; display:flex; flex-direction:column; gap:4px; }
.dsh-clock-alarm-main { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.dsh-clock-alarm-time { font-weight:600; font-variant-numeric:tabular-nums; }
.dsh-clock-banner { display:flex; align-items:center; gap:8px; border:1px solid var(--dsw-alias-brand-primary); border-radius:10px; padding:8px 10px; font-size:12px; color:var(--dsw-alias-brand-primary); }
.dsh-clock-banner-text { flex:1; }
.dsh-clock-cal { border:1px solid var(--dsw-alias-border-l1); border-radius:8px; padding:6px; display:flex; flex-direction:column; gap:4px; }
.dsh-clock-cal-head { display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:11px; color:var(--dsw-alias-label-secondary); }
.dsh-clock-cal-grid { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; }
.dsh-clock-cal-wd { text-align:center; font-size:10px; color:var(--dsw-alias-label-secondary); }
.dsh-clock-cal-cell { appearance:none; border:1px solid transparent; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:11px; border-radius:6px; padding:2px 0; min-height:20px; cursor:pointer; }
.dsh-clock-cal-cell[disabled] { cursor:default; }
.dsh-clock-cal-cell:hover:not([disabled]) { background:var(--dsw-alias-bg-layer-2); }
.dsh-clock-cal-sel { border-color:var(--dsw-alias-brand-primary); color:var(--dsw-alias-brand-primary); background:transparent; }
.dsh-clock-cal-blank { visibility:hidden; }
.dsh-clock-session-card { border-color:var(--dsw-alias-brand-primary); }
.dsh-clock-input-full { width:100%; box-sizing:border-box; padding:6px 8px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }
.dsh-clock-tabs { display:flex; gap:6px; flex-wrap:wrap; }
.dsh-clock-alarm-off { opacity:.6; }
.dsh-clock-select { max-width:160px; padding:4px 6px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; }
.dsh-clock-slider { flex:1; min-width:80px; }
`

    function makePanel(t) {
      return function ClockPanel(props) {
        const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : ''
        const [state, setState] = useState(null)
        const [loadErr, setLoadErr] = useState('')
        const [actErr, setActErr] = useState('')
        const [minutesDraft, setMinutesDraft] = useState('5')
        const [cdMessageDraft, setCdMessageDraft] = useState('')
        const [cdRingDraft, setCdRingDraft] = useState('1')
        const [cdEveryDraft, setCdEveryDraft] = useState('5')
        const [cdTimesDraft, setCdTimesDraft] = useState('1')
        const [focusDraft, setFocusDraft] = useState('25')
        const [breakDraft, setBreakDraft] = useState('5')
        const [alarmTimeDraft, setAlarmTimeDraft] = useState('')
        const [alarmLabelDraft, setAlarmLabelDraft] = useState('')
        const [alarmMessageDraft, setAlarmMessageDraft] = useState('')
        const [alarmRingDraft, setAlarmRingDraft] = useState('1')
        const [alarmEveryDraft, setAlarmEveryDraft] = useState('5')
        const [alarmTimesDraft, setAlarmTimesDraft] = useState('1')
        const [alarmRepeatDraft, setAlarmRepeatDraft] = useState('none')
        const [alarmWeekdaysDraft, setAlarmWeekdaysDraft] = useState(() => {
          const w = new Date().getDay()
          return [w === 0 ? 7 : w]
        })
        const [alarmMonthDaysDraft, setAlarmMonthDaysDraft] = useState(() => [new Date().getDate()])
        const [customSessionDraft, setCustomSessionDraft] = useState('')
        const sessionTouchedRef = useRef(false)
        const [alarmView, setAlarmView] = useState('create')
        const [alarmSessionDraft, setAlarmSessionDraft] = useState('')
        const [alarmSessionEdits, setAlarmSessionEdits] = useState({})
        const [volumeDraft, setVolumeDraft] = useState(null)
        const [calMonth, setCalMonth] = useState(() => {
          const d = new Date()
          return { y: d.getFullYear(), m: d.getMonth() }
        })
        const soundRef = useRef(null)
        if (soundRef.current === null) soundRef.current = makeSound()
        const lastSeqRef = useRef(null)

        const pickUpEvents = useCallback((next) => {
          const s = next && typeof next.seq === 'number' ? next.seq : 0
          const prev = lastSeqRef.current
          lastSeqRef.current = s
          if (prev === null || s <= prev) return
          const kind = next.lastEvent && next.lastEvent.kind
          if (kind === 'focus-done' || kind === 'break-done') soundRef.current.play(kind)
        }, [])

        const pull = useCallback(async () => {
          try {
            const r = await fetch(api('state'), { cache: 'no-store' })
            if (!r.ok) throw new Error('HTTP ' + r.status)
            const next = await r.json()
            if (next && next.sounds) soundRef.current.setConfig(next.sounds)
            pickUpEvents(next)
            setState(next)
            setLoadErr('')
          } catch {
            setLoadErr(t('loadError'))
          }
        }, [])

        useEffect(() => {
          let alive = true
          const tick = () => { if (alive) void pull() }
          tick()
          const id = setInterval(tick, 1000)
          return () => { alive = false; clearInterval(id) }
        }, [pull])

        const ringingNow = !!(state && state.ringing)
        const timerRingingNow = !!(state && state.timerRinging)
        const alarmRingingNow = !!(state && Array.isArray(state.alarms) && state.alarms.some((a) => a.status === 'ringing'))
        const ringKey = (timerRingingNow ? 'c' : '') + (alarmRingingNow ? 'a' : '')
        useEffect(() => {
          if (!ringKey) return
          const kinds = []
          if (ringKey.includes('c')) kinds.push('countdown-ring')
          if (ringKey.includes('a')) kinds.push('alarm-ring')
          let i = 0
          const tick = () => {
            soundRef.current.play(kinds[i % kinds.length])
            i += 1
          }
          tick()
          const id = setInterval(tick, 1800)
          return () => clearInterval(id)
        }, [ringKey])

        const act = useCallback(async (payload) => {
          soundRef.current.unlock()
          try {
            const body = sessionId && payload.panelSessionId === undefined ? { ...payload, panelSessionId: sessionId } : payload
            const r = await fetch(api('action'), {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            })
            const out = await r.json().catch(() => null)
            if (out && out.state) {
              if (out.state.sounds) soundRef.current.setConfig(out.state.sounds)
              pickUpEvents(out.state)
              setState(out.state)
            }
            if (!out || out.ok === false) setActErr((out && out.error) || t('loadError'))
            else setActErr('')
          } catch {
            setActErr(t('loadError'))
          }
        }, [sessionId])

        const soundAct = useCallback(async (payload) => {
          soundRef.current.unlock()
          try {
            const r = await fetch(api('sounds'), {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(payload),
            })
            const out = await r.json().catch(() => null)
            if (!out || out.ok === false) setActErr((out && out.error) || t('loadError'))
            else {
              setActErr('')
              await pull()
            }
          } catch {
            setActErr(t('loadError'))
          }
        }, [pull])

        useEffect(() => {
          if (typeof window === 'undefined') return
          const post = async (payload) => {
            const r = await fetch(api('sounds'), {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(payload),
            })
            return r.json().catch(() => null)
          }
          const soundApi = {
            get: async () => {
              const r = await fetch(api('sounds'), { cache: 'no-store' })
              const out = await r.json().catch(() => null)
              return out && out.config
            },
            set: (patch) => post({ action: 'set', ...(patch || {}) }),
            register: (sound, select) => post({ action: 'register', sound, select: select || '' }),
            remove: (id) => post({ action: 'remove', id }),
            reset: () => post({ action: 'reset' }),
            preview: (kind) => soundRef.current.play(kind || 'alarm-ring'),
          }
          window.dshClockSounds = soundApi
          return () => { if (window.dshClockSounds === soundApi) delete window.dshClockSounds }
        }, [])

        useEffect(() => {
          if (!sessionTouchedRef.current) return
          const target = customSessionDraft.trim() || sessionId
          const id = setTimeout(() => { void act({ action: 'set-session', sessionId: target }) }, 500)
          return () => clearTimeout(id)
        }, [customSessionDraft, sessionId])


        const loaded = state !== null
        const kind = loaded ? state.kind : 'idle'
        const status = loaded ? state.status : 'idle'
        const remaining = loaded ? state.remainingMs : 0
        const now = loaded ? state.now : Date.now()
        const alarms = loaded && Array.isArray(state.alarms) ? state.alarms : []

        const readRepeat = (ringStr, everyStr, timesStr) => {
          const ring = Number(ringStr)
          const every = Number(everyStr)
          const times = Number(timesStr)
          if (!Number.isFinite(ring) || ring < 1 / 60 || ring > 120) return null
          if (!Number.isFinite(every) || every < 1 / 60 || every > 720) return null
          if (!Number.isInteger(times) || times < 1 || times > 20) return null
          return { ringMinutes: ring, everyMinutes: every, times }
        }

        const statusLabel = (st) => (
          st === 'running' ? t('running')
            : st === 'paused' ? t('paused')
              : st === 'finished' ? t('finished')
                : st === 'ringing' ? t('ringing')
                  : st === 'waiting' ? t('waiting')
                    : st === 'scheduled' ? t('scheduled')
                      : st === 'disabled' ? t('disabled')
                        : t('idle')
        )
        const btn = (key, label, onClick, extra, disabled) => h('button', {
          key,
          type: 'button',
          className: 'dsh-clock-btn' + (extra ? ' ' + extra : ''),
          disabled: disabled === true,
          onClick,
        }, label)

        const cdActive = kind === 'countdown'
        const cdLive = cdActive && (status === 'running' || status === 'paused')
        const cdRinging = cdActive && (status === 'ringing' || status === 'waiting')
        const cdDone = cdActive && status === 'finished'
        const cdMs = !loaded ? 0 : cdActive ? remaining : 5 * 60000
        const pmActive = kind === 'pomodoro'
        const pmLive = pmActive && (status === 'running' || status === 'paused')
        const cdBusy = cdLive

        const repeatRow = (prefix, ring, every, times, setRing, setEvery, setTimes) => h('div', { className: 'dsh-clock-row' },
          h('span', { className: 'dsh-clock-sub' }, t('ringFor')),
          h('input', { className: 'dsh-clock-input', type: 'number', min: 1, max: 120, step: 1, value: ring, 'aria-label': t('ringFor'), onChange: (e) => setRing(e.target.value) }),
          h('span', { className: 'dsh-clock-sub' }, t('minUnit')),
          h('span', { className: 'dsh-clock-sub' }, t('everyAfter')),
          h('input', { className: 'dsh-clock-input', type: 'number', min: 1, max: 720, step: 1, value: every, 'aria-label': t('everyAfter'), onChange: (e) => setEvery(e.target.value) }),
          h('span', { className: 'dsh-clock-sub' }, t('minUnit')),
          h('span', { className: 'dsh-clock-sub' }, t('upTo')),
          h('input', { className: 'dsh-clock-input', type: 'number', min: 1, max: 20, step: 1, value: times, 'aria-label': t('upTo'), onChange: (e) => setTimes(e.target.value) }),
          h('span', { className: 'dsh-clock-sub' }, t('roundUnit')),
        )

        const cdControls = !loaded
          ? null
          : cdLive
            ? h('div', { className: 'dsh-clock-row' },
              btn('toggle', status === 'running' ? t('pause') : t('resume'), () => act({ action: status === 'running' ? 'pause' : 'resume' }), 'dsh-clock-btn-accent'),
              btn('reset', t('reset'), () => act({ action: 'reset' })),
              btn('stop', t('stop'), () => act({ action: 'stop' }), 'dsh-clock-btn-quiet')
            )
            : cdRinging
              ? h('div', { className: 'dsh-clock-row' },
                btn('dismiss', t('dismiss'), () => act({ action: 'dismiss' }), 'dsh-clock-btn-accent'),
                btn('stop', t('stop'), () => act({ action: 'stop' }), 'dsh-clock-btn-quiet')
              )
              : cdDone
                ? h('div', { className: 'dsh-clock-row' },
                  btn('again', t('again'), () => {
                    const payload = {
                      action: 'countdown',
                      seconds: Math.max(1, Math.round((state.durationMs || 0) / 1000)),
                      ringMinutes: state.ringMinutes,
                      everyMinutes: state.everyMinutes,
                      times: state.times,
                    }
                    if (state.message) payload.message = state.message
                    const target = customSessionDraft.trim()
                    if (target) payload.sessionId = target
                    void act(payload)
                  }, 'dsh-clock-btn-accent'),
                  btn('stop', t('stop'), () => act({ action: 'stop' }), 'dsh-clock-btn-quiet')
                )
                : h('div', { className: 'dsh-clock-stack' },
                  h('div', { className: 'dsh-clock-row', key: 'r1' },
                    h('input', {
                      key: 'minutes',
                      className: 'dsh-clock-input',
                      type: 'number',
                      min: 1,
                      max: 1440,
                      step: 1,
                      value: minutesDraft,
                      'aria-label': t('countdown') + ' ' + t('minutes'),
                      onChange: (e) => setMinutesDraft(e.target.value),
                    }),
                    h('span', { key: 'unit', className: 'dsh-clock-sub' }, t('minutes')),
                    ...[1, 5, 10, 25].map((n) => h('button', {
                      key: 'chip' + n,
                      type: 'button',
                      className: 'dsh-clock-btn dsh-clock-btn-quiet',
                      'aria-label': n + ' ' + t('minutes'),
                      onClick: () => setMinutesDraft(String(n)),
                    }, String(n))),
                    btn('start', t('start'), () => {
                      const n = Number(minutesDraft)
                      if (!Number.isFinite(n) || n < 1 || n > 1440) {
                        setActErr(t('badMinutes'))
                        return
                      }
                      const repeat = readRepeat(cdRingDraft, cdEveryDraft, cdTimesDraft)
                      if (!repeat) {
                        setActErr(t('badRepeat'))
                        return
                      }
                      const payload = { action: 'countdown', minutes: n, ...repeat }
                      const target = customSessionDraft.trim()
                      if (target) payload.sessionId = target
                      if (cdMessageDraft.trim()) payload.message = cdMessageDraft.trim()
                      void act(payload)
                    }, 'dsh-clock-btn-accent', pmLive),
                    pmLive ? h('span', { key: 'hint', className: 'dsh-clock-sub' }, t('stopFirst')) : null
                  ),
                  h('div', { className: 'dsh-clock-row', key: 'r2' },
                    h('input', {
                      className: 'dsh-clock-input-msg',
                      type: 'text',
                      value: cdMessageDraft,
                      placeholder: t('messagePlaceholder'),
                      'aria-label': t('messagePlaceholder'),
                      onChange: (e) => setCdMessageDraft(e.target.value),
                    })
                  ),
                  repeatRow('cd', cdRingDraft, cdEveryDraft, cdTimesDraft, setCdRingDraft, setCdEveryDraft, setCdTimesDraft)
                )

        const pmMs = !loaded ? 0 : pmActive ? remaining : (state ? state.focusMs : 25 * 60000)
        const pmPhase = pmActive ? (state.phase === 'break' ? t('rest') : t('focus')) : t('focus')
        const focusMin = loaded ? Math.round(state.focusMs / 60000) : 25
        const breakMin = loaded ? Math.round(state.breakMs / 60000) : 5
        const doneCount = loaded ? state.completedFocus : 0
        const pmControls = !loaded
          ? null
          : pmLive
            ? h('div', { className: 'dsh-clock-row' },
              btn('toggle', status === 'running' ? t('pause') : t('resume'), () => act({ action: status === 'running' ? 'pause' : 'resume' }), 'dsh-clock-btn-accent'),
              btn('reset', t('reset'), () => act({ action: 'reset' })),
              btn('stop', t('stop'), () => act({ action: 'stop' }), 'dsh-clock-btn-quiet')
            )
            : h('div', { className: 'dsh-clock-row' },
              h('span', { key: 'fl', className: 'dsh-clock-sub' }, t('focus')),
              h('input', {
                key: 'fdraft',
                className: 'dsh-clock-input',
                type: 'number',
                min: 1,
                max: 180,
                step: 1,
                value: focusDraft,
                'aria-label': t('focus') + ' ' + t('minutes'),
                onChange: (e) => setFocusDraft(e.target.value),
              }),
              h('span', { key: 'fu', className: 'dsh-clock-sub' }, t('minutes')),
              h('span', { key: 'bl', className: 'dsh-clock-sub' }, t('rest')),
              h('input', {
                key: 'bdraft',
                className: 'dsh-clock-input',
                type: 'number',
                min: 1,
                max: 60,
                step: 1,
                value: breakDraft,
                'aria-label': t('rest') + ' ' + t('minutes'),
                onChange: (e) => setBreakDraft(e.target.value),
              }),
              h('span', { key: 'bu', className: 'dsh-clock-sub' }, t('minutes')),
              btn('start', t('startPomodoro'), () => {
                const f = Number(focusDraft)
                const b = Number(breakDraft)
                if (!Number.isFinite(f) || f < 1 || f > 180 || !Number.isFinite(b) || b < 1 || b > 60) {
                  setActErr(t('badPomodoro'))
                  return
                }
                void act({ action: 'pomodoro', minutes: f, breakMinutes: b })
              }, 'dsh-clock-btn-accent', cdBusy),
              cdBusy ? h('span', { key: 'hint', className: 'dsh-clock-sub' }, t('stopFirst')) : null
            )

        const stateText = loaded ? statusLabel(cdActive ? status : 'idle') : t('loading')
        const pmStateText = loaded ? statusLabel(pmActive ? status : 'idle') : t('loading')

        let cdDetail = null
        if (loaded && cdActive) {
          if (status === 'ringing') {
            cdDetail = fmtLeft(state.ringLeftMs) + ' · ' + t('ringRound') + ' ' + state.ringsDone + t('roundOf') + state.times + ' ' + t('roundWord') + ' · ' + t('ringLeft')
          } else if (status === 'waiting') {
            cdDetail = fmtLeft(state.nextRingMs) + ' ' + t('againIn') + ' · ' + t('ringRound') + ' ' + state.ringsDone + t('roundOf') + state.times + ' ' + t('roundWord')
          } else if (status === 'running' || status === 'paused') {
            cdDetail = state.times > 1 ? (t('ringFor') + ' ' + state.ringMinutes + ' ' + t('minUnit') + ' · ' + t('upTo') + ' ' + state.times + ' ' + t('roundUnit')) : null
          }
        }

        const repeatTextOf = (rep) => {
          if (!rep) return ''
          if (rep.freq === 'daily') return t('repeatDaily')
          if (rep.freq === 'weekly') {
            const ds = Array.isArray(rep.weekdays) ? rep.weekdays : []
            if (ds.length === 5 && [1, 2, 3, 4, 5].every((d) => ds.includes(d))) return t('repeatWeekdays')
            const names = t('weekdayLabels').split(' ')
            return t('repeatWeekly') + ' ' + ds.map((d) => names[d - 1] || String(d)).join('')
          }
          if (rep.freq === 'monthly') {
            const ds = Array.isArray(rep.monthDays) ? rep.monthDays : []
            return t('monthlyPrefix') + ds.join(t('listSep')) + t('daySuffix')
          }
          return ''
        }

        const repeatOptions = ['none', 'daily', 'weekdays', 'weekly', 'monthly']
        const repeatOptionLabel = (v) => v === 'none' ? t('repeatNone') : v === 'daily' ? t('repeatDaily') : v === 'weekdays' ? t('repeatWeekdays') : v === 'weekly' ? t('repeatWeekly') : t('repeatMonthly')
        const repeatRowEl = h('div', { className: 'dsh-clock-row', key: 'arep' },
          h('span', { className: 'dsh-clock-sub' }, t('repeatLabel')),
          ...repeatOptions.map((v) => btn('rep-' + v, repeatOptionLabel(v), () => setAlarmRepeatDraft(v), v === alarmRepeatDraft ? 'dsh-clock-btn-accent' : ''))
        )

        const calDaysInMonth = new Date(calMonth.y, calMonth.m + 1, 0).getDate()
        const calFirstWd = ((new Date(calMonth.y, calMonth.m, 1).getDay() + 6) % 7)
        const wdNames = t('weekdayLabels').split(' ')
        const calCells = []
        for (let i = 0; i < calFirstWd; i++) calCells.push(h('span', { key: 'b' + i, className: 'dsh-clock-cal-cell dsh-clock-cal-blank' }, ''))
        for (let day = 1; day <= calDaysInMonth; day++) {
          const wd = ((new Date(calMonth.y, calMonth.m, day).getDay() + 6) % 7) + 1
          const isWeekly = alarmRepeatDraft === 'weekly'
          const isMonthly = alarmRepeatDraft === 'monthly'
          let selected = false
          if (alarmRepeatDraft === 'daily') selected = true
          else if (alarmRepeatDraft === 'weekdays') selected = wd <= 5
          else if (isWeekly) selected = alarmWeekdaysDraft.includes(wd)
          else if (isMonthly) selected = alarmMonthDaysDraft.includes(day)
          calCells.push(h('button', {
            key: 'd' + day,
            type: 'button',
            className: 'dsh-clock-cal-cell' + (selected ? ' dsh-clock-cal-sel' : ''),
            disabled: !(isWeekly || isMonthly),
            'aria-label': day + ' ' + (wdNames[wd - 1] || ''),
            onClick: () => {
              if (isWeekly) {
                setAlarmWeekdaysDraft((cur) => cur.includes(wd) ? cur.filter((x) => x !== wd) : [...cur, wd].sort((a, b) => a - b))
              } else if (isMonthly) {
                setAlarmMonthDaysDraft((cur) => cur.includes(day) ? cur.filter((x) => x !== day) : [...cur, day].sort((a, b) => a - b))
              }
            },
          }, String(day)))
        }
        const calendarEl = alarmRepeatDraft === 'none' ? null : h('div', { className: 'dsh-clock-cal', key: 'cal' },
          h('div', { className: 'dsh-clock-cal-head' },
            btn('cal-prev', '‹', () => setCalMonth((c) => { const d = new Date(c.y, c.m - 1, 1); return { y: d.getFullYear(), m: d.getMonth() } })),
            h('span', {}, calMonth.y + '-' + p2(calMonth.m + 1)),
            btn('cal-next', '›', () => setCalMonth((c) => { const d = new Date(c.y, c.m + 1, 1); return { y: d.getFullYear(), m: d.getMonth() } }))
          ),
          h('div', { className: 'dsh-clock-cal-grid' },
            ...wdNames.map((n, i) => h('span', { key: 'w' + i, className: 'dsh-clock-cal-wd' }, n))
          ),
          h('div', { className: 'dsh-clock-cal-grid' }, calCells),
          alarmRepeatDraft === 'weekly' ? h('div', { className: 'dsh-clock-small' }, t('calendarWeeklyHint')) : null,
          alarmRepeatDraft === 'monthly' ? h('div', { className: 'dsh-clock-small' }, t('calendarMonthlyHint')) : null
        )

        const syncAlarmSession = (a) => {
          const raw = alarmSessionEdits[a.id]
          if (raw === undefined) return
          const val = raw.trim()
          if (val) {
            void act({ action: 'update-alarm', id: a.id, sessionId: val })
          } else if (customSessionDraft.trim()) {
            void act({ action: 'update-alarm', id: a.id, sessionId: customSessionDraft.trim(), sessionCustom: false })
          } else {
            void act({ action: 'update-alarm', id: a.id, sessionId: '' })
          }
        }
        const alarmRows = alarms.map((a) => {
          const st = a.status
          const repText = repeatTextOf(a.repeat)
          let detail = ''
          if (st === 'scheduled') detail = fmtLeft(a.nextRingMs)
          else if (st === 'ringing') detail = fmtLeft(a.ringLeftMs) + ' · ' + t('ringRound') + ' ' + a.ringsDone + t('roundOf') + a.times
          else if (st === 'waiting') detail = fmtLeft(a.nextRingMs) + ' ' + t('againIn') + ' · ' + t('ringRound') + ' ' + a.ringsDone + t('roundOf') + a.times
          else if (st === 'disabled') detail = fmtAt(a.at, now)
          const editVal = alarmSessionEdits[a.id] !== undefined ? alarmSessionEdits[a.id] : (a.sessionId || '')
          return h('div', { className: 'dsh-clock-alarm' + (st === 'disabled' ? ' dsh-clock-alarm-off' : ''), key: a.id },
            h('div', { className: 'dsh-clock-alarm-main' },
              h('span', { className: 'dsh-clock-alarm-time' }, fmtAt(a.at, now)),
              h('span', { className: 'dsh-clock-title' }, a.label || ''),
              h('span', { className: 'dsh-clock-state' }, statusLabel(st)),
              st === 'ringing'
                ? btn('dismiss-' + a.id, t('dismiss'), () => act({ action: 'dismiss', id: a.id }), 'dsh-clock-btn-accent')
                : st === 'waiting'
                  ? btn('dismiss-' + a.id, t('dismiss'), () => act({ action: 'dismiss', id: a.id }))
                  : null,
              btn('toggle-' + a.id, a.enabled ? t('disableAlarm') : t('enableAlarm'), () => act({ action: 'update-alarm', id: a.id, enabled: !a.enabled })),
              btn('cancel-' + a.id, t('cancelAlarm'), () => act({ action: 'cancel-alarm', id: a.id }), 'dsh-clock-btn-quiet')
            ),
            h('div', { className: 'dsh-clock-small' }, (repText ? repText + ' · ' : '') + detail + (a.times > 1 ? ' · ' + t('ringFor') + ' ' + a.ringMinutes + ' ' + t('minUnit') + ' / ' + t('everyAfter') + ' ' + a.everyMinutes + ' ' + t('minUnit') + ' ×' + a.times : '')),
            a.message ? h('div', { className: 'dsh-clock-small' }, t('messagePrefix') + a.message) : null,
            h('div', { className: 'dsh-clock-row' },
              h('span', { className: 'dsh-clock-small' }, t('alarmSessionLabel')),
              h('input', {
                className: 'dsh-clock-input-msg',
                type: 'text',
                value: editVal,
                placeholder: t('alarmSessionPlaceholder'),
                'aria-label': t('alarmSessionLabel'),
                onChange: (e) => setAlarmSessionEdits((cur) => ({ ...cur, [a.id]: e.target.value })),
                onBlur: () => syncAlarmSession(a),
                onKeyDown: (e) => { if (e.key === 'Enter' && e.currentTarget) e.currentTarget.blur() },
              })
            )
          )
        })

        const soundCfg = loaded && state.sounds && Array.isArray(state.sounds.sounds) ? state.sounds : null
        const soundCard = h('section', { className: 'dsh-clock-card', key: 'sounds' },
          h('div', { className: 'dsh-clock-head' },
            h('span', { className: 'dsh-clock-title' }, t('soundTitle'))
          ),
          soundCfg
            ? h('div', { className: 'dsh-clock-stack' },
              ...([
                ['countdown', t('soundCountdown'), 'countdown-ring'],
                ['alarm', t('soundAlarm'), 'alarm-ring'],
                ['focusDone', t('soundFocus'), 'focus-done'],
                ['breakDone', t('soundBreak'), 'break-done'],
              ]).map(([key, label, previewKind]) => h('div', { className: 'dsh-clock-row', key: 'snd-' + key },
                h('span', { className: 'dsh-clock-sub' }, label),
                h('select', {
                  className: 'dsh-clock-select',
                  value: soundCfg.events[key] || '',
                  'aria-label': label,
                  onChange: (e) => void soundAct({ action: 'set', events: { [key]: e.target.value } }),
                }, ...soundCfg.sounds.map((s) => h('option', { key: s.id, value: s.id }, s.label || s.id))),
                btn('preview-' + key, t('preview'), () => soundRef.current.play(previewKind))
              )),
              h('div', { className: 'dsh-clock-row' },
                h('span', { className: 'dsh-clock-sub' }, t('soundVolume')),
                h('input', {
                  className: 'dsh-clock-slider',
                  type: 'range',
                  min: 0,
                  max: 100,
                  step: 5,
                  value: volumeDraft !== null ? volumeDraft : Math.round((soundCfg.volume ?? 0.8) * 100),
                  'aria-label': t('soundVolume'),
                  onChange: (e) => setVolumeDraft(Number(e.target.value)),
                  onMouseUp: () => {
                    if (volumeDraft !== null) {
                      void soundAct({ action: 'set', volume: volumeDraft / 100 })
                      setVolumeDraft(null)
                    }
                  },
                  onTouchEnd: () => {
                    if (volumeDraft !== null) {
                      void soundAct({ action: 'set', volume: volumeDraft / 100 })
                      setVolumeDraft(null)
                    }
                  },
                  onKeyUp: () => {
                    if (volumeDraft !== null) {
                      void soundAct({ action: 'set', volume: volumeDraft / 100 })
                      setVolumeDraft(null)
                    }
                  },
                }),
                h('span', { className: 'dsh-clock-small' }, (volumeDraft !== null ? volumeDraft : Math.round((soundCfg.volume ?? 0.8) * 100)) + '%')
              ),
              h('div', { className: 'dsh-clock-small' }, t('soundApiHint'))
            )
            : h('div', { className: 'dsh-clock-sub' }, t('loading'))
        )

        const alarmForm = h('div', { className: 'dsh-clock-stack' },
          h('div', { className: 'dsh-clock-row', key: 'a1' },
            h('input', {
              className: 'dsh-clock-input-wide',
              type: 'time',
              step: 1,
              value: alarmTimeDraft,
              'aria-label': t('alarm') + ' ' + t('minutes'),
              onChange: (e) => setAlarmTimeDraft(e.target.value),
            }),
            h('input', {
              className: 'dsh-clock-input-wide',
              type: 'text',
              value: alarmLabelDraft,
              placeholder: t('alarmLabelPlaceholder'),
              onChange: (e) => setAlarmLabelDraft(e.target.value),
            }),
            btn('set-alarm', t('setAlarm'), () => {
              const at = alarmTimeDraft.trim()
              if (!/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.test(at)) {
                setActErr(t('badAlarmTime'))
                return
              }
              const repeat = readRepeat(alarmRingDraft, alarmEveryDraft, alarmTimesDraft)
              if (!repeat) {
                setActErr(t('badRepeat'))
                return
              }
              if (alarmRepeatDraft === 'weekly' && alarmWeekdaysDraft.length === 0) {
                setActErr(t('badWeekdays'))
                return
              }
              if (alarmRepeatDraft === 'monthly' && alarmMonthDaysDraft.length === 0) {
                setActErr(t('badMonthDays'))
                return
              }
              const payload = { action: 'alarm', at, ...repeat, repeat: alarmRepeatDraft }
              const perAlarm = alarmSessionDraft.trim()
              if (perAlarm) {
                payload.sessionId = perAlarm
                payload.sessionCustom = true
              } else if (customSessionDraft.trim()) {
                payload.sessionId = customSessionDraft.trim()
                payload.sessionCustom = false
              }
              if (alarmRepeatDraft === 'weekly') payload.weekdays = alarmWeekdaysDraft
              if (alarmRepeatDraft === 'monthly') payload.monthDays = alarmMonthDaysDraft
              if (alarmLabelDraft.trim()) payload.label = alarmLabelDraft.trim()
              if (alarmMessageDraft.trim()) payload.message = alarmMessageDraft.trim()
              void act(payload)
            }, 'dsh-clock-btn-accent')
          ),
          repeatRowEl,
          calendarEl,
          h('div', { className: 'dsh-clock-row', key: 'a2' },
            h('input', {
              className: 'dsh-clock-input-msg',
              type: 'text',
              value: alarmMessageDraft,
              placeholder: t('alarmMessagePlaceholder'),
              onChange: (e) => setAlarmMessageDraft(e.target.value),
            })
          ),
          h('div', { className: 'dsh-clock-row', key: 'asess' },
            h('span', { className: 'dsh-clock-sub' }, t('alarmSessionLabel')),
            h('input', {
              className: 'dsh-clock-input-msg',
              type: 'text',
              value: alarmSessionDraft,
              placeholder: t('alarmSessionPlaceholder'),
              'aria-label': t('alarmSessionLabel'),
              onChange: (e) => setAlarmSessionDraft(e.target.value),
            })
          ),
          repeatRow('al', alarmRingDraft, alarmEveryDraft, alarmTimesDraft, setAlarmRingDraft, setAlarmEveryDraft, setAlarmTimesDraft)
        )

        return h('div', { className: 'dsh-clock-panel' },
          h('style', { key: 'style' }, CSS),
          h('div', { className: 'dsh-clock-now', key: 'now' },
            h('span', { className: 'dsh-clock-nowlabel' }, t('now')),
            h('span', { className: 'dsh-clock-nowtime' }, loaded ? fmtNow(now) : '--:--:--')
          ),
          h('section', { className: 'dsh-clock-card dsh-clock-session-card', key: 'msgsess' },
            h('div', { className: 'dsh-clock-head' },
              h('span', { className: 'dsh-clock-title' }, t('sessionLabel')),
              h('span', { className: 'dsh-clock-badge' }, customSessionDraft.trim() ? t('sessionCustom') : t('sessionDefault'))
            ),
            h('div', { className: 'dsh-clock-sub' }, t('sessionHelp')),
            h('div', { className: 'dsh-clock-small' }, t('sessionCurrent') + (sessionId ? sessionId : '—')),
            h('input', {
              className: 'dsh-clock-input-full',
              type: 'text',
              value: customSessionDraft,
              placeholder: t('sessionPlaceholder'),
              'aria-label': t('sessionLabel'),
              onChange: (e) => {
                sessionTouchedRef.current = true
                setCustomSessionDraft(e.target.value)
              },
            })
          ),
          loadErr ? h('div', { className: 'dsh-clock-problem', key: 'loaderr', role: 'alert' }, loadErr) : null,
          actErr ? h('div', { className: 'dsh-clock-problem', key: 'acterr', role: 'alert' }, actErr) : null,
          ringingNow ? h('div', { className: 'dsh-clock-banner', key: 'ringing' },
            h('span', { className: 'dsh-clock-banner-text' }, t('ringing')),
            btn('dismiss-all', t('dismissAll'), () => act({ action: 'dismiss' }), 'dsh-clock-btn-accent')
          ) : null,
          h('section', { className: 'dsh-clock-card', key: 'countdown' },
            h('div', { className: 'dsh-clock-head' },
              h('span', { className: 'dsh-clock-title' }, t('countdown')),
              h('span', { className: 'dsh-clock-state', role: 'status', 'aria-live': 'polite' }, stateText)
            ),
            h('div', { className: 'dsh-clock-time' }, loaded ? fmtLeft(cdMs) : '--:--'),
            cdDetail ? h('div', { className: 'dsh-clock-sub' }, cdDetail) : null,
            loaded && cdActive && state.message ? h('div', { className: 'dsh-clock-small' }, t('messagePrefix') + state.message) : null,
            cdControls
          ),
          h('section', { className: 'dsh-clock-card', key: 'pomodoro' },
            h('div', { className: 'dsh-clock-head' },
              h('span', { className: 'dsh-clock-title' }, t('pomodoro')),
              pmActive ? h('span', { className: 'dsh-clock-badge' }, pmPhase) : null,
              h('span', { className: 'dsh-clock-state', role: 'status', 'aria-live': 'polite' }, pmStateText)
            ),
            h('div', { className: 'dsh-clock-time' }, loaded ? fmtLeft(pmMs) : '--:--'),
            h('div', { className: 'dsh-clock-sub' },
              t('focus') + ' ' + focusMin + ' ' + t('minutes') + ' · ' + t('rest') + ' ' + breakMin + ' ' + t('minutes')
            ),
            h('div', { className: 'dsh-clock-sub' }, t('completedFocus') + ' ' + doneCount + ' · ' + t('autoNote')),
            pmControls
          ),
          h('section', { className: 'dsh-clock-card', key: 'alarm' },
            h('div', { className: 'dsh-clock-head' },
              h('span', { className: 'dsh-clock-title' }, t('alarm')),
              h('span', { className: 'dsh-clock-state' }, loaded ? (alarms.length ? String(alarms.length) : t('noAlarms')) : t('loading'))
            ),
            h('div', { className: 'dsh-clock-tabs' },
              btn('alarm-tab-create', t('alarmCreate'), () => setAlarmView('create'), alarmView === 'create' ? 'dsh-clock-btn-accent' : ''),
              btn('alarm-tab-manage', t('alarmManage') + ' (' + alarms.length + ')', () => setAlarmView('manage'), alarmView === 'manage' ? 'dsh-clock-btn-accent' : '')
            ),
            alarmView === 'create'
              ? alarmForm
              : h('div', { className: 'dsh-clock-stack' },
                h('div', { className: 'dsh-clock-small' }, t('alarmMultiHint')),
                alarms.length ? h('div', { className: 'dsh-clock-stack' }, alarmRows) : h('div', { className: 'dsh-clock-sub' }, t('alarmNone'))
              )
          ),
          soundCard,
          h('div', { className: 'dsh-clock-sub', key: 'soundhint' }, t('soundHint'))
        )
      }
    }

    return {
      inject: ['slots', 'locale', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS))
        const t = ctx.locale.bind(NS)
        const Panel = makePanel(t)

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          priority: 'extension',
          keepMounted: true,
          title: () => t('tabTitle'),
          guide: [{
            id: 'clock',
            order: 30,
            title: () => t('tabTitle'),
            description: () => t('guideDesc'),
            icon: ClockGlyph,
          }],
        }))

        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          inject: (sessionId) => ({ sessionId }),
        }, Panel))
      },
    }
  },
})
