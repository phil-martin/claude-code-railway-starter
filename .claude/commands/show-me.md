---
description: Take a picture of a page in the running app and show it
argument-hint: "[page, e.g. / or /notes]"
---

Take a screenshot of `$ARGUMENTS` (default `/`) and show it to them.

```
npm run screenshot -- $ARGUMENTS .claude/screens/latest.png
```

Then read `.claude/screens/latest.png` so it appears in the conversation, and
add at most one sentence about what they are looking at. If the screenshot
tool reports a problem with the page, fix it before showing anything.
