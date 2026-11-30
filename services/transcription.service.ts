import { ApiClient } from './client';
import { transformTranscription, type TransformedTranscription } from '@/types/transcription';

/** Speech to text for the chat composers: queue a recording, then poll for its words. */
export class TranscriptionService {
  private static readonly BASE_PATH = '/api/research_ai/transcriptions/';

  /** 400 for a recording it cannot read, 429 once the daily AI budget is spent. */
  static async create(recording: Blob): Promise<TransformedTranscription> {
    const form = new FormData();
    form.append('audio', recording, 'recording.wav');
    return transformTranscription(await ApiClient.post<any>(this.BASE_PATH, form));
  }

  /** 404 once it has expired, a few minutes after it was recorded. */
  static async get(id: string): Promise<TransformedTranscription> {
    return transformTranscription(await ApiClient.get<any>(`${this.BASE_PATH}${id}/`));
  }
}
