'use client';

import React, { Suspense } from 'react';
import MatchClient from '../[id]/MatchClient';

function MatchDetailContent() {
  return <MatchClient />;
}

export default function MatchDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Tournament Details...
        </div>
      }
    >
      <MatchDetailContent />
    </Suspense>
  );
}

