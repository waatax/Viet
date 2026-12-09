import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BarChart3, BookOpen, CalendarCheck, ChevronLeft, Clock3, Layers3, MessagesSquare, Puzzle } from 'lucide-react';
import { CORE_SENTENCES, DAILY_SENTENCES, SENTENCE_BY_ID } from '../data/sentenceFirst.js';
import { loadSentenceProgress, makeSentencePlan, PLAN_MINUTES, recordSentenceProgress, SENTENCE_STORAGE, sentenceDashboard, SKILLS, dueSentenceReviews, isSentenceComplete } from '../services/sentenceFirstProgress.js';
import { DailySentenceLibrary, SentenceConversation, SentenceMaterial, SentencePatterns, SentenceShadow } from './SentenceFirstActivities';
import SentenceFirstDashboard from './SentenceFirstDashboard';
import { SentencePractice } from './SentenceFirstPractice';
import { audioEngine } from '../services/audioEngine';
import './SentenceFirstStudio.css';

const tabs = [
  ['today', '今日計畫', CalendarCheck], ['core', '核心 30', BookOpen],
  ['daily', '生活 300', Layers3], ['training', '練習', Puzzle],
  ['dialog', '情境對話', MessagesSquare], ['dashboard', '學習紀錄', BarChart3],
];
const modes = [
  ['flash', '記憶卡', 'recall'], ['listen', '聽力選擇', 'listen'], ['dictate', '聽寫', 'listen'],
  ['speak', '口說', 'speak'], ['shadow', '跟讀', 'speak'], ['arrange', '詞塊排序', 'apply'], ['patterns', '句型生成', 'apply'],
];
const reviewModes = { read: 'flash', recall: 'type', listen: 'listen', speak: 'speak', apply: 'arrange' };
const modeNames = { ...Object.fromEntries(modes.map(([id, label]) => [id, label])), type: '主動回想', learn: '學一句，再回想', context: '情境回應' };
const kindNames = { due: '到期複習', new: '新句', use: '情境應用', practice: '能力練習' };

