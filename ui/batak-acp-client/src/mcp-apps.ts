import { RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/app-bridge";
import type {
  McpUiAppResourceConfig,
  McpUiAppToolConfig,
} from "@modelcontextprotocol/ext-apps/server";
import type {
  BlobResourceContents,
  ReadResourceResult,
  TextResourceContents,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";

export const BATAK_MCP_UI_EXTENSION_ID = "io.modelcontextprotocol/ui" as const;

export interface BatakMcpUiExtensionSettings {
  mimeTypes: string[];
}

export interface BatakMcpHostCapabilities {
  extensions: Record<string, BatakMcpUiExtensionSettings>;
}

export type BatakToolUiMetadata = Extract<
  McpUiAppToolConfig["_meta"],
  { ui: unknown }
>["ui"];

export type BatakToolMetadata = NonNullable<Tool["_meta"]> & {
  ui?: BatakToolUiMetadata;
  batak_extension?: string;
};

export type BatakSessionTool = Tool & {
  meta?: BatakToolMetadata;
  _meta?: BatakToolMetadata;
};

export type BatakTextResourceContents = TextResourceContents;

export type BatakBlobResourceContents = BlobResourceContents;

export type BatakResourceContents = TextResourceContents | BlobResourceContents;

export type BatakReadResourceResult = ReadResourceResult;

export type BatakResourceMetadata = NonNullable<
  Extract<NonNullable<McpUiAppResourceConfig["_meta"]>, { ui?: unknown }>["ui"]
>;

export interface BatakMcpAppToolPayload {
  toolName: string;
  extensionName: string;
  resourceUri: string;
  toolMeta?: BatakToolMetadata;
  resourceResult?: BatakReadResourceResult | null;
  readError?: string;
}

export interface BatakToolCallUpdateMeta {
  batak?: {
    mcpApp?: BatakMcpAppToolPayload;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export const DEFAULT_BATAK_MCP_HOST_CAPABILITIES: BatakMcpHostCapabilities = {
  extensions: {
    [BATAK_MCP_UI_EXTENSION_ID]: {
      mimeTypes: [RESOURCE_MIME_TYPE],
    },
  },
};
