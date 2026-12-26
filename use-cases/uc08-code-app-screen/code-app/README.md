# Liftgear Quote Picker (code app)

UC8's code app: a React + TypeScript screen for a four-level quote API response (fictional), hosted in Power Apps.

- `src/quote/pricing.ts`: parsing and pricing as pure functions. `npm test` runs 9 unit tests.
- `src/App.tsx`: component tree and price summary views. Choosing a configuration writes `srs_quoteselection` through the generated Dataverse service in `src/generated/`.
- Made from Microsoft's Vite template (`npx degit github:microsoft/PowerAppsCodeApps/templates/vite`), with the Power Apps CLI (`@microsoft/power-apps-cli`).

To run it in your own environment: turn on code apps for the environment, run `pa app init` (it fills in `power.config.json`, where the IDs are placeholders here), `pa app add data-source --connector dataverse --table srs_quoteselection`, then `npm run build` and `pa app push`.
