export function guardUpdates(busy: () => boolean): () => void;
export function maintenance(
  name: string,
  root?: string,
): (input: object) => Promise<object>;
export function createActivity(now?: () => number): {
  hold(id: string, ms: number): void;
  release(id: string): boolean;
  busy(): boolean;
  during<T>(fn: () => Promise<T>): Promise<T>;
};
