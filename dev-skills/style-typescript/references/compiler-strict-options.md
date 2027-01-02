# Strict TypeScript Compiler Options (`tsconfig.json`)

Actionable guidance synthesized from the official TypeScript TSConfig Reference.

## Baseline Strictness Configuration

Enable full strictness plus additional soundness flags for every Amora TypeScript package:

```json
{
  "compilerOptions": {
    "target": "ES2024",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noPropertyAccessFromIndexSignature": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": false
  }
}
```

## Key Soundness Rules

1. **`noUncheckedIndexedAccess: true`**: Array and record indexing returns `T | undefined`. Always guard indexed lookups before dereferencing instead of using non-null assertions (`!`).
2. **`exactOptionalPropertyTypes: true`**: Distinguish an omitted property (`{}`) from an explicit `undefined` value (`{ key: undefined }`). Model nullable values explicitly with `| undefined` only when needed.
3. **`verbatimModuleSyntax: true`**: Always use `import type` for type-only imports so erased imports never produce broken runtime ESM specifiers.
4. **`noImplicitOverride: true` & `noFallthroughCasesInSwitch: true`**: Require explicit `override` modifiers in subclasses and exhaustive switch handling (with a `never` exhaustiveness helper for discriminated unions).
5. **Zero Diagnostic Suppression**: Never disable strict flags in test configs or add `@ts-ignore` / `as any` to silence compiler errors. Fix the underlying contract instead.
