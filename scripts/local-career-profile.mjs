import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const prerequisites = [
  'finish', 'beta', 'living', 'integrity', 'legacies', 'convergence',
  'closure', 'experience', 'quickwins', 'premium2', 'complete', 'grand',
  'floors', 'wave1', 'continuous', 'next', 'follow', 'journeys', 'outcomes', 'inc2', 'ux6',
];
const features = ['world7', 'talent3', 'lifeB', 'gearFitting', 'sessionPace1'];

// Full is an explicit local composition, not a new game mode or save namespace.
// Journal/notes stay earned; objectives follow the actual World and Journal gates.
// Gear and roster still require existing transactions; the Crown series is ordinary post-title Quick only.
const fullFeatures = ['living5', 'careerNotes4', 'universe4', 'partnership1', 'clubGoal1',
  'pastSeriesCase', 'trialSign1', 'clubSeries1', 'clubExhibition1', 'careerBuild1'];

export function localCareerUrl({ noPostStartSkip=false, careerWorld=false, unifiedCareerWorldV1=0, club4ChangeoverV1=0, unifiedPremiumTestV1=0, careerReputation=false, rarityOverlap=0, worldDraw=0, racketRoles=0, regionalRotation=0, manualServiceCareer=false, authoredKitMotion = false, visualPilot = false, collectionMastery = 0, port = 5197, lang = 'en', disable = [], profile = 'base', integrated = false, staminaCareer = false, careerMastery = false, a633Career = false, elementTraining = false, closedAlpha = false, equipmentMastery = false, outfitStyles = false, outfitPacing = false, flatDrive = false, techniqueMastery = false, athleteDevelopment = false, longAthlete = false, unifiedAlpha = false, unifiedA633 = false, unifiedA633V2 = false, veteranClub = false, clubRevisit=false,premiumJourney=false,specializationRebuild=false,equipmentJourney=false,masteryJourney=false,controlJourney=false,sportingControlJourney=false,visionControlJourney=false, visionLongTerm=false, premiumSport4=false, economyPilot = false, economyChallenger = false, incremental3 = false, assistedManual = false, duplicateFocus = false, cashCommission = false } = {}) {
  if(sportingControlJourney&&(!assistedManual||premiumJourney!==2||masteryJourney||equipmentJourney||duplicateFocus||specializationRebuild||controlJourney))throw new Error("Sporting Control requires exact no-Focus Sporting Journey plus assist TEST");
  if(controlJourney&&(!masteryJourney||!assistedManual))throw new Error("Premium Control requires exact Mastery plus assist TEST");
  if(premiumSport4&&visionLongTerm!==7)throw new Error('Premium Sporting 4 requires exact Ranked Pro TEST');
  if(visionLongTerm&&(!visionControlJourney||premiumJourney!==3||!assistedManual))throw new Error("Vision Long-Term requires exact Vision Control TEST");
  if(visionControlJourney&&(!assistedManual||premiumJourney!==3))throw new Error("Vision Control requires exact Vision Journey + assist");
  if(premiumJourney===3&&(cashCommission||duplicateFocus||equipmentJourney||specializationRebuild||masteryJourney||controlJourney||sportingControlJourney||Boolean(assistedManual)!==visionControlJourney))throw new Error("Vision Journey excludes commission, focus, rebuild and other control pilots");
  const anyControl=controlJourney||sportingControlJourney||visionControlJourney;
  if(cashCommission && (!incremental3 || duplicateFocus&&!equipmentJourney || assistedManual&&!anyControl)) throw new Error('Cash Commission requires its own RPG3 TEST');
  if(duplicateFocus && (!incremental3 || assistedManual&&!anyControl)) throw new Error('Duplicate Focus requires isolated RPG3 TEST');
  if (assistedManual && (!unifiedAlpha || (unifiedA633 || economyPilot)&&!anyControl)) throw new Error('Assisted Manual Transition requires isolated ordinary Unified Closed Alpha only');
  if (economyPilot && (!unifiedAlpha || unifiedA633&&premiumJourney!==2&&premiumJourney!==3)) throw new Error('Economy pilot requires standard Unified Closed Alpha only');
  if (economyChallenger && !economyPilot) throw new Error('Economy challenger is a variant of the economy pilot');
  if (incremental3 && (!economyPilot || economyChallenger)) throw new Error('RPG & Incremental 3.0 is its own variant of the economy pilot');
  if(masteryJourney&&!(premiumJourney===2&&unifiedA633&&unifiedA633V2&&specializationRebuild&&equipmentJourney&&duplicateFocus&&cashCommission))throw new Error("Mastery Journey requires all exact TESTs");
  if(equipmentJourney&&(!premiumJourney||!duplicateFocus||!cashCommission||!masteryJourney&&(premiumJourney===2||specializationRebuild)))throw new Error("Equipment Journey requires exact profile");
  if(specializationRebuild&&(!premiumJourney||(unifiedA633||unifiedA633V2)&&!masteryJourney))throw new Error("Rebuild requires its separate Premium Journey TEST");
  if((premiumJourney===2||premiumJourney===3)&&!(unifiedA633&&unifiedA633V2))throw new Error("Sporting Journey requires A633 v2");
  if(premiumJourney&&(!clubRevisit||!economyPilot||!incremental3||(!cashCommission&&premiumJourney!==3)||economyChallenger))throw new Error('Premium Journey requires exact RPG3 Cash Commission and Club Revisit');
  if(clubRevisit&&(!unifiedAlpha||veteranClub||(unifiedA633||unifiedA633V2)&&premiumJourney!==2&&premiumJourney!==3||assistedManual&&!anyControl||duplicateFocus&&!equipmentJourney||!premiumJourney&&(economyPilot||incremental3||cashCommission)))throw new Error('Club Revisit requires separate ordinary Unified Closed Alpha');
  if (veteranClub && (!unifiedAlpha || unifiedA633 || unifiedA633V2 || assistedManual || economyPilot || incremental3 || duplicateFocus || cashCommission)) throw new Error('Veteran exhibitions require ordinary Unified Closed Alpha');
  if (unifiedA633V2 && !unifiedA633) throw new Error('A633 v2 requires the isolated Unified A633 profile');
  if (unifiedA633 && !unifiedAlpha) throw new Error('Unified A633 requires the dedicated unified profile');
  if (unifiedAlpha) {
    if (profile!=='full' || disable.length || integrated || a633Career || elementTraining || flatDrive ||
        equipmentMastery || outfitStyles || outfitPacing || techniqueMastery || athleteDevelopment || longAthlete)
      throw new Error('Unified Closed Alpha is a dedicated profile; no other challenger flags may be mixed.');
    a633Career = unifiedA633;
    closedAlpha = staminaCareer = careerMastery = equipmentMastery = outfitStyles = outfitPacing = techniqueMastery = athleteDevelopment = longAthlete = true;
  }
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid local port');
  if (lang !== 'en' && lang !== 'ru') throw new Error('Language must be en or ru');
  if (profile !== 'base' && profile !== 'full') throw new Error('Profile must be base or full');
  if (closedAlpha && (profile !== 'full' || !staminaCareer || !careerMastery || (a633Career && !unifiedA633) || elementTraining))
    throw new Error('Closed Alpha requires full Stamina + Career Mastery without A633 or element training');
  if (a633Career && (!careerMastery || !staminaCareer)) throw new Error('A633 requires --career-mastery and --stamina-career');
  if (elementTraining && (!careerMastery || a633Career)) throw new Error('Element training requires --career-mastery without --a633-career');
  if (techniqueMastery && (!closedAlpha || flatDrive || (equipmentMastery && !unifiedAlpha) || (a633Career && !unifiedA633) || elementTraining))
    throw new Error('Technique Mastery requires unmodified --closed-alpha without other challenger flags');
  if (athleteDevelopment && !techniqueMastery) throw new Error('Athlete Development requires --technique-mastery');
  if (flatDrive && (!closedAlpha || equipmentMastery || a633Career || elementTraining)) throw new Error('Flat Drive requires unmodified --closed-alpha without other challenger flags');
  if (outfitPacing && !outfitStyles) throw new Error('Outfit pacing requires --outfit-styles');
  if (outfitStyles && (!closedAlpha || !equipmentMastery)) throw new Error('Outfit styles require --closed-alpha and --equipment-mastery');
  if (equipmentMastery && (!careerMastery || (a633Career && !unifiedA633) || elementTraining)) throw new Error('Equipment mastery requires plain --career-mastery without A633 or element training');
  if (careerMastery && !staminaCareer) throw new Error('Career mastery requires --stamina-career');
  if (staminaCareer && profile !== 'full') throw new Error('Stamina career requires --profile=full');
  if (staminaCareer && disable.length) throw new Error('Stamina career requires the verified full feature set');
  const allowed = profile === 'full' ? [...features, ...fullFeatures] : features;
  if (disable.some(flag => !allowed.includes(flag))) throw new Error('Unknown optional feature');
  const url = new URL('/playtest', `http://127.0.0.1:${port}`);
  for (const flag of prerequisites) url.searchParams.set(flag, '1');
  url.searchParams.set('inc2eco', 'v2');
  url.searchParams.set('lang', lang);
  for (const flag of allowed) {
    if (disable.includes(flag) || (flag === 'universe4' && disable.includes('living5'))) continue;
    if ((flag === 'partnership1' || flag === 'clubGoal1' || flag === 'clubExhibition1') &&
        (disable.includes('world7') || disable.includes('living5'))) continue;
    url.searchParams.set(flag, '1');
  }
  if (integrated || staminaCareer) url.searchParams.set('rpgLive1', '1');
  if (staminaCareer) {
    url.searchParams.set('rpgDepth1', '1');
    url.searchParams.set('staminaCareer1', '1');
  }
  if (careerMastery) url.searchParams.set('careerMastery1', '1');
  if (a633Career) url.searchParams.set('a633Career1', '1');
  if (elementTraining) url.searchParams.set('elementTraining1', '1');
  if (closedAlpha) {
    url.searchParams.set('closedAlpha1', '1');
    url.searchParams.set('career8', '1');
  }
  if (equipmentMastery) url.searchParams.set('equipment-mastery', '1');
  if (outfitStyles) url.searchParams.set('outfitStyles1', '1');
  if (outfitPacing) url.searchParams.set('outfitPacing2', '1');
  if (flatDrive) url.searchParams.set('flatDrive1','1');
  if (techniqueMastery) url.searchParams.set('techniqueMastery1','1');
  if (unifiedAlpha) url.searchParams.set('unifiedAlpha1','1');
  if (assistedManual) url.searchParams.set('assistedManual1','1');
  if (economyPilot) url.searchParams.set('premiumEconomyTest1','1');
  if (economyChallenger) url.searchParams.set('premiumEconomyChallenger1','1');
  if(cashCommission) url.searchParams.set('cashCommission1','1');
  if(duplicateFocus) url.searchParams.set('duplicateFocus1','1');
  if (incremental3) url.searchParams.set('rpgIncremental3','1');
  if (unifiedA633) url.searchParams.set('unifiedA6331','1');
  if (unifiedA633V2) url.searchParams.set('unifiedA6332','1');
  if(clubRevisit)url.searchParams.set('clubRevisit1','1');
  if(premiumJourney)url.searchParams.set('premiumJourney1',typeof premiumJourney==='number'?String(premiumJourney):'1');
  if(specializationRebuild)url.searchParams.set('specializationRebuild1','1');
  if(equipmentJourney)url.searchParams.set('equipmentJourney1','1');
  if(masteryJourney)url.searchParams.set('premiumMasteryJourney1','1');
  if(controlJourney)url.searchParams.set('premiumControlJourney1','1');
  if(visionControlJourney)url.searchParams.set('premiumVisionControl1','1');
  if(premiumSport4)url.searchParams.set('premiumSport41','1');
  if(visionLongTerm)url.searchParams.set('visionLongTerm1',visionLongTerm===7?'7':visionLongTerm===6?'6':visionLongTerm===5?'5':visionLongTerm===4?'4':visionLongTerm===3?'3':visionLongTerm===2?'2':'1');
  if(authoredKitMotion && (!unifiedAlpha || !visualPilot || collectionMastery!==2)) throw new Error('Authored kit motion requires the isolated Unified Collection B visual pilot');
  if(authoredKitMotion) url.searchParams.set('authoredKitMotion1','1');
  if(visualPilot && collectionMastery !== 2) throw new Error('Visual pilot requires Collection Mastery B TEST');
  if(visualPilot) url.searchParams.set('visualPilot1','1');
  // This profile is an explicit union; individual donors never opt each other in.
  const combined=unifiedPremiumTestV1===1;
  if(unifiedPremiumTestV1!==0 && (!combined || manualServiceCareer!==6 || rarityOverlap!==1 || worldDraw!==1 || racketRoles!==1 ||
     regionalRotation!==1 || collectionMastery!==2 || !careerReputation || !visualPilot || !authoredKitMotion || !premiumSport4 || visionLongTerm!==7))
    throw new Error('Unified Premium requires its complete versioned TEST profile');
  if(!combined && ((worldDraw && rarityOverlap) || (careerReputation && (racketRoles || worldDraw || rarityOverlap))))
    throw new Error('Donor composition requires Unified Premium TEST');
  if(combined) url.searchParams.set('unifiedPremiumTestV1','1');
  if(club4ChangeoverV1!==0){if(club4ChangeoverV1!==1||!combined)throw new Error('Club 4 changeover requires Unified Premium TEST');url.searchParams.set('club4ChangeoverV1','1');}
  if(rarityOverlap){if(rarityOverlap!==1||racketRoles!==1||manualServiceCareer!==(combined?6:5)||regionalRotation!==1)throw new Error('Rarity Overlap requires Racket Roles, Regional rotation and Manual V5');url.searchParams.set('rarityOverlapV1','1');}
  if(worldDraw){if(worldDraw!==1||racketRoles!==1||regionalRotation!==1||manualServiceCareer!==(combined?6:5)||collectionMastery!==2||!premiumSport4||visionLongTerm!==7)throw new Error('World draw requires exact Racket Roles + Regional rotation + Manual V5 TEST');url.searchParams.set('worldDraw1','1');}
  if(racketRoles){if(racketRoles!==1||collectionMastery!==2||!premiumSport4||visionLongTerm!==7)throw new Error('Racket Roles requires Collection B Ranked Pro TEST');url.searchParams.set('racketRolesV1','1');}
  if(careerReputation){if((!combined&&manualServiceCareer!==3&&manualServiceCareer!==4)||!visualPilot)throw new Error('Career Reputation requires the exact Service Rules V3 or V4 visual profile');url.searchParams.set('careerReputation1','1');}
  if(unifiedCareerWorldV1!==0 && (unifiedCareerWorldV1!==1 || !combined || !careerWorld || club4ChangeoverV1!==1))
    throw new Error('Unified Career World requires its complete fresh Premium profile');
  if(careerWorld){
    if(!careerReputation || !combined || unifiedCareerWorldV1!==1)throw new Error('Career World requires an exact compatible Career Reputation profile');
    url.searchParams.set('careerWorld1','1');
    if(combined)url.searchParams.set('unifiedCareerWorldV1','1');
  }
  if (noPostStartSkip) {
    if (!careerWorld || unifiedCareerWorldV1 !== 1) throw new Error('No post-start skip requires the Unified Career World TEST profile');
    url.searchParams.set('noPostStartSkipTest', '1');
  }
  if(regionalRotation){if(regionalRotation!==1||collectionMastery!==2)throw new Error('Regional roster rotation requires Collection B TEST');url.searchParams.set('regionalRotation1','1');}
  if(manualServiceCareer===6&&(racketRoles!==1||regionalRotation!==1))throw new Error('Sporting Choice requires exact Racket Roles and Regional rotation TEST');
  if(manualServiceCareer){if(collectionMastery!==2)throw new Error('Manual service career requires Collection B');if(manualServiceCareer!==true&&manualServiceCareer!==2&&manualServiceCareer!==3&&manualServiceCareer!==4&&manualServiceCareer!==5&&manualServiceCareer!==6)throw new Error('Unknown manual service career version');url.searchParams.set('manualServiceCareer1',String(manualServiceCareer===true?1:manualServiceCareer));}
  if(collectionMastery){ if(visionLongTerm!==7||!premiumSport4||collectionMastery!==2) throw new Error('Collection Mastery B requires exact Premium Sporting 4 TEST'); url.searchParams.set('collectionMastery1',String(collectionMastery)); }
  if(sportingControlJourney)url.searchParams.set('premiumSportingControl1','1');
  if (veteranClub) url.searchParams.set('veteranClub1','1');
  if (longAthlete) { if (!athleteDevelopment) throw new Error('Long Athlete requires Athlete Development'); url.searchParams.set('longAthlete1','1'); }
  if (athleteDevelopment) url.searchParams.set('athleteDevelopment1','1');
  return url;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const options = { disable: [] };
  let preview = false;
  let explicitPort = false;
  let expectedHash;
  const requested=process.argv.slice(2);
  const noSkipOption = '--no-post-start-skip-test-v1';
  const dedicated=[noSkipOption,'--unified-premium-career-world-v1','--unified-premium-test-v1','--unified-premium-changeover-test-v1'];
  if(requested.some(x=>dedicated.includes(x)) && (requested.filter(x=>dedicated.includes(x)).length!==1 ||
      requested.some(x=>![...dedicated,'--profile=full','--preview','--stamina-career','--career-mastery'].includes(x) &&
      !/^(--port=|--lang=|--html-sha256=)/.test(x)))) throw new Error('Use only one dedicated Unified Premium TEST launch option');
  for (const arg of requested) {
    if (arg.startsWith('--disable=')) options.disable.push(arg.slice(10));
    else if (arg.startsWith('--port=')) { options.port = Number(arg.slice(7)); explicitPort = true; }
    else if (arg.startsWith('--lang=')) options.lang = arg.slice(7);
    else if (arg.startsWith('--profile=')) options.profile = arg.slice(10);
    else if (arg === '--integrated') options.integrated = true;
    else if (arg === '--equipment-mastery') options.equipmentMastery = true;
    else if (arg === '--outfit-styles') options.outfitStyles = true;
    else if (arg === '--outfit-pacing') options.outfitPacing = true;
    else if (arg === '--flat-drive') options.flatDrive = true;
    else if (arg === '--technique-mastery') options.techniqueMastery = true;
    else if (arg === '--long-athlete') options.longAthlete = options.athleteDevelopment = options.techniqueMastery = true;
    else if (arg === '--athlete-development') options.athleteDevelopment = options.techniqueMastery = true;
    else if (arg === '--element-training') options.elementTraining = true;
    else if (arg === '--a633-career') options.a633Career = true;
    else if (arg === '--career-mastery') options.careerMastery = true;
    else if (arg === '--stamina-career') options.staminaCareer = true;
    else if (arg === '--closed-alpha') options.closedAlpha = true;
    else if (arg === '--unified-premium-economy-test') options.economyPilot = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-cash-commission-test') options.cashCommission = options.incremental3 = options.economyPilot = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-duplicate-focus-test') options.duplicateFocus = options.incremental3 = options.economyPilot = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-rpg-incremental3') options.incremental3 = options.economyPilot = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-premium-economy-challenger') options.economyChallenger = options.economyPilot = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if(arg==='--unified-vision-journey-test'||arg==='--unified-vision-control-test'||arg==='--unified-vision-long-term-test'||arg==='--unified-vision-prime-test'||arg==='--unified-vision-prime-physical-test'||arg==='--unified-vision-prime-endurance-test'||arg==='--unified-vision-ranked-world-test'||arg==='--unified-vision-ranked-cup-test'||arg==='--unified-vision-ranked-pro-test'||arg==='--unified-vision-premium4-test'){options.premiumSport4=arg==='--unified-vision-premium4-test';options.premiumJourney=3;options.unifiedA633V2=options.unifiedA633=options.clubRevisit=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;options.visionLongTerm=arg==='--unified-vision-ranked-pro-test'||arg==='--unified-vision-premium4-test'?7:arg==='--unified-vision-ranked-cup-test'?6:arg==='--unified-vision-ranked-world-test'?5:arg==='--unified-vision-prime-endurance-test'?4:arg==='--unified-vision-prime-physical-test'?3:arg==='--unified-vision-prime-test'?2:arg==='--unified-vision-long-term-test';options.visionControlJourney=options.assistedManual=arg==='--unified-vision-control-test'||Boolean(options.visionLongTerm);}
    else if(arg==='--unified-premium-sporting-journey-test'){options.premiumJourney=2;options.unifiedA633V2=options.unifiedA633=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;}
    else if(arg==='--unified-premium-sporting-control-test'){options.premiumJourney=2;options.sportingControlJourney=options.assistedManual=options.unifiedA633V2=options.unifiedA633=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;}
    else if(arg==='--unified-premium-control-test'){options.premiumJourney=2;options.controlJourney=options.assistedManual=options.masteryJourney=options.specializationRebuild=options.equipmentJourney=options.duplicateFocus=options.unifiedA633V2=options.unifiedA633=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;}
    else if(arg==='--unified-premium-mastery-journey-test'){options.premiumJourney=2;options.masteryJourney=options.specializationRebuild=options.equipmentJourney=options.duplicateFocus=options.unifiedA633V2=options.unifiedA633=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;}
    else if(arg==='--unified-equipment-journey-test')options.equipmentJourney=options.duplicateFocus=options.premiumJourney=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;
    else if(arg==='--unified-specialization-rebuild-test')options.specializationRebuild=options.premiumJourney=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;
    else if(arg==='--unified-premium-journey-test') options.premiumJourney=options.clubRevisit=options.cashCommission=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;
    else if(arg==='--unified-club-revisit-test')options.clubRevisit=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;
    else if (arg === '--unified-veteran-club-test') options.veteranClub = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-a633-v2-test') options.unifiedA633V2 = options.unifiedA633 = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-a633') options.unifiedA633 = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-assisted-manual-test') options.assistedManual = options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--unified-closed-alpha') options.unifiedAlpha = options.closedAlpha = options.staminaCareer = options.careerMastery = true;
    else if (arg === '--preview') preview = true;
    else if (arg.startsWith('--html-sha256=')) {
      if (expectedHash !== undefined) throw new Error('Supply --html-sha256 only once');
      expectedHash = arg.slice('--html-sha256='.length);
    }
    else if(arg==='--world-draw-test-v1'){if(options.worldDraw)throw new Error('Duplicate World draw flag');options.worldDraw=1;}
    else if(arg==='--regional-rotation-test-v1'){if(options.regionalRotation)throw new Error('Duplicate Regional roster rotation flag');options.regionalRotation=1;}
    else if(arg==='--manual-service-career-v1'||arg==='--service-fence-career-v2'||arg==='--service-rules-career-v3'||arg==='--manual-glass-career-v1'||arg==='--manual-techniques-career-v1'){if(options.manualServiceCareer)throw new Error('Use exactly one manual service career version');options.manualServiceCareer=arg==='--manual-techniques-career-v1'?5:arg==='--manual-glass-career-v1'?4:arg==='--service-rules-career-v3'?3:arg==='--service-fence-career-v2'?2:true;}
    else if(arg==='--authored-kit-motion-v1')options.authoredKitMotion=true;
    else if(arg==='--career-reputation-v1')options.careerReputation=true;
    else if(arg==='--visual-pilot-v1')options.visualPilot=true;
    else if(arg==='--unified-premium-collection-b-test'||arg==='--unified-racket-roles-test'||arg==='--sporting-choice-test-v1'||arg==='--rarity-overlap-test-v1'||dedicated.includes(arg)){
      if(dedicated.includes(arg)){
        const careerWorld = arg === '--unified-premium-career-world-v1' || arg === noSkipOption;
        Object.assign(options,{profile:'full',careerWorld,unifiedCareerWorldV1:careerWorld?1:0,club4ChangeoverV1:careerWorld||arg==='--unified-premium-changeover-test-v1'?1:0,noPostStartSkip:arg===noSkipOption,unifiedPremiumTestV1:1,careerReputation:true,worldDraw:1,rarityOverlap:1,authoredKitMotion:true,visualPilot:true,manualServiceCareer:6});}
      if(arg==='--rarity-overlap-test-v1')options.rarityOverlap=1;if(arg==='--sporting-choice-test-v1'){if(options.manualServiceCareer)throw new Error('Use exactly one manual service career version');options.manualServiceCareer=6;}if(arg!=='--unified-premium-collection-b-test')options.racketRoles=1;options.premiumJourney=3;options.unifiedA633V2=options.unifiedA633=options.clubRevisit=options.incremental3=options.economyPilot=options.unifiedAlpha=options.closedAlpha=options.staminaCareer=options.careerMastery=true;options.visionLongTerm=7;options.visionControlJourney=options.assistedManual=true;options.premiumSport4=true;options.collectionMastery=2;}
    else throw new Error(`Unknown input: ${arg}`);
  }
  if(options.racketRoles){options.regionalRotation??=1;options.manualServiceCareer??=5;}
  if (options.closedAlpha && !explicitPort) options.port = options.noPostStartSkip?6388:options.unifiedCareerWorldV1?6306:options.club4ChangeoverV1?6304:options.unifiedPremiumTestV1?6302:options.careerReputation?6166:options.manualServiceCareer===6?6290:options.worldDraw?6284:options.rarityOverlap?6284:options.racketRoles?6280:options.manualServiceCareer===5?(options.regionalRotation?6275:6274):options.regionalRotation&&options.manualServiceCareer===4?6266:options.regionalRotation?6268:options.manualServiceCareer===4?6170:options.manualServiceCareer===3?6165:options.manualServiceCareer===2?6164:options.manualServiceCareer?6114:options.collectionMastery?5982:options.premiumSport4?5980:options.visionLongTerm===7?5976:options.visionLongTerm===6?5975:options.visionLongTerm===5?5974:options.visionLongTerm===4?5973:options.visionLongTerm===3?5971:options.visionLongTerm===2?5970:options.visionLongTerm?5969:options.visionControlJourney?5968:options.premiumJourney===3?5967:options.sportingControlJourney?5964:options.controlJourney?5962:options.masteryJourney?5961:options.equipmentJourney?5958:options.specializationRebuild?5960:options.premiumJourney===2?5959:options.premiumJourney?5956:options.cashCommission ? 5951 : options.duplicateFocus ? 5950 : options.assistedManual ? 5949 : options.incremental3 ? 5948 : options.economyChallenger ? 5945 : options.economyPilot ? 5943 : options.clubRevisit?5955:options.veteranClub ? 5954 : options.unifiedA633V2 ? 5953 : options.unifiedA633 ? 5941 : options.unifiedAlpha ? 5940 : options.longAthlete ? 5939 : options.athleteDevelopment ? 5938 : options.techniqueMastery ? 5937 : options.flatDrive ? 5936 : options.outfitPacing ? 5935 : options.outfitStyles ? 5934 : options.equipmentMastery ? 5933 : 5932;
  const url = localCareerUrl(options);
  if (options.staminaCareer && !preview) throw new Error('--stamina-career requires --preview');
  if (preview) {
    if (expectedHash === undefined) throw new Error('--preview requires --html-sha256=<expected digest>');
    if (!/^[0-9a-f]{64}$/i.test(expectedHash)) throw new Error('--html-sha256 must be 64 hexadecimal characters');
    let html;
    try {
      html = readFileSync(new URL('../dist/index.html', import.meta.url));
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error('Missing dist/index.html; build the intended candidate first');
      throw error;
    }
    const actualHash = createHash('sha256').update(html).digest('hex');
    if (actualHash !== expectedHash.toLowerCase()) throw new Error(`dist/index.html SHA-256 mismatch (expected ${expectedHash}, found ${actualHash})`);
    console.log(`Verified preview entry HTML: SHA-256 ${actualHash}`);
  } else if (expectedHash !== undefined) {
    throw new Error('--html-sha256 is only valid with --preview');
  }
  const storage = options.noPostStartSkip?'No post-start skip TEST: dedicated local Career World save. Use a disposable browser profile.':options.unifiedCareerWorldV1?'Unified Career World TEST: fresh single-drill career; no training queue.':options.club4ChangeoverV1?'Club 4 Changeover TEST: dedicated fresh Unified Premium save.':options.unifiedPremiumTestV1?'Unified Premium TEST v1: one fresh isolated athlete, sporting and equipment mastery, career reputation and ranked draws.':options.careerReputation?`Career Reputation TEST on Service Rules V${options.manualServiceCareer}${options.regionalRotation?' + regional rotation':''}; isolated save.`:options.manualServiceCareer===6?'Sporting Choice TEST: fresh isolated career and ordinary Live replay kernel, no new rewards.':options.worldDraw?'World draw TEST: separate save.':options.rarityOverlap?'Rarity Overlap TEST: fresh isolated career.':options.racketRoles?'Racket Roles TEST: independently earned and upgraded rackets in an isolated save.':options.manualServiceCareer===5?'Manual techniques TEST (ordinary Live only), separate save.':options.regionalRotation&&options.manualServiceCareer===4?'Regional rotation + Manual Glass Counter TEST; isolated save; no new rewards.':options.regionalRotation?'Regional roster rotation TEST; isolated save; no new rewards.':options.manualServiceCareer===4?'Manual Glass Counter TEST; isolated career; ordinary Live only.':options.manualServiceCareer===3?'Service Rules TEST v3; isolated save; ordinary Live only.':options.manualServiceCareer===2?'Service fence career TEST v2; isolated save; ordinary Live only.':options.manualServiceCareer?'Manual Service Career TEST; separate save and ordinary Live law only.':options.collectionMastery?'Collection Mastery B on Premium Sporting 4 TEST; separate save.':options.premiumSport4?'Premium Sporting 4 TEST: separate fair competition, court and career experience.':options.visionLongTerm===7?"Vision Ranked Pro TEST: separate earned competitions, real opponents and ordinary rewards only.":options.visionLongTerm===4?"Vision Prime Endurance TEST: isolated ordinary Live recovery, Classic Quick unchanged.":options.visionControlJourney?"Vision Control TEST: separate chest-only RPG3, A633v2, veteran Live, accelerated assist.":options.premiumJourney===3?"Vision Journey TEST: separate chest-only RPG3, A633v2, veteran Live.":options.sportingControlJourney?"Premium Sporting Control TEST: isolated RPG3 commission, club returns, A633 v2 and first-touch assist; no Focus or rebuild.":options.controlJourney?"Premium Control TEST: isolated Mastery Journey plus first-touch handoff assist; no adoption.":options.masteryJourney?"Premium Mastery Journey TEST: isolated all-in profile; no adoption.":options.equipmentJourney?"Equipment Mastery Journey TEST: separate commission and focus.":options.specializationRebuild?"Specialization Rebuild TEST: one Crown-era rebuild; independent local career.":options.premiumJourney===2?'Premium Sporting Journey TEST: separate RPG3 Cash Commission, Club Revisit and A633 v2; no adoption.':options.premiumJourney?'Premium Journey TEST: separate combined RPG3 Cash Commission and Club Revisit; no adoption.':options.cashCommission ? 'Cash Commission TEST: independent RPG3 career; no adoption.' : options.duplicateFocus ? 'Duplicate Focus TEST: independent RPG 3.0 career, no adoption.' : options.assistedManual ? 'Assisted Manual Transition TEST: isolated local career; ordinary profiles untouched.' : options.incremental3 ? 'RPG & Incremental 3.0 TEST: independent local career; current economy, pilot and challenger careers untouched.' : options.economyChallenger ? 'Premium Economy challenger TEST: independent local career; current economy and the pilot career untouched.' : options.economyPilot ? 'Premium Economy TEST: independent local career; current economy untouched.' : options.clubRevisit?'Club Revisit TEST: separate earned ordinary career, no qualifier progression.':options.veteranClub ? 'Veteran club exhibition TEST: optional no-reward exhibition on ordinary Unified local save.' : options.unifiedA633V2 ? 'Unified A633 v2 TEST: separate sporting challenger; ordinary and A633 v1 saves untouched.' : options.unifiedA633 ? 'Unified A633: isolated sporting challenger, separate from ordinary Unified Closed Alpha and all historical saves.' : options.unifiedAlpha ? 'Unified Closed Alpha: dedicated local save, legacy profiles untouched.' : options.longAthlete ? 'Isolated Long Athlete profile; no effect on other saves.' : options.athleteDevelopment
    ? 'Isolated Athlete Development challenger: techniques plus earned training after level 8; fresh separate save, with no effect on other profiles.'
    : options.techniqueMastery
    ? 'Isolated Technique Mastery; fresh separate save, with no effect on other profiles.'
    : options.flatDrive
    ? 'Isolated Flat Drive test; fresh separate career, other profiles are unchanged.'
    : options.outfitPacing
    ? 'Isolated Outfit Pacing test, separate from Outfit Styles, Merge-only and ordinary saves.'
    : options.outfitStyles
    ? 'Isolated Outfit Styles test, separate from Merge-only and ordinary saves.'
    : options.equipmentMastery
    ? 'Isolated Equipment Mastery save. Old paid duplicates do not become Merge progress. Use a dedicated local port.'
    : options.closedAlpha
    ? 'Closed Alpha narrative review only. Use a fresh local browser context and dedicated port; ordinary launch is unchanged.'
    : options.elementTraining
    ? 'Cap-only element training challenger. Free sessions after level cap, separate local save; other profiles are unchanged.'
    : options.a633Career
    ? 'A633 local career challenger for Manager review. Separate ordinary-Live save; no existing profile is changed.'
    : options.careerMastery
    ? 'Post-M5 Crown Mastery challenger. Fresh isolated career; the accepted M5 save is unchanged.'
    : options.staminaCareer
    ? 'Local ordinary Live stamina career. Uses a separate save for this browser and port; prior playtest saves are unchanged.'
    : options.integrated
    ? 'Integrated sporting career. Uses its existing isolated save for this browser and port; normal career is unchanged.'
    : 'Uses the existing local incremental playtest save for this browser and port. Use a separate profile for a fresh career.';
  console.log(`Local career: ${url.href}\n${storage}`);
  const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
  const serverArgs = ['--host', '127.0.0.1', '--port', url.port, '--strictPort'];
  if (preview) serverArgs.unshift('preview', '--outDir', 'dist');
  const server = spawn(process.execPath, [vite, ...serverArgs], {
    stdio: 'inherit',
    ...(preview ? { cwd: new URL('../', import.meta.url) } : {}),
  });
  server.on('exit', code => { process.exitCode = code ?? 1; });
}
