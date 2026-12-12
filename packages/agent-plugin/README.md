# xaiku for AI assistants

Test your copy (headlines, ads, emails) with your AI assistant. xaiku writes the versions, scores them and tracks which wins.

## Claude Code

Run these two commands in a terminal:

```
claude plugin marketplace add novykh/xaiku-sdk
claude plugin install xaiku@xaiku
```

Then open Claude Code, choose xaiku in the connections list and sign in.

## Claude app and ChatGPT

Packages for both apps are built from the same guides with `pnpm build:packages`. Install steps will be added once the packages have been run for real in each app.

## Use it

Tell your assistant what you want to test, for example "help me test a headline for my sale email".

xaiku shows results for tests it serves through its SDK on a website or app. For ads and email you publish by hand, xaiku can write and score the versions but cannot import your numbers yet.
