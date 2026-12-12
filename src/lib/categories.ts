// Post categories. Keep in step with the `category` options in public/admin/config.yml.
export const categories = [
  "Power Apps",
  "Power Automate",
  "Power BI",
  "Dataverse",
  "D365 F&O",
  "Fabric",
  "Copilot Studio and AI",
  "Architecture",
  "Career",
  "General",
] as const;
export type Category = (typeof categories)[number];

export const categorySlug = (c: string) =>
  c.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
