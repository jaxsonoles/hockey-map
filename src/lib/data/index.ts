import "server-only";
import type { DataProvider } from "./provider";
import { MockProvider } from "./mock-provider";

let provider: DataProvider | null = null;

/**
 * Server-side accessor for the active data source. When the Elite Prospects
 * key arrives, branch on process.env.DATA_SOURCE === "eliteprospects" here.
 */
export function getDataProvider(): DataProvider {
  provider ??= new MockProvider();
  return provider;
}

export type { DataProvider } from "./provider";
