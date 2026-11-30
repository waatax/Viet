import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BookOpen, Check, ChevronDown, AlertCircle, Download, Eye, EyeOff, Headphones, Home, List, Mic, Pause, Play, RotateCcw, Search, SkipBack, SkipForward, Sparkles, Square, Trophy, Volume2 } from 'lucide-react';
import { LISTENING_LESSONS, LISTENING_KINDS } from '../data/listeningLessons';
import packs from '../data/listeningPackManifest.json';
import { audioEngine } from '../services/audioEngine';
import { getPlaybackPrefs, setPlaybackPrefs, subscribePlaybackPrefs, subscribeActiveSequencer, getActiveSequencerSnapshot, SPEED_OPTIONS } from '../services/dialoguePlayback';
import { playListeningLesson, readListeningBookmark } from '../services/listeningSession';
import { makeListeningRound, readListeningStudy, recordListeningCheck, saveListeningStudy } from '../services/listeningStudy';
import AudioDownloads from './AudioDownloads';
import QuickBilingualStudio from './QuickBilingualStudio';
import ListeningRolePlay from './ListeningRolePlay';
import './ListeningStudio.css';

const topics = [...new Set(LISTENING_LESSONS.map(lesson => lesson.topic).filter(Boolean))];
const firstRoleLesson = LISTENING_LESSONS.find(lesson => lesson.roleTurns);
const hasStamp = record => Boolean(record?.earned || record?.correct);
const downloadUrl = file => import.meta.env.BASE_URL + 'audio/' + file;
const formatTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const searchText = new Map(LISTENING_LESSONS.map(lesson => [
  lesson.id, normalize([lesson.title, lesson.topic, lesson.rule, lesson.trap, lesson.task, ...lesson.lines.flatMap(line => [line.viet, line.zh])].join(' '))
]));
const steps = [
  { id: 'listen', label: '聽與讀', icon: Headphones },
  { id: 'role', label: '角色練習', icon: Mic },
  { id: 'challenge', label: '情境評量', alternative: '聽力挑戰', icon: Trophy },
  { id: 'speak', label: '開口活用', icon: Volume2 }
];

