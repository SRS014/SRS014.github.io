# Managing the site yourself

Everything below is done at **srs014.github.io/admin/**. Sign in with your GitHub token.
When you press **Save**, the site rebuilds itself and the change is live in about two minutes. There's no code to write and nothing to rebuild by hand.

## What to do where

| I want to… | Where in /admin/ | What else updates by itself |
|---|---|---|
| Add a new certification | Site content → Certifications → Active certifications → Add | Certifications page, home page count, resume page, and the resume PDF (about 3 minutes later) |
| Add a course certificate (e.g. a training programme) | Site content → Certifications → Other certificates | Certifications page and resume |
| Publish a case study | Case studies → New (see below) | Projects page, home page count, and the home page if you tick "Show on the home page" |
| Publish a blog post | Posts → New. Leave "Draft" on until it's ready | Writing page, home page "Latest writing", RSS feed |
| Record a session, talk, podcast or event | Community log → New. Add the poster in "Poster or screenshot" | Community page, home page "Latest community session" and count |
| Change "Working on now" on the home page | Site content → Working on now | — |
| Update the community card (members, join links) | Site content → Community I run | — |
| Change a job, skill, education or the summary | Site content → Resume and experience | Experience page, resume page and resume PDF |

## Adding a case study, step by step

1. **Case studies → New.**
2. Fill in **Title**, **Type** (Personal reference build or Client work), **Summary** (one or two sentences), **Publish date** and **My role**.
3. **Tools:** add one line per tool, for example "Dataverse", "Power Automate".
4. **Outcomes:** add two or three. Each has a **Value** (a number you measured, like "3 of 4" or "51 s → 12.6 s") and **What it measures**. The first one shows on the home page card, so put your strongest result first.
5. **Cover image:** upload a 1200 x 630 PNG or JPG, or a diagram. Fill in **Cover image description** (what it shows).
6. **Demo video (optional):** open it and upload the MP4 (under about 20 MB), a poster image and a captions file (.vtt).
7. **Story:** the headings are already there. Write under each one. To add a screenshot anywhere in the story, click the **image button** in the toolbar and upload it.
8. **Show on the home page:** tick it for your best work. Keep it to three.
9. Untick **Draft** when it's ready, and **Save**.

Everything you upload goes into `public/projects/uploads/`, so you never need to type a file path.

## Before you publish
- Fictional company and sample data only for personal builds. No employer or client names, data or screenshots.
- Only numbers you measured. Anything you didn't test goes under **Limits**.
- Never "Solution Architect" or "Team Lead" as your title, and never a phone number or home address.

## Tips
- Dates: write them like **24 December 2026**.
- Certification link: on Microsoft Learn open Profile → Credentials → the certification → **Share** → copy the link.
- Expired certifications move to "Previously held" by themselves (the site rebuilds daily).
- An SVG diagram works as a cover: the site makes a PNG copy for LinkedIn previews when it rebuilds.
- Your phone number is never stored on the site. For a job application, run
  `node scripts/make-resume.mjs Sohanur-Rahman-Sohan-Resume.pdf --private` on your PC.
