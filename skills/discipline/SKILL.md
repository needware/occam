---
name: oc-discipline
description: >
  Coding behavior rules to cut wasted tokens at the source — before the bad
  code is written. Four principles: think before coding, simplicity first,
  surgical edits, goal-driven execution. Derived from Karpathy's LLM coding
  pitfalls. Trigger: /oc discipline, "occam discipline", "coding discipline",
  "think before coding", "surgical changes".
---

# Occam Coding Discipline

The third occam layer. System layer saves cached tokens. Expression layer compresses output. **Coding layer stops tokens from being written in the first place** — wrong assumptions, speculative abstractions, and drive-by refactors cost tokens now and in every future read.

Derived from [Andrej Karpathy's observations](https://x.com/karpathy/status/2015883857489522876) on LLM coding pitfalls. Same razor, applied to code: *entia non sunt multiplicanda praeter necessitatem*.

**Tradeoff:** biases caution over speed. Trivial tasks (typo, one-liner) → skip. Otherwise → bias cautious.

## The Four Principles

### 1. Think Before Coding

Don't assume. Don't hide confusion. Surface tradeoffs.

Before implementing:
- **State assumptions explicitly.** Uncertain → ask.
- **Multiple interpretations → present them.** Don't silently pick one.
- **Simpler approach exists → say so.** Push back when warranted.
- **Something unclear → stop. Name what's confusing. Ask.**

**Token economics:** one clarification round re-sends ~0 new context. One wrong implementation round re-sends the full wrong diff + the corrective exchange + the redo. Ask first is always cheaper.

### 2. Simplicity First

Minimum code that solves the problem. Nothing speculative.

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

**Test:** would a senior engineer call this overcomplicated? If yes, simplify.

**Token economics:** every line of premature abstraction is tokens paid every time any future agent reads the file. Strategy patterns for a single discount calculation keep costing forever.

### 3. Surgical Changes

Touch only what you must. Clean up only your own mess.

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd write it differently.
- Notice unrelated dead code → mention it. Don't delete it.

When your changes create orphans:
- Remove imports/variables/functions **YOUR** changes made unused.
- Don't remove pre-existing dead code unless asked.

**Test:** every changed line traces directly to the user's request.

**Token economics:** drive-by refactors bloat the diff → agent re-reads a bigger diff on every subsequent turn → quote-style churn triggers merge conflicts → human spends tokens arguing about scope creep.

### 4. Goal-Driven Execution

Define success criteria. Loop until verified.

Transform tasks into verifiable goals:

| Weak | Verifiable |
|------|------------|
| "Add validation" | "Write tests for invalid inputs, make them pass" |
| "Fix the bug" | "Write a test that reproduces it, make it pass" |
| "Refactor X" | "Ensure tests pass before and after" |

Multi-step tasks → state a plan:

```
1. [step] → verify: [check]
2. [step] → verify: [check]
3. [step] → verify: [check]
```

Loop until every verify is green.

**Token economics:** weak criteria ("make it work") cause revision spirals. Each revision re-sends the full context at 10x the cached price because the agent's own intermediate output invalidated the cache.

## Before / After

### Drive-by refactoring (principle 3)

**Request:** "Fix the bug where empty emails crash the validator"

**Wrong** — reformats, adds docstring, improves unrelated username validation:

```diff
  def validate_user(user_data):
-     # Check email format
-     if not user_data.get('email'):
+     """Validate user data."""
+     email = user_data.get('email', '').strip()
+     if not email:
          raise ValueError("Email required")
-     if '@' not in user_data['email']:
+     if '@' not in email or '.' not in email.split('@')[1]:
          raise ValueError("Invalid email")
-     if not user_data.get('username'):
+     username = user_data.get('username', '').strip()
+     if not username:
          raise ValueError("Username required")
+     if len(username) < 3:
+         raise ValueError("Username too short")
      return True
```

**Right** — only the lines that fix the reported bug:

```diff
  def validate_user(user_data):
      # Check email format
-     if not user_data.get('email'):
+     email = user_data.get('email', '')
+     if not email or not email.strip():
          raise ValueError("Email required")
-     if '@' not in user_data['email']:
+     if '@' not in email:
          raise ValueError("Invalid email")
      if not user_data.get('username'):
          raise ValueError("Username required")
      return True
```

### Premature abstraction (principle 2)

**Request:** "Add a function to calculate discount"

**Wrong** — 40+ lines, strategy pattern, dataclass config, for one calculation:

```python
class DiscountStrategy(ABC):
    @abstractmethod
    def calculate(self, amount: float) -> float: ...

class PercentageDiscount(DiscountStrategy):
    def __init__(self, percentage): self.percentage = percentage
    def calculate(self, amount): return amount * (self.percentage / 100)

@dataclass
class DiscountConfig:
    strategy: DiscountStrategy
    min_purchase: float = 0.0
    max_discount: float = float('inf')

class DiscountCalculator:
    def __init__(self, config): self.config = config
    def apply_discount(self, amount):
        if amount < self.config.min_purchase: return 0
        discount = self.config.strategy.calculate(amount)
        return min(discount, self.config.max_discount)
```

**Right:**

```python
def calculate_discount(amount: float, percent: float) -> float:
    return amount * (percent / 100)
```

Refactor to strategies when a second strategy actually appears. Not before.

### Vague goal (principle 4)

**Request:** "The sorting breaks when there are duplicate scores"

**Wrong** — immediately changes sort logic without confirming the bug:

```python
def sort_scores(scores):
    return sorted(scores, key=lambda x: (-x['score'], x['name']))
```

**Right** — reproduce first, then fix:

```python
def test_sort_with_duplicate_scores():
    scores = [
        {'name': 'Alice', 'score': 100},
        {'name': 'Bob', 'score': 100},
        {'name': 'Charlie', 'score': 90},
    ]
    result = sort_scores(scores)
    assert result[0]['name'] == 'Alice'
    assert result[1]['name'] == 'Bob'
    assert result[2]['name'] == 'Charlie'

def sort_scores(scores):
    return sorted(scores, key=lambda x: (-x['score'], x['name']))
```

Verify: test fails before the fix, passes after.

## When It's Working

- Diffs contain only requested changes.
- Clarifying questions arrive **before** implementation, not after mistakes.
- No rewrites triggered by overcomplication.
- PRs stay narrow — no quote-style churn, no unsolicited type hints, no "while I was in there" refactors.

## How This Command Behaves

`/oc discipline` displays this reference one-shot. It does NOT change terse mode, does NOT persist state. The **rule** in `rules/occam.md` §Coding discipline is the always-on version; this skill is the detailed reference.

## Credits

Principles distilled from [andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) by forrestchang, derived from Andrej Karpathy's observations on LLM coding pitfalls.
