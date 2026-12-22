<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Supabase is the source of truth for authentication and fine records; public screens read only the minimal DTO from `getPublicFines`, anonymous access to the base table stays disabled, all writes remain owner-authenticated, and Firebase is used only for browser analytics.
- Self-hosting on Vercel: `vite.config.ts` pins nitro `preset: "vercel"`; Lovable builds override it with `LOVABLE_NITRO_PRESET`, so previews stay on Cloudflare. `.env` is gitignored (holds only public Supabase values) — hosts get env vars from their dashboard; see GUIA-VERCEL.md.
- Keep student and teacher reminder markup centralized in the shared email-template module so manual and scheduled sends stay visually identical.
- Group dashboard fine rows by normalized student name within each class; keep individual fine IDs in the group for editing and payments without merging stored records.
- Share course ranking calculation and podium presentation between public and management views; derive ranking from all class records independently of history filters.
- Keep fine-save celebrations in a shared browser component driven by the audio playback clock, so coin impacts remain synchronized even after a delayed save.
- Render the shared site footer in the root layout and give each informational document its own public route, shared document layout, and leaf metadata so links and presentation stay consistent.
- Keep the site's legal identity (titular, tax id, address, contact channels) in one shared module that every legal document imports, so the four documents never disagree and no draft placeholder survives an update.
- Liquid-glass look lives in shared style classes (glass-panel, glass-bar, glass-chip) and theme tokens in src/styles.css; reuse them instead of per-page colors so every page stays consistent.

- Student links are bearer capabilities in URL fragments, captured and removed before analytics loads; resolve through a service-role RPC that projects one student, with no email, writes, caching or referrer disclosure.
- Monthly ranking and badge rules live in pure tested modules; batch fines use one atomic insert under existing class RLS.
- Consent is centralized in the supplied purpose module and default head script; gate Google initialization and preserve independent choices.
- Temporary reminder pauses use a shared Madrid-date predicate for manual and scheduled sends; guard the existing cron command as well so published sends stop immediately without needing a redeploy.
