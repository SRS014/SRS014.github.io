# Sohan — personal portfolio

Static portfolio for **Sohanur Rahman Sohan**, Power Platform Developer & Solution Builder.
Built with [Astro](https://astro.build) (MIT), styled with the Fusion Sky brand tokens, hosted free on
GitHub Pages. No server, no tracking, no cookies.

## Run it locally

Needs Node.js 20 or later (tested with 24).

```
npm install          # once
npm run dev          # live preview at http://localhost:4321
npm run build        # build the static site into dist/
npm run preview      # serve dist/ at http://localhost:4321
npm run check:links  # after a build: fails if any internal link or image is broken
```

## Edit the content

**Most day-to-day content is edited at `/admin/`** (certifications, sessions and events, posts, case studies,
"Working on now", the community card, the resume). See [docs/managing-the-site.md](docs/managing-the-site.md).
Those editors write to `src/data/*.json` and `src/content/`. The rest lives in **`src/data/profile.ts`**:

| What | Where in `profile.ts` |
|---|---|
| Name, designation, tagline, positioning, email, links | `site` |
| About text, "What I build" cards, skills | `about` |
| Education, honours | `education`, `honors` |
| Projects (currently **placeholders**) | `projects` |
| Older WordPress posts (links only) | `writing` (remove an entry once the post is moved to Markdown) |
| New blog posts | `src/content/posts/*.md`, or the editor at `/admin/` (see "Write a post") |
| Printable resume summary | `resumeSummary` |

Rules that keep the site trustworthy:
- Never add a phone number or home address.
- Certifications come from the Microsoft Learn transcript. When one expires, move it to `certifications.previous`
  (never leave it in `active`); renewals just update `expires`.
- The headline designation is "Power Platform Developer & Solution Builder".
- Replace a placeholder project only with a real one: problem, what you built, tools, outcome, and a client
  name only if you may share it. Set `placeholder: false` and fill the fields.

Pages are in `src/pages/` (one file per page). The layout, header and footer are in `src/layouts/Base.astro`,
and the styles are in `src/styles/global.css`. Colours come only from `src/styles/tokens.css`, which is a copy of
`NewBrandAssets/tokens/tokens.css`. Copy it again if the brand tokens change.

## One place for everything

| I want to... | Where | From a phone? |
|---|---|---|
| Write or edit a blog post, case study or community entry | `/admin/` (the editor) | Yes, in the phone browser |
| Save an idea for later (private) | New issue > *Post idea* in the private **FusionContentStudio** repository, in the GitHub mobile app | Yes |
| Turn an idea into a researched, checked post, one-page and LinkedIn caption | Fusion Content Studio on the PC: `/fusion-idea`, `/fusion-approve`, then `/fusion-publish` | No, it runs on the PC |
| Update certifications, experience, projects, contact details | `src/data/profile.ts` (VS Code + Claude Code) | Not yet |
| See the numbers for the Microsoft MVP path | `/community/` (posts count automatically) | Yes |
| Post a short build note, log what I'm studying, write the weekly digest | `/admin/`: Build notes, Learning log, Weekly digests | Yes |
| See what changed in Power Platform and AI this week | `/updates/` (official Microsoft feeds, refreshed daily) | Yes |
| Write a case study | `/admin/` > Case studies (the editor pre-fills problem, architecture, outcome, what I'd do differently) | Yes |
| Keep the GitHub profile current | Automatic: the profile repo reads `/site.json` every day | n/a |

Hosting stays on GitHub Pages (free, one repository, one deploy). Vercel or Netlify can be pointed at the same
repository later without changing anything, but they add a second platform to manage and are not needed.

## From a Fusion Content Studio package to a site post

```
node scripts/import-fusion.mjs <FusionContentStudio>/content/<id>/final/blog.md --linkedin <...>/final/linkedin.txt
```

This writes a **draft** post (source markers and Fusion callouts converted) and a `linkedin-ready.txt` with the real
post address. Review the draft in `/admin/`, switch Draft off, and the site publishes. Then paste the LinkedIn text.
The `/fusion-publish` skill in the Fusion plugin runs this for you.

## Case studies and the community log

- **Case studies** (`/admin/` > Case studies) appear under Projects. A client's name shows only when *Client agreed to be
  named* is on; the build fails if a name is entered without it. Get your employer's and the client's written OK before
  publishing, and never include confidential data, screenshots or names.
- **Community log** (`/admin/` > Community log) records talks, videos, open source, forum answers, events and mentoring,
  each with a public link. Site posts are counted automatically. `/community/` shows the last 12 months and by year,
  which is what an MVP nomination asks you to evidence. Check the current criteria on the Microsoft MVP site.

## Write a post

Posts are Markdown files in `src/content/posts/`, with a fixed set of fields: title, summary, publish date, category,
tags, series, cover image and description, featured, draft, LinkedIn link and body. The site builds the post page, the
Writing list, category pages, the RSS feed (`/rss.xml`), the sitemap and the social-share tags from them.

**In the browser (like WordPress):** open https://srs014.github.io/admin/ and choose *Sign in with GitHub*
(use *Sign in with token* and paste a fine-grained personal access token with **Contents: read and write** on this
repository). Click *New Post*, fill in the fields, switch **Draft** off and save. That commits the file, and GitHub Pages
publishes it in about two minutes. New posts start as drafts, so nothing goes live by accident.

**In VS Code:** copy `src/content/posts/post-template.md`, rename it, fill in the front matter, write, set `draft: false`,
commit and push. `npm run dev` shows drafts for preview; a normal build hides them.

After publishing, paste the post's LinkedIn link into the post's `linkedinUrl` field.

## Move the WordPress.com blog here

1. WordPress.com: *Tools > Export > Export all content*, and download the `.xml` file.
2. `node scripts/import-wordpress.mjs path/to/export.xml --images`
   creates one draft Markdown file per published post and downloads its images into `public/images/posts/`.
3. Review each file, fix the summary and category if needed, set `draft: false`, and delete the matching entry from
   `writing` in `src/data/profile.ts` (the importer records `originalUrl`, which already hides it from the list).
4. Publish one last post on WordPress.com pointing readers to https://srs014.github.io/writing/.

## Credentials stay honest automatically

`src/lib/credentials.ts` compares each certification's `expires` date with the build date and moves anything past it to
"Previously held". The deploy workflow also rebuilds every Monday, so the site corrects itself without an edit.
Remember to update "Valid until" in /admin/ (Site content → Certifications) when you renew.

## Images, social preview and resume PDF

- Photo: `public/images/sohan-320/640.webp|jpg` (from the 1000 px square photo).
- Personal mark (the circuit S, `scripts/brand/sohan-mark*.svg`): site header, favicons, app icons and the social
  preview image. The Fusion rings (`public/images/symbol.svg`) stay the mark for The Fusion Platform.
- Rebuild favicons, app icons, `public/og-image.png` and the `brand-kit/` folder: `node scripts/make-brand-assets.mjs`
- Rebuild the resume PDF from `src/data/resume.json`: `node scripts/make-resume.mjs public/resume.pdf`
  (add `--private` and another path for the application copy with your phone number, which is read from the git-ignored
  `resume.private.json`; never commit either one).

## Quality checks

`scripts/qa_pages.py` (Python + Playwright, Edge channel) screenshots every page at 360, 768 and 1280 px into
`screenshots/`, checks for horizontal scrolling, and runs axe-core (WCAG 2.2 AA) on each page. It writes
`screenshots/qa-report.md`.

## Deploy (GitHub Pages)

The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.

1. Create the repository **`SRS014.github.io`** on GitHub. That gives the address https://srs014.github.io.
   With any other repository name, set `base: "/<repo-name>"` in `astro.config.mjs`.
2. Pushing a workflow file needs the `workflow` scope: `gh auth refresh -h github.com -s workflow`.
3. `git remote add origin https://github.com/SRS014/SRS014.github.io.git` and `git push -u origin main`.
4. In the repository: **Settings → Pages → Source: GitHub Actions**. The site is live after the first run.

To update the site later: edit `src/data/profile.ts`, run `npm run build` and `npm run check:links`, commit, and
push. GitHub Pages redeploys automatically.

## Licences

- Fonts: Manrope and Inter, SIL Open Font License 1.1 (`public/fonts/*-OFL.txt`).
- The LinkedIn In logo is LinkedIn's official artwork, used only to link to the profile.
- Microsoft certification badges (`public/images/badges/`) are Microsoft's official artwork, unaltered, shown only for
  credentials earned, with a trademark footnote on the page. Each certification's `level` in `profile.ts` picks its badge;
  expired ones always show the Exam badge.
- Code dependencies: Astro and @astrojs/sitemap (MIT); axe-core (MPL-2.0, development only).
