'use client';

import FutureField from '@/components/future/FutureField';
import { Earthport } from '@/components/future/art/OrbitalCities';

export default function EarthportPage() {
  return <FutureField edition="earthport" Art={Earthport} />;
}
