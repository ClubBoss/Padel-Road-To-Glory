import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { clubExhibitionEnabled } from '../src/experimental/livingWorld7/clubExhibition';
import { livingUniverseEnabled } from '../src/experimental/livingUniverse/LivingUniverse';
import { isLivingV05 } from '../src/experimental/livingCareerV05/livingV05';
import { livingWorldEnabled } from '../src/experimental/livingWorld7/worldModel';
import { pastSeriesCaseEnabled } from '../src/experimental/waveX2/pastSeriesCase';
import { trialResultEnabled } from '../src/experimental/liveSettlement/verifiedTrialPartner';
import { crownSeriesEnabled } from '../src/experimental/livingWorld7/postCrownSeries';
import { describe, expect, it } from 'vitest';
import { clubhouseLiveIntegratedRpgEnabled } from '../src/experimental/livePractice/heroMasteryV1';
import { duplicateFocusEnabled, economyPilotEnabled, unifiedAlphaEnabled, techniqueMasteryEnabled } from '../src/experimental/athleteMastery9/techniqueMasteryFlag';
import { localCareerUrl } from './local-career-profile.mjs';
import { sessionPaceEnabled } from '../src/experimental/waveX2/sessionPace';
import { kitFittingEnabled } from '../src/experimental/waveX2/kitFitting';
import { clubhouseUxEnabled } from '../src/experimental/waveX2/livingSession';
import { inc2CareerDb, inc2Ladder, inc2Query } from '../src/experimental/incrementalV02/flag';

describe('loopback ordinary career launch', () => {
  it('enters the real playtest route with existing ordinary feature gates', () => {
    const url = localCareerUrl();
    expect(url.origin).toBe('http://127.0.0.1:5197');
    expect(url.pathname).toBe('/playtest');
    expect(inc2Query(url.search)).toBe(true);
    expect(clubhouseUxEnabled(url.pathname, url.searchParams, true)).toBe(true);
    expect(sessionPaceEnabled(url.pathname, url.searchParams)).toBe(true);
    expect(kitFittingEnabled(url.pathname, url.search)).toBe(true);
    expect(url.searchParams.get('talent3')).toBe('1'); // Existing V2 receiving-side controls.
    expect(['cup','arena','liveChangeover1','offline','savekey'].some(flag => url.searchParams.has(flag))).toBe(false);
  });
  it('allows only feature-level disabling and supported locale/port', () => {
    const url = localCareerUrl({ port: 5500, lang: 'ru', disable: ['sessionPace1'] });
    expect(url.searchParams.get('lang')).toBe('ru');
    expect(sessionPaceEnabled(url.pathname, url.searchParams)).toBe(false);
    expect(kitFittingEnabled(url.pathname, url.search)).toBe(true);
    expect(() => localCareerUrl({ disable: ['inc2'] })).toThrow();
    expect(() => localCareerUrl({ port: 80 })).toThrow();
  });
});

