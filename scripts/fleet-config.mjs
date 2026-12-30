// Pending adapters are visible to inventory/impact checks only. Never rewrite
// release scripts or stage a package until it explicitly joins the fleet.
const active = [
  "us-stock-analysis",
  "crypto-analysis",
  "global-llm-usage-ranking",
  "video-generator",
  "html-report",
];
export const fleet = Object.fromEntries(
  [...active, "visual-data-report", "data-dashboard", "semantic-layer"].map(
    (slug) => {
      const flat = slug === "semantic-layer";
      const report = [
        "html-report",
        "visual-data-report",
        "data-dashboard",
      ].includes(slug);
      return [
        slug,
        {
          name: (flat ? "dsh-" : "dsh-ai-") + slug,
          enabled: active.includes(slug),
          entries: flat
            ? ["index.js", "client.js"]
            : report
              ? ["src/index.ts", "src/client/index.tsx"]
              : ["src/index.ts", "src/client.tsx"],
          build: flat ? "native" : report ? "tsdown" : "candidate",
        },
      ];
    },
  ),
);
