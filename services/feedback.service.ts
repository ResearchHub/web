import { ApiClient } from './client';

export interface FeedbackInput {
  message: string;
  /** Where to reply, from a visitor. Signed in, replies go to the account's email. */
  email?: string;
  /** The path of the page it was written on. */
  page?: string;
}

export class FeedbackService {
  /** Sends the feedback to the team (Slack, or email). Works signed in or out. */
  static async send({ message, email = '', page = '' }: FeedbackInput): Promise<void> {
    await ApiClient.post('/api/feedback/', { message, email, page });
  }
}
