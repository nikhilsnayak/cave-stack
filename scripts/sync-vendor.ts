import { NodeRuntime, NodeServices } from '@effect/platform-node';
import {
  Array,
  Console,
  Context,
  Effect,
  FileSystem,
  Layer,
  Option,
  Record,
  Schema,
  Stream,
  String,
} from 'effect';
import { Argument, Command } from 'effect/cli';
import { ChildProcess, ChildProcessSpawner } from 'effect/process';

class SyncVendorError extends Schema.TaggedError<
  SyncVendorError,
  { readonly brand: unique symbol }
>()('SyncVendorError', {
  message: Schema.String,
}) {}

interface Vendor {
  readonly repository: string;
  readonly prefix: string;
  readonly releaseTag: (version: string) => string;
  readonly dependency: string;
}

const vendors = {
  effect: {
    repository: 'https://github.com/Effect-TS/effect.git',
    dependency: 'effect',
    releaseTag: (version) => `effect@${version}`,
    prefix: 'vendor/effect',
  },
} satisfies Record.ReadonlyRecord<string, Vendor>;

type VendorName = keyof typeof vendors;

const exactRelease = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/u;

function fail(message: string) {
  return SyncVendorError.make({ message });
}

function commandFailed(command: string, args: ReadonlyArray<string>) {
  return fail(`\`${Array.join([command, ...args], ' ')}\` failed.`);
}

const succeeded = ChildProcessSpawner.ExitCode(0);

interface CommandToCapture {
  readonly command: string;
  readonly args: ReadonlyArray<string>;
  readonly cwd: string | undefined;
}

const capture = Effect.fn('capture')(function* ({ command, args, cwd }: CommandToCapture) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const handle = yield* spawner.spawn(ChildProcess.make(command, args, { cwd, stderr: 'inherit' }));
  const [output, exitCode] = yield* Effect.all(
    [handle.stdout.pipe(Stream.decodeText(), Stream.mkString), handle.exitCode],
    { concurrency: 'unbounded' },
  );
  if (exitCode !== succeeded) {
    return yield* commandFailed(command, args);
  }

  return String.trim(output);
}, Effect.scoped);

class RepoRoot extends Context.Service<RepoRoot, string>()(
  '@cave-stack/root/scripts/sync-vendor/RepoRoot',
) {
  static readonly layer = Layer.effect(
    this,
    capture({ command: 'git', args: ['rev-parse', '--show-toplevel'], cwd: undefined }),
  );
}

const output = Effect.fn('output')(function* (command: string, args: ReadonlyArray<string>) {
  const cwd = yield* RepoRoot;

  return yield* capture({ command, args, cwd });
});

interface CommandToRun {
  readonly command: string;
  readonly args: ReadonlyArray<string>;
  readonly stdio: 'inherit' | 'pipe';
}

const exitCodeOf = Effect.fn('exitCodeOf')(function* ({ command, args, stdio }: CommandToRun) {
  const cwd = yield* RepoRoot;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;

  return yield* spawner.exitCode(
    ChildProcess.make(command, args, { cwd, stdout: stdio, stderr: stdio }),
  );
});

const succeeds = Effect.fn('succeeds')(function* (command: string, args: ReadonlyArray<string>) {
  const exitCode = yield* exitCodeOf({ command, args, stdio: 'pipe' });

  return exitCode === succeeded;
});

function runShown(command: string, args: ReadonlyArray<string>) {
  return exitCodeOf({ command, args, stdio: 'inherit' }).pipe(
    Effect.filterOrFail(
      (exitCode) => exitCode === succeeded,
      () => commandFailed(command, args),
    ),
    Effect.asVoid,
  );
}

const releaseRef = Effect.fn('releaseRef')(function* (name: VendorName) {
  const { dependency, releaseTag } = vendors[name];
  const version = yield* output('pnpm', ['config', 'get', `catalog.${dependency}`]);
  if (!exactRelease.test(version)) {
    return yield* fail(`Pin ${dependency} to an exact release in the pnpm workspace catalog.`);
  }

  return `refs/tags/${releaseTag(version)}`;
});

const remoteReleaseCommit = Effect.fn('remoteReleaseCommit')(function* (
  repository: string,
  ref: string,
) {
  const peeledRef = `${ref}^{}`;
  const listing = yield* output('git', ['ls-remote', repository, ref, peeledRef]);
  const shaByRef = Record.fromEntries(
    Array.flatMap(String.split(listing, '\n'), (line) => {
      const [sha, name] = String.split(line, '\t');
      return sha !== undefined && name !== undefined ? [[name, sha] as const] : [];
    }),
  );

  return yield* Record.get(shaByRef, peeledRef).pipe(
    Option.orElse(() => Record.get(shaByRef, ref)),
    Option.match({
      onNone: () => fail(`${repository} has no ${ref}.`),
      onSome: Effect.succeed,
    }),
  );
});

