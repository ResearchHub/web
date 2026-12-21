'use client';

import { useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ZoomableImages } from '@/components/ui/ZoomableImages';
import { PostBlockEditor } from '@/components/work/PostBlockEditor';
import { DOCUMENT_BODY_CLASS } from '@/components/work/lib/documentBody';
import { removeTitleFromHTML } from '@/components/Editor/lib/utils/documentTitle';
import { decodeHtmlEntities, stripHtml } from '@/utils/stringUtils';
import { cn } from '@/utils/styles';
import { useMediaQuery } from '@/hooks/useMediaQuery';

interface Section {
  title: string;
  html: string;
}

/**
 * Split a document's body at its top-level headings: its h2s, or its h3s when
 * it has none, so a section keeps its own subsections. Text before the first
 * heading comes back as `intro`; a body with no headings has no sections.
 *
 * The editor writes headings at the top level of the body, never inside
 * another element, so cutting the HTML string at them never splits one.
 */
function splitSections(html: string): { body: string; intro: string; sections: Section[] } {
  // The title shows on the cover, so the body drops its own.
  const body = removeTitleFromHTML(html).trim();
  const level = /<h2[\s>]/i.test(body) ? 2 : 3;
  const heading = new RegExp(`^<h${level}[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'i');
  const chunks = body.split(new RegExp(`(?=<h${level}[\\s>])`, 'i'));
  // A body that opens on a heading has no intro: split() never yields an
  // empty first piece for a match at the very start.
  const intro = heading.test(chunks[0] ?? '') ? '' : (chunks.shift() ?? '');
  const sections = chunks.map((chunk) => {
    const match = chunk.match(heading);
    return {
      title: decodeHtmlEntities(stripHtml(match?.[1] ?? '')),
      html: match ? chunk.slice(match[0].length) : chunk,
    };
  });
  return { body, intro: intro.trim(), sections };
}

const openFirstSection = (_title: string, index: number) => index === 0;

interface DocumentSectionsProps {
  /** The body as HTML. */
  content?: string;
  /** Shown instead when there is no body. */
  emptyText: string;
  /** Which sections start open; the first, unless the page says otherwise. */
  isOpenByDefault?: (title: string, index: number) => boolean;
  /**
   * From desktop width (1024px) up, every section stays open and its heading
   * no longer folds it; narrower screens keep the toggles.
   */
  openOnDesktop?: boolean;
}

/**
 * A work's body as sections that open and close, one per heading. Each
 * section's text is rendered the first time it opens and kept after that. A
 * click on an image opens it full screen.
 */
export function DocumentSections({
  content,
  emptyText,
  isOpenByDefault = openFirstSection,
  openOnDesktop = false,
}: DocumentSectionsProps) {
  const idPrefix = useId();
  const { body, intro, sections } = useMemo(() => splitSections(content ?? ''), [content]);
  const [open, setOpen] = useState<Set<number>>(
    () => new Set(sections.flatMap((s, i) => (isOpenByDefault(s.title, i) ? [i] : [])))
  );
  const [rendered, setRendered] = useState<Set<number>>(() => new Set(open));
  // Unknown until hydration, so the server's HTML already lays the sections
  // out open on desktop (the `lg:` classes below) and the text fills in after.
  const isDesktop = useMediaQuery('(min-width: 1024px)') === true;
  const allOpen = openOnDesktop && isDesktop;
  const headingIds = useMemo(
    () => sections.map((_, index) => `${idPrefix}-heading-${index}`),
    [sections, idPrefix]
  );

  if (!content) {
    return <p className="text-gray-500 py-12 text-center">{emptyText}</p>;
  }

  if (sections.length === 0) {
    return (
      <ZoomableImages className="py-6">
        <PostBlockEditor content={body} className={DOCUMENT_BODY_CLASS} />
      </ZoomableImages>
    );
  }

  const toggle = (index: number) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
    setRendered((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
  };

  const text = (
    <ZoomableImages className="min-w-0 pb-6">
      {intro && (
        <div className="border-b border-gray-200 py-4">
          <PostBlockEditor content={intro} className={DOCUMENT_BODY_CLASS} />
        </div>
      )}
      {sections.map((section, index) => {
        const isOpen = allOpen || open.has(index);
        const bodyId = `${idPrefix}-section-${index}`;
        return (
          <section key={index} className="border-b border-gray-200">
            {/* Clear of the tabs stuck over the page; the page's outline finds it by its mark. */}
            <h2 id={headingIds[index]} data-section-heading className="scroll-mt-[70px]">
              {/* Inert while every section is open: there is nothing to fold. */}
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={bodyId}
                disabled={allOpen}
                onClick={() => toggle(index)}
                className={cn(
                  'flex h-14 w-full items-center justify-between gap-3 text-left text-[17px] font-semibold text-gray-900',
                  openOnDesktop && 'lg:cursor-default'
                )}
              >
                {section.title}
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    'h-5 w-5 shrink-0 text-gray-500 transition-transform',
                    isOpen && 'rotate-180',
                    openOnDesktop && 'lg:hidden'
                  )}
                />
              </button>
            </h2>
            <div
              id={bodyId}
              className={cn('pb-4', !isOpen && (openOnDesktop ? 'hidden lg:block' : 'hidden'))}
            >
              {(allOpen || rendered.has(index)) && (
                <PostBlockEditor content={section.html} className={DOCUMENT_BODY_CLASS} />
              )}
            </div>
          </section>
        );
      })}
    </ZoomableImages>
  );

  return text;
}