export default function ListeningStudio({ onNavigate, initialLessonId }) {
  const [bookmark] = useState(readListeningBookmark);
  const initialLesson = LISTENING_LESSONS.find(lesson => lesson.id === (initialLessonId || bookmark?.lessonId));
  const [studioMode, setStudioMode] = useState('capsules');
  const [lesson, setLesson] = useState(initialLesson || LISTENING_LESSONS[0]);
  const [kindId, setKindId] = useState(lesson.kind);
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [tab, setTab] = useState('listen');
  const [mode, setMode] = useState(() => lesson.id === bookmark?.lessonId ? bookmark.mode : 'vi-zh');
  const [hidden, setHidden] = useState(() => lesson.id === bookmark?.lessonId && bookmark.mode === 'vi-only');
  const [downloadSpeed, setDownloadSpeed] = useState(1);
  const [records, setRecords] = useState(readListeningStudy);
  const [storageOk, setStorageOk] = useState(true);
  const [round, setRound] = useState(null);
  const [isRetry, setIsRetry] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [results, setResults] = useState([]);
  const [speakingDone, setSpeakingDone] = useState(false);
  const [roleIndex, setRoleIndex] = useState(0);
  const workbench = useRef(null);
  const stageHeading = useRef(null);
  const feedbackButton = useRef(null);
  const focusStage = useRef(false);
  const snapshot = useSyncExternalStore(subscribeActiveSequencer, getActiveSequencerSnapshot, () => null);
  const prefs = useSyncExternalStore(subscribePlaybackPrefs, getPlaybackPrefs, getPlaybackPrefs);
  const active = snapshot?.ctx.lessonId === lesson.id;
  const isPlaying = active && snapshot.state.status === 'playing';
  const kind = LISTENING_KINDS.find(item => item.id === kindId);
  const kindLessons = LISTENING_LESSONS.filter(item => item.kind === kindId);
  const queryTerms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const filtered = kindLessons.filter(item => (!topic || item.topic === topic) && queryTerms.every(term => searchText.get(item.id).includes(term)));
  const due = LISTENING_LESSONS.filter(item => records[item.id]?.due <= Date.now()).sort((a, b) => records[a.id].due - records[b.id].due);
  const earned = LISTENING_LESSONS.filter(item => hasStamp(records[item.id])).length;
  const pack = packs[lesson.id]?.[downloadSpeed];
  const rolePack = packs[lesson.id]?.role;
  const question = round?.[questionIndex];
  const finished = round && questionIndex >= round.length;
  const missed = results.filter(result => !result.correct);
  const savedLesson = LISTENING_LESSONS.find(item => item.id === bookmark?.lessonId);
  const lessonSteps = steps.filter(step => step.id !== 'role' || lesson.roleTurns);
  const nextId = lessonSteps[lessonSteps.findIndex(step => step.id === tab) + 1]?.id;

  useEffect(() => { setStorageOk(saveListeningStudy(records)); }, [records]);
  useEffect(() => {
    if (!focusStage.current) return;
    focusStage.current = false;
    (stageHeading.current || workbench.current)?.focus();
  }, [lesson, tab, round, questionIndex]);
  useEffect(() => {
    if (answer !== null) feedbackButton.current?.focus();
  }, [answer]);

  function selectLesson(item, focus = false) {
    if (tab === 'role' || tab === 'challenge') audioEngine.stop();
    focusStage.current = focus && (lesson !== item || tab !== 'listen');
    setLesson(item);
    setTab('listen');
    setMode('vi-zh');
    setHidden(false);
    setRound(null);
    setAnswer(null);
    setResults([]);
    setSpeakingDone(false);
    setRoleIndex(0);
    if (focus && !focusStage.current) workbench.current?.focus();
  }

  function openLesson(item) {
    setKindId(item.kind);
    setTopic('');
    setQuery('');
    setLibraryOpen(false);
    selectLesson(item, true);
  }

  function startRound(questions = makeListeningRound(lesson), retry = false, focus = true) {
    audioEngine.stop();
    focusStage.current = focus;
    setRound(questions);
    setIsRetry(retry);
    setQuestionIndex(0);
    setAnswer(null);
    setResults([]);
    setTab('challenge');
  }

  function showStep(step) {
    if (tab === step) return;
    if (step === 'challenge' && !round) {
      startRound();
      return;
    }
    if (step !== 'listen' || tab === 'role' || tab === 'challenge') audioEngine.stop();
    focusStage.current = true;
    setTab(step);
  }

  function submitAnswer(index) {
    if (answer !== null || !question || index >= question.options.length) return;
    audioEngine.stop();
    setAnswer(index);
    setResults(previous => [...previous, { question, correct: index === question.answer }]);
  }

  function nextQuestion() {
    audioEngine.stop();
    if (questionIndex + 1 === round.length) {
      const correct = !missed.length;
      if (!isRetry || !correct) setRecords(previous => recordListeningCheck(previous, lesson.id, correct));
    }
    focusStage.current = true;
    setQuestionIndex(index => index + 1);
    setAnswer(null);
  }

  function setListeningMode(nextMode) {
    setMode(nextMode);
    setHidden(nextMode === 'vi-only');
    if (active) {
      snapshot.sequencer.setTranscriptHidden(nextMode === 'vi-only');
      snapshot.sequencer.setMode(nextMode);
    }
  }

  function toggleTranscript() {
    setHidden(!hidden);
    if (active) snapshot.sequencer.setTranscriptHidden(!hidden);
  }

  function play(options = {}) {
    playListeningLesson(lesson, { mode, hidden, ...options });
  }

  function changeKind(id) {
    setKindId(id);
    setTopic('');
    setQuery('');
  }

  function nextLesson() {
    const currentKind = LISTENING_LESSONS.filter(item => item.kind === lesson.kind);
    const group = topic && lesson.topic === topic ? currentKind.filter(item => item.topic === topic) : currentKind;
    const next = group[(group.indexOf(lesson) + 1) % group.length];
    setKindId(next.kind);
    if (next.kind !== kindId) { setTopic(''); setQuery(''); }
    selectLesson(next, true);
  }

  return <section className="listen-studio" aria-labelledby="listen-title">
    <div className="listen-topbar">
      <button className="listen-quiet" onClick={() => onNavigate('path')}><Home size={16} /> 學習首頁</button>
      <div className="listen-segment" role="group" aria-label="隨身聽工具">
        <button aria-pressed={studioMode === 'capsules'} onClick={() => setStudioMode('capsules')}><Headphones size={17} /> 系統微課</button>
        <button aria-pressed={studioMode === 'quick'} onClick={() => setStudioMode('quick')}><Sparkles size={17} /> 雙語快播</button>
      </div>
    </div>

    {studioMode === 'quick' ? <>
      <h1 id="listen-title" className="listen-sr-only">雙語快播</h1>
      <QuickBilingualStudio onNavigate={onNavigate} />
    </> : <>
      <header className="listen-hero">
        <div>
          <h1 id="listen-title">越語隨身聽</h1>
          <p>從一句聽懂開始，把越南語用進生活。</p>
          <div className="listen-actions">
            <button className="listen-primary" onClick={() => openLesson(firstRoleLesson)}><Mic size={18} /> 開始生活會話</button>
            {savedLesson && <button onClick={() => {
              openLesson(savedLesson);
              setMode(bookmark.mode);
              setHidden(bookmark.mode === 'vi-only');
              playListeningLesson(savedLesson, { fromIndex: bookmark.index, mode: bookmark.mode, hidden: bookmark.mode === 'vi-only' });
            }}><RotateCcw size={17} /> 接著上次聽</button>}
          </div>
        </div>
        <div className="listen-progress-card">
          <div className="listen-progress-header"><span><Trophy size={18} /> 全對印章</span><strong>{earned} / {LISTENING_LESSONS.length}</strong></div>
          <progress value={earned} max={LISTENING_LESSONS.length} aria-label="全對課程進度" />
          {due.length ? <button onClick={() => { openLesson(due[0]); startRound(makeListeningRound(due[0])); }}><RotateCcw size={16} /> 到期複習 {due.length} 課</button> : <span className="listen-muted">目前沒有到期課程</span>}
        </div>
      </header>
      {!storageOk && <p role="status">瀏覽器無法儲存進度，本次仍可繼續學習。</p>}

      <button className="listen-library-toggle" aria-expanded={libraryOpen} aria-controls="listen-library" onClick={() => setLibraryOpen(!libraryOpen)}>
        <List size={19} /> {libraryOpen ? '收起課程清單' : '挑選課程'} <ChevronDown size={17} />
      </button>
      <div className="listen-layout">
        <aside id="listen-library" className={'listen-library' + (libraryOpen ? ' is-open' : '')} aria-labelledby="listen-library-title">
          <div className="listen-library-header"><h2 id="listen-library-title">課程清單</h2><span>{filtered.length} / {kindLessons.length} 課</span></div>
          <div className="listen-kind-tabs" role="group" aria-label="教材類型">
            {LISTENING_KINDS.map(item => <button key={item.id} aria-pressed={kindId === item.id} onClick={() => changeKind(item.id)}>{item.title}</button>)}
          </div>
          <label className="listen-search">
            <Search size={18} aria-hidden="true" />
            <span className="listen-sr-only">以中文或越文搜尋</span>
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="搜尋課名、越文或中文" />
          </label>
          {kindId === 'conversation' && <label className="listen-select">會話情境
            <select id="listen-topic" value={topic} onChange={event => setTopic(event.target.value)}>
              <option value="">全部</option>
              {topics.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>}
          <div className="listen-lesson-list">
            {filtered.map(item => <button key={item.id} aria-current={lesson === item ? 'true' : undefined} onClick={() => { setLibraryOpen(false); selectLesson(item, true); }}>
              <span className="listen-lesson-glyph" aria-hidden="true">{item.icon}</span>
              <span><strong>{item.title}</strong><small>{item.topic || kind.title}{packs[item.id]?.[1] && ' · ' + formatTime(packs[item.id][1].seconds)}</small></span>
              {hasStamp(records[item.id]) && <Check size={17} aria-label="曾全對" />}
            </button>)}
            {!filtered.length && <div className="listen-empty"><p>找不到符合的課程。</p><button onClick={() => { setQuery(''); setTopic(''); }}>清除篩選</button></div>}
          </div>
          <button className="listen-quiet listen-more" onClick={() => onNavigate(kind.route)}>前往完整{kind.title}教材</button>
        </aside>

        <article className="listen-workbench" tabIndex={-1} ref={workbench} aria-labelledby="listen-lesson-title">
          <header className="listen-lesson-heading">
            <span className="listen-lesson-icon" aria-hidden="true">{lesson.icon}</span>
            <div><span className="listen-overline">{lesson.topic || LISTENING_KINDS.find(item => item.id === lesson.kind).title} · 約 3–5 分鐘</span><h2 id="listen-lesson-title">{lesson.title}</h2></div>
            {hasStamp(records[lesson.id]) && <span className="listen-stamp"><Trophy size={16} /> 已獲印章</span>}
          </header>
          <div className="listen-tabs" role="group" aria-label="本課步驟">
            {lessonSteps.map((step, index) => <button key={step.id} aria-pressed={tab === step.id} onClick={() => showStep(step.id)}>
              <step.icon size={18} aria-hidden="true" /><span>{index + 1} {lesson.roleTurns ? step.label : step.alternative || step.label}</span>
            </button>)}
          </div>

          {tab === 'listen' && <div className="listen-stage">
            <div className="listen-player">
              <div className="listen-player-heading">
                <h3 ref={stageHeading} tabIndex={-1}>本課播放</h3>
                <span role="status">{active ? snapshot.state.error ? '音訊未完成' : (isPlaying ? '播放中' : '已暫停') + ' · 第 ' + (snapshot.state.index + 1) + ' 句' : lesson.lines.length + ' 句越中對照'}</span>
              </div>
              <div className="listen-player-controls">
                <div className="listen-segment" role="group" aria-label="播放語言">
                  <button aria-pressed={mode === 'vi-zh'} onClick={() => setListeningMode('vi-zh')}>越中對照</button>
                  <button aria-pressed={mode === 'vi-only'} title="只聽越文" onClick={() => setListeningMode('vi-only')}>只聽越文</button>
                </div>
                <label className="listen-select">越語速度<select value={prefs.speed} onChange={event => setPlaybackPrefs({ speed: Number(event.target.value) })}>
                  {SPEED_OPTIONS.map(speed => <option value={speed} key={speed}>{speed}×</option>)}
                </select></label>
              </div>
              <div className="listen-player-controls">
                <button className="listen-primary listen-player-play" onClick={() => active && snapshot.state.mode === mode ? snapshot.sequencer.togglePause() : play()}>
                  {isPlaying ? <Pause size={20} /> : <Play size={20} />} {isPlaying ? '暫停' : active && snapshot.state.mode === mode ? '繼續聽' : '全部播放'}
                </button>
                {active && <div className="listen-transport" role="group" aria-label="逐句播放控制">
                  <button aria-label="上一句" onClick={() => snapshot.sequencer.prev()}><SkipBack size={17} /></button>
                  <button aria-label="重聽本句" onClick={() => snapshot.sequencer.replay()}><RotateCcw size={17} /></button>
                  <button aria-label="下一句" onClick={() => snapshot.sequencer.next()}><SkipForward size={17} /></button>
                  <button aria-label="停止播放" onClick={() => snapshot.sequencer.stop()}><Square size={16} /></button>
                </div>}
              </div>
              <div className="listen-player-options">
                <button className="listen-quiet" aria-pressed={hidden} onClick={toggleTranscript}>{hidden ? <Eye size={17} /> : <EyeOff size={17} />}{hidden ? '顯示字幕' : '遮住字幕'}</button>
                <details><summary>播放設定</summary>
                  <div><label><input type="checkbox" checked={prefs.shadowPause} onChange={event => setPlaybackPrefs({ shadowPause: event.target.checked })} /> 留時間跟讀</label>
                    <label><input type="checkbox" checked={prefs.loop} onChange={event => setPlaybackPrefs({ loop: event.target.checked })} /> 循環本課</label>
                    <small>中文固定 1×，越語從下一句套用新速度。</small></div>
                </details>
              </div>
            </div>

            <ol className="listen-lines">
              {lesson.lines.map((line, index) => <li key={line.viet} data-listening-lesson={lesson.id} data-line-index={index} className={active && snapshot.state.index === index ? 'is-current' : ''}>
                <span className="listen-line-marker" aria-hidden="true">{lesson.roleTurns ? (lesson.roleTurns.includes(index) ? 'A' : 'B') : index + 1}</span>
                <div>{hidden ? <span className="listen-muted">字幕已遮住</span> : <>
                  <strong lang="vi">{line.viet}</strong><p>{line.zh}</p>
                  {!lesson.roleTurns && <small>{line.note}</small>}
                </>}</div>
                <button aria-label={'播放第 ' + (index + 1) + ' 句'} onClick={() => play({ fromIndex: index, single: true })}><Play size={17} /></button>
                <button className="listen-quiet listen-from" onClick={() => play({ fromIndex: index })}>從第 {index + 1} 句連播</button>
              </li>)}
            </ol>

            {!hidden && <div className="listen-insight"><BookOpen size={21} /><div><h3>句型提示</h3><p>{lesson.rule}</p><p className="listen-muted">{lesson.trap}</p></div></div>}
            <button className="listen-primary listen-next" onClick={() => showStep(nextId)}>{lesson.roleTurns ? '聽懂了，換我接話' : '聽懂了，開始 5 題挑戰'}</button>

            <details className="listen-download">
              <summary><Download size={19} /> 下載教材 <ChevronDown size={17} /></summary>
              <div className="listen-download-content">
                <label className="listen-select">下載版越語速度<select value={downloadSpeed} onChange={event => setDownloadSpeed(Number(event.target.value))}>
                  <option value="0.75">0.75× 慢速</option><option value="1">1× 原速</option><option value="1.25">1.25× 挑戰</option>
                </select></label>
                <div className="listen-actions">
                  {pack && <a href={downloadUrl(pack.file)} download={lesson.id + '-vi-zh-' + downloadSpeed + 'x.mp3'}><Download size={17} /> 越中 MP3 <small>{(pack.bytes / 1024 / 1024).toFixed(1)} MB</small></a>}
                  {rolePack && <a href={downloadUrl(rolePack.file)} download><Mic size={17} /> 角色 MP3</a>}
                  <a href={downloadUrl('listening/' + lesson.id + '.txt')} download><BookOpen size={17} /> 中越講義</a>
                </div>
                <p className="listen-muted">合成語音。雙語版中文固定原速{rolePack && '，角色版留 4.5 秒接話'}。下載速度和線上播放各自設定。</p>
                {!hidden && <AudioDownloads lines={lesson.lines} />}
              </div>
            </details>
          </div>}

          {tab === 'role' && lesson.roleTurns && <ListeningRolePlay key={lesson.id} lesson={lesson} speed={prefs.speed} index={roleIndex} onIndexChange={setRoleIndex} headingRef={stageHeading} onChallenge={() => showStep('challenge')} />}

          {tab === 'challenge' && !finished && question && <div className="listen-stage listen-challenge" onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
            if (/^[1-4]$/.test(event.key)) submitAnswer(Number(event.key) - 1);
          }}>
            <div className="listen-challenge-meta"><strong>第 {questionIndex + 1} / {round.length} 題</strong><span>{question.audio ? '盲聽辨義' : lesson.roleTurns ? '情境應對' : '概念檢核'}</span></div>
            <progress value={questionIndex + (answer === null ? 0 : 1)} max={round.length} aria-label="本回合答題進度" />
            <h3 ref={stageHeading} tabIndex={-1}>{question.prompt}</h3>
            {question.audio && <button className="listen-question-audio" onClick={() => audioEngine.speak(question.audio, { lang: 'vi', rate: prefs.speed })}><Volume2 size={23} /> 聽題目（越文）</button>}
            <div className="listen-answers">{question.options.map((option, index) => {
              const correct = answer !== null && index === question.answer;
              const wrong = answer !== null && index === answer && !correct;
              return <button key={option} disabled={answer !== null} className={correct ? 'is-correct' : wrong ? 'is-wrong' : ''} onClick={() => submitAnswer(index)}>
                <span className="listen-option-number">{index + 1}</span><span>{option}</span>
                {correct && <span className="listen-option-status"><Check size={16} /> 正解</span>}
                {wrong && <span className="listen-option-status"><AlertCircle size={16} /> 你的答案</span>}
              </button>;
            })}</div>
            {answer !== null && <div className="listen-feedback">
              <div role="status"><strong>{answer === question.answer ? '答對了！' : '看看這題的關鍵'}</strong><p>{question.why}</p></div>
              <div className="listen-actions">{question.audio && <button onClick={() => audioEngine.speak(question.audio, { lang: 'vi', rate: prefs.speed })}><Volume2 size={17} /> 重聽</button>}
                <button ref={feedbackButton} className="listen-primary" onClick={nextQuestion}>{questionIndex + 1 === round.length ? '看本回合結果' : '下一題'}</button>
              </div>
            </div>}
          </div>}

          {tab === 'challenge' && finished && <div className="listen-stage listen-result">
            <div className="listen-score"><Trophy size={26} /><strong>{results.length - missed.length} / {round.length}</strong></div>
            <h3 ref={stageHeading} tabIndex={-1}>{missed.length ? '完成這一輪' : isRetry ? '錯題已練對！' : '全對印章已點亮'}</h3>
            <p>{missed.length ? '試著重練剛剛答錯的題目。' : isRetry ? '再做完整 5 題挑戰，就能取得印章。' : '到期複習時，再試一次不看字幕答題。'}</p>
            {missed.length > 0 && <details className="listen-result-review"><summary>查看 {missed.length} 題解析</summary><ol>{missed.map(item => <li key={item.question.id}>{item.question.why}</li>)}</ol></details>}
            <div className="listen-actions">
              {missed.length > 0 ? <button className="listen-primary" onClick={() => startRound(missed.map(item => item.question), true)}><RotateCcw size={16} /> 只重練錯題</button>
                : <button className="listen-primary" onClick={() => showStep('speak')}>接著開口說</button>}
              {missed.length > 0 && <button onClick={() => showStep('speak')}>接著開口說</button>}
              <button onClick={() => startRound()}>完整再挑戰</button>
            </div>
          </div>}

          {tab === 'speak' && <div className="listen-stage listen-speaking">
            <h3 ref={stageHeading} tabIndex={-1}>換個條件，你會怎麼說？</h3>
            <p className="listen-speech-task">{lesson.task}</p>
            <div className="listen-insight"><BookOpen size={20} /><p>{lesson.trap}</p></div>
            <button onClick={() => active ? snapshot.sequencer.togglePause() : play({ mode: 'vi-zh', hidden: false })}>{isPlaying ? <Pause size={17} /> : <Play size={17} />}{isPlaying ? '暫停示範' : active ? '繼續聽示範' : '再聽越中示範'}</button>
            <label className="listen-speaking-check"><input type="checkbox" checked={speakingDone} onChange={event => setSpeakingDone(event.target.checked)} /> 我已不看稿說一次，並核對詞序和聲調。</label>
            <small>{speakingDone ? '已完成本次開口練習。' : '自我核對，沒有錄音辨識或自動發音評分。'}</small>
            <button className="listen-primary listen-next" onClick={nextLesson}>下一堂微課</button>
          </div>}
        </article>
      </div>
    </>}
  </section>;
}
