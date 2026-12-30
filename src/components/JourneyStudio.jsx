import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, Circle, Film, Layers3, Mic, RotateCcw } from 'lucide-react';
import { SCENES_BY_ID } from '../data/conversationJourney';
import { getLifeEpisode, SCENE_EPISODES } from '../data/vietnameseVideoSeries';
import { advanceJourney, formatJourneyDue, loadJourneyPlan, loadJourneyRecord, saveJourneyRecord } from '../services/conversationJourney';
import { applyTelexIfEnabled } from '../utils/vietTelex.js';
import { JourneyAudio, JourneyPatterns, JourneyReading } from './JourneyResources';
import '../styles/conversation-journey.css';

const STUDY_VIEWS = [
  ['practice', '開口練習', Mic], ['reading', '對照閱讀', BookOpen], ['patterns', '替換句型', Layers3], ['review', '到期複習', RotateCcw],
];
const STEP_NAMES = ['先試說', '對照修正', '遮住重說', '換個情境'];
const STEP_BY_STAGE = { attempt: 0, feedback: 1, retry: 2, transfer: 3, check: 3, complete: 4 };

function Model({ text, scene, accent }) {
  return <div className="journey-model">
    <p lang="vi">{text}</p>
    <div className="journey-actions"><JourneyAudio text={text} accent={accent} id={`${scene.id}:model`} label="聽示範" /><JourneyAudio text={text} accent={accent} id={`${scene.id}:model`} label="慢速示範" slow /></div>
  </div>;
}

function ReviewList({ plan, openScene }) {
  const ordered = [...plan.due, ...plan.scenes.filter(item => !plan.due.includes(item))];
  return <section className="journey-panel journey-study-panel" aria-labelledby="review-title">
    <span className="journey-kicker">{plan.goal.name}</span>
    <h2 id="review-title">複習安排</h2>
    <p>{plan.due.length > 0 ? `現在有 ${plan.due.length} 幕可以複習。先試著說，再核對要點。` : '目前沒有到期的情境。你也可以自由挑一幕練習。'}</p>
    <ul className="journey-review-list">
      {ordered.map(({ scene, round, review }) => <li key={scene.id}>
        <button type="button" onClick={() => openScene(scene.id, 'practice')}>
          <span><strong>{scene.title}</strong><small lang="vi">{scene.viTitle}</small></span>
          <span className="journey-review-state">{!['attempt', 'complete'].includes(round.stage) ? '繼續練習' : review ? formatJourneyDue(review.due) : '未開始'} <ChevronRight size={17} aria-hidden="true" /></span>
        </button>
      </li>)}
    </ul>
  </section>;
}

