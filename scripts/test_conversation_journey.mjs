import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { CORE_VERBS, SKELETON_GROUPS } from '../src/data/conversationFoundations.js';
import { JOURNEY_SCENES, LEARNING_GOALS, SCENES_BY_ID } from '../src/data/conversationJourney.js';
import { ALL_NAV_ITEMS, appRouteHash, readAppRoute } from '../src/config/navigation.js';
import { LIFE_EPISODES, LIFE_PLAYLIST_ID, LIFE_PLAYLIST_URL, SCENE_EPISODES, lifeEpisodeUrl } from '../src/data/vietnameseVideoSeries.js';
import { advanceJourney, loadJourneyGoal, loadJourneyPlan, loadJourneyRecord, matchJourneyAnswer, saveJourneyGoal, saveJourneyRecord } from '../src/services/conversationJourney.js';

const memory = new Map();
globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
const day = 86400000;
const now = 1800000000000;
const coffee = SCENES_BY_ID.coffee;
const step = (record, type, fields = {}, timestamp = now) => advanceJourney(coffee, record, { type, ...fields }, timestamp);

assert.equal(SKELETON_GROUPS.flatMap(group => group.entries).length, 50);
assert.equal(CORE_VERBS.length, 20);
assert.equal(JOURNEY_SCENES.length, 12);
const clips = JSON.parse(readFileSync('src/data/conversationJourneyAudio.json', 'utf8'));
assert.equal(Object.keys(clips).length, 67);
assert.equal(new Set(JOURNEY_SCENES.map(scene => scene.id)).size, 12);
for (const goal of LEARNING_GOALS) assert.equal(JOURNEY_SCENES.filter(scene => scene.goal === goal.id).length, 4);
for (const scene of JOURNEY_SCENES) {
  assert.ok(ALL_NAV_ITEMS.some(item => item.id === scene.drill));
  assert.equal(scene.reading.length, 3);
  assert.equal(scene.options.length, 3);
  assert.ok(scene.reading.some(([vi]) => vi.toLowerCase().includes(scene.readingFocus.toLowerCase())));
  const [prefix, , suffix] = scene.scaffold;
  const substitutions = scene.options.map(([choice]) => `${prefix ? `${prefix} ` : ''}${choice}${suffix}`);
  assert.equal(substitutions[0], scene.model);
  for (const line of [scene.cue[0], scene.model, scene.transfer[1], ...scene.reading.map(([vi]) => vi), ...substitutions]) {
    assert.match(clips[line], /^journey\/[a-f0-9]{12}\.mp3$/);
    assert.ok(statSync(`public/audio/${clips[line]}`).size > 200);
  }
  assert.ok(matchJourneyAnswer(scene, scene.model.toUpperCase().normalize('NFD')));
  assert.ok(!matchJourneyAnswer(scene, scene.transfer[1]));
  const hash = appRouteHash('session', { scene: scene.id, view: 'reading' });
  assert.deepEqual(readAppRoute(hash), { tab: 'session', scene: scene.id, view: 'reading' });
}
assert.deepEqual(readAppRoute('#/session?scene=constructor&view=invalid'), { tab: 'session', scene: null, view: 'practice' });
assert.equal(readAppRoute('#quest').tab, 'quest');
assert.equal(readAppRoute('#/alphabet').tab, 'alphabet');
assert.equal(LIFE_EPISODES.length, 20);
assert.equal(new Set(LIFE_EPISODES.map(episode => episode.videoId)).size, 20);
for (const [index, episode] of LIFE_EPISODES.entries()) {
  assert.equal(episode.number, index + 1);
  assert.match(episode.videoId, /^[\w-]{11}$/);
  assert.ok(episode.seconds > 60 && episode.task);
  assert.ok(!episode.scene || Object.hasOwn(SCENES_BY_ID, episode.scene));
  const url = new URL(lifeEpisodeUrl(episode.videoId));
  assert.equal(url.searchParams.get('list'), LIFE_PLAYLIST_ID);
  assert.equal(url.searchParams.get('v'), episode.videoId);
  assert.equal(readAppRoute(appRouteHash('dialogvideo', { episode: episode.number })).episode, episode.number);
}
assert.equal(readAppRoute('#/dialogvideo?episode=999').episode, undefined);
assert.equal(readAppRoute(appRouteHash('dialogvideo', { view: 'archive' })).view, 'archive');
assert.ok(JOURNEY_SCENES.every(scene => LIFE_EPISODES.some(episode => episode.number === SCENE_EPISODES[scene.id])));
assert.equal(loadJourneyGoal(), 'daily');
assert.equal(saveJourneyGoal('work'), true);
assert.equal(loadJourneyGoal(), 'work');
assert.equal(loadJourneyPlan('work', now).next.scene.id, 'meeting');

