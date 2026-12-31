import React from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Briefcase, Coffee, Compass, Film, Headphones, Layers3, Mic, RotateCcw,
} from 'lucide-react';
import { LEARNING_GOALS } from '../data/conversationJourney';
import { LIFE_EPISODES } from '../data/vietnameseVideoSeries';
import { formatJourneyDue, loadJourneyPlan } from '../services/conversationJourney';
import { SKILL_NAMES } from '../data/mastery/stages';
import { collectSiteLearningState } from '../services/unifiedLearningHub';
import '../styles/conversation-journey.css';

const goalIcons = { daily: Coffee, travel: Compass, work: Briefcase };
const nextLabels = {
  new: '開始開口練習', resume: '繼續上次練習', review: '練習到期情境', maintain: '查看複習安排',
};

export default function JourneyHome({ goalId, onSelectGoal, onOpenSession, onNavigate, goalSaved }) {
  const { goal, scenes, next, nextKind, transferred, firstTry, due } = loadJourneyPlan(goalId);
  const openNext = () => onOpenSession(next?.scene.id, next ? 'practice' : 'review');
  const go = (tab, dest) => onNavigate?.(tab, dest);
  const [first, second, third, fourth] = scenes.map(item => item.scene);
  const site = collectSiteLearningState();
  const course = site.mastery;
  const plan = [
    [first.title, first.id, 'practice'],
    [second.title, second.id, 'practice'],
    ['用上下文讀懂一段對話', first.id, 'reading'],
    [third.title, third.id, 'practice'],
    ['換一個詞，再造一句', third.id, 'patterns'],
    [fourth.title, fourth.id, 'practice'],
    ['遮住範例，回想一輪', null, 'review'],
  ];

  const companionTracks = [
    { id: 'sentences', icon: Layers3, title: '越語短句練習', meta: site.moduleProgress.sentences, desc: '30 核心句型＋300 生活句' },
    { id: 'listen', icon: Headphones, title: '越語隨身聽', meta: site.moduleProgress.listen, desc: '48 堂雙語／盲聽微課＋MP3' },
    { id: 'dialogvideo', icon: Film, title: '會話影片 2.0', meta: `${LIFE_EPISODES.length} 集系列`, desc: '從接機點餐到報價與交期' },
    { id: 'library', icon: BookOpen, title: '全站 27 項教材指南', meta: '分級＋3 步練法', desc: '發音、詞卡、歌曲、商務一次整合' },
  ];

  return (
    <div className="journey journey-home">
      <section className="journey-hero" aria-labelledby="journey-title">
        <div className="journey-intro">
          <span className="journey-kicker"><span aria-hidden="true" />越南語情境練習</span>
          <h1 id="journey-title">今天，<br />用越語開口。</h1>
          <p>從一件你真的想做的事開始。先試著說，再聽示範；換個情境，看自己還能不能說出來。</p>
          <div className="journey-actions">
            <button type="button" className="journey-button journey-primary" onClick={openNext}>{nextLabels[nextKind]} <ArrowRight size={19} aria-hidden="true" /></button>
            <a className="journey-text-link" href="#journey-goals" onClick={event => {
              event.preventDefault();
              const section = document.getElementById('journey-goals');
              section?.focus({ preventScroll: true });
              section?.scrollIntoView({ block: 'start' });
            }}>選擇學習目標 <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
          {next && <div className="journey-next"><Mic size={16} aria-hidden="true" /><span>{nextKind === 'new' ? '下一幕' : nextKind === 'review' ? '待複習' : '上次練到'}・{next.scene.title}</span><span className="journey-dot" />約 5 分鐘</div>}
        </div>
        <figure className="journey-photo">
          <img src={`${import.meta.env.BASE_URL}images/hanoi-cafe.webp`} alt="河內街邊咖啡店，客人坐在木桌旁向店員點單" width="1200" height="800" fetchPriority="high" />
          <figcaption>
            <span>河內街邊咖啡店</span>
            <strong lang="vi">Bạn uống gì ạ?</strong>
            <span>您想喝什麼？</span>
          </figcaption>
        </figure>
      </section>

      <section className="journey-section journey-panel journey-roadmap" aria-labelledby="journey-roadmap-title">
        <div className="journey-section-header"><div>
          <h2 id="journey-roadmap-title">從零到近母語，一條路走到底</h2>
          <p>七個階段、{course.total} 個聽說讀寫主線單元，串聯全站教材、12 大語氣詞調色盤、漢越假朋友自測、南北越詞庫與個人化週課表。</p>
        </div></div>
        <ol>{course.stages.map(({ stage, done, complete }) => <li key={stage.id} aria-current={stage.id === course.current.id ? 'step' : undefined}>
          <button type="button" className="journey-stage-btn" onClick={() => go('mastery', { unit: stage.units[0].id, view: 'listen' })}>
            <strong>{stage.name}</strong><span>{stage.cefr}</span><small>{complete ? '已達成' : `${done} / ${stage.units.length} 單元`}</small>
          </button>
        </li>)}</ol>
        <div className="journey-actions">
          {course.unit && <button type="button" className="journey-button journey-primary" onClick={() => go('mastery', { unit: course.unit.id, view: course.skill })}>
            {course.started ? `繼續：${course.unit.title}・${SKILL_NAMES[course.skill]}` : '從零開始'} <ArrowRight size={18} aria-hidden="true" /></button>}
          <button type="button" className="journey-button journey-outline" onClick={() => go('mastery', { view: 'materials' })}>學習資料方案</button>
          <button type="button" className="journey-button journey-outline" onClick={() => go('mastery', { view: 'planner' })}>個人化週課表</button>
          {!course.started && <button type="button" className="journey-button journey-outline" onClick={() => go('mastery', { view: 'placement' })}>四軸程度檢測</button>}
          <button type="button" className="journey-text-link" onClick={() => go('mastery', { view: 'playbook' })}>台灣華語母語攻略 <ArrowUpRight size={16} aria-hidden="true" /></button>
        </div>
      </section>

      {/* Consolidated All-Materials Command Hub (replaces 3 scattered callout banners) */}
      <section className="journey-section journey-panel journey-hub-grid-section" aria-labelledby="journey-hub-title">
        <div className="journey-section-header"><div>
          <h2 id="journey-hub-title">全站教材協同與到期複習</h2>
          <p>{site.totalDue > 0 ? `全站目前共有 ${site.totalDue} 項到期複習，建議先清空再推進新進度。` : '所有教材皆已標註適用階段、完整 3 步練法與主線銜接，隨時搭配補強聽說讀寫。'}</p>
        </div></div>
        {site.dueQueue.length > 0 && (
          <div className="journey-due-strip" role="region" aria-label="全站到期複習清單">
            {site.dueQueue.map(item => (
              <button type="button" key={item.id} className="journey-button journey-outline" onClick={() => go(item.tab, item.destination)}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>{item.label}（{item.count} {item.unitText}）</span>
              </button>
            ))}
          </div>
        )}
        <div className="journey-companion-grid">
          {companionTracks.map(({ id, icon: Icon, title, meta, desc }) => (
            <button type="button" key={id} className="journey-companion-card" onClick={() => go(id)}>
              <span className="journey-goal-icon"><Icon size={20} aria-hidden="true" /></span>
              <div>
                <strong>{title}</strong>
                <small>{desc}</small>
                <span className="journey-meta-pill">{meta}</span>
              </div>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <section id="journey-goals" className="journey-section" aria-labelledby="journey-goals-title" tabIndex={-1}>
        <div className="journey-section-header">
          <div><h2 id="journey-goals-title">你想在哪裡用越語？</h2><p>選一個目標，從最可能遇見的情境練起。</p></div>
        </div>
        <div className="journey-goals" role="group" aria-label="學習目標">
          {LEARNING_GOALS.map(item => {
            const Icon = goalIcons[item.id];
            return <button type="button" className="journey-goal" key={item.id} aria-pressed={goalId === item.id} onClick={() => onSelectGoal(item.id)}>
              <span className="journey-goal-icon"><Icon size={22} aria-hidden="true" /></span>
              <span><strong>{item.name}</strong><small>{item.description}</small></span>
              <span className="journey-radio" aria-hidden="true" />
            </button>;
          })}
        </div>
        {goalSaved === false && <p role="status" className="journey-notice">這個瀏覽器目前無法儲存目標，本次仍可練習。</p>}
      </section>

      <section className="journey-section journey-plan" aria-labelledby="journey-plan-title">
        <div className="journey-panel journey-plan-main">
          <div className="journey-section-header">
            <div><h2 id="journey-plan-title">{goal.name}的七天練習</h2><p>{goal.outcome}。</p></div>
          </div>
          <ol className="journey-week">
            {plan.map(([title, id, view], index) => <li key={title}>
              <button type="button" onClick={() => onOpenSession(id, view)}>
                <span className="journey-day">第 {index + 1} 天</span><span>{title}</span><ArrowUpRight size={17} aria-hidden="true" />
              </button>
            </li>)}
          </ol>
          <details className="journey-details">
            <summary>這條路線會練什麼？</summary>
            <dl><div><dt>概念</dt><dd>{goal.concepts}</dd></div><div><dt>語塊</dt><dd lang="vi">{goal.facts}</dd></div><div><dt>操作</dt><dd>{goal.procedures}</dd></div></dl>
          </details>
        </div>
        <aside className="journey-panel journey-progress" aria-labelledby="journey-progress-title">
          <h2 id="journey-progress-title">這條路線的進度</h2>
          <div className="journey-progress-number"><strong>{transferred}</strong><span>／{scenes.length} 個情境<br />能在條件改變後說出</span></div>
          <progress value={transferred} max={scenes.length} aria-label="換情境後能說出的情境數" />
          <p>首次未看示範就說出要點 <strong>{firstTry} 幕</strong></p>
          <p>{due.length ? `有 ${due.length} 幕可以複習。` : '複習依你的練習結果安排。'}</p>
          <ul className="journey-review-summary">
            {scenes.filter(item => item.review).map(({ scene, review }) => <li key={scene.id}><span>{scene.title}</span><span>{formatJourneyDue(review.due)}</span></li>)}
          </ul>
          <button type="button" className="journey-button journey-outline" onClick={() => onOpenSession(null, 'review')}><RotateCcw size={17} aria-hidden="true" />查看複習</button>
          {transferred === scenes.length && <button type="button" className="journey-text-link" onClick={() => go(goal.mentor)}>挑戰更長的對話 <ArrowUpRight size={17} aria-hidden="true" /></button>}
        </aside>
      </section>
    </div>
  );
}
