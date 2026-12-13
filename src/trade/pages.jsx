import { studyLabels, studyStats } from '../review.jsx';
import { save, say, state, tr } from '../state.js';
import { pair } from '../data.js';
import { ColourGame, OrderGame, SpeedDrill } from './games.jsx';
import { BreakerLab, CableLab, SineLab } from './labs.jsx';
import { tradeModules, tradeOrder, tradeTiers } from './modules.js';
import { dailyGoals, levelInfo, moduleStatus, refresh, streak, tierDone, todayXp, tradePercent, weekXp } from './progress.js';
import { useState } from 'react';
import { TradeQuiz } from './shared.jsx';
import { MockExam } from './exam.jsx';
import { RulesReference } from './rules.jsx';
import { StaircaseLab } from './lighting.jsx';
import { MotorLabs } from './motors.jsx';
import { EarthingLabs } from './rcd.jsx';
import { ThreePhaseLabs } from './power.jsx';
import { SymbolLabs } from './plan.jsx';
import './styles.css';

const tradeTitle = () => say('Trade track','Szakmai képzés');
const labs = {ac:SineLab,'three-phase':ThreePhaseLabs,conductors:ColourGame,symbols:SymbolLabs,cables:CableLab,
  protection:BreakerLab,earthing:EarthingLabs,testing:OrderGame,motors:MotorLabs,lighting:StaircaseLab};

function PageHead({kicker,title,children}) {
  return <header className="page-head"><div className="eyebrow muted">{kicker}</div><h1>{title}</h1><p className="muted">{children}</p></header>;
}

const weekdays = [pair('Su','V'),pair('Mo','H'),pair('Tu','K'),pair('We','Sze'),pair('Th','Cs'),pair('Fr','P'),pair('Sa','Szo')];
const tierIcons = {foundation:'🔌',core:'💡',pro:'⚙️'};
const dayName = date => `${tr(weekdays[date.getDay()])} ${date.getDate()}.`;

// Seven bars of XP per day with the daily goal as a dashed line. Tapping or hovering a bar shows its value.
function WeekChart({goal}) {
  const week = weekXp();
  const [pick,setPick] = useState(6);
  const W = 308, H = 132, top = 18, base = 104, slot = W/7, bar = 26;
  const max = Math.max(goal,...week.map(entry => entry.xp))*1.1;
  const y = xp => base-(base-top)*xp/max;
  const shown = week[pick];
  return <figure className="trade-week">
    <figcaption className="small">{say('XP in the last 7 days','XP az elmúlt 7 napban')}</figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={say('Bar chart of XP per day for the last seven days','Az elmúlt hét nap napi XP-je oszlopdiagramon')}>
      <line className="week-base" x1="0" x2={W} y1={base} y2={base} />
      <line className="week-goal" x1="0" x2={W} y1={y(goal)} y2={y(goal)} />
      <text className="week-goal-label" x={W-2} y={y(goal)-4} textAnchor="end">{say('Goal','Cél')} {goal}</text>
      {week.map((entry,i) => {
        const x = i*slot+(slot-bar)/2, h = base-y(entry.xp);
        return <g key={entry.day} className={i === pick ? 'week-col is-picked' : 'week-col'} onPointerEnter={() => setPick(i)} onClick={() => setPick(i)}>
          <rect className="week-hit" x={i*slot} y="0" width={slot} height={H} />
          {entry.xp > 0 && <path className={entry.xp >= goal ? 'week-bar is-met' : 'week-bar'}
            d={`M${x},${base} V${base-h+Math.min(4,h)} Q${x},${base-h} ${x+Math.min(4,h)},${base-h} H${x+bar-Math.min(4,h)} Q${x+bar},${base-h} ${x+bar},${base-h+Math.min(4,h)} V${base} Z`} />}
          <text className="week-day" x={i*slot+slot/2} y={H-10} textAnchor="middle">{i === 6 ? say('Today','Ma') : tr(weekdays[entry.date.getDay()])}</text>
        </g>;
      })}
    </svg>
    <p className="small week-readout" aria-live="polite">{pick === 6 ? say('Today','Ma') : dayName(shown.date)}: <b>{shown.xp} XP</b>{shown.xp >= goal ? ' ✓' : ''}</p>
    <table className="sr-only"><caption>{say('XP per day','Napi XP')}</caption><tbody>
      {week.map(entry => <tr key={entry.day}><th scope="row">{entry.day}</th><td>{entry.xp} XP</td></tr>)}</tbody></table>
  </figure>;
}