function useSentenceProgress() {
  const [state, setState] = useState(loadSentenceProgress);
  const [saveFailed, reportError] = useState(false);
  const current = useRef(state);
  const pending = useRef([]);
  useEffect(() => {
    const update = event => {
      if (event.key !== SENTENCE_STORAGE || pending.current.length) return;
      current.current = loadSentenceProgress();
      setState(current.current);
    };
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);
  function commit(event) {
    const timed = { event, time: Date.now() };
    const save = () => {
      const updates = [...pending.current, timed];
      let next = current.current;
      try {
        next = updates.reduce((data, update) => recordSentenceProgress(data, update.event, update.time), loadSentenceProgress());
        localStorage.setItem(SENTENCE_STORAGE, JSON.stringify(next));
        pending.current = [];
        reportError(false);
      } catch {
        next = recordSentenceProgress(current.current, event, timed.time);
        pending.current = updates;
        reportError(true);
      }
      current.current = next;
      setState(next);
    };
    if (navigator.locks?.request) navigator.locks.request(SENTENCE_STORAGE, save).catch(save);
    else save();
  }
  return [state, commit, saveFailed];
}

export default function SentenceFirstStudio({ view, sentenceId, accent, onNavigate }) {
  const [state, commit, saveFailed] = useSentenceProgress();
  const [plan, setPlan] = useState(null);
  const [drill, setDrill] = useState(null);
  const [practiceMode, setPracticeMode] = useState('flash');
  const [direction, setDirection] = useState('recall');
  const [searchSet, setSearchSet] = useState('core');
  const [clock, setClock] = useState(Date.now());
  const heading = useRef(null);
  const section = useRef(null);
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    setDrill(null);
  }, [view, sentenceId]);
  const active = view || 'today';
  const due = dueSentenceReviews(state, clock);
  const core = CORE_SENTENCES.find(item => item.id === sentenceId)
    || CORE_SENTENCES.find(item => !isSentenceComplete(state.cards[item.id])) || CORE_SENTENCES[0];

  const focusPractice = () => requestAnimationFrame(() => heading.current?.focus());
  function navigate(tab, id) {
    audioEngine.stop();
    setDrill(null);
    onNavigate(tab, id);
    requestAnimationFrame(() => section.current?.focus());
  }
  function openDrill(item, mode, skill, deck) {
    audioEngine.stop();
    const pool = deck?.length ? deck : [item];
    setDrill({ tasks: pool.map(row => ({ id: row.id, mode, skill })), index: 0 });
    focusPractice();
  }
  function launchPlan() {
    setPlan({ tasks: makeSentencePlan(state), index: 0 });
    navigate('today');
    focusPractice();
  }
  function favorite(id) { commit({ type: 'favorite', id }); }
  const materialProps = item => {
    const favoriteId = item.dailyId || item.id;
    return { item, accent, favorite: Boolean(state.favorites[favoriteId]), onFavorite: () => favorite(favoriteId), onPractice: openDrill, onNavigate: navigate };
  };
  const session = drill || (active === 'today' ? plan : null);
  const task = session?.tasks[session.index];
  const done = Boolean(session) && !task;
  const item = task && SENTENCE_BY_ID[task.id];
  const advance = () => {
    (drill ? setDrill : setPlan)(current => ({ ...current, index: current.index + 1 }));
    focusPractice();
  };
  const stop = () => {
    if (drill) setDrill(null);
    else setPlan(null);
    requestAnimationFrame(() => section.current?.focus());
  };
  const switchMode = (mode, skill) => {
    audioEngine.stop();
    (drill ? setDrill : setPlan)(current => ({
      ...current, tasks: current.tasks.map((entry, index) => index === current.index ? { ...entry, mode, skill } : entry),
    }));
    focusPractice();
  };

  return <div className="sentence-first">
    <header className="sf-hero">
      <div>
        <h1>越語短句練習</h1>
        <p>先學一句生活裡用得到的越南語。聽懂、說出來，再換一個詞試試看。</p>
        <div className="sf-actions"><button className="sf-primary" type="button" onClick={launchPlan}>
          <CalendarCheck size={19} aria-hidden="true" />{plan?.tasks[plan.index] ? '重新安排今日計畫' : '開始今日計畫'}
        </button>
        {plan?.tasks[plan.index] && active !== 'today' && <button type="button" onClick={() => navigate('today')}>回到進行中的計畫</button>}</div>
      </div>
      <figure><img alt="" src={import.meta.env.BASE_URL + 'images/scenarios/cafe.jpg'} width="600" height="415" /></figure>
    </header>

    <nav className="sf-navigation" aria-label="短句訓練單元">
      {tabs.map(([id, label, Icon]) => <button type="button" aria-current={active === id ? 'page' : undefined} key={id}
        onClick={() => navigate(id)}><Icon size={18} aria-hidden="true" /> {label}</button>)}
    </nav>
    {saveFailed && <p className="sf-warn" role="status">目前無法儲存到這個瀏覽器。本次仍可練習，關閉頁面前請確認儲存空間與權限。</p>}

    <section className="sf-content" aria-label="越語短句單元內容">
      <h2 tabIndex={-1} ref={section}>{tabs.find(([id]) => id === active)?.[1]}</h2>
      {session ? <div className="sf-session">
        <div className="sf-session-bar"><button type="button" onClick={stop}><ChevronLeft size={17} aria-hidden="true" />回到單元</button>
          <span>{task ? `${session.index + 1} / ${session.tasks.length}` : `${session.tasks.length} / ${session.tasks.length}`}</span>
          <progress max={Math.max(1, session.tasks.length)} value={session.index} aria-label="練習進度" />
        </div>
        {done ? <div className="sf-reference"><h3 ref={heading} tabIndex={-1}>這輪練習完成</h3>
          <p>到期的句子會出現在學習紀錄和下一次計畫。</p>
          <button type="button" className="sf-primary" onClick={() => navigate('dashboard')}>查看學習紀錄</button>
          <button type="button" onClick={stop}>回到單元</button>
        </div> : <>
          <h3 ref={heading} tabIndex={-1}>{modeNames[task.mode]}{task.kind && '・' + kindNames[task.kind]}</h3>
          {task.mode === 'learn' ? <div>
            <SentenceMaterial {...materialProps(item)} onPractice={(_, mode, skill) => switchMode(mode, skill)} />
            <p className="sf-note">先讀懂語塊。準備好後，遮住越文試著說出整句。</p>
          </div> : task.mode === 'shadow' ? <SentenceShadow key={session.index + item.id} item={item} accent={accent} onAnswer={commit} onNext={advance} />
            : <SentencePractice key={session.index + item.id + task.mode + task.skill} mode={task.mode} item={item}
              skill={task.skill} accent={accent} turn={task.turn} card={state.cards[item.id]?.[task.skill]} onAnswer={commit}
              onNext={advance} onTextFallback={() => switchMode('flash', 'read')} />}
          <button type="button" className="sf-skip" onClick={advance}>這題先跳過</button>
        </>}
      </div> : null}
      <div className="sf-unit" hidden={Boolean(session)}>
        {active === 'today' && <div className="sf-today">
          <label className="sf-field sf-narrow"><span><Clock3 size={17} aria-hidden="true" /> 每日練習時間</span>
            <select value={state.minutes} onChange={event => commit({ type: 'minutes', value: Number(event.target.value) })}>
              {PLAN_MINUTES.map(minutes => <option key={minutes} value={minutes}>{minutes} 分鐘</option>)}
            </select></label>
          <p>{due.length ? `今天有 ${due.length} 項能力可複習。` : '目前沒有到期複習。'} 系統會依最近作答調整新句數量。</p>
          <button className="sf-primary" type="button" onClick={launchPlan}>安排並開始 <ArrowRight size={17} aria-hidden="true" /></button>
          <div className="sf-next">
            <div><h3>循序練核心句型</h3><p>{core.zh}</p></div>
            <button type="button" onClick={() => navigate('core', core.id)}>從下一個核心句開始</button>
          </div>
        </div>}
        {active === 'core' && <div className="sf-core">
          <label className="sf-field">核心句型<select value={core.id} onChange={event => navigate('core', event.target.value)}>
            {CORE_SENTENCES.map(item => <option key={item.id} value={item.id}>{item.order}. {item.zh}{isSentenceComplete(state.cards[item.id]) ? ' ✓' : ''}</option>)}
          </select></label>
          <SentenceMaterial {...materialProps(core)} onMove={offset => navigate('core', CORE_SENTENCES[core.order - 1 + offset].id)} />
        </div>}
        {active === 'daily' && <DailySentenceLibrary key={sentenceId || 'library'} items={DAILY_SENTENCES} initial={sentenceId}
          state={state} accent={accent} onFavorite={favorite} onPractice={openDrill} onNavigate={navigate} />}
        {active === 'training' && <div className="sf-training">
          <div className="sf-actions" aria-label="練習方式">{modes.map(([id, label]) => <button key={id} type="button" aria-pressed={id === practiceMode}
            onClick={() => setPracticeMode(id)}>{label}</button>)}</div>
          {practiceMode === 'patterns' ? <SentencePatterns accent={accent} onAnswer={commit} onPractice={openDrill} /> : <>
            <div className="sf-filters">
              <label className="sf-field sf-narrow">練習範圍<select value={searchSet} onChange={event => setSearchSet(event.target.value)}>
                <option value="core">核心 30 句</option><option value="daily">生活 300 句</option>
              </select></label>
              {practiceMode === 'flash' && <label className="sf-field sf-narrow">記憶卡方向<select value={direction} onChange={event => setDirection(event.target.value)}>
                <option value="recall">中文 → 越文</option><option value="read">越文 → 中文</option>
              </select></label>}
            </div>
            <button type="button" className="sf-primary" onClick={() => {
              const deck = searchSet === 'daily' ? DAILY_SENTENCES : CORE_SENTENCES;
              const skill = practiceMode === 'flash' ? direction : modes.find(([id]) => id === practiceMode)[2];
              const weak = new Set(due.filter(entry => entry.skill === skill).map(entry => entry.id));
              const pending = deck.filter(row => weak.has(row.id));
              const queue = [...pending, ...deck.filter(row => !weak.has(row.id))];
              openDrill(queue[0], practiceMode, skill, queue);
            }}>開始{modeNames[practiceMode]} <ArrowRight size={17} aria-hidden="true" /></button>
          </>}
        </div>}
        {active === 'dialog' && <SentenceConversation accent={accent} state={state} onAnswer={commit} onScene={id => commit({ type: 'scene', id })} />}
        {active === 'dashboard' && <SentenceFirstDashboard stats={sentenceDashboard(state, clock)} state={state}
          onPlan={launchPlan} onPractice={entry => openDrill(SENTENCE_BY_ID[entry.id], reviewModes[entry.skill], entry.skill)} />}
      </div>
    </section>
  </div>;
}
