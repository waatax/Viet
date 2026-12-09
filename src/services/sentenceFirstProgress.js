import { CORE_SENTENCES, DAILY_SENTENCES, SENTENCE_BY_ID } from '../data/sentenceFirst.js';
import { SENTENCE_DIALOGUES } from '../data/sentenceFirstDialogues.js';
import { MASTERED_INTERVAL, schedule } from './flashcardScheduler.js';
import { normalizeJourneyAnswer } from './conversationJourney.js';

export const SENTENCE_STORAGE = 'viet_sentence_first_v1';
export const PLAN_MINUTES = [5, 10, 15, 30, 60];
export const SKILLS = {
  read: '閱讀理解', recall: '中文轉越語', listen: '聽力理解', speak: '口說表達', apply: '句型應用',
};
const capped = (n, limit) => Math.min(Math.max(0, Math.round(Number(n) || 0)), limit);
export const emptySentenceProgress = () => ({
  version: 1, cards: {}, favorites: {}, days: {}, scenes: {}, minutes: 10,
});

export function localDateKey(timestamp) {
  const date = new Date(timestamp);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function loadSentenceProgress(storage) {
  try {
    const raw = JSON.parse((storage ?? globalThis.localStorage).getItem(SENTENCE_STORAGE));
    if (raw?.version === 1) {
      const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
      return {
        version: 1, cards: object(raw.cards), favorites: object(raw.favorites), days: object(raw.days),
        scenes: object(raw.scenes), minutes: PLAN_MINUTES.includes(raw.minutes) ? raw.minutes : 10,
      };
    }
  } catch { /* Storage may be blocked. */ }
  return emptySentenceProgress();
}

export function sentenceMatches(answer, variants) {
  const normalize = input => normalizeJourneyAnswer(input).replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '').trim();
  const value = normalize(answer);
  return Boolean(value) && variants.filter(Boolean).some(variant => normalize(variant) === value);
}

export function recordSentenceProgress(state, event, now = Date.now()) {
  if (event.type === 'minutes' && PLAN_MINUTES.includes(event.value)) return { ...state, minutes: event.value };
  if (event.type === 'favorite' && SENTENCE_BY_ID[event.id]?.category) {
    const favorites = { ...state.favorites };
    if (favorites[event.id]) delete favorites[event.id];
    else favorites[event.id] = true;
    return { ...state, favorites };
  }
  if (event.type === 'scene' && SENTENCE_DIALOGUES.some(scene => scene.id === event.id)) {
    return { ...state, scenes: { ...state.scenes, [event.id]: (state.scenes[event.id] || 0) + 1 } };
  }
  if (!Object.hasOwn(SENTENCE_BY_ID, event.id) || !Object.hasOwn(SKILLS, event.skill)) return state;
  const { id, skill, correct = null } = event;
  const card = state.cards[id] || {};
  const previous = card[skill] || {};
  // An assisted practice attempt counts toward time and experience. It cannot advance the schedule.
  const checked = typeof correct === 'boolean';
  const quality = [3, 4, 5].includes(event.quality) ? event.quality : correct ? 4 : 0;
  const shouldSchedule = checked && (quality === 0 || !previous.dueDate || previous.dueDate <= now);
  const assessed = shouldSchedule ? schedule(previous, quality, now) : previous;
  const stats = {
    ...assessed,
    attempts: (previous.attempts || 0) + 1,
    checked: (previous.checked || 0) + Number(checked),
    correct: (previous.correct || 0) + Number(correct === true),
    lastCorrect: checked ? correct : previous.lastCorrect,
  };
  const date = localDateKey(now);
  const day = state.days[date] || { attempts: 0, checked: 0, correct: 0, seconds: 0, xp: 0 };
  return {
    ...state,
    cards: { ...state.cards, [id]: { ...card, [skill]: stats } },
    days: { ...state.days, [date]: {
      attempts: day.attempts + 1,
      checked: day.checked + Number(checked),
      correct: day.correct + Number(correct === true),
      seconds: day.seconds + capped(event.seconds, 180),
      xp: day.xp + (correct === true ? 3 : 1),
    } },
  };
}

export function isSentenceComplete(card) {
  return Object.values(card || {}).some(stats => stats.correct > 0);
}

export function isSentenceMastered(card) {
  return ['read', 'recall'].every(skill => card?.[skill]?.interval >= MASTERED_INTERVAL);
}

function scheduledSentenceReviews(state) {
  return Object.entries(state.cards).flatMap(([id, card]) => Object.entries(card || {})
    .filter(([skill, stats]) => Object.hasOwn(SKILLS, skill) && stats?.reviews && Object.hasOwn(SENTENCE_BY_ID, id))
    .map(([skill, stats]) => ({ id, skill, dueDate: stats.dueDate, missed: stats.lastCorrect === false })))
    .sort((a, b) => Number(b.missed) - Number(a.missed) || a.dueDate - b.dueDate);
}

export function dueSentenceReviews(state, now = Date.now()) {
  return scheduledSentenceReviews(state).filter(item => item.dueDate <= now);
}

