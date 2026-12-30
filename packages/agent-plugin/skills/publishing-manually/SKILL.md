---
name: publishing-manually
description: 'Use when a copy test is published by hand (ads, email, social, push, SMS): gives the text to paste, then saves the numbers or CSV the user brings back from their own tool. No code.'
---

# publishing-manually

## Preconditions

- `going-live` gate passed. To add results to a test that already ran, go straight to "Adding results".
- Channel is non-SDK (Google Ads, Meta Ads, email, LinkedIn, X, push, SMS, etc.).

## Tools

- `xaiku_list_variants(orgId, experimentId)` — keep the control and those with `approved: true`, and leave out archived ones.
- `xaiku_update_integration(orgId, experimentId, integration, confirmLive?)` — `integration` is an object with `method` and `status`. Fields left out keep their saved value. On a live experiment, leaving live or switching the method needs `confirmLive: true`.
- `xaiku_go_live(orgId, experimentId)`
- `xaiku_add_results(orgId, experimentId, period, rows, replace?)` — saves the numbers the user brings. `rows` is a list of `{ variantId, date, impressions, conversions }`. `impressions` is how many saw the version, `conversions` how many of them acted. `period` is `null` for totals (one row per version, no `date`), or `"day"`, `"week"` or `"month"` with `date` as the first day of that period (`YYYY-MM-DD`). Returns `{ experimentId, addedResults: { updatedAt, period }, rowsSaved }`.
- `xaiku_remove_results(orgId, experimentId, confirmRemove?)` — removes all the numbers the user added. Returns `{ experimentId, removed }`.

## Flow

1. Fetch the control and the approved versions.
2. Present them in a clean format appropriate for the channel:
   - **Ads**: one block per version, each field labeled, character count shown.
   - **Email subjects**: a list of subjects, one per version.
   - **Social posts**: one post per version, ready to paste.

   Head each one with the version's label (Control, #1, #2). Suggest the user gives the ads or emails the same names in their tool, so the numbers are easy to match later.
3. Say how to split the audience: xaiku cannot split traffic in another tool. If their tool has its own A/B test, use that. If not, run every version at the same time, for the same time, with the same budget or audience size. Ad tools may still show one version more than another by themselves.
4. Call `xaiku_get_integration` first. If the experiment is already live, do not change its status or its method: setting "testing" or "pending" marks it as stopped, and switching between the SDK and publishing by hand turns xaiku's automatic traffic and suggested winner on or off. If its saved method is already `"manual"`, leave it as it is. If the user wants to stop it (`going-live`, "Stopping a test") or switch the method, say what changes in plain words, ask, and only then retry with `confirmLive: true`. Otherwise call `xaiku_update_integration` with only `method: "manual"`, then `xaiku_go_live`. Live here means the user publishes the versions themselves: xaiku publishes nothing.
5. Say how results work: xaiku does not connect to ad or email tools and measures nothing there by itself. When the test has run, the user brings two numbers per version and you save them ("Adding results"). Tell them now which two to note, so every version has the same pair.

## Adding results

Offer this when a test published by hand has run, when the user mentions numbers, a report or a CSV from their ad or email tool, or when they ask how such a test is doing and `xaiku_get_analytics` has no `addedResults`. It works on every plan and in any status. The user can also do it in the xaiku dashboard: Analysis, "Add results".

1. Check the method with `xaiku_get_integration`. It must be `"manual"`. If no method is saved, save `"manual"` first (`xaiku_update_integration`). If it is `"sdk"`, xaiku records the numbers by itself: do not switch the method just to add numbers.
2. Ask for the same two numbers for every version:
   - **Email**: delivered and unique clicks.
   - **Ad**: impressions and clicks, or impressions and conversions. On Meta, use link clicks, not all clicks.
   - **Anything else**: how many saw it, and how many of them acted.
3. Take the numbers only from what the user types or the file they share. Never estimate, or turn a rate back into a count. If a version has no number at all, ask for it. For a file, see "Reading a report".
4. Match each name in their report to a version by its label or its copy (`xaiku_list_variants`). If a name is unclear, ask. Only the control and approved versions can have results, and at least two versions need views.
5. Choose totals or a split over time:
   - Use the split their report has: day, week or month. Never spread a week or a month over days.
   - One number per version means totals. The date a campaign was sent is not a period. Hours of the day without a date are added up into totals.
   - Each row needs its own version and date: a month starts on the 1st, and weeks of one version are at least 7 days apart. At most 5,000 rows.
6. Compare only the test itself: the later send of the winner to everyone else stays out, because the other versions never got that audience.
7. Send the total so far, not only what is new: saving replaces everything saved before, except the numbers of versions no longer in the test. For a split, send every period from the start.
8. Show the numbers in a small table by version name and ask if they are right. Then call `xaiku_add_results`.
9. If results are already saved, the call is refused and says what is saved and when. Tell the user in plain words, ask if you should replace them, and only after a yes retry with `replace: true`. Never pass it on the first try.
   To take the numbers away altogether, say they cannot be brought back, ask, and after a yes call `xaiku_remove_results` with `confirmRemove: true`. To correct them, save again with `replace: true` instead.
10. Read the results with them (`reading-results`, "When the user added the numbers").

If the call is refused because more people acted than saw a version, show the user those numbers and ask. Often the two columns count different things. Do not fix it yourself.

## Reading a report

Reports are messy, and a wrong sum looks just like a right one. Check these before you show the table:

- **Decimals.** Ad tools split one conversion over several ads, so 0.33 is normal. Add the rows up with their decimals, round only each version's total, and tell the user. Rows split by day, week or month have to add up to that rounded total.
- **Number formats.** 1.234,5 and 1,234.5 are the same number, written in two countries. See which one the file uses before you add.
- **Dates.** 03/04 is 3 April or 4 March. Look for a day above 12 elsewhere in the file. If nothing settles it, ask.
- **Overlapping ranges.** When rows cover the same days, or each row counts everything since the start, adding them up counts people twice. Use the newest full total, or ask for a report split by day.
- **Clicks.** Link clicks count every click on the link; unique clicks count each person once. Use one kind for every version. Unique counts and reach can't be added up, over days, weeks or months or over platforms and ad sets, so take impressions and link clicks for a split, or one unique total for the whole test.
- **Rows to leave out.** The report's own totals (a row with an empty platform or device can be the total of the rows around it), and a small test send to the team before the real one. Say which ones you left out.
- **Empty cells.** An empty cell in a row that has the other number counts as 0. If a version has no value anywhere in that column, ask. A cell that holds something you can't read as a number, such as `n/a`, is not 0: ask what it says.

## Rendering tips

- Maya sees markdown. Make tables tidy. Show character counts inline (`Headline: "Summer sale — 50% off" (22/30)`).
- Never show variant IDs. The label is how she tells you which one flopped.

## Red flags

| Thought | Reality |
|---|---|
| "Give her the SDK snippet anyway" | No — she doesn't have a codebase. Respect the channel. |
| "The conversions have decimals, I'll round each row" | Add first, round the total. Rounding every row can lose whole conversions. |
| "She gave me a 3% click rate, I can work out the clicks" | No. Ask for the two counts. |
| "I'll add this week's numbers to what is saved" | Saving replaces. Send the total so far. |
| "Recommend she use a specific ad platform" | No — that's not our call. Work with whatever she's using. |

## Next likely skill

`reading-results` once her numbers are saved, then `iterating-on-an-experiment`.
