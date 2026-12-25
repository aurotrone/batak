import type {
  ContentBlock as AcpContentBlock,
  ToolCall,
  ToolCallUpdate,
} from '@agentclientprotocol/sdk/unstable';
import type { Message } from '../../types/message';
import type { ContentBlock as BatakContentBlock } from '../../types/message';
import { findMessageForChunk } from './messages';
import { toolNotificationChange } from './toolNotifications';
import {
  type AcpChatStateChange,
  type AdapterState,
  applyInferenceMeta,
  DEFAULT_VISIBLE_MESSAGE_METADATA,
  type BatakMessageMeta,
  getBatakMessageMeta,
  isRecord,
  messagesChange,
  rawInputToArguments,
  toolIdentity,
  type ToolIdentity,
  type ToolCallState,
} from './shared';

export function applyToolCall(state: AdapterState, update: ToolCall): AcpChatStateChange[] {
  updateToolCallState(state, update);

  const batakMeta = getBatakMessageMeta(update);
  const message = getOrCreateAssistantMessageForUpdate(state, batakMeta);
  applyInferenceMeta(message, batakMeta);

  if (
    message.content.some(
      (content) => content.type === 'toolRequest' && content.id === update.toolCallId
    )
  ) {
    return messagesChange(state);
  }

  const identity = toolIdentity(update);
  const metadata = toolRequestMetadata(update, identity);

  message.content.push({
    type: 'toolRequest',
    id: update.toolCallId,
    toolCall: {
      status: 'success',
      value: {
        name: identity.toolName ?? update.title,
        arguments: rawInputToArguments(update.rawInput),
      },
    },
    ...(metadata ? { metadata } : {}),
    ...(update._meta ? { _meta: update._meta } : {}),
  });

  return messagesChange(state);
}

export function applyToolCallUpdate(
  state: AdapterState,
  update: ToolCallUpdate
): AcpChatStateChange[] {
  const toolCallState = updateToolCallState(state, update);
  const isFinished = toolCallState.status === 'completed' || toolCallState.status === 'failed';

  if (!isFinished) {
    const notificationChange = toolNotificationChange(update);
    return notificationChange ? [notificationChange] : [];
  }

  if (hasToolResponse(state, update.toolCallId)) {
    state.toolCallStatesById.delete(update.toolCallId);
    return messagesChange(state);
  }

  const batakMeta = getBatakMessageMeta(update);
  const message = getOrCreateToolResponseMessageForUpdate(state, batakMeta);
  const identity = toolIdentity(update);
  const metadata = toolResponseMetadata(toolCallState, identity);

  message.content.push({
    type: 'toolResponse',
    id: update.toolCallId,
    toolResult: {
      status: 'success',
      value: toolResultValue(
        toolCallState,
        toolResultMetadata(update),
        toolCallState.status === 'failed'
      ),
    },
    ...(metadata ? { metadata } : {}),
  });

  state.toolCallStatesById.delete(update.toolCallId);
  return messagesChange(state);
}

function updateToolCallState(
  state: AdapterState,
  update: ToolCall | ToolCallUpdate
): ToolCallState {
  const toolCallState = mergeToolCallState(state.toolCallStatesById.get(update.toolCallId), update);
  state.toolCallStatesById.set(update.toolCallId, toolCallState);
  return toolCallState;
}

function mergeToolCallState(
  previous: ToolCallState | undefined,
  update: ToolCall | ToolCallUpdate
): ToolCallState {
  const { _meta: _ignoredMeta, ...toolCallStateUpdate } = update;
  return { ...previous, ...toolCallStateUpdate };
}

