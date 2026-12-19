'use client';

import { type ReactNode, useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { ZoomableImages } from '@/components/ui/ZoomableImages';
import { PostBlockEditor } from '@/components/work/PostBlockEditor';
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

const BODY_CLASS = '!border-0 !shadow-none !rounded-none !p-0 !mb-0 !bg-transparent';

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
  /**
   * From 1280px up, a list of the sections at the left of the text, stuck as
   * it scrolls, marking the one being read; a click goes to its section.
   */
  outline?: boolean;
  /** Above the text, across its column. */
  lead?: ReactNode;
  /**
   * In place of `lead` where the contents show: at the top of their column,
   * scrolling away as the contents stay.
   */
  outlineLead?: ReactNode;
}

/**
 * The document's contents, beside it: each section's title, the one being
 * read marked. Which one is being read: the last whose heading has passed the
 * top third of the screen.
 */
function SectionOutline({
  titles,
  ids,
  lead,
}: {
  titles: string[];
  ids: string[];
  lead?: ReactNode;
}) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    // On scroll rather than on crossings: a fast scroll can jump past a
    // heading without it ever crossing a band, and the page scrolls inside a
    // container, so listen in the capture phase to hear it.
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      let last = 0;
      ids.forEach((id, index) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) last = index;
      });
      setCurrent(last);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);

  return (
    <nav aria-label="Contents" className="hidden xl:block">
      {lead}
      <div className="sticky top-[calc(54px+1.5rem)] pt-4">
        <p className="mb-2 px-2.5 text-[13px] font-semibold text-gray-900">Contents</p>
        <ol className="flex flex-col gap-0.5">
          {titles.map((title, index) => (
            <li key={ids[index]}>
              <button
                type="button"
                aria-current={current === index ? 'location' : undefined}
                onClick={() =>
                  document
                    .getElementById(ids[index])
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className={cn(
                  'block w-full rounded-md px-2.5 py-1.5 text-left text-[13.5px] leading-[19px] transition-colors',
                  current === index
                    ? 'bg-primary-50 font-semibold text-primary-700'
                    : index < current
                      ? 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                {title}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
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
  outline = false,
  lead,
  outlineLead,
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
      <>
        {lead}
        <ZoomableImages className="py-6">
          <PostBlockEditor content={body} className={BODY_CLASS} />
        </ZoomableImages>
      </>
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
          <PostBlockEditor content={intro} className={BODY_CLASS} />
        </div>
      )}
      {sections.map((section, index) => {
        const isOpen = allOpen || open.has(index);
        const bodyId = `${idPrefix}-section-${index}`;
        return (
          <section key={index} className="border-b border-gray-200">
            {/* Clear of the tabs stuck over the page when the outline goes here. */}
            <h2 id={headingIds[index]} className="scroll-mt-[70px]">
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
                <PostBlockEditor content={section.html} className={BODY_CLASS} />
              )}
            </div>
          </section>
        );
      })}
    </ZoomableImages>
  );

  if (!outline || sections.length < 2) {
    return (
      <>
        {lead}
        {text}
      </>
    );
  }
  return (
    <>
      {lead && <div className="xl:hidden">{lead}</div>}
      <div className="xl:grid xl:grid-cols-[184px_minmax(0,1fr)] xl:gap-8">
        <SectionOutline
          titles={sections.map((s) => s.title)}
          ids={headingIds}
          lead={outlineLead ?? lead}
        />
        {text}
      </div>
    </>
  );
}
