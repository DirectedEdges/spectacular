// Template access. Templates are inert text files the CLI never imports —
// init and publish read them from disk and write parameterized copies into
// the customer's workspace.
import crypto from 'node:crypto';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * The releases the scaffold was built and tested against. Substituted into
 * the scaffolded package.json; the customer installs them in their own
 * workspace — the CLI never ships or vendors the site's dependencies.
 */
export const ASTRO_VERSION = '5.1.1';
export const ASTRO_REACT_VERSION = '4.1.2';
/**
 * `@storybook/react` survives as a type-only devDependency: the emitted story
 * trees are valid CSF — a product feature, a customer can point their own
 * Storybook at them — and their `Meta`/`StoryObj` imports must still
 * typecheck inside the site's tsconfig.
 */
export const STORYBOOK_VERSION = '10.6.1';

/**
 * Where the template files live. The published package carries them at
 * dist/site-templates/ (the build copies them beside the bundle); running
 * from a repo checkout finds them in src/.
 *
 * The source directory is tried FIRST, because its existence is what
 * distinguishes a checkout from an install — a published package has no src/.
 * In a checkout both directories exist, and only src/ is current: `npm run
 * build` copies the templates into dist/, but the watcher that development
 * actually runs only re-bundles the program. Preferring dist/ there served a
 * new template from a directory that had never heard of it, so adding a page
 * failed with ENOENT on a file plainly present in the tree.
 */
export function templatesDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(here, '..', 'src', 'site', 'templates'),
    path.join(here, 'site-templates'),
    path.join(here, '..', 'site-templates'),
    path.join(here, 'templates'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  throw new Error(`site templates not found — looked in:\n  ${candidates.join('\n  ')}`);
}

export function readTemplate(relPath: string): string {
  return fs.readFileSync(path.join(templatesDir(), relPath), 'utf-8');
}

/** Replace every `{{KEY}}` with its value. Unknown placeholders are an error. */
export function renderTemplate(template: string, vars: Record<string, string>): string {
  const rendered = template.replace(/\{\{([A-Z_]+)\}\}/g, (_, key: string) => {
    if (!(key in vars)) throw new Error(`template placeholder {{${key}}} has no value`);
    return vars[key];
  });
  return rendered;
}

/**
 * Whether a scaffolded host predates the installed CLI's templates. Null when there is no
 * stamp to compare, which is a host this CLI never scaffolded rather than a stale one.
 *
 * Shared by publish, which announces it, and the authoring digest, which reports it —
 * the port answering says nothing about the host behind it.
 */
export function hostIsStale(siteDir: string): boolean | null {
  const stampPath = path.join(siteDir, 'scaffold.json');
  if (!fs.existsSync(stampPath)) return null;
  try {
    const stamp = JSON.parse(fs.readFileSync(stampPath, 'utf-8')) as { templates?: string };
    if (!stamp.templates) return null;
    return stamp.templates !== templatesHash();
  } catch {
    return null;
  }
}

/**
 * One hash over every template this CLI ships. Stamped into the scaffold at
 * init and compared at publish, so a host left behind by a CLI upgrade is
 * *announced* rather than silently stale — publish still never touches it;
 * upgrading stays the customer's explicit `init --force`.
 */
export function templatesHash(): string {
  const dir = templatesDir();
  const hash = crypto.createHash('sha256');
  const walk = (d: string): void => {
    for (const entry of fs.readdirSync(d).sort()) {
      const full = path.join(d, entry);
      if (fs.statSync(full).isDirectory()) walk(full);
      else {
        hash.update(path.relative(dir, full));
        hash.update(fs.readFileSync(full));
      }
    }
  };
  walk(dir);
  return hash.digest('hex').slice(0, 16);
}
