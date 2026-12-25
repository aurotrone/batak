import type { BatakMcpHostCapabilities } from "./mcp-apps.js";

export interface BatakClientCapabilitiesMeta {
  batak?: {
    mcpHostCapabilities?: BatakMcpHostCapabilities;
    customNotifications?: boolean;
  };
}