describe('explicit full career composition', () => {
  it('keeps existing flags unchanged and only adds the compatible ordinary options', () => {
    const base = localCareerUrl();
    const full = localCareerUrl({profile:'full'});
    for (const [flag,value] of base.searchParams) expect(full.searchParams.getAll(flag)).toEqual([value]);
    expect(full.origin + full.pathname).toBe(base.origin + base.pathname);
    expect(inc2CareerDb(full.search)).toBe(inc2CareerDb(base.search));
    expect(inc2Ladder(full.search)).toBe(inc2Ladder(base.search));
    expect(isLivingV05(true,true,full.searchParams)).toBe(true);
    expect(full.searchParams.get('careerNotes4')).toBe('1');
    expect(livingUniverseEnabled(base.pathname,base.searchParams,true)).toBe(false);
    expect(livingUniverseEnabled(full.pathname,full.searchParams,isLivingV05(true,true,full.searchParams))).toBe(true);
    expect(livingUniverseEnabled(full.pathname,full.searchParams,false)).toBe(false);
    expect(livingWorldEnabled(full.search)).toBe(true);
    expect(full.searchParams.get('partnership1')).toBe('1');
    expect(full.searchParams.get('clubGoal1')).toBe('1');
    expect(pastSeriesCaseEnabled(full.pathname,full.search)).toBe(true);
    expect(trialResultEnabled(full.pathname,full.search)).toBe(true);
    expect(crownSeriesEnabled(full.pathname,full.search)).toBe(true);
    expect(crownSeriesEnabled(base.pathname,base.search)).toBe(false);
    expect(clubExhibitionEnabled(base.search)).toBe(false);
    expect(clubExhibitionEnabled(full.search)).toBe(true);
    expect(full.searchParams.has('clubRivalChoices1')).toBe(false);
    expect(sessionPaceEnabled(full.pathname, full.searchParams)).toBe(true);
    expect(['cup','cupRoad5','arena','liveChangeover1','offline','savekey','proof','academy1','inc2ladder']
      .some(flag => full.searchParams.has(flag))).toBe(false);
  });
  it('opens the single integrated career without enabling any older isolated pilot', () => {
    const url = localCareerUrl({profile:'full', integrated:true});
    const normal = localCareerUrl({profile:'full'});
    expect(normal.searchParams.has('rpgLive1')).toBe(false);
    expect(clubhouseLiveIntegratedRpgEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
    expect(['heroMastery1','rivalPlacement1','liveChangeover1','racketChoice1','arena','cup']
      .some(flag => url.searchParams.has(flag))).toBe(false);
    url.searchParams.delete('rpgLive1');
    expect(url.href).toBe(normal.href);
  });
  it('respects explicit disables without adding inactive dependent flags', () => {
    const url = localCareerUrl({profile:'full', disable:['living5','pastSeriesCase']});
    expect(['living5','universe4','clubGoal1','partnership1','pastSeriesCase'].some(flag=>url.searchParams.has(flag))).toBe(false);
    expect(url.searchParams.get('clubSeries1')).toBe('1');
    expect(clubExhibitionEnabled(url.search)).toBe(false);
    expect(clubExhibitionEnabled(localCareerUrl({profile:'full', disable:['world7']}).search)).toBe(false);
    expect(clubExhibitionEnabled(localCareerUrl({profile:'full', disable:['clubExhibition1']}).search)).toBe(false);
    expect(() => localCareerUrl({profile:'arena'})).toThrow();
    expect(() => localCareerUrl({profile:'full', disable:['inc2']})).toThrow();
  });
});

describe('explicit local stamina career', () => {
  it('adds only the tested ordinary V5 stamina flags without changing legacy launch', () => {
    const normal = localCareerUrl({profile:'full', integrated:true});
    const stamina = localCareerUrl({profile:'full', staminaCareer:true});
    expect(stamina.searchParams.getAll('staminaCareer1')).toEqual(['1']);
    expect(stamina.searchParams.getAll('rpgDepth1')).toEqual(['1']);
    expect(stamina.searchParams.has('proof')).toBe(false);
    stamina.searchParams.delete('staminaCareer1');
    stamina.searchParams.delete('rpgDepth1');
    expect(stamina.href).toBe(normal.href);
    expect(() => localCareerUrl({staminaCareer:true})).toThrow(/profile=full/);
    expect(() => localCareerUrl({profile:'full', staminaCareer:true, disable:['talent3']})).toThrow(/feature set/);
  });
});

describe('exact local career artifact preview', () => {
  const html = '<!doctype html><title>exact build</title>';
  const exactHash = createHash('sha256').update(html).digest('hex');

  function cli(args, builtHtml = html) {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'career-preview-')));
    try {
      const scripts = join(root, 'scripts');
      const viteDir = join(root, 'node_modules/vite/bin');
      mkdirSync(scripts);
      mkdirSync(viteDir, { recursive: true });
      copyFileSync(fileURLToPath(new URL('./local-career-profile.mjs', import.meta.url)),
        join(scripts, 'local-career-profile.mjs'));
      writeFileSync(join(viteDir, 'vite.js'),
        "console.log('VITE_LAUNCH ' + JSON.stringify(process.argv.slice(2)));");
      if (builtHtml !== null) {
        mkdirSync(join(root, 'dist'));
        writeFileSync(join(root, 'dist/index.html'), builtHtml);
      }
      const run = spawnSync(process.execPath, [join(scripts, 'local-career-profile.mjs'), ...args],
        { cwd: scripts, encoding: 'utf8' });
      expect(run.error).toBeUndefined();
      return run;
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }

  it('keeps the ordinary dev command with no built artifact', () => {
    const run = cli(['--port=5500'], null);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('VITE_LAUNCH ["--host","127.0.0.1","--port","5500","--strictPort"]');
  });

  it('serves the checked artifact on loopback with the existing profile URL', () => {
    const run = cli(['--preview', `--html-sha256=${exactHash}`, '--port=5500', '--profile=full']);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({ port: 5500, profile: 'full' }).href);
    expect(run.stdout).toContain('VITE_LAUNCH ["preview","--outDir","dist","--host","127.0.0.1","--port","5500","--strictPort"]');
  });

  it('prints the exact integrated entry and continues to verify the bundle hash', () => {
    const args = ['--preview', `--html-sha256=${exactHash}`, '--port=5500', '--profile=full', '--integrated'];
    const run = cli(args);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({port:5500,profile:'full',integrated:true}).href);
    expect(cli(args,html + 'changed').stdout).not.toContain('VITE_LAUNCH');
  });

  it('starts stamina only as an exact loopback preview', () => {
    const args = ['--profile=full', '--stamina-career', '--port=5500'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run = cli([...args, '--preview', `--html-sha256=${exactHash}`]);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({ port: 5500, profile:'full', staminaCareer:true }).href);
    expect(run.stdout).toContain('VITE_LAUNCH ["preview","--outDir","dist","--host","127.0.0.1","--port","5500","--strictPort"]');
    expect(run.stdout).toContain('prior playtest saves are unchanged');
  });

  it('starts the A633 review profile only with exact loopback Stamina + Crown Mastery flags', () => {
    const flags = ['--profile=full','--stamina-career','--career-mastery','--port=5500'];
    const normal = localCareerUrl({port:5500,profile:'full',staminaCareer:true,careerMastery:true});
    expect(normal.searchParams.has('a633Career1')).toBe(false);
    expect(() => localCareerUrl({profile:'full',staminaCareer:true,a633Career:true})).toThrow(/career-mastery/);
    expect(cli([...flags,'--a633-career']).stderr).toMatch(/requires --preview/);
    const run = cli([...flags,'--a633-career','--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(normal.href + '&a633Career1=1');
    expect(run.stdout).toContain('A633 local career challenger');
    expect(run.stdout).toContain('127.0.0.1');
  });

  it('activates the narrative only in the explicit Closed Alpha preview and leaves ordinary launch alone', () => {
    const full = {profile:'full', staminaCareer:true, careerMastery:true, port:5932};
    const ordinary = localCareerUrl(full);
    const alpha = localCareerUrl({...full,closedAlpha:true});
    expect(alpha.origin).toBe('http://127.0.0.1:5932');
    expect(alpha.searchParams.get('world7')).toBe('1');
    expect(alpha.searchParams.get('closedAlpha1')).toBe('1');
    expect(alpha.searchParams.get('career8')).toBe('1');
    alpha.searchParams.delete('closedAlpha1');
    alpha.searchParams.delete('career8');
    expect(alpha.href).toBe(ordinary.href);
    expect(() => localCareerUrl({...full,closedAlpha:true,a633Career:true})).toThrow(/Closed Alpha/);
    expect(() => localCareerUrl({...full,closedAlpha:true,elementTraining:true})).toThrow(/Closed Alpha/);
    const args = ['--profile=full','--stamina-career','--career-mastery','--closed-alpha'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run = cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain('closedAlpha1=1&career8=1');
    expect(run.stdout).toContain('127.0.0.1:5932');
    expect(run.stdout).toContain('Closed Alpha narrative review only');
  });

  it('offers a separate sealed Closed Alpha preview with Equipment Mastery only by explicit opt-in', () => {
    const alpha = {profile:'full', staminaCareer:true, careerMastery:true, closedAlpha:true, port:5933};
    const normal = localCareerUrl(alpha);
    expect(normal.searchParams.has('equipment-mastery')).toBe(false);
    const pilot = localCareerUrl({...alpha, equipmentMastery:true});
    expect(pilot.searchParams.get('equipment-mastery')).toBe('1');
    expect(pilot.searchParams.get('career8')).toBe('1');
    pilot.searchParams.delete('equipment-mastery');
    expect(pilot.href).toBe(normal.href);
    expect(() => localCareerUrl({equipmentMastery:true})).toThrow(/career-mastery/);
    expect(() => localCareerUrl({...alpha, closedAlpha:false, equipmentMastery:true, elementTraining:true})).toThrow(/element training/);
    const args = ['--profile=full','--stamina-career','--career-mastery','--closed-alpha','--equipment-mastery'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run = cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain('closedAlpha1=1&career8=1&equipment-mastery=1');
    expect(run.stdout).toContain('127.0.0.1:5933');
    expect(run.stdout).toContain('Isolated Equipment Mastery save');
  });

  it('gates Technique Mastery to its own sealed Closed Alpha launch', () => {
    const base={profile:'full',staminaCareer:true,careerMastery:true,closedAlpha:true};
    expect(localCareerUrl(base).searchParams.has('techniqueMastery1')).toBe(false);
    for (const incompatible of [{closedAlpha:false},{flatDrive:true},{equipmentMastery:true}])
      expect(()=>localCareerUrl({...base,...incompatible,techniqueMastery:true})).toThrow(/closed-alpha/);
    const args=['--profile=full','--stamina-career','--career-mastery','--closed-alpha','--technique-mastery'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run=cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({...base,techniqueMastery:true,port:5937}).href);
    expect(run.stdout).toContain('Isolated Technique Mastery');
  });

  it('launches one sealed combined profile, refusing incomplete/ambiguous routes and legacy flag mixing', () => {
    const url=localCareerUrl({profile:'full',unifiedAlpha:true,port:5940});
    const {pathname,hostname,searchParams}=url;
    expect(unifiedAlphaEnabled(pathname,hostname,searchParams)).toBe(true);
    expect(techniqueMasteryEnabled(pathname,hostname,searchParams)).toBe(true);
    expect(unifiedAlphaEnabled(pathname,'example.com',searchParams)).toBe(false);
    for(const flag of ['a633Career1','dualStamina1','elementTraining1','flatDrive1','equipment-mastery']) {
      const q=new URLSearchParams(searchParams);
      q.append(flag,'1');
      expect(unifiedAlphaEnabled(pathname,hostname,q)).toBe(false);
    }
    for(const flag of ['unifiedAlpha1','longAthlete1','techniqueMastery1','outfitPacing2','outcomes']) {
      const q=new URLSearchParams(searchParams);
      q.delete(flag);
      expect(unifiedAlphaEnabled(pathname,hostname,q)).toBe(false);
      expect(techniqueMasteryEnabled(pathname,hostname,q)).toBe(false);
    }
    expect(()=>localCareerUrl({profile:'full',staminaCareer:true,careerMastery:true,closedAlpha:true,equipmentMastery:true,techniqueMastery:true})).toThrow();
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,a633Career:true})).toThrow();
    const combined=localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633:true});
    expect(combined.searchParams.get('a633Career1')).toBe('1');
    expect(combined.searchParams.get('unifiedA6331')).toBe('1');
    expect(unifiedAlphaEnabled(combined.pathname,combined.hostname,combined.searchParams)).toBe(true);
    combined.searchParams.delete('unifiedA6331');
    expect(unifiedAlphaEnabled(combined.pathname,combined.hostname,combined.searchParams)).toBe(false);
    const journey=cli(['--profile=full','--unified-premium-journey-test','--preview',`--html-sha256=${exactHash}`]);
    expect(journey.status,journey.stderr).toBe(0);
    expect(journey.stdout).toContain('premiumJourney1=1');
    expect(journey.stdout).toContain('127.0.0.1:5956');
    const rebuild=cli(['--profile=full','--unified-specialization-rebuild-test','--preview',`--html-sha256=${exactHash}`]);
    expect(rebuild.status,rebuild.stderr).toBe(0);
    expect(rebuild.stdout).toContain('specializationRebuild1=1');
    expect(rebuild.stdout).toContain('127.0.0.1:5960');
    const control=cli(['--profile=full','--unified-premium-control-test','--preview',`--html-sha256=${exactHash}`]);
    expect(control.status,control.stderr).toBe(0);
    expect(control.stdout).toContain('premiumControlJourney1=1');
    expect(control.stdout).toContain('127.0.0.1:5962');
    const sportingJourney=cli(['--profile=full','--unified-premium-sporting-journey-test','--preview',`--html-sha256=${exactHash}`]);
    expect(sportingJourney.status,sportingJourney.stderr).toBe(0);
    expect(sportingJourney.stdout).toContain('premiumJourney1=2');
    expect(sportingJourney.stdout).toContain('unifiedA6332=1');
    expect(sportingJourney.stdout).toContain('127.0.0.1:5959');
    const v2run=cli(['--profile=full','--unified-a633-v2-test','--preview',`--html-sha256=${exactHash}`]);
    expect(v2run.status,v2run.stderr).toBe(0);
    expect(v2run.stdout).toContain('unifiedA6332=1');
    expect(v2run.stdout).toContain('127.0.0.1:5953');
    const args=['--profile=full','--unified-closed-alpha'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run=cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(url.href);
  });

  it('launches the isolated economy pilot only off the full standard Unified profile',()=>{
    const url=localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,port:5943});
    const {pathname,hostname,searchParams}=url;
    expect(economyPilotEnabled(pathname,hostname,searchParams)).toBe(true);
    expect(economyPilotEnabled(pathname,'example.com',searchParams)).toBe(false);
    for(const k of ['premiumEconomyTest1','economyPilot1','unifiedA6331','a633Career1','dualStamina1','inc2ladder','athletePlan1']){
      const q=new URLSearchParams(searchParams);q.append(k,'1');
      expect(unifiedAlphaEnabled(pathname,hostname,q)).toBe(false);
    }
    const partial=new URLSearchParams(searchParams);partial.delete('unifiedAlpha1');
    expect(economyPilotEnabled(pathname,hostname,partial)).toBe(false);
    expect(localCareerUrl({profile:'full',unifiedAlpha:true}).searchParams.has('premiumEconomyTest1')).toBe(false);
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633:true,economyPilot:true})).toThrow();
    expect(()=>localCareerUrl({profile:'full',economyPilot:true})).toThrow();
    const args=['--profile=full','--unified-premium-economy-test'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run=cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(url.href);
  });

  it('launches RPG & Incremental 3.0 as its own isolated career',()=>{
    const url=localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,incremental3:true,port:5948});
    expect(url.searchParams.get('rpgIncremental3')).toBe('1');
    expect(url.searchParams.has('premiumEconomyChallenger1')).toBe(false);
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,economyChallenger:true,incremental3:true})).toThrow(/3.0/);
    const run=cli(['--profile=full','--unified-rpg-incremental3','--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(url.href);
    expect(run.stdout).toContain('RPG & Incremental 3.0 TEST');
  });

  it('launches the conservative economy challenger as its own isolated career',()=>{
    const url=localCareerUrl({profile:'full',unifiedAlpha:true,economyPilot:true,economyChallenger:true,port:5945});
    expect(url.searchParams.get('premiumEconomyTest1')).toBe('1');
    expect(url.searchParams.get('premiumEconomyChallenger1')).toBe('1');
    expect(economyPilotEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
    expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,economyChallenger:true})).toThrow(/variant/);
    const args=['--profile=full','--unified-premium-economy-challenger'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run=cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(url.href);
    expect(run.stdout).toContain('Premium Economy challenger TEST');
  });

  it('gates Flat Drive to a sealed, separate Closed Alpha launch', () => {
    const base = {profile:'full',staminaCareer:true,careerMastery:true,closedAlpha:true};
    expect(localCareerUrl(base).searchParams.has('flatDrive1')).toBe(false);
    expect(() => localCareerUrl({...base,closedAlpha:false,flatDrive:true})).toThrow(/closed-alpha/);
    expect(() => localCareerUrl({...base,equipmentMastery:true,flatDrive:true})).toThrow(/other challenger/);
    const args=['--profile=full','--stamina-career','--career-mastery','--closed-alpha','--flat-drive'];
    expect(cli(args).stderr).toMatch(/requires --preview/);
    const run=cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({...base,flatDrive:true,port:5936}).href);
    expect(run.stdout).toContain('Isolated Flat Drive test');
  });

  it('arms outfit styles only in their separately flagged, exact loopback preview', () => {
    const base = {profile:'full', staminaCareer:true, careerMastery:true, closedAlpha:true, equipmentMastery:true};
    expect(localCareerUrl(base).searchParams.has('outfitStyles1')).toBe(false);
    expect(() => localCareerUrl({...base,closedAlpha:false,outfitStyles:true})).toThrow(/closed-alpha/);
    expect(() => localCareerUrl({...base,equipmentMastery:false,outfitStyles:true})).toThrow(/equipment-mastery/);
    const args = ['--profile=full','--stamina-career','--career-mastery','--closed-alpha','--equipment-mastery','--outfit-styles'];
    const run = cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({...base,outfitStyles:true,port:5934}).href);
    expect(run.stdout).toContain('Isolated Outfit Styles test');
    expect(cli(args).stderr).toMatch(/requires --preview/);
  });

  it('isolates the outfit pacing pilot from all existing review URLs', () => {
    const base = {profile:'full', staminaCareer:true, careerMastery:true, closedAlpha:true, equipmentMastery:true, outfitStyles:true};
    expect(localCareerUrl(base).searchParams.has('outfitPacing1')).toBe(false);
    expect(() => localCareerUrl({...base,outfitStyles:false,outfitPacing:true})).toThrow(/outfit-styles/);
    const args = ['--profile=full','--stamina-career','--career-mastery','--closed-alpha','--equipment-mastery','--outfit-styles','--outfit-pacing'];
    const run = cli([...args,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl({...base,outfitPacing:true,port:5935}).href);
    expect(run.stdout).toContain('Isolated Outfit Pacing test');
    expect(cli(args).stderr).toMatch(/requires --preview/);
  });

  it('starts element training only on its isolated exact local career preview', () => {
    const baseline={port:5500,profile:'full',staminaCareer:true,careerMastery:true};
    const flags=['--profile=full','--stamina-career','--career-mastery','--port=5500','--element-training'];
    expect(localCareerUrl(baseline).searchParams.has('elementTraining1')).toBe(false);
    expect(localCareerUrl({...baseline,a633Career:true}).searchParams.has('elementTraining1')).toBe(false);
    expect(() => localCareerUrl({...baseline,careerMastery:false,elementTraining:true})).toThrow(/career-mastery/);
    expect(() => localCareerUrl({...baseline,a633Career:true,elementTraining:true})).toThrow(/a633/);
    expect(cli(flags).stderr).toMatch(/requires --preview/);
    const run=cli([...flags,'--preview',`--html-sha256=${exactHash}`]);
    expect(run.status,run.stderr).toBe(0);
    expect(run.stdout).toContain(localCareerUrl(baseline).href+'&elementTraining1=1');
    expect(run.stdout).toContain('separate local save');
  });

  it.each([
    [['--preview'], html, /requires --html-sha256/],
    [['--preview', '--html-sha256=bad'], html, /64 hexadecimal characters/],
    [['--preview', `--html-sha256=${exactHash}`], null, /Missing dist\/index\.html/],
    [['--preview', `--html-sha256=${exactHash}`], html + 'changed', /SHA-256 mismatch/],
    [[`--html-sha256=${exactHash}`], html, /only valid with --preview/],
  ])('fails closed before starting Vite (%s)', (args, builtHtml, reason) => {
    const run = cli(args, builtHtml);
    expect(run.status).not.toBe(0);
    expect(run.stderr).toMatch(reason);
    expect(run.stdout).not.toContain('VITE_LAUNCH');
  });
});

