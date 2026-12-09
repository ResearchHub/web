// Google Forms accepts a simple URL-encoded POST without a login or a redirect
// in the visitor's tab. It does not expose a readable cross-origin receipt.
const formId = process.env.NEXT_PUBLIC_FUTURE_FORM_ID;
const entries = {
  id: process.env.NEXT_PUBLIC_FUTURE_ID_ENTRY,
  idea: process.env.NEXT_PUBLIC_FUTURE_IDEA_ENTRY,
  name: process.env.NEXT_PUBLIC_FUTURE_NAME_ENTRY,
  email: process.env.NEXT_PUBLIC_FUTURE_EMAIL_ENTRY,
};

const fields = Object.values(entries);
export const futureFormReady =
  !!formId &&
  /^[\w-]+$/.test(formId) &&
  fields.every((field) => field && /^\d+$/.test(field)) &&
  new Set(fields).size === fields.length;

export class FutureFormService {
  static async send(
    id: string,
    data: { idea: string } | { name: string; email: string }
  ): Promise<void> {
    if (!futureFormReady) throw new Error('Form is not configured');

    const body = new URLSearchParams({ [`entry.${entries.id}`]: id });
    for (const [field, value] of Object.entries(data)) {
      if (value) body.set(`entry.${entries[field as keyof typeof entries]}`, value);
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(`https://docs.google.com/forms/d/e/${formId}/formResponse`, {
        method: 'POST',
        body,
        mode: 'no-cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        // URL-encoded bodies are ASCII. Browsers reject keepalive bodies over
        // 64 KiB; send longer notes normally, without truncating or splitting.
        keepalive: body.toString().length <= 64 * 1024,
        signal: controller.signal,
      });
      if (response.type !== 'opaque' && !response.ok) throw new Error('Request failed');
    } finally {
      window.clearTimeout(timeout);
    }
  }
}
