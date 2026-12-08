import React, { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Film, Headphones, ListVideo, Play, Search } from 'lucide-react';
import { LIFE_EPISODES, LIFE_PLAYLIST_URL, getLifeEpisode, lifeEpisodeUrl } from '../data/vietnameseVideoSeries';
import { audioEngine } from '../services/audioEngine';
import { youtubeThumbUrl } from '../data/youtubeVideos';
import '../styles/conversation-journey.css';

const topics = { all: '全部', daily: '日常生活', travel: '旅行應對', work: '工作溝通' };
const formatDuration = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const episodeLabel = number => `第 ${String(number).padStart(2, '0')} 集`;

export default function LifeVideoSeries({ episodeNumber, onEpisode, onOpenSession }) {
  const [topic, setTopic] = useState('all');
  const [query, setQuery] = useState('');
  const current = getLifeEpisode(episodeNumber) || LIFE_EPISODES[0];
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase().replace(/\s+/g, '');
    return LIFE_EPISODES.filter(episode => (topic === 'all' || episode.topic === topic) && (
      !term || `${episodeLabel(episode.number)}${episode.title}${topics[episode.topic]}${episode.task}`.toLowerCase().replace(/\s+/g, '').includes(term)
      || (/^\d+$/.test(term) && episode.number === Number(term))
    ));
  }, [topic, query]);
  const stopAudio = () => audioEngine.stop();

  return <section className="journey-video-series" aria-labelledby="life-series-title">
    <header className="journey-library-heading">
      <div>
        <span className="journey-kicker">WL 學習頻道 · {LIFE_EPISODES.length} 集</span>
        <h1 id="life-series-title">越文學習 Version 2.0</h1>
        <p>從機場接機、街邊點餐一路練到商務拜會。依集數學，也可以直接找你需要的情境。</p>
      </div>
      <a className="journey-button journey-outline" href={LIFE_PLAYLIST_URL} target="_blank" rel="noopener noreferrer" onClick={stopAudio}><ListVideo size={18} aria-hidden="true" />開啟完整播放清單 <ExternalLink size={15} aria-hidden="true" /></a>
    </header>

    <div className="journey-video-feature journey-panel" aria-labelledby="life-episode-title">
      <a href={lifeEpisodeUrl(current.videoId)} target="_blank" rel="noopener noreferrer" onClick={stopAudio} className="journey-video-cover" aria-label={`在 YouTube 播放第 ${current.number} 集：${current.title}`}>
        <img width="480" height="360" loading="lazy" src={youtubeThumbUrl(current.videoId)} alt="" />
        <span><Play size={24} aria-hidden="true" fill="currentColor" /></span>
      </a>
      <div className="journey-video-info">
        <span className="journey-kicker">{episodeLabel(current.number)} · {topics[current.topic]} · {formatDuration(current.seconds)}</span>
        <h2 id="life-episode-title">{current.title}</h2>
        <p><strong>看完試著說</strong>　{current.task}</p>
        <div className="journey-actions">
          <a className="journey-button journey-primary" href={lifeEpisodeUrl(current.videoId)} target="_blank" rel="noopener noreferrer" onClick={stopAudio}>在 YouTube 播放 <ExternalLink size={16} aria-hidden="true" /></a>
          {current.scene && <button type="button" className="journey-button journey-outline" onClick={() => onOpenSession(current.scene, 'practice')}>練相關句型 <ArrowRight size={16} aria-hidden="true" /></button>}
        </div>
      </div>
    </div>

    <div className="journey-video-directory">
      <div className="journey-section-header"><div><h2>各集影片</h2><p>點集名看練習任務，或用右側連結直接播放。</p></div></div>
      <div className="journey-video-filters">
        <div className="journey-options" role="group" aria-label="影片主題">
          {Object.entries(topics).map(([id, label]) => <button type="button" className="journey-button journey-outline" key={id} aria-pressed={topic === id} onClick={() => setTopic(id)}>{label}</button>)}
        </div>
        <label className="journey-video-search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="搜尋集數或情境" placeholder="搜尋集數或情境" value={query} onChange={event => setQuery(event.target.value)} /></label>
      </div>
      {!filtered.length && <p className="journey-panel" role="status">未找到符合的影片。可以清除搜尋或切回全部主題。</p>}
      <ul className="journey-video-list" aria-label="播放清單各集">
        {filtered.map(episode => <li key={episode.videoId} data-selected={current.number === episode.number}>
          <button type="button" aria-current={current.number === episode.number ? 'true' : undefined} onClick={() => onEpisode(episode.number)}>
            <span className="journey-video-number"><Film size={16} aria-hidden="true" />{episodeLabel(episode.number)}</span>
            <span><strong>{episode.title}</strong><small>{topics[episode.topic]} · {formatDuration(episode.seconds)}</small></span>
          </button>
          <a href={lifeEpisodeUrl(episode.videoId)} target="_blank" rel="noopener noreferrer" aria-label={`播放第 ${episode.number} 集：${episode.title}`} onClick={stopAudio}><Headphones size={17} aria-hidden="true" /><ExternalLink size={13} aria-hidden="true" /></a>
        </li>)}
      </ul>
    </div>
  </section>;
}