const modesBySkill = { read: 'flash', recall: 'type', listen: 'listen', speak: 'speak', apply: 'arrange' };
const dailyOrder = [...DAILY_SENTENCES].sort((a, b) => Number(Boolean(a.coreId)) - Number(Boolean(b.coreId)) || a.level - b.level || a.order - b.order);
const allAssigned = [...CORE_SENTENCES, ...dailyOrder];

function dateRange(count, now) {
  const date = new Date(now);
  date.setHours(12, 0, 0, 0);
  return Array.from({ length: count }, (_, index) => {
    const copy = new Date(date);
    copy.setDate(date.getDate() - index);
    return localDateKey(copy);
  });
}

export function makeSentencePlan(state, now = Date.now()) {
  const budget = [4, 7, 10, 18, 32][PLAN_MINUTES.indexOf(state.minutes)] || 7;
  const due = dueSentenceReviews(state, now);
  const tasks = due.slice(0, budget).map(item => ({ ...item, mode: modesBySkill[item.skill], kind: 'due' }));
  if (tasks.length === budget) return tasks;

  const days = dateRange(7, now).map(date => state.days[date]).filter(Boolean);
  const checks = days.reduce((sum, day) => sum + day.checked, 0);
  const accuracy = checks ? days.reduce((sum, day) => sum + day.correct, 0) / checks : 0.75;
  const quota = Math.max(1, Math.round(budget * (accuracy < 0.6 ? 0.16 : accuracy >= 0.85 ? 0.4 : 0.28)));
  // Complete the core before advancing to the remainder of the daily curriculum.
  const unfinishedCore = CORE_SENTENCES.filter(item => !isSentenceComplete(state.cards[item.id]));
  const newItems = (unfinishedCore.length ? unfinishedCore : dailyOrder.filter(item => !isSentenceComplete(state.cards[item.id]))).slice(0, quota);
  const chosen = new Set(tasks.map(task => task.id + ':' + task.skill));
  const add = task => {
    const key = task.id + ':' + task.skill;
    if (tasks.length < budget && !chosen.has(key)) {
      tasks.push(task);
      chosen.add(key);
    }
  };
  newItems.forEach(item => add({ id: item.id, skill: 'recall', mode: 'learn', kind: 'new' }));
  const seen = allAssigned.filter(item => state.cards[item.id] && isSentenceComplete(state.cards[item.id]));
  const recent = [...newItems, ...seen.slice(-Math.max(budget, 4)).reverse()];
  const practiceModes = ['listen', 'speak', 'apply', 'read'];
  const dialogTurns = SENTENCE_DIALOGUES.flatMap(scene => scene.turns);
  if (budget > 4 && (seen.length || newItems.length)) {
    const turn = dialogTurns.find(item => recent.some(sentence => sentence.id === item.dailyId))
      || dialogTurns.find(item => item.dailyId === 'DAILY-005');
    add({ id: turn.dailyId, skill: 'recall', mode: 'context', turn, kind: 'use' });
  }
  practiceModes.forEach((skill, offset) => {
    if (recent.length) add({ id: recent[offset % recent.length].id, skill, mode: modesBySkill[skill], kind: 'practice' });
  });
  for (const item of recent) {
    for (const skill of practiceModes) add({ id: item.id, skill, mode: modesBySkill[skill], kind: 'practice' });
    if (!chosen.has(item.id + ':recall')) {
      const recall = state.cards[item.id]?.recall;
      if (!recall?.dueDate || recall.dueDate <= now) add({ id: item.id, skill: 'recall', mode: 'type', kind: 'practice' });
    }
  }
  return tasks;
}

export function sentenceDashboard(state, now = Date.now()) {
  const counts = progress => ({
    total: progress.length,
    complete: progress.filter(item => isSentenceComplete(state.cards[item.id])).length,
    mastered: progress.filter(item => isSentenceMastered(state.cards[item.id])).length,
  });
  const trend = dateRange(30, now).reverse().map(date => ({ date, ...state.days[date] }));
  const skills = Object.fromEntries(Object.keys(SKILLS).map(skill => {
    const stats = Object.values(state.cards).map(card => card?.[skill]).filter(Boolean);
    return [skill, stats.reduce((total, item) => ({
      attempts: total.attempts + item.attempts,
      checked: total.checked + item.checked,
      correct: total.correct + item.correct,
    }), { attempts: 0, checked: 0, correct: 0 })];
  }));
  const days = Object.values(state.days);
  const xp = days.reduce((sum, day) => sum + day.xp, 0);
  let streak = 0;
  const start = state.days[localDateKey(now)] ? 0 : 1;
  for (const date of dateRange(days.length + 1, now).slice(start)) {
    if (!state.days[date]) break;
    streak += 1;
  }
  return {
    core: counts(CORE_SENTENCES), daily: counts(DAILY_SENTENCES),
    categories: Object.fromEntries([...new Set(DAILY_SENTENCES.map(item => item.category))].map(category =>
      [category, counts(DAILY_SENTENCES.filter(item => item.category === category))])),
    due: dueSentenceReviews(state, now), mistakes: scheduledSentenceReviews(state).filter(item => item.missed),
    trend, skills, xp, level: 1 + Math.floor(xp / 40), streak,
    seconds: days.reduce((sum, day) => sum + day.seconds, 0),
    best: Math.max(0, ...days.map(day => day.attempts)),
  };
}