function DailyGoal() {
  const goal = state.trade.goal;
  const today = todayXp();
  const met = today >= goal;
  const choose = value => { state.trade.goal = value; save(); refresh(); };
  return <div className="trade-goal">
    <div className="trade-goal-head"><b>{say('Daily goal','Napi cél')}</b>
      <span className={met ? 'badge done' : 'badge'}>{met ? '✓ '+say('Goal met','Cél teljesítve') : `${today} / ${goal} XP`}</span></div>
    <div className="track" role="progressbar" aria-label={say('XP towards today\'s goal','XP a mai célig')} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(today,goal)}>
      <div className="fill" style={{width:Math.min(100,100*today/goal)+'%'}} /></div>
    <div className="trade-goal-pick" role="group" aria-label={say('Choose a daily goal','Napi cél választása')}>
      {dailyGoals.map(value => <button key={value} type="button" aria-pressed={value === goal} onClick={() => choose(value)}>{value} XP</button>)}</div>
  </div>;
}

function TierBadges() {
  return <ul className="trade-badges" aria-label={say('Tier badges','Szintjelvények')}>
    {tradeTiers.map(tier => {
      const done = tierDone(tier);
      const count = tier.modules.filter(id => moduleStatus(id).done).length;
      return <li key={tier.id} className={done ? 'is-earned' : undefined}>
        <span className="trade-badge-icon" aria-hidden="true">{done ? tierIcons[tier.id] : '🔒'}</span>
        <span><b>{tr(tier.name)}</b><br /><span className="small">{done ? say('Badge earned','Jelvény megszerezve') : say(`${count} of ${tier.modules.length} modules`,`${tier.modules.length} modulból ${count}`)}</span></span>
      </li>;
    })}
  </ul>;
}

function XpCard() {
  const xp = state.trade.xp;
  const level = levelInfo(xp);
  const days = streak();
  const span = level.next === null ? 1 : level.next-level.min;
  const into = level.next === null ? 1 : xp-level.min;
  return <section className="panel trade-xp">
    <div><span className="eyebrow muted">{say('Level','Szint')} {level.index+1}</span><h2>{tr(level.name)}</h2></div>
    <div className="trade-xp-stats"><span><b>{xp}</b> XP</span><span><b>{days}</b> {say('day streak','napos sorozat')}</span><span><b>{tradePercent()}%</b> {say('modules done','modul kész')}</span></div>
    <div className="track trade-xp-track" role="progressbar" aria-label={say('XP to next level','XP a következő szintig')} aria-valuemin={0} aria-valuemax={span} aria-valuenow={into}>
      <div className="fill" style={{width:(100*into/span)+'%'}} /></div>
    <p className="small muted">{level.next === null ? say('Top level reached. Keep your streak going with the speed drill.','Elérted a legmagasabb szintet. A gyorsasági körrel tarthatod a sorozatot.') :
      say(`${level.next-xp} XP to ${tr(level.nextName)}.`,`${level.next-xp} XP a következő szintig: ${tr(level.nextName)}.`)}</p>
    <div className="trade-xp-extra"><DailyGoal /><WeekChart goal={state.trade.goal} /></div>
    <TierBadges />
  </section>;
}

function ModuleCard({id}) {
  const module = tradeModules[id];
  const status = moduleStatus(id);
  return <button type="button" className="card trade-card" data-page={'trade-'+id}>
    <span className="card-top"><span className="tile" aria-hidden="true">{module.icon}</span>
      {status.done ? <span className="badge done">{say('Complete','Kész')}</span> : state.trade.opened[id] ? <span className="badge">{say('In progress','Folyamatban')}</span> : null}</span>
    <h3>{tr(module.title)}</h3><p>{tr(module.summary)}</p>
    <span className="trade-card-checks small"><span className={status.lab ? 'is-done' : undefined}>{status.lab ? '✓' : '○'} {say('Lab','Labor')}</span>
      <span className={status.quiz ? 'is-done' : undefined}>{status.quiz ? '✓' : '○'} {say('Quiz','Teszt')} {status.right}/{status.total}</span></span>
  </button>;
}

