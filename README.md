# 小钟 · dsh-sidebar-clock

右侧栏里的小钟：倒计时、番茄钟、一次性/重复闹钟、到点响铃、自定义消息，外加一个 agent 可以调用的 `clock` 工具。

## 安装

```sh
dsh plugin add dsh-sidebar-clock
```

也可以在 DSH 的设置 → 插件 → 市场里搜索「小钟」或 `dsh-sidebar-clock` 一键安装。

## 面板里怎么用

- 打开右侧栏，在它的指南里点「小钟」卡片（也可以在添加标签的指南页里找到）。
- 倒计时：输入分钟或点 1 / 5 / 10 / 25 的快捷数字，点「开始」；跑起来后可以暂停、继续、重置、停止。到点显示「时间到」并进入响铃，可以点「关闭」停掉（或「停止」清空）。
- 响铃设置（倒计时和闹钟都有）：`响 n 分` / `停 m 分` / `共 k 次`。到点后每轮持续响 n 分钟，响完停 m 分钟再响下一轮，最多 k 轮；中途点「关闭」/「停止」就不再响。默认 1 / 5 / 1。
- 自定义消息：倒计时和闹钟各有一个消息输入框（可选）。填了以后，到点（第一轮响铃时）会把这句话作为一条消息发给发起它的会话（agent 会像收到自动化任务一样被唤醒）；重复响铃不会重复发。
- 番茄钟：专注分钟（1–180）和休息分钟（1–60），默认 25 / 5；到点自动接下一段，每段交接响一声。
- 闹钟：填时间（HH:MM，下一次到这个点；过了就按明天算）、可选名称、消息、独立的闹钟会话 session id、响铃设置，点「设闹钟」。闹钟卡片分「新建」和「管理已设闹钟（N）」两个子界面：管理页里列出所有已设闹钟（待响 / 响铃中 / 等待再次响铃 / 已停用），每个都能单独启用/停用（可以同时启用多个）、单独改消息 session id（失焦即保存）、取消；顶部横幅和响铃不受管理页隐藏影响。
- 重复闹钟：点「重复」那一行的 不重复 / 每天 / 工作日 / 每周 / 每月。选了「每周」或「每月」会出现一个小日历，可以翻月份；每周就点日期来切换星期几（一~日），每月就点日期选每月哪几天（可多选，1–31；当月没有这一天时按月末算）。重复闹钟响过或关闭后自动排下一次；点「取消」才会真正删掉它。
- 消息会话：面板顶部单独一张卡片「消息会话」（带当前会话 id 和 已指定/默认 徽标）。填一个 session id = 指定会话，留空 = 当前会话。它给倒计时和没有单独指定会话的闹钟用；中途改这个输入框会防抖 0.5 秒后发 `set-session`，同步倒计时和默认闹钟（单独指定过会话的闹钟不动）。每个闹钟在新建表单和管理页里都有自己的会话输入框，可以分别定义；留空 = 默认。
- 铃声在面板底部单独的「铃声设置」卡片里配置：四个事件（倒计时响铃 `countdown`、闹钟响铃 `alarm`、番茄钟专注结束 `focusDone`、休息结束 `breakDone`）各自选一个已注册铃声，可以「试听」，还能调音量 0–100%。倒计时和闹钟的铃声是分开的；旧配置里的 `ring` 会同时作为两者的回退。默认铃声是 Web Audio 现合成（无音频文件），也可以注册 URL 音频作为自定义铃声。内置还带了「上行五音」「叮咚门铃」「急促警报」「柔和风铃」「电子三连」「木鱼两声」等可选铃声。响铃期间每 1.8 秒重复一遍铃声，直到关闭或这一轮响完。浏览器限制自动播放：得在面板里点过一次按钮之后才响得出来（面板底部有一行提示）。
- 响铃期间面板顶部会出现一条提示，点「全部关闭」可以一次关掉正在响的倒计时/闹钟（不影响还没到点的闹钟；重复闹钟会排好下一次）。

## agent 工具 `clock`

