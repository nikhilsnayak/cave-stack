import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { existsSync } from 'node:fs';
import process from 'node:process';

type Vendor = {
  readonly repository: string;
  readonly prefix: string;
  readonly releaseTag: (version: string) => string;
} & ({ readonly catalogDependency: string } | { readonly pinnedVersion: string });

const vendors = {
  effect: {
    repository: 'https://github.com/Effect-TS/effect.git',
    catalogDependency: 'effect',
    releaseTag: (version) => `effect@${version}`,
    prefix: 'vendor/effect',
  },
} satisfies Record<string, Vendor>;

const exactRelease = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/;

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function releaseVersion(name: string, vendor: Vendor) {
  if ('pinnedVersion' in vendor) {
    if (!exactRelease.test(vendor.pinnedVersion)) {
      throw new Error(`Pin ${name} to an exact release in scripts/sync-vendor.ts.`);
    }
    return vendor.pinnedVersion;
  }

  const version = execFileSync('pnpm', ['config', 'get', `catalog.${vendor.catalogDependency}`], {
    encoding: 'utf8',
  }).trim();
  if (!exactRelease.test(version)) {
    throw new Error(
      `Pin ${vendor.catalogDependency} to an exact release in the pnpm workspace catalog.`,
    );
  }
  return version;
}

function remoteReleaseCommit(repository: string, ref: string) {
  const peeledRef = `${ref}^{}`;
  const shaByRef = new Map(
    git('ls-remote', repository, ref, peeledRef)
      .split('\n')
      .flatMap((line) => {
        const [sha, name] = line.split('\t');
        return sha && name ? [[name, sha] as const] : [];
      }),
  );
  const commit = shaByRef.get(peeledRef) ?? shaByRef.get(ref);
  if (!commit) {
    throw new Error(`${repository} has no ${ref}.`);
  }
  return commit;
}

function isInOwnHistory(commit: string) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', commit, 'HEAD'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function syncVendor({ repository, prefix }: Vendor, ref: string) {
  const exists = existsSync(prefix);
  const split = () => {
    const message = git(
      'log',
      '-1',
      '--format=%B',
      '--extended-regexp',
      `--grep=^git-subtree-dir: ${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
      'HEAD',
    );
    return /^git-subtree-split: ([0-9a-f]{40})$/m.exec(message)?.[1];
  };
  const previous = split();
  if (exists && !previous) {
    throw new Error(`${prefix} exists without git subtree metadata.`);
  }

  const commit = remoteReleaseCommit(repository, ref);
  if (exists && previous === commit) {
    console.log(`${prefix} is already at ${ref} (${commit}).`);
    return;
  }

  console.log(`Fetching ${repository} at ${ref} for ${prefix}...`);
  execFileSync('git', ['fetch', '--depth=1', '--no-tags', '--progress', repository, ref], {
    stdio: 'inherit',
  });
  git('rev-parse', '--verify', `${commit}^{commit}`);
  if (isInOwnHistory(commit)) {
    throw new Error(`${commit} is in this repository's history, not ${repository} at ${ref}.`);
  }

  const modes = git('ls-tree', '-r', '--format=%(objectmode)', commit);
  if (modes.split('\n').includes('160000')) {
    throw new Error(
      `${ref} contains a submodule. The reference tree must contain regular Git content.`,
    );
  }

  execFileSync(
    'git',
    ['subtree', exists ? 'merge' : 'add', `--prefix=${prefix}`, commit, '--squash'],
    {
      stdio: 'inherit',
    },
  );
  if (split() !== commit) {
    throw new Error(`Expected ${prefix} to record subtree split ${commit}.`);
  }
  console.log(`Synced ${prefix} to ${ref} (${commit}).`);
}

function main() {
  const entries = Object.entries(vendors);
  const names = entries.map(([name]) => name);
  const usage = `Usage: pnpm run vendor:sync <${[...names, 'all'].join('|')}>`;
  const [requested, ...extra] = process.argv.slice(2);
  if (requested === '--help' || requested === '-h') {
    console.log(usage);
    return;
  }
  const selected = requested === 'all' ? entries : entries.filter(([name]) => name === requested);
  if (extra.length || selected.length === 0) {
    throw new Error(usage);
  }

  process.chdir(git('rev-parse', '--show-toplevel'));
  git('rev-parse', '--verify', 'HEAD');
  if (git('status', '--porcelain')) {
    throw new Error('Commit or stash your changes before syncing vendored sources.');
  }

  for (const [name, vendor] of selected) {
    syncVendor(vendor, `refs/tags/${vendor.releaseTag(releaseVersion(name, vendor))}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
