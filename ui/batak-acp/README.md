# @aaif/batak-acp

Install and resolve the Batak executable through npm.

This package distributes the Batak CLI using platform-specific optional npm
dependencies. It does not contain or depend on the Batak ACP client.

## Installation

```bash
npm install @aaif/batak-acp
```

The matching `@aaif/batak-binary-*` package is installed automatically. Do not
install a platform package directly; `@aaif/batak-acp` provides the supported
`batak` command.

## Usage

Run the Batak CLI installed by the package:

```bash
npx batak acp
npx batak serve
```

The launcher forwards arguments and standard input, output, and error streams to
the native executable. It preserves the executable's exit status and forwards
termination signals.

Resolve the executable path programmatically:

```typescript
import { resolveBatakBinary } from "@aaif/batak-acp";

const binaryPath = resolveBatakBinary();
```

`resolveBatakBinary()` first uses `BATAK_BINARY` when it is set. Otherwise, it
selects the package matching `process.platform` and `process.arch`. In both
cases it verifies that the executable exists and returns an absolute path.

Use the override to run a locally built or custom Batak executable:

```bash
BATAK_BINARY=/path/to/batak npx batak acp
```

`BATAK_BINARY` must point directly to a native Batak executable, not a
`node_modules/.bin/batak` command shim.

Supported platforms:

| Operating system | Architecture |
| ---------------- | ------------ |
| macOS            | ARM64        |
| macOS            | x64          |
| Linux            | ARM64        |
| Linux            | x64          |
| Windows          | x64          |

Package managers must install optional dependencies. If optional dependencies
are disabled, the resolver reports which platform package is missing.
