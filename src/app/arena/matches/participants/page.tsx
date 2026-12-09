'use client';

import React, { Suspense } from 'react';
import ParticipantsClient from '../[id]/participants/ParticipantsClient';

function MatchParticipantsContent() {
  return <ParticipantsClient />;
}

export default function MatchParticipantsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-void-300 font-display uppercase animate-pulse">
          Loading Tournament Contenders...
        </div>
      }
    >
      <MatchParticipantsContent />
    </Suspense>
  );
}

