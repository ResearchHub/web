import Image from 'next/image';

/**
 * Who runs the call with ResearchHub, above the headline: OpenAlex's own
 * lockup (mark and name), linked to its site.
 */
export function Collaborator() {
  return (
    <div className="a-rise mb-5 tablet:mb-7">
      <a
        href="https://openalex.org"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex flex-wrap items-center gap-x-3 gap-y-1.5 transition-opacity hover:opacity-70"
      >
        <span className="text-[14px] text-[var(--a-soft)] tablet:text-[15px]">
          In collaboration with
        </span>
        <Image
          src="/logos/openalex-wordmark.png"
          alt="OpenAlex"
          width={879}
          height={160}
          sizes="150px"
          priority
          className="h-[23px] w-auto tablet:h-[27px]"
        />
      </a>
    </div>
  );
}
