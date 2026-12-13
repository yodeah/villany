import { useState } from 'react';
import { say, state, tr } from '../state.js';
import { solveLab } from './progress.js';
import { gradeRules, roles, ruleLinks, ruleTasks } from './rules.js';

const Source = ({id}) => <li><a href={ruleLinks[id].href} target="_blank" rel="noopener noreferrer">{tr(ruleLinks[id].label)}</a></li>;

function RuleCard({title,children,sources}) {
  return <section className="panel trade-rule">
    <h2>{title}</h2>
    {children}
    {sources && <ul className="trade-rule-sources small" aria-label={say('Sources','Források')}>{sources.map(id => <Source key={id} id={id} />)}</ul>}
  </section>;
}

function WhoMayDoIt() {
  const [answers,setAnswers] = useState({});
  const [checked,setChecked] = useState(false);
  const result = gradeRules(answers);
  const solved = Boolean(state.trade.labs.rules);
  const pick = (task,role) => { setAnswers({...answers,[task]:role}); setChecked(false); };
  const check = () => { setChecked(true); if (gradeRules(answers).done) solveLab('rules',20); };
  return <section className="panel trade-lab trade-who">
    <h2>{say('Who may do it?','Ki végezheti?')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="muted small">{say('Pick who should do each job. Simplified: the real answer also depends on the installation, contracts and the grid operator\'s rules.',
      'Válaszd ki, ki végezze az egyes munkákat. Egyszerűsített: a valódi válasz a berendezéstől, a szerződésektől és az elosztó szabályaitól is függ.')}</p>
    <ol className="trade-who-list">{ruleTasks.map(task => {
      const answer = answers[task.id];
      const mark = checked && answer ? (answer === task.role ? 'is-right' : 'is-wrong') : '';
      return <li key={task.id} className={mark}>
        <p><b>{tr(task.task)}</b></p>
        <div className="trade-who-roles" role="group" aria-label={tr(task.task)}>{roles.map(role =>
          <button key={role.id} type="button" aria-pressed={answer === role.id} onClick={() => pick(task.id,role.id)}>{tr(role.name)}</button>)}</div>
        {checked && answer && <p className={'small feedback '+(answer === task.role ? 'good' : 'bad')}>{answer === task.role ? '✓ ' : '✗ '}{answer === task.role ? tr(task.why) : say('Not quite. Think about who is responsible for that part of the system.','Nem egészen. Gondold végig, ki felel a rendszer ezen részéért.')}</p>}
      </li>;
    })}</ol>
    <div className="toolbar"><button type="button" className="btn" onClick={check} disabled={Object.keys(answers).length < ruleTasks.length}>{say('Check','Ellenőrzés')}</button>
      {checked && <span role="status" className="small">{say(`${result.right} of ${result.total} right`,`${result.total}-ből ${result.right} helyes`)}{result.done ? ' · +20 XP' : ''}</span>}</div>
  </section>;
}

function RulesReference() {
  return <>
    <div className="notice"><span aria-hidden="true" className="notice-mark">!</span><p>
      {say('A short, simplified overview, checked against the consolidated legal texts in December 2026. Laws change: always read the current text before relying on a detail. Nothing here replaces the qualification or a designer\'s and inspector\'s judgement.',
        'Rövid, egyszerűsített áttekintés, amelyet 2026 decemberében vetettünk össze a hatályos jogszabályszövegekkel. A jogszabályok változnak: mielőtt egy részletre hagyatkozol, mindig olvasd el az aktuális szöveget. Ez nem helyettesíti a szakképesítést, sem a tervező és a felülvizsgáló szakmai döntését.')}</p></div>
    <div className="trade-rules">
      <RuleCard title={say('The framework','A keret')} sources={['vet','mekh']}>
        <p>{say('The Electricity Act (VET, Act LXXXVI of 2007) sets up the electricity market and system. MEKH is the regulator. Grid operators (elosztói engedélyesek) run the distribution network and the meters, and set the connection rules.',
          'A villamos energiáról szóló törvény (VET, 2007. évi LXXXVI. törvény) szabályozza a villamosenergia-piacot és -rendszert. A szabályozó hatóság a MEKH. Az elosztói engedélyesek üzemeltetik az elosztóhálózatot és a fogyasztásmérőket, és ők határozzák meg a csatlakozás szabályait.')}</p>
      </RuleCard>
      <RuleCard title={say('40/2017 NGM decree and the VMBSZ','A 40/2017. NGM rendelet és a VMBSZ')} sources={['vmbsz']}>
        <p>{say('This decree covers connection (összekötő) and user (felhasználói) installations. Its annex, the Electrical Technical Safety Code (VMBSZ), holds the technical rules.',
          'A rendelet az összekötő és a felhasználói berendezésekre vonatkozik. Melléklete, a Villamos Műszaki Biztonsági Szabályzat (VMBSZ) tartalmazza a műszaki előírásokat.')}</p>
        <ul>
          <li>{say('§ 3: an installation must meet the VMBSZ. If it meets the standards the VMBSZ refers to, it counts as meeting the decree.','3. §: a berendezésnek meg kell felelnie a VMBSZ-nek. Ha teljesíti a VMBSZ által hivatkozott szabványokat, úgy kell tekinteni, hogy a rendeletnek is megfelel.')}</li>
          <li>{say('A designer may choose a different solution only by proving it is at least as safe.','A tervező csak akkor térhet el, ha igazolja, hogy a megoldása legalább egyenértékű biztonságot nyújt.')}</li>
          <li>{say('§ 3 (4): an operator who notices a fault must act to remove it. A fault that is an immediate fire or life hazard means disconnecting that part at once (VMBSZ 1.14).','3. § (4): az üzemeltető, ha rendellenességet észlel, köteles megszüntetni. Közvetlen tűz- vagy életveszély esetén az érintett részt haladéktalanul le kell választani (VMBSZ 1.14).')}</li>
        </ul>
      </RuleCard>
      <RuleCard title="MSZ HD 60364" sources={['mszt']}>
        <p>{say('The Hungarian edition of the European low-voltage installation standard series (based on IEC 60364). It is the everyday design reference: for example part 4-41 covers protection against electric shock, part 5-52 wiring systems and part 6 verification. Standards are sold by MSZT, not published free.',
          'Az európai kisfeszültségű villamos berendezési szabványsorozat (IEC 60364 alapú) magyar kiadása. Ez a mindennapi tervezési alap: például a 4-41. rész az áramütés elleni védelemről, az 5-52. rész a kábel- és vezetékrendszerekről, a 6. rész az ellenőrzésről szól. A szabványokat az MSZT forgalmazza, nem ingyenesek.')}</p>
      </RuleCard>
      <RuleCard title={say('Safety inspection (VBF)','Villamos biztonsági felülvizsgálat (VBF)')} sources={['vmbsz']}>
        <p>{say('A VBF is a detailed inspection with measurements by someone with a special heavy-current qualification. VMBSZ 1.6 requires a check:','A VBF méréssel járó részletes vizsgálat, amelyet különleges erősáramú szakképesítésű személy végez. A VMBSZ 1.6 pontja szerint ellenőrzés kell:')}</p>
        <ul>
          <li>{say('before first use of a new installation, and after a conversion or repair before it goes back into use','új berendezés első üzembe helyezése előtt, valamint átalakítás vagy javítás után az újbóli üzembe helyezés előtt')}</li>
          <li>{say('after an extraordinary event, periodically, and when a property is let or changes owner','rendkívüli esemény után, időszakosan, valamint bérbeadáskor és tulajdonosváltáskor')}</li>
        </ul>
        <p>{say('Periodic intervals for low voltage (VMBSZ 1.13.2): at least every 3 years in workplaces and some larger installations; every 6 years for residential buildings and other cases. A flat that is not let and not a workplace may skip the periodic check if every phase is protected at 32 A or less and an RCD of 30 mA or less is fitted (1.13.3).',
          'Kisfeszültségen az időszakos felülvizsgálat (VMBSZ 1.13.2): munkahelyen és egyes nagyobb berendezéseknél legalább 3 évente, lakóépületeknél és egyéb esetekben 6 évente. A nem bérbe adott, nem munkahelyként használt lakásnál elmaradhat, ha a túláramvédelem fázisonként legfeljebb 32 A, és legfeljebb 30 mA-es áram-védőkapcsoló (FI relé) van beépítve (1.13.3).')}</p>
      </RuleCard>
      <RuleCard title={say('Fire safety inspection (OTSZ)','Tűzvédelmi felülvizsgálat (OTSZ)')} sources={['otsz']}>
        <p>{say('The fire code, 54/2014 BM decree, adds a periodic fire-safety review of low-voltage installations (§ 276–277): at least every 3 years where large amounts of highly flammable or explosive material are handled, otherwise at least every 6 years. In residential buildings, circuits after overcurrent protection of 32 A or less per phase are left out. Lightning protection has its own 3- or 6-year reviews (§ 280–281).',
          'Az Országos Tűzvédelmi Szabályzat (54/2014. BM rendelet) a kisfeszültségű berendezések időszakos tűzvédelmi felülvizsgálatát is előírja (276–277. §): fokozottan tűz- vagy robbanásveszélyes anyag nagyobb mennyisége esetén legalább 3 évente, egyébként legalább 6 évente. Lakóépületekben a fázisonként legfeljebb 32 A-es túláramvédelem utáni áramkörök kivételek. A villámvédelemre külön 3 vagy 6 éves felülvizsgálat vonatkozik (280–281. §).')}</p>
      </RuleCard>
      <RuleCard title={say('Who does what','Ki mit végezhet')} sources={['rvsz','mee']}>
        <ul>
          <li>{say('Users operate the installation as intended: switching, resetting a breaker, pressing the RCD test button.','A felhasználó rendeltetésszerűen kezeli a berendezést: kapcsol, visszakapcsolja a kismegszakítót, megnyomja az FI relé tesztgombját.')}</li>
          <li>{say('Installation, conversion and repair need a qualified person, such as a Villanyszerelő (4 0713 04 07).','A szereléshez, átalakításhoz és javításhoz szakképzett személy kell, például villanyszerelő (4 0713 04 07).')}</li>
          <li>{say('Work at the metering point, such as a new meter position, a capacity increase or removing a seal, is arranged with the grid operator. E.ON, MVM, OPUS and MEE run a joint register of electricians for this (RVSZ).','A mérőhelyi munkát (új mérőhely, teljesítménybővítés, plombabontás) az elosztóval kell egyeztetni. Ehhez az E.ON, az MVM, az OPUS és a MEE közös regisztrált villanyszerelői rendszert működtet (RVSZ).')}</li>
          <li>{say('Inspections (VBF, fire safety, lightning protection) need their own inspector qualifications.','A felülvizsgálatokhoz (VBF, tűzvédelmi, villámvédelmi) külön felülvizsgálói szakképesítés kell.')}</li>
        </ul>
      </RuleCard>
    </div>
    <WhoMayDoIt />
  </>;
}

export { RulesReference };
