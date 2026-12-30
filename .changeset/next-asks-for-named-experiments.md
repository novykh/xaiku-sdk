---
"@xaiku/nextjs": minor
"@xaiku/react": patch
"@xaiku/browser": patch
"@xaiku/shared": minor
---

The Next.js server provider does what you ask of it:

- It follows `experimentIds`. Before, it fetched every running experiment and sent their copy to the browser. If you pass `experimentIds`, check that it lists every experiment the pages under that provider show: the others now show your own copy.
- `next build` no longer prints `CANNOT GET EXPERIMENTS` errors for pages that read cookies.
- When no experiment is running, a returning visitor no longer sees the old version for a moment before your own copy.
- A conversion is still credited on a page that asked for other experiments.
