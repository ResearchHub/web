import { HomeHero } from '../HomeHero';
import type { OpenFunding } from '../useOpenFunding';
import { HeroAskAnswer } from './HeroAskAnswer';
import { HeroBesideActivity } from './HeroBesideActivity';
import { HeroCentered } from './HeroCentered';
import { HeroLive } from './HeroLive';
import { HeroToggle } from './HeroToggle';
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
  if (hero === 'centered') return <HeroCentered />;
  if (hero === 'column') return <HeroBesideActivity />;
  if (hero === 'toggle') return <HeroToggle openFunding={openFunding} />;
  return <HomeHero />;
}
