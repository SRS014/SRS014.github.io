# Managing the site yourself

Everything below is done at **srs014.github.io/admin/** (sign in with your GitHub token).
When you press **Save**, the site rebuilds itself and is live in about two minutes. No code, no rebuild by hand.

| I want to… | Where in /admin/ |
|---|---|
| Add a new certification | Site content → Certifications → Active certifications → Add. The resume page and the PDF update by themselves (the PDF about 3 minutes later). |
| Add a course certificate (e.g. a training programme) | Site content → Certifications → Other certificates |
| Record a session, talk, podcast or event | Community log → New. Add the poster in "Poster or screenshot". |
| Publish a blog post | Posts → New. Leave "Draft" on until it's ready. |
| Add a case study | Case studies → New |
| Change "Working on now" on the home page | Site content → Working on now |
| Update the community card (members, join links) | Site content → Community I run |
| Change the resume or experience | Site content → Resume and experience |

## Tips
- Dates: write them like **24 December 2026**.
- Certification link: on Microsoft Learn open Profile → Credentials → the certification → **Share** → copy the link.
- Expired certifications move to "Previously held" on their own (the site rebuilds daily).
- Your phone number is never stored on the site. For a job application, run
  `node scripts/make-resume.mjs Sohanur-Rahman-Sohan-Resume.pdf --private` on your PC.
