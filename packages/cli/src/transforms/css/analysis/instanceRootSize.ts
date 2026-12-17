// Which axes a composed instance sizes itself on.
//
// HUG on an instance means "the component's natural size", and a component states
// its own size in its own stylesheet. The parent cannot restate that as
// `fit-content` without destroying it: the parent's rule carries a doubled class
// so it outranks the target's own, and an element that paints with a mask has no
// DOM content for `fit-content` to measure — a breadcrumb separator came out 0×0
// with its glyph correct and its colour correct.
//
// So an instance whose target root declares a dimension needs nothing said about
// that axis. This is deliberately narrower than suppressing `fit-content` for
// every instance, which regressed a promoted text element into filling its row:
// a promoted element declares no size of its own, so it still gets the
// declaration.
import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';

/**
 * What the target's own root declares, for the questions a host cannot answer
 * from its own record of the instance.
 *
 * The host records an instance's sizing and position — facts about where the
 * box sits in *this* layout. How the box lays its own children out is the
 * target's business and appears nowhere in the host's spec, so a host revealing
 * a hidden instance has to read it from here or guess. Guessing `block` turned
 * a composed error message from a row into a stack: the reveal rule carries the
 * variant's qualifiers and outranks the target's own `display: flex` three
 * times over.
 */
export interface InstanceRootSize {
  width: boolean;
  height: boolean;
  /** The target root's `layoutMode`, where it declares one. */
  layoutMode?: string | null;
}

export const NO_ROOT_SIZE: InstanceRootSize = { width: false, height: false };

/**
 * Resolve which axes a referenced component pins on its own root, by the
 * reference an element's `instanceOf` carries.
 */
export type InstanceRootSizeResolver = (instanceOf: string) => InstanceRootSize;

/** A resolver that answers nothing — for a run with no component specs to read. */
export const NO_INSTANCE_ROOT_SIZE: InstanceRootSizeResolver = () => NO_ROOT_SIZE;

/** Whether a root's declarations pin each axis, and how it lays out. */
export function rootSizeOf(rootStyles: Record<string, unknown> | undefined): InstanceRootSize {
  const styles = rootStyles ?? {};
  return {
    width: styles.width !== undefined,
    height: styles.height !== undefined,
    layoutMode: styles.layoutMode as string | null | undefined,
  };
}

/**
 * A resolver reading component specs from `componentsDir`.
 *
 * Cached per component for the run, as the slot-direction read is: a composition
 * asks about the same handful of components for every element it holds.
 */
export function instanceRootSizeResolver(componentsDir: string): InstanceRootSizeResolver {
  const cache = new Map<string, InstanceRootSize>();

  return (instanceOf: string) => {
    const cached = cache.get(instanceOf);
    if (cached !== undefined) return cached;
    const size = read(componentsDir, instanceOf);
    cache.set(instanceOf, size);
    return size;
  };
}

/** The spec folder for a reference, tolerating a different casing (DirectedEdges/specs#424). */
function folderFor(componentsDir: string, referenced: string): string | undefined {
  let entries: string[];
  try {
    entries = fs.readdirSync(componentsDir);
  } catch {
    return undefined;
  }
  if (entries.includes(referenced)) return referenced;
  const wanted = referenced.toLowerCase();
  return entries.find(entry => entry.toLowerCase() === wanted);
}

function read(componentsDir: string, instanceOf: string): InstanceRootSize {
  const folder = folderFor(componentsDir, instanceOf);
  if (!folder) return NO_ROOT_SIZE;
  let variantsYaml: Record<string, unknown>;
  try {
    variantsYaml = yaml.parse(
      fs.readFileSync(path.join(componentsDir, folder, 'variants.yaml'), 'utf-8'),
    ) as Record<string, unknown>;
  } catch {
    return NO_ROOT_SIZE;
  }
  const elements = (((variantsYaml?.default ?? {}) as Record<string, unknown>).elements ?? {}) as Record<
    string,
    Record<string, unknown>
  >;
  return rootSizeOf(elements.root?.styles as Record<string, unknown> | undefined);
}
