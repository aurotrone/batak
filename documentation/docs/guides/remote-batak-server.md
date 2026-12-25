---
sidebar_position: 90
title: Running a Remote batak Server
sidebar_label: Remote Server
---

# Running a Remote batak Server

batak Desktop normally runs its own `batak serve` ACP server process in the background on the same machine. You can also run `batak serve` separately — for example, on a remote VM or a different machine on your network — and point batak Desktop at it.

This is useful when you want batak to run somewhere with more compute, a stable IP, or shared access, while still driving it from a local Desktop UI.

This guide covers:

1. [Starting a `batak serve` server on a remote machine](#1-start-the-batak-serve-server)
2. [Verifying it is reachable](#2-verify-the-server-is-up)
3. [Locating the certificate fingerprint](#3-find-the-certificate-fingerprint)
4. [Configuring batak Desktop to connect to it](#4-configure-batak-desktop)
5. [Running `batak serve` as a background service on macOS](#running-batak-serve-as-a-background-service-macos)
6. [Troubleshooting](#troubleshooting)

:::warning Use TLS for remote servers
batak Desktop accepts both HTTP and HTTPS external backend URLs, but TLS is strongly recommended when connecting over a network. Certificate fingerprint pinning requires HTTPS.
:::

## Initial Setup

### 1. Start the `batak serve` server

On the remote machine, launch `batak serve` with the host, port, TLS, and a shared secret key:

```bash
BATAK_SERVER__SECRET_KEY='YOUR_SECRET' \
batak serve --platform desktop --enable-scheduler --host 0.0.0.0 --port 3000 --tls
```

If you are using the binary bundled with the macOS app, the command path is `/Applications/Batak.app/Contents/Resources/bin/batak`.

| Setting | Purpose |
|---------|---------|
| `--host` | Interface to bind to. Use `0.0.0.0` to accept connections from other machines. Binding to `localhost` or `127.0.0.1` will only accept local connections. |
| `--port` | TCP port to listen on. |
| `--tls` / `BATAK_TLS=true` | Enables TLS. Strongly recommended for remote servers and required for certificate fingerprint pinning. |
| `BATAK_SERVER__SECRET_KEY` | Shared secret. The client must send this to the ACP endpoint. Treat it like a password. |

:::tip
Pick a long, random value for `BATAK_SERVER__SECRET_KEY` and store it in a password manager — the same value goes into batak Desktop later.
:::

### 2. Verify the server is up

First, confirm `batak serve` is actually listening on the port you expect:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
```

Then test the server from the server itself. The `-k` flag tells `curl` to accept the self-signed TLS certificate that `batak serve` generates:

```bash
# Connectivity only
curl -i https://127.0.0.1:3000/status -k

# ACP endpoint auth check. A 401 means the secret was rejected.
curl -i https://127.0.0.1:3000/acp -k \
  -H 'X-Secret-Key: YOUR_SECRET'
```

A successful `/status` response confirms that TLS is up. The `/acp` check should not return `401` when the secret is correct.

If you intend to reach the server from another machine, also test from there using the server's hostname or VPN address — not `127.0.0.1`.

### 3. Optionally find the certificate fingerprint

When `batak serve` runs with TLS, it generates or loads a TLS certificate. batak Desktop can pin that certificate by SHA-256 fingerprint. If you leave the fingerprint field empty, batak Desktop uses trust-on-first-use and pins the first certificate it sees for that backend.

When TLS is enabled, `batak serve` logs the fingerprint on startup. It looks like:

```text
BATAKD_CERT_FINGERPRINT=AA:BB:CC:DD:EE:FF:...
```

To capture it, either:

- Run `batak serve` interactively and read it from the terminal output, or
- Tail the log file you redirect to when running as a service (see [Running `batak serve` as a background service](#running-batak-serve-as-a-background-service-macos)):

```bash
grep BATAKD_CERT_FINGERPRINT ~/Library/Logs/BatakExternal/batak-serve.out.log
```

Make a note of the fingerprint if you want to pin a specific certificate in batak Desktop.

:::note
The fingerprint changes whenever `batak serve` regenerates its certificate (for example, if you delete the cert file). If batak Desktop suddenly refuses to connect after a server restart, re-check the fingerprint.
:::

### 4. Configure batak Desktop

On the client machine, open batak Desktop and navigate to **Settings → Agent → External Backend (ACP) → Use external backend**. Configure the following settings:

| Setting | Value |
|---------|-------|
| **Use external backend** | Enabled |
| **Backend Base URL** | `https://your-server-host:3000` (the HTTP(S) base URL — batak connects to `/acp` and checks `/status` under this base) |
| **Remote Working Directory** | Optional. Absolute path on the remote machine. Leave blank to send the local working directory. |
| **Secret Key** | The same value you used for `BATAK_SERVER__SECRET_KEY` |
| **Certificate Fingerprint** | Optional. Use the `BATAKD_CERT_FINGERPRINT` value from the server logs to pin a specific TLS certificate. |

After saving, batak Desktop will route all backend requests to the remote `batak serve` process. If the connection fails, see [Troubleshooting](#troubleshooting).

## Running `batak serve` as a Background Service (macOS)

Running `batak serve` in a terminal session is fine for testing, but for everyday use you probably want it managed as a background service so it starts at login and restarts on failure. On macOS, this is done with `launchd`.

The example below uses the CLI binary bundled with batak Desktop. If you installed the CLI separately, replace `/Applications/Batak.app/Contents/Resources/bin/batak` with the absolute path returned by `which batak`.

Because the secret is stored in XML, use a hexadecimal value such as the output of `openssl rand -hex 32`, or escape XML special characters in the value.

Create a LaunchAgent plist at `~/Library/LaunchAgents/com.batak.serve.external.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>Label</key>
    <string>com.batak.serve.external</string>

    <key>ProgramArguments</key>
    <array>
      <string>/Applications/Batak.app/Contents/Resources/bin/batak</string>
      <string>serve</string>
      <string>--platform</string>
      <string>desktop</string>
      <string>--enable-scheduler</string>
      <string>--host</string>
      <string>0.0.0.0</string>
      <string>--port</string>
      <string>3000</string>
      <string>--tls</string>
    </array>

    <key>EnvironmentVariables</key>
    <dict>
      <key>BATAK_SERVER__SECRET_KEY</key><string>YOUR_SECRET</string>
    </dict>

    <key>RunAtLoad</key><true/>
    <key>KeepAlive</key><true/>

    <key>StandardOutPath</key>
    <string>/Users/YOUR_USERNAME/Library/Logs/BatakExternal/batak-serve.out.log</string>
    <key>StandardErrorPath</key>
    <string>/Users/YOUR_USERNAME/Library/Logs/BatakExternal/batak-serve.err.log</string>
  </dict>
</plist>
```

Replace `YOUR_SECRET` and `YOUR_USERNAME` with appropriate values. Then create the log directory and restrict access to the plist, which contains the secret key:

```bash
mkdir -p ~/Library/Logs/BatakExternal
chmod 600 ~/Library/LaunchAgents/com.batak.serve.external.plist
```

Load and start the service:

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.batak.serve.external.plist
```

To restart the service later:

```bash
launchctl kickstart -k gui/$(id -u)/com.batak.serve.external
```

To stop and unload the service:

```bash
launchctl bootout gui/$(id -u)/com.batak.serve.external
```

To remove the service configuration, delete the plist after unloading it.

## Troubleshooting

### Server only accepts local connections

If `curl` works from the server but the client machine times out or gets "connection refused", check what interface `batak serve` is bound to. If `--host` is `localhost` or `127.0.0.1`, only loopback connections are accepted.

Set `--host 0.0.0.0` to accept connections on all interfaces, then restart `batak serve`. You can verify with:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
```

The output should show the address as `*:3000` or the specific external IP, not `127.0.0.1:3000`.

### TLS is not enabled

In the server's startup logs:

- If you see `listening on http://...`, TLS is **not** enabled. batak Desktop can still connect over HTTP, but this is not recommended for remote servers. Start with `--tls` or `BATAK_TLS=true` and restart `batak serve`.
- If you see `listening on https://...`, TLS is enabled and you are good to go.

The startup logs also contain the `BATAKD_CERT_FINGERPRINT=...` line you can use for certificate pinning in batak Desktop. Search the server's stdout (or log file, if running under `launchd`) for `BATAKD_CERT_FINGERPRINT` to find it.

### Client cannot authenticate (401 / Unauthorized)

A `401` from the server, or a batak Desktop error indicating that the secret was rejected, almost always means that `BATAK_SERVER__SECRET_KEY` on the server does not match the **Secret Key** in batak Desktop's settings.

To check the secret end-to-end without involving batak Desktop, run the authenticated `curl` from [step 2](#2-verify-the-server-is-up) using exactly the value you have configured on the client. For this `GET /acp` probe, a `406` response means authentication passed but the request did not include the SSE headers needed by the ACP stream. A `401` or `403` means the secret on the server is different from what you are sending.

If you rotate the secret on the server, you must also update it in batak Desktop's settings — they are not synchronized automatically.

### Certificate fingerprint mismatch

If batak Desktop refuses to connect with a certificate or fingerprint error, the most common causes are:

- The server regenerated its certificate (for example, after deleting the cert file). Look at the latest startup logs for the current `BATAKD_CERT_FINGERPRINT` and update batak Desktop.
- You copied the fingerprint with extra whitespace or pasted the wrong value.

## Related

- [Environment Variables](/docs/guides/environment-variables) — full reference for all `BATAK_*` variables
- [Configuration Files](/docs/guides/config-files) — persistent client-side configuration
