import { createTransformer, type BaseTransformed } from './transformer';

/** The longest recording the server takes. */
export const MAX_RECORDING_SECONDS = 180;

export interface Transcription {
  id: string;
  status: 'pending' | 'ready' | 'failed';
  /** Set once ready; empty when nothing was said. */
  text: string | null;
}

export type TransformedTranscription = Transcription & BaseTransformed;

export const transformTranscription = createTransformer<any, Transcription>((raw) => ({
  id: raw.id,
  status: raw.status,
  text: raw.text ?? null,
}));
