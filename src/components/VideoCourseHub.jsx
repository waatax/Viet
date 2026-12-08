import React, { lazy, Suspense, useState } from 'react';
import { Clapperboard, Library } from 'lucide-react';
import LifeVideoSeries from './LifeVideoSeries';

const DialogueVideos = lazy(() => import('./DialogueVideos'));

function hasLegacyJump() {
  try { return Boolean(sessionStorage.getItem('viet_dialogue_video')); } catch { return false; }
}

export default function VideoCourseHub({ episode, view, initialVideoId, onNavigate, onOpenSession }) {
  const [legacyJump, setLegacyJump] = useState(hasLegacyJump);
  const archive = view === 'archive' || Boolean(initialVideoId) || legacyJump;
  const openSeries = number => onNavigate('dialogvideo', { episode: number });
  return <div className="journey journey-video-hub">
    <nav className="journey-study-nav" aria-label="影片課程系列">
      <button type="button" aria-current={!archive ? 'page' : undefined} onClick={() => { setLegacyJump(false); openSeries(episode); }}><Clapperboard size={17} aria-hidden="true" />越文學習 2.0</button>
      <button type="button" aria-current={archive ? 'page' : undefined} onClick={() => onNavigate('dialogvideo', { view: 'archive' })}><Library size={17} aria-hidden="true" />會話與發音教材</button>
    </nav>
    {archive ? <Suspense fallback={<p role="status">正在載入原有影片教材…</p>}>
      <DialogueVideos initialVideoId={initialVideoId} onNavigate={onNavigate} />
    </Suspense> : <LifeVideoSeries episodeNumber={episode} onEpisode={openSeries} onOpenSession={onOpenSession} />}
  </div>;
}
