import {
  Map, Languages, AudioLines, ShoppingBag, MessagesSquare, MessageSquareText,
  Layers3, BookOpenText, UsersRound, BadgeCheck, BookMarked, Zap, Brain, LifeBuoy,
  Music, Music2, Puzzle, Mic, Briefcase, Landmark, Sparkles, Film, Headphones, Library, GraduationCap
} from 'lucide-react';
import { SCENES_BY_ID } from '../data/conversationJourney.js';
import { UNIT_META } from '../data/mastery/stages.js';
import { getLifeEpisode } from '../data/vietnameseVideoSeries.js';

export const MODULE_IDS = [
  'path', 'topics', 'macropol', 'fasttrack', 'business', 'emergency', 'alphabet', 'tonegame', 'pronoun',
  'phrases', 'conversation', 'flashcards', 'grammar', 'sentence', 'quiz',
  'shadowing', 'hanviet', 'shopping', 'accent', 'science'
];

/** Pages reachable by hash that are not knowledge-guide modules. */
const EXTRA_LESSON_TABS = ['quest', 'listen', 'dialogvideo', 'songs', 'ultra'];
export const SPECIAL_TABS = ['mastery', 'session', 'library', 'sentences', ...EXTRA_LESSON_TABS];
export const RECALL_TABS = [...MODULE_IDS, ...EXTRA_LESSON_TABS];
const SESSION_VIEWS = ['practice', 'reading', 'patterns', 'review'];
const UNIT_VIEWS = ['listen', 'read', 'speak', 'write', 'review'];
const MASTERY_VIEWS = ['placement', 'materials', 'playbook', 'planner'];
const SENTENCE_VIEWS = ['today', 'core', 'daily', 'training', 'dialog', 'dashboard'];

export function readAppRoute(hash) {
  const [id, query] = String(hash ?? '').replace(/^#\/?/, '').split('?');
  const tab = SPECIAL_TABS.includes(id) || MODULE_IDS.includes(id) ? id : 'path';
  const params = new URLSearchParams(query);
  const scene = params.get('scene');
  const view = params.get('view');
  if (tab === 'sentences') {
    const sentence = params.get('sentence') || '';
    const valid = view === 'core' ? /^CORE-0(?:0[1-9]|[12][0-9]|30)$/ : /^DAILY-(?:00[1-9]|0[1-9][0-9]|[12][0-9]{2}|300)$/;
    return { tab, view: SENTENCE_VIEWS.includes(view) ? view : 'today', sentence: ['core', 'daily'].includes(view) && valid.test(sentence) ? sentence : undefined };
  }
  if (tab === 'mastery') {
    const unit = params.get('unit');
    if (Object.hasOwn(UNIT_META, unit)) return { tab, unit, view: UNIT_VIEWS.includes(view) ? view : 'listen' };
    return { tab, unit: undefined, view: MASTERY_VIEWS.includes(view) ? view : undefined };
  }
  if (tab === 'dialogvideo') {
    return { tab, scene: null, view: view === 'archive' ? 'archive' : 'series', episode: getLifeEpisode(params.get('episode'))?.number };
  }
  return {
    tab,
    scene: tab === 'session' && Object.hasOwn(SCENES_BY_ID, scene) ? scene : null,
    view: tab === 'session' && SESSION_VIEWS.includes(view) ? view : 'practice',
  };
}

export function appRouteHash(tab, { scene, view, episode, sentence, unit } = {}) {
  const route = readAppRoute(tab);
  const params = new URLSearchParams();
  if (route.tab === 'session') {
    if (scene && Object.hasOwn(SCENES_BY_ID, scene)) params.set('scene', scene);
    if (SESSION_VIEWS.includes(view) && view !== 'practice') params.set('view', view);
  }
  if (route.tab === 'mastery') {
    if (Object.hasOwn(UNIT_META, unit)) {
      params.set('unit', unit);
      if (UNIT_VIEWS.includes(view)) params.set('view', view);
    } else if (MASTERY_VIEWS.includes(view)) params.set('view', view);
  }
  if (route.tab === 'dialogvideo') {
    if (view === 'archive') params.set('view', 'archive');
    else if (getLifeEpisode(episode)) params.set('episode', String(episode));
  }
  if (route.tab === 'sentences') {
    if (SENTENCE_VIEWS.includes(view) && view !== 'today') params.set('view', view);
    if (sentence && ['core', 'daily'].includes(view)) params.set('sentence', sentence);
  }
  return `#/${route.tab}${params.size ? `?${params}` : ''}`;
}

export const NAV_GROUPS = [
  {
    id: 'dashboard',
    items: [
      { id: 'path', labelKey: 'tabs.path', icon: Map },
      { id: 'mastery', labelKey: 'tabs.mastery', icon: GraduationCap },
      { id: 'session', labelKey: 'tabs.session', icon: Mic },
      { id: 'library', labelKey: 'tabs.library', icon: Library }
    ]
  },
  {
    id: 'daily',
    labelKey: 'tabs.groupDaily',
    items: [
      { id: 'fasttrack', labelKey: 'tabs.fasttrack', icon: Zap },
      { id: 'sentences', labelKey: 'tabs.sentences', icon: Layers3 },
      { id: 'phrases', labelKey: 'tabs.phrases', icon: MessageSquareText },
      { id: 'conversation', labelKey: 'tabs.conversation', icon: MessagesSquare },
      { id: 'listen', labelKey: 'tabs.listen', icon: Headphones },
      { id: 'dialogvideo', labelKey: 'tabs.dialogvideo', icon: Film },
      { id: 'songs', labelKey: 'tabs.songs', icon: Music2 },
      { id: 'emergency', labelKey: 'tabs.emergency', icon: LifeBuoy }
    ]
  },
  {
    id: 'basics',
    labelKey: 'tabs.groupBasics',
    items: [
      { id: 'alphabet', labelKey: 'tabs.alphabet', icon: Languages },
      { id: 'tonegame', labelKey: 'tabs.tonegame', icon: Music },
      { id: 'pronoun', labelKey: 'tabs.pronoun', icon: UsersRound }
    ]
  },
  {
    id: 'practice',
    labelKey: 'tabs.groupPractice',
    items: [
      { id: 'sentence', labelKey: 'tabs.sentence', icon: Puzzle },
      { id: 'grammar', labelKey: 'tabs.grammar', icon: BookOpenText },
      { id: 'shadowing', labelKey: 'tabs.shadowing', icon: Mic },
      { id: 'flashcards', labelKey: 'tabs.flashcards', icon: Layers3 },
      { id: 'quiz', labelKey: 'tabs.quiz', icon: BadgeCheck },
      { id: 'quest', labelKey: 'tabs.quest', icon: Sparkles },
      { id: 'ultra', labelKey: 'tabs.ultra', icon: AudioLines }
    ]
  },
  {
    id: 'topics',
    labelKey: 'tabs.groupTopics',
    items: [
      { id: 'topics', labelKey: 'tabs.topics', icon: Sparkles },
      { id: 'shopping', labelKey: 'tabs.shopping', icon: ShoppingBag },
      { id: 'business', labelKey: 'tabs.business', icon: Briefcase }
    ]
  },
  {
    id: 'advanced',
    labelKey: 'tabs.groupAdvanced',
    items: [
      { id: 'hanviet', labelKey: 'tabs.hanviet', icon: BookOpenText },
      { id: 'accent', labelKey: 'tabs.accent', icon: BookMarked },
      { id: 'macropol', labelKey: 'tabs.macropol', icon: Landmark },
      { id: 'science', labelKey: 'tabs.science', icon: Brain }
    ]
  }
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap(group => group.items);
