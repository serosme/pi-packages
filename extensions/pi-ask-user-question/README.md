# pi-ask-user-question（精简版）

Pi 扩展：注册 `ask_user_question` 工具，让模型在需求不明确时弹出结构化问卷，而不是自己猜。

本目录是对上游插件的**独立精简重写**，保留了核心问答体验，去掉了大部分外围能力。

## 上游

- 源码：<https://github.com/juicesharp/rpiv-mono/tree/main/packages/rpiv-ask-user-question>
- npm：`@juicesharp/rpiv-ask-user-question`
- 上游 License：MIT（<https://github.com/juicesharp/rpiv-mono/blob/main/packages/rpiv-ask-user-question/LICENSE>）

本目录约 1.5k 行（7 个 `.ts` 文件）；基线上游同包为 47 个源码文件 6743 行 + 43 个测试文件 13191 行。

## 上游基线

| 项 | 值 |
| --- | --- |
| 基线提交 | `85764e76` — `fix(ask-user-question): emit Herdr blocked event (#300)`（2026-11-11） |
| 基线包版本 | `2.15.0` |
| 导入日期 | 2026-11-23（本仓库 `1e6eb24`） |
| 记录时的上游 HEAD | `7c669d08`（2026-11-26），包版本 `2.16.0` |
| 基线之后上游包的变化 | 只有 v2.16.0 的答案回执稳健性修复（见下） |

**这个基线是回推出来的，不是当初记录的 fork 点。** 依据：

1. 上游包在 `85764e76`（2026-11-11）之后没有新提交，直到 2026-11-26 的 v2.16.0；本目录建立于 2026-11-23，所以当时 `main` 上的包内容就是 `85764e76`。
2. 规模指纹与该提交吻合：47 个源码文件 / 6743 行（README 原来记的“约 6.7k”）、43 个测试文件 / 13191 行（“约 13k”）、9 个 locale JSON（“9 种语言”）。

复查命令：

```bash
git clone --quiet https://github.com/juicesharp/rpiv-mono /tmp/rpiv-mono
cd /tmp/rpiv-mono
git log --format='%h %ad %s' --date=short -- packages/rpiv-ask-user-question | head -20
mkdir -p /tmp/rpiv-ask-user-question
git archive 85764e76 packages/rpiv-ask-user-question | tar -x -C /tmp/rpiv-ask-user-question --strip-components=2
diff -ru /tmp/rpiv-ask-user-question extensions/pi-ask-user-question | head
```

### 上游 v2.16.0 相对基线的改动（已核对）

| 改动 | 上游 | 本版本 |
| --- | --- | --- |
| #348 回执行超过终端宽度会让 pi 整个 TUI 退出 | 所有回执行都 `truncateToWidth` | `Ask` 行本来就用 `truncateToWidth`；结果行不渲染，天然安全 |
| #353/#339 会话回放时 provider 把 `questions` 传成 JSON 字符串，`args.questions.map is not a function` 导致退出 | 回执里重新解码参数 | 只加 `Array.isArray` 守卫：显示不到 header，但不抛异常（`transcript.ts`） |

## 与上游的差异

### 保留

- 1–4 个问题，每个问题 2–4 个选项（`label` + `description`）
- `header`、`label` 的长度限制和保留标签校验
- 每题自动追加 `Type something.` 自定义回答行
- 多选问题的 `Next` / `Submit answers` 行，勾选 + 自定义文本可同时提交
- 多问题 Tab 栏和 `Submit` 汇总页，允许部分提交
- 行内多行输入（方向键、粘贴、`Shift+Enter`、`Ctrl+U`）
- 聊天记录里的 `[Ask] Header | Header` 调用行
- 非交互运行时从模型工具列表移除工具
- 参数中的 `\r` 归一化
- `ctx.ui.custom` 的 `blocked` 状态（OSC 7501）

### 移除

