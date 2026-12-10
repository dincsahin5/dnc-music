// Supabase Cloud API client for DNC MUSIC (Auth, Postgres RLS, Private Storage, Realtime)
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase';

const EMAIL_DOMAIN = 'dncmusic.app';
const STORAGE_BUCKET = 'song-images';
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 6; // 6 hours

function usernameToEmail(username) {
  return `${username.trim().toLowerCase()}@${EMAIL_DOMAIN}`;
}

async function requireAuthUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    throw new Error('Oturum süresi doldu, lütfen tekrar giriş yapın.');
  }
  return data.user;
}

// Client-side image compression (keeps chord text razor-sharp while reducing size 10-20x)
async function compressDataUrlToBlob(dataUrl, maxDim = 1600, quality = 0.86) {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    const res = await fetch(dataUrl);
    return { blob: await res.blob(), ext: 'png', contentType: 'image/png' };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob && webpBlob.size > 0) {
              resolve({ blob: webpBlob, ext: 'webp', contentType: 'image/webp' });
            } else {
              canvas.toBlob(
                (jpegBlob) => {
                  if (jpegBlob) {
                    resolve({ blob: jpegBlob, ext: 'jpg', contentType: 'image/jpeg' });
                  } else {
                    reject(new Error('Görsel sıkıştırılamadı.'));
                  }
                },
                'image/jpeg',
                quality
              );
            }
          },
          'image/webp',
          quality
        );
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Görsel okunamadı.'));
    img.src = dataUrl;
  });
}

function mapCategoryRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    color: row.color || '#f59e0b',
    createdAt: Number(row.created_at) || Date.now(),
  };
}

function mapSongRow(row, signedUrl = null) {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    title: row.title,
    artist: row.artist || '',
    type: row.type || (row.image_path ? 'image' : 'text'),
    content: row.content || '',
    imagePath: row.image_path || null,
    imageData: signedUrl,
    key: row.key || '',
    capo: row.capo || 'Yok',
    bpm: row.bpm || '',
    notes: row.notes || '',
    updatedAt: Number(row.updated_at) || Date.now(),
  };
}

