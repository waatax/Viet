import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BookOpen, CalendarClock, Check, ChevronLeft, Compass, Download, GraduationCap, Map, RotateCcw, Sparkles, Upload,
} from 'lucide-react';
import { COURSE_BY_ID } from '../data/mastery/course.js';
import { ACCENT_TRACKS } from '../data/mastery/materials.js';
import { PLACEMENT } from '../data/mastery/placement.js';
import { SKILL_NAMES, STAGE_BY_ID, STRANDS } from '../data/mastery/stages.js';
import {
  DAILY_MINUTES, errorProfile, exportProgress, isUnitDone, loadMastery, MASTERY_STORAGE,
  masteryOverview, readBackup, SKILL_ORDER, skillProgress, todayPlan, updateMastery,
} from '../services/masteryEngine.js';
import { collectSiteLearningState } from '../services/unifiedLearningHub.js';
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

function BackupControls() {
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
  return <div className="ms-backup-box">
    <h3>備份與換裝置還原</h3>
    <p className="sf-note">進度僅存於本機瀏覽器，建議每月備份一次。</p>
    <div className="sf-actions">
      <button type="button" onClick={save}><Download size={17} aria-hidden="true" />下載備份</button>
      <label className="ms-upload"><Upload size={17} aria-hidden="true" />還原備份<input type="file" accept="application/json,.json" onChange={restore} /></label>
    </div>
    {status && <p className="sf-note" role="status">{status}</p>}
  </div>;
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
  const siteState = collectSiteLearningState();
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
        {skill === 'review' ? <ReviewStep unit={unit} step={record?.step} accent={accent} onResult={(score, errors) => commit({ type: 'review', unit: unit.id, score, errors })} />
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
      <p>七階段 {overview.total} 個聽說讀寫主線單元，串聯全站教材、台灣華語母語攻略與個人化週課表。</p>
      <div className="sf-actions">
        {overview.unit && <button type="button" className="sf-primary" onClick={() => onOpen({ unit: overview.unit.id, view: overview.skill })}>{overview.started ? '繼續主線學習' : '從零開始'}<ArrowRight size={18} aria-hidden="true" /></button>}
        <button type="button" onClick={() => onOpen({ view: 'materials' })}>看學習資料方案</button>
        <button type="button" onClick={() => onOpen({ view: 'placement' })}>四軸程度檢測</button>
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
      <h2>四軸程度檢測（聽力・閱讀・語法結構・語用文化）</h2>
      {result ? <div className="sf-reference ms-placement-report"><h3>建議從「{STAGE_BY_ID[result.stage].name}（{STAGE_BY_ID[result.stage].cefr}）」開始</h3>
        <p>{STAGE_BY_ID[result.stage].promise}</p>
        <dl className="sf-skill-grid">{result.axes.map(axis => <div key={axis.key}>
          <dt>{axis.label}</dt>
          <dd><strong>{axis.correct} / {axis.total}</strong>（{axis.total ? `${Math.round(axis.rate * 100)}%` : '—'}）</dd>
        </div>)}</dl>
        {result.weakest && <p className="sf-note">優先補強軸向：<strong>{result.weakest.label}</strong>。檢測涵蓋聽、讀、語法結構與語用文化；若開口或長篇寫作較生疏，從前一階段開始會更穩。</p>}
        <div className="sf-actions"><button type="button" className="sf-primary" onClick={() => {
          commit({ type: 'start', stage: result.stage });
          setResult(null);
          onOpen({ unit: STAGE_BY_ID[result.stage].units[0].id, view: 'listen' });
        }}>從這裡開始<ArrowRight size={17} aria-hidden="true" /></button>
        <button type="button" onClick={() => {
          commit({ type: 'start', stage: result.stage });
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
      {/* Unified Daily Cockpit: merges Today's Plan + Cross-Site Due Queue + 4-Skill Bars + Error Diagnosis */}
      <section className="sf-content">
        <div className="ms-stage-banner">
          <div>
            <h2>今日完整學習控制台</h2>
            <p className="sf-note">目前口音策略（{accentInfo.short}）：{accentInfo.strategy}</p>
          </div>
          <div className="ms-cockpit-controls">
            <label className="ms-inline-select">時間
              <select value={state.minutes} onChange={event => commit({ type: 'minutes', value: Number(event.target.value) })}>
                {DAILY_MINUTES.map(minutes => <option key={minutes} value={minutes}>{minutes} 分</option>)}
              </select>
            </label>
            <label className="ms-inline-select">口音
              <select value={state.accentTrack} onChange={event => commit({ type: 'accent', value: event.target.value })}>
                {ACCENT_TRACKS.map(track => <option key={track.id} value={track.id}>{track.short}</option>)}
              </select>
            </label>
          </div>
        </div>

        <ol className="ms-plan">{plan.map((item, index) => <li key={index}><button type="button" onClick={() => (item.kind === 'support' ? onNavigate(item.tab)
          : onOpen({ unit: item.unit.id, view: item.kind === 'review' ? 'review' : item.skill }))}>
          <span>{item.minutes} 分</span>
          <strong>{item.kind === 'review' ? `複習・${item.unit.title}` : item.kind === 'unit' ? `${item.unit.title}・${SKILL_NAMES[item.skill]}` : item.label}</strong>
          <small>{item.kind === 'review' ? '到期' : item.kind === 'unit' ? '主線' : STRANDS[item.strand]}</small><ArrowRight size={16} aria-hidden="true" />
        </button></li>)}</ol>

        {siteState.dueQueue.length > 0 && <div className="ms-due-banner">
          <strong>全站其他教材到期複習（共 {siteState.totalDue} 項）</strong>
          <div className="sf-actions">
            {siteState.dueQueue.map(entry => <button type="button" key={entry.id} className="ms-chip-btn"
              onClick={() => onNavigate(entry.tab, entry.destination)}>
              {entry.label}（{entry.count} {entry.unitText}）<ArrowRight size={14} aria-hidden="true" />
            </button>)}
          </div>
        </div>}

        <dl className="sf-skill-grid">
          {SKILL_ORDER.map(skill => {
            const stat = skills.bySkill[skill];
            return <div key={skill}>
              <dt>{SKILL_NAMES[skill]}（{stat.passed} / {stat.total}）</dt>
              <dd>
                <progress max={stat.total} value={stat.passed} aria-label={`${SKILL_NAMES[skill]}完成度`} />
                <small>{stat.attempted ? `平均最高 ${Math.round(stat.avgBest * 100)}%` : '尚未開始'}</small>
              </dd>
            </div>;
          })}
        </dl>

        {diagnosis.total > 0 && <div className="sf-reference ms-diagnosis">
          <strong>聽寫錯因診斷（累計 {diagnosis.total} 處）</strong>
          <p>{diagnosis.advice}</p>
          <div className="sf-actions">
            <button type="button" className="sf-primary" onClick={() => onNavigate(diagnosis.drillTab)}>{diagnosis.drillLabel}<ArrowRight size={16} aria-hidden="true" /></button>
            <button type="button" className="ms-chip-btn" onClick={() => commit({ type: 'resetErrors' })}>歸零統計</button>
          </div>
        </div>}
      </section>

      <section className="sf-content"><h2>七階段學習地圖</h2>
        <p>已完成 {overview.done} / {overview.total} 單元（{skills.totalStepsDone} / {skills.totalStepsPossible} 個聽說讀寫關卡）。單元不上鎖，可自由跳級或補強。</p>
        <progress max={overview.total} value={overview.done} aria-label="單元完成度" />
        <div className="ms-stages">{overview.stages.map(({ stage, done, exits, skipped, complete }) => <details key={stage.id} open={stage.id === overview.current.id}>
          <summary><span className="ms-level">{stage.cefr}</span><strong>{stage.name}</strong>
            <span className="sf-note">{complete ? '已達成' : skipped ? '依檢測略過' : `單元 ${done} / ${stage.units.length}・驗收 ${exits} / ${stage.exit.length}`}</span></summary>
          <p>{stage.promise}</p>
          <ul className="ms-units">{stage.units.map(item => <li key={item.id}><button type="button" onClick={() => onOpen({ unit: item.id, view: SKILL_ORDER.find(name => !state.units[item.id]?.skills?.[name]?.passed) || 'read' })}>
            <span>{isUnitDone(state.units[item.id]) && <Check size={16} aria-label="已完成" />}{item.title}</span>
            <small>{SKILL_ORDER.map(name => `${SKILL_NAMES[name]}${state.units[item.id]?.skills?.[name]?.passed ? '✓' : '·'}`).join(' ')}</small>
          </button></li>)}</ul>
          <dl className="sf-skill-grid">{SKILL_ORDER.map(name => <div key={name}><dt>{SKILL_NAMES[name]}</dt><dd>{stage.can[name]}</dd></div>)}</dl>
          <h3>搭配教材與外部書影音</h3>
          <div className="sf-actions">
            {stage.support.map(item => <button type="button" key={item.tab + item.strand} onClick={() => onNavigate(item.tab)}>{item.label}<small>{STRANDS[item.strand]}</small></button>)}
            <button type="button" onClick={() => onOpen({ view: 'materials' })}><Compass size={15} aria-hidden="true" />本階段完整書影音</button>
          </div>
          <fieldset className="ms-item"><legend>走進真實世界，做到再打勾</legend>
            {stage.exit.map((task, index) => <label className="ms-check" key={task}><input type="checkbox" checked={Boolean(state.exits[stage.id]?.[index])} onChange={() => commit({ type: 'exit', stage: stage.id, index })} />{task}</label>)}</fieldset>
          <p className="sf-note">累計約 {stage.hours.toLocaleString()} 小時、認得約 {stage.words.toLocaleString()} 詞（本站規劃估算）</p>
        </details>)}</div>
      </section>

      {/* Consolidated Methodology, Honest Limits & Backup Disclosure (eliminates redundant bottom essay walls) */}
      <section className="sf-content">
        <details className="ms-meta-disclosure">
          <summary>課程設計原則、限制說明與學習紀錄備份／還原</summary>
          <div className="ms-meta-body">
            <ul className="ms-points">
              <li><b>時間四股平衡：</b>理解輸入、表達輸出、精準形式、流暢訓練長期各約四分之一；B1 起務必搭配「資料方案」真實書影音與真人回饋。</li>
              <li><b>誠實界線：</b>本站不認證官方程度。FSI 估計英語母語者達專業工作能力（B2–C1）約需 1,100 課堂小時；華語使用者具漢越詞優勢，但聲調與語用仍需長期母語回饋。</li>
              <li><b>教材來源：</b>課文由 AI 編寫並經格式檢查，音檔為合成語音；南部腔請搭配「資料方案」真人影音。階段參照<a href="https://thuvienphapluat.vn/van-ban/Giao-duc/Thong-tu-17-2015-TT-BGDDT-ban-hanh-Khung-nang-luc-tieng-Viet-dung-cho-nguoi-nuoc-ngoai-289134.aspx" target="_blank" rel="noreferrer">越南教育部外國人越語能力六級架構</a>。</li>
            </ul>
            <BackupControls />
          </div>
        </details>
      </section>
    </>}
  </div>;
}
