# occam

**No token shall be added beyond necessity.**

Full-stack cost optimizer for AI agents (Claude Code + Cursor) — from system-level caching strategy to expression-level output compression to coding-level discipline. Named after William of Ockham's razor: _entia non sunt multiplicanda praeter necessitatem_.

![occam — a razor for tokens](./promo/occam-promo.gif)

> 中文版: [README.zh.md](./README.zh.md)

Output compression is only part of the story. Two bigger halves:

- **Tokens you never see.** Cache misses, bloated context, unnecessary file reads, misconfigured settings. Occam's **system layer** handles this.
- **Tokens that should never have been written.** Wrong assumptions, speculative abstractions, drive-by refactors that cost now and forever. Occam's **coding layer** handles this.

## What's Inside

| Layer | Component | What it does | Savings |
|-------|-----------|-------------|---------|
| **System** | `/oc audit` | Session decision, config audit, MCP cleanup, CLAUDE.md health | Prevents 6x+ cost on cache misses |
| **System** | Rule (auto-apply) | Agent behavior: paths not content, plan first, `[$]` context bloat alerts | Continuous |
| **System** | Hook (Claude Code) | Config check, cache age tracking, terse mode activation, statusline | Continuous |
| **System** | Hook (Cursor) | Idle detection, rules bloat check, file read tracking with `[$]` alerts | Continuous |
| **Expression** | `/oc terse` | Compressed output: lite / full / ultra intensity | ~65-75% output savings |
| **Expression** | `/oc commit` | Terse commit messages, Conventional Commits | Cleaner git history |
| **Expression** | `/oc review` | One-line code review comments with severity (incl. `scope:` for drive-by refactors) | Faster PR reviews |
| **Coding** | `/oc discipline` + rule | Think-before-coding, simplicity first, surgical edits, goal-driven execution | Stops wrong/bloated code before it's written |

## Install

Two layers. Pick what you need.

### Layer 1 — Skills (any agent, one command)

```bash
npx skills add <repo>/occam -a claude-code    # or -a cursor, -a codex, ...
```

No hooks, no auto-activation — skills trigger only when you invoke them.

### Layer 2 — Hooks + rules (auto-activation, statusline, context bloat alerts)

Clone + run `install.sh` from the occam repo:

```bash
git clone https://github.com/<repo>/occam && cd occam
./install.sh                          # interactive picker
./install.sh claude                   # Claude Code hooks only
./install.sh cursor ~/my-project      # Cursor rule + hooks into a project
./install.sh all    ~/my-project      # both
```

What Layer 2 adds on top of Layer 1:

- **Claude Code:** SessionStart activation, `/oc` command routing, cache-age statusline badge
- **Cursor:** `alwaysApply` output discipline rule, idle detection, file-read counter, `[$]` context bloat alerts

### Uninstall

```bash
./uninstall.sh                                 # interactive — removes hooks + rules
npx skills remove occam oc-terse oc-commit oc-review oc-discipline oc-help -a claude-code
# swap -a claude-code for -a cursor to remove from Cursor
```

## Commands

| Command | What it does |
|---------|-------------|
| `/oc audit` | Full cost audit report with auto-fix |
| `/oc terse [lite\|full\|ultra]` | Activate terse output mode |
| `/oc commit` | Generate terse commit message |
| `/oc review` | One-line code review comments |
| `/oc discipline` | Coding behavior reference (think-first, simplicity, surgical, goal-driven) |
| `/oc help` | Reference card |
| `/oc off` | Deactivate terse mode |

## The Audit Report

```
╔══════════════════════════════════════╗
║          OCCAM AUDIT REPORT          ║
╠══════════════════════════════════════╣

SESSION: CONTINUE
  Cache hot (last msg 12min ago), same task, context clean.

CONFIG:
  ☑ Auto-compact window: 200000
  ☐ 1M context: enabled — recommend disabling
  ☐ Permissions deny: empty — recommend baseline
  ☑ Model: Sonnet (good for routine coding)

MCP:
  github — actively used ✓
  filesystem — not used this project → disable

CLAUDE.MD:
  Lines: 47 — OK

ACTIONS:
  1. Disable 1M context (highest impact)
  2. Add permissions.deny baseline
  3. Disable filesystem MCP

╚══════════════════════════════════════╝
```