it('isolates the explicit duplicate focus TEST from every ordinary and incompatible URL',()=>{
 const flags={profile:'full',unifiedAlpha:true,economyPilot:true,incremental3:true,port:5950};
 const control=localCareerUrl(flags),test=localCareerUrl({...flags,duplicateFocus:true});
 const enabled=url=>duplicateFocusEnabled(url.pathname,url.hostname,url.searchParams);
 expect(enabled(control)).toBe(false);
 expect(enabled(test)).toBe(true);
 expect(()=>localCareerUrl({...flags,incremental3:false,duplicateFocus:true})).toThrow();
 for(const [key,value] of [['assistedManual1','1'],['unifiedA6331','1'],['premiumEconomyChallenger1','1'],['duplicateFocus1','1']]){
  const broken=new URL(test);broken.searchParams.append(key,value);expect(enabled(broken)).toBe(false);
 }
});

it('isolates standalone Cash Commission TEST and rejects duplicate focus or other variants',async()=>{
 const {cashCommissionEnabled}=await import('../src/experimental/athleteMastery9/techniqueMasteryFlag');
 const flags={profile:'full',unifiedAlpha:true,economyPilot:true,incremental3:true,port:5951};
 const base=localCareerUrl(flags),test=localCareerUrl({...flags,cashCommission:true});
 const enabled=url=>cashCommissionEnabled(url.pathname,url.hostname,url.searchParams);
 expect(enabled(base)).toBe(false);expect(enabled(test)).toBe(true);
 expect(()=>localCareerUrl({...flags,duplicateFocus:true,cashCommission:true})).toThrow();
 expect(()=>localCareerUrl({...flags,incremental3:false,cashCommission:true})).toThrow();
 for(const key of ['duplicateFocus1','assistedManual1','premiumEconomyChallenger1','cashCommission1']){
   const invalid=new URL(test);invalid.searchParams.append(key,'1');expect(enabled(invalid)).toBe(false);
 }
});

