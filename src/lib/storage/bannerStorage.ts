import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

export const BANNER_BUCKET = 'tournament-banners';
export const MAX_BANNER_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_BANNER_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const DEFAULT_PRESET_BANNERS = [
  {
    id: 'preset-battle-royale',
    title: 'Battle Royale Arena',
    imageUrl: '/assets/images/freefire/battle-royale.jpg',
    isPreset: true,
  },
  {
    id: 'preset-clash-squad',
    title: 'Clash Squad Arena',
    imageUrl: '/assets/images/freefire/clash-squad.jpg',
    isPreset: true,
  },
  {
    id: 'preset-esports',
    title: 'Void X Esports',
    imageUrl: '/assets/images/freefire/esports.jpg',
    isPreset: true,
  },
  {
    id: 'preset-br-solo',
    title: 'BR — Solo Artwork',
    imageUrl: '/assets/images/categories/br-solo.jpg',
    isPreset: true,
  },
  {
    id: 'preset-cs-4v4',
    title: 'CS — 4V4 Artwork',
    imageUrl: '/assets/images/categories/cs-4v4.jpg',
    isPreset: true,
  },
];

function getSupabaseStorageConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

function getExtForMime(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

async function ensureSupabaseBucket(url: string, serviceKey: string) {
  const res = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      id: BANNER_BUCKET,
      name: BANNER_BUCKET,
      public: true,
    }),
  });

  // 200/201 created, 409 already exists
  if (!res.ok && res.status !== 409) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to ensure Supabase bucket (${res.status}): ${errText}`);
  }
}

export async function uploadBannerFile(params: {
  buffer: Buffer;
  mimeType: string;
}): Promise<{ imageUrl: string; storagePath: string }> {
  const { buffer, mimeType } = params;
  const ext = getExtForMime(mimeType);
  const fileName = `banner-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const supabaseCfg = getSupabaseStorageConfig();

  if (supabaseCfg) {
    await ensureSupabaseBucket(supabaseCfg.url, supabaseCfg.serviceKey);
    const storagePath = `banners/${fileName}`;

    const uploadRes = await fetch(
      `${supabaseCfg.url}/storage/v1/object/${BANNER_BUCKET}/${storagePath}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseCfg.serviceKey}`,
          apikey: supabaseCfg.serviceKey,
          'Content-Type': mimeType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(buffer),
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      throw new Error(`Supabase upload failed (${uploadRes.status}): ${errText}`);
    }

    const imageUrl = `${supabaseCfg.url}/storage/v1/object/public/${BANNER_BUCKET}/${storagePath}`;
    return { imageUrl, storagePath };
  }

  // Local fallback for dev without Supabase service role key
  const localDir = path.join(process.cwd(), 'public', 'uploads', 'banners');
  await fs.mkdir(localDir, { recursive: true });
  const localFilePath = path.join(localDir, fileName);
  await fs.writeFile(localFilePath, buffer);

  return {
    imageUrl: `/uploads/banners/${fileName}`,
    storagePath: `local:${fileName}`,
  };
}

export async function deleteBannerFile(storagePath: string | null | undefined) {
  if (!storagePath) return;

  if (storagePath.startsWith('local:')) {
    const fileName = storagePath.slice('local:'.length);
    const safeName = path.basename(fileName);
    const localFilePath = path.join(process.cwd(), 'public', 'uploads', 'banners', safeName);
    await fs.unlink(localFilePath).catch(() => null);
    return;
  }

  const supabaseCfg = getSupabaseStorageConfig();
  if (!supabaseCfg) return;

  await fetch(`${supabaseCfg.url}/storage/v1/object/${BANNER_BUCKET}/${storagePath}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${supabaseCfg.serviceKey}`,
      apikey: supabaseCfg.serviceKey,
    },
  }).catch(() => null);
}

