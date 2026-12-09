'use client';

import React, { Suspense } from 'react';
import ScoreboardClient from './ScoreboardClient';

export default function MatchScoreboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Official Scoreboard...
        </div>
      }
    >
      <ScoreboardClient />
    </Suspense>
  );
}

