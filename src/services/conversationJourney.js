import { JOURNEY_SCENES, LEARNING_GOALS, SCENES_BY_ID } from '../data/conversationJourney.js';
import { recordListeningCheck } from './listeningStudy.js';

const GOAL_KEY = 'viet_journey_goal';
const ROUND_KEY = 'viet_journey_scene_';
const STAGES = ['attempt', 'feedback', 'retry', 'transfer', 'check', 'complete'];
const METHODS = ['spoken', 'typed', 'stuck'];

export function loadJourneyGoal() {
  try {
    return LEARNING_GOALS.find(goal => goal.id === localStorage.getItem(GOAL_KEY))?.id || 'daily';
  } catch { return 'daily'; }
}

export function saveJourneyGoal(id) {
  if (!LEARNING_GOALS.some(goal => goal.id === id)) return false;
  try { localStorage.setItem(GOAL_KEY, id); return true; } catch { return false; }
}

export function emptyJourneyRound() {
  return { stage: 'attempt', method: null, initialMatch: false, previewed: false, independent: false, transferPreviewed: false, updatedAt: 0 };
}

export function normalizeJourneyAnswer(value) {
  return value.normalize('NFC').toLocaleLowerCase('vi')
    .replace(/[.!?…,;:]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function matchJourneyAnswer(scene, value) {
  const answer = normalizeJourneyAnswer(value);
  return Boolean(answer) && [scene.model, ...scene.alternatives].some(option => normalizeJourneyAnswer(option) === answer);
}

function parseJourneyRecord(value) {
  const round = value?.round;
  const review = value?.review;
  return {
    round: STAGES.includes(round?.stage) ? {
      ...emptyJourneyRound(),
      stage: round.stage,
      method: METHODS.includes(round.method) ? round.method : null,
      initialMatch: round.initialMatch === true,
      previewed: round.previewed === true,
      independent: round.independent === true,
      transferPreviewed: round.transferPreviewed === true,
      transfer: round.transfer === true,
      updatedAt: Number.isFinite(round.updatedAt) ? round.updatedAt : 0,
    } : emptyJourneyRound(),
    review: Number.isFinite(review?.due) && Number.isInteger(review.level) && review.level >= 0 && review.level <= 3 ? {
      due: review.due,
      level: review.level,
      earned: review.earned === true,
      attempts: Number.isSafeInteger(review.attempts) ? Math.max(0, review.attempts) : 0,
      independent: review.independent === true,
    } : null,
  };
}

export function loadJourneyRecord(id) {
  try { return parseJourneyRecord(JSON.parse(localStorage.getItem(ROUND_KEY + id))); }
  catch { return parseJourneyRecord(null); }
}

export function saveJourneyRecord(id, record) {
  if (!Object.hasOwn(SCENES_BY_ID, id)) return false;
  try { localStorage.setItem(ROUND_KEY + id, JSON.stringify(record)); return true; } catch { return false; }
}

// The answer itself is never persisted. A review and its completed round are written together.
export function advanceJourney(scene, record, event, now = Date.now()) {
  const { round, review } = record;
  const next = fields => ({ ...record, round: { ...round, ...fields, updatedAt: now } });
  switch (event.type) {
    case 'preview':
      if (round.stage === 'transfer' && !round.transferPreviewed) return next({ transferPreviewed: true });
      return round.stage === 'attempt' && !round.previewed ? next({ previewed: true }) : record;
    case 'attempt':
      if (round.stage !== 'attempt' || !METHODS.includes(event.method)) return record;
      if (event.method === 'typed' && !event.answer?.trim()) return record;
      return next({ stage: 'feedback', method: event.method, initialMatch: event.method === 'typed' && matchJourneyAnswer(scene, event.answer) });
    case 'feedback':
      if (round.stage !== 'feedback') return record;
      return next({ stage: 'retry', independent: round.independent || (!round.previewed && round.method !== 'stuck' && (round.initialMatch || event.independent === true)) });
    case 'show-again':
      return round.stage === 'retry' ? next({ stage: 'feedback' }) : record;
    case 'restate':
      return round.stage === 'retry' ? next({ stage: 'transfer' }) : record;
    case 'transfer':
      return round.stage === 'transfer' ? next({ stage: 'check' }) : record;
    case 'finish': {
      if (round.stage !== 'check') return record;
      const transfer = event.passed === true && !round.transferPreviewed;
      const scheduled = recordListeningCheck({ scene: review }, 'scene', transfer, now).scene;
      return {
        round: { ...round, stage: 'complete', transfer, updatedAt: now },
        review: { ...scheduled, independent: review ? review.independent : round.independent },
      };
    }
    case 'restart':
      return round.stage === 'complete' ? { ...record, round: emptyJourneyRound() } : record;
    default:
      return record;
  }
}

export function loadJourneyPlan(goalId, now = Date.now()) {
  const goal = LEARNING_GOALS.find(item => item.id === goalId) || LEARNING_GOALS[0];
  const scenes = JOURNEY_SCENES.filter(scene => scene.goal === goal.id).map(scene => ({ scene, ...loadJourneyRecord(scene.id) }));
  const due = scenes.filter(item => item.review?.due <= now).sort((a, b) => a.review.due - b.review.due);
  const inProgress = scenes.filter(({ round }) => !['complete', 'attempt'].includes(round.stage))
    .sort((a, b) => b.round.updatedAt - a.round.updatedAt);
  const next = inProgress[0] || due[0] || scenes.find(item => !item.review);
  return {
    goal, scenes, due, next,
    firstTry: scenes.filter(item => item.review?.independent).length,
    transferred: scenes.filter(item => item.review?.earned).length,
    nextKind: inProgress.length ? 'resume' : due.length ? 'review' : next ? 'new' : 'maintain',
  };
}

export function formatJourneyDue(due, now = Date.now()) {
  const delay = due - now;
  if (delay <= 0) return '可複習';
  if (delay < 60 * 60 * 1000) return `約 ${Math.ceil(delay / 60000)} 分鐘後`;
  return new Intl.DateTimeFormat('zh-TW', { month: 'numeric', day: 'numeric' }).format(due);
}
