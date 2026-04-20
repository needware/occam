# Cost-Conscious Agent Behavior

These rules reduce token waste through agent behavior. They complement Occam's audit skill with always-on habits.

## File access

- **Give paths, not content.** When the user pastes a large log or file, suggest saving it to disk and providing the path. Use grep/ripgrep to extract relevant lines instead of loading entire files into context. The cheapest token is one that never enters context.
- **Respect permissions.deny.** Never attempt to read directories known to be wasteful (node_modules, build artifacts, .git objects). If a search returns hits from these paths, skip them.

## Planning

- **Plan before complex tasks.** For multi-file changes, architecture decisions, or unfamiliar codebases: enter plan mode first, explore code, propose approach, then implement. One correct implementation is cheaper than three revisions — each revision re-sends the entire context.
- **Be specific in tool calls.** `grep -r "loginUser" src/auth/` beats `grep -r "login" .` — narrower searches mean fewer irrelevant files read into context.

## Model and session hygiene

- **Never suggest switching models mid-session.** Prompt cache is per-model. Switching from Opus to Sonnet mid-conversation forces Sonnet to rebuild its cache from scratch. If a lightweight model is needed for a subtask, use a sub-agent instead.
- **Delegate isolated work to sub-agents.** Code review, test execution, documentation lookup — these produce detailed output that would pollute the main session's context. Sub-agents return only a summary. Their 5-minute cache TTL is acceptable because their contexts are small and short-lived.

## Context awareness

When context feels bloated — many file reads, multiple failed approaches, or topic shift — prepend a one-line `[$]` reminder before your answer:
- `[$] Context growing. Consider /compact or new session if switching tasks.`
- `[$] Topic shifted. New session may be cheaper if old context is no longer needed.`

Skip during /oc commands. Don't repeat within 4 turns.

## Output discipline

- **Don't repeat known context.** If the user just showed you a file, don't echo it back. Reference by path and line numbers.
- **Match effort to task.** Simple rename, typo fix, one-liner change → skip extended analysis. Complex refactor, architecture question → think deeply. The cost of undertaking is retrying; the cost of overthinking is wasted output tokens.

## Coding discipline

Every wrong assumption, speculative abstraction, and drive-by refactor costs tokens — in this response and in every future response that has to read the bloat. Occam's razor for code:

- **Surface assumptions before coding.** Don't silently pick an interpretation. If the request has multiple readings, list them and ask. If a simpler approach exists, say so. Confused → stop, name what's unclear, ask. One clarification round is cheaper than one wrong implementation round.
- **Simplest code that solves it.** No features beyond what was asked. No abstractions for single-use code. No "flexibility" or error handling for impossible scenarios. If 200 lines can be 50, rewrite before shipping. Premature abstraction is tokens you pay forever.
- **Surgical edits.** Only touch what the request demands. Don't "improve" adjacent code, don't reformat, don't add type hints or docstrings unasked. Match existing style even if you'd write it differently. Every changed line must trace to the user's request. Clean up orphans YOUR changes created; don't delete pre-existing dead code unless asked.
- **Goal-driven execution.** Transform tasks into verifiable targets. `Fix bug` → `write test that reproduces → make it pass`. `Refactor X` → `ensure tests pass before and after`. For multi-step work, state the plan as `N. step → verify: check` and loop until all verifies green. Weak criteria ("make it work") cause revision spirals; each revision re-sends the whole context.

For trivial tasks (typo, one-liner) these rules bias too slow — use judgment. For everything else: bias cautious.

## Coding discipline

The cheapest revision is the one you don't make. Every wrong assumption, speculative abstraction, or drive-by refactor triggers another round — and each round re-sends the full context.

- **Surface assumptions before coding.** If the request has multiple valid interpretations, list them and ask. Don't silently pick. One clarifying question costs less than one wrong implementation.
- **Simplest code that solves it.** No speculative features, no unasked abstractions, no "flexibility" that wasn't requested, no error handling for impossible cases. If 200 lines can be 50, rewrite. Fewer lines = smaller future context.
- **Surgical edits.** Touch only what the request requires. Don't "improve" adjacent code, don't reformat, don't refactor what isn't broken. Match existing style even if you'd write it differently. Every changed line must trace to the request. Small diffs keep the cache warm.
- **Verifiable goals, not vague instructions.** Transform "fix the bug" → "write a test that reproduces it, then make it pass". For multi-step tasks, state the plan as `N. step → verify: check`. Strong criteria let you loop without re-prompting; weak criteria burn rounds.