function JourneyRound({ scene, record, update, accent, onNavigate, onNext, onReview, due }) {
  const [answer, setAnswer] = useState('');
  const [transferAnswer, setTransferAnswer] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const heading = useRef(null);
  const focusAfter = useRef(false);
  const { round, review } = record;
  const { stage } = round;
  const step = STEP_BY_STAGE[stage];

  useEffect(() => {
    if (focusAfter.current) {
      heading.current?.focus({ preventScroll: true });
      focusAfter.current = false;
    }
  }, [stage]);

  const go = event => {
    focusAfter.current = true;
    update(event);
  };

  return <section className="journey-panel journey-study-panel" aria-label="情境開口練習">
    <ol className="journey-steps" aria-label="練習步驟">
      {STEP_NAMES.map((label, index) => <li key={label} aria-current={index === step ? 'step' : undefined} data-done={index < step}><span aria-hidden="true">{index < step ? <Check size={14} /> : index + 1}</span>{label}</li>)}
    </ol>

    {stage === 'attempt' && <>
      <span className="journey-kicker">{scene.title}</span>
      <h2 ref={heading} tabIndex={-1}>{scene.prompt}</h2>
      <p>{scene.context}</p>
      <div className="journey-cue"><div><span>對方說</span><p lang="vi">{scene.cue[0]}</p><small>{scene.cue[1]}</small></div><JourneyAudio text={scene.cue[0]} id={`${scene.id}:cue`} accent={accent} label="播放對方的話" /></div>
      <p>大聲試說，或打出你的回答。</p>
      <form onSubmit={event => { event.preventDefault(); go({ type: 'attempt', method: 'typed', answer }); }}>
        <label className="journey-input-label" htmlFor="journey-first-answer">用文字作答（選填）</label>
        <textarea id="journey-first-answer" value={answer} onChange={event => { const raw = event.target.value; setAnswer(prev => applyTelexIfEnabled(prev, raw)); }} lang="vi" spellCheck={false} maxLength={320} rows={2} />
        <div className="journey-actions">
          <button type="button" className="journey-button journey-primary" onClick={() => go({ type: 'attempt', method: 'spoken' })}><Mic size={17} aria-hidden="true" />我試說過了</button>
          <button type="submit" className="journey-button journey-outline" disabled={!answer.trim()}>對照我的文字</button>
        </div>
      </form>
      <div className="journey-actions journey-help">
        <button type="button" className="journey-text-link" aria-expanded={hintOpen} onClick={() => { if (!hintOpen) update({ type: 'preview' }); setHintOpen(!hintOpen); }}>{hintOpen ? '收起線索' : '給我一點線索'}</button>
        <button type="button" className="journey-text-link" onClick={() => go({ type: 'attempt', method: 'stuck' })}>我卡住了，先看示範</button>
      </div>
      {hintOpen && <p className="journey-hint">{scene.hint}</p>}
    </>}

    {stage === 'feedback' && <>
      <h2 ref={heading} tabIndex={-1}>抓住這句的要點</h2>
      <p>{scene.prompt}</p>
      {round.method === 'typed' && <div className="journey-notice">
        {answer && <p><strong>你的回答</strong> <span lang="vi">{answer}</span></p>}
        <p>{round.initialMatch ? '你的文字符合收錄的說法。' : '請核對意思、條件和用詞。相同意思也可能有其他道地說法。'}</p>
      </div>}
      <Model text={scene.model} scene={scene} accent={accent} />
      <div className="journey-repair"><strong>對照重點・{scene.target}</strong><p>{scene.feedback}</p></div>
      <div className="journey-actions">
        <button type="button" className="journey-button journey-primary" onClick={() => go({ type: 'feedback' })}>遮住範例，重說一次 <ArrowRight size={17} aria-hidden="true" /></button>
        {!round.previewed && !round.independent && !round.initialMatch && round.method !== 'stuck' && <button type="button" className="journey-button journey-outline" onClick={() => go({ type: 'feedback', independent: true })}>剛才已說出要點，繼續</button>}
      </div>
    </>}

    {stage === 'retry' && <>
      <h2 ref={heading} tabIndex={-1}>用自己的話重說一次</h2>
      <p>{scene.prompt}</p>
      <div className="journey-cue journey-recall"><Mic size={23} aria-hidden="true" /><p>先回想，再完整說出一句。說完就換一個條件。</p></div>
      <div className="journey-actions">
        <button type="button" className="journey-button journey-primary" onClick={() => { setTransferAnswer(''); go({ type: 'restate' }); }}>我重說了，換個情境 <ArrowRight size={17} aria-hidden="true" /></button>
        <button type="button" className="journey-button journey-outline" onClick={() => go({ type: 'show-again' })}>回到示範</button>
      </div>
    </>}

    {stage === 'transfer' && <>
      <h2 ref={heading} tabIndex={-1}>{scene.transfer[0]}</h2>
      <p>先想想哪一部分要換，再用越語把整句說出來。</p>
      <form onSubmit={event => { event.preventDefault(); go({ type: 'transfer' }); }}>
        <label className="journey-input-label" htmlFor="journey-transfer-answer">用文字作答（選填）</label>
        <textarea id="journey-transfer-answer" value={transferAnswer} onChange={event => { const raw = event.target.value; setTransferAnswer(prev => applyTelexIfEnabled(prev, raw)); }} lang="vi" spellCheck={false} maxLength={320} rows={2} />
        <div className="journey-actions"><button type="submit" className="journey-button journey-primary">我試過了，核對新情境 <ArrowRight size={17} aria-hidden="true" /></button></div>
      </form>
    </>}

    {stage === 'check' && <>
      <h2 ref={heading} tabIndex={-1}>新條件有說清楚嗎？</h2>
      <p>{scene.transfer[0]}</p>
      {transferAnswer && <p className="journey-notice">你的回答 <span lang="vi">{transferAnswer}</span></p>}
      <Model text={scene.transfer[1]} scene={scene} accent={accent} />
      <div className="journey-repair"><strong>核對後自己選擇</strong><p>{scene.transfer[2]} 若意思和條件都齊全，其他道地說法也可以。</p></div>
      <div className="journey-actions">
        {!round.transferPreviewed && <button type="button" className="journey-button journey-primary" onClick={() => go({ type: 'finish', passed: true })}><Check size={17} aria-hidden="true" />我能自行說出</button>}
        <button type="button" className={`journey-button ${round.transferPreviewed ? 'journey-primary' : 'journey-outline'}`} onClick={() => go({ type: 'finish', passed: false })}><RotateCcw size={17} aria-hidden="true" />{round.transferPreviewed ? '已看過提示，排入複習' : '這幕再練一次'}</button>
      </div>
    </>}

    {stage === 'complete' && <>
      <span className="journey-kicker">{scene.title}</span>
      <h2 ref={heading} tabIndex={-1}>{due ? '這幕可以再練了' : round.transfer ? '換了條件，你也能說出來' : '先把這個要點練熟'}</h2>
      <p>{due ? '試著把這句從記憶裡找回來。' : `下一次複習在${formatJourneyDue(review?.due)}。${round.transfer ? '' : `這次先專注在${scene.target}。`}`}</p>
      <div className="journey-actions">
        <button type="button" className={`journey-button ${due || !round.transfer ? 'journey-primary' : 'journey-outline'}`} onClick={() => { setAnswer(''); setTransferAnswer(''); setHintOpen(false); go({ type: 'restart' }); }}><RotateCcw size={17} aria-hidden="true" />{due ? '開始複習' : '再練這一幕'}</button>
        {onNext && round.transfer && !due && <button type="button" className="journey-button journey-primary" onClick={onNext}>下一個情境 <ArrowRight size={17} aria-hidden="true" /></button>}
        <button type="button" className="journey-button journey-outline" onClick={onReview}>查看複習安排</button>
      </div>
      {!round.transfer && <button type="button" className="journey-text-link" onClick={() => onNavigate(scene.drill)}>再練相關技巧 <ArrowUpRight size={17} aria-hidden="true" /></button>}
    </>}
    <p className="journey-privacy">口說由你自行核對。網站不會錄音，輸入內容也不會寫入紀錄。</p>
  </section>;
}

