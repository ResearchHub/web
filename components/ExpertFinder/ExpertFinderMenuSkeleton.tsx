'use client';

import { FC } from 'react';

export const ExpertFinderMenuSkeleton: FC = () => (
  <div className="w-full animate-pulse pb-4 tablet:!max-w-sm">
    <div className="h-3 w-24 bg-gray-200 rounded mb-2" />
    <div className="flex items-center justify-between w-full px-4 py-2 border border-gray-300 rounded-lg">
      <div className="flex items-center space-x-2">
        <div className="h-4 w-4 bg-gray-200 rounded" />
        <div className="h-4 w-16 bg-gray-200 rounded" />
      </div>
      <div className="h-4 w-4 bg-gray-200 rounded" />
    </div>
  </div>
);
