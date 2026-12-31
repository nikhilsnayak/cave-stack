import { definePlugin } from 'vite-plus/lint/plugins';

import { importBoundaries } from './rules/import-boundaries.ts';
import { nameFoldersInKebabCase } from './rules/name-folders-in-kebab-case.ts';
import { nameKeysAfterTheClass } from './rules/name-keys-after-the-class.ts';
import { nameLayersWithLayerSuffix } from './rules/name-layers-with-layer-suffix.ts';
import { nameSchemaLiteralsInPascalCase } from './rules/name-schema-literals-in-pascal-case.ts';
import { nameTestHarnessesByKind } from './rules/name-test-harnesses-by-kind.ts';
import { noDataFirstCalls } from './rules/no-data-first-calls.ts';
import { noEffectWrapper } from './rules/no-effect-wrapper.ts';
import { noFunctionsInsideComponents } from './rules/no-functions-inside-components.ts';
import { noInlineYield } from './rules/no-inline-yield.ts';
import { noInstanceof } from './rules/no-instanceof.ts';
import { noLiteralTagObjects } from './rules/no-literal-tag-objects.ts';
import { noLongInlineTypes } from './rules/no-long-inline-types.ts';
import { noMarkupFunctions } from './rules/no-markup-functions.ts';
import { noModelSpread } from './rules/no-model-spread.ts';
import { noNamesInSql } from './rules/no-names-in-sql.ts';
import { noNestedFunctionDeclaration } from './rules/no-nested-function-declaration.ts';
import { noRawColor } from './rules/no-raw-color.ts';
import { noRawSpacing } from './rules/no-raw-spacing.ts';
import { noReExports } from './rules/no-re-exports.ts';
import { noRenamedEffectImports } from './rules/no-renamed-effect-imports.ts';
import { noSelectStar } from './rules/no-select-star.ts';
import { noServiceParameters } from './rules/no-service-parameters.ts';
import { noSkippedBatchResults } from './rules/no-skipped-batch-results.ts';
import { noSwitch } from './rules/no-switch.ts';
import { noTopLevelArrowFunction } from './rules/no-top-level-arrow-function.ts';
import { noTypedPath } from './rules/no-typed-path.ts';
import { noUnexplainedDisables } from './rules/no-unexplained-disables.ts';
import { preferAndForOptionalChildren } from './rules/prefer-and-for-optional-children.ts';
import { preferEmptinessGuards } from './rules/prefer-emptiness-guards.ts';
import { preferGenForSequences } from './rules/prefer-gen-for-sequences.ts';
import { preferNamedCombinators } from './rules/prefer-named-combinators.ts';
import { preferNullModel } from './rules/prefer-null-model.ts';
import { separateUpdateHandlers } from './rules/separate-update-handlers.ts';
import { separateYieldsFromTheReturn } from './rules/separate-yields-from-the-return.ts';

export default definePlugin({
  meta: { name: 'cave-stack' },
  rules: {
    'import-boundaries': importBoundaries,
    'name-folders-in-kebab-case': nameFoldersInKebabCase,
    'name-keys-after-the-class': nameKeysAfterTheClass,
    'name-layers-with-layer-suffix': nameLayersWithLayerSuffix,
    'name-schema-literals-in-pascal-case': nameSchemaLiteralsInPascalCase,
    'name-test-harnesses-by-kind': nameTestHarnessesByKind,
    'no-data-first-calls': noDataFirstCalls,
    'no-effect-wrapper': noEffectWrapper,
    'no-functions-inside-components': noFunctionsInsideComponents,
    'no-inline-yield': noInlineYield,
    'no-instanceof': noInstanceof,
    'no-literal-tag-objects': noLiteralTagObjects,
    'no-long-inline-types': noLongInlineTypes,
    'no-markup-functions': noMarkupFunctions,
    'no-model-spread': noModelSpread,
    'no-names-in-sql': noNamesInSql,
    'no-nested-function-declaration': noNestedFunctionDeclaration,
    'no-raw-color': noRawColor,
    'no-raw-spacing': noRawSpacing,
    'no-re-exports': noReExports,
    'no-renamed-effect-imports': noRenamedEffectImports,
    'no-select-star': noSelectStar,
    'no-service-parameters': noServiceParameters,
    'no-skipped-batch-results': noSkippedBatchResults,
    'no-switch': noSwitch,
    'no-top-level-arrow-function': noTopLevelArrowFunction,
    'no-typed-path': noTypedPath,
    'no-unexplained-disables': noUnexplainedDisables,
    'prefer-and-for-optional-children': preferAndForOptionalChildren,
    'prefer-emptiness-guards': preferEmptinessGuards,
    'prefer-gen-for-sequences': preferGenForSequences,
    'prefer-named-combinators': preferNamedCombinators,
    'prefer-null-model': preferNullModel,
    'separate-update-handlers': separateUpdateHandlers,
    'separate-yields-from-the-return': separateYieldsFromTheReturn,
  },
});
