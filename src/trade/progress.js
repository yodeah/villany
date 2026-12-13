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
  trade.daily = addDaily(trade.daily,day,xp);
  save();
  refresh();
}
// XP earned per local day, keeping the last 60 days that have any.
function addDaily(daily,day,xp) {
  const next = {...daily,[day]:(daily[day] || 0)+Math.max(0,Math.round(xp))};
  return Object.fromEntries(Object.entries(next).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).slice(-60));
}
const dailyGoals = [20,30,50,80];
// The last seven days, oldest first, each with its date and the XP earned.
function weekXp(daily = state.trade.daily,now = new Date()) {
  return Array.from({length:7},(_,i) => {
    const date = new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i);
    const day = localDay(date);
    return {day,date,xp:daily[day] || 0};
  });
}
function todayXp(daily = state.trade.daily,now = new Date()) {
  return daily[localDay(now)] || 0;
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
function tierDone(tier) {
  return tier.modules.every(id => moduleStatus(id).done);
}
function tradePercent() {
  const done = tradeOrder.filter(id => moduleStatus(id).done).length;
  return Math.round(100*done/tradeOrder.length);
}

export { addDaily, award, dailyGoals, tierDone, todayXp, weekXp, connectTrade, levelInfo, levels, localDay, moduleStatus, quizPassMark, recordBest, refresh, solveLab, streak, tradePercent };
