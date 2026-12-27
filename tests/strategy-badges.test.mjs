import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {strategyBadgeFor} from "../resources/strategies/badges.js";
import {generatePatternCatalog} from "../resources/strategy.js";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, "..");
const strategyPath = path.join(repoRoot, "resources/strategy.js");
const strategiesDir = path.join(repoRoot, "resources/strategies");

const nonDeckSources = [
  "scaffold",
  "scaffold-target",
  "pattern",
  "confidence",
  "spaced-review",
  "prereq-boost",
];

function extractIds(source, helperName) {
  const regex = new RegExp(`${helperName}\\(\\s*"([^"]+)"`, "g");
  return [...new Set([...source.matchAll(regex)].map(match => match[1]))].sort();
}

function assertValidBadge(badge, expectedId) {
  assert.ok(badge, `Expected badge for ${expectedId}`);
  assert.equal(badge.id, expectedId);
  assert.ok(Array.isArray(badge.label) && badge.label.length === 2, `Expected [en, zh] label for ${expectedId}`);
  for (const text of badge.label) {
    assert.equal(typeof text, "string");
    assert.ok(text.trim().length > 0, `Expected non-empty label for ${expectedId}`);
  }
  assert.equal(typeof badge.logo, "string");
  assert.ok(badge.logo.endsWith(".svg"), `Expected .svg logo URL for ${expectedId}`);
  assert.ok(fs.existsSync(fileURLToPath(badge.logo)), `Missing SVG file for ${expectedId}: ${badge.logo}`);
}

test("strategyBadgeFor returns null for empty, deck, and unknown questions", () => {
  assert.equal(strategyBadgeFor(null), null);
  assert.equal(strategyBadgeFor(undefined), null);
  assert.equal(strategyBadgeFor({source: "deck"}), null);
  assert.equal(strategyBadgeFor({source: "unknown"}), null);
});

test("strategyBadgeFor maps all non-deck sources to valid bilingual badges", () => {
  for (const source of nonDeckSources) {
    const badge = strategyBadgeFor({source});
    assertValidBadge(badge, source);
  }
});

test("strategyBadgeFor falls back to source badge for unknown strategy or pattern IDs", () => {
  const scaffoldFallback = strategyBadgeFor({source: "scaffold"});
  const unknownStrategy = strategyBadgeFor({
    source: "scaffold",
    scaffoldMeta: {strategyId: "UNKNOWN_STRATEGY"},
  });
  assert.equal(unknownStrategy.id, "UNKNOWN_STRATEGY");
  assert.equal(unknownStrategy.logo, scaffoldFallback.logo);
  assert.deepEqual(unknownStrategy.label, scaffoldFallback.label);

  const patternFallback = strategyBadgeFor({source: "pattern"});
  const unknownPattern = strategyBadgeFor({
    source: "pattern",
    patternMeta: {patternId: "UNKNOWN_PATTERN"},
  });
  assert.equal(unknownPattern.id, "UNKNOWN_PATTERN");
  assert.equal(unknownPattern.logo, patternFallback.logo);
  assert.deepEqual(unknownPattern.label, patternFallback.label);
});

test("every strategy and pattern ID in strategy.js has an explicit badge mapping", () => {
  const strategySource = fs.readFileSync(strategyPath, "utf8");
  const candidateIds = extractIds(strategySource, "pushCandidate");
  const patternIds = extractIds(strategySource, "pushPattern");

  assert.equal(candidateIds.length, 34);
  assert.equal(patternIds.length, 13);

  for (const id of candidateIds) {
    const badge = strategyBadgeFor({source: "unknown", scaffoldMeta: {strategyId: id}});
    assertValidBadge(badge, id);
  }

  for (const id of patternIds) {
    const badge = strategyBadgeFor({source: "unknown", patternMeta: {patternId: id}});
    assertValidBadge(badge, id);
  }

  const catalog = generatePatternCatalog({maximum: 18, operation: "mixed"});
  assert.ok(catalog.length > 0);
  for (const entry of catalog) {
    const badge = strategyBadgeFor({source: "pattern", patternMeta: {patternId: entry.id}});
    assertValidBadge(badge, entry.id);
  }
});

test("all referenced strategy SVGs are valid and no unused SVGs remain on disk", () => {
  const strategySource = fs.readFileSync(strategyPath, "utf8");
  const candidateIds = extractIds(strategySource, "pushCandidate");
  const patternIds = extractIds(strategySource, "pushPattern");

  const referencedFiles = new Set();
  for (const source of nonDeckSources) {
    referencedFiles.add(path.basename(fileURLToPath(strategyBadgeFor({source}).logo)));
  }
  for (const id of candidateIds) {
    referencedFiles.add(path.basename(fileURLToPath(strategyBadgeFor({source: "unknown", scaffoldMeta: {strategyId: id}}).logo)));
  }
  for (const id of patternIds) {
    referencedFiles.add(path.basename(fileURLToPath(strategyBadgeFor({source: "unknown", patternMeta: {patternId: id}}).logo)));
  }

  for (const file of referencedFiles) {
    const fullPath = path.join(strategiesDir, file);
    assert.ok(fs.existsSync(fullPath), `Missing referenced SVG: ${file}`);
    const content = fs.readFileSync(fullPath, "utf8").trim();
    assert.ok(content.startsWith("<svg"), `Expected ${file} to start with <svg`);
    assert.ok(content.endsWith("</svg>"), `Expected ${file} to end with </svg>`);
  }

  const diskSvgs = fs.readdirSync(strategiesDir).filter(file => file.endsWith(".svg")).sort();
  assert.deepEqual(diskSvgs, [...referencedFiles].sort());
});
