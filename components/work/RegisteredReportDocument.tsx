import { removeTitleFromHTML } from '@/components/Editor/lib/utils/documentTitle';
import { DOCUMENT_BODY_CLASS } from './lib/documentBody';
import { PostBlockEditor } from './PostBlockEditor';
import type { RegisteredReportWork } from '@/types/registeredReport';

interface RegisteredReportDocumentProps {
  work: RegisteredReportWork;
  content?: string;
}

/**
 * The report's text on the page itself, as a proposal's is, without a card
 * around it. Its title heading is left out: the hero over the page has it.
 */
export function RegisteredReportDocument({
  work,
  content,
}: Readonly<RegisteredReportDocumentProps>) {
  const contentJson = serializeTipTapJson(work.fullJson);
  const formattedContent = removeTitleFromHTML(content || work.previewContent || '');
  const renderContent = () => {
    if (contentJson) {
      return (
        <PostBlockEditor
          contentJson={contentJson}
          editable={false}
          className={DOCUMENT_BODY_CLASS}
        />
      );
    }
    if (formattedContent.trim()) {
      return (
        <PostBlockEditor
          content={formattedContent}
          editable={false}
          className={DOCUMENT_BODY_CLASS}
        />
      );
    }
    if (work.abstract) {
      return (
        <article className="prose max-w-none">
          <p>{work.abstract}</p>
        </article>
      );
    }

    return <p className="text-gray-500">No content available</p>;
  };

  return <div className="mt-6">{renderContent()}</div>;
}

/**
 * The editor's JSON as a string, without the level-1 heading it opens with,
 * the document's title. Undefined when there is nothing left to show.
 */
function serializeTipTapJson(content: unknown): string | undefined {
  if (!content) return undefined;

  try {
    const parsed = typeof content === 'string' ? JSON.parse(content) : content;
    if (!parsed || typeof parsed !== 'object') return undefined;

    const document = parsed as { content?: { type?: string; attrs?: { level?: number } }[] };
    if (!Array.isArray(document.content) || document.content.length === 0) return undefined;

    const [first, ...rest] = document.content;
    const opensWithTitle = first?.type === 'heading' && first.attrs?.level === 1;
    if (!opensWithTitle) return JSON.stringify(parsed);
    if (rest.length === 0) return undefined;
    return JSON.stringify({ ...parsed, content: rest });
  } catch {
    return undefined;
  }
}
