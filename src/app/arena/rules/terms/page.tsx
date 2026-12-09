'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FileText,
  UserCheck,
  Trophy,
  CreditCard,
  Medal,
  Wallet,
  Shield,
  CheckSquare,
  HelpCircle,
  ChevronRight,
  ShieldAlert,
  Flame,
  CheckCircle2,
} from 'lucide-react';

export default function TermsAndRegulationsPage() {
  const router = useRouter();

  const handleBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      router.push('/arena/profile');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 pb-16 md:pb-12">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-void-800 sticky top-0 bg-void-950/95 backdrop-blur-md z-30 pt-1">
        <button
          onClick={handleBack}
          className="px-3 py-1.5 rounded-xl bg-void-850 hover:bg-void-800 text-void-200 border border-void-750 transition-colors flex items-center gap-1.5 text-xs font-display font-bold uppercase shrink-0 shadow-sm cursor-pointer"
          aria-label="Back to Profile"
        >
          <ArrowLeft className="w-4 h-4 text-purple-bright" />
          <span>Back</span>
        </button>

        <h1 className="font-display font-black text-sm sm:text-base text-void-100 uppercase tracking-tight truncate text-right">
          Terms & Regulations
        </h1>
      </div>

      {/* Intro Header Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-void-800 via-void-850 to-void-900 border border-purple-brand/40 shadow-purple-sm space-y-2">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-purple-bright shrink-0" />
          <h2 className="font-display font-black text-sm uppercase tracking-wider text-void-100">
            TERMS & TOURNAMENT REGULATIONS
          </h2>
        </div>
        <p className="text-xs text-void-300 font-sans leading-relaxed">
          Void X Arena ek competitive esports platform hai jahan players tournaments aur custom matches mein participate karke compete kar sakte hain. Platform ka purpose ek organized, transparent aur competitive gaming experience provide karna hai.
        </p>
      </div>

      {/* Cross-Link Banner to Fair Play Rules */}
      <div className="p-3.5 rounded-xl bg-purple-brand/15 border border-purple-brand/40 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-purple-bright shrink-0" />
          <span className="text-void-200 font-sans">
            Looking for anti-cheat & POV guidelines?
          </span>
        </div>
        <Link
          href="/arena/rules/fair-play"
          className="px-2.5 py-1 rounded-lg bg-purple-brand hover:bg-purple-accent text-white font-display font-bold text-[10px] uppercase shrink-0 transition-colors"
        >
          Fair Play Rules
        </Link>
      </div>

      {/* Terms Sections (8 Cards) */}
      <div className="space-y-3.5">
        {/* Section 1: Platform Participation */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <UserCheck className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              1. PLATFORM PARTICIPATION
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>User ko valid contender account ke saath participate karna hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Registration ke time correct account details aur Free Fire UID/IGN provide karni hogi.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Player apne account credential security ki responsibility khud rakhega.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Match/tournament join karne se pehle provided details check karna player ki responsibility hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 2: Tournament & Match Registration */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <Trophy className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              2. TOURNAMENT & MATCH REGISTRATION
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Available tournaments/matches app ke Matches section mein display honge.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Player available tournament ko select karke join kar sakta hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Agar entry fee applicable hai, payment successful hone ke baad participation confirm hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Successful registration ke baad player ka naam enrolled participants list mein appear ho sakta hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Match details, timing aur Room ID ko player ko regularly check karna chahiye.</span>
            </li>
          </ul>
        </div>

        {/* Section 3: Entry Fees & Payments */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <CreditCard className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              3. ENTRY FEES & PAYMENTS
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Applicable entry fee match/tournament ke according vary kar sakti hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Payment karne se pehle player ko amount aur tournament details verify karni chahiye.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Successful payment ke baad registration system mein participation record create hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Failed or incomplete payments ko successful tournament registration nahi maana jayega.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Payment-related issues ke liye Help & Room ID Support section use karein.</span>
            </li>
          </ul>
        </div>

        {/* Section 4: Results & Prizes */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <Medal className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              4. RESULTS & PRIZES
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Tournament results management/admin verification ke baad update kiye jayenge.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Eligible winners ko applicable prize/reward diya jayega.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Prize distribution official result verification ke basis par hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Prize status aur wallet balance app mein reflect kiya ja sakta hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Any dispute should be reported through Support within the specified timeframe.</span>
            </li>
          </ul>
        </div>

        {/* Section 5: Wallet & Withdrawals */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <Wallet className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              5. WALLET & WITHDRAWALS
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Wallet mein eligible rewards/earnings reflect ho sakte hain.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Player wallet balance ko app ke Wallet section se check kar sakta hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Withdrawal ke liye platform ke available requirements follow karne honge.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Payment/withdrawal problems ke liye support team se contact karein.</span>
            </li>
          </ul>
        </div>

        {/* Section 6: Platform & Management */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <Shield className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              6. PLATFORM & MANAGEMENT
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Management tournament schedules, match details aur platform content ko update/change kar sakti hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Technical issues, platform maintenance ya unexpected circumstances ke case mein tournament details change, postpone ya cancel ho sakti hain.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Management may review match-related information/evidence when required for verification.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Final decisions regarding tournament administration follow published rules and verification process.</span>
            </li>
          </ul>
        </div>

        {/* Section 7: Player Responsibility */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <CheckSquare className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              7. PLAYER RESPONSIBILITY
            </h3>
          </div>
          <ul className="space-y-1.5 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Account information accurate rakhein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Match/tournament details carefully check karein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Payment confirmation verify karein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Room ID aur match timing check karein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Support issue hone par proper evidence/details provide karein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Detailed gameplay and anti-cheat rules follow karein.</span>
            </li>
          </ul>
        </div>

        {/* Section 8: Support Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-void-850 via-void-900 to-purple-brand/20 border border-purple-brand/50 shadow-purple-sm space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2 text-purple-bright">
            <HelpCircle className="w-4 h-4" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              8. HELP & SUPPORT
            </h3>
          </div>
          <p className="text-xs text-void-300 font-sans leading-relaxed">
            Agar aapko Room ID, Match, Payment, Wallet, Account ya technical issue hai, Help & Room ID Support section se management se contact karein.
          </p>
          <Link
            href="/arena/support"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-brand hover:bg-purple-accent text-white font-display font-bold text-xs uppercase tracking-wider transition-all shadow-purple-sm"
          >
            <span>Get Support</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Terms Acceptance Final Card */}
      <div className="p-4 rounded-2xl bg-void-900 border-2 border-purple-brand/60 text-center space-y-2.5 shadow-purple-md">
        <div className="flex items-center justify-center gap-1.5 text-purple-bright font-display font-black text-xs uppercase tracking-wider">
          <CheckCircle2 className="w-4 h-4 text-purple-bright" />
          <span>TERMS ACCEPTANCE</span>
        </div>
        <p className="text-xs text-void-300 font-sans leading-relaxed">
          Tournament ya match join karne ka matlab hai ki player ne Void X Arena ke applicable Terms & Tournament Regulations aur Fair Play & Anti-Cheat Rules ko read aur accept kiya hai.
        </p>
        <div className="pt-1 text-xs font-display font-black text-status-gold uppercase tracking-wider flex items-center justify-center gap-1">
          <span>Play fair. Follow the rules. Respect the competition.</span>
          <Flame className="w-4 h-4 text-status-gold animate-pulse" />
        </div>
      </div>
    </div>
  );
}
