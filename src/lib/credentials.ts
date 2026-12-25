// Single source for "what is active today". Reads src/data/certifications.json (edited in /admin/) and moves any certification whose
// expiry date has passed (as of the build) into the "previously held" list, so the site can never show
// an expired credential as current. A weekly scheduled deploy (see .github/workflows/deploy.yml) re-runs this.
import { certifications, type ExpiredCert } from "../data/profile";

export const isExpired = (expires: string | null, now = new Date()) => {
  if (!expires) return false;
  const t = Date.parse(expires);
  return !Number.isNaN(t) && t < now.getTime();
};

export function getCredentials(now = new Date()) {
  const active = certifications.active.filter((c) => !isExpired(c.expires, now));
  const lapsed: ExpiredCert[] = certifications.active
    .filter((c) => isExpired(c.expires, now))
    .map((c) => ({ name: c.name, exam: c.exam, level: c.level, issuer: c.issuer, earned: c.earned, expired: c.expires as string, url: c.url, verifier: c.verifier }));
  return {
    active,
    previous: [...lapsed, ...certifications.previous],
    expert: active.filter((c) => c.level === "Expert"),
    appliedSkills: certifications.appliedSkills,
    training: certifications.training,
    otherCredentials: certifications.otherCredentials ?? [],
  };
}

/** "Microsoft Certified: Power Platform Solution Architect Expert" -> "Power Platform Solution Architect Expert" */
export const shortName = (name: string) => name.replace(/^Microsoft( 365)? Certified: /, "");
