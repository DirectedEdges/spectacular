// The concern interface `specs site publish` iterates. A concern builds the
// files for its own folder under content/; a page file additionally declares
// the route that shows it, and publish turns those declarations into the
// src/pages/ tree and the nav manifest — no concern writes a route itself.
import type { Workspace } from '../../config/workspace.js';

/** Where a page sits in the generated navigation. */
export interface NavPlacement {
  /**
   * Which nav list the page joins:
   *  - `foundations` — the Foundations section's left nav
   *  - `components`  — the Components section's left nav, above the component list
   *  - `versions`    — the Versions section's left nav, one entry per release
   */
  area: 'foundations' | 'components' | 'versions';
  label: string;
}

/** A component (or composition) page's identity in the component list. */
export interface ComponentPlacement {
  kind: 'component' | 'composition';
  /** Spec folder key. */
  specKey: string;
  /** What the nav shows — the spec's own title. */
  title: string;
  /** URL slug under /components/ or /compositions/. */
  slug: string;
  /** The page's tab under the component. */
  view: 'overview' | 'stories' | 'visual-tests' | 'specs';
  /** Set on a subcomponent's page: the parent component's slug. */
  parentSlug?: string;
  /** Subcomponent slug under the parent, when this is a subcomponent page. */
  subSlug?: string;
}

/** One route the published site serves. */
export interface PageRoute {
  /** URL path without leading/trailing slash; '' is the homepage. */
  urlPath: string;
  /** Document title. */
  title: string;
  nav?: NavPlacement;
  component?: ComponentPlacement;
}

/** One file a concern wants on disk, relative to content/<concern>/. */
export interface BuiltFile {
  path: string;
  content: string;
  /** Present on page modules that get a route; absent on data and lib files. */
  route?: PageRoute;
}

export interface Concern {
  name: string;
  /** Whether the workspace has the data this concern builds from. */
  detect(ws: Workspace): boolean;
  /** Build every file for this concern. Paths are relative to content/<name>/. */
  build(ws: Workspace): Promise<BuiltFile[]>;
}
