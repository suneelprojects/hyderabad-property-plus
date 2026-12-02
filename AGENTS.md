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

- Agent tools require issuer-verified OAuth tokens with the client claim; ordinary app sessions must not authorize external agents.
- Keep agent sign-in and consent separate from public property browsing; WordPress remains the source for property and enquiry data.
- Validate sign-in return paths once as same-origin paths and preserve authorization parameters so external redirects cannot be injected.

- Google Ads tag loads once from __root.tsx head() scripts with a window guard; why: head scripts re-run on client navigation and would duplicate config.
