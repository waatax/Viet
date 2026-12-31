import React, { useMemo, useState } from 'react';
import {
  ArrowRight, Bookmark, Check, Compass, Copy, Download, ExternalLink, HelpCircle, RotateCcw, Search, Sparkles, Volume2,
} from 'lucide-react';
import {
  ACCENT_TRACKS, DISCOURSE_PARTICLE_QUIZ, DISCOURSE_PARTICLES, EXAM_BENCHMARKS, HANVIET_FALSE_FRIENDS,
  NORTH_SOUTH_ESSENTIALS, STAGE_MATERIALS, TAIWAN_PLAYBOOK, TOOLKIT_GROUPS,
} from '../data/mastery/materials.js';
import modelAudio from '../data/mastery/audio.json';
import { SKILL_NAMES, STAGE_BY_ID, STAGES } from '../data/mastery/stages.js';
import {
  buildStudyRoadmap, DAILY_MINUTES, exportRoadmapMarkdown, SKILL_ORDER,
} from '../services/masteryEngine.js';
import { audioEngine } from '../services/audioEngine';
import { bookmarkService } from '../services/bookmarkService';

const SKILL_BADGE = { listen: '聽', read: '讀', speak: '說', write: '寫' };
const NS_CATEGORIES = ['全部', '生活與動作', '飲食與蔬果', '口語語尾與合音'];
const PARTICLE_FILTERS = ['全部', '南北通用', '北越為主', '南越為主'];

function DiscourseParticleQuiz({ accent }) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [hits, setHits] = useState(0);
  const finished = idx >= DISCOURSE_PARTICLE_QUIZ.length;
  const current = DISCOURSE_PARTICLE_QUIZ[idx];

  const restart = () => {
    setIdx(0);
    setPicked(null);
    setHits(0);
  };

  if (finished) {
    return <div className="sf-reference ms-quiz-card" role="status">
      <h3>語氣詞實戰調色測驗完成：{hits} / {DISCOURSE_PARTICLE_QUIZ.length} 題答對（{Math.round((hits / DISCOURSE_PARTICLE_QUIZ.length) * 100)}%）</h3>
      <p>{hits >= 5 ? '你已掌握越南語句尾語氣的溫度與親疏分寸！快在真實聊天與主線口說中實際用出來。' : '句尾小詞決定說話的禮貌與溫度，建議回到上方調色盤把答錯的幾個語氣詞連同例句多聽兩遍。'}</p>
      <div className="sf-actions">
        <button type="button" className="sf-primary" onClick={restart}><RotateCcw size={16} aria-hidden="true" />再測一次（6 題）</button>
      </div>
    </div>;
  }

  const shift = idx % current.options.length;
  const options = [...current.options.slice(shift), ...current.options.slice(0, shift)];
  const filledSentence = current.stemVi.replace('___', current.answer);

  return <div className="ms-item ms-quiz-card">
    <div className="ms-resource-head">
      <span className="ms-level">第 {idx + 1} / {DISCOURSE_PARTICLE_QUIZ.length} 題</span>
      <strong>{current.prompt}</strong>
    </div>
    <p lang="vi" className="ms-ff-word">{current.stemVi}</p>
    <div className="ms-options">
      {options.map(option => <button type="button" key={option} disabled={picked !== null}
        className={picked === null ? '' : option === current.answer ? 'ms-right' : option === picked ? 'ms-miss' : ''}
        onClick={() => {
          setPicked(option);
          if (option === current.answer) setHits(value => value + 1);
        }}><span lang="vi">{option}</span></button>)}
    </div>
    {picked !== null && <div className="sf-reference" role="status">
      <strong>{picked === current.answer ? '選得真道地！語氣恰到好處。' : `最自然的選擇是：${current.answer}`}</strong>
      <p>{current.why}</p>
      <div className="sf-actions">
        <button type="button" onClick={() => audioEngine.speak(filledSentence, { accent })}>
          <Volume2 size={15} aria-hidden="true" />聽完整句示範
        </button>
        <button type="button" className="sf-primary" onClick={() => { setIdx(value => value + 1); setPicked(null); }}>
          {idx + 1 === DISCOURSE_PARTICLE_QUIZ.length ? '看總結成績' : '下一題'} <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>}
  </div>;
}