function TradeHub() {
  return <>
    <PageHead kicker={say('Beyond the basics','Az alapokon túl')} title={tradeTitle()}>
      {say('Take your school physics to the level a trainee electrician works from: mains and three-phase supply, corridor lighting, cable sizing, protection, earthing, testing and motor control. Every module has a hands-on lab, a challenge and a quick check.',
        'Vidd tovább az iskolai fizikát arra a szintre, amelyre egy villanyszerelő-tanuló épít: hálózati és háromfázisú táplálás, folyosóvilágítás, keresztmetszet-választás, védelmek, földelés, mérés és motorvezérlés. Minden modulban van gyakorlati labor, kihívás és gyors tudáspróba.')}
    </PageHead>
    <XpCard />
    <section className="section"><div className="cards">
      <button type="button" className="card trade-card trade-drill-card" data-page="drill"><span className="card-top"><span className="tile" aria-hidden="true">⚡</span>
        {state.trade.best.drill ? <span className="badge">{say('Best','Legjobb')} {state.trade.best.drill}</span> : null}</span>
        <h3>{say('60-second speed drill','60 másodperces gyorsasági kör')}</h3>
        <p>{say('Rapid-fire calculations with combo bonuses. A good daily warm-up that keeps your streak alive.','Villámgyors számolás kombóbónusszal. Jó napi bemelegítés, amely életben tartja a sorozatodat.')}</p></button>
      <button type="button" className="card trade-card trade-mock-card" data-page="mock"><span className="card-top"><span className="tile" aria-hidden="true">⏱</span>
        {state.trade.mock && !state.trade.mock.finished ? <span className="badge">{say('In progress','Folyamatban')}</span> :
          state.trade.best.mock ? <span className="badge">{say('Best','Legjobb')} {state.trade.best.mock}/20</span> : null}</span>
        <h3>{say('Exam mock','Próbavizsga')}</h3>
        <p>{say('20 mixed questions in 30 minutes, with a breakdown by module. Best taken once you have tried every module.','20 vegyes kérdés 30 perc alatt, modulonkénti értékeléssel. Akkor a leghasznosabb, ha már minden modult kipróbáltál.')}</p></button>
      <button type="button" className="card trade-card" data-page="rules"><span className="card-top"><span className="tile" aria-hidden="true">§</span>
        {state.trade.labs.rules ? <span className="badge done">{say('Solved','Megoldva')}</span> : null}</span>
        <h3>{say('Rules: who may do what','Szabályok: ki mit végezhet')}</h3>
        <p>{say('The 40/2017 NGM decree, MSZ HD 60364, safety inspections and registered electricians, with sources.','A 40/2017. NGM rendelet, az MSZ HD 60364, a felülvizsgálatok és a regisztrált villanyszerelők, forrásokkal.')}</p></button>
    </div></section>
    {tradeTiers.map(tier => <section className="section" key={tier.id}>
      <div className="section-heading"><h2>{tr(tier.name)}</h2>
        <p className="muted">{say(`${tier.modules.filter(id => moduleStatus(id).done).length} of ${tier.modules.length} complete`,`${tier.modules.length} modulból ${tier.modules.filter(id => moduleStatus(id).done).length} kész`)}</p></div>
      <div className="cards">{tier.modules.map(id => <ModuleCard key={id} id={id} />)}</div>
    </section>)}
    <div className="notice"><span aria-hidden="true" className="notice-mark">!</span><p><b>{say('From learning to working','A tanulástól a munkáig')}</b><br />
      {say('This track prepares you for vocational training such as the Hungarian Villanyszerelő qualification (4 0713 04 07). It does not replace it: installation work needs the qualification, and practical skills are learned under supervision.',
        'Ez a rész felkészít a szakmai képzésre, például a villanyszerelő szakmára (4 0713 04 07). Nem helyettesíti azt: a szerelési munkához szakképesítés kell, a gyakorlati készségeket pedig felügyelet mellett lehet elsajátítani.')}</p></div>
  </>;
}