let record = loadJourneyRecord('coffee');
assert.equal(step(record, 'finish', { passed: true }), record, 'Completion must follow an attempt, restatement and transfer');
assert.equal(step(record, 'attempt', { method: 'typed', answer: ' ' }), record);
assert.equal(matchJourneyAnswer(coffee, 'Cho toi mot ly ca phe sua it da a'), false, 'Keep Vietnamese tone and vowel distinctions');
record = step(record, 'attempt', { method: 'typed', answer: coffee.model });
assert.equal(record.round.initialMatch, true);
assert.equal(saveJourneyRecord('coffee', record), true);
assert.ok(!memory.get('viet_journey_scene_coffee').includes(coffee.model), 'Never persist answer text');
assert.equal(loadJourneyPlan('daily', now).nextKind, 'resume');
record = step(loadJourneyRecord('coffee'), 'feedback');
assert.equal(record.round.stage, 'retry');
assert.ok(record.round.independent);
record = step(step(record, 'show-again'), 'feedback');
assert.ok(record.round.independent, 'Returning to the sample does not change evidence from the first attempt');
record = step(step(record, 'restate'), 'transfer');
record = step(record, 'finish', { passed: true });
assert.equal(record.review.due, now + day);
assert.equal(step(record, 'finish', { passed: true }), record, 'Repeat submissions do not count twice');
saveJourneyRecord('coffee', record);
assert.equal(loadJourneyPlan('daily', now).transferred, 1);
assert.equal(loadJourneyPlan('daily', now).firstTry, 1);
assert.equal(loadJourneyPlan('daily', now).next.scene.id, 'market');
assert.equal(loadJourneyPlan('daily', now + day).nextKind, 'review');
assert.equal(loadJourneyPlan('travel', now).transferred, 0);

function reviewAgain(start, timestamp, usePreview = false) {
  let reviewing = step(start, 'restart', {}, timestamp);
  reviewing = step(reviewing, 'preview');
  reviewing = step(reviewing, 'attempt', { method: 'spoken' });
  reviewing = step(reviewing, 'feedback', { independent: true });
  assert.equal(reviewing.round.independent, false);
  reviewing = step(reviewing, 'restate');
  if (usePreview) reviewing = step(reviewing, 'preview');
  return step(step(reviewing, 'transfer'), 'finish', { passed: true }, timestamp);
}
assert.equal(reviewAgain(record, now + 60000).review.due, now + day, 'Early success does not advance the schedule');
assert.equal(reviewAgain(record, now + day).review.due, now + 4 * day);
const previewed = reviewAgain(record, now + day, true);
assert.equal(previewed.round.transfer, false);
assert.equal(previewed.review.due, now + day + 600000);
assert.equal(previewed.review.earned, true, 'A setback keeps the earlier accomplishment');
memory.set('viet_journey_scene_coffee', '{bad json');
assert.equal(loadJourneyRecord('coffee').round.stage, 'attempt');

