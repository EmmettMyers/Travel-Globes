import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, ref, uploadBytes } from 'firebase/storage';
import {
  Category,
  GLOBES,
  GlobeItem,
  GlobeRarity,
  GlobeSize,
  Region,
  getGlobeImageUrl,
  getGlobeThumbUrl,
} from '../data/globes';
import { db, storage } from './firebase';

export const GLOBES_COLLECTION = 'globes';

export interface GlobeInput {
  id: string;
  name: string;
  subtitle: string;
  region: Region;
  category: Category;
  size: GlobeSize;
  rarity: GlobeRarity;
  lat: number;
  lng: number;
  photoVersion?: number;
}

export function normalizeGlobeDoc(
  id: string,
  data: Record<string, unknown>
): GlobeItem {
  const photoVersion =
    typeof data.photoVersion === 'number' ? data.photoVersion : undefined;
  const cacheBust = photoVersion ? `&v=${photoVersion}` : '';

  return {
    id,
    name: String(data.name ?? ''),
    subtitle: String(data.subtitle ?? ''),
    region: (data.region as Region) ?? 'Central',
    category: (data.category as Category) ?? 'City',
    size: (data.size as GlobeSize) ?? 'Medium',
    rarity: (data.rarity as GlobeRarity) ?? 'Common',
    lat: Number(data.lat ?? 0),
    lng: Number(data.lng ?? 0),
    image:
      typeof data.image === 'string' && data.image.trim()
        ? data.image
        : `${getGlobeImageUrl(id)}${cacheBust}`,
    thumbnail:
      typeof data.thumbnail === 'string' && data.thumbnail.trim()
        ? data.thumbnail
        : `${getGlobeThumbUrl(id)}${cacheBust}`,
  };
}

function requireDb() {
  if (!db) {
    throw new Error(
      'Firebase is not configured. Add VITE_FIREBASE_* keys to .env.local.'
    );
  }
  return db;
}

export async function createGlobe(input: GlobeInput): Promise<void> {
  const firestore = requireDb();
  const docRef = doc(firestore, GLOBES_COLLECTION, input.id);
  const existing = await getDoc(docRef);
  if (existing.exists()) {
    throw new Error(`A globe with ID "${input.id}" already exists.`);
  }

  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    subtitle: input.subtitle.trim(),
    region: input.region,
    category: input.category,
    size: input.size,
    rarity: input.rarity,
    lat: Number(input.lat),
    lng: Number(input.lng),
    updatedAt: Date.now(),
  };

  if (input.photoVersion) {
    payload.photoVersion = input.photoVersion;
  }

  await setDoc(docRef, payload);
}

export async function updateGlobe(
  id: string,
  input: Omit<GlobeInput, 'id'>
): Promise<void> {
  const firestore = requireDb();
  const docRef = doc(firestore, GLOBES_COLLECTION, id);

  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    subtitle: input.subtitle.trim(),
    region: input.region,
    category: input.category,
    size: input.size,
    rarity: input.rarity,
    lat: Number(input.lat),
    lng: Number(input.lng),
    updatedAt: Date.now(),
  };

  if (input.photoVersion) {
    payload.photoVersion = input.photoVersion;
  }

  await setDoc(docRef, payload, { merge: true });
}

export async function deleteGlobe(id: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, GLOBES_COLLECTION, id));

  // Best-effort cleanup of associated photos in Firebase Storage
  if (storage) {
    const paths = [`globes/${id}.webp`, `globes/thumbs/${id}.webp`];
    await Promise.allSettled(
      paths.map((p) => deleteObject(ref(storage!, p)))
    );
  }
}

export async function seedGlobesToFirestore(): Promise<number> {
  const firestore = requireDb();
  const chunkSize = 400;
  let written = 0;

  for (let i = 0; i < GLOBES.length; i += chunkSize) {
    const batch = writeBatch(firestore);
    const slice = GLOBES.slice(i, i + chunkSize);

    for (const globe of slice) {
      const docRef = doc(collection(firestore, GLOBES_COLLECTION), globe.id);
      batch.set(
        docRef,
        {
          name: globe.name,
          subtitle: globe.subtitle,
          region: globe.region,
          category: globe.category,
          size: globe.size,
          rarity: globe.rarity,
          lat: globe.lat,
          lng: globe.lng,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      written += 1;
    }

    await batch.commit();
  }

  return written;
}

export interface PreparedGlobePhoto {
  fullBlob: Blob;
  thumbBlob: Blob;
  contentType: string;
}

function canvasToCompressedBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (webpBlob) => {
        if (webpBlob && webpBlob.type === 'image/webp') {
          resolve(webpBlob);
          return;
        }
        // Fallback to JPEG if browser does not support WebP canvas encoding (avoids huge PNGs)
        canvas.toBlob(
          (jpegBlob) => {
            if (!jpegBlob) {
              reject(new Error('Failed to encode image.'));
              return;
            }
            resolve(jpegBlob);
          },
          'image/jpeg',
          quality
        );
      },
      'image/webp',
      quality
    );
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected image file.'));
    };
    img.src = url;
  });
}

function drawToCanvas(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxSize: number
): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image canvas.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

export async function prepareGlobePhoto(
  file: File
): Promise<PreparedGlobePhoto> {
  let fullCanvas: HTMLCanvasElement;

  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    try {
      fullCanvas = drawToCanvas(bitmap, bitmap.width, bitmap.height, 1000);
    } finally {
      bitmap.close();
    }
  } else {
    const img = await loadImageElement(file);
    fullCanvas = drawToCanvas(img, img.naturalWidth, img.naturalHeight, 1000);
  }

  // Downscale thumbnail from the already-resized 1000px canvas instead of the full source
  const thumbCanvas = drawToCanvas(
    fullCanvas,
    fullCanvas.width,
    fullCanvas.height,
    128
  );

  const [fullBlob, thumbBlob] = await Promise.all([
    canvasToCompressedBlob(fullCanvas, 0.8),
    canvasToCompressedBlob(thumbCanvas, 0.76),
  ]);

  return {
    fullBlob,
    thumbBlob,
    contentType: fullBlob.type || 'image/webp',
  };
}

export async function uploadPreparedGlobePhoto(
  globeId: string,
  prepared: PreparedGlobePhoto
): Promise<number> {
  if (!storage) {
    throw new Error('Firebase Storage is not configured.');
  }

  const metadata = {
    contentType: prepared.contentType,
    cacheControl: 'public, max-age=2592000',
  };

  await Promise.all([
    uploadBytes(
      ref(storage, `globes/${globeId}.webp`),
      prepared.fullBlob,
      metadata
    ),
    uploadBytes(
      ref(storage, `globes/thumbs/${globeId}.webp`),
      prepared.thumbBlob,
      metadata
    ),
  ]);

  return Date.now();
}

export async function uploadGlobePhoto(
  globeId: string,
  file: File
): Promise<number> {
  const prepared = await prepareGlobePhoto(file);
  return uploadPreparedGlobePhoto(globeId, prepared);
}

export function slugifyGlobeId(name: string, category: Category): string {
  const base = name
    .normalize('NFKD')
    .replace(/['’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!base) return '';
  if (category === 'State' && !base.startsWith('state-')) {
    return `state-${base}`;
  }
  if (category === 'Country' && !base.startsWith('country-')) {
    return `country-${base}`;
  }
  return base;
}
