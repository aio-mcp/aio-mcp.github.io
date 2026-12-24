/**
 * Deterministic collection helpers shared by the catalogue builder.
 */

import { compareText, type CatalogueDependency } from "../../src/domain/catalogue/contract";

/** Trims, removes empty entries, de-duplicates and code-unit sorts strings. */
export function uniqueSortedStrings(values: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const value of values) {
    const trimmed = value.trim();
    if (trimmed.length > 0) unique.add(trimmed);
  }
  return [...unique].sort(compareText);
}

/** Sorts dependencies by identifier, version and optional flag. */
export function sortDependencies(
  dependencies: readonly CatalogueDependency[],
): CatalogueDependency[] {
  return [...dependencies].sort(
    (left, right) =>
      compareText(left.id, right.id) ||
      compareText(left.version, right.version) ||
      Number(left.optional) - Number(right.optional),
  );
}