it('seals the distinct A633 v2 TEST route without admitting incomplete or conflicting profile flags',()=>{
  const url=localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633:true,unifiedA633V2:true});
  expect(url.searchParams.get('unifiedA6332')).toBe('1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
  for(const name of ['unifiedA6331','a633Career1','unifiedAlpha1']){
    const q=new URLSearchParams(url.searchParams);q.delete(name);
    expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
  }
  for(const name of ['unifiedA6332','dualStamina1','premiumEconomyTest1','assistedManual1']){
    const q=new URLSearchParams(url.searchParams);q.append(name,'1');
    expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
  }
  expect(unifiedAlphaEnabled(url.pathname,'example.com',url.searchParams)).toBe(false);
  expect(()=>localCareerUrl({profile:'full',unifiedAlpha:true,unifiedA633V2:true})).toThrow();
});

it('uses the distinct Club Revisit TEST profile without mixing other pilots',()=>{
 const url=localCareerUrl({profile:'full',unifiedAlpha:true,clubRevisit:true});
 expect(url.searchParams.get('clubRevisit1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['clubRevisit1','unifiedA6331','unifiedA6332','veteranClub1','premiumEconomyTest1','assistedManual1']){
   const q=new URLSearchParams(url.searchParams);q.append(name,'1');
   expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(unifiedAlphaEnabled(url.pathname,'example.invalid',url.searchParams)).toBe(false);
 expect(()=>localCareerUrl({profile:'full',clubRevisit:true})).toThrow();
});

it('allows only the explicitly versioned Premium Journey combination',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:true,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('premiumJourney1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1']){
  const q=new URLSearchParams(url.searchParams);q.delete(name);
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const name of ['premiumJourney1','unifiedA6331','unifiedA6332','veteranClub1','premiumEconomyChallenger1','assistedManual1','duplicateFocus1','dualStamina1']){
  const q=new URLSearchParams(url.searchParams);q.append(name,'1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(()=>localCareerUrl({...options,premiumJourney:false})).toThrow();
 expect(()=>localCareerUrl({...options,cashCommission:false})).toThrow();
});

it('admits the exact sporting journey TEST only, separately from both controls',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:2,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,unifiedA633:true,unifiedA633V2:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('premiumJourney1')).toBe('2');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1','unifiedA6331','unifiedA6332','a633Career1']){
  const q=new URLSearchParams(url.searchParams);q.delete(name);
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const name of ['veteranClub1','premiumEconomyChallenger1','assistedManual1','duplicateFocus1','dualStamina1','partnerIdentity1','partnerIdentity2']){
  const q=new URLSearchParams(url.searchParams);q.set(name,'1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 const q=new URLSearchParams(url.searchParams);q.set('premiumJourney1','1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 expect(()=>localCareerUrl({...options,premiumJourney:true})).toThrow();
 expect(()=>localCareerUrl({...options,unifiedA633V2:false})).toThrow();
});

it('requires explicit isolated Specialization Rebuild TEST within ordinary Premium Journey',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:true,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,specializationRebuild:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('specializationRebuild1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1']){
  const q=new URLSearchParams(url.searchParams);q.delete(name);
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const name of ['unifiedA6331','unifiedA6332','assistedManual1','duplicateFocus1','dualStamina1','partnerIdentity1','partnerIdentity2']){
  const q=new URLSearchParams(url.searchParams);q.set(name,'1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(()=>localCareerUrl({...options,premiumJourney:false})).toThrow();
});

it('allows Commission + Duplicate Focus only in the explicit Equipment Mastery Journey TEST',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:true,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,duplicateFocus:true,equipmentJourney:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('equipmentJourney1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['equipmentJourney1','premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1','duplicateFocus1']){
  const q=new URLSearchParams(url.searchParams);q.delete(name);
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const name of ['equipmentJourney1','unifiedA6331','unifiedA6332','veteranClub1','assistedManual1','dualStamina1']){
  const q=new URLSearchParams(url.searchParams);q.append(name,'1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(()=>localCareerUrl({...options,equipmentJourney:false})).toThrow();
 expect(()=>localCareerUrl({...options,duplicateFocus:false})).toThrow();
 expect(()=>localCareerUrl({...options,cashCommission:false})).toThrow();
});

it('requires explicit all-in Premium Mastery Journey; every standalone route stays separate',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:2,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,duplicateFocus:true,equipmentJourney:true,unifiedA633:true,unifiedA633V2:true,specializationRebuild:true,masteryJourney:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('premiumMasteryJourney1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['premiumMasteryJourney1','equipmentJourney1','premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1','duplicateFocus1','unifiedA6331','unifiedA6332','a633Career1','specializationRebuild1']){
  const q=new URLSearchParams(url.searchParams);q.delete(name);
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const name of ['premiumMasteryJourney1','partnerIdentity1','partnerIdentity2','veteranClub1','assistedManual1','dualStamina1','premiumEconomyChallenger1']){
  const q=new URLSearchParams(url.searchParams);q.append(name,'1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(()=>localCareerUrl({...options,masteryJourney:false})).toThrow();
 expect(()=>localCareerUrl({...options,specializationRebuild:false})).toThrow();
 expect(()=>localCareerUrl({...options,unifiedA633V2:false})).toThrow();
});

it('requires explicit Premium Control TEST, preserving direct Mastery and standalone assist',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:2,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,duplicateFocus:true,equipmentJourney:true,unifiedA633:true,unifiedA633V2:true,specializationRebuild:true,masteryJourney:true,assistedManual:true,controlJourney:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('premiumControlJourney1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const name of ['premiumControlJourney1','premiumMasteryJourney1','equipmentJourney1','premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1','duplicateFocus1','unifiedA6331','unifiedA6332','a633Career1','specializationRebuild1','assistedManual1']){
  const q=new URLSearchParams(url.searchParams);q.delete(name);
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const name of ['premiumControlJourney1','partnerIdentity1','partnerIdentity2','veteranClub1','dualStamina1','premiumEconomyChallenger1']){
  const q=new URLSearchParams(url.searchParams);q.append(name,'1');
  expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(()=>localCareerUrl({...options,controlJourney:false})).toThrow();
 expect(()=>localCareerUrl({...options,assistedManual:false})).toThrow();
 expect(()=>localCareerUrl({...options,masteryJourney:false})).toThrow();
});

it('admits only explicit no-Focus Sporting Control, not a partial old Mastery Control',()=>{
 const options={profile:'full',unifiedAlpha:true,premiumJourney:2,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,unifiedA633:true,unifiedA633V2:true,assistedManual:true,sportingControlJourney:true};
 const url=localCareerUrl(options);
 expect(url.searchParams.get('premiumSportingControl1')).toBe('1');
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 const required=['premiumSportingControl1','premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','cashCommission1','unifiedA6331','unifiedA6332','a633Career1','assistedManual1'];
 for(const key of required){
   const q=new URLSearchParams(url.searchParams);q.delete(key);
   expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 for(const key of ['premiumControlJourney1','premiumMasteryJourney1','equipmentJourney1','specializationRebuild1','duplicateFocus1','premiumSportingControl1','partnerIdentity1','veteranClub1','dualStamina1','premiumEconomyChallenger1']){
   const q=new URLSearchParams(url.searchParams);q.append(key,'1');
   expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
 }
 expect(()=>localCareerUrl({...options,sportingControlJourney:false})).toThrow();
 expect(()=>localCareerUrl({...options,duplicateFocus:true})).toThrow();
 expect(()=>localCareerUrl({...options,specializationRebuild:true})).toThrow();
 expect(unifiedAlphaEnabled(url.pathname,'example.com',url.searchParams)).toBe(false);
});

it('admits distinct local chest-only Vision Journey and optional Vision Control, never direct commission/focus/rebuild',()=>{
  const opts={profile:'full',unifiedAlpha:true,premiumJourney:3,clubRevisit:true,economyPilot:true,incremental3:true,unifiedA633:true,unifiedA633V2:true};
  for(const controlled of [false,true]){
    const url=localCareerUrl({...opts,visionControlJourney:controlled,assistedManual:controlled});
    expect(url.searchParams.get('premiumJourney1')).toBe('3');
    expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
    expect(unifiedAlphaEnabled(url.pathname,'example.com',url.searchParams)).toBe(false);
    const required=['premiumJourney1','clubRevisit1','premiumEconomyTest1','rpgIncremental3','unifiedA6331','unifiedA6332','a633Career1',...(controlled?['premiumVisionControl1','assistedManual1']:[])];
    for(const key of required){
      const q=new URLSearchParams(url.searchParams);q.delete(key);
      expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
    }
    for(const key of ['cashCommission1','duplicateFocus1','equipmentJourney1','specializationRebuild1','premiumMasteryJourney1','premiumControlJourney1','premiumSportingControl1','partnerIdentity1','veteranClub1','dualStamina1','premiumEconomyChallenger1',...(controlled?[]:['premiumVisionControl1','assistedManual1'])]){
      const q=new URLSearchParams(url.searchParams);q.append(key,'1');
      expect(unifiedAlphaEnabled(url.pathname,url.hostname,q)).toBe(false);
    }
  }
  expect(()=>localCareerUrl({...opts,cashCommission:true})).toThrow();
  expect(()=>localCareerUrl({...opts,duplicateFocus:true})).toThrow();
  expect(()=>localCareerUrl({...opts,specializationRebuild:true})).toThrow();
  expect(()=>localCareerUrl({...opts,assistedManual:true})).toThrow();
});

it('Vision Long-Term only extends the exact chest-only Vision Control TEST',()=>{
 const opts={profile:'full',unifiedAlpha:true,premiumJourney:3,clubRevisit:true,economyPilot:true,incremental3:true,unifiedA633:true,unifiedA633V2:true,assistedManual:true,visionControlJourney:true,visionLongTerm:true};
 const url=localCareerUrl(opts);
 expect(url.searchParams.get('visionLongTerm1')).toBe('1');
 for(const version of [2,3,4,5,6,7]){const prime=localCareerUrl({...opts,visionLongTerm:version});expect(prime.searchParams.get('visionLongTerm1')).toBe(String(version));expect(unifiedAlphaEnabled(prime.pathname,prime.hostname,prime.searchParams)).toBe(true);}
 expect(url.searchParams.has('cashCommission1')).toBe(false);
 expect(url.searchParams.has('duplicateFocus1')).toBe(false);
 expect(url.searchParams.has('specializationRebuild1')).toBe(false);
 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 expect(()=>localCareerUrl({...opts,visionControlJourney:false})).toThrow();
 expect(()=>localCareerUrl({...opts,premiumJourney:2})).toThrow();
 expect(()=>localCareerUrl({...opts,cashCommission:true})).toThrow();
 expect(localCareerUrl({...opts,visionLongTerm:false}).searchParams.has('visionLongTerm1')).toBe(false);
 // Collection Mastery TEST A/B rides only on exact Vision Ranked Pro.
 const cm=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2});expect(cm.searchParams.get('collectionMastery1')).toBe('2');expect(cm.searchParams.get('premiumSport41')).toBe('1');expect(unifiedAlphaEnabled(cm.pathname,cm.hostname,cm.searchParams)).toBe(true);expect(()=>localCareerUrl({...opts,visionLongTerm:7,collectionMastery:2})).toThrow(/Collection Mastery B requires/);
 for(const version of [true,2,3,4,5,6])expect(()=>localCareerUrl({...opts,visionLongTerm:version,collectionMastery:1})).toThrow(/Collection Mastery B requires/);
 expect(localCareerUrl({...opts,visionLongTerm:7}).searchParams.has('collectionMastery1')).toBe(false);
 const service=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,manualServiceCareer:true});expect(service.searchParams.get('manualServiceCareer1')).toBe('1');
 const fence=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,manualServiceCareer:2});
 expect(fence.searchParams.get('manualServiceCareer1')).toBe('2');expect(unifiedAlphaEnabled(fence.pathname,fence.hostname,fence.searchParams)).toBe(true);
 const rules=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,manualServiceCareer:3});
 expect(rules.searchParams.get('manualServiceCareer1')).toBe('3');expect(unifiedAlphaEnabled(rules.pathname,rules.hostname,rules.searchParams)).toBe(true);
 const glass=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,manualServiceCareer:4});
 const catalogue=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,manualServiceCareer:5,regionalRotation:1});
 expect(catalogue.searchParams.get('manualServiceCareer1')).toBe('5');expect(catalogue.searchParams.get('regionalRotation1')).toBe('1');expect(unifiedAlphaEnabled(catalogue.pathname,catalogue.hostname,catalogue.searchParams)).toBe(true);
 expect(glass.searchParams.get('manualServiceCareer1')).toBe('4');expect(unifiedAlphaEnabled(glass.pathname,glass.hostname,glass.searchParams)).toBe(true);
 expect(()=>localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,manualServiceCareer:9})).toThrow();expect(cm.searchParams.has('manualServiceCareer1')).toBe(false);expect(()=>localCareerUrl({...opts,visionLongTerm:7,manualServiceCareer:true})).toThrow(/Manual service career requires/);
 const visual=localCareerUrl({...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,visualPilot:true});expect(visual.searchParams.get('visualPilot1')).toBe('1');expect(cm.searchParams.has('visualPilot1')).toBe(false);expect(()=>localCareerUrl({...opts,visionLongTerm:7,visualPilot:true})).toThrow(/Visual pilot requires/);
 const artOpts={...opts,visionLongTerm:7,premiumSport4:true,collectionMastery:2,visualPilot:true,authoredKitMotion:true};
 const art=localCareerUrl(artOpts);
 expect(art.searchParams.get('authoredKitMotion1')).toBe('1');
 art.searchParams.delete('authoredKitMotion1'); expect(art.href).toBe(visual.href);
 expect(()=>localCareerUrl({...artOpts,visualPilot:false})).toThrow(/Authored kit motion requires/);
 expect(()=>localCareerUrl({authoredKitMotion:true})).toThrow(/Authored kit motion requires/);

});

