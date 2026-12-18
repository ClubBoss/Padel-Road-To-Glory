import type { AthleteActionKind, PoseCoverageStatus } from './contract';
import type { ActionSequence, IdentityActionBank, ProcessedSprite } from './spriteAtlas';

export type RegionalIdentityId = 'lina' | 'hugo' | 'rafa' | 'bea';

const REGIONAL_NAME_MAP: Readonly<Record<string, RegionalIdentityId>> = {
  lina: 'lina',
  'лина': 'lina',
  hugo: 'hugo',
  'уго': 'hugo',
  rafa: 'rafa',
  'рафа': 'rafa',
  bea: 'bea',
  'беа': 'bea',
};

const REQUIRED_ACTIONS: readonly AthleteActionKind[] = [
  'ready', 'split_step', 'run_right', 'run_left',
  'forehand', 'backhand', 'serve', 'volley_fh', 'volley_bh',
  'lob', 'bandeja', 'smash', 'glass_watch',
  'glass_recover_fh', 'glass_recover_bh', 'celebrate', 'defeat',
];

export interface RegionalFrameRecord extends Omit<ProcessedSprite, 'canvas'> {
  readonly atlas: 'regional';
  readonly x: number;
  readonly y: number;
  readonly tw: number;
  readonly th: number;
}

export interface RegionalSeqRecord {
  readonly frames: readonly string[];
  readonly status: PoseCoverageStatus;
  readonly contactProgress: number;
  readonly wristArcRad: number;
}

export type RegionalBankRecord = Record<AthleteActionKind, RegionalSeqRecord>;

export interface RegionalSpriteManifest {
  readonly schema: 'padel-regional-sprites/1';
  readonly atlas: { readonly file: string; readonly w: number; readonly h: number };
  readonly portraitsSha256: Readonly<Record<string, string>>;
  readonly frames: Readonly<Record<string, RegionalFrameRecord>>;
  readonly layout: Readonly<Partial<Record<RegionalIdentityId, RegionalBankRecord>>>;
}