| 能力 | 上游 | 本版本 |
| --- | --- | --- |
| 选项预览分栏 | 支持 `preview` markdown、左右/堆叠布局 | 无 |
| 笔记 | 每题笔记 + Submit 页全局笔记 | 无 |
| 收起 | `Ctrl+]`、隐藏 Overlay、raw 键盘监听 | 无 |
| Overlay 仲裁 | 内联槽位 / overlay / 叠层 / 让位 | 只使用内联 `ctx.ui.custom` |
| RPC/ACP 回退 | `select` / `input` 逐题原生对话框 | 返回 `no_custom_ui` |
| i18n | 9 种语言、`/languages` | 无，界面英文 |
| 配置文件 | `collapseKey`、`notesKey`、`guidance.*` | 无 |
| 事件 | `rpiv:ask-user:prompt/blocked/answer/answer-result` | 无 |
| 外部答题通道 | 按 `toolCallId` 从总线上答题 | 无 |
| 终端提醒 | BEL、Herdr blocked 事件 | 无 |
| 懒加载/预热 | 首次调用导入 + 启动预热 + 坏缓存恢复 | 直接静态导入 |
| 外部编辑器 | `Ctrl+G` 打开 Pi 配置的编辑器 | 无 |
| 双编码参数修复 | `prepareArguments` 解码 JSON 字符串 | 部分：回执只做数组守卫，不解码；执行期依赖 Pi 自己解码 |
| `codemode` 暴露 | `exposure: "model-only"`，codemode `"only"` 下模型仍能直接调用 | 无，普通注册 |
| 工具描述覆盖 | `guidance.*` 可改 `description` / `promptSnippet` / `promptGuidelines` | 硬编码默认值 |
| 答案回执 | 单题 `✓ 答案`、多题表格、展开看问题原文、全局笔记行 | 什么都不渲染 |
| 发布形态 | 独立 npm 包（`pi` 清单、`exports: ./events`、`docs/`、`CHANGELOG.md`、`@juicesharp/rpiv-config` 依赖、可选 `rpiv-i18n` peer） | 仓库内 `extensions/` 目录，无 `package.json`、无运行时依赖 |

### 调整

| 项目 | 上游 | 本版本 |
| --- | --- | --- |
| 并发 | 多个问卷可并行，靠 overlay 错开 | `executionMode: 'sequential'`，一次只开一个 |
| 代码结构 | 40+ 文件、状态机 + selector + props adapter 分层 | 7 个文件，reducer 直接驱动组件 |
| 符号 | `❯ ✔ ✎ ✓ ✗ ■ □ ● ○ ─ … · ▌` | 只使用一套精简符号（见下） |
| 测试 | 43 个测试文件 | 无测试文件，靠类型检查与本地冒烟 |
| 答案显示 | 单题 `✓ 答案`、多题缩进表格（可展开） | 不显示；单题与多题都只剩 `Ask` 行，错误和取消也不留痕 |
| `Ask` 行格式 | `Ask Format · Migration`（`·`） | `[Ask] Format \| Migration`（方括号括住 `Ask`，问题间用 `\|`） |
| 工具名 | `ask_user_question` | 相同，便于替换 |

## 功能

- 1–4 个问题，每个问题 2–4 个选项
- 每个问题自动追加 `Type something.`，可输入自定义答案
- `multiSelect: true` 时自动追加 `Next`；最后一道多选显示 `Submit answers`
- 多个问题时显示 Tab 栏和 `Submit` 汇总页
- 允许部分提交；未答问题会写进给模型的 `unanswered:` 段
- 非交互运行（`ctx.hasUI === false`）时自动隐藏工具
- 聊天记录里只显示 `[Ask] Header | Header` 调用行，提交后不追加任何答案行（答案只给模型）

## 符号：只有一套

**当前只有一套符号，没有预设，也没有环境变量。**
早期版本里的 `compatible` / `unicode` / `ascii` 三套预设和 `PI_ASK_USER_SYMBOLS` 已全部删除；要改符号只能改 `symbols.ts`。