function buildFalseFriendQuiz(seed = 0, count = 8) {
  const pool = [...HANVIET_FALSE_FRIENDS];
  const ordered = pool.map((item, idx) => ({ item, rank: ((idx * 7 + seed * 5) % pool.length) }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, Math.min(count, pool.length))
    .map(entry => entry.item);

  return ordered.map((target, qIdx) => {
    const others = pool.filter(entry => entry.vi !== target.vi);
    const distractors = [
      others[(qIdx * 3 + seed) % others.length].actual,
      others[(qIdx * 5 + seed + 2) % others.length].actual,
      target.trap.replace(/^.*?「([^」]+)」.*$/u, '$1（直譯陷阱）'),
    ];
    const unique = [...new Set([target.actual, ...distractors])].slice(0, 4);
    const shift = (qIdx + seed) % unique.length;
    const options = [...unique.slice(shift), ...unique.slice(0, shift)];
    return { target, options, answer: target.actual };
  });
}

function FalseFriendQuiz({ accent }) {
  const [seed, setSeed] = useState(1);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [hits, setHits] = useState(0);
  const questions = useMemo(() => buildFalseFriendQuiz(seed, 8), [seed]);
  const finished = idx >= questions.length;
  const current = questions[idx];

  const restart = () => {
    setSeed(value => value + 1);
    setIdx(0);
    setPicked(null);
    setHits(0);
  };

  if (finished) {
    return <div className="sf-reference ms-quiz-card" role="status">
      <h3>防踩雷測驗完成：{hits} / {questions.length} 題答對（{Math.round((hits / questions.length) * 100)}%）</h3>
      <p>{hits >= 7 ? '對漢越假朋友的警覺度非常高！可以切換回完整手冊複習冷門詞，或直接進 C1 語域單元實戰。' : '答錯的幾組最容易在真實對話造成誤會，建議立刻收藏至生詞本，連同例句一起記。'}</p>
      <div className="sf-actions">
        <button type="button" className="sf-primary" onClick={restart}><RotateCcw size={16} aria-hidden="true" />再抽 8 題測驗</button>
      </div>
    </div>;
  }

  return <div className="ms-item ms-quiz-card">
    <div className="ms-resource-head">
      <span className="ms-level">第 {idx + 1} / {questions.length} 題</span>
      <strong>以下哪一個才是現代越南語的真正意思？</strong>
    </div>
    <div className="ms-resource-head">
      <strong lang="vi" className="ms-ff-word">{current.target.vi}</strong>
      <span className="ms-level">漢字源：{current.target.han}</span>
      <button type="button" aria-label={`播放 ${current.target.vi}`} onClick={() => audioEngine.speak(current.target.vi, { accent })}>
        <Volume2 size={15} aria-hidden="true" />聽發音
      </button>
    </div>
    <div className="ms-options">
      {current.options.map(option => <button type="button" key={option} disabled={picked !== null}
        className={picked === null ? '' : option === current.answer ? 'ms-right' : option === picked ? 'ms-miss' : ''}
        onClick={() => {
          setPicked(option);
          if (option === current.answer) setHits(value => value + 1);
        }}>{option}</button>)}
    </div>
    {picked !== null && <div className="sf-reference" role="status">
      <strong>{picked === current.answer ? '答對了！沒掉進漢字直譯陷阱。' : `差一點！正解是：${current.answer}`}</strong>
      <p>常見誤區：{current.target.trap}</p>
      <p className="sf-note" lang="vi">{current.target.rightEx}</p>
      <button type="button" className="sf-primary" onClick={() => { setIdx(value => value + 1); setPicked(null); }}>
        {idx + 1 === questions.length ? '看總結成績' : '下一題'} <ArrowRight size={15} aria-hidden="true" />
      </button>
    </div>}
  </div>;
}

export function MaterialsBlueprint({ currentStageId, accentTrack, onChangeAccent, onNavigate, onOpenUnit }) {
  const [selectedStage, setSelectedStage] = useState(currentStageId || 'p0');
  const [skillFilter, setSkillFilter] = useState('all');

  const visibleStages = selectedStage === 'all' ? STAGES : [STAGE_BY_ID[selectedStage] || STAGES[0]];
  const currentAccent = ACCENT_TRACKS.find(item => item.id === accentTrack) || ACCENT_TRACKS[0];
  const totalSite = STAGES.reduce((sum, st) => sum + STAGE_MATERIALS[st.id].sitePrescriptions.length, 0);
  const totalExt = STAGES.reduce((sum, st) => sum + STAGE_MATERIALS[st.id].externalResources.length, 0);

  return <>
    <section className="sf-content">
      <h2>從小白到母語級：全階段學習資料方案</h2>
      <p>把「站內 {totalSite} 項模組處方」與「{totalExt} 項真實書影音、詞典、檢定與真人回饋」依階段與技能精準配對。</p>

      <div className="ms-filter-row" role="group" aria-label="口音路線選擇">
        {ACCENT_TRACKS.map(track => <button type="button" key={track.id} aria-pressed={accentTrack === track.id}
          onClick={() => onChangeAccent(track.id)}>{track.short}</button>)}
      </div>
      <p className="sf-note"><strong>{currentAccent.name}：</strong>{currentAccent.strategy}</p>

      <div className="ms-filter-row" role="group" aria-label="篩選學習階段">
        <button type="button" aria-pressed={selectedStage === 'all'} onClick={() => setSelectedStage('all')}>全覽七階段</button>
        {STAGES.map(stage => <button type="button" key={stage.id} aria-pressed={selectedStage === stage.id}
          onClick={() => setSelectedStage(stage.id)}>{stage.cefr}・{stage.name}</button>)}
      </div>

      <div className="ms-filter-row" role="group" aria-label="篩選四技能資料">
        <button type="button" aria-pressed={skillFilter === 'all'} onClick={() => setSkillFilter('all')}>全部技能</button>
        {SKILL_ORDER.map(skill => <button type="button" key={skill} aria-pressed={skillFilter === skill}
          onClick={() => setSkillFilter(skill)}>專攻「{SKILL_NAMES[skill]}」</button>)}
      </div>
    </section>

    {visibleStages.map(stage => {
      const mat = STAGE_MATERIALS[stage.id];
      const siteList = skillFilter === 'all' ? mat.sitePrescriptions : mat.sitePrescriptions.filter(item => item.skill === skillFilter);
      const extList = skillFilter === 'all' ? mat.externalResources : mat.externalResources.filter(item => item.skill === skillFilter);
      return <section className="sf-content ms-material-stage" key={stage.id}>
        <header className="ms-stage-banner">
          <div>
            <span className="ms-level">{stage.cefr}</span>
            <h2>{stage.name}</h2>
            <p>{stage.promise}</p>
          </div>
          <button type="button" className="sf-primary" onClick={() => onOpenUnit(stage.units[0].id)}>
            進入本階段主線 <ArrowRight size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="sf-reference">
          <strong>本階段最大瓶頸與破局重點</strong>
          <p>{mat.bottleneck}</p>
        </div>

        <div>
          <h3>聽・說・讀・寫建議時間配比</h3>
          <div className="ms-ratio-bar" role="img" aria-label={`聽 ${mat.ratio.listen}%、說 ${mat.ratio.speak}%、讀 ${mat.ratio.read}%、寫 ${mat.ratio.write}%`}>
            {SKILL_ORDER.map(skill => <span key={skill} className={`ms-seg-${skill}`} style={{ width: `${mat.ratio[skill]}%` }}>
              {SKILL_BADGE[skill]} {mat.ratio[skill]}%
            </span>)}
          </div>
        </div>

        <div>
          <h3>① 站內核心模組處方（一鍵開啟）</h3>
          {siteList.length === 0 ? <p className="sf-note">此階段此技能以主線課文「{SKILL_NAMES[skillFilter]}」步驟與下方外部真實材料為主。</p>
            : <div className="ms-card-grid">{siteList.map(item => <article className="ms-resource-card" key={item.tab + item.label}>
              <div className="ms-resource-head">
                <span className="ms-skill-pill">{SKILL_BADGE[item.skill]}</span>
                <strong>{item.label}</strong>
              </div>
              <small className="ms-dosage">{item.dosage}</small>
              <p>{item.howToUse}</p>
              <button type="button" onClick={() => onNavigate(item.tab)}>打開模組 <ArrowRight size={15} aria-hidden="true" /></button>
            </article>)}</div>}
        </div>

        <div>
          <h3>② 精選外部真實材料與書影音（怎麼用才有效）</h3>
          {extList.length === 0 ? <p className="sf-note">請切換回「全部技能」查看本階段所有外部資料。</p>
            : <div className="ms-card-grid">{extList.map(item => <article className="ms-resource-card" key={item.title}>
              <div className="ms-resource-head">
                <span className="ms-skill-pill">{SKILL_BADGE[item.skill]}</span>
                <strong>{item.title}</strong>
              </div>
              <div className="ms-meta-tags"><span>{item.accent}</span><span>{item.cost}</span></div>
              <p>{item.howToUse}</p>
              <a className="ms-ext-link" href={item.url} target="_blank" rel="noreferrer">
                前往資源 <ExternalLink size={14} aria-hidden="true" />
              </a>
            </article>)}</div>}
        </div>

        <details className="ms-pitfalls">
          <summary>本階段最常見的 {mat.pitfalls.length} 個踩坑誤區</summary>
          <ul className="ms-points">{mat.pitfalls.map(tip => <li key={tip}>{tip}</li>)}</ul>
        </details>
      </section>;
    })}

    <section className="sf-content">
      <details className="ms-meta-disclosure" open>
        <summary>全階段必備工具箱（輸入法・詞典・記憶・檢定）</summary>
        <div className="ms-toolkit-grid">{TOOLKIT_GROUPS.map(group => <div className="ms-item" key={group.id}>
          <h3>{group.title}</h3>
          <ul className="ms-tool-list">{group.items.map(item => <li key={item.name}>
            <div>
              <strong>{item.name}</strong> <span className="ms-level">{item.badge}</span>
              <p className="sf-note">{item.desc}</p>
            </div>
            {item.url && <a href={item.url} target="_blank" rel="noreferrer" aria-label={`開啟 ${item.name}`}>開啟 <ExternalLink size={14} aria-hidden="true" /></a>}
          </li>)}</ul>
        </div>)}</div>
      </details>

      <details className="ms-meta-disclosure">
        <summary>官方檢定（iVPT・NLTV）與累計時數對照表</summary>
        <div className="ms-meta-body">
          <p className="sf-note">時數為規劃估算，非官方保證。台灣華語母語者在 B1 以上因漢越同源詞優勢，閱讀與詞彙累積通常較英語母語者（FSI 1,100 小時基準）更快，但聲調、韻尾與語用仍需真人長期回饋。</p>
          <div className="ms-table-wrap">
            <table className="ms-table">
              <thead><tr><th>階段</th><th>NLTV 越官</th><th>成大 iVPT</th><th>華語學習者估算</th><th>一般標準參照</th><th>認得詞彙</th><th>關鍵能力里程碑</th></tr></thead>
              <tbody>{EXAM_BENCHMARKS.map(row => <tr key={row.stageId}>
                <td><strong>{row.cefr}</strong></td><td>{row.nltv}</td><td>{row.ivpt}</td><td>{row.hoursZh}</td><td>{row.hoursFsi}</td><td>{row.vocab}</td><td>{row.milestone}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>
      </details>
    </section>
  </>;
}

export function TaiwanPlaybook({ accent }) {
  const [query, setQuery] = useState('');
  const [quizMode, setQuizMode] = useState(false);
  const [particleQuizMode, setParticleQuizMode] = useState(false);
  const [particleRegion, setParticleRegion] = useState('全部');
  const [nsCategory, setNsCategory] = useState('全部');
  const [saved, setSaved] = useState(() => Object.fromEntries([
    ...HANVIET_FALSE_FRIENDS.map(item => [item.vi, bookmarkService.isBookmarked(item.vi)]),
    ...NORTH_SOUTH_ESSENTIALS.map(item => [item.id, bookmarkService.isBookmarked(`${item.north} / ${item.south}`)]),
    ...DISCOURSE_PARTICLES.map(item => [item.id, bookmarkService.isBookmarked(item.exampleVi)]),
  ]));

  const filteredParticles = useMemo(() => {
    if (particleRegion === '全部') return DISCOURSE_PARTICLES;
    if (particleRegion === '南北通用') return DISCOURSE_PARTICLES.filter(item => item.region === '南北通用');
    if (particleRegion === '北越為主') return DISCOURSE_PARTICLES.filter(item => item.region.includes('北越'));
    return DISCOURSE_PARTICLES.filter(item => item.region.includes('南越'));
  }, [particleRegion]);

  const toggleParticle = item => {
    const nowSaved = bookmarkService.toggle({
      id: item.id,
      viet: item.exampleVi,
      zh: `【${item.particle}｜${item.tone}】${item.exampleZh}`,
      category: '12 大核心語氣詞',
      module: 'mastery',
      tag: item.region,
      note: `${item.zh}｜提醒：${item.trap}`,
    });
    setSaved(prev => ({ ...prev, [item.id]: nowSaved }));
  };

  const filteredFriends = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HANVIET_FALSE_FRIENDS;
    return HANVIET_FALSE_FRIENDS.filter(item =>
      [item.vi, item.han, item.trap, item.actual, item.rightEx].some(field => field.toLowerCase().includes(q)));
  }, [query]);

  const filteredNS = useMemo(
    () => (nsCategory === '全部' ? NORTH_SOUTH_ESSENTIALS : NORTH_SOUTH_ESSENTIALS.filter(item => item.category === nsCategory)),
    [nsCategory],
  );

  const toggleFriend = item => {
    const nowSaved = bookmarkService.toggle({
      id: `hanviet_ff_${item.vi}`,
      viet: item.vi,
      zh: item.actual,
      hanViet: item.han,
      category: '漢越假朋友避坑',
      module: 'mastery',
      tag: '假朋友警示',
      note: `${item.trap} → ${item.rightEx}`,
    });
    setSaved(prev => ({ ...prev, [item.vi]: nowSaved }));
  };

  const toggleNS = item => {
    const phrase = `${item.north} / ${item.south}`;
    const nowSaved = bookmarkService.toggle({
      id: item.id,
      viet: phrase,
      zh: item.zh,
      category: `南北越對照・${item.category}`,
      module: 'mastery',
      tag: '南北雙通',
      note: item.note,
    });
    setSaved(prev => ({ ...prev, [item.id]: nowSaved }));
  };

  return <>
    <section className="sf-content">
      <h2>台灣華語者專屬：從小白到母語級的 {TAIWAN_PLAYBOOK.length} 大破局心法</h2>
      <p>照搬給歐美學習者的越語方法，會浪費台灣人最大的兩項天賦（台語入聲韻尾＋60% 漢越詞根），又容易掉進中式語序、慢速聽力斷層與漢越假朋友的陷阱。</p>
      <div className="ms-playbook-list">{TAIWAN_PLAYBOOK.map(card => <article className="ms-item" key={card.id}>
        <span className="ms-level">{card.step}</span>
        <h3>{card.title}</h3>
        <p>{card.summary}</p>
        <ul className="ms-points">{card.points.map(point => <li key={point}>{point}</li>)}</ul>
      </article>)}</div>
    </section>

    <section className="sf-content">
      <div className="ms-stage-banner">
        <div>
          <h2>母語級靈魂密碼：{DISCOURSE_PARTICLES.length} 大核心句尾語氣詞調色盤</h2>
          <p>越南語的禮貌、親疏距離與言外之意全靠句尾小詞定調。點例句即可離線發音、收藏，或切換 6 題情境調色即測。</p>
        </div>
        <button type="button" className={particleQuizMode ? '' : 'sf-primary'} onClick={() => setParticleQuizMode(on => !on)}>
          <HelpCircle size={16} aria-hidden="true" />
          {particleQuizMode ? `返回瀏覽 ${DISCOURSE_PARTICLES.length} 個語氣詞` : `開啟語氣詞情境測驗（${DISCOURSE_PARTICLE_QUIZ.length} 題）`}
        </button>
      </div>

      {particleQuizMode ? <DiscourseParticleQuiz accent={accent} /> : <>
        <div className="ms-filter-row" role="group" aria-label="篩選語氣詞地區">
          {PARTICLE_FILTERS.map(region => <button type="button" key={region} aria-pressed={particleRegion === region}
            onClick={() => setParticleRegion(region)}>{region}</button>)}
        </div>
        <div className="ms-card-grid">{filteredParticles.map(item => <article className="ms-resource-card" key={item.id}>
          <div className="ms-resource-head">
            <strong lang="vi" className="ms-ff-word">{item.particle}</strong>
            <span className="ms-level">{item.tone}</span>
            <span className="ms-chunk-btns">
              <button type="button" aria-label={`播放語氣詞例句：${item.particle}`}
                onClick={() => audioEngine.speak(item.exampleVi, { accent, localFile: modelAudio[item.exampleVi] })}>
                <Volume2 size={15} aria-hidden="true" />
              </button>
              <button type="button" aria-pressed={Boolean(saved[item.id])}
                aria-label={saved[item.id] ? `移出生詞本：${item.particle}` : `收藏語氣詞例句：${item.particle}`}
                onClick={() => toggleParticle(item)}>
                <Bookmark size={15} fill={saved[item.id] ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </span>
          </div>
          <div className="ms-meta-tags"><span>{item.region}</span><span>{item.register}</span></div>
          <p><strong>語用功能：</strong>{item.zh}</p>
          <p lang="vi"><strong>例句：</strong>{item.exampleVi}</p>
          <p className="sf-note">{item.exampleZh}</p>
          <p className="ms-ff-trap">避坑：{item.trap}</p>
        </article>)}</div>
      </>}
    </section>

    <section className="sf-content">
      <div className="ms-stage-banner">
        <div>
          <h2>{HANVIET_FALSE_FRIENDS.length} 大高頻「漢越假朋友」避坑手冊＋即時測驗</h2>
          <p>看得懂漢字不等於越語同義！點選「極速防踩雷測驗」直接檢驗自己會不會掉進直譯陷阱。</p>
        </div>
        <button type="button" className={quizMode ? '' : 'sf-primary'} onClick={() => setQuizMode(on => !on)}>
          <HelpCircle size={16} aria-hidden="true" />
          {quizMode ? `返回瀏覽全部 ${HANVIET_FALSE_FRIENDS.length} 組` : '開啟極速防踩雷測驗（8 題）'}
        </button>
      </div>

      {quizMode ? <FalseFriendQuiz accent={accent} /> : <>
        <label className="sf-field sf-narrow">
          <span><Search size={15} aria-hidden="true" />搜尋假朋友（越文或中文）</span>
          <input type="search" value={query} placeholder="例如：dễ thương、tự ái、方便、博士…" onChange={event => setQuery(event.target.value)} />
        </label>
        <div className="ms-card-grid">{filteredFriends.map(item => <article className="ms-resource-card" key={item.vi}>
          <div className="ms-resource-head">
            <strong lang="vi" className="ms-ff-word">{item.vi}</strong>
            <span className="ms-level">漢字源：{item.han}</span>
            <span className="ms-chunk-btns">
              <button type="button" aria-label={`播放 ${item.vi}`} onClick={() => audioEngine.speak(item.vi, { accent })}>
                <Volume2 size={15} aria-hidden="true" />
              </button>
              <button type="button" aria-pressed={Boolean(saved[item.vi])} aria-label={saved[item.vi] ? `移出生詞本：${item.vi}` : `收藏 ${item.vi}`}
                onClick={() => toggleFriend(item)}>
                <Bookmark size={15} fill={saved[item.vi] ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </span>
          </div>
          <p className="ms-ff-trap">誤區：{item.trap}</p>
          <p><strong>現代實義：</strong>{item.actual}</p>
          <p className="sf-note" lang="vi">{item.rightEx}</p>
        </article>)}</div>
        {filteredFriends.length === 0 && <p className="sf-note">找不到符合「{query}」的假朋友詞條。</p>}
      </>}
    </section>

    <section className="sf-content">
      <h2>南北越 {NORTH_SOUTH_ESSENTIALS.length} 組必懂高頻對照詞（雙音發音＋一鍵收藏）</h2>
      <p>想達到真正母語級聽說，一定要成對記住河內標準用語與西貢高頻口語，避免聽 Podcast 或逛市場時「明明會這個意思卻聽不懂」。</p>
      <div className="ms-filter-row" role="group" aria-label="篩選南北越詞彙分類">
        {NS_CATEGORIES.map(cat => <button type="button" key={cat} aria-pressed={nsCategory === cat} onClick={() => setNsCategory(cat)}>{cat}</button>)}
      </div>
      <div className="ms-table-wrap">
        <table className="ms-table">
          <thead><tr><th>北越（河內）</th><th>南越（西貢）</th><th>中文意思</th><th>語用與陷阱提醒</th><th>收藏</th></tr></thead>
          <tbody>{filteredNS.map(item => <tr key={item.id}>
            <td>
              <button type="button" className="ms-inline-play" onClick={() => audioEngine.speak(item.north.split(' / ')[0], { accent: 'north' })}>
                <Volume2 size={14} aria-hidden="true" /><span lang="vi">{item.north}</span>
              </button>
            </td>
            <td>
              <button type="button" className="ms-inline-play" onClick={() => audioEngine.speak(item.south.split(' / ')[0], { accent: 'south' })}>
                <Volume2 size={14} aria-hidden="true" /><span lang="vi">{item.south}</span>
              </button>
            </td>
            <td><strong>{item.zh}</strong></td>
            <td>{item.note}</td>
            <td>
              <button type="button" className="ms-chip-btn" aria-pressed={Boolean(saved[item.id])}
                aria-label={saved[item.id] ? `移出生詞本：${item.zh}` : `收藏南北詞：${item.zh}`} onClick={() => toggleNS(item)}>
                <Bookmark size={14} fill={saved[item.id] ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  </>;
}

export function StudyRoadmapPlanner({ currentStageId, dailyMinutes, accentTrack, onApplySettings, onOpenMaterials }) {
  const [fromStage, setFromStage] = useState(currentStageId || 'p0');
  const [toStage, setToStage] = useState('c2');
  const [minutes, setMinutes] = useState(dailyMinutes || 60);
  const [track, setTrack] = useState(accentTrack || 'both');
  const [status, setStatus] = useState('');

  const roadmap = useMemo(() => buildStudyRoadmap({
    currentStage: fromStage, targetStage: toStage, dailyMinutes: minutes, accentTrack: track,
  }), [fromStage, toStage, minutes, track]);

  const totalUnitsInRange = roadmap.stagesIncluded.reduce((sum, stage) => sum + stage.units.length, 0);

  const applyToProfile = () => {
    onApplySettings({ startStage: fromStage, minutes, accentTrack: track });
    setStatus(`已套用設定：起點「${roadmap.from.name}」、每日 ${minutes} 分鐘、口音策略「${roadmap.accent.short}」。`);
  };

  const copyPlan = async () => {
    try {
      await navigator.clipboard.writeText(exportRoadmapMarkdown(roadmap));
      setStatus('已複製完整 Markdown 學習計畫與書單，可貼入 Notion、Obsidian 或學習筆記。');
    } catch {
      setStatus('瀏覽器不允許直接複製，請改用「下載學習計畫」。');
    }
  };

  const downloadPlan = () => {
    const markdown = exportRoadmapMarkdown(roadmap);
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), {
      href: url,
      download: `viet-roadmap-${roadmap.from.id}-to-${roadmap.to.id}.md`,
    });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('已下載個人化學習方案（.md）。');
  };

  return <>
    <section className="sf-content">
      <h2>個人化「小白 → 母語級」時程與週課表生成器</h2>
      <p>輸入你的起點、目標程度、每日時間與口音需求，自動試算達標時程、每日聽說讀寫分鐘配比與週一至週日執行清單。</p>
      <div className="sf-filters">
        <label className="sf-field">目前程度
          <select value={fromStage} onChange={event => {
            const nextFrom = event.target.value;
            setFromStage(nextFrom);
            const fromIdx = STAGES.findIndex(item => item.id === nextFrom);
            const toIdx = STAGES.findIndex(item => item.id === toStage);
            if (toIdx < fromIdx) setToStage(STAGES[STAGES.length - 1].id);
          }}>
            {STAGES.map(stage => <option key={stage.id} value={stage.id}>{stage.cefr}・{stage.name}</option>)}
          </select>
        </label>
        <label className="sf-field">目標程度
          <select value={roadmap.to.id} onChange={event => setToStage(event.target.value)}>
            {STAGES.filter((_, idx) => idx >= STAGES.findIndex(item => item.id === fromStage)).map(stage =>
              <option key={stage.id} value={stage.id}>{stage.cefr}・{stage.name}</option>)}
          </select>
        </label>
        <label className="sf-field">每日可投入時間
          <select value={minutes} onChange={event => setMinutes(Number(event.target.value))}>
            {DAILY_MINUTES.map(value => <option key={value} value={value}>{value} 分鐘／天</option>)}
          </select>
        </label>
        <label className="sf-field">口音目標
          <select value={track} onChange={event => setTrack(event.target.value)}>
            {ACCENT_TRACKS.map(item => <option key={item.id} value={item.id}>{item.short}</option>)}
          </select>
        </label>
      </div>

      <div className="sf-stat-grid">
        <section>
          <span>預估達標時程（每天 {minutes} 分鐘）</span>
          <strong>{roadmap.monthsMin}–{roadmap.monthsMax} 個月</strong>
          <span>約 {roadmap.weeksMin}–{roadmap.weeksMax} 週（每週 {((minutes * 7) / 60).toFixed(1)} 小時）</span>
        </section>
        <section>
          <span>華語母語者規劃估算</span>
          <strong>{roadmap.zhAdjustedHours.toLocaleString()} 小時</strong>
          <span>一般標準參照約 {roadmap.standardHours.toLocaleString()} 小時</span>
        </section>
        <section>
          <span>目標詞彙覆蓋</span>
          <strong>{roadmap.to.words.toLocaleString()} 詞</strong>
          <span>涵蓋 {roadmap.stagesIncluded.length} 個階段・{totalUnitsInRange} 個主線單元</span>
        </section>
      </div>

      <h3>目前階段（{roadmap.from.cefr}・{roadmap.from.name}）每日聽說讀寫配比</h3>
      <dl className="sf-skill-grid">
        {SKILL_ORDER.map(skill => <div key={skill}>
          <dt>{SKILL_NAMES[skill]}（{roadmap.ratio[skill]}%）</dt>
          <dd><strong>每日約 {roadmap.split[skill]} 分鐘</strong></dd>
        </div>)}
      </dl>

      <div className="sf-actions">
        <button type="button" className="sf-primary" onClick={applyToProfile}><Check size={16} aria-hidden="true" />套用到我的課程計畫</button>
        <button type="button" onClick={downloadPlan}><Download size={16} aria-hidden="true" />下載 Markdown 學習方案</button>
        <button type="button" onClick={copyPlan}><Copy size={16} aria-hidden="true" />複製學習方案</button>
        <button type="button" onClick={onOpenMaterials}><Compass size={16} aria-hidden="true" />查看各階段書影音清單</button>
      </div>
      {status && <p className="sf-note" role="status">{status}</p>}
    </section>

    <section className="sf-content">
      <h2>週一至週日執行課表（{roadmap.from.cefr}・每日 {roadmap.dailyMinutes} 分鐘）</h2>
      <div className="ms-weekly-grid">{roadmap.weekly.map(item => <article className="ms-item" key={item.day}>
        <div className="ms-resource-head">
          <span className="ms-level">{item.day}</span>
          <strong>{item.focus}</strong>
          <small className="sf-note">{item.minutes} 分鐘</small>
        </div>
        <ul className="ms-points">{item.tasks.map(task => <li key={task}>{task}</li>)}</ul>
      </article>)}</div>
      <p className="sf-note"><Sparkles size={14} aria-hidden="true" /> 週日固定保留「真人回饋＋真實世界驗收」，才能確保聽說讀寫均衡推進，不會只會讀寫不會開口。</p>
    </section>
  </>;
}
