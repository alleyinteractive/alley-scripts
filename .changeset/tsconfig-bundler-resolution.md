---
"@alleyinteractive/tsconfig": minor
---

Change `moduleResolution` from `node` to `bundler`. `node` (an alias of `node10`) is deprecated in TypeScript 6.0 (error TS5107) and removed in TypeScript 7.0, which also makes type-aware linters built on the native TypeScript port reject it. `module` stays `esnext`.

This is a breaking change for projects that extend the configuration:

- TypeScript 5.0 or later is required, since earlier versions do not know `bundler`.
- TypeScript now reads the `exports` and `imports` fields of `package.json`. An import of a package file that its `exports` map does not expose, such as a deep import into `dist/` or `build/`, stops resolving (TS2307). Import from a path the package exports instead.
- A project that overrides `module` must check that the value still pairs with `bundler`. TypeScript 5.x accepts only `es2015` or later and `preserve`, so `"module": "commonjs"` now fails with TS5095: also set `"moduleResolution": "node10"` there, or move to TypeScript 6.0, which accepts `commonjs` with `bundler`.
- Code that Node.js runs without a bundler should set both `"module": "nodenext"` and `"moduleResolution": "nodenext"`.

Projects that already set `moduleResolution` themselves see no change. To keep the previous behavior for now, set `"moduleResolution": "node10"` in the project's `tsconfig.json`; on TypeScript 6.0 that also needs `"ignoreDeprecations": "6.0"`, and it does not work on TypeScript 7.0.

The package now publishes only `base.json`. Earlier releases also shipped compiled files that a type check in this repository had written into the package folder.
