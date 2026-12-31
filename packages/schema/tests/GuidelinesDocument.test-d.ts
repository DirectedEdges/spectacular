/**
 * Type-level tests for the guidelines document (ADR-118).
 * These files are intentionally never executed — they are compiled with tsc
 * to assert that the type shape is correct.
 */
import type {
  FoundationGuidelinesDocument,
  GuidelineCheck,
  GuidelineEntry,
  GuidelineReference,
  GuidelinesCheckKind,
  GuidelinesConcern,
  GuidelinesDocument,
  GuidelinesMeta,
  GuidelinesStatus,
  ObligationLevel,
} from '../types/index.js';

/** A prohibition whose remedy is a thing, so it points rather than describes. */
const pointed: GuidelineEntry = {
  statement: 'Use a badge for a value that changes while on screen.',
  level: 'must-not',
  alternatives: [{ to: 'liveRegion' }],
};

/** A prohibition whose remedy is a rule, which no pointer can hold. */
const prose: GuidelineEntry = {
  statement: 'Style any property from a DE Palette ramp step.',
  level: 'must-not',
  instead: 'Style from the semantic token that aliases the ramp step.',
};

/** RFC 2119's fifth level, which DSDS 0.25.1 does not carry. */
const permission: GuidelineEntry = {
  statement: 'Use the three inverse tokens together on a dark surface.',
  level: 'may',
};

/**
 * The tool half and the human half as two checks, which is what the one
 * `assisted` label could never say (ADR-136).
 */
const verified: GuidelineEntry = {
  statement: 'Set accessibilityLabel on a badge whose slot holds no text child.',
  level: 'must',
  instead: 'Give the badge a text child, if the design permits one.',
  refines: { to: 'components/guidelines.yaml#accessibility' },
  evidence: [{ href: 'https://www.w3.org/WAI/WCAG22/Understanding/non-text-content' }],
  checks: [
    { kind: 'programmatic', href: 'https://github.com/acme/ds/blob/main/a11y.test.tsx' },
    { kind: 'manual', note: 'Slots filled with a non-text child the test cannot classify.' },
  ],
};

const meta: GuidelinesMeta = {
  concern: 'color',
  status: 'proposed',
  updated: '2026-11-06',
  sources: ['analysis/foundations.yaml'],
};

/**
 * A foundation's rules are about how values are applied across the catalogue —
 * not about what any one token is for, which no document kind carries yet. Its
 * section keys are the foundation concerns, a different vocabulary from the
 * component one (ADR-118, amended).
 */
const foundation: FoundationGuidelinesDocument = {
  meta,
  color: [prose, permission],
  elevation: [{ statement: 'Assemble an elevation shadow inline from the four shadow tokens.', level: 'must' }],
  // In both vocabularies, so valid at either scope.
  motion: [{ statement: 'Respect prefers-reduced-motion.', level: 'must' }],
};

// @ts-expect-error — `styles` is a component concern; a foundation document has no such key.
const foundationWithComponentKey: FoundationGuidelinesDocument = { styles: [prose] };

// @ts-expect-error — and the reverse: `color` is a foundation concern.
const componentWithFoundationKey: GuidelinesDocument = { color: [prose] };

const component: GuidelinesDocument = {
  meta: { concern: 'badge', status: 'ratified' },
  accessibility: [verified],
  slotComposition: [pointed],
};

/** A document carrying only a header is valid. */
const headerOnly: GuidelinesDocument = { meta: { status: 'ratified' } };

const levels: ObligationLevel[] = ['must', 'should', 'should-not', 'must-not', 'may'];
const concern: GuidelinesConcern = 'overrides';
const verification: GuidelinesCheckKind = 'generative';
const status: GuidelinesStatus = 'deprecated';
const reference: GuidelineReference = { to: 'DE Color/Alert/Error/Background' };

/** A review that names what guides it rather than what runs it. */
const guidedReview: GuidelineCheck = { kind: 'manual', to: 'docs/review-checklist.md#badges' };

// @ts-expect-error — `assisted` was one word for two checks, and is gone (ADR-136).
const assisted: GuidelinesCheckKind = 'assisted';

// @ts-expect-error — and so is `automated`; a check says which kind of code runs it.
const automated: GuidelinesCheckKind = 'automated';

// @ts-expect-error — a check that does not say how it works is the field authors skip.
const kindless: GuidelineCheck = { to: 'react/src/components/Badge/a11y.test.tsx' };

// @ts-expect-error — the entry-scope label is gone; verification lives on each check.
const labelled: GuidelineEntry = { statement: 'x', level: 'must', checkedBy: 'manual' };

// @ts-expect-error — `never` is the authored word; the level set is RFC 2119's.
const never: ObligationLevel = 'never';

// @ts-expect-error — `warn` is a caution, not an obligation, and has no level.
const warn: ObligationLevel = 'warn';

// @ts-expect-error — `avoid` restates `should-not` in a word RFC 2119 already fixed.
const avoid: ObligationLevel = 'avoid';

// @ts-expect-error — a guideline carries an obligation, so `level` is required.
const unlevelled: GuidelineEntry = { statement: 'Keep a badge label short.' };

// @ts-expect-error — `intent` is the supplemental entry's field; a guideline states a rule.
const wrongField: GuidelineEntry = { intent: 'Keep a badge label short.', level: 'should' };

// @ts-expect-error — guidelines carry no `schemaGap`; the overlay-only gate is the other document's.
const gated: GuidelineEntry = { statement: 'x', level: 'must', schemaGap: { path: 'a', need: 'b' } };

// @ts-expect-error — a per-token table is not a guidelines section; a rules document holds rules.
const tokenTable: GuidelinesDocument = { useWhen: [{ $token: 'a', $description: 'b' }] };

// @ts-expect-error — and neither is the off-limits table.
const dontTable: GuidelinesDocument = { dontUseWhen: [{ $token: 'a', $description: 'b' }] };

export {
  foundation,
  foundationWithComponentKey,
  componentWithFoundationKey,
  component,
  headerOnly,
  levels,
  concern,
  verification,
  status,
  reference,
  guidedReview,
  assisted,
  automated,
  kindless,
  labelled,
  never,
  warn,
  avoid,
  unlevelled,
  wrongField,
  gated,
  tokenTable,
  dontTable,
};
