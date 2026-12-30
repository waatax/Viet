// Lightweight read-only cross-site progress aggregator & unified daily review queue.
// Covers all 8 review/progress engines without importing heavy lesson/vocab data arrays.

import { MODULE_IDS } from '../config/navigation.js';
import { JOURNEY_SCENES } from '../data/conversationJourney.js';
import { loadJourneyRecord } from './conversationJourney.js';
import { loadMastery, masteryOverview } from './masteryEngine.js';

export const MODULE_STUDY_KEY = 'viet_module_study_v1';
const SENTENCE_STORAGE_KEY = 'viet_sentence_first_v1';
const FLASHCARD_SRS_KEY = 'viet_srs_flashcards';
const LISTENING_STUDY_KEY = 'viet_listening_study_v1';
const QUEST_STORAGE_KEY = 'viet_quest_progress_v2';
const BOOKMARKS_KEY = 'viet_global_bookmarks';
const SENTENCE_SKILLS = new Set(['read', 'recall', 'listen', 'speak', 'apply']);
const TOTAL_SENTENCES = 330;
const TOTAL_LISTENING = 48;
const TOTAL_QUEST_NODES = 32;
const TOTAL_KNOWLEDGE_POINTS = 200;

function safeGet(storage, key) {
  try {
    return (storage ?? globalThis.localStorage)?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function loadModuleStudyLog(storage) {
  try {
    const raw = JSON.parse(safeGet(storage, MODULE_STUDY_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  } catch { /* Storage unavailable. */ }
  return {};
}

export function markModuleStudied(moduleId, now = Date.now(), storage) {
  if (!moduleId) return loadModuleStudyLog(storage);
  const current = loadModuleStudyLog(storage);
  const prev = current[moduleId] || { count: 0, lastAt: 0 };
  const next = {
    ...current,
    [moduleId]: { count: (Number(prev.count) || 0) + 1, lastAt: now },
  };
  try {
    (storage ?? globalThis.localStorage)?.setItem(MODULE_STUDY_KEY, JSON.stringify(next));
  } catch { /* Private browsing fallback. */ }
  return next;
}

function readSentenceSummary(storage, now) {
  try {
    const raw = JSON.parse(safeGet(storage, SENTENCE_STORAGE_KEY));
    if (raw?.version !== 1 || !raw.cards || typeof raw.cards !== 'object') {
      return { done: 0, due: 0, total: TOTAL_SENTENCES };
    }
    let done = 0;
    let due = 0;
    for (const card of Object.values(raw.cards)) {
      if (!card || typeof card !== 'object') continue;
      let completed = false;
      for (const [skill, stats] of Object.entries(card)) {
        if (!SENTENCE_SKILLS.has(skill) || !stats || typeof stats !== 'object') continue;
        if (stats.correct > 0) completed = true;
        if (stats.reviews > 0 && Number.isFinite(stats.dueDate) && stats.dueDate <= now) due += 1;
      }
      if (completed) done += 1;
    }
    return { done, due, total: TOTAL_SENTENCES };
  } catch {
    return { done: 0, due: 0, total: TOTAL_SENTENCES };
  }
}

function readFlashcardSummary(storage, now) {
  try {
    const raw = JSON.parse(safeGet(storage, FLASHCARD_SRS_KEY));
    if (!raw || typeof raw !== 'object') return { reviewed: 0, due: 0, mastered: 0 };
    const entries = Object.values(raw).filter(card => card && typeof card === 'object');
    const reviewed = entries.filter(card => (card.reviews || 0) > 0).length;
    const due = entries.filter(card => card.dueDate && card.dueDate <= now).length;
    const mastered = entries.filter(card => (card.interval || 0) >= 14).length;
    return { reviewed, due, mastered };
  } catch {
    return { reviewed: 0, due: 0, mastered: 0 };
  }
}

function readListeningSummary(storage, now) {
  try {
    const raw = JSON.parse(safeGet(storage, LISTENING_STUDY_KEY));
    if (!raw || typeof raw !== 'object') return { completed: 0, due: 0, total: TOTAL_LISTENING };
    const entries = Object.entries(raw).filter(([, rec]) => rec && typeof rec === 'object');
    const completed = entries.filter(([, rec]) => rec.earned || rec.correct).length;
    const due = entries.filter(([, rec]) => Number.isFinite(rec.due) && rec.due <= now).length;
    return { completed, due, total: TOTAL_LISTENING };
  } catch {
    return { completed: 0, due: 0, total: TOTAL_LISTENING };
  }
}

function readQuestSummary(storage, now) {
  try {
    const raw = JSON.parse(safeGet(storage, QUEST_STORAGE_KEY));
    if (!raw || typeof raw !== 'object') return { doneNodes: 0, dueMistakes: 0, total: TOTAL_QUEST_NODES };
    const doneNodes = Object.values(raw.nodes || {}).filter(node => node?.done).length;
    const dueMistakes = Object.values(raw.mistakesBank || {})
      .filter(rec => rec?.q && (!rec.dueAt || rec.dueAt <= now)).length;
    return { doneNodes, dueMistakes, total: TOTAL_QUEST_NODES };
  } catch {
    return { doneNodes: 0, dueMistakes: 0, total: TOTAL_QUEST_NODES };
  }
}

function readKnowledgeSummary(storage, now) {
  let masteredPoints = 0;
  let dueBridges = 0;
  let firstDueModule = null;
  for (const id of MODULE_IDS) {
    try {
      const pts = JSON.parse(safeGet(storage, `viet_kp_mastered_v1_${id}`));
      if (Array.isArray(pts)) masteredPoints += Math.min(10, new Set(pts).size);
    } catch { /* ignore */ }
    try {
      const bridge = JSON.parse(safeGet(storage, `viet_bridge_v1_${id}`));
      if (bridge && Number.isFinite(bridge.due) && bridge.due > 0 && bridge.due <= now) {
        dueBridges += 1;
        if (!firstDueModule) firstDueModule = id;
      }
    } catch { /* ignore */ }
  }
  return { masteredPoints, totalPoints: TOTAL_KNOWLEDGE_POINTS, dueBridges, firstDueModule };
}

function readBookmarkCount(storage) {
  try {
    const raw = JSON.parse(safeGet(storage, BOOKMARKS_KEY));
    return Array.isArray(raw) ? raw.length : 0;
  } catch {
    return 0;
  }
}

/**
 * Aggregates live progress & due reviews across all 8 learning engines on the site.
 */
export function collectSiteLearningState(now = Date.now(), storage) {
  const masteryState = loadMastery(storage);
  const mastery = masteryOverview(masteryState, now);

  let journeyDone = 0;
  let journeyDue = 0;
  let firstDueScene = null;
  for (const scene of JOURNEY_SCENES) {
    const rec = loadJourneyRecord(scene.id);
    if (rec?.review?.earned) journeyDone += 1;
    if (rec?.review?.due && rec.review.due <= now) {
      journeyDue += 1;
      if (!firstDueScene) firstDueScene = scene;
    }
  }

  const sentences = readSentenceSummary(storage, now);
  const listening = readListeningSummary(storage, now);
  const flashcards = readFlashcardSummary(storage, now);
  const quest = readQuestSummary(storage, now);
  const knowledge = readKnowledgeSummary(storage, now);
  const bookmarkCount = readBookmarkCount(storage);
  const studyLog = loadModuleStudyLog(storage);

  const dueQueue = [];
  if (mastery.due.length > 0) {
    dueQueue.push({
      id: 'due-mastery',
      tab: 'mastery',
      destination: { unit: mastery.due[0].id, view: 'review' },
      label: `七階段主線複習：${mastery.due[0].title}`,
      count: mastery.due.length,
      unitText: '單元到期',
    });
  }
  if (journeyDue > 0) {
    dueQueue.push({
      id: 'due-session',
      tab: 'session',
      destination: { scene: firstDueScene?.id, view: 'review' },
      label: '越語練習室：到期開口情境',
      count: journeyDue,
      unitText: '幕到期',
    });
  }
  if (sentences.due > 0) {
    dueQueue.push({
      id: 'due-sentences',
      tab: 'sentences',
      destination: { view: 'today' },
      label: '越語短句練習：到期能力複習',
      count: sentences.due,
      unitText: '項到期',
    });
  }
  if (listening.due > 0) {
    dueQueue.push({
      id: 'due-listen',
      tab: 'listen',
      destination: undefined,
      label: '越語隨身聽：到期聽力微課',
      count: listening.due,
      unitText: '課到期',
    });
  }
  if (flashcards.due > 0) {
    dueQueue.push({
      id: 'due-flashcards',
      tab: 'flashcards',
      destination: undefined,
      label: 'SM-2 詞彙閃卡：到期生字',
      count: flashcards.due,
      unitText: '張到期',
    });
  }
  if (quest.dueMistakes > 0) {
    dueQueue.push({
      id: 'due-quest',
      tab: 'quest',
      destination: undefined,
      label: '越語闖關：錯題庫複習',
      count: quest.dueMistakes,
      unitText: '題到期',
    });
  }
  if (knowledge.dueBridges > 0 && knowledge.firstDueModule) {
    dueQueue.push({
      id: 'due-knowledge',
      tab: knowledge.firstDueModule,
      destination: undefined,
      label: '知識圖解：到期口說檢核',
      count: knowledge.dueBridges,
      unitText: '單元到期',
    });
  }

  const moduleProgress = {
    mastery: `${mastery.done} / ${mastery.total} 單元`,
    session: `${journeyDone} / ${JOURNEY_SCENES.length} 幕`,
    sentences: `${sentences.done} / ${sentences.total} 句`,
    listen: `${listening.completed} / ${listening.total} 課`,
    quest: `${quest.doneNodes} / ${quest.total} 關`,
    flashcards: flashcards.reviewed > 0 ? `已練 ${flashcards.reviewed} 詞（精熟 ${flashcards.mastered}）` : '10,000 高頻詞庫',
  };

  for (const [id, rec] of Object.entries(studyLog)) {
    if (!moduleProgress[id] && rec?.count > 0) {
      moduleProgress[id] = `已練 ${rec.count} 次`;
    }
  }

  return {
    mastery,
    dueQueue,
    totalDue: dueQueue.reduce((sum, item) => sum + item.count, 0),
    knowledge,
    bookmarkCount,
    moduleProgress,
    studyLog,
    studiedModulesCount: Object.keys(studyLog).length,
  };
}
