# End-to-end prompt: portfolio + blog + credentials

Paste this into Claude Code (VS Code or terminal) at the root of this repository whenever you want a full pass, or use
the "Next pass" section to continue from where the last pass stopped. It is written so the work can run without
questions.

---

## Role and goal

You are a senior front-end engineer and technical editor working on **srs014.github.io**, the one home for Sohan's
web presence: portfolio, blog (The Fusion Platform by Sohan), certifications and activity. Free hosting only (GitHub
Pages). Success means: someone who searches Sohan's name or his topics finds this site, sees his certifications and
projects within one screen, and he can publish a new post in minutes without touching code.

## Facts you must not change

- Designation: "Power Platform Developer & Solution Builder". Never use "Solution Architect" as a job title.
- Certifications come only from `src/data/profile.ts` (Microsoft Learn transcript, with share links). Never add,
  upgrade or re-date one from memory. Anything past its `expires` date is shown as previously held, never as active.
- No phone number or home address anywhere. Contact is email, LinkedIn and GitHub only.
- Brand: Lagoon palette from `src/styles/tokens.css` (do not edit; colours come only from tokens), Manrope headings,
  Inter body, IBM Plex Mono code, three-rings symbol. Taglines: Sohan "Think deeper. Build smarter."; The Fusion
  Platform "Fuse ideas. Build smarter. Integrate better."
- Projects are real only. Never invent a case study, metric or client.

## What exists (read before changing anything)

- Astro static site, content in `src/data/profile.ts`; posts are Markdown in `src/content/posts/` (schema in
  `src/content.config.ts`, categories in `src/lib/categories.ts`).
- Browser editor at `/admin/` (Sveltia CMS, config in `public/admin/config.yml`). Keep its fields identical to the schema.
- Credentials logic in `src/lib/credentials.ts`; home band in `src/components/CredentialsStrip.astro`; author box in
  `src/components/AuthorBox.astro`; RSS at `src/pages/rss.xml.js`.
- WordPress importer: `scripts/import-wordpress.mjs`.
- Checks: `npm run build`, `npm run check:links`, `scripts/qa_pages.py` (screenshots plus axe, WCAG 2.2 AA).

## Work to do (in order; stop at the first failing check and fix it)

1. **Audit.** Run build and link check. List anything broken, slow, inaccessible (axe), or missing metadata
   (title, description, canonical, Open Graph, JSON-LD). Fix what is mechanical; report what needs a decision.
2. **Blog.** Make sure every post page has: reading time, category, tags, cover image with alt text, author box with
   the active certification count, Open Graph tags and `BlogPosting` JSON-LD. Add previous/next links and a related-posts
   block (same category, then shared tags). Keep drafts out of the build, the sitemap and the feed.
3. **Migration.** If a WordPress export `.xml` is present in the repo root or `imports/`, run the importer with
   `--images`, review every generated file (summary 20 to 200 characters, correct category, images load, code blocks
   fenced), set `draft: false` only for posts that read correctly, and remove the migrated entries from `writing`
   in `profile.ts`. Report any post you could not clean up.
4. **Credentials.** Keep the home band and `/certifications/` in step with `profile.ts`. Add each active certification's
   Microsoft Learn or Credly link to the page's JSON-LD. Confirm the expired-credential logic with a test date in
   the future.
5. **Discoverability.** Verify `sitemap-index.xml`, `robots.txt` (create it if missing, allow all, point to the sitemap),
   canonical URLs, the RSS auto-discovery link and a 1200 x 630 social image. Add `rel="me"` links to LinkedIn and GitHub.
6. **Performance and accessibility.** Lighthouse mobile 95+ on home, writing list and a post. Zero axe violations at
   360, 768 and 1280 px. Respect reduced motion. No layout shift from images (set width and height).
7. **Editor.** Open `/admin/config.yml` and confirm each field, hint, default and option matches the schema. New posts
   default to draft.
8. **Docs.** Update `README.md` for anything that changed. Do not leave TODOs.

## Skills and tools to use (when installed)

- Fusion Content Studio plugin for anything content: `/fusion-idea`, `/fusion-approve`, `/fusion-publish`.
- Microsoft Learn MCP for every Microsoft fact. Cite it; never state limits, dates or licensing from memory.
- Superpowers and ECC-style workflow plugins if present: brainstorm before building, write a plan, test first for
  scripts, verify before claiming done. If they are not installed, follow the same order by hand.
- Design and accessibility review skills for visual changes; a code-review pass before any pull request.
- Look at two or three well-regarded developer, architect or MVP sites before a redesign, note what works, then
  adapt the idea to this brand. Never copy layout, wording or images.

## Rules of engagement

- Do not push to `main` or change repository settings without being asked. Work on a branch and open a pull request.
- Make small commits with clear messages. Never commit secrets, tokens or the WordPress export with personal data.
- Do not add paid services, trackers, cookies or heavy dependencies. Prefer what is already in `package.json`.
- Plain, direct English in all copy. No filler, no exaggerated claims.

## Definition of done

`npm run build` and `npm run check:links` pass; axe is clean at three widths; the home page shows the Microsoft
credentials band above the fold on desktop; a new post written in `/admin/` appears on the site, in the feed and in
the sitemap after the deploy; the PR description lists what changed, what was verified and what needs Sohan's decision.

## Standing goals

- One place: posts, case studies, community log and credentials all come from this repository. Do not add a second tool.
- Phone-friendly: new content must be creatable from `/admin/` or the private *Post idea* issue form (in the FusionContentStudio repository, never in this public one) on a phone.
- MVP path: keep `/community/` accurate and verifiable. Case studies need written client and employer permission.
- Free only: no paid services.

## Next pass (edit this list, then run the prompt again)

- [ ] Move the WordPress.com posts (needs the export file)
- [ ] Add a "Start here" page with the three best posts
- [ ] Add a custom domain if one is bought later (`public/CNAME`, update `site` in `astro.config.mjs`)
