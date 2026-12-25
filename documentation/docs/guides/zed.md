---
title: Set up batak in Zed
sidebar_position: 10
displayed_sidebar: tutorialSidebar
description: See how Zed installs and configures batak as an ACP agent.
---

# Set up batak in Zed

Zed can run batak as an ACP agent. Install batak from the ACP Registry for the
simplest setup, or configure it manually to use your own batak binary and
environment overrides.

## Install batak from the ACP Registry

Zed has built-in ACP Registry support, so it can download and run batak for you
without manual configuration.

1. Open Zed
2. Open Agent Settings
3. Click `Add Agent`, then choose `Install from Registry`
4. Select `batak`

A registry-installed batak runs the same `batak acp` server and reads your
existing batak configuration, so your providers, models, and extensions carry
over. Zed keeps the installed version up to date for you.

## Configure batak manually

Use a custom agent if you want to run your own batak binary, such as a local
development build, or pass environment overrides.

### Prerequisites

Ensure you have both Zed and the batak CLI installed:

- **Zed**: Download from [zed.dev](https://zed.dev/)
- **batak CLI**: Follow the [installation guide](/docs/getting-started/installation)

Verify batak is installed:

```bash
batak --version
```

### Add batak to your Zed settings

1. Open Zed
2. Open Agent Settings, click `Add Agent`, then choose `Add Custom Agent`. Zed
   scaffolds an `agent_servers` entry and opens your settings file
3. Edit the entry so it runs batak:

```json
{
  "agent_servers": {
    "batak": {
      "type": "custom",
      "command": "batak",
      "args": ["acp"]
    }
  }
}
```

You can now interact with batak directly in Zed. ACP sessions use the extensions
enabled in your batak configuration, so their tools are also available in Zed.

## Override the provider and model

By default, batak uses the provider and model defined in your
[configuration file](/docs/guides/config-files). Override them for a specific
agent configuration with the `BATAK_PROVIDER` and `BATAK_MODEL` environment
variables.

This example configures two batak agents with different model settings:

```json
{
  "agent_servers": {
    "batak": {
      "type": "custom",
      "command": "batak",
      "args": ["acp"]
    },
    "batak (GPT-4o)": {
      "type": "custom",
      "command": "batak",
      "args": ["acp"],
      "env": {
        "BATAK_PROVIDER": "openai",
        "BATAK_MODEL": "gpt-4o"
      }
    }
  }
}
```

## Use Zed MCP servers with batak

MCP servers in Zed's `context_servers` configuration are automatically
available to batak. This lets native Zed features and the batak agent use the
same MCP servers.

```json
{
  "context_servers": {
    "filesystem": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-filesystem",
        "/path/to/allowed/dir"
      ]
    }
  },
  "agent_servers": {
    "batak": {
      "type": "custom",
      "command": "batak",
      "args": ["acp"]
    }
  }
}
```

All MCP servers in `context_servers` are available to batak when they use stdio
(command-based) or HTTP transports. batak does not support servers using the
deprecated SSE transport.

If a server in `context_servers` has the same name as a batak extension, batak
uses its own [configuration](/docs/guides/config-files).
