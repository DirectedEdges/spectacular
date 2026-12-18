// `specs site build` — a publishable static site at site/dist/.
//
// Publish first, so the build sees current content; then the customer's own
// `astro build`, whose mounts integration (astro.config.mjs) copies the
// workspace directories the pages read at runtime — specs/, assets/*, the
// visual-testing state — into dist/, making the output self-contained. Where
// dist/ goes afterward is the workspace owner's business.
import { spawn } from 'node:child_process';
import type { Workspace } from '../config/workspace.js';
import { publish } from './publish.js';

export async function build(ws: Workspace): Promise<number> {
  if (!ws.scaffolded) {
    throw new Error(
      'No site host here yet. Run `specs site init`, then the one install it prints, then `specs site build`.',
    );
  }
  await publish(ws);

  return await new Promise<number>((resolve) => {
    const child = spawn('npm', ['run', 'build'], {
      cwd: ws.siteDir,
      stdio: 'inherit',
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}
