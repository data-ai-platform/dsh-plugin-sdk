# dsh-plugin-sdk

Shared build-time code for the Data AI Platform analysis plugins in DeepSeek Harness.

Each consumer pins an archive of a reviewed Git commit as a dev dependency and bundles the modules into its own host and client files. There is no extra DSH plugin to install or keep enabled. Publishing a new SDK tag does not change installed plugins. Consumers must rebuild and release to adopt a new version.

## Integration

- Import `createPluginUpdates` from `@data-ai-platform/dsh-plugin-sdk/client`. Supply the package name, build version, translated release history, display hook, product label and icon URL. Bundle TSX using the automatic JSX runtime and use the host's React instance.
- Call `registerHome(ctx)` during client registration and register `startUpdates` as a disposable context effect. Mount Preferences in settings and Version in report UI. Call useAnalysisView with the analysis activity flag.
- Wire `maintenance` and `guardUpdates` from the host entry to the plugin's maintenance handler and busy lifecycle. Keep the host name bound to the package. Account and report APIs stay in the consumer.
- Import locale helpers from the i18n entry. Release notes are arrays of version, level (routine, feature or important) and text keyed by locale with English fallback.

## Behavior

The conversation.hero.options slot elects one renderer per window. Disabling the owner hands the slot to the next registered package. Keep the v1 registry contract compatible across plugin releases. The shared scheduler and update queue are separate from per-package preferences and version checks. Market operations recheck the installation source and target before requesting an update. Local builds can show release notes but cannot install over themselves. Desktop updates can require a restart.

Run `npm test` on Node 22 or newer. Before shipping consumers, verify individual packages, simultaneous updates, owner disposal, restored operations and local installations on an isolated desktop profile.

## Local development and releases

Use sibling checkouts of this SDK and the eight active consumers. Run the following from the SDK root with Node 24, npm, tar, zip and unzip. Target one of `us-stock-analysis`, `crypto-analysis`, `global-llm-usage-ranking`, `video-generator`, `html-report`, `data-dashboard`, `visual-data-report`, `semantic-layer` or `all`.

| Command | Effect |
| --- | --- |
| `npm run fleet -- status` | Inspect current plugin versions and SDK pins. |
| `npm run fleet -- plan all` | Compare the pinned revision with static imports and reexports. Unresolved modules and missing history require review. |
| `npm run fleet -- local all` | Link this checkout, refresh lockfiles and sync the release checker and CI workflow. Use only for development. |
| `npm test` | Run SDK tests including isolated release fixtures. |
| `npm run fleet -- candidate video-generator` | Run consumer tests, build, pack, check the ZIP and write a SHA-256 record in dist. |
| `npm run fleet -- sync all <sha>` | Pin the clean SDK checkout at a public main or tagged SHA. Refresh the integrity lock and generated files. |
| `npm run fleet -- pr video-generator <sha>` | In clean, up-to-date consumer clones, test a dependency branch, push and open a PR using the configured GitHub account. Repeat for other targets after reviewing the pilot. |
| `npm run fleet -- verify all` | Verify the existing local artifacts before installing them. |
| `npm run fleet -- preflight all` | Reject local SDK references, duplicate versions and versions below a published stable release. |
| `npm run fleet -- stage all --confirm-stage` | Submit the verified tarballs to npm for review. Requires npm 11.15 or later. Use only with release approval. |
| `npm run fleet -- audit all` | After npm approval and GitHub Release, compare registry latest, package bytes, both GitHub links and both Market indexes. |

For first adoption, commit the SDK, publish its Git revision and use sync on the plugin branches carrying the integration. Update each release version, installer filename, documentation and translated release notes together. Review all diffs. The PR command is for subsequent SDK-only upgrades. It expects the consumer to already contain the candidate script. Run from fresh main clones and set GH_BIN when gh is outside PATH. If a test fails inspect the retained branch before retrying.

After switching to a remote pin, rebuild candidates once and rerun desktop acceptance. Use the exact verified tarballs for npm and GitHub. Attach both the versioned and unversioned TGZ and the Mac ZIP to the GitHub release tagged with the consumer version. A successful stage still needs owner approval. Recheck each plugin separately after an interrupted submission. Complete the rollout with a fresh desktop install and an upgrade of the previous version. Hosted CI only runs tests and uploads artifacts.

## Long-running tasks

Supply a local transport function to createPluginUpdates when the plugin uses a different endpoint. It accepts a maintenance payload and resolves to the same shape as maintenance(name). Use usePluginView for active views and register a host guard with ctx.effect. Use createActivity().during for in-flight requests. Hold a bounded lease when a remote task outlives the view and release it on a terminal status. Leases stay in host memory and expire without polling. They are scoped to the current host lifetime. Tokens, account flows and business requests stay in the consumer.

## Report adapters

Semantic Layer builds the SDK from `scripts/build.mjs` and `scripts/client-source.js`. Keep both generated files (`client.js` and `src/update-host.js`) in sync. For a single checkout, select an explicit target. The inventory and plan commands report missing entry files in pending adapters. Changes to the fleet configuration require a test of the release selection.

The HTML consumer uses tsdown with external DSH modules and React. Run `npm run fleet -- candidate html-report` after syncing the SDK. Its type checks and tests use development dependencies and a temporary test home. Review both tracked lib files when adopting an SDK commit. Local SDK pins fail publishing checks. Never publish the SDK as a DSH plugin.