function TradeModulePage({id}) {
  const module = tradeModules[id];
  if (!state.trade.opened[id]) {
    state.trade.opened[id] = true;
    save();
  }
  const Lab = labs[id];
  const tier = tradeTiers.find(item => item.modules.includes(id));
  const index = tradeOrder.indexOf(id);
  const previous = tradeOrder[index-1], next = tradeOrder[index+1];
  const status = moduleStatus(id);
  return <>
    <PageHead kicker={`${tradeTitle()} · ${tr(tier.name)} · ${index+1} / ${tradeOrder.length}`} title={tr(module.title)}>{tr(module.summary)}</PageHead>
    <div className="lesson-grid">{module.concepts.map(([concept,title,body]) => {
      const stats = studyStats(concept);
      return <section className="panel concept-panel" key={concept}><span className={'badge '+stats.status}>{tr(studyLabels[stats.status])}</span>
        <h2>{tr(title)}</h2><p>{tr(body)}</p>
        <button className="btn secondary" type="button" data-start-review={concept}>{say('Practice this concept','Fogalom gyakorlása')}</button></section>;
    })}</div>
    <Lab solved={status.lab} />
    <TradeQuiz key={id} module={module} />
    {status.done && <p className="feedback good trade-module-done">{say('Module complete. Nice work!','A modul kész. Szép munka!')}</p>}
    <div className="toolbar">
      {previous && <button type="button" className="btn secondary" data-page={'trade-'+previous}>← {tr(tradeModules[previous].title)}</button>}
      <button type="button" className="btn secondary" data-page="trade">{tradeTitle()}</button>
      {next ? <button type="button" className={status.done ? 'btn' : 'btn secondary'} data-page={'trade-'+next}>{tr(tradeModules[next].title)} →</button> :
        <button type="button" className="btn secondary" data-page="drill">{say('Speed drill','Gyorsasági kör')} →</button>}
    </div>
  </>;
}

function DrillPage() {
  return <>
    <PageHead kicker={tradeTitle()} title={say('Speed drill','Gyorsasági kör')}>{say('How many can you get right in a minute?','Hányat tudsz helyesen megválaszolni egy perc alatt?')}</PageHead>
    <SpeedDrill />
    <div className="toolbar"><button type="button" className="btn secondary" data-page="trade">{tradeTitle()}</button></div>
  </>;
}

function RulesPage() {
  return <>
    <PageHead kicker={tradeTitle()} title={say('Hungarian rules: who may do what','Magyar szabályok: ki mit végezhet')}>{say('The decrees, standards and inspections an electrician in Hungary works under, with links to the sources.','A rendeletek, szabványok és felülvizsgálatok, amelyek szerint Magyarországon a villanyszerelő dolgozik, a források linkjeivel.')}</PageHead>
    <RulesReference />
    <div className="toolbar"><button type="button" className="btn secondary" data-page="trade">{tradeTitle()}</button></div>
  </>;
}

function MockPage() {
  return <>
    <PageHead kicker={tradeTitle()} title={say('Exam mock','Próbavizsga')}>{say('A timed written test that mixes every trade module. See where you stand before the real exam.','Időre menő írásbeli teszt az összes szakmai modulból. Nézd meg, hol tartasz a valódi vizsga előtt.')}</PageHead>
    <MockExam />
    <div className="toolbar"><button type="button" className="btn secondary" data-page="trade">{tradeTitle()}</button></div>
  </>;
}

function TradePage({page}) {
  if (page === 'trade') return <TradeHub />;
  if (page === 'drill') return <DrillPage />;
  if (page === 'mock') return <MockPage />;
  if (page === 'rules') return <RulesPage />;
  return <TradeModulePage key={page} id={page.slice(6)} />;
}

export { TradePage, tradeTitle };
