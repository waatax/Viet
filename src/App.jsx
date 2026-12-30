import React, { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { BookOpen, Gamepad2, Home, ChevronRight, ArrowUp, Settings2, Sparkles, Trophy, Award, X, Target, Activity } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useLanguage } from './context/LanguageContext';
import { gamificationEngine } from './utils/gamificationEngine';
import { audioEngine } from './services/audioEngine';
import { ALL_NAV_ITEMS, RECALL_TABS, SPECIAL_TABS, appRouteHash, readAppRoute } from './config/navigation';
import { APP_VERSION, BUILD_REVISION } from './config/release';
import { BrandMark } from './components/BrandMark';
import JourneyHome from './components/JourneyHome';
import { loadJourneyGoal, saveJourneyGoal } from './services/conversationJourney';

const lazyNamed = (loader, exportName) => lazy(() => loader().then(module => ({ default: module[exportName] })));
const ListeningStudio = lazy(() => import('./components/ListeningStudio'));
const JourneyStudio = lazy(() => import('./components/JourneyStudio'));
const SentenceFirstStudio = lazy(() => import('./components/SentenceFirstStudio'));
const MasteryStudio = lazy(() => import('./components/MasteryStudio'));
const JourneyLibrary = lazy(() => import('./components/JourneyLibrary'));
const RecallLab = lazy(() => import('./components/RecallLab'));
const CompleteStudyBar = lazy(() => import('./components/CompleteStudyBar'));
const UltralearningCoach = lazy(() => import('./components/UltralearningCoach'));
// Teaching notes render below each module, so they load after the module itself
const KnowledgeGuide = lazyNamed(() => import('./components/KnowledgeGuide'), 'KnowledgeGuide');
const QuestModule = lazyNamed(() => import('./components/QuestModule'), 'QuestModule');
const TopicMasteryModule = lazyNamed(() => import('./components/TopicMasteryModule'), 'TopicMasteryModule');
const FastTrackModule = lazyNamed(() => import('./components/FastTrackModule'), 'default');
const BusinessHubModule = lazyNamed(() => import('./components/BusinessHubModule'), 'default');
const MacroPolModule = lazy(() => import('./components/MacroPolModule'));
const ScientificMethodModule = lazyNamed(() => import('./components/ScientificMethodModule'), 'default');
const EmergencyKitModule = lazyNamed(() => import('./components/EmergencyKitModule'), 'default');
const AlphabetModule = lazyNamed(() => import('./components/AlphabetModule'), 'AlphabetModule');
const AccentModule = lazyNamed(() => import('./components/AccentModule'), 'AccentModule');
const ShoppingModule = lazyNamed(() => import('./components/ShoppingModule'), 'ShoppingModule');
const ConversationModule = lazyNamed(() => import('./components/ConversationModule'), 'ConversationModule');
const VideoCourseHub = lazy(() => import('./components/VideoCourseHub'));
const VietnameseSongsModule = lazyNamed(() => import('./components/VietnameseSongsModule'), 'default');
const PhrasesModule = lazyNamed(() => import('./components/PhrasesModule'), 'PhrasesModule');
const FlashcardModule = lazyNamed(() => import('./components/FlashcardModule'), 'FlashcardModule');
const GrammarModule = lazyNamed(() => import('./components/GrammarModule'), 'GrammarModule');
const HanVietModule = lazyNamed(() => import('./components/HanVietModule'), 'HanVietModule');
const PronounModule = lazyNamed(() => import('./components/PronounModule'), 'PronounModule');
const QuizModule = lazyNamed(() => import('./components/QuizModule'), 'QuizModule');
const ShadowingModule = lazyNamed(() => import('./components/ShadowingModule'), 'default');
const SentenceBuilderModule = lazyNamed(() => import('./components/SentenceBuilderModule'), 'default');
const ToneGameModule = lazyNamed(() => import('./components/ToneGameModule'), 'default');
const AchievementsModal = lazyNamed(() => import('./components/AchievementsModal'), 'default');
const DailyQuestModal = lazyNamed(() => import('./components/DailyQuestModal'), 'default');
const ChapterFinderModal = lazyNamed(() => import('./components/ChapterFinderModal'), 'default');
const AudioDiagnosticModal = lazyNamed(() => import('./components/AudioDiagnosticModal'), 'default');
const BookmarksModal = lazyNamed(() => import('./components/BookmarksModal'), 'default');
const VietWordLookup = lazyNamed(() => import('./components/VietWordLookup'), 'VietWordLookup');

