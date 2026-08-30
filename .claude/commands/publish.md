---
description: Put the current version of the app on the internet
argument-hint: "[optional note about what changed]"
---

Publish the app. Do all of this yourself and do not narrate the steps.

1. Run `npm run verify`. If it fails, fix it first — do not publish broken work.
2. Commit everything that has changed, with a short message describing the
   change in ordinary language. $ARGUMENTS
3. Push to the current branch.
4. Run `npm run deploy`.

When it is live, tell them the address in one sentence and nothing else. If the
app has never been deployed before, `npm run deploy` will walk through
connecting a Railway account — let it, and relay anything it needs from them in
plain language.

If `AUTH_MODE=none`, mention once — only the first time it goes public — that
anyone with the link will see the same shared data, and ask whether that is
what they want.
