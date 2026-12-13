import { casebook, exam, labInfo, lessons, questionBank, words } from './data.js';
import { validSkillCheck } from './skills.js';
import { tradeRoutes } from './trade/modules.js';
import { validMock } from './trade/mock.js';
import { cleanBoard } from './workshop/circuit.js';
import { levelModeIds } from './workshop/levels.js';

const reviewIntervals = [1,3,7,14,30];
const storeKey = 'current-school.progress.v1';
const routes = ['home','skills','house','review','concepts','cases',...casebook.map(entry => entry.id), ...lessons.map((_, i) => 'lesson-' + i), 'labs', ...Object.keys(labInfo), 'final', 'reference', ...tradeRoutes];
let storageAvailable = true;
let state = {language:'en', page:'home', scores:{}, drafts:{}, results:{}, evidence:{}, caseProgress:{}, labGoals:{}, skillCheck:{answers:{},done:false,started:false}, reviewSession:null, trade:{xp:0,opened:{},labs:{},quiz:{},best:{},days:[],daily:{},goal:30,mock:null}, house:{mode:'hall',boards:{},solved:{},practice:{},compare:[true,true],ticket:0,diagnoses:{},meterNotes:{},efficient:{},meterTasks:{},hunts:{},calls:{}}};
// Copies what can be trusted from saved progress into state and drops the rest.
function restoreProgress(stored) {
  if (!stored || typeof stored !== 'object') return;
  state.language = stored.language === 'hu' ? 'hu' : 'en';
  state.page = routes.includes(stored.page) ? stored.page : 'home';
  for (const key of ['scores','drafts','results','evidence','caseProgress','labGoals']) {
    if (stored[key] && typeof stored[key] === 'object' && !Array.isArray(stored[key])) state[key] = stored[key];
  }
  state.skillCheck = validSkillCheck(stored.skillCheck) || state.skillCheck;
  if (stored.reviewSession && Array.isArray(stored.reviewSession.queue) && stored.reviewSession.queue.every(id => questionBank.has(id))) {
    state.reviewSession = stored.reviewSession;
  }
  const trade = stored.trade;
  if (trade && typeof trade === 'object') {
    for (const key of ['opened','labs','quiz','best']) {
      if (trade[key] && typeof trade[key] === 'object' && !Array.isArray(trade[key])) state.trade[key] = trade[key];
    }
    if (Number.isFinite(trade.xp) && trade.xp >= 0) state.trade.xp = Math.round(trade.xp);
    if (Array.isArray(trade.days)) state.trade.days = trade.days.filter(day => typeof day === 'string').slice(-60);
    if (trade.daily && typeof trade.daily === 'object' && !Array.isArray(trade.daily)) {
      state.trade.daily = Object.fromEntries(Object.entries(trade.daily)
        .filter(([day,xp]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(xp) && xp >= 0).sort().slice(-60));
    }
    if ([20,30,50,80].includes(trade.goal)) state.trade.goal = trade.goal;
    state.trade.mock = validMock(trade.mock);
  }
  const house = stored.house;
  if (house && typeof house === 'object' && levelModeIds.includes(house.mode) && house.boards && typeof house.boards === 'object' &&
      house.solved && typeof house.solved === 'object') {
    const boards = {};
    for (const [key,board] of Object.entries(house.boards)) {
      const valid = (levelModeIds.includes(key) || /^detective-[0-2]$/.test(key)) && cleanBoard(board);
      if (valid) boards[key] = valid;
    }
    const restored = {...house,boards};
    for (const key of Object.keys(state.house)) {
      const fallback = state.house[key];
      if (fallback && typeof fallback === 'object' && (!restored[key] || typeof restored[key] !== 'object' || Array.isArray(restored[key]) !== Array.isArray(fallback))) {
        restored[key] = fallback;
      }
    }
    if (restored.hallGuide?.board) {
      const guideBoard = cleanBoard(restored.hallGuide.board);
      if (guideBoard) restored.hallGuide.board = guideBoard;
      else restored.hallGuide = {status:'complete'};
    }
    Object.assign(state.house,restored);
  }
  if (!stored.evidence) importQuizEvidence();
}
try {
  const raw = localStorage.getItem(storeKey);
  try {
    restoreProgress(JSON.parse(raw || '{}'));
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    // Keep progress we couldn't read so it can be recovered, instead of letting the next save overwrite it.
    localStorage.setItem(storeKey+'.unreadable',raw);
  }
} catch {
  storageAvailable = false;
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

export { finished, restoreProgress, label, lessonsPassed, number, passed, percent, recordAnswer, save, say, state, storageAvailable, tr };
