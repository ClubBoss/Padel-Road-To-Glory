import { useContext } from 'react';
import { Footprints, HeartPulse, Target, Zap } from 'lucide-react';
import './playingProfileV7.css';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { useLongTerm } from '../longTerm/context';
import { PrimeCadence } from '../longTerm/PrimeCadence';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { hasLongAthlete, angleAccess, availableSp, athleteLevel, nextAthleteXp, permanentRank, earnedSp, remainingSp, LONG_ATHLETE_THRESHOLDS, type RpgState } from '../../lib/legacies/progression';
import { archiveBonus } from '../bplus/archive';
import { kitItems } from '../bplus/kitPoints';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { AthleteCadenceMeter } from './AthleteCadenceMeter';
import { displayGearPoints } from './statPointsDisplay';
import { gearValue, ordinaryKitBonus } from './gearCompare';
import { eligibleOrdinaryTechniqueNames } from '../talentV03/ordinaryTechniqueCopy';
import { TECHNIQUE_PROFILE_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { AXIS, type T } from './waveX2Model';

const statPresentation = {
  power: { icon: Zap, meaning: 'Shot speed', color: 'power' },
  agility: { icon: Footprints, meaning: 'Move & reach', color: 'agility' },
  control: { icon: Target, meaning: 'Shot accuracy', color: 'control' },
} as const;

type Ranks = Partial<DeltaState['athlete']['axes']>;
const courtRole = {
  power: ['Shot pace', 'Скорость удара'],
  agility: ['Court coverage', 'Движение по корту'],
  control: ['Shot placement', 'Точность удара'],
} as const;

export function SavedAthleteCadence({ rpg, t, state }: { rpg: RpgState; t: T; state?: DeltaState }) {
  const noir = useContext(NoirDevelopment) && t('en', 'ru') !== 'ru';
  const target = nextAthleteXp(rpg);
  const longTerm = useLongTerm();
  if (longTerm && !target && state) return <PrimeCadence rpg={rpg} axes={state.athlete.axes} effort={longTerm.effort} t={t} ru={t('en', 'ru') === 'ru'} />;
  const lv = athleteLevel(rpg);
  // Recognition of existing XP only. The lifetime issuance budget is distinct from unspent points.
  if (noir && state?.archive?.rarityPoolV1 === 7 && hasLongAthlete(rpg) && remainingSp(rpg) === 0 && lv >= 45 && lv < 100) {
    const milestones = [45, 50, 60, 70, 85, 100];
    const next = milestones.find(level => level > lv)!;
    const reached = milestones[milestones.indexOf(next) - 1]!;
    const from = LONG_ATHLETE_THRESHOLDS[reached - 1]!;
    return <div className="x2-small" data-testid="saved-athlete-cadence">
      <span>Level {lv} · Next {next}</span>
      <AthleteCadenceMeter xp={rpg.xp - from} target={LONG_ATHLETE_THRESHOLDS[next - 1]! - from}
        label={`XP from level ${reached} toward level ${next}`} />
      <small>Lv {reached} reached · All {earnedSp(rpg)} skill points earned</small>
    </div>;
  }
  return <div className="x2-small" data-testid="saved-athlete-cadence">
    {target ? <>
      <span>{noir ? `Level ${lv} → ${lv + 1} · ${rpg.xp}/${target} XP` : `${t('Athlete XP', 'XP атлета')} ${rpg.xp}/${target}`}</span>
      <AthleteCadenceMeter xp={rpg.xp} target={target}
        label={hasLongAthlete(rpg)?t('XP toward next level','Опыт до следующего уровня'):t('XP toward next point', 'Опыт до следующего очка')} />
    </> : <>
      {/* The career can continue, but more set XP cannot mint another skill point. */}
      <span>{t(`Athlete Lv ${athleteLevel(rpg)} · all skill points earned`, `Ур. атлета ${athleteLevel(rpg)} · все очки развития получены`)}</span>
      <small> · {t('More match XP does not earn another skill point.',
        'Дальнейший опыт за матчи не даёт новых очков развития.')}</small>
    </>}
  </div>;
}

export function AthletePlayingProfile({state, ranks, rpg, ru, t, openTraining, openGear, openAttributes, openTalents, openPartner, compact = false, hideCadence = false}: {
  state: DeltaState; ranks: Ranks; ru: boolean; t: T;
  rpg?: RpgState;
  compact?: boolean;
  /** Embedded profile identity can already display cadence once. */
  hideCadence?: boolean;
  openTraining?: () => void; openGear?: () => void;
  openAttributes?: () => void; openTalents?: () => void; openPartner?: () => void;
}) {
  if (!state.archive) return null;
  const partnerId = state.athlete.selectedPartnerId;
  const partner = !state.draft && Object.hasOwn(PARTNERS_CATALOG, partnerId) ? PARTNERS_CATALOG[partnerId] : undefined;
  const partnerAxes = partner && getPartnerGrowth(state.athlete, partner.id).effectiveAxes;
  const high = partnerAxes && Math.max(...DELTA_AXES.map(axis => partnerAxes[axis]));
  const strengths = partnerAxes && DELTA_AXES.filter(axis => partnerAxes[axis] === high)
    .map(axis => AXIS[ru ? 'ru' : 'en'][axis]).join(' / ');
  const mastery = state.archive.equipmentMastery === 1;
  const worn = mastery ? ordinaryKitBonus(state.archive,state.archive.equipped) : archiveBonus(state.archive.equipped);
  const catalogue = rpg?.techniqueProfileV1===TECHNIQUE_PROFILE_V1 ? eligibleOrdinaryTechniqueNames(rpg,ru) : undefined;
  const points = rpg && Math.max(0, availableSp(rpg));
  const technique = !rpg ? undefined : !angleAccess(rpg) ? t('Locked','Закрыт')
    : rpg.learnedAngle && rpg.activeAngle ? t('Equipped','Оснащён')
    : rpg.learnedAngle ? t('Learned, not equipped','Изучен, не оснащён')
    : t('Ready to learn','Можно изучить');
  const angleNext = !rpg || state.draft ? undefined : !angleAccess(rpg)
    ? [
        ...(rpg.sets <= 0 ? [t('Finish one set', 'Завершите один сет')] : []),
        ...(permanentRank(rpg, 'control') <= 0 ? [t(
          'Earn one permanent Control rank (kit does not count)',
          'Получите постоянный ранг Контроля (экипировка не считается)',
        )] : []),
      ].join(' · ')
    : !rpg.learnedAngle ? t('Free to learn; equipping uses one point.', 'Изучение бесплатное; оснащение стоит одно очко.')
    : !rpg.activeAngle && points === 0 ? t('Need one free point to equip.', 'Для оснащения нужно одно свободное очко.')
    : undefined;
  const visualProfile = state.archive.rarityPoolV1 === 7 && !ru;
  const content = <>
    {rpg && !hideCadence && <SavedAthleteCadence rpg={rpg} t={t} state={state} />}
    <details className="em2-progression" data-testid="wx-playing-profile" data-profile-v7={visualProfile || undefined}
      onToggle={event => {
        const disclosure = event.currentTarget;
        if (!visualProfile || event.target !== disclosure || !disclosure.open ||
          !window.matchMedia('(max-width: 350px)').matches || !disclosure.closest('.cn-club-profile')) return;
        // Native disclosure has a scrollable profile sheet. Bring its own
        // heading and all four stat rows into view, not the entire long sheet.
        const body = disclosure.closest<HTMLElement>('.cw-sheet-body');
        const board = disclosure.querySelector<HTMLElement>('.pp7-stat-board');
        if (!body || !board) return;
        requestAnimationFrame(() => {
          if (!disclosure.open || !disclosure.isConnected) return;
          const viewport = body.getBoundingClientRect();
          if (board.getBoundingClientRect().bottom > viewport.bottom - 8) {
            body.scrollTop += disclosure.getBoundingClientRect().top - viewport.top;
          }
        });
      }}>
      <summary>{t('How I play', 'Моя игра')}{catalogue ? (catalogue.length > 0 ? t(` · Live: ${catalogue.length} techniques`, ` · Live: ${catalogue.length} приём(а)`) : '') : rpg?.learnedAngle && rpg.activeAngle && angleAccess(rpg)
        ? t(' · Live: Soft Angle equipped', ' · Live: «Мягкий угол» оснащён') : ''}</summary>
      <p className="x2-small">{state.draft
        ? t('The prepared set keeps its saved setup. These are the inputs for a new Live setup.',
            'Подготовленный сет сохраняет свои настройки. Здесь параметры для новой подготовки к Live.')
        : t('Your inputs for a new Live setup, before tactics and match conditions.',
            'Ваши параметры для новой подготовки к Live, до учёта тактики и условий матча.')}</p>
      {visualProfile ? <section className="pp7-stat-board" aria-label="Match stat inputs">
        {DELTA_AXES.map(axis => {
          const stat = statPresentation[axis], Icon = stat.icon;
          return <article key={axis} className="pp7-stat" data-stat={stat.color} data-testid={`wx-playing-profile-${axis}`}>
            <div className="pp7-stat-heading"><Icon size={23} aria-hidden="true"/><div><strong>{AXIS.en[axis]}</strong><small>{stat.meaning}</small></div></div>
            <dl className="pp7-stat-values">
              <div><dt>Base</dt><dd>{gearValue(state.athlete.axes[axis])}</dd></div>
              <div><dt>Ranks</dt><dd>+{gearValue(ranks[axis] ?? 0)}</dd></div>
              <div><dt>Gear points</dt><dd>+{displayGearPoints(worn[axis],state.archive)}</dd></div>
            </dl>
          </article>;
        })}
        <article className="pp7-stat" data-stat="endurance" data-testid="wx-playing-profile-gear-endurance">
          <div className="pp7-stat-heading"><HeartPulse size={23} aria-hidden="true"/><div><strong>Endurance</strong><small>Less fatigue</small></div></div>
          <dl className="pp7-stat-values pp7-endurance">
            <div><dt>Body</dt><dd>Trains separately</dd></div>
            <div><dt>Gear points</dt><dd>+{integerPoolEndurancePoints(kitItems(state.archive))}</dd></div>
          </dl>
        </article>
        <p className="pp7-stat-note">Ranks come from development, not gear. Arena Quick uses base stats.</p>
      </section> : <table style={{width:'100%', tableLayout:'fixed', textAlign:'center'}} className="x2-small">
        <caption>{t('Arena Quick uses the base column', 'Быстрый сет Арены учитывает базу')}</caption>
        <thead><tr>
          <th scope="col">{t('On court','На корте')}</th>
          <th scope="col">{t('Base','База')}</th>
          <th scope="col">{t('Developed','Развитие')}</th>
          <th scope="col">{(state.archive.rarityPoolV1===4||(state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7)))?'Gear points':mastery?t('Live kit','Live-снаряж.'):t('Worn kit','Снаряж.')}</th>
        </tr></thead>
        <tbody>{DELTA_AXES.map(axis => <tr key={axis} data-testid={`wx-playing-profile-${axis}`}>
          <th scope="row">{AXIS[ru ? 'ru' : 'en'][axis]}<br/><small>{state.archive?.rarityPoolV1===7?({power:'Shot speed',agility:'Move & reach',control:'Shot accuracy'} as const)[axis]:t(courtRole[axis][0], courtRole[axis][1])}</small></th>
          <td>{gearValue(state.athlete.axes[axis])}</td>
          <td>+{gearValue(ranks[axis] ?? 0)}</td>
          <td>+{displayGearPoints(worn[axis],state.archive)}</td>
        </tr>)}{(state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7))&&<tr data-testid="wx-playing-profile-gear-endurance"><th scope="row">Endurance<br/><small>Less fatigue</small></th><td>—</td><td>—</td><td>+{integerPoolEndurancePoints(kitItems(state.archive))}</td></tr>}</tbody>
      </table>}
      {(state.archive.rarityPoolV1===4||(state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7)))&&<p className={visualProfile ? "pp7-stat-note" : "x2-small"}>Training and gear improve match stats. Only your base athlete stats unlock techniques.</p>}
      {mastery&&state.archive.rarityPoolV1!==7&&<p className="x2-small">{t('Live kit includes item upgrades and matching outfit effects. Quick and protected matches retain their own rules.',
        'В Live учтены Merge и бонус комплекта. Быстрые и защищённые матчи сохраняют свои правила.')}</p>}
      {state.archive.rarityPoolV1!==7&&<p className="x2-small">{(state.archive.rarityPoolV1===5||state.archive.rarityPoolV1===6)?'Body endurance trains separately. Gear Endurance reduces exertion; it cannot unlock a technique.':t(
        'Training can raise base ranks. The Developed column includes point investment and earned ranks. Worn kit is a separate Live input. Endurance trains separately; this comparison shows no Endurance modifier.',
        'Тренировки могут повышать базовые ранги. В столбце «Развитие» учтены вложенные очки и заработанные ранги. Надетое снаряжение учитывается в Live отдельно. Выносливость тренируется отдельно; здесь её модификатор не показан.',
      )}</p>}
      {rpg && <div className="x2-small" data-testid="wx-playing-profile-live-build">
        <p>{catalogue
          ? <>{t('Ordinary Live techniques','Приёмы обычного Live')}: <strong>{catalogue.join(' · ') || t('None equipped','Не выбраны')}</strong></>
          : <>{t('Live · Soft Angle','Live · «Мягкий угол»')}: <strong>{technique}</strong></>}.{' '}
          {t(`Skill points available: ${points}`, `Свободных очков развития: ${points}`)}.</p>
        {!catalogue && angleNext && <p data-testid="wx-playing-profile-angle-next">{angleNext}</p>}
        {!state.draft && <div className="x2-split">
          {Boolean(points) && openAttributes && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openAttributes}>
            {t('Review point options','К вариантам вложения')}
          </button>}
          {(catalogue !== undefined || angleAccess(rpg)) && openTalents && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openTalents}>
            {t('Open Talents','К талантам')}
          </button>}
        </div>}
      </div>}
      {partner && strengths && <div className="x2-small x2-split" data-testid="wx-playing-profile-pair">
        <p><strong>{partner.name}</strong><br />
          {t('Highest current rank', 'Наивысший текущий ранг')}: {strengths} {high}</p>
        {openPartner && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openPartner}>
          {state.cleared ? t('Compare partners', 'Сравнить напарников') : t('View partnership', 'Посмотреть пару')}
        </button>}
      </div>}
      {(openTraining || openGear) && <div className="x2-split">
        {openTraining && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openTraining}>{t('Open training','К тренировкам')}</button>}
        {openGear && <button type="button" className="x2-btn" style={{minHeight:44}} onClick={openGear}>{t('View gear','К снаряжению')}</button>}
      </div>}
    </details>
  </>;
  return compact ? <div className="mega-playing-bar">{content}</div> : content;
}
