import { create, fromBinary, toBinary, type MessageInitShape } from "@bufbuild/protobuf";
import {
  SubmitVoiceRequestSchema,
  SubmitVoiceResponseSchema,
  type SubmitVoiceRequest,
  type SubmitVoiceResponse,
} from "@/lib/gen/seedwork/v1/voice_pb";

export const PROTOBUF = "application/x-protobuf";

export type VoiceRequestInit = MessageInitShape<typeof SubmitVoiceRequestSchema>;
export type VoiceResponseInit = MessageInitShape<typeof SubmitVoiceResponseSchema>;

export function encodeVoiceRequest(init: VoiceRequestInit): Uint8Array {
  return toBinary(SubmitVoiceRequestSchema, create(SubmitVoiceRequestSchema, init));
}

export function decodeVoiceRequest(bytes: Uint8Array): SubmitVoiceRequest {
  return fromBinary(SubmitVoiceRequestSchema, bytes);
}

export function encodeVoiceResponse(init: VoiceResponseInit): Uint8Array {
  return toBinary(SubmitVoiceResponseSchema, create(SubmitVoiceResponseSchema, init));
}

export function decodeVoiceResponse(bytes: Uint8Array): SubmitVoiceResponse {
  return fromBinary(SubmitVoiceResponseSchema, bytes);
}
