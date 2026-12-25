import {
  client,
  methods,
  type ClientConnection,
  type CreateElicitationRequest,
  type CreateElicitationResponse,
  type RequestPermissionRequest,
  type RequestPermissionResponse,
  type SessionNotification,
  type Stream,
} from '@agentclientprotocol/sdk/unstable';
import {
  BATAK_EXT_AGENT_REQUESTS,
  BATAK_EXT_NOTIFICATIONS,
  BatakExtClient,
  type BatakSessionNotification_unstable,
  type ProviderDeviceCodeNotification_unstable,
  type RecipeParamsResponse_unstable,
  type RequestRecipeParams_unstable,
  zBatakSessionNotification_unstable,
  zProviderDeviceCodeNotification_unstable,
  zRequestRecipeParams_unstable,
} from '@aaif/batak-acp-client';

const [batakSessionUpdate, providerDeviceCode] = BATAK_EXT_NOTIFICATIONS;
const [batakRecipeParamsRequest] = BATAK_EXT_AGENT_REQUESTS;

export type BatakAcpCallbacks = {
  requestPermission: (request: RequestPermissionRequest) => Promise<RequestPermissionResponse>;
  sessionUpdate: (notification: SessionNotification) => Promise<void>;
  createElicitation: (request: CreateElicitationRequest) => Promise<CreateElicitationResponse>;
  unstable_sessionRecipeRequestParams: (
    request: RequestRecipeParams_unstable
  ) => Promise<RecipeParamsResponse_unstable>;
  unstable_sessionUpdate: (notification: BatakSessionNotification_unstable) => Promise<void>;
  unstable_providerDeviceCode: (
    notification: ProviderDeviceCodeNotification_unstable
  ) => Promise<void>;
};

export type BatakAcpClient = {
  connection: ClientConnection;
  batak: BatakExtClient;
};

export function connectBatakAcpClient(
  stream: Stream,
  callbacks: BatakAcpCallbacks
): BatakAcpClient {
  const app = client({ name: 'batak' })
    .onRequest(methods.client.session.requestPermission, (context) =>
      callbacks.requestPermission(context.params)
    )
    .onNotification(methods.client.session.update, (context) =>
      callbacks.sessionUpdate(context.params)
    )
    .onRequest(methods.client.elicitation.create, (context) =>
      callbacks.createElicitation(context.params)
    )
    .onRequest(batakRecipeParamsRequest.method, zRequestRecipeParams_unstable, (context) =>
      callbacks.unstable_sessionRecipeRequestParams(context.params)
    )
    .onNotification(batakSessionUpdate.method, zBatakSessionNotification_unstable, (context) =>
      callbacks.unstable_sessionUpdate(context.params)
    )
    .onNotification(
      providerDeviceCode.method,
      zProviderDeviceCodeNotification_unstable,
      (context) => callbacks.unstable_providerDeviceCode(context.params)
    );

  const connection = app.connect(stream);
  const batak = new BatakExtClient(connection.agent);

  return { connection, batak };
}