it('Premium Sporting 4 requires exact marker7 and emits its own explicit opt-in',()=>{
 const opts={profile:'full',unifiedAlpha:true,premiumJourney:3,clubRevisit:true,economyPilot:true,incremental3:true,unifiedA633:true,unifiedA633V2:true,assistedManual:true,visionControlJourney:true,visionLongTerm:7};
 expect(localCareerUrl(opts).searchParams.has('premiumSport41')).toBe(false);
 expect(localCareerUrl({...opts,premiumSport4:true}).searchParams.get('premiumSport41')).toBe('1');
 expect(()=>localCareerUrl({...opts,visionLongTerm:6,premiumSport4:true})).toThrow();
});

describe('Sporting Choice isolated local profile',()=>{
  const exact={profile:'full',unifiedAlpha:true,premiumJourney:3,clubRevisit:true,economyPilot:true,incremental3:true,unifiedA633:true,unifiedA633V2:true,assistedManual:true,visionControlJourney:true,racketRoles:1,regionalRotation:1,manualServiceCareer:6,collectionMastery:2,visionLongTerm:7,premiumSport4:true};
  it('keeps the existing profile unchanged and requires explicit Racket Roles and rotation',()=>{
    const ordinary=localCareerUrl(),roles=localCareerUrl({...exact,manualServiceCareer:5}),test=localCareerUrl(exact);
    expect(ordinary.searchParams.has('manualServiceCareer1')).toBe(false);
    expect(roles.searchParams.get('manualServiceCareer1')).toBe('5');
    expect(test.searchParams.get('manualServiceCareer1')).toBe('6');
    for(const key of ['racketRoles','regionalRotation'])expect(()=>localCareerUrl({...exact,[key]:0})).toThrow(/Sporting Choice/);
  });
});
it('National/World draw has its own marker only on the exact Racket Roles career',()=>{
 const opts={profile:'full',unifiedAlpha:true,premiumJourney:3,clubRevisit:true,economyPilot:true,incremental3:true,unifiedA633:true,unifiedA633V2:true,assistedManual:true,visionControlJourney:true,visionLongTerm:7,premiumSport4:true,collectionMastery:2,racketRoles:1,regionalRotation:1,manualServiceCareer:5};
 const old=localCareerUrl(opts),draw=localCareerUrl({...opts,worldDraw:1});
 expect(old.searchParams.has('worldDraw1')).toBe(false);
 expect(draw.searchParams.getAll('worldDraw1')).toEqual(['1']);
 expect(unifiedAlphaEnabled(draw.pathname,draw.hostname,draw.searchParams)).toBe(true);
 draw.searchParams.delete('worldDraw1');expect(draw.href).toBe(old.href);
 for(const bad of [{racketRoles:0},{regionalRotation:0},{manualServiceCareer:4},{worldDraw:2}]){
   expect(()=>localCareerUrl({...opts,worldDraw:1,...bad})).toThrow(/World draw requires/);
 }
});

