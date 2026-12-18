// `specs site` — the workspace design-system site as shipped software.
//
//   specs site init               scaffold the host, once
//   specs site                    = publish, all concerns
//   specs site publish [concern]  rewrite generated content, routes, and nav
//   specs site dev                serve it with the workspace watching
//   specs site build              static output at site/dist/
//
// Free and unobfuscated: nothing here imports entitlement machinery, and the
// CLI takes on no Astro, React, or Playwright dependency — init writes a
// package.json declaring them and the customer installs in their workspace.
import { Command } from 'commander';
import { resolveWorkspace } from '../config/workspace.js';
import { init } from '../site/init.js';
import { publish } from '../site/publish.js';
import { warnIfOwned } from '../site/owner.js';
import { dev } from '../site/dev.js';
import { build } from '../site/build.js';
import { concernNames } from '../site/concerns/registry.js';
import { ERROR_CODES } from '../utilities/errorCodes.js';

interface SharedOptions {
  config?: string;
}

async function runPublish(concern: string | undefined, options: SharedOptions): Promise<void> {
  try {
    const ws = resolveWorkspace(options.config);
    // The owner's own publish-on-change children are exempt via the env the
    // owner sets; a manual publish under a live owner warns and proceeds.
    warnIfOwned(ws.root, 'specs site publish');

    if (!ws.scaffolded) {
      console.error('No site host in this workspace — nothing to publish into.');
      console.error('');
      console.error('  1. specs site init          scaffold the host');
      console.error('  2. cd site && npm install   install the site dependencies (the only install)');
      console.error('  3. specs site               generate what the site shows');
      process.exit(ERROR_CODES.GENERAL_ERROR);
    }

    const result = await publish(ws, concern);

    let anyChange = false;
    for (const [name, counts] of Object.entries(result.concerns)) {
      if (counts.changed === 0 && counts.removed === 0) continue;
      anyChange = true;
      const removed = counts.removed > 0 ? `, ${counts.removed} removed` : '';
      console.log(`  ${name}: ${counts.written} files (${counts.changed} changed${removed})`);
    }
    if (!anyChange) {
      console.log('✓ Site content is current — nothing changed.');
    } else {
      console.log(`✓ Published → site/content/ (${result.stories} stories indexed)`);
    }

    if (result.overrides.length > 0) {
      console.log('');
      console.log('  Overrides in effect (yours, never rewritten):');
      for (const override of result.overrides) console.log(`    ${override}`);
      if (result.divergedOverrides.length > 0) {
        console.log('  Data beneath these overrides changed this run — check they still read it:');
        for (const override of result.divergedOverrides) console.log(`    ${override}`);
      }
    }

    process.exit(ERROR_CODES.SUCCESS);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exit(message.startsWith('unknown concern') ? ERROR_CODES.INVALID_ARGS : ERROR_CODES.GENERAL_ERROR);
  }
}

const InitCommand = new Command('init')
  .description('Scaffold the site host: package.json, astro.config.mjs, the shell — once')
  .option('--force', 'Rewrite host config even if it exists (never touches content-overrides/)', false)
  // No default: absence means "resolve it" — the declaration in
  // conventions/site.yaml, else the existing scaffold's port, else 6006.
  // A default here is what made a --force move a workspace off its own address.
  .option('--port <port>', 'Dev-server port (default: conventions/site.yaml host.port, else the existing scaffold, else 6006)')
  .option('--config <path>', 'Path to a config/ directory or legacy specs.config.yaml')
  .action((options: SharedOptions & { force: boolean; port?: string }) => {
    try {
      const ws = resolveWorkspace(options.config);
      const result = init(ws, { force: options.force, port: options.port });

      console.log('✓ Site host scaffolded:');
      for (const file of result.written) console.log(`    ${file}`);
      console.log('');
      if (result.portSource === 'declared') {
        console.log(`  Port ${result.port}, from conventions/site.yaml (host.port).`);
        console.log('');
      }
      if (result.staleInstall.length > 0) {
        console.log('  ⚠ site/package.json changed, but the existing install no longer matches it:');
        for (const line of result.staleInstall) console.log(`      ${line}`);
        console.log('  The server will not start until you reinstall. The old lockfile pins');
        console.log('  packages the new host no longer declares, so clear both first:');
        console.log('    cd site && rm -rf node_modules package-lock.json && npm install');
        console.log('');
      }
      console.log('  Next (needs Node 20.19+ — check with `node --version`):');
      console.log('    cd site && npm install   # installs the site dependencies in your workspace — we never ship them');
      console.log(`    cd .. && specs run       # builds everything and serves it — http://localhost:${result.port}`);
      process.exit(ERROR_CODES.SUCCESS);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error: ${message}`);
      process.exit(ERROR_CODES.GENERAL_ERROR);
    }
  });

const DevCommand = new Command('dev')
  .description('Run the site with the whole workspace watching — transforms re-emit on spec changes, pages republish on config and asset changes. Fetch, generate, and render stay yours')
  .option('--config <path>', 'Path to a config/ directory or legacy specs.config.yaml')
  .action(async (options: SharedOptions) => {
    try {
      const ws = resolveWorkspace(options.config);
      await dev(ws);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error: ${message}`);
      process.exit(ERROR_CODES.GENERAL_ERROR);
    }
  });

const BuildCommand = new Command('build')
  .description('Publish, then build the static site to site/dist/ with the data mounts copied in')
  .option('--config <path>', 'Path to a config/ directory or legacy specs.config.yaml')
  .action(async (options: SharedOptions) => {
    try {
      const ws = resolveWorkspace(options.config);
      const code = await build(ws);
      if (code === 0) console.log('✓ Built → site/dist/');
      process.exit(code === 0 ? ERROR_CODES.SUCCESS : ERROR_CODES.GENERAL_ERROR);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Error: ${message}`);
      process.exit(ERROR_CODES.GENERAL_ERROR);
    }
  });

const PublishCommand = new Command('publish')
  .description(`Rewrite generated site content. Concerns: ${concernNames().join(', ')} — omit to publish all`)
  .argument('[concern]', 'One concern to rebuild (default: all)')
  .option('--config <path>', 'Path to a config/ directory or legacy specs.config.yaml')
  .action(async (concern: string | undefined, options: SharedOptions) => {
    await runPublish(concern, options);
  });

export const Site = new Command('site')
  .description('Scaffold and publish the workspace design-system site — init writes the host, publish writes what it shows')
  .option('--config <path>', 'Path to a config/ directory or legacy specs.config.yaml')
  .addCommand(InitCommand)
  .addCommand(DevCommand)
  .addCommand(BuildCommand)
  .addCommand(PublishCommand)
  .action(async (options: SharedOptions) => {
    // Bare `specs site` = publish all concerns.
    await runPublish(undefined, options);
  });
