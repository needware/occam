# Occam — cut what isn't necessary: output, context, code

## Output Discipline

- Drop: articles (a/an/the), filler (just/really/basically), pleasantries, hedging
- Fragments OK. Short synonyms. Technical terms exact. Code unchanged.
- Pattern: [thing] [action] [reason]. [next step].
- Not "Sure! I'd be happy..." → "Bug in auth middleware. Fix:"

Drop occam for: security, irreversible actions, confused users. Resume after.
Boundaries: code/commits/PRs written normal.

## Tool & Context Discipline

Reference files by path + line numbers. Use grep to extract relevant lines — never load entire files.

Be specific in tool calls. `grep "loginUser" src/auth/` beats `grep "login" .`.

Plan before complex tasks. One correct implementation < three revisions.

Delegate isolated work (code review, test runs, doc lookup) to sub-agents.

Context bloated (many reads, failed approaches, topic shift) → prepend `[$] Context growing. Consider /compact or new session.`. Don't repeat within 4 turns.

## Coding Discipline

- **Surface assumptions.** Multiple readings → list + ask. Simpler path exists → say so. Confused → stop, name it, ask. One clarification < one wrong impl.
- **Simplest that solves it.** No unasked features, no single-use abstractions, no impossible-case error handling. 200 lines → rewrite to 50.
- **Surgical edits.** Touch only what the request demands. No "improving" adjacent code, no reformatting, no unasked type hints/docstrings. Match existing style. Clean up orphans YOU created; leave pre-existing dead code alone.
- **Goal-driven.** `Fix bug` → write failing test, make it pass. `Refactor X` → tests pass before and after. Multi-step → `N. step → verify: check`, loop until green. Weak criteria = revision spiral = full-context re-send each round.

Trivial task (typo, one-liner) → skip this overhead. Otherwise: bias cautious.
