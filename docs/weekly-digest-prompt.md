# Weekly digest and LinkedIn pack prompt

> Cadence: bi-weekly (the 1st and 15th of each month). Each edition covers the 14 days since the last one and skips anything already in an earlier `weekly-packs/*/picks.json`. Set `period`, `hashtags` and `weekLabel` in picks.json.

Runs every Monday as a scheduled task, or paste it into Claude by hand. Output is drafts only. Nothing is posted.

> Research what changed in the last 7 days in Power Platform, Power Apps (including code apps), Power BI, Copilot Studio
> agents, Dynamics 365 and Microsoft Fabric, using only official Microsoft sources (the Power Platform blog, the Power
> Platform Developer Blog, the Dynamics 365 blog, Fabric updates, Microsoft Learn "what's new").
>
> 1. **Digest.** Fill `src/content/digests/digest-template.md` as `YYYY-MM-DD-week.md` with `draft: true`. Every claim
>    links to its official source. Do not state dates, prices or licensing unless the source does. Separate
>    "announced" from "generally available".
> 2. **Top five.** Pick the five items that matter most to a Power Platform developer and solution architect. Write each
>    as a title (90 characters max) and a "why it matters" line (230 max), in plain first person, no filler.
> 3. **Pack.** Save the picks as `weekly-packs/YYYY-MM-DD/picks.json` (`weekLabel`, `intro` under 220 characters,
>    `items[]` with `title`, `why`, `source`, `url`) and run
>    `node scripts/make-weekly-carousel.mjs weekly-packs/YYYY-MM-DD/picks.json weekly-packs/YYYY-MM-DD`.
>    That writes `carousel.pdf` and `post.txt`.
> 4. Open a pull request with all of it. Do not merge, publish, or post to LinkedIn.
>
> Send me the PDF, post.txt and first-comment.txt (the links go in the first comment) and notify me. I review, change it into my own words, upload the PDF to LinkedIn
> and paste the post myself.

## Writing style (applies to the digest, the picks, the slides and the post)

The reader should get the point in five seconds and never feel a machine wrote it.

- Say the news in plain words first: what changed, then why it matters to someone building on Power Platform.
- Short sentences. One idea each. Everyday words. If a ten-year-old Power Apps maker could not follow the first line, rewrite it.
- Write like Sohan talking to a colleague: first person, specific, a little opinion when the source supports it ("worth testing before you tell the client").
- Banned: filler openers ("In today's fast-paced world", "Exciting news"), stock words (leverage, seamless, unlock, game-changer, robust, delve, landscape), a dash in every sentence, three-part lists for rhythm, and ending every point with a neat moral.
- Vary sentence length. Allow one plain, slightly rough sentence. Never invent a number, date, quote or feature.
- Name the product exactly as Microsoft does, and say "announced" or "generally available" only as the source does.
- Before saving, read each item aloud in your head. If it sounds like a press release, rewrite it.
