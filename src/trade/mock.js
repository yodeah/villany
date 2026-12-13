import { questionBank } from '../data.js';
import { parseNumber, shuffle } from './calc.js';
import { tradeOrder } from './modules.js';

// The exam mock: a timed, mixed test across every trade module. Kept free of React so it can be tested.
const mockSize = 20;
const mockMinutes = 30;
// A practice target for this mock, not the official exam rule.
const mockPass = 0.7;

const tradeItems = () => [...questionBank.values()].filter(item => item.module);

// Deals from each module's shuffled pile in turn, so every module appears before any appears twice.
function buildMock(random = Math.random,size = mockSize) {
  const items = tradeItems();
  const piles = shuffle(tradeOrder,random).map(id => shuffle(items.filter(item => item.module === id),random));
  const picked = [];
  while (picked.length < size && piles.some(pile => pile.length)) {
    for (const pile of piles) if (pile.length && picked.length < size) picked.push(pile.pop().id);
  }
  return shuffle(picked,random);
}

function answered(response) {
  return response !== undefined && response !== null && String(response).trim() !== '';
}

// A choice question takes the chosen option index; a numeric one takes the typed text.
function isCorrect(item,response) {
  if (!answered(response)) return false;
  if (item.numeric) {
    const value = parseNumber(response);
    return Number.isFinite(value) && Math.abs(value-item.numeric.answer) <= (item.numeric.tolerance || 0) + 1e-9;
  }
  return response === item.answer;
}

function scoreMock(ids,answers = {}) {
  const byModule = {};
  let right = 0;
  for (const id of ids) {
    const item = questionBank.get(id);
    const correct = isCorrect(item,answers[id]);
    const entry = byModule[item.module] ||= {right:0,total:0};
    entry.total++;
    entry.right += Number(correct);
    right += Number(correct);
  }
  const total = ids.length;
  const weak = tradeOrder.filter(id => byModule[id] && byModule[id].right/byModule[id].total < mockPass);
  return {right,total,percent:total ? Math.round(100*right/total) : 0,passed:total > 0 && right/total >= mockPass,byModule,weak};
}

// Saved mocks are only trusted if every question still exists.
function validMock(mock) {
  if (!mock || typeof mock !== 'object' || !Array.isArray(mock.ids) || !mock.ids.length) return null;
  if (!mock.ids.every(id => questionBank.get(id)?.module) || !Number.isFinite(mock.started)) return null;
  const answers = mock.answers && typeof mock.answers === 'object' && !Array.isArray(mock.answers) ? mock.answers : {};
  return {ids:mock.ids,answers,started:mock.started,index:Number.isInteger(mock.index) ? Math.min(Math.max(0,mock.index),mock.ids.length-1) : 0,
    finished:Number.isFinite(mock.finished) ? mock.finished : null};
}

export { answered, buildMock, isCorrect, mockMinutes, mockPass, mockSize, scoreMock, validMock };
