import { RuleTester } from 'vite-plus/lint/plugins-dev';
import { describe, it } from 'vite-plus/test';

// oxlint-disable-next-line typescript/strict-void-return -- RuleTester ignores what describe returns
RuleTester.describe = describe;
RuleTester.it = it;

export const tester = new RuleTester();
