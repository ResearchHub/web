import Image from 'next/image';
import { EDITORIAL_BOARD_ID, editors } from './lib/journalConstants';

/**
 * The editorial board in short, for a page's blue block: the editors' faces,
 * their names under them from tablet. Its label jumps to the full board
 * (EditorialBoard) further down the page.
 */
export function EditorFaces() {
  return (
    <div>
      <a
        href={`#${EDITORIAL_BOARD_ID}`}
        className="text-[13px] font-medium leading-5 hover:underline"
      >
        Editorial board
      </a>
      <ul className="mt-2.5 flex gap-2.5">
        {editors.map((editor) => (
          <li key={editor.name}>
            <Image
              src={editor.image}
              alt={editor.name}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full bg-white/10 object-cover"
            />
          </li>
        ))}
      </ul>
      <p className="mt-2.5 hidden text-[13px] leading-[1.45] text-white/85 tablet:block">
        {editors.map((editor, index) => (
          <span key={editor.name}>
            {index > 0 && ', '}
            <span className="whitespace-nowrap">{editor.name.replace(/, PhD$/, '')}</span>
            {editor.role === 'Chief Editor' && ' (Chief Editor)'}
          </span>
        ))}
      </p>
    </div>
  );
}
