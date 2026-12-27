# UC7 build results

Built 26 Dec 2026 (Asia/Dhaka; GitHub shows 25 Dec UTC). Dev environment: Northlift Trial, a standard 30-day trial. Its URL is kept out of this repo and is a GitHub secret in the template repo.

Template repo: https://github.com/SRS014/power-platform-alm-template (public).

## Runs

| Run | Workflow | Branch | Result | Duration (GitHub) |
| --- | --- | --- | --- | --- |
| [51855469611](https://github.com/SRS014/power-platform-alm-template/actions/runs/51855469611) | Who am I #1 | main | Failed: "A configuration issue is preventing authentication" | 34 s |
| [51855943579](https://github.com/SRS014/power-platform-alm-template/actions/runs/51855943579) | Who am I #2 | main | Success | 1 m 19 s |
| [51856193803](https://github.com/SRS014/power-platform-alm-template/actions/runs/51856193803) | Export and unpack #1 | main | Success, opened PR #6 | 1 m 47 s |
| [51856731179](https://github.com/SRS014/power-platform-alm-template/actions/runs/51856731179) | Export and unpack #2 | main | Success, opened PR #7 | 1 m 10 s |
| [51857048381](https://github.com/SRS014/power-platform-alm-template/actions/runs/51857048381) | Export and unpack #3 | fix/export-both | Success, opened PR #9 | 2 m 1 s |

## Step by step

1. **App registration and whoAmI: pass (second attempt).** `pac admin create-service-principal` made the app registration, the client secret and a System Administrator application user in dev. Run 1 failed because the value I saved as `PP_CLIENT_SECRET` had picked up the next line of the command output (the expiry line). I fixed the parsing, checked the secret locally with `pac auth create` (then deleted that profile), updated the GitHub secret, and run 2 passed. The public log shows only the friendly name "Northlift Trial"; a search of the log for a `crm*.dynamics.com` address found nothing.
2. **Public repo and secrets: pass.** Four secrets set: `PP_APP_ID`, `PP_TENANT_ID`, `PP_CLIENT_SECRET`, `PP_DEV_URL`. `PP_TARGET_URL` is unset, as no target exists. Workflow permissions: write, with pull request creation allowed. Actions pinned to commit SHAs; Dependabot on.
3. **Export and review: pass.** PR #6 holds 71 files, 7,698 lines of unpacked XML (entities, forms, views, relationships, four security roles, the app module and site map). A scan of the diff found no environment URL, no environment ID and no email address. The publisher email in Solution.xml is empty.
4. **Pack managed and import into target: not run (no target environment); the pack half ran locally.**
   - `pac admin create --type Developer` failed: "New Developer environments must be Managed Environments". pac has no switch to make it managed, and managed environments need premium licences. The tenant allows one trial per user, and Northlift Trial is it.
   - Local `pac solution pack --packagetype Managed` on the folder from export 2: **failed**, "Solution package type did not match requested type". The template exported unmanaged only. Microsoft Learn (SolutionPackager tool) says the tool "can't convert one type to another".
   - Fix in template PR #8 (open, not merged): export unmanaged and managed, unpack with `solution-type: Both`. Export 3 ran from that branch. Managed pack then **passed** (zip 30,065 bytes, `<Managed>1</Managed>`), and an unmanaged pack from the same folder also passed (`<Managed>0</Managed>`). Log: [pack-managed.log](pack-managed.log).
   - The import step never ran.
5. **Change one column, export again, read the diff: pass.** [change-column.mjs](../build/change-column.mjs) raised `srs_title` MaxLength on `srs_serviceorder` from 200 to 250 through the Web API and published the table ([change-column.log](change-column.log)). Export 2 versus export 1: one file, two lines changed, `MaxLength` 200 to 250 and `Length` 400 to 500 ([export1-vs-export2.diff](export1-vs-export2.diff)). In these files Length is always twice MaxLength, so it moved too. The column stays at 250 in dev.

## Notes

- GitHub shows a warning on every run: actions/checkout v4 targets Node.js 20, which is deprecated, and runs on Node.js 24 instead. Dependabot has open PRs (#1 to #5) moving the Power Platform actions from 1.9.3 to 1.10.0. Neither was merged here.
- PRs #6, #7 and #9 in the template repo stay open as evidence, and so does the fix, PR #8. Nothing was merged, so template main holds no `solution/` folder yet and still has the unmanaged-only export.
- Merge order when ready: #8, then #9 (both types). Merging #6 or #7 would fail at the pack step. Any merge to main starts pack-deploy, which fails at the import while `PP_TARGET_URL` is unset.
- Template main has no branch protection.
- Screens and video: [capture-log.json](capture-log.json), taken with a fresh browser profile that is signed out of GitHub, so no account details show.