const subtreeSplit = Effect.fn('subtreeSplit')(function* (prefix: string) {
  const escapedPrefix = String.replaceAll(
    prefix,
    /[.*+?^${}()|[\]\\]/gu,
    globalThis.String.raw`\$&`,
  );
  const message = yield* output('git', [
    'log',
    '-1',
    '--format=%B',
    '--extended-regexp',
    `--grep=^git-subtree-dir: ${escapedPrefix}$`,
    'HEAD',
  ]);

  return Option.fromNullishOr(
    /^git-subtree-split: (?<split>[0-9a-f]{40})$/mu.exec(message)?.groups?.split,
  );
});

const vendoredState = Effect.fn('vendoredState')(function* (prefix: string) {
  const fs = yield* FileSystem.FileSystem;
  const cwd = yield* RepoRoot;
  const exists = yield* fs.exists(`${cwd}/${prefix}`);
  const maybePreviousSplit = yield* subtreeSplit(prefix);
  if (exists && Option.isNone(maybePreviousSplit)) {
    return yield* fail(`${prefix} exists without git subtree metadata.`);
  }

  return { exists, maybePreviousSplit };
});

interface Release {
  readonly repository: string;
  readonly ref: string;
  readonly commit: string;
}

const fetchRelease = Effect.fn('fetchRelease')(function* ({ repository, ref, commit }: Release) {
  yield* runShown('git', ['fetch', '--depth=1', '--no-tags', '--progress', repository, ref]);
  yield* output('git', ['rev-parse', '--verify', `${commit}^{commit}`]);
  const isOwnCommit = yield* succeeds('git', ['merge-base', '--is-ancestor', commit, 'HEAD']);
  if (isOwnCommit) {
    return yield* fail(`${commit} is in this repository's history, not ${repository} at ${ref}.`);
  }

  const modes = yield* output('git', ['ls-tree', '-r', '--format=%(objectmode)', commit]);
  const hasSubmodule = Array.contains(String.split(modes, '\n'), '160000');

  return yield* hasSubmodule
    ? fail(`${ref} contains a submodule. The reference tree must contain regular Git content.`)
    : Effect.void;
});

interface ReleaseMerge {
  readonly prefix: string;
  readonly commit: string;
  readonly exists: boolean;
}

const mergeRelease = Effect.fn('mergeRelease')(function* ({
  prefix,
  commit,
  exists,
}: ReleaseMerge) {
  yield* runShown('git', [
    'subtree',
    exists ? 'merge' : 'add',
    `--prefix=${prefix}`,
    commit,
    '--squash',
  ]);
  const maybeRecordedSplit = yield* subtreeSplit(prefix);

  return yield* maybeRecordedSplit.pipe(Option.contains(commit))
    ? Effect.void
    : fail(`Expected ${prefix} to record subtree split ${commit}.`);
});

const syncVendor = Effect.fn('syncVendor')(function* (name: VendorName) {
  const { repository, prefix } = vendors[name];
  const ref = yield* releaseRef(name);
  const { exists, maybePreviousSplit } = yield* vendoredState(prefix);
  const commit = yield* remoteReleaseCommit(repository, ref);
  if (exists && maybePreviousSplit.pipe(Option.contains(commit))) {
    return yield* Console.log(`${prefix} is already at ${ref} (${commit}).`);
  }

  yield* Console.log(`Fetching ${repository} at ${ref} for ${prefix}...`);
  yield* fetchRelease({ repository, ref, commit });
  yield* mergeRelease({ prefix, commit, exists });

  return yield* Console.log(`Synced ${prefix} to ${ref} (${commit}).`);
});

const vendorNames = Record.keys(vendors);

const sync = Command.make(
  'vendor:sync',
  {
    vendor: Argument.Literals('vendor', [...vendorNames, 'all']).pipe(
      Argument.withDescription('The vendored source to sync, or `all`.'),
    ),
  },
  Effect.fn(function* ({ vendor }) {
    yield* output('git', ['rev-parse', '--verify', 'HEAD']);
    const status = yield* output('git', ['status', '--porcelain']);
    if (!String.isEmpty(status)) {
      return yield* fail('Commit or stash your changes before syncing vendored sources.');
    }

    const selected = vendor === 'all' ? vendorNames : [vendor];
    return yield* Effect.forEach(selected, syncVendor, { concurrency: 1, discard: true });
  }),
).pipe(Command.withDescription('Sync vendored reference sources to their pinned releases.'));

sync.pipe(
  Command.run({ version: '0.0.0' }),
  Effect.provide(RepoRoot.layer.pipe(Layer.provideMerge(NodeServices.layer))),
  NodeRuntime.runMain(),
);