## How It Works — The Cache Mental Model

Every Claude Code request re-reads the full conversation. Prompt caching stores intermediate results so repeated prefixes cost **1/10**.

```
┌──────────────────────────────────────────┐
│ System prompt + Tools + CLAUDE.md ← cached│
│ Conversation history              ← cached│
│ New message                    ← computed │
└──────────────────────────────────────────┘
```

**Cache hit** (same session, < 1 hour idle): pay 1/10 for the prefix.
**Cache miss** (new session, or > 1 hour idle): pay full price for everything.

### Session Decision Matrix

**Continue** when: task unchanged + idle < 1 hour + context still useful.
**New session** when: task switched OR idle > 1 hour OR context full of dead-end noise.
**Keep-alive** when: stepping away briefly — one short message refreshes the cache timer at 1/10 cost.

## Terse Mode

Three intensity levels:

| Level | What changes | Example |
|-------|-------------|---------|
| **Lite** | Drop filler, keep grammar | "Your component re-renders because you create a new object reference each render." |
| **Full** | Drop articles, fragments OK | "New object ref each render. Wrap in `useMemo`." |
| **Ultra** | Abbreviations, arrows | "Inline obj prop → new ref → re-render. `useMemo`." |

**Auto-clarity**: drops terse for security warnings, irreversible actions, and confused users. Resumes after.

## Automated Monitoring

Occam watches your session and alerts you automatically — no manual `/oc audit` needed for these:

| What | Claude Code | Cursor | How |
|------|:-----------:|:------:|-----|
| Idle > 1 hour warning | Hook (SessionStart) | Hook (sessionStart) | Reads timestamp file, warns if cache likely expired |
| Cache age in statusline | Statusline badge | — | Green/yellow/red color by age |
| Rules bloat > 200 lines | — | Hook (sessionStart) | Scans `.cursor/rules/*.mdc` on session start |
| File reads > 10 alert | — | Hook (afterAgentResponse) | `[$] N files read. Prefer grep.` |
| Context bloat feeling | Rule `[$]` | Rule `[$]` | Agent self-monitors and prepends `[$]` reminder |
| Config missing nudge | Hook (SessionStart) | — | Checks settings.json for AUTO_COMPACT_WINDOW, 1M, permissions.deny |

## Configure

### Default terse mode

Terse mode is **off** by default. To auto-activate on session start:

**Environment variable** (highest priority):
```bash
export OCCAM_DEFAULT_MODE=full
```

**Config file** (`~/.config/occam/config.json`):
```json
{ "defaultMode": "full" }
```

Values: `off`, `lite`, `full`, `ultra`.

### Recommended settings.json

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

Run `/oc audit` to get personalized recommendations and auto-apply.

## Key Numbers

| Fact | Value |
|------|-------|
| Cache hit cost | 1/10 of full computation |
| Main agent cache TTL | 1 hour |
| Sub-agent cache TTL | 5 minutes |
| Terse output savings | ~65-75% |
| Opus vs Sonnet input cost | ~1.7x |
| Opus output volume | ~2x Sonnet |
| Agent team overhead | ~7x standard session |
| 1M cache miss | Catastrophic — avoid |

## Project Structure

```
occam/
├── skills/              # 6 skills: occam (audit), terse, commit, review, discipline, help
├── rules/               # Source-of-truth agent behavior rules
├── hooks/               # Claude Code hooks (JS): SessionStart, UserPromptSubmit, statusline
├── .cursor/             # Cursor: rule (auto-apply) + hooks
├── install.sh           # Installs hooks + rules (skills via: npx skills add)
└── uninstall.sh
```

## Credits

- System-level strategies from [@dotey's cost guide](https://x.com/dotey/status/2043463546025992494)
- Expression-level compression techniques from [caveman](https://github.com/JuliusBrussee/caveman) by Julius Brussee
- Coding-discipline principles from [andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) by forrestchang, derived from [Andrej Karpathy's observations](https://x.com/karpathy/status/2015883857489522876) on LLM coding pitfalls

## License

MIT