| 位置 | 符号 |
| --- | --- |
| 当前行指针 | `>` |
| 多选已勾 / 未勾 | `[*]` / `[ ]` |
| 单选已答后缀 | `*` |
| Tab 已答 / 未答 | `*` / `-` |
| 汇总页已答 / 未答 | `*` / `-` |
| 提交按钮标记 | `+` |
| 边框 | `-` |
| 截断省略 | `...` |
| 底部提示分隔 | 竖线 |
| 上下左右 | `↑` `↓` `←` `→` |

其余都是 ASCII 字母、数字和 `>`。不再使用 `✔` `✎` `✓` `✗` `■` `□` `●` `○` `─` `…` `·` 等可能按双宽渲染的符号。

## 键位

| 键 | 行为 |
| --- | --- |
| `↑` / `↓` | 移动行，首尾循环 |
| `Enter` | 确认选项 / 提交自定义答案 / 激活 Submit 项 |
| `Shift+Enter` | 自定义答案中换行 |
| `Esc` | 取消整个问卷 |
| `Tab` / `Shift+Tab`，`←` / `→` | 多问题时切换 Tab |
| `1`–`9` | 单选直接选中该行；多选切换该行；`Type something.` 行则进入输入 |
| `Space` | 多选切换勾选；`Type something.` 行内输入空格 |

多选时 `Enter` 在普通选项上等同 `Space`（只切换勾选）；聚焦 `Next` 时 `Enter` 才提交。

## 工具协议

```text
ask_user_question({
  questions: [{
    question: string,
    header: string,              // ≤16 字符
    options: [{
      label: string,             // ≤60 字符
      description: string,
    }],                          // 2–4 个
    multiSelect?: boolean,       // 默认 false
  }],                            // 1–4 个
})
```

保留标签：`Other`、`Type something.`、`Next` 不能由模型编写。

返回：

```text
{
  content: [{ type: 'text', text }],   // 给模型的信封文本
  details: {
    answers: Array<{
      questionIndex: number
      question: string
      kind: 'option' | 'custom' | 'multi'
      answer: string | null
      selected?: string[]              // 仅 multi
    }>,
    cancelled: boolean,
    unanswered?: number[],             // 部分提交时未答问题下标
    error?: QuestionnaireError,
  },
}
```

成功信封：

```text
User has answered your questions: "Q1"="A". "Q2"="X, Y". You can now continue with the user's answers in mind.
```

部分提交：

```text
User has answered your questions: "Q1"="A". unanswered: "Q2". You can now continue...
```

取消或完全空白：

```text
User declined to answer questions
```

错误码：

```text
no_ui
no_custom_ui
no_questions
too_many_questions
duplicate_question
empty_options
reserved_label
duplicate_option_label
```

## 文件

| 文件 | 职责 |
| --- | --- |
| `index.ts` | 工具注册、`before_agent_start` 同步工具可见性、`execute` 流程 |
| `schema.ts` | TypeBox schema、常量、参数归一化、运行期校验、结果类型 |
| `state.ts` | 纯状态机：行模型、reducer、按键路由 |
| `view.ts` | TUI 对话框：Tab 栏、选项/多选、自定义输入、汇总页、高度裁剪 |
| `envelope.ts` | 结果信封（给模型的文本 + `details`） |
| `transcript.ts` | 聊天记录里只渲染 `[Ask] Header \| …` 调用行，结果不渲染 |
| `symbols.ts` | 唯一符号表 |

## 已知限制

- 不支持选项 `preview` 预览分栏
- 不支持 `Ctrl+]` 收起、Overlay 叠层、其他 overlay 冲突让位；问卷始终挂在内联编辑器槽位
- 不支持 RPC/ACP 宿主的原生对话框回退；这类宿主返回 `no_custom_ui`，并提示模型改用聊天文本
- 无 i18n、无配置文件、无笔记、无事件、无外部答题通道
- 不解码“嵌套参数被序列化成 JSON 字符串”的情况（`prepareArguments`）：执行期依赖 Pi 自己解码，回放时只保证 `Ask` 行不抛异常
- 错误与取消在聊天记录里不可见（结果不渲染）；模型仍会在文本里收到原因
- 没有自动化测试文件
