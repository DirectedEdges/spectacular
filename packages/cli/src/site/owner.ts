// Workspace ownership for long-running commands (specs#1155).
//
// `specs run` and `specs site dev` hold the workspace: they watch its files
// and re-emit on every save. Two owners race each other's output, and a
// narrow emit command run under a live owner races its next save — so the
// owner records itself in a workspace pidfile (the bridge's own pattern),
// duplicates refuse to start, and narrow commands warn once, naming the
// owner and the habit that avoids the race.
import net from 'node:net';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'fs';
import { join } from 'path';

export interface OwnerRecord {
  pid: number;
  command: string;
}

/** Env var the owner sets for its own children, so they never warn about their parent. */
export const OWNER_PID_ENV = 'SPECS_OWNER_PID';

function ownerFile(workspaceRoot: string): string {
  return join(workspaceRoot, '.specs-owner.json');
}

/** True if a process with this pid is currently alive. */
function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** The live owner of this workspace, or null. A stale record is cleaned up. */
export function liveOwner(workspaceRoot: string): OwnerRecord | null {
  const file = ownerFile(workspaceRoot);
  if (!existsSync(file)) return null;
  let record: OwnerRecord | null = null;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as OwnerRecord;
    if (Number.isInteger(parsed.pid) && parsed.pid > 0) record = parsed;
  } catch {
    // An unreadable record is a stale record.
  }
  if (record && isAlive(record.pid)) return record;
  try { unlinkSync(file); } catch { /* already gone */ }
  return null;
}

/**
 * Claim the workspace for this process, or throw naming the live owner.
 * The claim is released on normal exit; signal handlers stay the caller's,
 * since the caller owns the children that must die with it.
 */
export function claimOwner(workspaceRoot: string, command: string): void {
  const owner = liveOwner(workspaceRoot);
  if (owner && owner.pid !== process.pid) {
    throw new Error(
      `${owner.command} (pid ${owner.pid}) is already watching this workspace — one owner at a time.\n` +
      `Stop it first, or if it is gone, delete ${ownerFile(workspaceRoot)}.`,
    );
  }
  writeFileSync(ownerFile(workspaceRoot), JSON.stringify({ pid: process.pid, command }), 'utf8');
  process.env[OWNER_PID_ENV] = String(process.pid);
  process.on('exit', () => releaseOwner(workspaceRoot));
}

/** Release this process's claim. A different owner's record is left alone. */
export function releaseOwner(workspaceRoot: string): void {
  const file = ownerFile(workspaceRoot);
  if (!existsSync(file)) return;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as OwnerRecord;
    if (parsed.pid === process.pid) unlinkSync(file);
  } catch {
    // Unreadable — leave it for liveOwner's stale cleanup.
  }
}

/**
 * One warning when a narrow command runs under a live owner. The command still
 * runs — a wedged owner or a deliberate one-shot stays possible — but the
 * message carries the habit that avoids the race, at the moment of the
 * mistake. The owner's own children are exempt via OWNER_PID_ENV.
 */
export function warnIfOwned(workspaceRoot: string, label: string): void {
  const owner = liveOwner(workspaceRoot);
  if (!owner) return;
  if (process.env[OWNER_PID_ENV] === String(owner.pid)) return;
  console.warn(
    `[${label}] ${owner.command} (pid ${owner.pid}) is watching this workspace and re-emits on every save — ` +
    `prefer saving the file over re-running this, or the two can race.`,
  );
}

/** Fail loudly when the site's port is already taken — never a silent fallback. */
export function assertPortFree(port: number, label: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', (error: NodeJS.ErrnoException) => {
      probe.close();
      if (error.code === 'EADDRINUSE') {
        reject(new Error(
          `[${label}] port ${port} is already in use — another site server is likely running. ` +
          `Stop it first; nothing was started.`,
        ));
      } else {
        reject(error);
      }
    });
    probe.once('listening', () => probe.close(() => resolve()));
    probe.listen(port, '127.0.0.1');
  });
}
