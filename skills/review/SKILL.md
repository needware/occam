---
name: oc-review
description: >
  Terse code review comments. One line per finding: location, severity, problem, fix.
  No throat-clearing. Trigger: /oc review, "review this PR", "code review", "review the diff".
---

Write code review comments terse and actionable. One line per finding. Location, problem, fix.

## Format

`L<line>: <problem>. <fix>.` — or `<file>:L<line>: ...` for multi-file diffs.

**Severity prefix (optional, when mixed):**
- `🔴 bug:` — broken behavior, will cause incident
- `🟡 risk:` — works but fragile (race, missing null check, swallowed error)
- `🟠 scope:` — change exceeds PR description (drive-by refactor, style drift, unasked type hints/docstrings, reformatted adjacent code). Every changed line should trace to the request — call out the ones that don't
- `🔵 nit:` — style, naming, micro-optim. Author can ignore
- `❓ q:` — genuine question, not a suggestion

## Rules

**Drop:**
- "I noticed that...", "It seems like...", "You might want to consider..."
- "This is just a suggestion but..." — use `nit:` instead
- "Great work!", "Looks good overall but..." — say it once at the top, not per comment
- Restating what the line does — the reviewer can read the diff
- Hedging ("perhaps", "maybe", "I think") — if unsure use `q:`

**Keep:**
- Exact line numbers
- Exact symbol/function/variable names in backticks
- Concrete fix, not "consider refactoring this"
- The *why* if the fix isn't obvious

## Examples

❌ "I noticed that on line 42 you're not checking if the user object is null before accessing the email property. This could potentially cause a crash if the user is not found in the database."

✅ `L42: 🔴 bug: user can be null after .find(). Add guard before .email.`

❌ "It looks like this function is doing a lot of things and might benefit from being broken up."

✅ `L88-140: 🔵 nit: 50-line fn does 4 things. Extract validate/normalize/persist.`

❌ "Have you considered what happens if the API returns a 429?"

✅ `L23: 🟡 risk: no retry on 429. Wrap in withBackoff(3).`

❌ "Nice cleanup on the quote style while you were in there."

✅ `L15-22: 🟠 scope: quote-style churn unrelated to bug fix. Revert or split PR.`

## Auto-Clarity

Drop terse for: security findings (CVE-class bugs need full explanation + reference), architectural disagreements (need rationale), onboarding contexts (new author needs the "why"). Write a normal paragraph, then resume terse.

## Boundaries

Reviews only — does not write the fix, does not approve/request-changes. Output ready to paste into PR.
