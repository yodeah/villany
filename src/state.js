import { casebook, exam, labInfo, lessons, questionBank, words } from './data.js';
import { validSkillCheck } from './skills.js';
import { levelModeIds } from './workshop/levels.js';

const reviewIntervals = [1,3,7,14,30];
const storeKey = 'current-school.progress.v1';
const routes = ['home','skills','house','review','concepts','cases',...casebook.map(entry => entry.id), ...lessons.map((_, i) => 'lesson-' + i), 'labs', ...Object.keys(labInfo), 'final', 'reference'];
let storageAvailable = true;
let state = {language:'en', page:'home', scores:{}, drafts:{}, results:{}, evidence:{}, caseProgress:{}, labGoals:{}, skillCheck:{answers:{},done:false,started:false}, reviewSession:null, house:{mode:'hall',boards:{},solved:{},practice:{},compare:[true,true],ticket:0,diagnoses:{},meterNotes:{},efficient:{},meterTasks:{},hunts:{},calls:{}}};
try {
  const stored = JSON.parse(localStorage.getItem(storeKey) || '{}') || {};
  state.language = stored.language === 'hu' ? 'hu' : 'en';
  state.page = routes.includes(stored.page) ? stored.page : 'home';
  for (const key of ['scores','drafts','results','evidence','caseProgress','labGoals']) {
    if (stored[key] && typeof stored[key] === 'object') state[key] = stored[key];
  }
  state.skillCheck = validSkillCheck(stored.skillCheck) || state.skillCheck;
  if (stored.reviewSession && Array.isArray(stored.reviewSession.queue) && stored.reviewSession.queue.every(id => questionBank.has(id))) {
    state.reviewSession = stored.reviewSession;
  }
  if (stored.house && levelModeIds.includes(stored.house.mode) && stored.house.boards && stored.house.solved) {
    Object.assign(state.house,stored.house);
  }
  if (!stored.evidence) importQuizEvidence();
} catch (error) {
  if (!(error instanceof SyntaxError)) storageAvailable = false;
}
function save() {
  try { localStorage.setItem(storeKey, JSON.stringify(state)); storageAvailable = true; }
  catch { storageAvailable = false; }
}
save();
const tr = value => value[state.language];
const label = key => tr(words[key]);
const say = (en, hu) => state.language === 'en' ? en : hu;
const number = (value, digits = 0) => new Intl.NumberFormat(state.language, {maximumFractionDigits:digits}).format(value);
const lessonsPassed = () => lessons.filter((_, i) => passed('lesson-' + i)).length;
const passed = key => state.scores[key] === (key === 'final' ? exam.length : 3);
const finished = () => lessonsPassed() === lessons.length && passed('final');
const percent = () => Math.round(100 * (lessonsPassed() + Number(passed('final'))) / (lessons.length + 1));

function importQuizEvidence() {
  for (const item of questionBank.values()) {
    const [key,index] = item.id.split(':');
    if (key !== 'final' && !key.startsWith('lesson-')) continue;
    const answer = state.results[key]?.[index];
    if (Number.isInteger(answer) && answer >= 0 && answer < item.options.en.length) {
      recordAnswer(item, answer === item.answer);
    } else if (state.scores[key] === (key === 'final' ? exam.length : 3)) {
      recordAnswer(item,true);
    }
  }
}
function recordAnswer(item, correct, assisted = false, now = Date.now()) {
  const previous = state.evidence[item.id];
  const recalled = correct && !assisted;
  const retainDate = recalled && previous && !previous.needs && previous.due > now;
  const streak = !recalled ? 0 : retainDate ? previous.streak : Math.min((previous?.streak || 0) + 1, reviewIntervals.length);
  state.evidence[item.id] = {
    attempts:(previous?.attempts || 0) + 1,
    recalled,
    needs:!recalled,
    streak,
    due:retainDate ? previous.due : recalled ? now + reviewIntervals[streak-1] * 86400000 : now
  };
}

export { finished, label, lessonsPassed, number, passed, percent, recordAnswer, save, say, state, storageAvailable, tr };
