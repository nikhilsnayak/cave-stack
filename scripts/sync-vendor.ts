import { execFileSync } from 'node:child_process';
import console from 'node:console';
import { existsSync } from 'node:fs';
import process from 'node:process';

type Vendor = {
  readonly repository: string;
  readonly prefix: string;
} & (
  | { readonly commit: string }
  | { readonly dependency: string; readonly releaseTag: (version: string) => string }
);

const vendors = {
  effect: {
    repository: 'https://github.com/Effect-TS/effect.git',
    dependency: 'effect',
    releaseTag: (version) => `effect@${version}`,
    prefix: 'vendor/effect',
  },
  ui: {
    repository: 'https://github.com/Effect-TS/ui.git',
    commit: '9a74c8278e18ceea2ef0aa153d1b78fb69a8694a',
    prefix: 'vendor/effect-ui',
  },
} satisfies Record<string, Vendor>;

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function vendorRef(vendor: Vendor) {
  if ('commit' in vendor) {
    return vendor.commit;
  }

  const { dependency, releaseTag } = vendor;
  const version = execFileSync('pnpm', ['config', 'get', `catalog.${dependency}`], {
    encoding: 'utf8',
  }).trim();
  if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(version)) {
    throw new Error(`Pin ${dependency} to an exact release in the pnpm workspace catalog.`);
  }

  return `refs/tags/${releaseTag(version)}`;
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

  console.log(`Fetching ${repository} at ${ref} for ${prefix}...`);
  execFileSync('git', ['fetch', '--depth=1', '--no-tags', '--progress', repository, ref], {
    stdio: 'inherit',
  });
  const commit = git('rev-parse', '--verify', 'FETCH_HEAD^{commit}');
  if (exists && previous === commit) {
    console.log(`${prefix} is already at ${ref} (${commit}).`);
    return;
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

  for (const [, vendor] of selected) {
    syncVendor(vendor, vendorRef(vendor));
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
