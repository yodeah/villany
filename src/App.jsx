import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './workshop/styles.css';

import { casebook, exam, labInfo, lessons } from './data.js';
import { Markup } from './Markup.jsx';
import { checkLab, finalPage, home, labPage, labState, labsPage, lessonPage, referencePage, updateLab } from './pages.js';
import { ReviewPage, activeExercise, casePage, caseTitle, casesPage, conceptPage, conceptTitle, flagCircuitReview, pendingCount, respond, reviewTitle, startReview } from './review.jsx';
import { SkillCheckPage, skillTitle } from './skills.jsx';
import { label, lessonsPassed, passed, percent, recordAnswer, save, say, state, storageAvailable, tr } from './state.js';
import { connectWorkshopView, observeHouse } from './workshop/controller.js';
import { houseTitle, prepareHouse } from './workshop/model.js';
import { Workshop } from './workshop/views.jsx';
import { tradeModules, tradeOrder } from './trade/modules.js';
import { TradePage, tradeTitle } from './trade/pages.jsx';
import { connectTrade, levelInfo, moduleStatus } from './trade/progress.js';

const root = createRoot(document.getElementById('app'));
let menuOpen = false;
let screen, main, rail;

function NavButton({page,title,icon}) {
  const active = state.page === page || (page === 'trade' && state.page === 'drill') || (page === 'labs' && Object.hasOwn(labInfo,state.page)) ||
    (page === 'cases' && casebook.some(entry => entry.id === state.page));
  const pending = page === 'review' ? pendingCount() : 0;
  return <button type="button" className="nav-btn" data-page={page} aria-current={active ? 'page' : undefined}>
    <span className="nav-icon" aria-hidden="true">{icon}</span><span>{title}</span>
    {(passed(page) || (page.startsWith('trade-') && moduleStatus(page.slice(6)).done)) && <span className="nav-done" aria-label={label('passed')}>✓</span>}
    {pending > 0 && <span className="nav-count" aria-label={say('Questions ready to revisit','Ismétlésre váró kérdések')+' '+pending}>{pending}</span>}
  </button>;
}

