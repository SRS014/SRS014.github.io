// Minimal Dataverse Web API client for the use-case builds.
// Device-code sign-in; the token cache lives OUTSIDE the repo (~/.srs-dataverse/msal-cache.json,
// or DATAVERSE_MSAL_CACHE). Retries throttling and customization-lock errors.
//
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com node <script>.mjs
import { PublicClientApplication } from "@azure/msal-node";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

// Microsoft's sample public client for Dataverse developer tooling.
const CLIENT_ID = process.env.DATAVERSE_CLIENT_ID ?? "51f81489-12ee-4a9e-aaae-a2591f45987d";
const CACHE_FILE = process.env.DATAVERSE_MSAL_CACHE ?? join(homedir(), ".srs-dataverse", "msal-cache.json");

export function environmentUrl() {
  const arg = process.argv.find((a) => a.startsWith("--url="))?.slice(6);
  const url = (arg ?? process.env.DATAVERSE_URL ?? "").trim().replace(/\/+$/, "");
  if (!/^https:\/\/[a-z0-9-]+\.crm[0-9]*\.dynamics\.com$/i.test(url)) {
    throw new Error("Set DATAVERSE_URL=https://yourorg.crm.dynamics.com (or pass --url=...).");
  }
  return url;
}

const cachePlugin = {
  async beforeCacheAccess(ctx) {
    if (existsSync(CACHE_FILE)) ctx.tokenCache.deserialize(readFileSync(CACHE_FILE, "utf8"));
  },
  async afterCacheAccess(ctx) {
    if (!ctx.cacheHasChanged) return;
    // Owner-only permissions (mode applies on creation, so tighten an existing file first).
    mkdirSync(dirname(CACHE_FILE), { recursive: true, mode: 0o700 });
    if (existsSync(CACHE_FILE)) chmodSync(CACHE_FILE, 0o600);
    writeFileSync(CACHE_FILE, ctx.tokenCache.serialize(), { mode: 0o600 });
  },
};

export async function acquireToken(resource) {
  const pca = new PublicClientApplication({
    auth: { clientId: CLIENT_ID, authority: "https://login.microsoftonline.com/organizations" },
    cache: { cachePlugin },
  });
  const scopes = [`${resource}/.default`];
  const [account] = await pca.getTokenCache().getAllAccounts();
  if (account) {
    try {
      return (await pca.acquireTokenSilent({ account, scopes })).accessToken;
    } catch {}
  }
  if (process.env.NO_INTERACTIVE) throw new Error("not run: needs sign-in (no cached token)");
  const result = await pca.acquireTokenByDeviceCode({ scopes, deviceCodeCallback: (r) => console.log(`\n${r.message}\n`) });
  return result.accessToken;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function connect({ solution } = {}) {
  const url = environmentUrl();
  const token = await acquireToken(url);
  const base = `${url}/api/data/v9.2/`;

  async function api(method, path, body, { allow404 = false, headers = {}, raw = false } = {}) {
    for (let attempt = 1; ; attempt++) {
      const res = await fetch(path.startsWith("http") ? path : base + path, {
        signal: AbortSignal.timeout(300_000),
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "OData-MaxVersion": "4.0",
          "OData-Version": "4.0",
          Accept: "application/json",
          "Content-Type": "application/json; charset=utf-8",
          ...(solution ? { "MSCRM.SolutionUniqueName": solution } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      });
      if (res.status === 404 && allow404) return null;
      const text = await res.text();
      if (res.ok) {
        if (raw) return text;
        const entityId = res.headers.get("OData-EntityId");
        const json = text ? JSON.parse(text) : {};
        if (entityId) json["@entityId"] = entityId.match(/\(([^)]+)\)$/)?.[1];
        return json;
      }
      // Retry throttling (429) and customization-lock refusals for any method: Dataverse rejected
      // the request, so nothing was written. Retry other server errors only when the request is safe
      // to repeat: a POST that committed before a 5xx reply would create a duplicate row on retry.
      // Lock errors are matched by their wording, not the bare word "lock", which also matches
      // "block" and "blocked" in ordinary validation errors.
      const safeToRepeat = method !== "POST";
      const lockError = /\b(locked|lock on|unable to acquire|concurrent (?:operation|request)s?|another \w+ (?:is )?(?:already )?running|previous \[?\w+\]? running)\b/i.test(text);
      const retryable = res.status === 429 || lockError || (safeToRepeat && res.status >= 500);
      if (retryable && attempt < 6) {
        const wait = Number(res.headers.get("Retry-After") ?? 0) * 1000 || 3000 * attempt;
        console.warn(`  ${method} ${path.slice(0, 80)} -> ${res.status}, retrying in ${wait / 1000}s`);
        await sleep(wait);
        continue;
      }
      let message = text;
      try {
        message = JSON.parse(text).error.message;
      } catch {}
      throw new Error(`${method} ${path.slice(0, 120)} failed (${res.status}): ${message}`);
    }
  }

  return { url, api, token };
}

export const label = (text) => ({
  "@odata.type": "Microsoft.Dynamics.CRM.Label",
  LocalizedLabels: [{ "@odata.type": "Microsoft.Dynamics.CRM.LocalizedLabel", Label: text, LanguageCode: 1033 }],
});

export const required = (isRequired) => ({
  Value: isRequired ? "ApplicationRequired" : "None",
  CanBeChanged: true,
  ManagedPropertyLogicalName: "canmodifyrequirementlevelsettings",
});
