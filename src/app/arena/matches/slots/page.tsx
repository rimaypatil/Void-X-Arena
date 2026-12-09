'use client';

import React, { Suspense } from 'react';
import SlotsClient from '../[id]/slots/SlotsClient';

function MatchSlotsContent() {
  return <SlotsClient />;
}

export default function MatchSlotsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Tournament Slots...
        </div>
      }
    >
      <MatchSlotsContent />
    </Suspense>
  );
}