function getOrCreateAssistantMessageForUpdate(
  state: AdapterState,
  batakMeta: BatakMessageMeta
): Message {
  const existing = findMessageForChunk(state, 'assistant', batakMeta.messageId, batakMeta.created);
  if (existing) {
    if (batakMeta.operationLogs) {
      existing.metadata.operationLogs = batakMeta.operationLogs;
    }
    return existing;
  }

  const message: Message = {
    ...(batakMeta.messageId ? { id: batakMeta.messageId } : {}),
    role: 'assistant',
    created: batakMeta.created ?? Math.floor(Date.now() / 1000),
    content: [],
    metadata: {
      ...DEFAULT_VISIBLE_MESSAGE_METADATA,
      ...(batakMeta.operationLogs ? { operationLogs: batakMeta.operationLogs } : {}),
    },
  };
  state.messages.push(message);
  return message;
}

function getOrCreateToolResponseMessageForUpdate(
  state: AdapterState,
  batakMeta: BatakMessageMeta
): Message {
  if (batakMeta.messageId) {
    const existing = state.messages.find(
      (message) => message.id === batakMeta.messageId && message.role === 'user'
    );
    if (existing) {
      return existing;
    }
  }

  const message: Message = {
    ...(batakMeta.messageId ? { id: batakMeta.messageId } : {}),
    role: 'user',
    created: batakMeta.created ?? Math.floor(Date.now() / 1000),
    content: [],
    metadata: { ...DEFAULT_VISIBLE_MESSAGE_METADATA },
  };
  state.messages.push(message);
  return message;
}

function hasToolResponse(state: AdapterState, toolCallId: string): boolean {
  return state.messages.some((message) =>
    message.content.some((content) => content.type === 'toolResponse' && content.id === toolCallId)
  );
}

function toolRequestMetadata(
  update: ToolCall,
  identity: ToolIdentity
): Record<string, unknown> | undefined {
  return baseToolMetadata(update, identity);
}

