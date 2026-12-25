import type { ToolCall, ToolCallUpdate } from '@agentclientprotocol/sdk/unstable';
import type { TokenState } from '../../types/chat';
import type {
  InferenceMetadata,
  Message,
  NotificationEvent,
  OutputTokenLimitKind,
} from '../../types/message';

export type AcpChatStateChange =
  | { type: 'messages'; messages: Message[] }
  | { type: 'tokenState'; tokenState: Partial<TokenState> }
  | { type: 'progressMessage'; message: string | undefined }
  | {
      type: 'sessionInfo';
      name?: string;
      activeRunId?: string | null;
      batakMode?: string;
    }
  | { type: 'localSteerConfirmed'; messageId: string }
  | { type: 'notification'; notification: NotificationEvent };

export interface AdapterState {
  messages: Message[];
  /**
   * The steer text the server has streamed so far, by message id. Only a server chunk may
   * put an id here: the next steer chunk is appended to this text and replaces whatever the
   * message shows, so an id seeded with the text the client drew locally would show that
   * text twice once the server streams it.
   */
  localSteerTextByMessageId: Map<string, string>;
  toolCallStatesById: Map<string, ToolCallState>;
}

export type ToolCallState = Omit<ToolCallUpdate, '_meta'>;

export interface BatakMessageMeta {
  messageId?: string;
  created?: number;
  outputTokenLimitReached?: boolean;
  fallbackContent?: boolean;
  outputTokenLimitKind?: OutputTokenLimitKind;
  operationLogs?: string[];
  steer?: boolean;
  inference?: InferenceMetadata;
}

export interface ToolIdentity {
  toolName?: string;
  extensionName?: string;
}

export const DEFAULT_VISIBLE_MESSAGE_METADATA: Message['metadata'] = {
  userVisible: true,
  agentVisible: true,
};

export function messagesChange(state: AdapterState): AcpChatStateChange[] {
  // Pass the live array by reference: the store is the only consumer and it
  // clones on write (applyChatStateChanges). Cloning here as well made every
  // streamed chunk O(messages) twice, which turns session-load replay into
  // O(n^2) on large sessions.
  return [{ type: 'messages', messages: state.messages }];
}

export function cloneMessage(message: Message): Message {
  return {
    ...message,
    content: message.content.map((content) => ({ ...content })),
    metadata: { ...message.metadata },
  };
}

const OUTPUT_TOKEN_LIMIT_KINDS: readonly OutputTokenLimitKind[] = ['partial', 'empty', 'reasoning'];

export function getBatakMessageMeta(update: { _meta?: unknown }): BatakMessageMeta {
  if (!isRecord(update._meta)) {
    return {};
  }

  const batak = update._meta.batak;
  if (!isRecord(batak)) {
    return {};
  }

  const outputTokenLimitReached = batak.outputTokenLimitReached === true;
  const operationLogs = Array.isArray(batak.operationLogs)
    ? batak.operationLogs.filter((line): line is string => typeof line === 'string')
    : undefined;

  return {
    created: typeof batak.created === 'number' ? batak.created : undefined,
    messageId: typeof batak.messageId === 'string' ? batak.messageId : undefined,
    outputTokenLimitReached: outputTokenLimitReached ? true : undefined,
    fallbackContent: batak.fallbackContent === true ? true : undefined,
    outputTokenLimitKind: OUTPUT_TOKEN_LIMIT_KINDS.find((kind) => kind === batak.outputTokenLimitKind),
    operationLogs,
    steer: batak.steer === true ? true : undefined,
    inference: getInferenceMeta(batak.inference),
  };
}

function getInferenceMeta(inference: unknown): InferenceMetadata | undefined {
  if (
    !isRecord(inference) ||
    typeof inference.provider !== 'string' ||
    typeof inference.requestedModel !== 'string'
  ) {
    return undefined;
  }

  return {
    provider: inference.provider,
    requestedModel: inference.requestedModel,
    ...(typeof inference.resolvedModel === 'string'
      ? { resolvedModel: inference.resolvedModel }
      : {}),
  };
}

export function applyInferenceMeta(message: Message, batakMeta: BatakMessageMeta): void {
  if (message.role === 'assistant' && batakMeta.inference) {
    message.metadata.inference = batakMeta.inference;
  }
}

export function getBatakActiveRunId(update: { _meta?: unknown }): string | null | undefined {
  if (!isRecord(update._meta)) {
    return undefined;
  }

  const batak = update._meta.batak;
  if (!isRecord(batak) || !('activeRunId' in batak)) {
    return undefined;
  }

  return typeof batak.activeRunId === 'string' || batak.activeRunId === null
    ? batak.activeRunId
    : undefined;
}

export function getBatakQueuedSteer(update: { _meta?: unknown }): string | undefined {
  if (!isRecord(update._meta)) return undefined;
  const batak = update._meta.batak;
  if (!isRecord(batak) || !isRecord(batak.queuedSteer)) return undefined;
  return typeof batak.queuedSteer.messageId === 'string' ? batak.queuedSteer.messageId : undefined;
}

export function rawInputToArguments(rawInput: unknown): Record<string, unknown> {
  return isRecord(rawInput) ? rawInput : {};
}

export function toolIdentity(update: ToolCall | ToolCallUpdate): ToolIdentity {
  if (!isRecord(update._meta)) {
    return {};
  }

  const batak = update._meta.batak;
  if (!isRecord(batak) || !isRecord(batak.toolCall)) {
    return {};
  }

  return {
    toolName: typeof batak.toolCall.toolName === 'string' ? batak.toolCall.toolName : undefined,
    extensionName:
      typeof batak.toolCall.extensionName === 'string' ? batak.toolCall.extensionName : undefined,
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
