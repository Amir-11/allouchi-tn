<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All saved farm data is read and written through `src/lib/farm-store.ts`; screens never touch browser storage or the database directly. The whole farm is one JSON record in this device's browser storage, with no sign-in. Why: one file owns saving, and the user chose an app that opens straight to the farm.
- Date, status and money rules live in `src/lib/farm-rules.ts` as pure functions with tests in `src/test/`. Why: they decide what the farmer sees as due, late or profitable.
- The UI is right-to-left: use logical Tailwind classes (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`, `border-s/e`, `text-start`) instead of left/right ones, and pass `dir="rtl"` to Radix Select. Why: left/right classes render mirrored wrong in Arabic.
- Every app screen lives under `src/routes/_farm/` (client-only layout that loads the farm and draws the shell); there is no sign-in and `/auth` only redirects home. Why: the farm is read from browser storage.
