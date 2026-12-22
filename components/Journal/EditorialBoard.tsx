'use client';

import { GraduationCap, Linkedin, Mail } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { ListHeading } from '@/components/Home/ListControls';
import { Avatar } from '@/components/ui/Avatar';
import { EDITORIAL_BOARD_ID, type Editor, editors } from './lib/journalConstants';

const LINK_CLASS =
  'flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-white hover:text-primary-600';

/** One editor: face, name, role and where they work, then how to reach them. */
function EditorTile({ editor }: { readonly editor: Editor }) {
  const email = editor.socialLinks.email;
  const copyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      toast.success(`Copied ${email}`);
    } catch {
      toast.error('Could not copy the email address.');
    }
  };

  return (
    <li className="flex w-[212px] shrink-0 snap-start flex-col bg-gray-50 p-4 tablet:!w-auto tablet:!p-5">
      <div className="shrink-0">
        <Avatar
          src={typeof editor.image === 'string' ? editor.image : ''}
          alt={editor.name}
          size={56}
          authorId={editor.authorId ? Number(editor.authorId) : undefined}
          disableTooltip
        />
      </div>
      <div className="mt-3.5 flex min-w-0 flex-1 flex-col tablet:!mt-4">
        <p className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-navy">
          {editor.name}
        </p>
        <p className="mt-0.5 text-[13px] font-medium text-primary-600">{editor.role}</p>
        {editor.affiliation && (
          <p className="mt-0.5 text-[13px] leading-snug text-navy/60">{editor.affiliation}</p>
        )}
        <div className="-ml-1.5 mt-auto flex gap-0.5 pt-2">
          {email && (
            <button
              type="button"
              onClick={copyEmail}
              aria-label={`Copy ${editor.name}'s email`}
              title={email}
              className={LINK_CLASS}
            >
              <Mail className="h-4 w-4" aria-hidden />
            </button>
          )}
          {editor.socialLinks.linkedin && (
            <a
              href={editor.socialLinks.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${editor.name} on LinkedIn`}
              className={LINK_CLASS}
            >
              <Linkedin className="h-4 w-4" aria-hidden />
            </a>
          )}
          {editor.socialLinks.scholar && (
            <a
              href={editor.socialLinks.scholar}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${editor.name} on Google Scholar`}
              className={LINK_CLASS}
            >
              <GraduationCap className="h-4 w-4" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * The journal's editors, who also accept the peer reviews: a list heading,
 * then a tile each, five across on a wide screen and a row to swipe on a
 * phone, so what is under them stays near.
 */
export function EditorialBoard({ lead }: { readonly lead?: string }) {
  return (
    <section
      id={EDITORIAL_BOARD_ID}
      aria-labelledby="editorial-board-title"
      // Clear of the phone's top bar, which the page scrolls under.
      className="scroll-mt-[calc(var(--top-bar-height)+1rem)] tablet:!scroll-mt-4"
    >
      <ListHeading id="editorial-board-title" title="Editorial board" />
      {lead && <p className="-mt-3 mb-5 text-[14.5px] text-navy/60">{lead}</p>}
      <ul className="-mx-4 flex snap-x scroll-pl-4 gap-2 overflow-x-auto px-4 scrollbar-hide tablet:!mx-0 tablet:!grid tablet:!grid-cols-3 tablet:!gap-3 tablet:!overflow-visible tablet:!px-0 right-sidebar:!grid-cols-5">
        {editors.map((editor) => (
          <EditorTile key={editor.name} editor={editor} />
        ))}
      </ul>
    </section>
  );
}
