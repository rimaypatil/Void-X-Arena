'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  User as UserIcon,
  Gamepad2,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Sparkles,
  AlertCircle,
  Save,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { AVATARS_CONFIG, getAvatarById, CharacterAvatar } from '@/config/avatars';
import { getApiUrl } from '@/lib/api/config';

export default function EditProfilePage() {
  const router = useRouter();
  const { user, accessToken, refreshProfile } = useAuth();

  // Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [gameUid, setGameUid] = useState('');
  const [gameName, setGameName] = useState('');
  const [selectedAvatarId, setSelectedAvatarId] = useState('male_01');

  // UI State
  const [isDirty, setIsDirty] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Initialize form state from user profile
  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setEmail(user.email || '');
      setGameUid(user.gameUid || '');
      setGameName(user.gameName || '');
      setSelectedAvatarId(user.avatarId || user.avatarUrl || 'male_01');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="p-6 rounded-2xl bg-void-850 border border-void-700 text-center my-auto">
        <UserIcon className="w-12 h-12 text-purple-bright mx-auto mb-3 opacity-80" />
        <h3 className="font-display font-black text-base text-void-100 uppercase tracking-tight">
          Contender Authentication Required
        </h3>
        <p className="text-xs text-void-300 mt-1.5 mb-5 max-w-xs mx-auto leading-relaxed">
          Please log in to manage your player profile and character avatar settings.
        </p>
        <Button asAnchor href="/arena/auth/login" variant="primary" size="md" className="w-full">
          Sign In
        </Button>
      </div>
    );
  }

  // Handle Back Navigation with Unsaved Changes check
  const handleBack = () => {
    if (isDirty) {
      setShowDiscardModal(true);
    } else {
      router.push('/arena/profile');
    }
  };

  const handleConfirmDiscard = () => {
    setShowDiscardModal(false);
    router.push('/arena/profile');
  };

  const handleSelectAvatar = (avatar: CharacterAvatar) => {
    if (avatar.isLocked) {
      setErrorMessage(`${avatar.name} is currently locked. It will be unlockable in future tournament seasons!`);
      setTimeout(() => setErrorMessage(null), 4000);
      return;
    }

    setSelectedAvatarId(avatar.id);
    setIsDirty(true);
    setErrorMessage(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUid = gameUid.trim();
    const cleanIgn = gameName.trim();

    if (cleanUsername.length < 3 || cleanUsername.length > 20 || !/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      setErrorMessage('Username must be 3–20 characters and contain only letters, numbers, and underscores.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (cleanUid.length > 0 && !/^\d{6,15}$/.test(cleanUid)) {
      setErrorMessage('Free Fire UID must be 6–15 digits.');
      return;
    }
    if (cleanIgn.length > 40) {
      setErrorMessage('In-game name must be 40 characters or fewer.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch(getApiUrl('/api/v1/users/me'), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          username: cleanUsername,
          email: cleanEmail,
          gameUid: cleanUid,
          gameName: cleanIgn,
          avatarId: selectedAvatarId,
        }),
      });

      const contentType = res.headers.get('content-type');
      let json: any = null;

      if (contentType && contentType.includes('application/json')) {
        json = await res.json();
      } else {
        const text = await res.text();
        throw new Error(
          res.ok
            ? 'Server returned an invalid non-JSON response format.'
            : `Server error (${res.status}): ${text.slice(0, 100)}`
        );
      }

      if (res.ok && json?.success) {
        setSuccessMessage('Profile updated successfully!');
        setIsDirty(false);
        await refreshProfile();
        setTimeout(() => {
          router.push('/arena/profile');
        }, 1200);
      } else {
        setErrorMessage(json?.error?.message || 'Unable to save profile changes. Please check your inputs.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to connect to server. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const previewAvatar = getAvatarById(selectedAvatarId);

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6 pb-16 md:pb-12">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-void-800">
        <button
          onClick={handleBack}
          className="p-2 rounded-xl bg-void-850 hover:bg-void-800 text-void-200 border border-void-750 transition-colors flex items-center gap-1.5 text-xs font-display font-bold uppercase cursor-pointer"
          aria-label="Back to Profile"
        >
          <ArrowLeft className="w-4 h-4 text-purple-bright" />
          <span>Back</span>
        </button>

        <h1 className="font-display font-black text-base sm:text-lg text-void-100 uppercase tracking-tight">
          Edit Player Profile
        </h1>

        <div className="w-16"></div>
      </div>

      {/* Alert Banners */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-status-error/15 border border-status-error/40 text-xs text-status-error flex items-center justify-between gap-2 animate-shake">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-status-error" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-status-error/80 hover:text-status-error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-status-success/15 border border-status-success/40 text-xs text-status-success font-display font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-status-success" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Live Profile Card Preview */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-void-800 via-void-850 to-void-900 border border-purple-brand/50 shadow-purple-sm">
        <span className="text-[9px] font-display font-bold uppercase text-purple-bright block mb-2 tracking-wider">
          LIVE PROFILE PREVIEW
        </span>
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-void-950 border-2 border-purple-brand shadow-purple-sm shrink-0 p-0.5 relative">
            <img
              src={previewAvatar.imageUrl}
              alt={previewAvatar.name}
              className="w-full h-full object-cover rounded-xl"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-display font-black text-sm text-void-100 uppercase truncate">
                {username || 'CONTENDER'}
              </h3>
              <span className="px-1.5 py-0.2 rounded bg-purple-brand/20 text-purple-bright text-[9px] font-display font-bold">
                {previewAvatar.name}
              </span>
            </div>
            <p className="text-xs text-void-300 truncate mt-0.5">{email || 'email@example.com'}</p>
          </div>
        </div>

        {/* Free Fire UID Pill Preview */}
        <div className="mt-3.5 p-2.5 rounded-xl bg-void-900/90 border border-void-700/80 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-purple-bright" />
            <div>
              <span className="text-[8px] font-display uppercase tracking-wider text-void-400 block">
                Free Fire UID & IGN
              </span>
              <span className="font-display font-bold text-void-100 text-xs">
                {gameName || 'Not Set'} ({gameUid || 'No UID'})
              </span>
            </div>
          </div>
          <span className="text-[9px] text-purple-bright font-display font-bold uppercase">
            VERIFIED
          </span>
        </div>
      </div>

      {/* Main Edit Form */}
      <form onSubmit={handleSave} className="space-y-5">
        {/* Profile Information Section */}
        <div className="p-4 sm:p-5 rounded-2xl bg-void-850 border border-void-750 space-y-4 shadow-card-dark">
          <div className="flex items-center gap-2 border-b border-void-800 pb-2">
            <UserIcon className="w-4 h-4 text-purple-bright" />
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
              Identity & Free Fire Details
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {/* Username */}
            <div>
              <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                Username <span className="text-status-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2 text-xs text-void-100 font-sans focus:outline-none focus:border-purple-brand"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                Email Address <span className="text-status-danger">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2 text-xs text-void-100 font-sans focus:outline-none focus:border-purple-brand"
              />
            </div>

            {/* Free Fire UID */}
            <div>
              <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                Free Fire UID (Numeric ID)
              </label>
              <input
                type="text"
                value={gameUid}
                onChange={(e) => {
                  setGameUid(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2 text-xs text-void-100 font-mono font-bold focus:outline-none focus:border-purple-brand"
              />
            </div>

            {/* In-Game Name */}
            <div>
              <label className="block text-[11px] font-display font-bold uppercase text-void-300 mb-1">
                Free Fire In-Game Name (IGN)
              </label>
              <input
                type="text"
                value={gameName}
                maxLength={40}
                onChange={(e) => {
                  setGameName(e.target.value);
                  setIsDirty(true);
                }}
                className="w-full bg-void-900 border border-void-700 rounded-xl px-3.5 py-2 text-xs text-void-100 font-display font-bold focus:outline-none focus:border-purple-brand"
              />
            </div>
          </div>
        </div>

        {/* Character Avatar Selection Grid */}
        <div className="p-4 rounded-2xl bg-void-850 border border-void-750 space-y-3.5 shadow-card-dark">
          <div className="flex items-center justify-between border-b border-void-800 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-bright" />
              <h3 className="font-display font-black text-xs uppercase tracking-wider text-void-100">
                Choose Your Character Avatar
              </h3>
            </div>
            <span className="text-[9px] font-display font-bold uppercase text-void-400 bg-void-900 px-2 py-0.5 rounded border border-void-750">
              12 AVATARS
            </span>
          </div>

          <p className="text-xs text-void-300 leading-relaxed">
            Select an unlocked Void X esports character avatar to represent your profile across leaderboards, matches, and results.
          </p>

          {/* Unlocked Characters (6) */}
          <div className="space-y-2">
            <span className="text-[10px] font-display font-bold uppercase text-status-success tracking-wider block">
              UNLOCKED AVATARS (6)
            </span>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {AVATARS_CONFIG.filter((a) => !a.isLocked).map((avatar) => {
                const isSelected = selectedAvatarId === avatar.id;
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => handleSelectAvatar(avatar)}
                    className={`relative rounded-2xl p-1.5 transition-all flex flex-col items-center gap-1 bg-void-900 text-center ${isSelected
                        ? 'border-2 border-purple-bright bg-purple-brand/20 shadow-purple-md scale-105'
                        : 'border border-void-750 hover:border-purple-brand/50 hover:bg-void-800'
                      }`}
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-void-950 relative">
                      <img
                        src={avatar.imageUrl}
                        alt={avatar.name}
                        className="w-full h-full object-cover"
                      />
                      {isSelected && (
                        <div className="absolute inset-0 bg-purple-brand/30 flex items-center justify-center">
                          <CheckCircle2 className="w-5 h-5 text-white filter drop-shadow-md" />
                        </div>
                      )}
                    </div>
                    <span className="font-display font-bold text-[10px] text-void-100 truncate w-full">
                      {avatar.name}
                    </span>
                    <span className="text-[8px] font-display font-bold uppercase text-purple-bright bg-purple-brand/20 px-1 py-0.2 rounded">
                      {avatar.badge || avatar.gender}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Locked Elite Characters (6) */}
          <div className="space-y-2 pt-2 border-t border-void-800">
            <span className="text-[10px] font-display font-bold uppercase text-void-400 tracking-wider flex items-center gap-1">
              <Lock className="w-3 h-3 text-status-gold" />
              <span>ELITE LOCKED AVATARS (6)</span>
            </span>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {AVATARS_CONFIG.filter((a) => a.isLocked).map((avatar) => (
                <button
                  key={avatar.id}
                  type="button"
                  onClick={() => handleSelectAvatar(avatar)}
                  className="relative rounded-2xl p-1.5 bg-void-950 border border-void-800/80 opacity-60 grayscale hover:opacity-80 transition-all flex flex-col items-center gap-1 text-center cursor-not-allowed"
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-void-900 relative">
                    <img
                      src={avatar.imageUrl}
                      alt={avatar.name}
                      className="w-full h-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <Lock className="w-5 h-5 text-status-gold filter drop-shadow-md" />
                    </div>
                  </div>
                  <span className="font-display font-bold text-[10px] text-void-400 truncate w-full">
                    {avatar.name}
                  </span>
                  <span className="text-[8px] font-display font-bold uppercase text-status-gold bg-status-gold/15 px-1 py-0.2 rounded border border-status-gold/30">
                    LOCKED
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleBack}
            className="flex-1 py-3 bg-void-850 hover:bg-void-800 text-void-300 border border-void-750 rounded-xl text-xs font-display font-bold uppercase transition-colors"
          >
            Cancel
          </button>

          <Button
            type="submit"
            variant="primary"
            size="md"
            className="flex-1 text-xs uppercase"
            disabled={isSaving}
            icon={<Save className="w-4 h-4" />}
          >
            {isSaving ? 'Saving Profile...' : 'Save Changes'}
          </Button>
        </div>
      </form>

      {/* Discard Confirmation Modal */}
      {showDiscardModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xs w-full p-5 rounded-2xl bg-void-900 border border-void-700 shadow-2xl text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-status-warning mx-auto" />
            <h3 className="text-sm font-display font-black text-void-100 uppercase">
              Discard Profile Edits?
            </h3>
            <p className="text-xs text-void-300">
              You have unsaved changes. Navigating back will discard your edits.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDiscardModal(false)}
                className="flex-1 py-2 bg-void-800 hover:bg-void-750 text-void-200 rounded-xl text-xs font-display font-bold uppercase"
              >
                Keep Editing
              </button>

              <button
                type="button"
                onClick={handleConfirmDiscard}
                className="flex-1 py-2 bg-status-danger/20 hover:bg-status-danger/30 text-status-danger border border-status-danger/40 rounded-xl text-xs font-display font-bold uppercase"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