- `action`：`status` / `countdown` / `pomodoro` / `alarm` / `update-alarm` / `cancel-alarm` / `dismiss` / `pause` / `resume` / `reset` / `stop` / `set-session`。
- `countdown`：`minutes` 或 `seconds`；可选 `message`、`ringMinutes`、`everyMinutes`、`times`。
- `pomodoro`：`minutes`（专注，默认 25）、`breakMinutes`（休息，默认 5）。
- `alarm`：`at`（`"07:30"` / `"07:30:00"` / ISO 时间；`HH:MM` 过了这个点就排到明天）或 `inSeconds`；可选 `label`、`message`、`ringMinutes`、`everyMinutes`、`times`。
- 重复：`repeat` = `none`（默认）/ `daily`（每天）/ `weekdays`（工作日）/ `weekly`（每周，配 `weekdays`: 1=周一 … 7=周日 的数组）/ `monthly`（每月，配 `monthDays`: 每月哪几天，1–31 的数组，可多选；也兼容单个 `dayOfMonth`；超过当月天数按月末算）。重复闹钟用 `at` 给时间点（HH:MM），不要用 `inSeconds`；响完或 dismiss 后会按规则排下一次。返回的闹钟编号（如 `alarm-1`）用于取消/关闭。
- `update-alarm`：给 `id`，可选改 `sessionId`（单独给这个闹钟指定会话；传空串=恢复默认）、`label`、`message`、`enabled`（true 启用 / false 停用；停用的闹钟留在列表里不响，可以同时启用多个）。
- `cancel-alarm`：`id` 取消指定闹钟（重复闹钟也会一起删掉），或 `all: true` 取消全部。
- `dismiss`：关掉正在响或等待再次响的倒计时/闹钟；带 `id` 只关那个。重复闹钟只是确认这一轮，自动排下一次，不会消失。
- `pause` / `resume` / `reset` / `stop`：操作倒计时/番茄钟；`stop` 不动闹钟。
- 重复响铃参数：`ringMinutes`（默认 1，1 秒–120 分钟）、`everyMinutes`（默认 5，1 秒–720 分钟）、`times`（默认 1，1–20 的整数）。
- `message`：到点时发给会话（agent）的一句话，按 user 消息投递（`source.kind = 'clock-alarm'`），最多 2000 字。`sessionId` 参数可指定目标会话：countdown/alarm 不填默认绑定调用它的当前会话（面板里是当前会话），填了发到指定会话；update-alarm 可单独改某个闹钟的 sessionId。`action: 'set-session'`（带 `sessionId`）把倒计时和没有单独指定会话的闹钟改成这个 session；传空串清掉指定、退回最近活跃的顶层会话。

## 边界

- 状态和闹钟在 Host 进程内存里，同一台机器上的所有会话共用一份；重启 DSH 后清空。
- 同一时间只有一个倒计时/番茄钟在跑（两者互斥）；闹钟是独立列表，可以和计时并存。
- 面板每秒向 Host 查一次状态；Host 另外每 0.5 秒自己推进一次，所以到点响铃和发消息不依赖面板是否打开（但浏览器里出声仍需要面板挂载且已被点击解锁过声音）。
- 到点只有面板里的「时间到 / 响铃中」和响铃——没有系统通知。标签带了 `keepMounted: true`，所以切换右侧栏标签、收起右侧栏时组件还挂着，轮询和铃继续；关掉 DSH 窗口就什么都没了。
- 界面是中文/英文两套；`clock` 工具的回复和校验错误目前只有中文。
- 关掉插件（或卸载 bundle）后右侧栏标签和 `clock` 工具一起消失。
## 铃声配置与自定义接口

铃声定义和播放拆成了独立的配置层：

- 内置默认值：`sounds.json`（跟插件放一起，id、标签、tones 都在里面）。
- 用户覆盖：`~/.dsh/dsh-clock/sounds.json`（可用环境变量 `DSH_CLOCK_SOUNDS` 改路径）。只写想改的字段，会叠加在内置配置上。文件改了会自动重读（按 mtime）。
- 一个铃声要么是合成音：`{ "id": "my-chime", "label": "我的铃声", "tones": [{ "f": 660, "at": 0, "d": 0.2, "g": 0.3, "wave": "triangle" }] }`（频率 Hz 20–20000，时长 0.02–5 秒，`at` 开始秒、`g` 增益 0–2、`wave` sine/square/sawtooth/triangle）；要么是 URL：`{ "id": "my-url", "label": "音乐", "url": "https://…/a.mp3" }`。
- 用户文件结构：`{ "volume": 0.8, "events": { "countdown": "my-chime", "alarm": "…", "focusDone": "…", "breakDone": "…" }, "sounds": [ … ] }`。

接口（选一个用就行）：

- HTTP：`GET /dsh-clock/sounds` 读合并后的配置；`POST /dsh-clock/sounds`，body 的 `action` 可以是 `set`（`{ volume?, events? }`）、`register`（`{ sound, select? }`，`select` 同时设为某个事件）、`remove`（`{ id }`）、`reset`（删掉用户覆盖文件）。
- `clock` 工具：`action: 'sounds'` 看当前配置/可用铃声；`set-sound`（`event`：`countdown` / `alarm` / `focusDone` / `breakDone` + `soundId`/`volume`）；`register-sound`（`soundId` + `tones` 或 `soundUrl`，可带 `soundLabel`、`event` 立即选用）；`reset-sounds`。
- 客户端页面控制台：`window.dshClockSounds`（`get()`、`set(patch)`、`register(sound, select?)`、`remove(id)`、`reset()`、`preview(kind)`）。
- Host 进程里的其他插件：`globalThis[Symbol.for('dsh-clock.sounds')]`（`get / set / register / remove / reset / describe / events`）。

## 许可证 / License

MIT License

Copyright (c) 2026 Lathyrus

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
