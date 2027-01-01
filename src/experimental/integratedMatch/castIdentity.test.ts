import { describe, expect, it, vi } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { castNameplateAccent, courtActorLabel, compactHeroNameplate, getCastTintedSprite, heroKitTint, resolveCastVisualProfile } from './castIdentity';

describe('castIdentity', () => {
  it('assigns every career partner a distinct identity and kit profile', () => {
    const mateo = resolveCastVisualProfile('Mateo Vega', 'near', 'mateo');
    const sofia = resolveCastVisualProfile('Sofia Navarro', 'near', 'mateo');
    const lucas = resolveCastVisualProfile('Lucas Lind', 'near', 'mateo');

    expect(mateo.baseBank).toBe('mateo');
    expect(mateo.kitTintRgb).toBeUndefined();
    expect(sofia.baseBank).toBe('mateo');
    expect(sofia.kitTintRgb).toBeDefined();
    expect(lucas.baseBank).toBe('mateo');
    expect(lucas.kitTintRgb).toBeDefined();
    expect(sofia.kitTintRgb).not.toEqual(lucas.kitTintRgb);
    expect(new Set([mateo.accentColor, sofia.accentColor, lucas.accentColor]).size).toBe(3);
  });

  it('gives every opponent pair across all four frontiers two distinct silhouettes (never twin Leo clones)', () => {
    const allPairs = FRONTIERS.flatMap((f) => [
      ...f.ordinaryRivals.map((r) => r.name),
      f.champion.name,
    ]);
    expect(allPairs.length).toBe(12);

    for (const pair of allPairs) {
      const [first, second] = pair.split(' & ');
      const a = resolveCastVisualProfile(first!, 'far', 'mia');
      const b = resolveCastVisualProfile(second!, 'far', 'leo');
      expect(a.baseBank, `${pair} should have two distinct silhouettes`).not.toBe(b.baseBank);
    }
  });

  it('supports Russian first names identically to English cast identities', () => {
    expect(resolveCastVisualProfile('София Наварро', 'near', 'mateo').key).toBe('sofia');
    expect(resolveCastVisualProfile('Лукас Линд', 'near', 'mateo').key).toBe('lucas');
    expect(resolveCastVisualProfile('Маркос', 'far', 'mia').key).toBe('marcos');
    expect(resolveCastVisualProfile('Елена', 'far', 'leo').key).toBe('elena');
  });

  it('keeps canonical hero gold accent and distinct team/cast nameplate accents', () => {
    expect(castNameplateAccent({ displayName: 'Alex', team: 'near', id: 'alex', isHero: true })).toContain('244, 200, 122');
    expect(castNameplateAccent({ displayName: 'Marcos', team: 'far', id: 'mia', isHero: false })).toBe(
      resolveCastVisualProfile('Marcos', 'far', 'mia').accentColor,
    );
  });
});


it('changes actual jersey pixels on the original hero sprite, not other players or skin', () => {
  const rgba = (r:number,g:number,b:number) => [r,g,b,255];
  const fabric = rgba(55,139,170), skin = rgba(185,125,80), outline = rgba(31,32,39);
  const pixels = new Uint8ClampedArray([...fabric,...fabric,...skin,...outline,...fabric,...fabric]);
  const canvas = {width:1,height:6} as HTMLCanvasElement;
  const sprite = {canvas} as Parameters<typeof getCastTintedSprite>[1];
  const buffers:Uint8ClampedArray[]=[];
  vi.stubGlobal('document',{ createElement:()=>({
    getContext:()=>({drawImage(){},getImageData:()=>({data:pixels.slice()}),
      putImageData:(img:{data:Uint8ClampedArray})=>buffers.push(img.data)}),
  }) });
  try{
    const cache=new WeakMap();
    const tide=heroKitTint({id:'alex',isHero:true,heroKitColor:'tide'})!;
    const sunset=heroKitTint({id:'alex',isHero:true,heroKitColor:'sunset'})!;
    expect(tide.kitTintRgb).toEqual([72,197,216]);
    expect(sunset.kitTintRgb).toEqual([239,159,91]);
    expect(heroKitTint({id:'mateo',isHero:false,heroKitColor:'sunset'})).toBeUndefined();
    expect(heroKitTint({id:'alex',isHero:true})).toBeUndefined();
    const tinted=getCastTintedSprite(cache,sprite,tide);
    expect(getCastTintedSprite(cache,sprite,tide)).toBe(tinted);
    getCastTintedSprite(cache,sprite,sunset);
    expect(buffers).toHaveLength(2);
    expect([...buffers[0]!.slice(4,8)]).not.toEqual(fabric);
    expect([...buffers[0]!.slice(4,8)]).not.toEqual([...buffers[1]!.slice(4,8)]);
    for(const data of buffers) {
      expect([...data.slice(0,4)]).toEqual(fabric); // above torso
      expect([...data.slice(8,12)]).toEqual(skin);
      expect([...data.slice(12,16)]).toEqual(outline);
      expect([...data.slice(20,24)]).toEqual(fabric); // below torso
    }
  } finally { vi.unstubAllGlobals(); }
});

it('keeps the ownership tag visible in the compact custom nameplate',()=>{
  const width=(s:string)=> Array.from(s).length*10;
  expect(compactHeroNameplate('Nina','YOU',120,width)).toBe('Nina · YOU');
  expect(compactHeroNameplate('WWWWWWWWWWWWWWWW','YOU',120,width)).toBe('WWWWW… · YOU');
  expect(compactHeroNameplate('Очень длинное имя','ВЫ',45,width)).toBe('ВЫ');
});

it('court hero identity cue is YOU, without hiding partner or rival names',()=>{
 expect(courtActorLabel('Alex',true,'en')).toBe('YOU');
 expect(courtActorLabel('Long custom name',true,'en')).toBe('YOU');
 expect(courtActorLabel('Mateo',false,'en')).toBe('Mateo');
 expect(courtActorLabel('Inez',false,'en')).toBe('Inez');
 expect(courtActorLabel('Alex',true,'ru')).toBe('ВЫ');
});
