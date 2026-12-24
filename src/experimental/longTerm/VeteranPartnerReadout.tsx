import type { T } from '../waveX2/waveX2Model';
import type { PartnerGrowthV1 } from './partnerVeteranGrowth';

/** Only the explicitly enabled Live TEST profile supplies this earned sporting form. */
export function VeteranPartnerReadout({profile,t,frozen=false,plain=false}:{/** Career World: no TEST wording or engine notes. */plain?:boolean;profile?:PartnerGrowthV1;t:T;frozen?:boolean}){
 if(!profile)return null;
 return <div className="x2-small" data-testid="earned-veteran-partner-form">
  <strong>{plain?t('Veteran pair form','Форма опытной пары'):frozen?t('Saved veteran pair form · Live TEST','Сохранённая форма опытной пары · Live TEST'):t('Earned veteran pair form · Live TEST','Заработанная форма опытной пары · Live TEST')}</strong>
  <p style={{margin:'3px 0'}}>{t('PWR','СИЛ')} {profile.baseAxes.power} → {profile.axes.power} · {t('AGI','ЛОВ')} {profile.baseAxes.agility} → {profile.axes.agility} · {t('CTL','КОН')} {profile.baseAxes.control} → {profile.axes.control}</p>
  {!plain&&<small>{t(`${profile.played} shared sets · ${profile.wins} wins · diminishing growth; Quick unchanged`,`Совместных сетов: ${profile.played} · побед: ${profile.wins} · рост замедляется; Quick без изменений`)}</small>}
 </div>;
}
