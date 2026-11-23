import { HomeHero } from '../HomeHero';
import type { OpenFunding } from '../useOpenFunding';
import { HeroAskAnswer } from './HeroAskAnswer';
import { HeroLive } from './HeroLive';
import { HeroTwoDoors } from './HeroTwoDoors';
import type { HomeHeroKey } from './homeHeroes';

export function HomeHeroVariant({
  hero,
  openFunding,
}: {
  readonly hero: HomeHeroKey;
  readonly openFunding: OpenFunding;
}) {
  if (hero === 'ask-answer') return <HeroAskAnswer />;
  if (hero === 'doors') return <HeroTwoDoors openFunding={openFunding} />;
  if (hero === 'live') return <HeroLive openFunding={openFunding} />;
  return <HomeHero />;
}