async function attachSignedUrls(songRows) {
  if (!songRows || songRows.length === 0) return [];

  const uniquePaths = [...new Set(songRows.map((s) => s.image_path).filter(Boolean))];
  const urlMap = new Map();

  if (uniquePaths.length > 0) {
    const { data: signedList, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

    if (!error && Array.isArray(signedList)) {
      for (const item of signedList) {
        if (item?.path && item?.signedUrl) {
          urlMap.set(item.path, item.signedUrl);
        }
      }
    }
  }

  return songRows.map((row) =>
    mapSongRow(row, row.image_path ? urlMap.get(row.image_path) || null : null)
  );
}

// ============================================================
// AUTHENTICATION
// ============================================================
export async function apiRegister({ username, password, name, instrument }) {
  const cleanUsername = username.trim().toLowerCase();
  const cleanPassword = password.trim();
  const cleanName = name.trim();
  const cleanInstrument = instrument?.trim() || 'Müzisyen';

  if (!/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
    throw new Error(
      'Kullanıcı adı 3-32 karakter olmalı; yalnızca küçük harf (a-z), rakam ve . _ - içerebilir.'
    );
  }
  if (cleanPassword.length < 6) {
    throw new Error('Şifre en az 6 karakter olmalıdır.');
  }
  if (cleanName.length < 2) {
    throw new Error('Ad Soyad / Sahne Adı en az 2 karakter olmalıdır.');
  }

  // Create pre-confirmed musician account via Edge Function
  const res = await fetch(`${SUPABASE_URL}/functions/v1/register-musician`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_PUBLISHABLE_KEY,
    },
    body: JSON.stringify({
      username: cleanUsername,
      password: cleanPassword,
      name: cleanName,
      instrument: cleanInstrument,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Kayıt başarısız oldu.');
  }

  // Immediately sign in to establish a genuine Supabase Auth JWT session
  return await apiLogin(cleanUsername, cleanPassword);
}

export async function apiLogin(username, password) {
  const cleanUsername = username.trim().toLowerCase();
  const cleanPassword = password.trim();

  if (!cleanUsername || !cleanPassword) {
    throw new Error('Kullanıcı adı ve şifre gerekli.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(cleanUsername),
    password: cleanPassword,
  });

  if (error || !data?.user) {
    const msg = error?.message?.toLowerCase() || '';
    if (msg.includes('invalid login credentials') || msg.includes('invalid')) {
      throw new Error('Kullanıcı adı veya şifre hatalı!');
    }
    throw new Error(error?.message || 'Giriş başarısız oldu.');
  }

  const profile = await fetchProfileById(data.user.id, {
    username: cleanUsername,
    name: data.user.user_metadata?.name || cleanUsername,
    instrument: data.user.user_metadata?.instrument || 'Müzisyen',
  });

  localStorage.setItem('musician_active_user', JSON.stringify(profile));
  return { user: profile };
}

async function fetchProfileById(userId, fallback = null) {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('id, username, name, instrument')
    .eq('id', userId)
    .maybeSingle();

  if (!error && profile) {
    return profile;
  }

  if (fallback) {
    return { id: userId, ...fallback };
  }
  return null;
}

export async function apiGetMe() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;

  const profile = await fetchProfileById(data.user.id, {
    username: data.user.user_metadata?.username || data.user.email?.split('@')[0] || 'muzisyen',
    name: data.user.user_metadata?.name || 'Müzisyen',
    instrument: data.user.user_metadata?.instrument || 'Müzisyen',
  });

  if (profile) {
    localStorage.setItem('musician_active_user', JSON.stringify(profile));
  }
  return profile;
}

export async function apiLogout() {
  localStorage.removeItem('musician_active_user');
  localStorage.removeItem('musician_auth_token');
  await supabase.auth.signOut().catch(() => {});
}

// ============================================================
// CATEGORIES
// ============================================================
export async function apiGetCategories() {
  const user = await requireAuthUser();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true });

  if (error) throw new Error('Kategoriler alınamadı: ' + error.message);
  return (data || []).map(mapCategoryRow);
}

