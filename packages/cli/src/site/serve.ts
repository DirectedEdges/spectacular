// Running the workspace's own site dev server.
//
// Extracted so `specs run` can serve the site too without a second copy.
// Always the customer's own install, through the scaffolded npm script (their
// port, their config). We never ship or vendor Astro.
//
// Storybook's version of this carried ~80 lines of index-recovery handling for
// its indexer's cached per-file parse failures. Astro has no such cache: a
// broken page errors in the overlay and recovers when the file is fixed, so
// serving is just serving.
import { spawn, type ChildProcess } from 'node:child_process';
import type { Workspace } from '../config/workspace.js';
import { resolveSitePort, scaffoldedPort } from './port.js';

/**
 * Start the site dev server and return the child, or null when the workspace
 * has no site host to serve.
 *
 * `label` prefixes the messages, so a person can tell which command is talking.
 */
export function serveSite(ws: Workspace, label = 'specs run'): ChildProcess | null {
  if (!ws.scaffolded) return null;

  // The scaffolded astro config carries the port the server will actually
  // listen on, so a declaration added after scaffolding disagrees with the
  // running server until `init` rewrites the config. Say so rather than
  // probing an address nothing answers at.
  const resolved = resolveSitePort(ws);
  const serving = scaffoldedPort(ws);
  if (resolved.source === 'declared' && serving !== null && serving !== resolved.port) {
    console.warn(
      `[${label}] conventions/site.yaml declares port ${resolved.port}, but the scaffolded config serves ${serving}.\n` +
        `[${label}] Run \`specs site init --force\` to move the host onto the declared port.`,
    );
  }

  const child = spawn('npm', ['run', 'dev'], {
    cwd: ws.siteDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      // Never let a spawned server block on a consent prompt.
      ASTRO_TELEMETRY_DISABLED: '1',
      // Publish-on-change (astro.config.mjs) runs the CLI that started this
      // server, not whatever `specs` is on PATH.
      SPECS_CLI_JS: process.argv[1],
    },
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.warn(`[${label}] site dev server exited (${code}) — everything else keeps running.`);
    }
  });

  const port = serving ?? resolved.port;
  if (port) console.log(`[${label}] site starting — http://localhost:${port}`);
  return child;
}
