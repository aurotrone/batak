# Batak

Batak is an open-source, extensible AI agent that runs on your machine and does work for you: it chats on Telegram, Discord, Slack, iMessage, WhatsApp and more, runs commands, edits files, and grows through extensions and MCP servers.

## Features

- **Extensible**: add capabilities through extensions and Model Context Protocol (MCP) servers
- **Multi-platform**: replies where you already talk (Telegram, Discord, Slack, iMessage, WhatsApp, and more)
- **Recipes**: save and share reusable workflows
- **Desktop + CLI**: a desktop app for daily use, a CLI for scripts and automation
- **Local or cloud models**: bring your own provider (OpenAI, Anthropic, Ollama, Google, and more)

## Install

```bash
git clone https://github.com/aurotrone/batak.git
cd batak
cargo install --path crates/batak-cli
```

Start it:

```bash
batak
```

First run walks you through provider and model setup. Config lives in `~/.batak/config.yaml`.

## Extensions

Add a tool with one command:

```bash
batak mcp add <name> -- <command to run the MCP server>
```

Browse built-in extensions with `batak mcp list`. Write your own in any language that can speak MCP.

## Documentation

The docs site sources live in `documentation/`. Build locally with `npm run dev` inside that folder.

## License

Apache-2.0. See [LICENSE](./LICENSE).
