import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BookOpen, CalendarClock, Check, ChevronLeft, Compass, Download, GraduationCap, Map, RotateCcw, Sparkles, Upload,
} from 'lucide-react';
import { COURSE_BY_ID } from '../data/mastery/course.js';
import { ACCENT_TRACKS, STAGE_MATERIALS } from '../data/mastery/materials.js';
import { PLACEMENT } from '../data/mastery/placement.js';
import { SKILL_NAMES, STAGE_BY_ID, STRANDS } from '../data/mastery/stages.js';
import {
  DAILY_MINUTES, errorProfile, exportProgress, isUnitDone, loadMastery, MASTERY_STORAGE,
  masteryOverview, readBackup, SKILL_ORDER, skillProgress, todayPlan, updateMastery,
} from '../services/masteryEngine.js';
import { audioEngine } from '../services/audioEngine';
import { ListenStep, PlacementStep, ReadStep, ReviewStep, SpeakStep, WriteStep } from './MasteryActivities';
import { MaterialsBlueprint, StudyRoadmapPlanner, TaiwanPlaybook } from './MasteryBlueprint';
import './SentenceFirstStudio.css';
import './MasteryStudio.css';

const STEPS = { listen: ListenStep, read: ReadStep, speak: SpeakStep, write: WriteStep };

const HUB_TABS = [
  { id: 'map', label: '學習地圖', icon: Map },
  { id: 'materials', label: '資料方案', icon: BookOpen },
  { id: 'playbook', label: '母語攻略', icon: Sparkles },
  { id: 'planner', label: '個人計畫', icon: CalendarClock },
  { id: 'placement', label: '程度檢測', icon: GraduationCap },
];

