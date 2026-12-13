import { pair } from '../data.js';
import { save, state } from '../state.js';
import { tradeModules, tradeOrder } from './modules.js';

let refresh = () => {};
function connectTrade(fn) {
  refresh = fn;
}

const levels = [
  [0,pair('Beginner','Kezdő')],[100,pair('Apprentice','Tanonc')],[250,pair('Trainee','Gyakornok')],
  [450,pair('Improver','Haladó')],[700,pair('Journeyman','Szakmunkás-jelölt')],[1000,pair('Exam ready','Vizsgára kész')]
];

function localDay(date = new Date()) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(part => String(part).padStart(2,'0')).join('-');
}
function award(xp) {
  const trade = state.trade;
  trade.xp += Math.max(0,Math.round(xp));
  const day = localDay();
  if (!trade.days.includes(day)) trade.days = [...trade.days,day].slice(-60);
  save();
  refresh();
}
// Records a solved lab once and gives its XP. Returns true the first time.
function solveLab(id,xp = 25) {
  if (state.trade.labs[id]) return false;
  state.trade.labs[id] = true;
  award(xp);
  return true;
}
function recordBest(id,score) {
  if (score <= (state.trade.best[id] || 0)) return false;
  state.trade.best[id] = score;
  save();
  return true;
}
function levelInfo(xp = state.trade.xp) {
  let index = 0;
  levels.forEach(([min],i) => { if (xp >= min) index = i; });
  const [min,name] = levels[index];
  const next = levels[index+1];
  return {index,name,min,next:next ? next[0] : null,nextName:next ? next[1] : null};
}
// Consecutive practice days ending today or yesterday.
function streak(days = state.trade.days,now = new Date()) {
  const set = new Set(days);
  const cursor = new Date(now);
  if (!set.has(localDay(cursor))) cursor.setDate(cursor.getDate()-1);
  let count = 0;
  while (set.has(localDay(cursor))) {
    count++;
    cursor.setDate(cursor.getDate()-1);
  }
  return count;
}
// A module's quiz counts as passed with three quarters of its questions right: 6 of 8.
const quizPassMark = total => Math.ceil(total*0.75);
function moduleStatus(id) {
  const right = state.trade.quiz[id] || [];
  const total = tradeModules[id].questions.length;
  const lab = Boolean(state.trade.labs[id]);
  const quiz = right.length >= quizPassMark(total);
  return {lab,quiz,right:right.length,total,pass:quizPassMark(total),done:lab && quiz};
}
function tradePercent() {
  const done = tradeOrder.filter(id => moduleStatus(id).done).length;
  return Math.round(100*done/tradeOrder.length);
}

export { award, connectTrade, levelInfo, levels, localDay, moduleStatus, quizPassMark, recordBest, refresh, solveLab, streak, tradePercent };
