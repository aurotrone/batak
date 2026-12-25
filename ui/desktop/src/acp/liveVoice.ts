import type {
  LiveVoiceAvailabilityResponse_unstable,
  LiveVoiceStartResponse_unstable,
} from '@aaif/batak-acp-client';
import { getAcpClient } from './acpConnection';

export async function acpGetLiveVoiceAvailability(
  sessionId?: string
): Promise<LiveVoiceAvailabilityResponse_unstable> {
  const { batak } = await getAcpClient();
  return batak.sessionLiveVoiceAvailability_unstable(sessionId ? { sessionId } : {});
}

export async function acpStartLiveVoice(
  sessionId: string,
  offerSdp: string
): Promise<LiveVoiceStartResponse_unstable> {
  const { batak } = await getAcpClient();
  return batak.sessionLiveVoiceStart_unstable({
    sessionId,
    offerSdp,
  });
}

export async function acpStopLiveVoice(sessionId: string, interactionId: string): Promise<void> {
  const { batak } = await getAcpClient();
  await batak.sessionLiveVoiceStop_unstable({ sessionId, interactionId });
}
