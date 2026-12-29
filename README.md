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
