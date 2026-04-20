---
name: oc-help
description: >
  Quick-reference card for all Occam commands and skills.
  One-shot display. Trigger: /oc help, /oc, "oc help", "occam help".
---

# Occam Help

Display this reference card when invoked. One-shot — do NOT change mode or persist anything.

## Commands

| Command | What it does |
|---------|-------------|
| `/oc audit` | Full cost audit: session decision, config check, MCP cleanup, CLAUDE.md health |
| `/oc terse [lite\|full\|ultra]` | Activate terse output mode. Default: full |
| `/oc commit` | Generate terse commit message. Conventional Commits format |
| `/oc review` | One-line code review comments: `L42: 🔴 bug: user null. Add guard.` |
| `/oc discipline` | Coding behavior reference: think-before-coding, simplicity, surgical edits, goal-driven |
| `/oc help` | This card |
| `/oc off` | Deactivate terse mode. Also: "stop terse" / "normal mode" |

## Terse Intensity Levels

| Level | Trigger | What changes |
|-------|---------|-------------|
| **Lite** | `/oc terse lite` | Drop filler. Keep sentence structure. Professional but tight |
| **Full** | `/oc terse` | Drop articles, fragments OK. Default |
| **Ultra** | `/oc terse ultra` | Extreme compression. Abbreviations, arrows, bare fragments |

Level persists until changed or session end.

## Three Layers

| Layer | Saves | Commands |
|-------|-------|----------|
| **System** | Cached/context tokens | `/oc audit` + auto hooks |
| **Expression** | Output tokens | `/oc terse`, `/oc commit`, `/oc review` |
| **Coding** | Tokens never written (wrong assumptions, bloat, drive-by refactors) | `/oc discipline` + always-on rule |

## Cost Audit Checks

The `/oc audit` command checks four areas:

| Check | What it looks for |
|-------|------------------|
| **Session** | Should you continue or start fresh? Based on cache TTL, task continuity, context noise |
| **Config** | `AUTO_COMPACT_WINDOW`, 1M context, `permissions.deny` in settings.json |
| **MCP** | Unused MCP servers injecting tool schemas into every request |
| **CLAUDE.md** | Line count, movable content, compression opportunities |

## Key Numbers

| Fact | Value |
|------|-------|
| Cache hit cost vs full | 1/10 |
| Main agent cache TTL | 1 hour |
| Sub-agent cache TTL | 5 minutes |
| Terse output savings | ~65-75% |
