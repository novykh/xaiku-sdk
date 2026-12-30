---
'@xaiku/agent-plugin': minor
---

Your assistant reads results the way the Analysis page does, and tells you what they mean.

- It says whether a test is still too early, nearly there, won, or finished with no clear winner, how many views the slowest version still needs, and when a version does worse than your control.
- When xaiku can't name a winner, you hear why. If traffic shares changed during the test, it shows the numbers and suggests a new experiment. If the numbers can't be right, it points at the tracking, and automatic traffic waits until they add up.
- A version you add during a test is compared only from the day it joined, and your assistant explains that.
- With automatic traffic on, xaiku suggests a winner at a 99% chance to be best, once every version has enough views. Your assistant explains when that is.
- Limits for website and app text leave room for at least 15 more characters than your current text.
- It warns you before a change that costs you something: moving shares by hand in a running test, or editing a version that already has results. A new version keeps the numbers clean.
- It reads your ad and email reports with more care: decimals, date and number formats, overlapping dates, test sends and empty cells. It can also remove numbers you added, after asking.
- After a winner is promoted, it reminds you to put that copy in your site's code before you stop the test.
- Asking for more versions works the first time: it saves the new total, not only the number you asked for.
- It knows that archived experiments can be restored, that each new website test needs a small code change, and which cookies to list on a Next.js site.
- It stays out of the way when you edit copy that has nothing to do with xaiku.
