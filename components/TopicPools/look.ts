/** The pool pages' display face, loaded by app/pools/layout.tsx. Elsewhere the text stays in Geist. */
export const DISPLAY = 'font-[family-name:var(--font-pools-display)] font-bold tracking-[-0.035em]';

export const SECTION_TITLE = `${DISPLAY} text-[30px] leading-[1.05] text-navy tablet:!text-[44px]`;

/** Colors of the questions sharing a round, in the split bar and the pictures of it. No yellow: that is backers' money. */
export const SHARE_COLORS = [
  { fill: 'bg-primary-500', ink: 'text-white' },
  { fill: 'bg-navy', ink: 'text-white' },
  { fill: 'bg-[#a9c1ff]', ink: 'text-navy' },
  { fill: 'bg-[#0f8f6b]', ink: 'text-white' },
  { fill: 'bg-[#e3175f]', ink: 'text-white' },
] as const;

export const shareColor = (index: number) => SHARE_COLORS[index % SHARE_COLORS.length];