it('launches the complete fresh Premium option and refuses unmarked hybrid donors',()=>{
 const base={profile:'full',unifiedAlpha:true,premiumJourney:3,clubRevisit:true,economyPilot:true,incremental3:true,
   unifiedA633:true,unifiedA633V2:true,assistedManual:true,visionControlJourney:true,visionLongTerm:7,premiumSport4:true,
   regionalRotation:1,collectionMastery:2,racketRoles:1,manualServiceCareer:6,visualPilot:true,authoredKitMotion:true};
 const complete={...base,unifiedPremiumTestV1:1,careerReputation:true,rarityOverlap:1,worldDraw:1};
 const url=localCareerUrl(complete);
 const changeover=localCareerUrl({...complete,club4ChangeoverV1:1});
 expect(changeover.searchParams.getAll('club4ChangeoverV1')).toEqual(['1']);
 const world=localCareerUrl({...complete,club4ChangeoverV1:1,careerWorld:true,unifiedCareerWorldV1:1});
 for(const k of ['unifiedCareerWorldV1','careerWorld1']){
   expect(world.searchParams.getAll(k)).toEqual(['1']);world.searchParams.delete(k);
 }
 expect(world.href).toBe(changeover.href);
 for(const bad of [{careerWorld:true},{unifiedCareerWorldV1:1},{careerWorld:true,unifiedCareerWorldV1:2},
                   {careerWorld:true,unifiedCareerWorldV1:1,club4ChangeoverV1:0}])
    expect(()=>localCareerUrl({...complete,club4ChangeoverV1:1,...bad})).toThrow();
 changeover.searchParams.delete('club4ChangeoverV1');expect(changeover.href).toBe(url.href);
 expect(()=>localCareerUrl({...base,club4ChangeoverV1:1})).toThrow();
 expect(()=>localCareerUrl({...complete,club4ChangeoverV1:2})).toThrow();

 expect(unifiedAlphaEnabled(url.pathname,url.hostname,url.searchParams)).toBe(true);
 for(const [k,v] of Object.entries({unifiedPremiumTestV1:1,careerReputation1:1,racketRolesV1:1,rarityOverlapV1:1,
   worldDraw1:1,manualServiceCareer1:6,collectionMastery1:2,regionalRotation1:1,visualPilot1:1,authoredKitMotion1:1})){
   expect(url.searchParams.getAll(k)).toEqual([String(v)]);
 }
 for(const k of ['cashCommission1','duplicateFocus1','dualStamina1'])expect(url.searchParams.has(k)).toBe(false);
 expect(()=>localCareerUrl({...complete,unifiedPremiumTestV1:0})).toThrow(/composition requires/);
 for(const key of ['worldDraw','rarityOverlap','careerReputation','authoredKitMotion','visualPilot','racketRoles','regionalRotation']){
   expect(()=>localCareerUrl({...complete,[key]:0})).toThrow();
 }
 for(const opts of [{...base,worldDraw:1},{...base,rarityOverlap:1},{...base,careerReputation:true}])
   expect(()=>localCareerUrl(opts)).toThrow();
 expect(localCareerUrl(base).searchParams.has('unifiedPremiumTestV1')).toBe(false);
});
