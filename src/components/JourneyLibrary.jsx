import React, { lazy, Suspense, useState } from 'react';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import { NAV_GROUPS } from '../config/navigation';
import { useLanguage } from '../context/LanguageContext';
import '../styles/conversation-journey.css';

const HomeLearningHub = lazy(() => import('./HomeLearningHub'));
const LearningPathModule = lazy(() => import('./LearningPathModule').then(module => ({ default: module.LearningPathModule })));
const RecallLab = lazy(() => import('./RecallLab'));

export default function JourneyLibrary({ onNavigate, onStartStudy, onOpenSearch, ...pathProps }) {
  const { t } = useLanguage();
  const [shelf, setShelf] = useState(null);
  return <div className="journey journey-library">
    <header className="journey-library-heading">
      <div><h1>越語教材庫</h1><p>依用途找練習，也可以回到越語練習室，試著在對話裡用出來。</p></div>
      <button type="button" className="journey-button journey-outline" onClick={() => onOpenSearch()}><Search size={19} aria-hidden="true" />搜尋教材</button>
    </header>
    <div className="journey-catalog">
      {NAV_GROUPS.filter(group => group.id !== 'dashboard').map(group => <section className="journey-panel journey-shelf" key={group.id}>
        <h2>{t(group.labelKey).replace(/^\S+\s+/u, '')}</h2>
        <ul>{group.items.map(({ id, icon: Icon, labelKey }) => <li key={id}>
          <button type="button" onClick={() => onNavigate(id)}><Icon size={18} aria-hidden="true" /><span>{t(labelKey).replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')}</span><ArrowRight size={16} aria-hidden="true" /></button>
        </li>)}</ul>
      </section>)}
    </div>
    <div className="journey-library-tools" aria-label="探索更多教材">
      {[[ 'knowledge', '知識圖解與 200 個練習點' ], [ 'courses', '完整課綱與進階工具' ]].map(([id, label]) => <div key={id} className="journey-panel journey-library-drawer">
        <button type="button" aria-expanded={shelf === id} aria-controls={`journey-shelf-${id}`} onClick={() => setShelf(shelf === id ? null : id)}>{label}<ChevronDown size={18} aria-hidden="true" /></button>
        <div id={`journey-shelf-${id}`} hidden={shelf !== id}>
          {shelf === id && <Suspense fallback={<p role="status">正在讀取教材…</p>}>
            {id === 'knowledge' ? <><RecallLab unit="path" accent={pathProps.selectedAccent} /><HomeLearningHub onNavigate={onNavigate} onStartStudy={onStartStudy} onOpenSearch={onOpenSearch} /></>
              : <LearningPathModule {...pathProps} setActiveTab={onNavigate} />}
          </Suspense>}
        </div>
      </div>)}
    </div>
  </div>;
}
