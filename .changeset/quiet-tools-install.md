---
"@alleyinteractive/oxlint-config": patch
---

Install Oxlint, Oxfmt, `oxlint-tsgolint` and `oxlint-plugin-eslint` as regular dependencies instead of peer dependencies, limited to patch updates of the versions this configuration was tested with. This fixes the dependency conflict that made `npm install --save-dev @alleyinteractive/oxlint-config` fail in a new project. No rule changes.
