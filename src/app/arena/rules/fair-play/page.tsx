'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ShieldAlert,
  Video,
  Smartphone,
  ShieldX,
  Users,
  Gamepad2,
  Trophy,
  Wallet,
  Wifi,
  Server,
  AlertTriangle,
  Flame,
  CheckCircle2,
  XCircle,
  Lock,
} from 'lucide-react';

export default function FairPlayRulesPage() {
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
          Fair Play & Anti-Cheat Rules
        </h1>
      </div>

      {/* Intro Warning Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-void-850 via-void-900 to-purple-brand/15 border border-purple-brand/40 shadow-purple-sm space-y-2">
        <div className="flex items-center gap-2 text-purple-bright">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <h2 className="font-display font-black text-xs sm:text-sm uppercase tracking-wider text-void-100">
            ESPORTS INTEGRITY & FAIR PLAY
          </h2>
        </div>
        <p className="text-xs text-void-300 leading-relaxed font-sans">
          Sabhi players ke liye safe, fair aur competitive gaming environment maintain karne ke liye neeche diye gaye rules follow karna mandatory hai. Kisi bhi rule ko break karne par penalty, disqualification ya permanent ban ho sakta hai.
        </p>
      </div>

      {/* Rules List (10 Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Section 1: POV & Screen Recording */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Video className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              1. POV & SCREEN RECORDING
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Har player ko apne match ka POV / proper full screen recording match ke baad kam se kam{' '}
                <strong className="text-status-gold font-display uppercase px-1 py-0.5 rounded bg-status-gold/10 border border-status-gold/30">
                  24 HOURS
                </strong>{' '}
                tak safe rakhna mandatory hai.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Management 24 hours ke andar kisi bhi time POV maang sakti hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                POV maange jaane ke baad agar player POV provide nahi karta, toh uska account permanently ban kiya ja sakta hai.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Replay POV ke replacement ke roop mein accept nahi hoga. Sirf proper screen recording valid hogi.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Chahe host ne turant POV na maanga ho, phir bhi player ko recording 24 hours tak safe rakhni hogi.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Agar kisi player se POV 2 baar maanga ja chuka hai aur player ne provide nahi kiya, toh permanent ban lag sakta hai.
              </span>
            </li>
          </ul>
        </div>

        {/* Section 2: Device Verification */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Smartphone className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              2. DEVICE VERIFICATION
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Agar kisi player ko Device Check ke liye bulaya jata hai, toh player ko same phone/device lekar aana hoga jisme usne match khela tha.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Player ko management ke reasonable verification requests mein cooperate karna mandatory hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Device check ke time different device use karna suspicious activity maana ja sakta hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 3: Hacks, Cheats & Unfair Files */}
        <div className="p-4 rounded-2xl bg-status-danger/10 border border-status-danger/40 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-status-danger/30 pb-2 text-status-danger">
            <div className="p-1.5 rounded-lg bg-status-danger/20 border border-status-danger/40">
              <ShieldX className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-status-danger">
              3. HACKS, CHEATS & UNFAIR FILES
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-status-danger font-bold select-none">•</span>
              <span>
                Kisi bhi type ke hacks, scripts, modified game files, injectors, unauthorized applications, exploits ya unfair advantages ka use strictly prohibited hai.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-status-danger font-bold select-none">•</span>
              <span>
                Jo player hacks ya unfair files use karte hue pakda jayega, usko{' '}
                <strong className="text-status-danger font-display uppercase px-1 py-0.5 rounded bg-status-danger/20 border border-status-danger/50">
                  DIRECT PERMANENT BAN
                </strong>{' '}
                diya jayega.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-status-danger font-bold select-none">•</span>
              <span>
                Confirmed cheating cases mein{' '}
                <strong className="text-status-danger font-display uppercase px-1 py-0.5 rounded bg-status-danger/20 border border-status-danger/50">
                  NO UNBAN / NO APPEAL
                </strong>{' '}
                hoga.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-status-danger font-bold select-none">•</span>
              <span>Agar gameplay ya POV fair nahi milta, toh player ka prize hold ya cancel kiya ja sakta hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 4: Multiple Accounts & Player Names */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              4. MULTIPLE ACCOUNTS & PLAYER NAMES
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Ek hi Game ID ko multiple accounts ke saath use karna allowed nahi hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Same Game ID ko multiple accounts ke saath use karne par account ko without warning permanent ban kiya ja sakta hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Registration ke time sirf ek valid name use karein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>User1/User2, Random, Random By jaise multiple/random names accepted nahi honge.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Is type ke violation par{' '}
                <strong className="text-status-warning font-display uppercase px-1 py-0.5 rounded bg-status-warning/15 border border-status-warning/30">
                  ₹50 PENALTY
                </strong>{' '}
                ya serious case mein account ban ho sakta hai.
              </span>
            </li>
          </ul>
        </div>

        {/* Section 5: Daily Match Join Limit */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              5. DAILY MATCH JOIN LIMIT
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Har Free Fire Game Name (User/App account nahi) ke liye LW/CS mein{' '}
                <strong className="text-purple-bright font-display uppercase px-1 py-0.5 rounded bg-purple-brand/20 border border-purple-brand/40">
                  10 MATCH JOINS PER DAY
                </strong>{' '}
                ki limit hai.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Match aapne play kiya ho ya match cancel hua ho, join count mein count hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                10 matches se zyada join karne par{' '}
                <strong className="text-status-warning font-display uppercase px-1 py-0.5 rounded bg-status-warning/15 border border-status-warning/30">
                  ₹50 PENALTY
                </strong>{' '}
                lagegi.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Har additional 5 matches ke baad dobara ₹50 penalty lag sakti hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 6: Fair Gameplay & Prizes */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Trophy className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              6. FAIR GAMEPLAY & PRIZES
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Har player ko fair aur honest gameplay karna mandatory hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Tournament/match ke according allowed game version aur settings ka hi use karein.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Prize tabhi diya jayega jab player ka gameplay fair aur properly verified ho.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Cheating, suspicious gameplay, missing POV ya kisi serious rule violation ke case mein prize cancel/withhold kiya ja sakta hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 7: Coins, Payment & Withdrawal */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Wallet className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              7. COINS, PAYMENT & WITHDRAWAL
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Agar payment karne ke baad coins wallet mein add nahi hote, toh{' '}
                <strong className="text-status-gold font-display uppercase px-1 py-0.5 rounded bg-status-gold/10 border border-status-gold/30">
                  12 HOURS
                </strong>{' '}
                ke andar customer support se contact karein aur valid payment proof provide karein.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Withdrawal normally 6 hours ke andar process ho sakta hai, lekin kuch cases mein maximum{' '}
                <strong className="text-status-gold font-display uppercase px-1 py-0.5 rounded bg-status-gold/10 border border-status-gold/30">
                  24 HOURS
                </strong>{' '}
                lag sakte hain.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Ek player/account par sirf{' '}
                <strong className="text-purple-bright font-display uppercase px-1 py-0.5 rounded bg-purple-brand/20 border border-purple-brand/40">
                  ONE UPI ID
                </strong>{' '}
                use karni hai.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Multiple UPI IDs use karne par withdrawal reject/hold kiya ja sakta hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 8: Internet & External Issues */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Wifi className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              8. INTERNET & EXTERNAL ISSUES
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Apne internet connection, device performance, calls, SMS, multitasking, game minimize hona etc. ke liye player khud responsible hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Participant ki side se hone wale external issues ke liye GameX Esports responsible nahi hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Agar external issue ki wajah se player match join nahi kar pata, toh generally refund nahi diya jayega.</span>
            </li>
          </ul>
        </div>

        {/* Section 9: Platform / Room Issues */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <Server className="w-4 h-4" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              9. PLATFORM / ROOM ISSUES
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Agar player ko kisi internal platform ya room issue ki wajah se kick/auto-kick kiya jata hai, toh valid evidence submit karne par refund diya ja sakta hai.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Evidence ke liye screen recording ya screenshot of error message provide karna hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Without proper evidence, refund request accept hona guaranteed nahi hai.</span>
            </li>
          </ul>
        </div>

        {/* Section 10: Rule Enforcement */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 shadow-card-dark space-y-2.5">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <div className="p-1.5 rounded-lg bg-purple-brand/20 border border-purple-brand/40 text-purple-bright">
              <AlertTriangle className="w-4 h-4 text-status-warning" />
            </div>
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              10. RULE ENFORCEMENT
            </h3>
          </div>
          <ul className="space-y-2 text-xs text-void-300 font-sans leading-relaxed">
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Fair competition maintain karne ke liye management kabhi bhi POV, device check ya additional evidence maang sakti hai.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Players ko verification process mein properly cooperate karna hoga.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>Verification avoid karna, fake evidence dena, recording manipulate karna ya cheating hide karna serious violation maana jayega.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-purple-bright font-bold select-none">•</span>
              <span>
                Serious violations par{' '}
                <strong className="text-status-danger font-display uppercase px-1 py-0.5 rounded bg-status-danger/20 border border-status-danger/50">
                  PERMANENT BAN
                </strong>{' '}
                ho sakta hai.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Zero Tolerance Banner (Final Warning Card) */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-status-danger/25 via-void-900 to-status-danger/15 border-2 border-status-danger/60 shadow-lg shadow-status-danger/20 text-center space-y-3">
        <div className="flex items-center justify-center gap-2 text-status-danger">
          <Flame className="w-5 h-5 animate-pulse" />
          <h3 className="font-display font-black text-sm uppercase tracking-wider text-status-danger">
            ZERO TOLERANCE FOR CHEATING
          </h3>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-display font-bold uppercase text-void-200">
          <span className="px-2 py-0.5 rounded bg-void-950/80 border border-status-danger/40 text-status-danger flex items-center gap-1">
            Hacks <XCircle className="w-3 h-3" />
          </span>
          <span className="px-2 py-0.5 rounded bg-void-950/80 border border-status-danger/40 text-status-danger flex items-center gap-1">
            Cheats <XCircle className="w-3 h-3" />
          </span>
          <span className="px-2 py-0.5 rounded bg-void-950/80 border border-status-danger/40 text-status-danger flex items-center gap-1">
            Unfair Files <XCircle className="w-3 h-3" />
          </span>
          <span className="px-2 py-0.5 rounded bg-void-950/80 border border-status-danger/40 text-status-danger flex items-center gap-1">
            Multiple Accounts <XCircle className="w-3 h-3" />
          </span>
          <span className="px-2 py-0.5 rounded bg-void-950/80 border border-status-danger/40 text-status-danger flex items-center gap-1">
            Fake POV <XCircle className="w-3 h-3" />
          </span>
          <span className="px-2 py-0.5 rounded bg-void-950/80 border border-status-danger/40 text-status-danger flex items-center gap-1">
            Rule Breaking <XCircle className="w-3 h-3" />
          </span>
        </div>

        <p className="font-display font-black text-xs text-status-gold uppercase tracking-wider">
          PLAY FAIR. POV SAFE RAKHO. RULES FOLLOW KARO.
        </p>

        <p className="text-[11px] text-void-300 font-sans leading-relaxed">
          Kisi bhi confirmed cheating, unfair gameplay, multiple-account use ya deliberate rule violation par PERMANENT ACCOUNT BAN + PRIZE/REWARD LOSS ho sakta hai.
        </p>
      </div>

      {/* Final Acceptance Banner */}
      <div className="p-3.5 rounded-xl bg-void-900 border border-void-750 text-center space-y-1">
        <div className="flex items-center justify-center gap-1.5 text-status-success font-display font-bold text-xs uppercase tracking-wider">
          <CheckCircle2 className="w-4 h-4" />
          <span>CLEAN GAMEPLAY = BETTER COMPETITION 🔥</span>
        </div>
        <p className="text-[10px] text-void-400 font-sans">
          Match join karne ka matlab hai ki player ne above rules ko read aur accept kiya hai.
        </p>
      </div>
    </div>
  );
}
