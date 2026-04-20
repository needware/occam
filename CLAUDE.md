# CLAUDE.md — occam

## Project overview

Occam = full-stack cost optimizer for Claude Code. Three layers:
- **System layer**: prompt caching strategy, session management, settings.json tuning, MCP hygiene, CLAUDE.md weight
- **Expression layer**: terse output mode (~75% output token savings), terse commits + reviews
- **Coding layer**: behavior rules (think-first, simplicity, surgical edits, goal-driven) that stop wrong/bloated code from being written in the first place

## File structure

### Source of truth — edit only these

| File | What it controls |
|------|-----------------|
| `skills/occam/SKILL.md` | Terse output mode (main skill): intensity levels, rules, auto-clarity, persistence |
| `skills/audit/SKILL.md` | Audit skill: session decision, config audit, MCP cleanup, CLAUDE.md health |
| `skills/commit/SKILL.md` | Terse commit messages: Conventional Commits, ≤50 char subject |
| `skills/review/SKILL.md` | Terse code review: one-line comments with severity + fix (incl. `scope:`) |
| `skills/discipline/SKILL.md` | Coding behavior reference: 4 Karpathy-derived principles + before/after examples |
| `skills/help/SKILL.md` | Reference card: all commands, modes, key numbers |
| `rules/occam.md` | Agent behavior rules: file access, planning, output discipline, coding discipline |

### Derived files — synced from sources

| File | Synced from |
|------|------------|
| `.cursor/rules/occam.mdc` | `rules/occam.md` + Cursor frontmatter |

## Hook system

Three hooks in `hooks/`. Communicate via flag file at `~/.claude/.occam-active`.

```
SessionStart hook ──writes mode──▶ ~/.claude/.occam-active ◀──writes mode── UserPromptSubmit hook
                                            │
                                         reads
                                            ▼
                                      statusline.sh
                                    [$] / [$:TERSE] / [$:ULTRA] / ...
```

### `hooks/occam-activate.js` — SessionStart
1. Checks settings.json for missing cost optimizations, emits nudge
2. If terse mode configured (OCCAM_DEFAULT_MODE or config.json), writes flag + emits terse ruleset
3. Detects missing statusline config, offers setup

### `hooks/mode-tracker.js` — UserPromptSubmit
Reads stdin JSON. Checks if prompt starts with `/oc`. Writes mode to flag file or deletes on `/oc off`.

### `hooks/occam-config.js` — Shared config resolver
Resolution: OCCAM_DEFAULT_MODE env → ~/.config/occam/config.json → 'off'.

## Key design decisions

- Terse mode default is **off** (unlike caveman which defaults to 'full'). Occam is opt-in for expression compression, always-on for system-level rules.
- Skill reads settings.json at runtime — no hardcoded defaults.
- Hook silent-fails on all errors — never blocks session start.
- Rule file is terse — loads every request. Skill files are detailed — load only on invocation.