function Backup() {
  const [status, setStatus] = useState('');
  const save = () => {
    const url = URL.createObjectURL(new Blob([exportProgress(localStorage)], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `viet-progress-${new Date().toISOString().slice(0, 10)}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('已下載備份。');
  };
  const restore = async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      const entries = readBackup(await file.text());
      if (!window.confirm(`備份內有 ${entries.length} 項紀錄。還原會覆蓋這個瀏覽器的同名紀錄，確定嗎？`)) return;
      entries.forEach(([key, value]) => localStorage.setItem(key, value));
      window.location.reload();
    } catch { setStatus('無法還原，請選擇由本站下載的備份檔。'); }
  };
  return <section className="sf-content"><h2>備份學習紀錄</h2>
    <p>紀錄只存在這個瀏覽器。這是一段很長的路，建議每月備份一次，換裝置時也能帶走。</p>
    <div className="sf-actions"><button type="button" onClick={save}><Download size={17} aria-hidden="true" />下載備份</button>
      <label className="ms-upload"><Upload size={17} aria-hidden="true" />還原備份<input type="file" accept="application/json,.json" onChange={restore} /></label></div>
    <p className="sf-note" role="status">{status}</p>
  </section>;
}

export default function MasteryStudio({ view, unitId, accent, onNavigate, onOpen }) {
  const [state, setState] = useState(loadMastery);
  const [saveFailed, setSaveFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const heading = useRef(null);
  const first = useRef(true);
  const overview = masteryOverview(state);
  const skills = skillProgress(state);
  const diagnosis = errorProfile(state);
  const unit = COURSE_BY_ID[unitId];
  // Reads storage first so a second tab does not lose the other tab's progress.
  const latest = useRef(state);
  const commit = event => {
    let next;
    try {
      next = updateMastery(saveFailed ? latest.current : loadMastery(localStorage), event);
      localStorage.setItem(MASTERY_STORAGE, JSON.stringify(next));
      setSaveFailed(false);
    } catch {
      next = updateMastery(latest.current, event);
      setSaveFailed(true);
    }
    latest.current = next;
    setState(next);
  };
  useEffect(() => {
    setAttempt(0);
    if (first.current) first.current = false;
    else requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    return () => audioEngine.stop();
  }, [view, unitId]);

  const warning = saveFailed && <p className="sf-warn" role="status">這個瀏覽器目前無法儲存進度，本次仍可練習。</p>;
  const back = <button type="button" onClick={() => onOpen()}><ChevronLeft size={17} aria-hidden="true" />回學習地圖</button>;

  if (unit) {
    const record = state.units[unit.id];
    const skill = view === 'review' || SKILL_ORDER.includes(view) ? view : 'listen';
    const Step = STEPS[skill];
    const stage = STAGE_BY_ID[unit.stage];
    const nextSkill = skill === 'review' ? null : SKILL_ORDER[SKILL_ORDER.indexOf(skill) + 1];
    return <div className="sentence-first mastery">
      <div className="sf-actions">
        {back}
        <button type="button" onClick={() => onOpen({ view: 'materials' })}><Compass size={16} aria-hidden="true" />本階段資料方案</button>
      </div>
      {warning}
      <header className="ms-unit-head"><p className="sf-note">{stage.cefr}・{stage.name}</p>
        <h1 ref={heading} tabIndex={-1}>{unit.title}</h1><p lang="vi">{unit.viTitle}</p></header>
      <nav className="sf-navigation" aria-label="單元步驟">
        {SKILL_ORDER.map(item => <button type="button" key={item} aria-current={skill === item ? 'page' : undefined} onClick={() => onOpen({ unit: unit.id, view: item })}>
          {record?.skills?.[item]?.passed && <Check size={16} aria-label="已通過" />}{SKILL_NAMES[item]}</button>)}
        {record?.due && <button type="button" aria-current={skill === 'review' ? 'page' : undefined} onClick={() => onOpen({ unit: unit.id, view: 'review' })}>複習</button>}
      </nav>
      <section className="sf-content ms-step" key={`${unit.id}${skill}${attempt}`}>
        {skill === 'review' ? <ReviewStep unit={unit} step={record?.step} accent={accent} onResult={score => commit({ type: 'review', unit: unit.id, score })} />
          : <Step unit={unit} accent={accent} onResult={(score, passed, errors) => commit({ type: 'skill', unit: unit.id, skill, score, passed, errors })} />}
      </section>
      <div className="sf-actions">
        <button type="button" onClick={() => { audioEngine.stop(); setAttempt(attempt + 1); window.scrollTo({ top: 0 }); }}><RotateCcw size={16} aria-hidden="true" />重做這一步</button>
        {nextSkill && <button type="button" className="sf-primary" onClick={() => onOpen({ unit: unit.id, view: nextSkill })}>下一步：{SKILL_NAMES[nextSkill]}<ArrowRight size={17} aria-hidden="true" /></button>}
        {!nextSkill && overview.unit && overview.unit.id !== unit.id && <button type="button" className="sf-primary" onClick={() => onOpen({ unit: overview.unit.id, view: overview.skill })}>下一單元：{overview.unit.title}<ArrowRight size={17} aria-hidden="true" /></button>}
      </div>
    </div>;
  }

  const activeHub = HUB_TABS.some(tab => tab.id === view) ? view : 'map';
  const plan = todayPlan(state);
  const accentInfo = ACCENT_TRACKS.find(item => item.id === state.accentTrack) || ACCENT_TRACKS[0];

  return <div className="sentence-first mastery">
    <header className="sf-hero"><div>
      <h1 ref={heading} tabIndex={-1}>從零到近母語</h1>
      <p>七個階段、28 個聽說讀寫主線單元，加上台灣華語者專屬的學習資料方案、漢越假朋友避坑與個人化週課表。</p>
      <div className="sf-actions">
        {overview.unit && <button type="button" className="sf-primary" onClick={() => onOpen({ unit: overview.unit.id, view: overview.skill })}>{overview.started ? '繼續主線學習' : '從零開始'}<ArrowRight size={18} aria-hidden="true" /></button>}
        <button type="button" onClick={() => onOpen({ view: 'materials' })}>看學習資料方案</button>
        <button type="button" onClick={() => onOpen({ view: 'placement' })}>先檢測程度</button>
      </div>
    </div><figure><img alt="" src={import.meta.env.BASE_URL + 'images/scenarios/market.jpg'} width="600" height="415" /></figure></header>

    <nav className="sf-navigation" aria-label="從零到近母語功能分頁">
      {HUB_TABS.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-current={activeHub === id ? 'page' : undefined}
        onClick={() => onOpen(id === 'map' ? undefined : { view: id })}>
        <Icon size={17} aria-hidden="true" />{label}
      </button>)}
    </nav>
    {warning}

    {activeHub === 'placement' && <section className="sf-content">
      <h2>程度檢測</h2>
      {result ? <div className="sf-reference"><h3>建議從「{STAGE_BY_ID[result].name}（{STAGE_BY_ID[result].cefr}）」開始</h3>
        <p>{STAGE_BY_ID[result].promise}</p>
        <p className="sf-note">檢測只涵蓋聽力與閱讀。如果開口或寫作較弱，從前一階段開始會更穩。也可以接著到「資料方案」查看該階段的精選書影音。</p>
        <div className="sf-actions"><button type="button" className="sf-primary" onClick={() => {
          commit({ type: 'start', stage: result });
          setResult(null);
          onOpen({ unit: STAGE_BY_ID[result].units[0].id, view: 'listen' });
        }}>從這裡開始<ArrowRight size={17} aria-hidden="true" /></button>
        <button type="button" onClick={() => {
          commit({ type: 'start', stage: result });
          setResult(null);
          onOpen({ view: 'planner' });
        }}>產生個人化學習計畫</button>
        <button type="button" onClick={() => { setResult(null); setAttempt(attempt + 1); }}><RotateCcw size={16} aria-hidden="true" />重測</button></div>
      </div> : <PlacementStep key={attempt} items={PLACEMENT} accent={accent} onDone={setResult} />}
    </section>}

    {activeHub === 'materials' && <MaterialsBlueprint
      currentStageId={overview.current.id}
      accentTrack={state.accentTrack}
      onChangeAccent={value => commit({ type: 'accent', value })}
      onNavigate={onNavigate}
      onOpenUnit={id => onOpen({ unit: id, view: 'listen' })}
    />}

    {activeHub === 'playbook' && <TaiwanPlaybook accent={accent} />}

    {activeHub === 'planner' && <StudyRoadmapPlanner
      currentStageId={overview.current.id}
      dailyMinutes={state.minutes}
      accentTrack={state.accentTrack}
      onApplySettings={({ startStage, minutes, accentTrack }) => {
        commit({ type: 'start', stage: startStage });
        commit({ type: 'minutes', value: minutes });
        commit({ type: 'accent', value: accentTrack });
      }}
      onOpenMaterials={() => onOpen({ view: 'materials' })}
    />}

    {activeHub === 'map' && <>
      <section className="sf-content"><h2>今天的安排</h2>
        <div className="sf-filters">
          <label className="sf-field">可用時間<select value={state.minutes} onChange={event => commit({ type: 'minutes', value: Number(event.target.value) })}>
            {DAILY_MINUTES.map(minutes => <option key={minutes} value={minutes}>{minutes} 分鐘</option>)}</select></label>
          <label className="sf-field">口音策略<select value={state.accentTrack} onChange={event => commit({ type: 'accent', value: event.target.value })}>
            {ACCENT_TRACKS.map(track => <option key={track.id} value={track.id}>{track.short}</option>)}</select></label>
        </div>
        <p className="sf-note">目前口音策略（{accentInfo.short}）：{accentInfo.strategy}</p>
        <ol className="ms-plan">{plan.map((item, index) => <li key={index}><button type="button" onClick={() => (item.kind === 'support' ? onNavigate(item.tab)
          : onOpen({ unit: item.unit.id, view: item.kind === 'review' ? 'review' : item.skill }))}>
          <span>{item.minutes} 分</span>
          <strong>{item.kind === 'review' ? `複習・${item.unit.title}` : item.kind === 'unit' ? `${item.unit.title}・${SKILL_NAMES[item.skill]}` : item.label}</strong>
          <small>{item.kind === 'review' ? '到期' : item.kind === 'unit' ? '主線' : STRANDS[item.strand]}</small><ArrowRight size={16} aria-hidden="true" />
        </button></li>)}</ol>
      </section>

      <section className="sf-content"><h2>聽・說・讀・寫四維能力儀表板</h2>
        <p>累計完成 <strong>{skills.totalStepsDone} / {skills.totalStepsPossible}</strong> 個四技能關卡（共 {overview.done} / {overview.total} 個完整單元）。</p>
        <dl className="sf-skill-grid">
          {SKILL_ORDER.map(skill => {
            const stat = skills.bySkill[skill];
            return <div key={skill}>
              <dt>{SKILL_NAMES[skill]}（{stat.passed} / {stat.total}）</dt>
              <dd>
                <progress max={stat.total} value={stat.passed} aria-label={`${SKILL_NAMES[skill]}完成度`} />
                <small>{stat.attempted ? `已練 ${stat.attempted} 單元・平均最高 ${Math.round(stat.avgBest * 100)}%` : '尚未開始'}</small>
              </dd>
            </div>;
          })}
        </dl>
        {diagnosis.total > 0 ? <div className="sf-reference ms-diagnosis">
          <strong>弱項錯因即時診斷（累計 {diagnosis.total} 處聽寫差異）</strong>
          <p>{diagnosis.advice}</p>
          <p className="sf-note">聲調 {diagnosis.counts.tone}・母音／đ {diagnosis.counts.mark}・用字 {diagnosis.counts.wrong}・漏字 {diagnosis.counts.missing}・多字 {diagnosis.counts.extra}</p>
          <div className="sf-actions">
            <button type="button" className="sf-primary" onClick={() => onNavigate(diagnosis.drillTab)}>{diagnosis.drillLabel}<ArrowRight size={16} aria-hidden="true" /></button>
            <button type="button" onClick={() => commit({ type: 'resetErrors' })}>歸零錯因統計</button>
          </div>
        </div> : <p className="sf-note">完成任一單元「聽」步驟後，這裡會自動分析你的聲調、母音／đ 與用字錯因，並推薦對應特訓模組。</p>}
      </section>

      <section className="sf-content"><h2>七階段學習地圖</h2>
        <p>已完成 {overview.done} / {overview.total} 單元。單元不上鎖，可以依需要跳著學。</p>
        <progress max={overview.total} value={overview.done} aria-label="單元完成度" />
        <div className="ms-stages">{overview.stages.map(({ stage, done, exits, skipped, complete }) => {
          const mat = STAGE_MATERIALS[stage.id];
          return <details key={stage.id} open={stage.id === overview.current.id}>
            <summary><span className="ms-level">{stage.cefr}</span><strong>{stage.name}</strong>
              <span className="sf-note">{complete ? '已達成' : skipped ? '依檢測略過' : `單元 ${done} / 4・驗收 ${exits} / 4`}</span></summary>
            <p>{stage.promise}</p>
            <p className="sf-note"><strong>本階段破局重點：</strong>{mat.bottleneck}</p>
            <ul className="ms-units">{stage.units.map(item => <li key={item.id}><button type="button" onClick={() => onOpen({ unit: item.id, view: SKILL_ORDER.find(name => !state.units[item.id]?.skills?.[name]?.passed) || 'read' })}>
              <span>{isUnitDone(state.units[item.id]) && <Check size={16} aria-label="已完成" />}{item.title}</span>
              <small>{SKILL_ORDER.map(name => `${SKILL_NAMES[name]}${state.units[item.id]?.skills?.[name]?.passed ? '✓' : '·'}`).join(' ')}</small>
            </button></li>)}</ul>
            <dl className="sf-skill-grid">{SKILL_ORDER.map(name => <div key={name}><dt>{SKILL_NAMES[name]}</dt><dd>{stage.can[name]}</dd></div>)}</dl>
            <h3>搭配教材與外部書影音</h3>
            <div className="sf-actions">
              {stage.support.map(item => <button type="button" key={item.tab + item.strand} onClick={() => onNavigate(item.tab)}>{item.label}<small>{STRANDS[item.strand]}</small></button>)}
              <button type="button" onClick={() => onOpen({ view: 'materials' })}><Compass size={15} aria-hidden="true" />查看本階段完整書影音清單</button>
            </div>
            <fieldset className="ms-item"><legend>走進真實世界，做到再打勾</legend>
              {stage.exit.map((task, index) => <label className="ms-check" key={task}><input type="checkbox" checked={Boolean(state.exits[stage.id]?.[index])} onChange={() => commit({ type: 'exit', stage: stage.id, index })} />{task}</label>)}</fieldset>
            <p className="sf-note">累計約 {stage.hours.toLocaleString()} 小時、認得約 {stage.words.toLocaleString()} 詞（本站規劃估算）</p>
          </details>;
        })}</div>
      </section>

      <section className="sf-content"><h2>這套課程怎麼練（Paul Nation 四股理論 × 台灣華語優勢）</h2>
        <ul className="ms-points">
          <li><b>時間分四份。</b>理解內容、表達想法、學形式、練流暢，長期大致各佔四分之一。只背單字或只看影片都會偏掉。</li>
          <li><b>先聽再看，先寫再對。</b>先靠自己回想，錯在哪裡才看得清楚；聽寫與寫作框皆內建 Telex 鍵盤，免額外安裝就能練完整聲調。</li>
          <li><b>間隔複習。</b>單元完成後隔 1、3、7、21、60 天回來。忘了就從一天重新開始。</li>
          <li><b>B1 以後以真實材料為主。</b>站內課文負責示範方法，數量要靠「資料方案」裡的真實新聞、書刊、Podcast、會議和母語朋友補足。</li>
        </ul>
        <h3>關於「母語等級」</h3>
        <p>網站無法單獨把人帶到近母語，也無法認證程度。常被引用的美國外交學院（FSI）估計是：英語母語者約需 1,100 個課堂小時，才能達到專業工作能力（B2–C1），近母語還需要多年真實使用。台灣華語使用者因漢越詞與台語入聲韻尾具先天優勢，閱讀與詞彙可明顯提速，但聲調精準度、南北口音切換與語用仍需靠真人回饋。</p>
        <p className="sf-note">課文由 AI 撰寫，尚未經越南語母語者逐篇校閱，發現不自然的句子請以母語者說法為準。新聞、公司與數據皆為虛構。音檔是合成語音，南部腔請搭配「資料方案」中的南越真人影片。階段參照
          <a href="https://thuvienphapluat.vn/van-ban/Giao-duc/Thong-tu-17-2015-TT-BGDDT-ban-hanh-Khung-nang-luc-tieng-Viet-dung-cho-nguoi-nuoc-ngoai-289134.aspx" target="_blank" rel="noreferrer">越南教育部外國人越語能力六級架構</a>，課程對應由本站自行編排。</p>
      </section>
      <Backup />
    </>}
  </div>;
}