function toolResponseMetadata(
  update: ToolCallUpdate,
  identity: ToolIdentity
): Record<string, unknown> | undefined {
  const metadata = baseToolMetadata(update, identity) ?? {};
  if (update.rawOutput !== undefined) {
    metadata.rawOutput = update.rawOutput;
  }
  if (update.content) {
    metadata.content = update.content;
  }

  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

function baseToolMetadata(
  update: ToolCall | ToolCallUpdate,
  identity: ToolIdentity
): Record<string, unknown> | undefined {
  const metadata: Record<string, unknown> = {};

  if (update.title) {
    metadata.title = update.title;
  }
  if (update.status) {
    metadata.status = update.status;
  }
  if (identity.extensionName) {
    metadata.extensionName = identity.extensionName;
  }
  if (update.kind) {
    metadata.kind = update.kind;
  }
  if (update.locations) {
    metadata.locations = update.locations;
  }

  return Object.keys(metadata).length > 0 ? metadata : undefined;
}

function toolResultValue(
  update: ToolCallUpdate,
  meta: DesktopToolResultMeta | undefined,
  isError: boolean
): ToolResultValue {
  const content = toolResultContent(update);
  if (isError && content.length === 0) {
    const errorText =
      typeof update.rawOutput === 'string' && update.rawOutput.trim()
        ? update.rawOutput
        : (update.title ?? 'Tool call failed');
    content.push({ type: 'text', text: errorText });
  }

  const toolResult: ToolResultValue = {
    content,
    isError,
    ...(meta ? { _meta: meta } : {}),
  };

  if (update.rawOutput !== undefined) {
    toolResult.structuredContent = update.rawOutput;
  }

  return toolResult;
}

function toolResultContent(update: ToolCallUpdate): BatakContentBlock[] {
  const content: BatakContentBlock[] = [];

  for (const item of update.content ?? []) {
    if (item.type !== 'content') {
      continue;
    }

    const block = apiContentBlockFromAcpContentBlock(item.content);
    if (block) {
      content.push(block);
    }
  }

  if (content.length > 0) {
    return content;
  }

  if (typeof update.rawOutput === 'string') {
    return [{ type: 'text', text: update.rawOutput }];
  }

  return [];
}

function apiContentBlockFromAcpContentBlock(
  content: AcpContentBlock
): BatakContentBlock | undefined {
  switch (content.type) {
    case 'text':
      return {
        type: 'text',
        text: content.text,
        ...(content._meta ? { _meta: content._meta } : {}),
      };
    case 'image':
      return {
        type: 'image',
        data: content.data,
        mimeType: content.mimeType,
        ...(content._meta ? { _meta: content._meta } : {}),
      };
    case 'audio':
      return {
        type: 'audio',
        data: content.data,
        mimeType: content.mimeType,
      };
    case 'resource_link':
      return {
        type: 'resource_link',
        uri: content.uri,
        name: content.name,
        ...(content.description ? { description: content.description } : {}),
        ...(content.mimeType ? { mimeType: content.mimeType } : {}),
        ...(content.size !== undefined && content.size !== null ? { size: content.size } : {}),
        ...(content.title ? { title: content.title } : {}),
        ...(content._meta ? { _meta: content._meta } : {}),
      };
    case 'resource':
      return {
        type: 'resource',
        resource: apiResourceContentsFromAcpResource(content.resource),
        ...(content._meta ? { _meta: content._meta } : {}),
      };
    default:
      return undefined;
  }
}

function apiResourceContentsFromAcpResource(
  resource: Extract<AcpContentBlock, { type: 'resource' }>['resource']
): Extract<BatakContentBlock, { type: 'resource' }>['resource'] {
  if ('text' in resource) {
    return {
      uri: resource.uri,
      text: resource.text,
      ...(resource.mimeType ? { mimeType: resource.mimeType } : {}),
      ...(resource._meta ? { _meta: resource._meta } : {}),
    };
  }

  return {
    uri: resource.uri,
    blob: resource.blob,
    ...(resource.mimeType ? { mimeType: resource.mimeType } : {}),
    ...(resource._meta ? { _meta: resource._meta } : {}),
  };
}

interface DesktopToolResultMeta extends Record<string, unknown> {
  ui?: {
    resourceUri: string;
  };
  extensionName?: string;
  toolName?: string;
  toolNameIsActual?: boolean;
  subagent_session_id?: string;
}

type ToolResultValue = {
  content: BatakContentBlock[];
  structuredContent?: unknown;
  isError: boolean;
  _meta?: DesktopToolResultMeta;
};

const RESERVED_TOOL_RESULT_META_KEYS = new Set([
  'ui',
  'extensionName',
  'toolName',
  'toolNameIsActual',
  'subagent_session_id',
  '__proto__',
  'constructor',
  'prototype',
]);

function toolResultMetadata(update: ToolCallUpdate): DesktopToolResultMeta | undefined {
  if (!isRecord(update._meta)) {
    return undefined;
  }

  const batak = update._meta.batak;
  if (!isRecord(batak)) {
    return undefined;
  }

  const meta: DesktopToolResultMeta = {};
  if (isRecord(batak.toolResultMeta) && !Array.isArray(batak.toolResultMeta)) {
    for (const [key, value] of Object.entries(batak.toolResultMeta)) {
      if (!RESERVED_TOOL_RESULT_META_KEYS.has(key)) {
        meta[key] = value;
      }
    }
  }

  if (typeof batak.subagentSessionId === 'string') {
    meta.subagent_session_id = batak.subagentSessionId;
  }

  if (isRecord(batak.mcpApp) && typeof batak.mcpApp.resourceUri === 'string') {
    meta.ui = { resourceUri: batak.mcpApp.resourceUri };
    meta.extensionName =
      typeof batak.mcpApp.extensionName === 'string' ? batak.mcpApp.extensionName : undefined;
    meta.toolName = typeof batak.mcpApp.toolName === 'string' ? batak.mcpApp.toolName : undefined;
    meta.toolNameIsActual =
      typeof batak.mcpApp.toolNameIsActual === 'boolean'
        ? batak.mcpApp.toolNameIsActual
        : undefined;
  }

  return Object.keys(meta).length > 0 ? meta : undefined;
}
