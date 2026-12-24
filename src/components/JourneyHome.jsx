import React from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Briefcase, Coffee, Compass, Film, Mic, RotateCcw } from 'lucide-react';
import { LEARNING_GOALS } from '../data/conversationJourney';
import { LIFE_EPISODES } from '../data/vietnameseVideoSeries';
import { formatJourneyDue, loadJourneyPlan } from '../services/conversationJourney';
import { SKILL_NAMES } from '../data/mastery/stages';
import { loadMastery, masteryOverview } from '../services/masteryEngine';
import '../styles/conversation-journey.css';

const goalIcons = { daily: Coffee, travel: Compass, work: Briefcase };
const nextLabels = {
  new: '開始開口練習', resume: '繼續上次練習', review: '練習到期情境', maintain: '查看複習安排',
};

export default function JourneyHome({ goalId, onSelectGoal, onOpenSession, onNavigate, goalSaved }) {
  const { goal, scenes, next, nextKind, transferred, firstTry, due } = loadJourneyPlan(goalId);
  const openNext = () => onOpenSession(next?.scene.id, next ? 'practice' : 'review');
  const [first, second, third, fourth] = scenes.map(item => item.scene);
  const course = masteryOverview(loadMastery());
  const plan = [
    [first.title, first.id, 'practice'],
    [second.title, second.id, 'practice'],
    ['用上下文讀懂一段對話', first.id, 'reading'],
    [third.title, third.id, 'practice'],
    ['換一個詞，再造一句', third.id, 'patterns'],
    [fourth.title, fourth.id, 'practice'],
    ['遮住範例，回想一輪', null, 'review'],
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
          <p>七個階段、28 個聽說讀寫主線單元，搭配台灣華語者專屬學習資料方案、漢越假朋友避坑與個人化週課表。</p>
        </div></div>
        <ol>{course.stages.map(({ stage, done, complete }) => <li key={stage.id} aria-current={stage.id === course.current.id ? 'step' : undefined}>
          <button type="button" className="journey-stage-btn" onClick={() => onNavigate('mastery', { unit: stage.units[0].id, view: 'listen' })}>
            <strong>{stage.name}</strong><span>{stage.cefr}</span><small>{complete ? '已達成' : `${done} / 4 單元`}</small>
          </button>
        </li>)}</ol>
        <div className="journey-actions">
          {course.unit && <button type="button" className="journey-button journey-primary" onClick={() => onNavigate('mastery', { unit: course.unit.id, view: course.skill })}>
            {course.started ? `繼續：${course.unit.title}・${SKILL_NAMES[course.skill]}` : '從零開始'} <ArrowRight size={18} aria-hidden="true" /></button>}
          <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('mastery', { view: 'materials' })}>學習資料方案</button>
          <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('mastery', { view: 'planner' })}>個人化母語計畫</button>
          {!course.started && <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('mastery', { view: 'placement' })}>我學過，先檢測程度</button>}
          {course.due.length > 0 && <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('mastery', { unit: course.due[0].id, view: 'review' })}>複習到期 {course.due.length} 單元</button>}
          <button type="button" className="journey-text-link" onClick={() => onNavigate('mastery', { view: 'playbook' })}>台灣華語母語攻略 <ArrowUpRight size={16} aria-hidden="true" /></button>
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

      <section className="journey-video-callout journey-panel" aria-label="越語短句練習">
        <span className="journey-goal-icon"><BookOpen size={24} aria-hidden="true" /></span>
        <div><h2>越語短句練習</h2><p>30 個核心句型、300 句生活越語。依每天的時間安排聽、說與複習。</p></div>
        <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('sentences')}>打開短句課程 <ArrowRight size={17} aria-hidden="true" /></button>
      </section>

      <section className="journey-video-callout journey-panel" aria-label="越文學習 Version 2.0">
        <span className="journey-goal-icon"><Film size={24} aria-hidden="true" /></span>
        <div><h2>越文學習 Version 2.0</h2><p>{LIFE_EPISODES.length} 集生活會話，從接機、點餐到報價與交期。</p></div>
        <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('dialogvideo')}>查看影片系列 <ArrowRight size={17} aria-hidden="true" /></button>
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
          {transferred === scenes.length && <button type="button" className="journey-text-link" onClick={() => onNavigate(goal.mentor)}>挑戰更長的對話 <ArrowUpRight size={17} aria-hidden="true" /></button>}
        </aside>
      </section>

      <section className="journey-library-callout" aria-label="教材庫">
        <BookOpen size={26} aria-hidden="true" />
        <div><h2>想多聽、多讀一點？</h2><p>會話、發音、歌曲和字詞都可以依主題找。</p></div>
        <button type="button" className="journey-button journey-outline" onClick={() => onNavigate('library')}>瀏覽教材庫 <ArrowRight size={17} aria-hidden="true" /></button>
      </section>
    </div>
  );
}