await build({
  stdin: { contents: `export { default as Studio } from './src/components/JourneyStudio.jsx'; export { default as Home } from './src/components/JourneyHome.jsx'; export { default as Series } from './src/components/LifeVideoSeries.jsx'; export { audioEngine } from './src/services/audioEngine.js'; export { searchSite } from './src/services/siteSearch.js';`, resolveDir: process.cwd() },
  outfile: 'scripts/cache/conversation-journey-test.mjs', platform: 'node', format: 'esm', bundle: true, packages: 'external',
  loader: { '.css': 'empty' }, define: { 'import.meta.env.BASE_URL': '"/Viet/"' }, logLevel: 'error',
});
const { Home, Studio, Series, audioEngine, searchSite } = await import('./cache/conversation-journey-test.mjs');
assert.ok(searchSite('搭車去飯店').some(hit => hit.destination?.episode === 3));
assert.ok(searchSite('在咖啡店點單').some(hit => hit.destination?.scene === 'coffee'));
globalThis.window = { addEventListener() {}, removeEventListener() {} };
const spoken = [];
audioEngine.speak = (phrase, options) => spoken.push([phrase, options]);
const label = node => node.children.map(child => typeof child === 'string' ? child : label(child)).join('');
let tree;
const click = (text) => {
  const button = tree.root.findAllByType('button').find(node => label(node).trim() === text);
  assert.ok(button, `Button found: ${text}`);
  act(() => button.props.onClick());
};
const contents = () => JSON.stringify(tree.toJSON());
const props = { goalId: 'daily', sceneId: 'coffee', selectedAccent: 'south', onOpenSession() {}, onNavigate() {} };
act(() => { tree = TestRenderer.create(React.createElement(Studio, { ...props, view: 'practice' })); });
assert.ok(!contents().includes(coffee.model));
click('播放對方的話');
assert.equal(spoken.at(-1)[0], coffee.cue[0]);
assert.equal(spoken.at(-1)[1].accent, 'south');
assert.equal(spoken.at(-1)[1].localFile, clips[coffee.cue[0]]);
click('我試說過了');
assert.ok(contents().includes(coffee.model));
click('慢速示範');
assert.equal(spoken.at(-1)[1].rate, 0.75);
click('剛才已說出要點，繼續');
assert.ok(!contents().includes(coffee.model));
act(() => tree.unmount());
act(() => { tree = TestRenderer.create(React.createElement(Studio, { ...props, view: 'practice' })); });
assert.ok(contents().includes('用自己的話重說一次'));
click('我重說了，換個情境');
assert.ok(!contents().includes(coffee.transfer[1]));
act(() => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
assert.ok(contents().includes(coffee.transfer[1]));
click('我能自行說出');
assert.ok(contents().includes('換了條件，你也能說出來'));
assert.equal(loadJourneyRecord('coffee').review.earned, true);
act(() => tree.update(React.createElement(Studio, { ...props, view: 'reading' })));
click('展開對照短文');
assert.ok(contents().includes(coffee.reading[2][1]));
click('遮住中文');
assert.ok(!contents().includes(coffee.reading[2][1]));
click('核對理解');
assert.ok(contents().includes(coffee.readingAnswer));
act(() => tree.update(React.createElement(Studio, { ...props, view: 'patterns' })));
click('展開句型工作台');
click('một ly trà đào一杯蜜桃茶');
assert.ok(contents().includes('một ly trà đào'));
act(() => tree.unmount());

let next;
act(() => { tree = TestRenderer.create(React.createElement(Home, { goalId: 'daily', onOpenSession: scene => { next = scene; } })); });
click('開始開口練習');
assert.equal(next, 'market');
assert.ok(contents().includes('/Viet/images/hanoi-cafe.webp'));
act(() => tree.unmount());

let selectedEpisode, linkedScene;
act(() => { tree = TestRenderer.create(React.createElement(Series, { episodeNumber: 6, onEpisode: number => { selectedEpisode = number; }, onOpenSession: scene => { linkedScene = scene; } })); });
assert.ok(tree.root.findAllByType('a').some(link => link.props.href === LIFE_PLAYLIST_URL));
assert.equal(tree.root.findAllByType('li').length, 20);
assert.ok(contents().includes(LIFE_EPISODES[5].title));
click('練相關句型');
assert.equal(linkedScene, 'coffee');
click('工作溝通');
assert.equal(tree.root.findAllByType('li').length, 2);
const chooseEpisode = tree.root.findAllByType('button').find(button => label(button).includes('開會談生意'));
act(() => chooseEpisode.props.onClick());
assert.equal(selectedEpisode, 19);
click('全部');
act(() => tree.root.findByType('input').props.onChange({ target: { value: 'sim' } }));
assert.equal(tree.root.findAllByType('li').length, 1);
assert.ok(tree.root.findByType('li').findByType('a').props.href.includes('9qZ1CnckLTg'));
act(() => tree.unmount());
delete globalThis.window;
delete globalThis.localStorage;
console.log('PASS: 3 goals, 12 scenes, 67 audio files, 70 sentence references, spaced review, hidden answers and 20 linked YouTube episodes with search, filters and deep links.');
