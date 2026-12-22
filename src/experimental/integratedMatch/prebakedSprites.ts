// Build-time sprite pack (QF-03 proof). The sprites are produced by the SAME runtime extractor in spriteAtlas.ts
// (scripts dump them once), downscaled to the measured on-screen need and packed into WebP atlases.
// At runtime only drawImage copies remain: no chroma-key, no 12-sheet decode. Opt out with ?runtimeSprites=1.
import type { ActionSequence, IdentityActionBank, ProcessedRacketSet, ProcessedSprite } from './spriteAtlas';
const manifestUrls = import.meta.glob('../../assets/integrated-match/prebaked/manifest.json', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const manifestUrl = manifestUrls['../../assets/integrated-match/prebaked/manifest.json'];

const atlasUrls = import.meta.glob('../../assets/integrated-match/prebaked/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function prebakedUrl(name: string): string | undefined {
  return atlasUrls[`../../assets/integrated-match/prebaked/${name}.webp`];
}

export function prebakedEnabled(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (new URLSearchParams(window.location.search).has('runtimeSprites')) return false;
  return Boolean(prebakedUrl('core'));
}

type FrameRecord = Omit<ProcessedSprite, 'canvas'> & { atlas: string; x: number; y: number; tw: number; th: number };
type SeqRecord = { frames: string[]; status: ActionSequence['status']; contactProgress: number; wristArcRad: number };
type BankRecord = Record<string, SeqRecord>;
export interface PrebakedManifest {
  schema: string;
  frames: Record<string, FrameRecord>;
  court: { w: number; h: number };
  layout: {
    alexFrontHero: string;
    alexByJersey: Record<string, Record<string, BankRecord>>;
    mateo: BankRecord; mia: BankRecord; leo: BankRecord; nora: BankRecord; sam: BankRecord;
    rackets: Record<string, Record<string, { upright: string; angled: string }>>;
    coverage: unknown[];
  };
}

const IDENTITIES = ['mateo', 'mia', 'leo', 'nora', 'sam'] as const;
const JERSEYS = ['starter', 'backyard', 'club_slate'];
const BANDS = ['navy', 'teal', 'amber'];
const RACKETS = ['northglass', 'backyard', 'graphite_pro'];
const GRIPS = ['cream', 'teal', 'coral'];
const ACTIONS = ['ready', 'split_step', 'run_right', 'run_left', 'forehand', 'backhand', 'serve',
  'volley_fh', 'volley_bh', 'lob', 'bandeja', 'smash', 'glass_watch', 'glass_recover_fh',
  'glass_recover_bh', 'celebrate', 'defeat'] as const;

export function validatePrebakedManifest(value: unknown): PrebakedManifest {
  const m = value as PrebakedManifest;
  const invalid = () => new Error('Invalid prebaked sprite manifest');
  if (!m || m.schema !== 'padel-prebaked-sprites/1' || !m.frames || !m.layout
    || !Number.isInteger(m.court?.w) || m.court.w <= 0 || !Number.isInteger(m.court?.h) || m.court.h <= 0
    || !Array.isArray(m.layout.coverage) || m.layout.coverage.length !== 6 || !Object.keys(m.frames).length) throw invalid();
  for (const frame of Object.values(m.frames)) {
    if (!frame || typeof frame.atlas !== 'string' || !/^(core|kit-[a-z_]+-[a-z]+)$/.test(frame.atlas)
      || ![frame.x, frame.y, frame.tw, frame.th, frame.width, frame.height].every(Number.isInteger)
      || frame.x < 0 || frame.y < 0 || frame.tw <= 0 || frame.th <= 0 || frame.width <= 0 || frame.height <= 0
      || ![frame.anchorX, frame.anchorY, frame.handX, frame.handY, frame.racketAngle, frame.heightScale,
        frame.sweetSpotOffsetX, frame.sweetSpotOffsetY].every(Number.isFinite)
      || frame.heightScale <= 0 || !['upright', 'angled'].includes(frame.racketOrientation)
      || typeof frame.racketBehind !== 'boolean' || typeof frame.drawGripOverlay !== 'boolean') throw invalid();
  }
  const inAtlas = (id: string, atlas: string) => Object.hasOwn(m.frames, id) && m.frames[id]?.atlas === atlas;
  const assertBank = (bank: BankRecord | undefined, atlas: string) => {
    if (!bank) throw invalid();
    for (const action of ACTIONS) {
      const seq = bank[action];
      if (!seq || !Array.isArray(seq.frames) || !seq.frames.length || !seq.frames.every(id => inAtlas(id, atlas))
        || !['registered', 'approximate', 'unsupported'].includes(seq.status)
        || !Number.isFinite(seq.contactProgress) || seq.contactProgress < 0 || seq.contactProgress > 1
        || !Number.isFinite(seq.wristArcRad)) throw invalid();
    }
  };
  if (!inAtlas(m.layout.alexFrontHero, 'core')) throw invalid();
  for (const identity of IDENTITIES) assertBank(m.layout[identity], 'core');
  for (const jersey of JERSEYS) for (const band of BANDS) {
    const atlas = jersey === 'starter' && band === 'navy' ? 'core' : `kit-${jersey}-${band}`;
    assertBank(m.layout.alexByJersey?.[jersey]?.[band], atlas);
  }
  for (const racket of RACKETS) for (const grip of GRIPS) {
    const rec = m.layout.rackets?.[racket]?.[grip];
    if (!rec || !inAtlas(rec.upright, 'core') || !inAtlas(rec.angled, 'core')) throw invalid();
  }
  return m;
}

export async function fetchPrebakedManifest(): Promise<PrebakedManifest> {
  if (!manifestUrl) throw new Error('Missing prebaked sprite manifest');
  const res = await fetch(manifestUrl);
  if (!res.ok) throw new Error(`prebaked manifest ${res.status}`);
  return validatePrebakedManifest(await res.json());
}

/** Turns manifest records into ProcessedSprite objects, copying each frame out of its atlas once. */
export class PrebakedSpriteSource {
  private readonly built = new Map<string, ProcessedSprite>();
  constructor(
    readonly manifest: PrebakedManifest,
    private readonly atlases: Map<string, HTMLImageElement>,
  ) {}

  addAtlas(name: string, img: HTMLImageElement): void {
    this.atlases.set(name, img);
  }

  sprite(id: string): ProcessedSprite {
    const cached = this.built.get(id);
    if (cached) return cached;
    const { atlas, x, y, tw, th, ...meta } = this.manifest.frames[id]!;
    const img = this.atlases.get(atlas);
    if (!img || x + tw > img.naturalWidth || y + th > img.naturalHeight) throw new Error(`Invalid prebaked atlas bounds: ${atlas}/${id}`);
    const canvas = document.createElement('canvas');
    canvas.width = tw;
    canvas.height = th;
    canvas.getContext('2d')!.drawImage(img, x, y, tw, th, 0, 0, tw, th);
    // width/height stay in the original extractor's pixel units: the renderer only uses them for proportions.
    const sprite: ProcessedSprite = { ...meta, canvas };
    this.built.set(id, sprite);
    return sprite;
  }

  bank(rec: BankRecord, transform?:(sprite:ProcessedSprite,id:string)=>ProcessedSprite): IdentityActionBank {
    const transformed=new Map<string,ProcessedSprite>();
    const get=(id:string)=>{
      if(!transform)return this.sprite(id);
      const cached=transformed.get(id);if(cached)return cached;
      const next=transform(this.sprite(id),id);transformed.set(id,next);return next;
    };
    return Object.fromEntries(
      Object.entries(rec).map(([k, s]) => [k, { frames: s.frames.map(get), status: s.status, contactProgress: s.contactProgress, wristArcRad: s.wristArcRad }]),
    ) as unknown as IdentityActionBank;
  }

  racketSet(rec: { upright: string; angled: string }): ProcessedRacketSet {
    return { upright: this.sprite(rec.upright), angled: this.sprite(rec.angled) };
  }
}