const readPreference = (key, fallback) => {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
};
const writePreference = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* Learning remains available without storage. */ }
};

// v2.28 Hanami Lab redesign: fresh light (washi/sakura) is the default.
// Older builds auto-saved 'dark' for every visitor, so reset once per browser;
// any choice made after this persists. Runs at module load (not in a
// useState initializer, which StrictMode would invoke twice).
if (typeof window !== 'undefined' && readPreference('viet_theme_hanami', '') !== '1') {
  writePreference('viet_theme', 'light');
  writePreference('viet_theme_hanami', '1');
}

export function App() {
  const { learningMode, t } = useLanguage();

  // Theme state: light or dark (two cohesive visual modes)
  const [theme, setTheme] = useState(() => (
    readPreference('viet_theme', 'light') === 'dark' ? 'dark' : 'light'
  ));

  // Font size state: small, normal, large, xlarge
  const [fontSize, setFontSize] = useState(() => {
    return readPreference('viet_fontsize', 'normal');
  });

  // Accent preference: north or south
  const [selectedAccent, setSelectedAccent] = useState(() => {
    return readPreference('viet_accent', 'north');
  });

  // Speech rate preference: 1.0 or 0.75
  const [speechRate, setSpeechRateState] = useState(() => audioEngine.getSpeechRate());

  // Instant hover/click Vietnamese word translation & pronunciation lookup
  const [wordLookupEnabled, setWordLookupEnabled] = useState(() => {
    return readPreference('viet_word_lookup_enabled', 'true') !== 'false';
  });
  const [wordLookupAutoSpeak, setWordLookupAutoSpeak] = useState(() => {
    return readPreference('viet_word_lookup_autospeak', 'true') !== 'false';
  });

  useEffect(() => {
    writePreference('viet_word_lookup_enabled', String(wordLookupEnabled));
  }, [wordLookupEnabled]);

  useEffect(() => {
    writePreference('viet_word_lookup_autospeak', String(wordLookupAutoSpeak));
  }, [wordLookupAutoSpeak]);

  const handleSetSpeechRate = (rate) => {
    audioEngine.setSpeechRate(rate);
    setSpeechRateState(rate);
  };

  // Active module tab
  const [route, setRoute] = useState(() => readAppRoute(window.location.hash));
  const routeHash = useRef(window.location.hash);
  const activeTab = route.tab;
  const [moduleView, setModuleView] = useState('practice');
  const [targetPointIndex, setTargetPointIndex] = useState(null);
  const [goalId, setGoalId] = useState(loadJourneyGoal);
  const [goalSaved, setGoalSaved] = useState(true);

  // Show Back To Top Button
  const [showBackToTop, setShowBackToTop] = useState(false);

  // Modals Open State
  const [isAchievementsModalOpen, setIsAchievementsModalOpen] = useState(false);
  const [isDailyQuestsOpen, setIsDailyQuestsOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');
  const [searchHit, setSearchHit] = useState(null);
  const [isChapterFinderOpen, setIsChapterFinderOpen] = useState(false);
  const [isAudioDiagOpen, setIsAudioDiagOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);

  // User Gamification Stats
  const [userStats, setUserStats] = useState(() => {
    try {
      const saved = localStorage.getItem('viet_user_stats');
      return saved ? JSON.parse(saved) : { xp: 0, streak: 1, lastLoginDate: '', masteredWords: [] };
    } catch {
      return { xp: 0, streak: 1, lastLoginDate: '', masteredWords: [] };
    }
  });

  const [levelUpData, setLevelUpData] = useState(null);
  const [unlockedBadgeData, setUnlockedBadgeData] = useState(null);

  // Effect: Sync Theme attribute to html tag
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    writePreference('viet_theme', theme);
  }, [theme]);

  // Effect: Sync Font Size attribute to html tag
  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
    writePreference('viet_fontsize', fontSize);
  }, [fontSize]);

  // Effect: Sync Accent preference
  useEffect(() => {
    writePreference('viet_accent', selectedAccent);
  }, [selectedAccent]);

  // Effect: Persist Stats
  useEffect(() => {
    writePreference('viet_user_stats', JSON.stringify(userStats));
  }, [userStats]);

  // Keep historical achievements available in their own panel.
  useEffect(() => {
    setUserStats(prev => {
      const { newStreak, newLastLoginDate, streakUpdated } = gamificationEngine.processLoginStreak(prev.lastLoginDate, prev.streak);
      const updated = streakUpdated ? { ...prev, streak: newStreak, lastLoginDate: newLastLoginDate } : prev;
      if (streakUpdated) gamificationEngine.checkAchievements(updated);
      return updated;
    });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (routeHash.current === hash) return;
      routeHash.current = hash;
      setRoute(readAppRoute(hash));
      setModuleView('practice');
      setSearchHit(null);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Global Keyboard Shortcuts: Ctrl+K (Finder), Ctrl+B (Bookmarks), Ctrl+Shift+A (Audio Diagnostics)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsChapterFinderOpen(prev => !prev);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsBookmarksOpen(prev => !prev);
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsAudioDiagOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Real-time XP celebration listener from KnowledgeSprint
  useEffect(() => {
    const handleAddXp = (e) => {
      const amount = e?.detail?.amount;
      if (amount && typeof amount === 'number') {
        updateUserStats(amount);
      }
    };
    window.addEventListener('viet_add_xp', handleAddXp);
    return () => window.removeEventListener('viet_add_xp', handleAddXp);
  }, []);

  const handleStartStudy = (moduleId, pointIdx = null) => {
    setTargetPointIndex(Number.isInteger(pointIdx) ? pointIdx : null);
    setActiveTab(moduleId);
    setModuleView('knowledge');
  };

  const handleSelectChapter = (chapter) => {
    if (chapter && chapter.moduleId) {
      if (Number.isInteger(chapter.destination?.point)) {
        handleStartStudy(chapter.moduleId, chapter.destination.point);
        return;
      }
      if (['session', 'mastery'].includes(chapter.moduleId)) {
        setActiveTab(chapter.moduleId, chapter.destination);
        return;
      }
      if (chapter.moduleId === 'dialogvideo') {
        setActiveTab('dialogvideo', chapter.destination?.dialogVideo ? { view: 'archive' } : chapter.destination);
        if (chapter.destination?.dialogVideo) setSearchHit(chapter);
        return;
      }
      setActiveTab(chapter.moduleId);
      if (chapter.destination) setSearchHit(chapter);
      if (chapter.targetParam) {
        sessionStorage.setItem('viet_target_chapter', JSON.stringify(chapter));
        window.dispatchEvent(new CustomEvent('viet_jump_chapter', { detail: chapter }));
      }
    }
  };

  const setActiveTab = (moduleId, destination) => {
    const nextHash = appRouteHash(moduleId, destination);
    const nextRoute = readAppRoute(nextHash);
    setSearchHit(null);
    setRoute(nextRoute);
    setModuleView('practice');
    routeHash.current = nextHash;
    if (window.location.hash !== nextHash) window.location.hash = nextHash;
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Persist last visited module for Resume Learning feature
    if (!['path', 'session', 'library'].includes(nextRoute.tab)) {
      try {
        const now = Date.now();
        localStorage.setItem('viet_last_visited', JSON.stringify({
          tab: nextRoute.tab,
          moduleId: nextRoute.tab,
          time: now,
          timestamp: now
        }));
      } catch (e) {}
    }
  };

  const openSession = (scene, view) => setActiveTab('session', { scene, view });
  const openSearch = (query = '') => {
    setInitialQuery(query);
    setIsChapterFinderOpen(true);
  };

  // Effect: Window scroll listener for back-to-top
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const updateUserStats = (action) => {
    if (typeof action === 'number') {
      action = { type: 'ADD_XP', payload: action };
    }

    // Process daily quest progression
    if (action && action.type) {
      const questResult = gamificationEngine.processQuestEvent(action);
      if (questResult.newlyCompleted.length > 0) {
        audioEngine.playQuestCompleteSound();
      }
    }

    if (action.type === 'ADD_XP' || action.payload) {
      setUserStats(prev => {
        const oldLevel = gamificationEngine.calculateLevel(prev.xp);
        const newXp = Math.max(0, prev.xp + (action.payload || 0));
        const newLevel = gamificationEngine.calculateLevel(newXp);
        const newStats = { ...prev, xp: newXp };

        // Level Up Trigger
        if (newLevel > oldLevel) {
          setLevelUpData({ level: newLevel });
          audioEngine.playLevelUpFanfare();
        }

        // Achievement Check
        const newlyUnlocked = gamificationEngine.checkAchievements(newStats, action);
        if (newlyUnlocked.length > 0) {
          setUnlockedBadgeData(newlyUnlocked[0]);
          audioEngine.playBadgeUnlockSound();
        }

        return newStats;
      });
    } else {
      // Non-XP action achievement check
      const newlyUnlocked = gamificationEngine.checkAchievements(userStats, action);
      if (newlyUnlocked.length > 0) {
        setUnlockedBadgeData(newlyUnlocked[0]);
        audioEngine.playBadgeUnlockSound();
      }
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-container">
      <a className="skip-link" href="#main-content" onClick={event => {
        event.preventDefault();
        document.getElementById('main-content')?.focus();
      }}>跳至主要內容</a>

      {/* Top Navbar Header */}
      <Navbar 
        theme={theme}
        setTheme={setTheme}
        fontSize={fontSize}
        setFontSize={setFontSize}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userStats={userStats}
        selectedAccent={selectedAccent}
        setSelectedAccent={setSelectedAccent}
        speechRate={speechRate}
        setSpeechRate={handleSetSpeechRate}
        wordLookupEnabled={wordLookupEnabled}
        setWordLookupEnabled={setWordLookupEnabled}
        wordLookupAutoSpeak={wordLookupAutoSpeak}
        setWordLookupAutoSpeak={setWordLookupAutoSpeak}
        onOpenAchievements={() => setIsAchievementsModalOpen(true)}
        onOpenDailyQuests={() => setIsDailyQuestsOpen(true)}
        onOpenChapterFinder={() => setIsChapterFinderOpen(true)}
        onOpenAudioDiagnostic={() => setIsAudioDiagOpen(true)}
        onOpenBookmarks={() => setIsBookmarksOpen(true)}
      />

      {/* Main Learning Module View */}
      <main id="main-content" className="main-content" tabIndex="-1">
        <ErrorBoundary>
          <Suspense fallback={<div className="module-loading" role="status">載入學習內容中…</div>}>
            <div key={activeTab} className="module-stage-enter">
            {activeTab !== 'path' && !SPECIAL_TABS.includes(activeTab) && <nav className="module-workspace-nav" aria-label="本課學習工作台">
              <div className="workspace-location"><button onClick={() => setActiveTab('path')}><Home size={17} aria-hidden="true" /> 學習首頁</button><ChevronRight size={15} aria-hidden="true" /><span>{t(ALL_NAV_ITEMS.find(item => item.id === activeTab)?.labelKey || 'tabs.path')}</span></div>
              <div className="workspace-options"><button aria-pressed={moduleView === 'practice'} onClick={() => { audioEngine.stop(); setModuleView('practice'); }}><Gamepad2 size={18} aria-hidden="true" /> 互動練習</button><button aria-pressed={moduleView === 'knowledge'} onClick={() => { audioEngine.stop(); setModuleView('knowledge'); }}><BookOpen size={18} aria-hidden="true" /> 知識圖解・10 點聽說讀闖關</button></div>
            </nav>}
            {!['path', 'mastery', 'library'].includes(activeTab) && <CompleteStudyBar moduleId={activeTab} onNavigate={setActiveTab} />}
            {RECALL_TABS.includes(activeTab) && activeTab !== 'path' && activeTab !== 'songs' && <RecallLab unit={activeTab} accent={selectedAccent} />}
            {activeTab === 'path' && (
              <JourneyHome goalId={goalId} goalSaved={goalSaved} onSelectGoal={id => { setGoalId(id); setGoalSaved(saveJourneyGoal(id)); }} onOpenSession={openSession} onNavigate={setActiveTab} />
            )}
            {activeTab === 'session' && (
              <JourneyStudio goalId={goalId} sceneId={route.scene} view={route.view} selectedAccent={selectedAccent} onOpenSession={openSession} onNavigate={setActiveTab} />
            )}
            {activeTab === 'mastery' && <MasteryStudio view={route.view} unitId={route.unit} accent={selectedAccent}
              onNavigate={setActiveTab} onOpen={destination => setActiveTab('mastery', destination)} />}
            {activeTab === 'sentences' && <SentenceFirstStudio view={route.view} sentenceId={route.sentence}
              accent={selectedAccent} onNavigate={(view, sentence) => setActiveTab('sentences', { view, sentence })} />}
            {activeTab === 'library' && (
              <JourneyLibrary
                onNavigate={setActiveTab}
                onStartStudy={handleStartStudy}
                onOpenSearch={openSearch}
                selectedAccent={selectedAccent}
                setSelectedAccent={setSelectedAccent}
                updateUserStats={updateUserStats}
                onOpenChapterFinder={openSearch}
                onSelectChapter={handleSelectChapter}
                KnowledgeGuideComponent={KnowledgeGuide}
              />
            )}
            {activeTab === 'dialogvideo' && <VideoCourseHub key={searchHit?.id} episode={route.episode} view={route.view} initialVideoId={searchHit?.destination?.dialogVideo} onNavigate={setActiveTab} onOpenSession={openSession} />}
            {activeTab === 'songs' && (
              <>
                <VietnameseSongsModule key={searchHit?.id} initialSongId={searchHit?.destination?.songId} selectedAccent={selectedAccent} updateUserStats={updateUserStats} />
                <div className="vs-recall-wrap">
                  <RecallLab unit={activeTab} accent={selectedAccent} />
                </div>
              </>
            )}
            {activeTab === 'listen' && <ListeningStudio key={searchHit?.id} initialLessonId={searchHit?.destination?.capsule} onNavigate={setActiveTab} />}
            {activeTab === 'ultra' && <UltralearningCoach selectedAccent={selectedAccent} onNavigate={setActiveTab} onStartStudy={handleStartStudy} updateUserStats={updateUserStats} />}
            {moduleView === 'practice' && <>
            {activeTab === 'quest' && (
              <QuestModule
                selectedAccent={selectedAccent}
                updateUserStats={updateUserStats}
              />
            )}
            {activeTab === 'topics' && <TopicMasteryModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'macropol' && <MacroPolModule setActiveTab={setActiveTab} updateUserStats={updateUserStats} />}
            {activeTab === 'fasttrack' && <FastTrackModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'business' && <BusinessHubModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'science' && <ScientificMethodModule setActiveTab={setActiveTab} updateUserStats={updateUserStats} />}
            {activeTab === 'emergency' && <EmergencyKitModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'alphabet' && <AlphabetModule key={searchHit?.id} initialTarget={searchHit?.destination} selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'accent' && <AccentModule selectedAccent={selectedAccent} setSelectedAccent={setSelectedAccent} setActiveTab={setActiveTab} updateUserStats={updateUserStats} />}
            {activeTab === 'shopping' && <ShoppingModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'conversation' && <ConversationModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'phrases' && <PhrasesModule key={searchHit?.id} initialQuery={searchHit?.destination?.phrase} selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'flashcards' && <FlashcardModule key={searchHit?.id} searchTarget={searchHit?.destination} selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'grammar' && <GrammarModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'hanviet' && <HanVietModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'pronoun' && <PronounModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'quiz' && <QuizModule userStats={userStats} updateUserStats={updateUserStats} selectedAccent={selectedAccent} setActiveTab={setActiveTab} />}
            {activeTab === 'shadowing' && <ShadowingModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'sentence' && <SentenceBuilderModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            {activeTab === 'tonegame' && <ToneGameModule selectedAccent={selectedAccent} updateUserStats={updateUserStats} setActiveTab={setActiveTab} />}
            </>}
            {moduleView === 'knowledge' && activeTab !== 'path' && (
              <KnowledgeGuide
                key={`${activeTab}-${targetPointIndex ?? 'def'}`}
                moduleId={activeTab}
                initialPointIndex={targetPointIndex}
                selectedAccent={selectedAccent}
                onSelectChapter={handleSelectChapter}
                setActiveTab={setActiveTab}
              />
            )}
            </div>
          </Suspense>
        </ErrorBoundary>
      </main>

      {/* Floating Back To Top Button */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="speaker-btn back-to-top"
          title="回到頂端"
          aria-label="回到頁面頂端"
        >
          <ArrowUp size={20} />
        </button>
      )}

      {/* Level-Up Celebration Modal */}
      {levelUpData && (
        <div className="ios-sheet-backdrop" onClick={() => { audioEngine.playHaptic('tap'); setLevelUpData(null); }} role="dialog" aria-modal="true">
          <div className="ios-sheet-card" style={{ maxWidth: '440px', textAlign: 'center', padding: '2.5rem 2rem', border: '2px solid var(--brand-gold)' }} onClick={(e) => e.stopPropagation()}>
            <div className="ios-sheet-grabber" />
            <div style={{ fontSize: '3.5rem', margin: '0.5rem 0 0.3rem' }}>🏆✨</div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--brand-gold)', margin: '0 0 0.5rem' }}>
              LEVEL UP!
            </h2>
            <div style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              color: 'var(--brand-primary)',
              marginBottom: '1rem'
            }}>
              等級晉升至 Lv. {levelUpData.level}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
              恭喜您！您的越語神經元正在以倍速建立連結！解鎖全新成就勳章與榮耀稱號。
            </p>
            <button
              className="primary-action"
              style={{ width: '100%', padding: '0.85rem', fontSize: '1.05rem', fontWeight: 800 }}
              onClick={() => { audioEngine.playHaptic('success'); setLevelUpData(null); }}
            >
              繼續征服越語 🚀
            </button>
          </div>
        </div>
      )}

      {/* Achievement Unlocked Sparkle Modal */}
      {unlockedBadgeData && (
        <div className="ios-sheet-backdrop" onClick={() => { audioEngine.playHaptic('tap'); setUnlockedBadgeData(null); }} role="dialog" aria-modal="true">
          <div className="ios-sheet-card" style={{ maxWidth: '440px', textAlign: 'center', padding: '2.5rem 2rem', border: '2px solid var(--brand-gold)' }} onClick={(e) => e.stopPropagation()}>
            <div className="ios-sheet-grabber" />
            <div style={{ fontSize: '4rem', margin: '0.5rem 0 0.3rem', animation: 'bounce 1s infinite' }}>
              {unlockedBadgeData.icon}
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--brand-gold)', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
              ✨ ACHIEVEMENT UNLOCKED! ✨
            </div>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: 'var(--text-primary)', margin: '0 0 0.5rem' }}>
              {learningMode === 'zh' ? unlockedBadgeData.titleZh : unlockedBadgeData.titleEn}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.5, marginBottom: '1.25rem' }}>
              {learningMode === 'zh' ? unlockedBadgeData.descZh : unlockedBadgeData.descEn}
            </p>
            <div style={{
              display: 'inline-block',
              background: 'rgba(234, 179, 8, 0.12)',
              border: '1px solid var(--brand-gold)',
              borderRadius: 'var(--radius-full)',
              padding: '0.35rem 1rem',
              color: 'var(--brand-gold)',
              fontWeight: 800,
              fontSize: '0.95rem',
              marginBottom: '1.5rem'
            }}>
              +{unlockedBadgeData.bonusXp} BONUS XP 獲得！
            </div>
            <button
              className="primary-action"
              style={{ width: '100%', padding: '0.8rem', fontSize: '1.05rem', fontWeight: 800 }}
              onClick={() => { audioEngine.playHaptic('success'); setUnlockedBadgeData(null); }}
            >
              太棒了，收下勳章 🎖️
            </button>
          </div>
        </div>
      )}

      {/* Full Achievements Showcase Modal */}
      <Suspense fallback={null}>
        {isAchievementsModalOpen && <AchievementsModal
          userStats={userStats}
          isOpen={isAchievementsModalOpen}
          onClose={() => setIsAchievementsModalOpen(false)}
        />}
      </Suspense>

      {/* Daily Quests Modal */}
      <Suspense fallback={null}>
        {isDailyQuestsOpen && <DailyQuestModal
          userStats={userStats}
          updateUserStats={updateUserStats}
          isOpen={isDailyQuestsOpen}
          onClose={() => setIsDailyQuestsOpen(false)}
        />}
      </Suspense>

      {/* Global Chapter Finder Modal */}
      <Suspense fallback={null}>
        {isChapterFinderOpen && <ChapterFinderModal initialQuery={initialQuery}
          isOpen={isChapterFinderOpen}
          onClose={() => { setIsChapterFinderOpen(false); setInitialQuery(''); }}
          onSelectChapter={handleSelectChapter}
        />}
      </Suspense>

      {/* Audio Diagnostic Studio Modal */}
      <Suspense fallback={null}>
        {isAudioDiagOpen && <AudioDiagnosticModal
          isOpen={isAudioDiagOpen}
          onClose={() => setIsAudioDiagOpen(false)}
          selectedAccent={selectedAccent}
        />}
      </Suspense>

      {/* Personal Word Bank & Bookmarks Modal */}
      <Suspense fallback={null}>
        {isBookmarksOpen && <BookmarksModal
          isOpen={isBookmarksOpen}
          onClose={() => setIsBookmarksOpen(false)}
          selectedAccent={selectedAccent}
          updateUserStats={updateUserStats}
        />}
      </Suspense>

      {/* Global Hover/Click Vietnamese Word Translator & Pronunciation Popover */}
      {wordLookupEnabled && activeTab !== 'session' && (
        <Suspense fallback={null}>
          <VietWordLookup
            enabled={wordLookupEnabled}
            autoSpeakOnClick={wordLookupAutoSpeak}
            selectedAccent={selectedAccent}
            activeTab={activeTab}
          />
        </Suspense>
      )}

      {/* Editorial Footer V2 */}
      <footer className="footer footer-v2">
        <div className="footer-content">
          <div className="footer-brand-block">
            <div className="footer-brand-title">
              <span className="footer-brand-mark" aria-hidden="true"><BrandMark size={24} /></span>
              <span>越語學習通 · Chào Việt Nam!</span>
              <span className="footer-ver-pill">v{APP_VERSION}</span>
            </div>
            <div className="footer-sub-copy">
              {learningMode === 'zh'
                ? '先試說，再對照。把一句話帶進生活。'
                : 'Try it, check it, and use it in a new situation.'}
            </div>
            <a className="footer-release-link" href={`${import.meta.env.BASE_URL}release.json`}>
              <span>{learningMode === 'zh' ? '版本紀錄' : 'Release details'}</span>
              <span>· {BUILD_REVISION.slice(0, 7)}</span>
            </a>
          </div>

          <div className="footer-actions-row">
            <button
              type="button"
              className="footer-tool-btn accent-jade"
              onClick={() => { audioEngine.playHaptic('tap'); setIsAudioDiagOpen(true); }}
              title="音訊健康檢驗儀 (Ctrl+Shift+A)"
            >
              <Activity size={14} />
              <span>{learningMode === 'zh' ? '檢音儀' : 'Audio Lab'}</span>
            </button>

            <button
              type="button"
              className="footer-tool-btn"
              onClick={() => { audioEngine.playHaptic('tap'); setIsDailyQuestsOpen(true); }}
            >
              <Target size={14} />
              <span>{learningMode === 'zh' ? '每日挑戰' : 'Quests'}</span>
            </button>

            <button
              type="button"
              className="footer-tool-btn"
              onClick={() => { audioEngine.playHaptic('tap'); setIsAchievementsModalOpen(true); }}
            >
              <Trophy size={14} />
              <span>{learningMode === 'zh' ? '成就勳章' : 'Badges'}</span>
            </button>

            <button
              type="button"
              className="footer-tool-btn"
              onClick={() => { audioEngine.playHaptic('selection'); setActiveTab('ultra'); }}
            >
              <Sparkles size={14} />
              <span>{learningMode === 'zh' ? '交錯練習' : 'Ultralearn'}</span>
            </button>

            <div className="footer-accent-group" role="group" aria-label={learningMode === 'zh' ? '預設口音' : 'Default accent'}>
              <span className="footer-accent-label">
                <Settings2 size={13} />
                <span>{learningMode === 'zh' ? '口音' : 'Accent'}</span>
              </span>
              <button
                type="button"
                className={`accent-chip ${selectedAccent === 'north' ? 'active' : ''}`}
                onClick={() => { audioEngine.playHaptic('tap'); setSelectedAccent('north'); }}
              >
                {t('northAccent')}
              </button>
              <button
                type="button"
                className={`accent-chip ${selectedAccent === 'south' ? 'active' : ''}`}
                onClick={() => { audioEngine.playHaptic('tap'); setSelectedAccent('south'); }}
              >
                {t('southAccent')}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
