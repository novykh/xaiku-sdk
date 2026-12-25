---
"@xaiku/shared": patch
"@xaiku/node": patch
"@xaiku/nextjs": patch
---

Fixed: visitors handled by the same server process could share one identity and one variant.

If you ran experiments with the Next.js or Node package before this version, read this. On a server, every SDK instance kept its visitor id (GUID), variants and experiments in one place shared by the whole process. The first visitor's id and variant stayed there. Later visitors handled by that process got them too, whatever cookies or `guid` they came with.

What that did to your results:

- Your split may have been uneven. Visitors of one process got the variant of its first visitor.
- Your visitor counts may be too low. On Next.js the shared id was passed to the browser, and the browser sent it with every event as `sessionId`. Many visitors could look like one.
- A process that handled few requests shared less. A process that ran long and handled many shared more.

Treat results from before the upgrade with care, and rerun what matters.

Now each SDK instance on a server keeps its own data. Each request gets its own visitor id and its own variant.

What else changes:

- `@xaiku/node`: create one instance per request and pass that visitor's `guid`. An instance no longer picks up the id or the variants of an earlier instance.
- `@xaiku/node`: `sdk.destroy()` no longer throws, and it removes the process listeners the instance added.
- When a fetch of experiments fails, a server instance no longer falls back to experiments that another instance fetched.
- Runtimes with no `document` that are not servers, such as web workers and React Native, now keep memory storage per instance too. Pass `guid`, or use a custom store, to keep one id across instances there.
- In a browser page nothing changes. Memory storage is still shared within the page, which belongs to one visitor.
