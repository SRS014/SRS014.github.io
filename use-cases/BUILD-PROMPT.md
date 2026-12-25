# Build prompt for Claude Code (run on my PC)

Paste this into Claude Code in the portfolio repo (`SRS014.github.io`), with the Power Platform tools and pac CLI available. Change only the line `CASE:`.

---

CASE: UC3

You are building one of my architecture use cases end to end. Work as independently as you can and only stop for things only I can do (sign-ins, admin consent, anything that costs money).

**Read first**
1. `use-cases/README.md` (rules and build order).
2. The case folder for CASE (its README is the design: decision note, design, build checklist, pass criteria, evidence list).
3. `src/content/case-studies/offline-site-requisition.md` and `src/content/case-studies/bill-copy-discovery-options-memo.md`: the structure and tone the case study must follow.
4. The Microsoft Learn links in the case README. Check every product claim against Learn before you write it. If Learn says preview, write preview.

**Build**
- Follow the build checklist in order. Use the fictional company and sample data in the README. Solution publisher prefix `srs`.
- Before each step, say what you're about to do in one line. After each step, run its pass check and record pass, fail or not run, with the evidence (screenshot, query output, log) saved under `public/projects/<case-slug>/` or `use-cases/<folder>/evidence/`.
- If a step fails twice, stop that step, write down what happened, and carry on with the next one that doesn't depend on it. Never fake a pass. Never bypass a sign-in or a security prompt.
- Never spend money. If a step needs a paid licence or an Azure subscription, mark it "not run: paid" and move on.
- Export the solution to `use-cases/<folder>/solution/` (unpacked) at the end.

**Write**
- A case study at `src/content/case-studies/<case-slug>.md`, `kind: personal`, `draft: true`, following my 13-part format through these sections: The problem · Who it's for · What was built · Architecture · How it works · Key decisions (options compared, recommendation, the one condition that changes it) · Test results (only what was run) · What it should be worth (labelled as expected, not measured) · Limits (include everything not run or not verified) · What I'd improve · Tools used · Planning something similar?
- A blog post at `src/content/posts/<slug>.md`, `draft: true`, using the title, hook and three-point outline in the case README.
- `content-packs/<case>/linkedin-post.txt` and `first-comment.txt`.
- An architecture diagram as SVG, and a short silent demo video (MP4 + poster + VTT captions) made from real screen captures only, if the build produced screens.
- Plain, human wording. Short sentences. No hype. No numbers I didn't measure.

**Finish**
- `npm run build` and `npm run check:links` must pass.
- Commit on a branch `uc/<case>` with `git -c user.name=Sohan -c user.email=srs014@users.noreply.github.com`, push, open a pull request. Don't merge.
- Update the status row in `use-cases/README.md`.
- End with a short report: what passed, what failed, what wasn't run, and anything only I can do.
