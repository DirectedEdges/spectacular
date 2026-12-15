// Ordered concern registry — the order is the nav's reading order.
import type { Concern } from './types.js';
import { home } from './home/index.js';
import { foundations } from './foundations/index.js';
import { analysis } from './analysis/index.js';
import { components } from './components/index.js';
import { testing } from './testing/index.js';
import { versions } from './versions/index.js';

export const registry: Concern[] = [home, foundations, analysis, components, testing, versions];

export function concernNames(): string[] {
  return registry.map((c) => c.name);
}
