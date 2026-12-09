// Google Forms accepts a simple URL-encoded POST without a login or a redirect
// in the visitor's tab. It does not expose a readable cross-origin receipt.
// The live "Possible Worlds" form. These IDs are public: they appear in the
// form's own page. See docs/future-event.md to point the page at another form.
export const futureFormId = '1FAIpQLSfTYMyFE4_oJt_vt4X_FxBuIFyKt0o5FEFFr1YLsjrewBZS1g';
const entries = {
  id: '1093104620',
  idea: '1556308048',
  name: '396722093',
  email: '893365551',
};

export class FutureFormService {
  static async send(
    id: string,
    data: { idea: string } | { name: string; email: string }
  ): Promise<void> {
    const body = new URLSearchParams({ [`entry.${entries.id}`]: id });
    for (const [field, value] of Object.entries(data)) {
      if (value) body.set(`entry.${entries[field as keyof typeof entries]}`, value);
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(
        `https://docs.google.com/forms/d/e/${futureFormId}/formResponse`,
        {
          method: 'POST',
          body,
          mode: 'no-cors',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          // URL-encoded bodies are ASCII. Browsers reject keepalive bodies over
          // 64 KiB; send longer notes normally, without truncating or splitting.
          keepalive: body.toString().length <= 64 * 1024,
          signal: controller.signal,
        }
      );
      if (response.type !== 'opaque' && !response.ok) throw new Error('Request failed');
    } finally {
      window.clearTimeout(timeout);
    }
  }
}
