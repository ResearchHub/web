/**
 * Structured data (schema.org JSON-LD) for search engines and AI agents.
 *
 * It has to be a `<script type="application/ld+json">` in the page: Next's
 * `metadata.other` writes `<meta name="application/ld+json">`, which no
 * parser reads. `<` is escaped so text from the API can't close the tag.
 */
export function JsonLd({ data }: Readonly<{ data: object }>) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
