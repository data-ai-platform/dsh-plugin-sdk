// Pending adapters are visible to inventory/impact checks only. Never rewrite
// release scripts or stage a package until it explicitly joins the fleet.
const active = [
  "us-stock-analysis",
  "crypto-analysis",
  "global-llm-usage-ranking",
  "video-generator",
  "html-report",
  "data-dashboard",
  "visual-data-report",
  "semantic-layer",
];
export const fleet = Object.fromEntries(
  active.map(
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
            ? ["src/index.js", "scripts/client-source.js", "scripts/build.mjs"]
            : report
              ? ["src/index.ts", "src/client/index.tsx"]
              : ["src/index.ts", "src/client.tsx"],
          build: flat ? "esbuild" : report ? "tsdown" : "candidate",
        },
      ];
    },
  ),
);
