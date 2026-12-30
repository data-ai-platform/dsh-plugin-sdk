import type { ComponentType } from "react";
export function updateLocale(code?: string): string;
type Language = { lang: string };
export function createPluginUpdates(options: {
  name: string;
  version: string;
  history: Array<{
    version: string;
    level: string;
    text: Record<string, string>;
  }>;
  label: string;
  icon: string;
  transport?: (data: unknown) => Promise<unknown>;
  useDisplay?: (
    meta: { uiLang: string },
    key: string,
    supplied?: Language,
  ) => Language;
}): {
  registerHome(ctx: { slots: unknown }): void;
  startUpdates(): () => void;
  Preferences: ComponentType<{
    t: Language;
    Account?: ComponentType<{ t: Language }>;
  }>;
  Version: ComponentType<{ t: Language; settings?: boolean }>;
  useAnalysisView(working?: boolean): void;
  usePluginView(working?: boolean): void;
};
