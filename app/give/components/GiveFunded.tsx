import { FundedWall } from '@/components/Home/FundedWall';

/** The scientists ResearchHub has funded: their faces, then their universities, as on /token. */
export function GiveFunded() {
  return (
    <section aria-labelledby="give-funded-title" className="flex flex-col gap-2">
      <h2
        id="give-funded-title"
        className="text-[32px] font-bold tracking-[-0.03em] text-navy tablet:!text-[40px]"
      >
        The scientists we fund
      </h2>
      <p className="text-lg text-gray-600">At universities and institutes around the world.</p>
      <FundedWall className="mt-8" />
    </section>
  );
}
