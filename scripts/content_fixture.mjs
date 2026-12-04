import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

fs.mkdirSync('scripts/cache', { recursive: true });
const entry = path.resolve('scripts/cache/content-growth-entry.jsx');
fs.writeFileSync(entry, `
export { VIETNAMESE_PROVERBS, VIETNAMESE_ETIQUETTE_TIPS } from '../../src/components/LearningPathModule.jsx';
export { FAST_TRACK_DAYS } from '../../src/components/FastTrackModule.jsx';
export { EMERGENCY_CARDS } from '../../src/components/EmergencyKitModule.jsx';
export { TAIWAN_MINIMAL_PAIRS } from '../../src/components/AlphabetModule.jsx';
export { TRICKY_PAIRS, REAL_WORDS } from '../../src/components/ToneGameModule.jsx';
export { MASTER_PRONOUN_MATRIX } from '../../src/components/PronounModule.jsx';
export { GRAMMAR_DRILLS } from '../../src/components/GrammarModule.jsx';
export { RESEARCH_PANELS } from '../../src/components/ScientificMethodModule.jsx';
export { ALL_SHADOWING_PHRASES } from '../../src/components/ShadowingModule.jsx';
export { QUEST_STATS } from '../../src/data/questCurriculumData.js';
export { SITUATIONAL_TOPICS } from '../../src/data/situationalTopicsData.js';
export { macroVocabularyGlossary } from '../../src/data/macroData.js';
export { businessProficiencyTest, currencyBlitzQuestions } from '../../src/data/businessData.js';
export { practicalPhrases, quizzes, hanVietRoots, numbersAndCurrency, accentDifferences } from '../../src/data/vietnameseData.js';
export { SCENARIO_EXEGESIS } from '../../src/data/scenarioExegesisData.js';
export { CONFUSABLE_PAIRS } from '../../src/data/confusableDeckData.js';
export { VOCABULARY, classifyExample } from '../../src/data/vocabularyQuality.js';
export { FREQUENCY_VOCABULARY } from '../../src/data/frequencyVocabularyData.js';
export * as X from '../../src/data/contentExpansion.js';
`);
const out = path.resolve('scripts/cache/content-growth.mjs');
await build({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', packages: 'external', outfile: out, logLevel: 'error',
  loader: { '.css': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'empty', '.webp': 'empty' },
  define: { 'import.meta.env.BASE_URL': '"/Viet/"', 'import.meta.env.BUILD_REVISION': '"test"' }
});
export default await import(pathToFileURL(out).href);
