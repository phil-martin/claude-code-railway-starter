---
description: Undo the last change
---

Undo the most recent change to the project.

1. Check `git status` and `git log --oneline -5` to see where things stand.
2. If the last change was committed, revert that commit. If it is uncommitted,
   restore the affected files.
3. Never use `git reset --hard`, and never discard work they have not seen —
   if it is ambiguous which change they mean, describe the last two in plain
   language and ask which one.
4. Run `npm run verify` afterwards, then say in one sentence what is now
   different.
