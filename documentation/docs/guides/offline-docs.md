---
title: Offline / Air-gapped Docs
sidebar_position: 95
sidebar_label: Offline Docs
---

# Offline / Air-gapped Docs

The `batak-doc-guide` skill reads official batak documentation before answering
batak-specific questions. By default it reads from `https://batak-docs.ai`. In
an offline or air-gapped environment, point batak at a **local copy** instead by
setting `BATAK_DOCS_ROOT`.

- If `BATAK_DOCS_ROOT` is set (in `config.yaml` or the environment), batak uses
  it as the docs root — either a local filesystem path or an HTTP(S) URL.
- If it is not set, batak falls back to `https://batak-docs.ai`.

When the root is a local path, batak reads the docs with its file tools; no
network access is required.

## Docs layout

A docs root contains a docs map and a `docs/` tree:

```
<docs-root>/
├── batak-docs-map.md
└── docs/
    ├── getting-started/...
    └── guides/...
```

`batak-docs-map.md` is the index the skill searches first; every page it reads
is referenced by a path listed there.

## Building a local docs root

Build the docs from a batak checkout using the same version as your batak
binary, so the docs match the runtime. The standard documentation build already
produces everything batak needs — a `batak-docs-map.md` index and a `docs/` tree
of markdown files — so no custom tooling is required:

```bash
git checkout v1.41.0   # match your batak binary version
cd documentation
npm run build
```

This writes the docs root to `documentation/build/`, containing:

```
build/
├── batak-docs-map.md
└── docs/
    ├── getting-started/...
    └── guides/...
```

`npm run build` requires registry access, so run it in an online environment.
Then copy the resulting `build/` directory to your air-gapped target location
(for example `/opt/batak-docs`) and point `BATAK_DOCS_ROOT` at it.

## Configuring batak

Set `BATAK_DOCS_ROOT` in `config.yaml`:

```yaml
BATAK_DOCS_ROOT: "/opt/batak-docs"
```

Or via the environment:

```bash
export BATAK_DOCS_ROOT=/opt/batak-docs
```

For a managed distribution, bake the docs tree into your image and set
`BATAK_DOCS_ROOT` in the shipped `config.yaml` or launcher environment.

## Notes

- Documentation links in batak's answers always render as canonical
  `https://batak-docs.ai/...` URLs, even when read locally or from a mirror.
- A custom HTTP(S) mirror also works: set `BATAK_DOCS_ROOT` to its root URL.
- For MCP extension runtime issues offline, see
  [Airgapped/Offline Environment Issues](/docs/troubleshooting/known-issues#airgappedoffline-environment-issues).
