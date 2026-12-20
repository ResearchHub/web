import { SiteFooter } from '@/app/layouts/components/SiteFooter';
import { TokenLanding } from './components/TokenLanding';

/** ResearchCoin's landing page; /researchcoin shows it too. */
export default function TokenPage() {
  return (
    <>
      <TokenLanding />
      <SiteFooter />
    </>
  );
}
