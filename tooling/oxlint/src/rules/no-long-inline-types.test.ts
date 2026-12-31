import { tester } from '#lib/tester.ts';

import { noLongInlineTypes } from './no-long-inline-types.ts';

const errors = [{ messageId: 'name' }];
const languageOptions = { parserOptions: { lang: 'ts' } } as const;

tester.run('no-long-inline-types', noLongInlineTypes, {
  valid: [
    'function step({ label, icon }: { label: string; icon: string }) {}',
    'interface Step { label: string; icon: string; quantity: number }',
    'type Step = { label: string; icon: string; quantity: number };',
    'class Storage extends Context.Service<Storage, { read: A; find: B; copy: C }>()("Storage") {}',
  ].map((code) => ({ code, languageOptions })),
  invalid: [
    'function step(s: { label: string; icon: string; quantity: number }) {}',
    'const steps: ReadonlyArray<{ a: string; b: string; c: string }> = [];',
    'interface Cutout { box: { left: number; top: number; width: number } }',
    'type Size = "Original" | { fit: string; width: number; height: number };',
    'function cancel(c: Facts & { a: string; b: string; c: string }) {}',
    'class S extends Context.Service<S, { a: A; b: B; c: (d: { e: E; f: F; g: G }) => H }>()("S") {}',
    'class S extends Other.Service<S, { a: A; b: B; c: C }>()("S") {}',
    'class S extends Context.Other<S, { a: A; b: B; c: C }>()("S") {}',
    'Context.Service<{ a: A; b: B; c: C }, Shape>()("S")',
  ].map((code) => ({ code, languageOptions, errors })),
});
