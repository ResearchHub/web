import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { RESEARCH } from '../data/content';
import { Lead, Section, SectionHead } from './Parts';

/** The project's position paper, named in the paragraph and linked to it. */
function Ref({ title, url }: { title: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[var(--k-text)] underline decoration-[color:var(--k-warm)] underline-offset-4 transition-colors hover:text-[var(--k-amber)]"
    >
      {title}
    </a>
  );
}

/**
 * Right under the hero: the project behind the call, in its own framing, with
 * its own figure of the body's perforators (a still from its site; the figure
 * links there) and a way to its research page, which the funder asked to
 * have linked prominently. The figure comes first: above the text on phones,
 * on its left from tablet up.
 */
export function Research() {
  return (
    <Section id="research" labelledBy="research-title" className="pt-6 tablet:pt-12">
      <div className="grid grid-cols-1 items-center gap-x-16 gap-y-10 tablet:grid-cols-12">
        <figure className="k-reveal tablet:col-span-5">
          <a
            href={RESEARCH.siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block overflow-hidden rounded-[20px] border border-[color:var(--k-line-2)] shadow-[0_30px_80px_-40px_rgb(0_0_0/0.9)]"
          >
            <Image
              src={RESEARCH.image.src}
              width={RESEARCH.image.width}
              height={RESEARCH.image.height}
              alt="A human figure drawn as points of light: the body’s perforators, small arteries that pierce the fascia."
              sizes="(min-width: 768px) 40vw, 100vw"
              className="block h-auto w-full transition-transform duration-700 group-hover:scale-[1.02]"
            />
          </a>
          <figcaption className="mt-3 text-[13px] text-[var(--k-mute)]">
            The body’s perforators, from Knots of Existence. Positions are representative.
          </figcaption>
        </figure>

        <div className="tablet:col-span-7">
          <SectionHead id="research-title">
            The research behind the <em>call.</em>
          </SectionHead>
          {/* The project's own framing (its About page), without naming its
              author, who prefers to stay anonymous. The paper makes the case
              for one answer, which "is untested", beside six alternatives at
              their strongest: the page must not read as backing one answer. */}
          <Lead>
            Knots of Existence is an open visualisation of one question: what, physically, is the
            thing a foam roller finds and the breath releases? Its position paper,{' '}
            <Ref {...RESEARCH.paper} />, makes the case from established physiology that a knot is a
            small artery held shut by its own wall where it pierces the fascia. It is untested, and
            the paper sets out six alternatives at their strongest and what would refute it.
          </Lead>
          <a
            href={RESEARCH.url}
            target="_blank"
            rel="noopener noreferrer"
            className="k-reveal k-btn k-btn-line mt-8 h-[52px] px-7 text-[15.5px]"
          >
            Read the research
            <ArrowUpRight aria-hidden className="h-4 w-4" strokeWidth={2.2} />
          </a>
        </div>
      </div>
    </Section>
  );
}