function CourseNav() {
  const practice = [
    ['skills',skillTitle(),'◎'],['review',reviewTitle(),'↻'],['concepts',conceptTitle(),'◫'],['house',houseTitle(),'⌂'],['cases',caseTitle(),'◈'],
    ['labs',label('labs'),'Ω'],['final',label('assessment'),'✓'],['reference',label('refs'),'≡']
  ];
  const progress = percent();
  return <aside className={menuOpen ? 'rail expanded' : 'rail'} id="rail">
    <button type="button" className="mobile-nav" data-menu="" aria-expanded={menuOpen} aria-controls="rail-links">
      <span>{label('mobile')}</span><span>{progress}% · {menuOpen ? '−' : '+'}</span>
    </button>
    <nav className="rail-group" id="rail-links" aria-label={label('course')}>
      <div className="nav-heading">{label('course')}</div>
      <NavButton page="home" title={label('overview')} icon="⌂" />
      {lessons.map((lesson,i) => <NavButton key={i} page={'lesson-'+i} title={tr(lesson.title)} icon={String(i+1).padStart(2,'0')} />)}
    </nav>
    <nav className="rail-group" aria-label={label('practice')}>
      <div className="nav-heading">{label('practice')}</div>
      {practice.map(([page,title,icon]) => <NavButton key={page} page={page} title={title} icon={icon} />)}
    </nav>
    <nav className="rail-group" aria-label={tradeTitle()}>
      <div className="nav-heading">{tradeTitle()}</div>
      <NavButton page="trade" title={say('Hub · XP and games','Központ · XP és játékok')} icon="⚡" />
      <NavButton page="mock" title={say('Exam mock','Próbavizsga')} icon="⏱" />
      <NavButton page="rules" title={say('Rules and who may do what','Szabályok, ki mit végezhet')} icon="§" />
      {tradeOrder.map(id => <NavButton key={id} page={'trade-'+id} title={tr(tradeModules[id].title)} icon={tradeModules[id].icon} />)}
    </nav>
    <div className="progress-box">
      <div className="progress-line"><span>{label('progress')}</span><span>{progress}%</span></div>
      <div className="track" role="progressbar" aria-label={label('progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
        <div className="fill" style={{width:progress+'%'}} />
      </div>
      <p>{say(`${lessonsPassed()} of ${lessons.length} lessons passed`,`${lessonsPassed()} / ${lessons.length} lecke teljesítve`)}</p>
      <p>{say(`Trade track: ${state.trade.xp} XP · ${tr(levelInfo().name)}`,`Szakmai képzés: ${state.trade.xp} XP · ${tr(levelInfo().name)}`)}</p>
      <p className={storageAvailable ? undefined : 'save-warning'}>{label(storageAvailable ? 'storage' : 'storageError')}</p>
    </div>
  </aside>;
}

function CoursePage({page}) {
  if (page === 'house') return <Workshop />;
  if (page === 'review') return <ReviewPage />;
  if (page === 'skills') return <SkillCheckPage refresh={refreshSkills} />;
  if (page === 'trade' || page === 'drill' || page === 'mock' || page === 'rules' || page.startsWith('trade-')) return <TradePage page={page} />;
  const caseEntry = casebook.find(entry => entry.id === page);
  const pages = {home,labs:labsPage,concepts:conceptPage,cases:casesPage,final:finalPage,reference:referencePage};
  const html = page.startsWith('lesson-') ? lessonPage(Number(page.slice(7))) : caseEntry ? casePage(caseEntry) :
    Object.hasOwn(pages,page) ? pages[page]() : labPage(page);
  return <Markup key={page} html={html} />;
}

function CourseApp() {
  return <>
    <a href="#content" className="skip" id="skip">{label('skip')}</a>
    <header className="top"><div className="top-inner">
      <button className="brand" type="button" data-page="home"><i aria-hidden="true">ϟ</i><span>Current School</span></button>
      <button className="lang" id="language" type="button" lang={say('hu','en')} aria-label={say('Váltás magyar nyelvre','Switch to English')}>
        {say('Magyar','English')}
      </button>
    </div></header>
    <div className="shell">
      <CourseNav />
      <main id="content" tabIndex={-1}>
        <div className="main-inner" id="screen"><CoursePage page={state.page} /></div>
        <span className="sr-only" id="house-announcer" role="status" />
      </main>
    </div>
  </>;
}

function render() {
  document.documentElement.lang = state.language;
  document.title = 'Current School · ' + say('Home electricity','Háztartási villamosság');
  if (state.page === 'house') prepareHouse();
  flushSync(() => root.render(<CourseApp />));
  screen = document.getElementById('screen');
  main = document.getElementById('content');
  rail = document.getElementById('rail');
  if (Object.hasOwn(labInfo,state.page)) updateLab();
  observeHouse();
}

function go(page) {
  state.page = page;
  menuOpen = false;
  save();
  render();
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}
document.addEventListener('click',event => {
  const target = event.target.closest('button');
  if (!target) return;
  if (target.dataset.page) go(target.dataset.page);
  else if ('checkLab' in target.dataset) checkLab();
  else if ('startReview' in target.dataset) {
    startReview(target.dataset.startReview,target.dataset.reviewFirst);
    go('review');
  }
  else if ('hint' in target.dataset) {
    activeExercise().progress.hint = true;
    renderExercise('practice-hint');
  } else if ('unsure' in target.dataset) answerExercise(-1);
  else if ('advance' in target.dataset) {
    const {progress,item} = activeExercise();
    if (!item || progress.answer === null) return;
    progress.index++;
    progress.selection = null;
    progress.answer = null;
    progress.hint = false;
    renderExercise('practice-question');
  } else if ('restartCase' in target.dataset) {
    delete state.caseProgress[state.page];
    render();
    save();
    document.getElementById('practice-question').focus();
  }
  else if (target.id === 'language') {
    state.language = state.language === 'en' ? 'hu' : 'en';
    save();
    render();
  } else if ('menu' in target.dataset) {
    menuOpen = !menuOpen;
    render();
    rail.querySelector('[data-menu]').focus();
  } else if (target.dataset.retry) {
    delete state.results[target.dataset.retry];
    delete state.drafts[target.dataset.retry];
    save();
    render();
    screen.querySelector('form input').focus();
  }
});
document.addEventListener('input',event => {
  const input = event.target;
  const quizKey = input.form?.dataset.quiz;
  if (quizKey) {
    state.drafts[quizKey] ||= [];
    state.drafts[quizKey][Number(input.name.slice(1))] = Number(input.value);
    const previouslyAvailable = storageAvailable;
    save();
    if (previouslyAvailable !== storageAvailable) render();
  } else if (input.form && 'exercise' in input.form.dataset) {
    activeExercise().progress.selection = input.type === 'text' ? input.value : Number(input.value);
    save();
  } else if (input.dataset.lab) {
    const key = input.dataset.lab;
    labState[key] = input.type === 'range' ? Number(input.value) : key === 'parallel' ? input.value === 'true' : input.checked;
    updateLab();
  } else if ('device' in input.dataset) {
    labState.devices[Number(input.dataset.device)] = input.checked;
    updateLab();
  }
});
document.addEventListener('submit',event => {
  if ('exercise' in event.target.dataset) {
    event.preventDefault();
    const answer = new FormData(event.target).get('answer');
    if (answer !== null) answerExercise(activeExercise().item?.numeric ? answer : Number(answer));
    return;
  }
  const key = event.target.dataset.quiz;
  if (!key) return;
  event.preventDefault();
  const items = key === 'final' ? exam : lessons[Number(key.slice(7))].questions;
  const submitted = new FormData(event.target);
  const answers = items.map((_,i) => submitted.get('q'+i));
  if (answers.some(answer => answer === null)) return;
  answers.forEach((answer,i) => { answers[i] = Number(answer); recordAnswer(items[i],answers[i] === items[i].answer); });
  const score = items.filter((q,i) => q.answer === answers[i]).length;
  state.drafts[key] = answers;
  state.results[key] = answers;
  items.forEach((item,i) => { if (item.answer !== answers[i]) flagCircuitReview(item.concept); });
  state.scores[key] = Math.max(state.scores[key] || 0,score);
  save();
  render();
  document.getElementById('quiz-result').focus();
});

function refreshSkills(focusId) {
  save();
  render();
  const target = document.getElementById(focusId) || main;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'nearest'});
}

function renderExercise(focusId) {
  save();
  render();
  (document.getElementById(focusId) || main).focus();
}

function answerExercise(answer) {
  if (respond(answer)) renderExercise('practice-feedback');
}

connectWorkshopView(render);
connectTrade(() => render());
render();
