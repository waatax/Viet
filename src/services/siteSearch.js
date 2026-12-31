import { SYLLABUS_REGISTRY } from '../config/syllabusRegistry.js';
import { knowledgeGuides } from '../data/knowledgeGuides.js';
import { VOCABULARY } from '../data/vocabularyQuality.js';
import { practicalPhrases } from '../data/vietnameseData.js';
import { pronunciationDecks, deckNames } from '../data/pronunciationCards.js';
import { LISTENING_LESSONS } from '../data/listeningLessons.js';
import { videoLessons } from '../data/videoLessons.js';
import dialogueVideoCatalog from '../data/dialogueVideoCatalog.json';
import { situationalScenarios } from '../data/situationalScenarios.js';
import { subjectSparks } from '../data/knowledgeMasteryData.js';
import { VIETNAMESE_SONGS } from '../data/vietnameseSongs.js';
import { JOURNEY_SCENES } from '../data/conversationJourney.js';
import { COURSE_UNITS } from '../data/mastery/course.js';
import { STAGE_BY_ID } from '../data/mastery/stages.js';
import { LIFE_EPISODES } from '../data/vietnameseVideoSeries.js';

const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
const text = s => String(s ?? '').normalize('NFC').toLowerCase().trim();
function entry(id, moduleId, category, label, titleZh, titleVi, descZh, destination, titleEn = '') {
  return { id, moduleId, category, categoryLabelZh: label, categoryLabelVi: label, titleZh, titleVi, descZh, descVi: descZh, titleEn, destination };
}
const catalog = [
  ...SYLLABUS_REGISTRY.map(chapter => chapter.moduleId === 'alphabet' && chapter.targetParam?.tab
    ? {...chapter, targetParam: undefined, destination: {tab: chapter.targetParam.tab === 'alphabet' ? 'letters' : chapter.targetParam.tab}}
    : chapter),
  ...Object.entries(subjectSparks).map(([id,s]) => entry('module-'+id,id,'practice','學習單元',s.disciplineName,'',s.sparkHook,{})),
  entry('quest-home','quest','practice','遊戲評量','越語闖關挑戰','Duolingo Quest','關卡、遊戲、聽說讀練習',{}),
  entry('mastery-home', 'mastery', 'practice', '完整課程', '從零到近母語 · 七階段 42 單元課程', 'Lộ trình tiếng Việt', '學習地圖 四軸程度檢測 聽說讀寫 跟讀停頓 語塊挖空 A1 A2 B1 B2 C1 C2 閱讀 寫作 聽寫 Telex 超商結帳 飯店入住 SIM 卡 換匯 健康作息 危機致歉 市場評估 六八體 成語', {}, 'Zero to near-native'),
  entry('mastery-materials', 'mastery', 'practice', '學習資料方案', '從小白到母語級 · 全階段學習資料與書影音方案', 'Tài liệu học tiếng Việt A1–C2', '學習資料 書單 教材 Podcast 新聞 詞典 工具箱 iVPT NLTV 檢定 北越 南越 35 站內處方 44 外部書影音', { view: 'materials' }, 'Learning materials blueprint'),
  entry('mastery-playbook', 'mastery', 'practice', '母語攻略', '台灣華語者專屬 · 8 大破局心法、12 語氣詞調色盤、28 假朋友與 24 組南北越詞庫', 'Chiến lược cho người nói tiếng Hoa', '語氣詞 調色盤 句尾語氣 ạ nhé nha nghen chứ đi mà đâu cơ thôi rồi đã nhỉ ha 漢越假朋友 假朋友測驗 biểu tình vô duyên phong độ thái độ dễ thương tự ái tâm lý chủ quan tương đối thông cảm quá đáng bức xúc tử tế khốn nạn phương tiện bác sĩ 南北越 đắt mắc rẽ quẹo bát chén tiền thừa tiền thối đĩa dĩa lạc đậu phộng 台語入聲 語序反轉 雙向回譯 狹窄閱讀 精聽 修訂', { view: 'playbook' }, 'Taiwan Mandarin playbook'),
  entry('mastery-planner', 'mastery', 'practice', '學習計畫', '個人化「小白 → 母語級」時程與週課表生成器', 'Kế hoạch học tập cá nhân', '每日計畫 時程估算 週課表 Markdown 匯出 聽說讀寫比例', { view: 'planner' }, 'Personal study roadmap planner'),
  ...COURSE_UNITS.map(unit => entry(`mastery-${unit.id}`, 'mastery', 'practice', '完整課程', `${STAGE_BY_ID[unit.stage].name} · ${unit.title}`, unit.viTitle, `${STAGE_BY_ID[unit.stage].cefr} ${unit.focus.title} ${unit.chunks.map(chunk => `${chunk.vi} ${chunk.zh}`).join(' ')}`, { unit: unit.id, view: 'read' })),
  ...JOURNEY_SCENES.map(scene => entry(`journey-${scene.id}`, 'session', 'scenario', '開口練習', scene.title, scene.viTitle, `${scene.context} ${scene.prompt} ${scene.model}`, { scene: scene.id })),
  entry('life-video-series', 'dialogvideo', 'scenario', '生活會話影片', '越文學習 Version 2.0', 'Học tiếng Việt Version 2.0', 'WL 學習頻道 · 20 集生活與工作會話 YouTube 播放清單', {}),
  ...LIFE_EPISODES.map(episode => entry(`life-video-${episode.number}`, 'dialogvideo', 'scenario', '生活會話影片', `第 ${String(episode.number).padStart(2, '0')} 集 · ${episode.title}`, episode.title, `越文學習 Version 2.0 · ${episode.task}`, { episode: episode.number })),
  ...videoLessons.map((name,i) => entry('film-'+i,'alphabet','basics','發音影片',`第 ${i} 課 · ${name}`,'',`第${i}課 YouTube 影片 播放清單 台灣華語 越文拼音`,{video:i})),
  ...dialogueVideoCatalog.videos.map(v => entry('dvideo-'+v.id,'dialogvideo','scenario','會話影片',`會話 ${String(v.no).padStart(2,'0')} · ${v.titleZh}`,v.sections.map(s=>s.preview).join(' · '),`${v.summaryZh} 會話影片 YouTube 播放清單 越文 中文 逐句`,{dialogVideo:v.id},v.titleEn)),
  entry('songs-hub','songs','scenario','越南歌曲','越南歌曲 · 24 首雙語歌詞與時間軸','Nhạc Trẻ Việt Nam (24 bài hát)','越南歌曲 完整越文歌詞 中文翻譯 YouTube 秒數 開始時間 Trạm Cover JiKi X',{},'Vietnamese Songs (24 Bilingual Lyrics)'),
  ...VIETNAMESE_SONGS.map(s => entry('song-'+s.id,'songs','scenario','越南歌曲',`歌曲 ${String(s.no).padStart(2,'0')} · ${s.titleZh} (${s.startTimestamp})`,s.titleVi,`${s.coverArtist} 原唱 ${s.originalArtist} 第${s.startSec}秒 ${s.summaryZh} 越南歌曲 歌詞 翻譯`,{songId:s.id},s.titleVi)),
  ...Object.entries(pronunciationDecks).flatMap(([deck,cards]) => cards.map((c,index) =>
    entry('pron-'+deck+'-'+index,'alphabet','basics','發音閃卡',c.word,c.pattern,[deckNames[deck],c.cue,c.tip,c.answer].filter(Boolean).join(' · '),{deck,index}))),
  ...Object.entries(knowledgeGuides).flatMap(([moduleId,g]) => g.rows.map(([name,vi,zh,detail],point) =>
    entry('point-'+moduleId+'-'+point,moduleId,'practice','知識圖解',name,vi,[zh,detail].join(' · '),{point}))),
  ...LISTENING_LESSONS.map(l => entry('listen-'+l.id,'listen','practice','隨身聽',l.title,l.lines.map(x=>x.viet).join(' · '),l.rule+' '+l.lines.map(x=>x.zh).join(' '),{capsule:l.id})),
  ...practicalPhrases.map((p,i) => entry('phrase-'+i,'phrases','scenario','實用例句',p.zh,p.viet,p.usageZh,{phrase:p.viet},p.en)),
  ...situationalScenarios.flatMap(s => (s.dialogues || []).map((line,i) => ({
    ...entry('dialog-'+s.id+'-'+i,'conversation','scenario','情境對話',line.zh,line.viet,s.titleZh,undefined,line.en),
    targetParam:{scenarioId:s.id}
  }))),
  ...VOCABULARY.map(w => entry('word-'+w.id,'flashcards','vocab','核心詞彙',w.zh,w.viet,[w.hanViet,w.example,w.exampleZh].filter(Boolean).join(' · '),{word:w.viet,wordId:w.id,tier:w.tier},w.en))
];
const index = catalog.map(item => {
  const titles = [item.titleZh,item.titleVi,item.titleEn].filter(Boolean).map(text);
  const body = text([item.categoryLabelZh,item.descZh,item.descVi].filter(Boolean).join(' '));
  return { item,titles,folded:titles.map(fold),body:fold(body) };
});

export function searchSite(query, category='all') {
  const q=text(query);
  const matchesCategory=item=>category==='all'||item.category===category;
  if (!q) return SYLLABUS_REGISTRY.filter(matchesCategory);
  const terms=fold(q).split(/\s+/).filter(Boolean);
  const foldedQuery=fold(q);
  if (!terms.length) return [];
  const hits=[];
  for (const row of index) {
    if (!matchesCategory(row.item)) continue;
    const fields=[...row.folded,row.body];
    if (!terms.every(term=>fields.some(f=>f.includes(term)))) continue;
    const score=row.titles.includes(q)?0:row.folded.includes(foldedQuery)?1:
      row.titles.some(t=>t.includes(q))?2:row.folded.some(t=>t.includes(foldedQuery))?3:4;
    hits.push({item:row.item,score});
  }
  return hits.sort((a,b)=>a.score-b.score).map(hit=>hit.item);
}
