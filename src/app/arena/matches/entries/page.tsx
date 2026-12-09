'use client';

import React, { Suspense } from 'react';
import EntriesClient from './EntriesClient';

export default function MatchEntriesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Match Roster...
        </div>
      }
    >
      <EntriesClient />
    </Suspense>
  );
}