function SceneWorkspace({ scene, accent, view, plan, openScene, onNavigate }) {
  const [record, setRecord] = useState(() => loadJourneyRecord(scene.id));
  const [canSave, setCanSave] = useState(true);
  const recordRef = useRef(record);
  const openView = nextView => openScene(scene.id, nextView);

  useEffect(() => {
    const sync = event => {
      if (event.key !== `viet_journey_scene_${scene.id}` && event.key !== null) return;
      const latest = loadJourneyRecord(scene.id);
      recordRef.current = latest;
      setRecord(latest);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [scene.id]);

  const update = event => {
    const current = recordRef.current;
    const updated = advanceJourney(scene, current, event);
    if (current === updated) return;
    recordRef.current = updated;
    setRecord(updated);
    setCanSave(saveJourneyRecord(scene.id, updated));
  };
  const order = plan.scenes.findIndex(item => item.scene.id === scene.id);
  const next = plan.scenes[order + 1]?.scene;
  return <>
    {view === 'practice' && <JourneyRound scene={scene} accent={accent} record={record} update={update} onNavigate={onNavigate} due={record.review?.due <= Date.now()} onNext={next && (() => openScene(next.id, 'practice'))} onReview={() => openView('review')} />}
    {view === 'reading' && <JourneyReading scene={scene} accent={accent} onPreview={() => update({ type: 'preview' })} onPractice={() => openView('practice')} />}
    {view === 'patterns' && <JourneyPatterns scene={scene} accent={accent} onPreview={() => update({ type: 'preview' })} onPractice={() => openView('practice')} />}
    {view === 'review' && <ReviewList plan={plan} openScene={openScene} />}
    {!canSave && <p role="status" className="journey-notice">這個瀏覽器目前無法儲存練習進度。</p>}
  </>;
}

export default function JourneyStudio({ goalId, sceneId, view, selectedAccent, onOpenSession, onNavigate }) {
  const plan = loadJourneyPlan(SCENES_BY_ID[sceneId]?.goal || goalId);
  const scene = SCENES_BY_ID[sceneId] || plan.next?.scene || plan.scenes[0].scene;
  const episode = getLifeEpisode(SCENE_EPISODES[scene.id]);
  return <div className="journey journey-studio">
    <button type="button" className="journey-text-link journey-back" onClick={() => onNavigate('path')}><ArrowLeft size={17} aria-hidden="true" />學習首頁</button>
    <header className="journey-studio-heading">
      <div><span className="journey-kicker">{plan.goal.name}</span><h1>越語練習室</h1></div>
      <span className="journey-accent">越語合成語音示範</span>
    </header>
    <div className="journey-study-nav" role="navigation" aria-label="練習室活動">
      {STUDY_VIEWS.map(([id, label, Icon]) => <button type="button" key={id} aria-current={view === id ? 'page' : undefined} onClick={() => onOpenSession(scene.id, id)}><Icon size={17} aria-hidden="true" />{label}</button>)}
    </div>
    <div className="journey-workspace">
      <div className="journey-workspace-main"><SceneWorkspace key={scene.id} scene={scene} accent={selectedAccent} view={view} plan={plan} openScene={onOpenSession} onNavigate={onNavigate} /></div>
      <aside className="journey-panel journey-scene-menu" aria-labelledby="journey-scene-menu-title">
        <h2 id="journey-scene-menu-title">{plan.goal.name}情境</h2>
        <ol>{plan.scenes.map(({ scene: item, review }) => <li key={item.id}><button type="button" aria-current={scene.id === item.id ? 'true' : undefined} onClick={() => onOpenSession(item.id, view === 'review' ? 'practice' : view)}>
          {review?.earned ? <Check size={17} aria-label="已完成換情境" /> : <Circle size={15} aria-hidden="true" />}<span>{item.title}<small lang="vi">{item.viTitle}</small></span><ChevronRight size={16} aria-hidden="true" />
        </button></li>)}</ol>
        {episode && <button type="button" className="journey-video-related" onClick={() => onNavigate('dialogvideo', { episode: episode.number })}>
          <Film size={17} aria-hidden="true" /><span>看相關影片<small>第 {episode.number} 集 · {episode.title}</small></span><ArrowUpRight size={16} aria-hidden="true" />
        </button>}
      </aside>
    </div>
  </div>;
}