const manifestUrls = import.meta.glob('../../assets/integrated-match/regional/manifest.json', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const atlasUrls = import.meta.glob('../../assets/integrated-match/regional/regional-pairs.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function resolveRegionalIdentity(displayName: string): RegionalIdentityId | undefined {
  const token = displayName.trim().toLowerCase().split(/[\s·-]+/)[0] ?? '';
  return REGIONAL_NAME_MAP[token];
}

export function validateRegionalSpriteManifest(
  value: unknown,
  decodedAtlas?: { readonly width: number; readonly height: number },
): RegionalSpriteManifest {
  const m = value as RegionalSpriteManifest;
  const fail = (reason: string) => new Error(`Invalid regional sprite manifest: ${reason}`);
  if (!m || m.schema !== 'padel-regional-sprites/1' || !m.frames || !m.layout || !m.atlas) {
    throw fail('header');
  }
  const atlasW = decodedAtlas?.width ?? m.atlas.w;
  const atlasH = decodedAtlas?.height ?? m.atlas.h;
  if (!Number.isInteger(atlasW) || atlasW <= 0 || !Number.isInteger(atlasH) || atlasH <= 0) {
    throw fail('atlas');
  }
  if (decodedAtlas && (decodedAtlas.width !== m.atlas.w || decodedAtlas.height !== m.atlas.h)) {
    throw fail('atlas-dimensions');
  }

  for (const [id, frame] of Object.entries(m.frames)) {
    if (
      !frame ||
      frame.atlas !== 'regional' ||
      ![frame.x, frame.y, frame.tw, frame.th, frame.width, frame.height].every(Number.isInteger) ||
      frame.x < 0 || frame.y < 0 || frame.tw <= 0 || frame.th <= 0 ||
      frame.x + frame.tw > atlasW || frame.y + frame.th > atlasH ||
      frame.width <= 0 || frame.height <= 0 ||
      ![
        frame.anchorX, frame.anchorY, frame.handX, frame.handY,
        frame.racketAngle, frame.heightScale, frame.sweetSpotOffsetX, frame.sweetSpotOffsetY,
      ].every(Number.isFinite) ||
      frame.heightScale <= 0 ||
      frame.anchorY < frame.height * 0.7 ||
      (frame.racketOrientation !== 'upright' && frame.racketOrientation !== 'angled') ||
      typeof frame.racketBehind !== 'boolean' ||
      typeof frame.drawGripOverlay !== 'boolean'
    ) {
      throw fail(`frame:${id}`);
    }
  }

  const actors = Object.keys(m.layout) as RegionalIdentityId[];
  if (!actors.length) throw fail('empty-layout');
  for (const actor of actors) {
    const bank = m.layout[actor];
    if (!bank) throw fail(`actor:${actor}`);
    for (const action of REQUIRED_ACTIONS) {
      const seq = bank[action];
      if (
        !seq ||
        !Array.isArray(seq.frames) ||
        !seq.frames.length ||
        !seq.frames.every(fid => fid.startsWith(`${actor}-`) && Object.hasOwn(m.frames, fid)) ||
        (seq.status !== 'registered' && seq.status !== 'approximate') ||
        !Number.isFinite(seq.contactProgress) || seq.contactProgress < 0 || seq.contactProgress > 1 ||
        !Number.isFinite(seq.wristArcRad)
      ) {
        throw fail(`${actor}.${action}`);
      }
    }
  }
  return m;
}

export function buildRegionalBanksFromSource(
  manifest: RegionalSpriteManifest,
  sliceFrame: (id: string, record: RegionalFrameRecord) => HTMLCanvasElement,
): Partial<Record<RegionalIdentityId, IdentityActionBank>> {
  const spriteCache = new Map<string, ProcessedSprite>();
  const spriteFor = (id: string): ProcessedSprite => {
    const existing = spriteCache.get(id);
    if (existing) return existing;
    const rec = manifest.frames[id]!;
    const { atlas: _a, x: _x, y: _y, tw: _tw, th: _th, ...meta } = rec;
    const built: ProcessedSprite = { ...meta, canvas: sliceFrame(id, rec) };
    spriteCache.set(id, built);
    return built;
  };

  const out: Partial<Record<RegionalIdentityId, IdentityActionBank>> = {};
  for (const [actor, bank] of Object.entries(manifest.layout) as Array<[RegionalIdentityId, RegionalBankRecord]>) {
    const entries = Object.entries(bank).map(([action, seq]): [AthleteActionKind, ActionSequence] => [
      action as AthleteActionKind,
      {
        frames: seq.frames.map(spriteFor),
        status: seq.status,
        contactProgress: seq.contactProgress,
        wristArcRad: seq.wristArcRad,
      },
    ]);
    out[actor] = Object.fromEntries(entries) as IdentityActionBank;
  }
  return out;
}

let cachedRegionalBanksPromise: Promise<Partial<Record<RegionalIdentityId, IdentityActionBank>>> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load regional atlas: ${src}`));
    img.src = src;
  });
}

/** Lazy-loads the isolated Regional original-identity atlas once on demand. */
export function loadRegionalSpriteBanks(): Promise<Partial<Record<RegionalIdentityId, IdentityActionBank>>> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve({});
  }
  if (cachedRegionalBanksPromise) return cachedRegionalBanksPromise;
  const mUrl = manifestUrls['../../assets/integrated-match/regional/manifest.json'];
  const aUrl = atlasUrls['../../assets/integrated-match/regional/regional-pairs.webp'];
  if (!mUrl || !aUrl) return Promise.resolve({});

  cachedRegionalBanksPromise = Promise.all([
    fetch(mUrl).then(r => {
      if (!r.ok) throw new Error(`regional manifest ${r.status}`);
      return r.json();
    }),
    loadImage(aUrl),
  ])
    .then(([rawManifest, atlasImg]) => {
      const manifest = validateRegionalSpriteManifest(rawManifest, {
        width: atlasImg.naturalWidth,
        height: atlasImg.naturalHeight,
      });
      return buildRegionalBanksFromSource(manifest, (_id, rec) => {
        const canvas = document.createElement('canvas');
        canvas.width = rec.tw;
        canvas.height = rec.th;
        canvas.getContext('2d')!.drawImage(atlasImg, rec.x, rec.y, rec.tw, rec.th, 0, 0, rec.tw, rec.th);
        return canvas;
      });
    })
    .catch((err) => {
      cachedRegionalBanksPromise = null;
      throw err;
    });

  return cachedRegionalBanksPromise;
}
