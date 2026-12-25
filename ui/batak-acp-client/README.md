# @aaif/batak-acp-client

TypeScript client library for communicating with Batak over an existing Agent
Client Protocol (ACP) transport.

This package provides:

- TypeScript types and Zod validators for Batak ACP extension methods
- `BatakExtClient` for calling Batak extension methods
- Client capability definitions and MCP Apps helpers

It does not install, resolve, or start the Batak executable. Applications own
the transport and process lifecycle.

## Installation

```bash
npm install @aaif/batak-acp-client @agentclientprotocol/sdk
```

## Usage

Compose the Batak extension client with the standard ACP SDK:

```typescript
import {
  client as createAcpClient,
  methods,
  PROTOCOL_VERSION,
  type Stream,
} from "@agentclientprotocol/sdk/unstable";
import { BatakExtClient } from "@aaif/batak-acp-client";

async function connectToBatak(stream: Stream) {
  const app = createAcpClient({ name: "my-product" });
  const connection = app.connect(stream);
  const batak = new BatakExtClient(connection.agent);

  await connection.agent.request(methods.agent.initialize, {
    protocolVersion: PROTOCOL_VERSION,
    clientInfo: {
      name: "my-product",
      version: "1.0.0",
    },
    clientCapabilities: {},
  });

  return { connection, batak };
}
```

The application creates and owns the `stream`, including its connection and
process lifecycle. Call `connection.close()` when the application no longer
needs the connection.

## Development

From `ui/batak-acp-client`:

```bash
pnpm run build
```

The generated TypeScript types come from the Rust schemas in `crates/batak`.
