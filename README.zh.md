# occam

**如无必要，勿增 token。**

面向 AI 代理（Claude Code + Cursor）的全栈成本优化工具——从系统层的缓存策略，到表达层的输出压缩，再到编码层的代码纪律。

![occam — 为 token 而生的剃刀](./promo/occam-promo-zh.gif)

> English: [README.md](./README.md)

输出压缩只是故事的一部分。还有两块更大的：

- **你从来看不见的 token**：缓存命中失败、上下文膨胀、无意义的文件读取、错误的配置。**系统层**负责。
- **根本就不该写出来的 token**：错误假设、过度抽象、drive-by refactor——写一次，永远买单。**编码层**负责。

## 命令

| 命令 | 层 | 作用 |
|------|----|------|
| `/oc audit` | 系统 | 会话决策、配置审计、MCP 清理、CLAUDE.md 健康检查 |
| `/oc terse [lite\|full\|ultra]` | 表达 | 启用压缩输出（节省 ~65–75%） |
| `/oc commit` | 表达 | 精简 commit 信息（Conventional Commits） |
| `/oc review` | 表达 | 一行一条的 code review，带严重度 |
| `/oc discipline` | 编码 | 编码纪律参考（先想后写、简单、外科式、目标驱动） |
| `/oc help` | — | 速查卡 |
| `/oc off` | — | 关闭 terse 模式 |

## 安装

分两层，按需取用。

### 第一层 —— Skills（任意代理，一条命令）

```bash
npx skills add <repo>/occam -a claude-code    # 或 -a cursor、-a codex ……
```

不含 hook、不自动激活——skill 只在你主动调用时生效。

### 第二层 —— Hooks + 规则（自动激活、状态栏、上下文膨胀告警）

```bash
git clone https://github.com/<repo>/occam && cd occam
./install.sh                          # 交互式
./install.sh claude                   # 仅 Claude Code hooks
./install.sh cursor ~/my-project      # 往指定项目装 Cursor 规则 + hooks
./install.sh all    ~/my-project      # 两个都装
```

第二层加的东西：

- **Claude Code**：SessionStart 自动激活、`/oc` 命令路由、状态栏显示缓存年龄
- **Cursor**：`alwaysApply` 输出纪律规则、空闲检测、文件读取计数、`[$]` 上下文膨胀告警

### 卸载

```bash
./uninstall.sh
npx skills remove occam oc-audit oc-commit oc-review oc-discipline oc-help -a claude-code
```

## 工作原理 —— 缓存心智模型

每次请求都会把完整对话重新读一遍。Prompt caching 把前缀的中间结果缓存起来，命中的部分只花 **1/10** 的钱。

```
┌──────────────────────────────────────────┐
│ 系统 prompt + 工具定义 + CLAUDE.md  ← 缓存│
│ 会话历史                              ← 缓存│
│ 新消息                               ← 计算│
└──────────────────────────────────────────┘
```

**缓存命中**（同一会话，空闲 < 1 小时）：前缀 1/10。
**缓存未命中**（新会话或空闲 > 1 小时）：全价。

### 会话决策矩阵

- **继续**：任务没变 + 空闲 < 1 小时 + 上下文仍有用
- **开新会话**：任务切换 OR 空闲 > 1 小时 OR 上下文里一堆走不通的尝试
- **Keep-alive**：短暂离开——一条短消息就能刷新缓存计时器，成本只要 1/10

## 自动化监控

第二层装完后，occam 自动盯会话，无需手动 `/oc audit`：

- **Claude Code**：SessionStart 检查配置、idle 告警、状态栏缓存年龄徽章
- **Cursor**：sessionStart 查规则膨胀、每次响应后若读文件 > 10 提示 `[$] N files read. Prefer grep.`

## 配置

### 默认 terse 模式

默认**关闭**。想会话开始就自动启用：

```bash
export OCCAM_DEFAULT_MODE=full       # 环境变量，优先级最高
```

或 `~/.config/occam/config.json`：`{ "defaultMode": "full" }`。值：`off` / `lite` / `full` / `ultra`。

### 推荐的 settings.json（Claude Code）

```json
{
  "env": {
    "CLAUDE_CODE_AUTO_COMPACT_WINDOW": "200000",
    "CLAUDE_CODE_DISABLE_1M_CONTEXT": "1"
  },
  "permissions": {
    "deny": [
      "Read(./.env)",
      "Read(./.env.*)",
      "Read(./secrets/**)",
      "Read(./node_modules/**)",
      "Read(./build/**)",
      "Read(./dist/**)"
    ]
  }
}
```

跑 `/oc audit` 会基于你的实际配置给个性化建议并自动应用。

## 项目结构

```
occam/
├── skills/              # 6 个 skill：occam（terse 主 skill）、audit、commit、review、discipline、help
├── rules/               # 代理行为规则（source-of-truth）
├── hooks/               # Claude Code hooks：SessionStart、UserPromptSubmit、statusline
├── .cursor/             # Cursor：规则 + hooks
├── install.sh
└── uninstall.sh
```

## 参考

- 表达层压缩：[caveman](https://github.com/JuliusBrussee/caveman) by Julius Brussee
- 编码纪律：[andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) by forrestchang，基于 [Andrej Karpathy 对 LLM 编码陷阱的观察](https://x.com/karpathy/status/2015883857489522876)
- 系统层策略：[@dotey 的成本指南](https://x.com/dotey/status/2043463546025992494)


## 协议

MIT
