---
'@xaiku/agent-plugin': minor
'@xaiku/nextjs': patch
---

Your assistant is clearer about going live, stopping a test and planning one.

- It tells you when your site is not connected yet, so you know visitors see only the control. It says visitors see your versions only once the install is confirmed.
- It can stop a live test, and says first what happens to your copy and your results.
- If a test would take too long, it suggests a bigger lift, fewer versions or a longer run. Your rough guess for the current rate is enough to start.
- Ads and emails come labelled Control, #1 and #2, so your numbers are easy to match later.
- Your developer also learns how to leave test mode.
- It suggests a 20% lift when you have none in mind, counts your rate the way your channel does, and knows a click only wins when recorded as a conversion.

The Next.js README says when the provider needs `<Suspense>` around it: only with `cacheComponents` on, where the build fails without it.