export async function apiSaveCategory(category) {
  const user = await requireAuthUser();
  const name = category?.name?.trim();
  if (!name) throw new Error('Kategori adı gerekli.');

  const catId = category.id || `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const row = {
    id: catId,
    user_id: user.id,
    name,
    color: category.color || '#f59e0b',
    created_at: category.createdAt || Date.now(),
  };

  const { data, error } = await supabase
    .from('categories')
    .upsert(row, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) throw new Error('Kategori kaydedilemedi: ' + error.message);
  return mapCategoryRow(data);
}

export async function apiDeleteCategory(id) {
  const user = await requireAuthUser();

  // Clean up any song images in this category first
  const { data: catSongs } = await supabase
    .from('songs')
    .select('image_path')
    .eq('category_id', id)
    .eq('user_id', user.id);

  const paths = (catSongs || []).map((s) => s.image_path).filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from(STORAGE_BUCKET).remove(paths).catch(() => {});
  }

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw new Error('Kategori silinemedi: ' + error.message);
  return { success: true };
}

// ============================================================
// SONGS (WITH PRIVATE STORAGE & COMPRESSION)
// ============================================================
export async function apiGetSongs() {
  const user = await requireAuthUser();
  const { data, error } = await supabase
    .from('songs')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  if (error) throw new Error('Şarkılar alınamadı: ' + error.message);
  return await attachSignedUrls(data || []);
}

export async function apiSaveSong(song) {
  const user = await requireAuthUser();
  const title = song?.title?.trim()?.toUpperCase();
  if (!title) throw new Error('Şarkı başlığı zorunludur.');

  const songId = song.id || `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  let imagePath = song.imagePath || null;

  // Check previous image_path if updating an existing song
  const { data: prevSong } = await supabase
    .from('songs')
    .select('image_path')
    .eq('id', songId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (song.imageData && song.imageData.startsWith('data:image/')) {
    const { blob, ext, contentType } = await compressDataUrlToBlob(song.imageData);
    const targetPath = `${user.id}/${songId}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(targetPath, blob, {
        contentType,
        upsert: true,
      });

    if (uploadError) {
      throw new Error('Görsel yüklenemedi: ' + uploadError.message);
    }

    if (prevSong?.image_path && prevSong.image_path !== targetPath) {
      await supabase.storage.from(STORAGE_BUCKET).remove([prevSong.image_path]).catch(() => {});
    }
    imagePath = targetPath;
  } else if (!song.imageData) {
    // User cleared image
    if (prevSong?.image_path) {
      await supabase.storage.from(STORAGE_BUCKET).remove([prevSong.image_path]).catch(() => {});
    }
    imagePath = null;
  } else if (!imagePath && prevSong?.image_path) {
    imagePath = prevSong.image_path;
  }

  const row = {
    id: songId,
    user_id: user.id,
    category_id: song.categoryId || null,
    title,
    artist: song.artist?.trim() || '',
    type: imagePath ? 'image' : song.type || 'text',
    content: song.content?.trim() || '',
    image_path: imagePath,
    key: song.key?.trim() || '',
    capo: song.capo?.trim() || 'Yok',
    bpm: song.bpm?.trim() || '',
    notes: song.notes?.trim() || '',
    updated_at: Date.now(),
  };

  const { data, error } = await supabase
    .from('songs')
    .upsert(row, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) throw new Error('Şarkı kaydedilemedi: ' + error.message);
  const [mapped] = await attachSignedUrls([data]);
  return mapped;
}

export async function apiDeleteSong(id) {
  const user = await requireAuthUser();

  const { data: existing } = await supabase
    .from('songs')
    .select('image_path')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing?.image_path) {
    await supabase.storage.from(STORAGE_BUCKET).remove([existing.image_path]).catch(() => {});
  }

  const { error } = await supabase
    .from('songs')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) throw new Error('Şarkı silinemedi: ' + error.message);
  return { success: true };
}

// ============================================================
// MUSICIANS DIRECTORY & REPERTOIRE ACCESS PERMISSIONS (RLS)
// ============================================================
export async function apiGetMusicians() {
  await requireAuthUser();
  const { data, error } = await supabase.rpc('get_musicians_directory');
  if (error) throw new Error('Müzisyenler listesi alınamadı: ' + error.message);

  return (data || []).map((row) => ({
    id: row.id,
    username: row.username,
    name: row.name,
    instrument: row.instrument,
    songCount: Number(row.song_count) || 0,
    accessStatus: row.access_status || 'none',
    accessRequestId: row.access_request_id || null,
  }));
}

export async function apiGetAccessRequests() {
  const user = await requireAuthUser();

  const { data, error } = await supabase
    .from('repertoire_access')
    .select(
      `
      id,
      requester_id,
      owner_id,
      status,
      created_at,
      updated_at,
      requester:profiles!repertoire_access_requester_id_fkey (id, username, name, instrument),
      owner:profiles!repertoire_access_owner_id_fkey (id, username, name, instrument)
    `
    )
    .or(`owner_id.eq.${user.id},requester_id.eq.${user.id}`)
    .order('updated_at', { ascending: false });

  if (error) throw new Error('Erişim istekleri alınamadı: ' + error.message);

  const rows = data || [];

  const incoming = rows
    .filter((r) => r.owner_id === user.id && (r.status === 'pending' || r.status === 'approved'))
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      return Number(b.updated_at) - Number(a.updated_at);
    })
    .map((r) => ({
      id: r.id,
      requesterId: r.requester_id,
      ownerId: r.owner_id,
      status: r.status,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
      requester: r.requester,
    }));

  const outgoing = rows
    .filter((r) => r.requester_id === user.id)
    .map((r) => ({
      id: r.id,
      requesterId: r.requester_id,
      ownerId: r.owner_id,
      status: r.status,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
      owner: r.owner,
    }));

  const pendingCount = incoming.filter((r) => r.status === 'pending').length;

  return { incoming, outgoing, pendingCount };
}

export async function apiRequestRepertoireAccess(ownerId) {
  const user = await requireAuthUser();
  if (!ownerId) throw new Error('Hedef müzisyen belirtilmedi.');
  if (ownerId === user.id) {
    throw new Error('Kendi repertuvarınıza izin isteği gönderemezsiniz.');
  }

  const { data: existing } = await supabase
    .from('repertoire_access')
    .select('*')
    .eq('requester_id', user.id)
    .eq('owner_id', ownerId)
    .maybeSingle();

  const now = Date.now();

  if (existing) {
    if (existing.status === 'approved' || existing.status === 'pending') {
      return {
        id: existing.id,
        requesterId: existing.requester_id,
        ownerId: existing.owner_id,
        status: existing.status,
        createdAt: Number(existing.created_at),
        updatedAt: Number(existing.updated_at),
      };
    }

    const { data: updated, error: updateError } = await supabase
      .from('repertoire_access')
      .update({ status: 'pending', updated_at: now })
      .eq('id', existing.id)
      .select('*')
      .single();

    if (updateError) throw new Error('İstek tekrar gönderilemedi: ' + updateError.message);
    return {
      id: updated.id,
      requesterId: updated.requester_id,
      ownerId: updated.owner_id,
      status: updated.status,
      createdAt: Number(updated.created_at),
      updatedAt: Number(updated.updated_at),
    };
  }

  const { data: created, error } = await supabase
    .from('repertoire_access')
    .insert({
      requester_id: user.id,
      owner_id: ownerId,
      status: 'pending',
      created_at: now,
      updated_at: now,
    })
    .select('*')
    .single();

  if (error) throw new Error('Erişim isteği gönderilemedi: ' + error.message);
  return {
    id: created.id,
    requesterId: created.requester_id,
    ownerId: created.owner_id,
    status: created.status,
    createdAt: Number(created.created_at),
    updatedAt: Number(created.updated_at),
  };
}

export async function apiRespondAccessRequest(requestId, action) {
  await requireAuthUser();
  if (action !== 'approve' && action !== 'reject') {
    throw new Error('Geçersiz işlem.');
  }

  const nextStatus = action === 'approve' ? 'approved' : 'rejected';
  const { data, error } = await supabase
    .from('repertoire_access')
    .update({ status: nextStatus, updated_at: Date.now() })
    .eq('id', requestId)
    .select('*')
    .single();

  if (error) throw new Error('İstek yanıtlanamadı: ' + error.message);
  return {
    id: data.id,
    requesterId: data.requester_id,
    ownerId: data.owner_id,
    status: data.status,
    createdAt: Number(data.created_at),
    updatedAt: Number(data.updated_at),
  };
}

export async function apiDeleteAccessRequest(requestId) {
  await requireAuthUser();
  const { error } = await supabase.from('repertoire_access').delete().eq('id', requestId);
  if (error) throw new Error('Erişim kaydı silinemedi: ' + error.message);
  return { success: true };
}

export async function apiGetFriendRepertoire(targetUserId) {
  const user = await requireAuthUser();

  const { data: musician, error: profError } = await supabase
    .from('profiles')
    .select('id, username, name, instrument')
    .eq('id', targetUserId)
    .maybeSingle();

  if (profError || !musician) {
    throw new Error('Müzisyen bulunamadı.');
  }

  if (targetUserId !== user.id) {
    const { data: access } = await supabase
      .from('repertoire_access')
      .select('id, status')
      .eq('requester_id', user.id)
      .eq('owner_id', targetUserId)
      .maybeSingle();

    if (!access || access.status !== 'approved') {
      const err = new Error(
        'Bu müzisyenin repertuvarına erişim izniniz yok. Önce erişim isteği göndermelisiniz.'
      );
      err.status = 403;
      err.accessStatus = access?.status || 'none';
      err.accessRequestId = access?.id || null;
      throw err;
    }
  }

  const [catsRes, songsRes] = await Promise.all([
    supabase
      .from('categories')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: true }),
    supabase
      .from('songs')
      .select('*')
      .eq('user_id', targetUserId)
      .order('updated_at', { ascending: false }),
  ]);

  if (catsRes.error) throw new Error('Kategoriler alınamadı: ' + catsRes.error.message);
  if (songsRes.error) throw new Error('Şarkılar alınamadı: ' + songsRes.error.message);

  const songs = await attachSignedUrls(songsRes.data || []);

  return {
    musician,
    categories: (catsRes.data || []).map(mapCategoryRow),
    songs,
  };
}

export async function apiCopySong(songId) {
  const user = await requireAuthUser();

  // RLS automatically blocks reading sourceSong unless owned or approved!
  const { data: sourceSong, error: srcError } = await supabase
    .from('songs')
    .select('*')
    .eq('id', songId)
    .maybeSingle();

  if (srcError || !sourceSong) {
    const err = new Error(
      'Bu şarkıyı kopyalamak için müzisyenin repertuvarına erişim izniniz olmalı.'
    );
    err.status = 403;
    throw err;
  }

  // Match category by name or fall back to user's first category
  const [srcCatRes, myCatsRes] = await Promise.all([
    sourceSong.category_id
      ? supabase.from('categories').select('name').eq('id', sourceSong.category_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from('categories')
      .select('id, name')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true }),
  ]);

  const myCats = myCatsRes.data || [];
  let targetCatId = myCats[0]?.id || null;
  if (srcCatRes.data?.name) {
    const match = myCats.find(
      (c) => c.name.toLowerCase() === srcCatRes.data.name.toLowerCase()
    );
    if (match) targetCatId = match.id;
  }

  const newSongId = `song-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  let newImagePath = null;

  // Duplicate private storage image into caller's own folder so it stays owned independently
  if (sourceSong.image_path) {
    const { data: blob, error: dlErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(sourceSong.image_path);

    if (!dlErr && blob) {
      const ext = sourceSong.image_path.split('.').pop() || 'webp';
      const destPath = `${user.id}/${newSongId}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(destPath, blob, {
          contentType: blob.type || 'image/webp',
          upsert: true,
        });
      if (!upErr) {
        newImagePath = destPath;
      }
    }
  }

  const copiedNotes = sourceSong.notes
    ? `[${sourceSong.artist || 'Arkadaştan'} Kopyalandı] ${sourceSong.notes}`
    : 'Arkadaşın repertuvarından kopyalandı.';

  const { data: saved, error: insertError } = await supabase
    .from('songs')
    .insert({
      id: newSongId,
      user_id: user.id,
      category_id: targetCatId,
      title: sourceSong.title,
      artist: sourceSong.artist || '',
      type: newImagePath ? 'image' : sourceSong.type || 'text',
      content: sourceSong.content || '',
      image_path: newImagePath,
      key: sourceSong.key || '',
      capo: sourceSong.capo || 'Yok',
      bpm: sourceSong.bpm || '',
      notes: copiedNotes,
      updated_at: Date.now(),
    })
    .select('*')
    .single();

  if (insertError) throw new Error('Şarkı kopyalanamadı: ' + insertError.message);
  const [mapped] = await attachSignedUrls([saved]);
  return mapped;
}

// ============================================================
// REALTIME ACCESS REQUEST SUBSCRIPTION
// ============================================================
export function apiSubscribeAccessChanges(userId, onChange) {
  if (!userId) return () => {};

  const channel = supabase
    .channel(`repertoire-access-${userId}-${Math.random().toString(36).slice(2, 7)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'repertoire_access' },
      () => {
        if (onChange) onChange();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
