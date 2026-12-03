/**
 * The §9 rule catalogue, read from SPECIFICATION.md.
 *
 * The Rules section on a style key page used to be a hardcoded trio applied to
 * every page, so a rule binding one key never reached that key's page — DSPEC-85
 * and DSPEC-86 bind `typography` and the typography page cited neither (specs#979).
 * These pages are generated from the schema; their rules come from the document
 * that owns them.
 *
 * A rule reaches a key's page one of two ways: it is **universal**, holding for
 * every style property, or it **names the key in backticks**. Backticking is the
 * convention the catalogue already follows for the handful of rules that bind one
 * property, and it is what makes the match deterministic — a bare word would pull
 * in every rule that mentions typography in passing.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pkg } from './paths.mjs';

/** Rules that hold for every style property, cited on every style key page. */
const UNIVERSAL = new Set(['DSPEC-44', 'DSPEC-45']);

/** Rules cited only where the page reports keys resolved jointly with it. */
const JOINTLY = new Set(['DSPEC-47']);

const CATALOGUE = (() => {
  const text = readFileSync(join(pkg, 'SPECIFICATION.md'), 'utf8');
  const rows = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^\|\s*(DSPEC-\d+)\s*\|\s*(.+?)\s*\|\s*([a-z]+)\s*\|\s*(.+?)\s*\|\s*$/);
    if (m) rows.push({ id: m[1], rule: m[2], class: m[3], source: m[4] });
  }
  return rows;
})();

/** `key` appears in a rule's text as a backticked identifier. */
const names = (rule, key) => rule.includes(`\`${key}\``);

/**
 * The catalogue rows a style key's page cites, in catalogue order.
 *
 * @param key the style key the page documents, e.g. `typography`
 * @param jointly whether the page reports keys resolved jointly with this one
 */
export function rulesFor(key, jointly) {
  return CATALOGUE.filter(
    (r) => UNIVERSAL.has(r.id) || (jointly && JOINTLY.has(r.id)) || names(r.rule, key)
  );
}

/** One markdown table row, linking the id to the catalogue. */
export function ruleRow(r) {
  return `| [${r.id}](/schema/specification/#9-rule-catalogue) | ${r.rule} |`;
}
