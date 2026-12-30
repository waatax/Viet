/**
 * Multi-Tiered Native Audio Engine for Vietnamese Learning Hub
 * 
 * Features:
 * 1. Tier 0: Direct Pre-Bundled High-Fidelity MP3 Audio Bank (Zero latency, Zero CORS, Zero network failure)
 * 2. Tier 1: Dynamic High-Fidelity Native Vietnamese Audio Stream (with local Audio Cache)
 * 3. Tier 2: Web Speech API (Used only if native vi-VN voice is verified installed on client OS)
 * 4. Tier 3: Web Audio API 6-Tone Harmonic Pitch Synthesizer with Authentic Regional Dialects (Hanoi 6 Tones vs Saigon 5 Tones with Hỏi/Ngã Merger)
 * 5. Dialect Transformer: Converts text phonetically for authentic Southern pronunciation (Ngã -> Hỏi merger, initial/final consonants)
 * 6. Text Sanitizer: Cleans brackets, Chinese/English translations, and formatting for crystal-clear speech
 * 7. State Management: Event subscription for active audio status, playing animation, and speed control
 */

// Audio manifests (1.93 MB combined) load dynamically via ensureManifest() so initial
// page render does not block on downloading/parsing 22k+ audio entries.

class AudioEngine {
  constructor() {
    this.currentAudio = null;
    this.currentOscillators = [];
    this.audioCtx = null;
    this.audioCache = new Map();
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.voices = [];
    this.hasNativeVietVoice = false;
    this.manifest = {};
    this.manifestLoaded = false;
    this.manifestPromise = null;
    this.normalizedManifest = new Map();
    this.zhManifest = new Map();
    this.sessionId = 0;
    this.currentCleanup = null;
    // One shared <audio> element for every clip: once a tap has started it, WebKit lets the
    // same element keep playing later clips from timers, so sequenced dialogues don't get blocked on iOS.
    this.mediaEl = null;
    this.stopListeners = new Set();

    this.speechRate = 1.0;
    if (typeof window !== 'undefined') {
      try {
        const savedRate = localStorage.getItem('viet_speech_rate');
        if (savedRate) this.speechRate = parseFloat(savedRate) || 1.0;
      } catch (e) {}
    }

    this.listeners = new Set();
    this.state = {
      isPlaying: false,
      activeText: null,
      activeKey: null,
      accent: 'north',
      speechRate: this.speechRate,
      error: null
    };

    if (typeof window !== 'undefined') {
      this.initVoices();
      if (this.synth) {
        this.synth.onvoiceschanged = () => this.initVoices();
      }
      this.setupUserGestureUnlock();
      this.scheduleManifestWarmup();
    }
    this.offlineService = null;
  }

  scheduleManifestWarmup() {
    if (typeof window === 'undefined' || this.manifestLoaded) return;
    const warm = () => { this.ensureManifest(); };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(warm, { timeout: 1800 });
    } else {
      setTimeout(warm, 600);
    }
  }

  ensureManifest() {
    if (this.manifestLoaded) return Promise.resolve();
    if (!this.manifestPromise) {
      this.manifestPromise = Promise.all([
        import('../data/audioManifest.json'),
        import('../data/audioManifestZh.json')
      ])
        .then(([viMod, zhMod]) => {
          this.manifest = viMod?.default || viMod || {};
          this.initManifest(zhMod?.default || zhMod || {});
          this.manifestLoaded = true;
        })
        .catch(() => {
          this.manifestPromise = null;
        });
    }
    return this.manifestPromise;
  }

  setOfflineService(service) {
    this.offlineService = service;
  }

  setSpeechRate(rate) {
    this.speechRate = Math.max(0.5, Math.min(rate, 2.0));
    try {
      localStorage.setItem('viet_speech_rate', this.speechRate.toString());
    } catch (e) {}
    this.notifyState({ speechRate: this.speechRate });
  }

  getSpeechRate() {
    return this.speechRate || 1.0;
  }

  setupUserGestureUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this.getAudioContext();
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('touchend', unlock, true);
      window.removeEventListener('click', unlock, true);
    };
    window.addEventListener('touchstart', unlock, true);
    window.addEventListener('touchend', unlock, true);
    window.addEventListener('click', unlock, true);
  }

  getAudioContext() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch (e) {
      return null;
    }
  }

  /**
   * Apple HIG Tactile Micro-Acoustic & Haptic Vibration Engine
   * Provides hyper-responsive tangible feedback for tabs, buttons, correct/incorrect actions.
   */
  playHaptic(type = 'tap') {
    try {
      // 1. Device physical vibration if supported (Android, PWA, Chrome on mobile)
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        if (type === 'tap') navigator.vibrate(8);
        else if (type === 'selection') navigator.vibrate(12);
        else if (type === 'success') navigator.vibrate([15, 40, 20]);
        else if (type === 'warning') navigator.vibrate([30, 30, 40]);
        else if (type === 'celebrate') navigator.vibrate([20, 50, 20, 50, 40]);
      }

      // 2. Synthesize Apple Taptic micro-acoustic clicks via Web Audio
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      if (type === 'tap') {
        // Ultra-short iOS keyboard click (12ms)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1100, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.012);

        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.014);
      } else if (type === 'selection') {
        // iOS picker wheel subtle acoustic tick (15ms)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.015);

        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.018);
      } else if (type === 'success') {
        // Warm iOS subtle dual chime
        [587.33, 880].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.06);

          gain.gain.setValueAtTime(0.001, now + idx * 0.06);
          gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.06 + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.2);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.06);
          osc.stop(now + idx * 0.06 + 0.22);
        });
      } else if (type === 'warning') {
        // Soft double-thump error dampener
        [220, 180].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);

          gain.gain.setValueAtTime(0.07, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.06);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.07);
        });
      }
    } catch (e) {
      // ignore silently
    }
  }


  initManifest(zhData = {}) {
    if (this.manifest) {
      Object.entries(this.manifest).forEach(([text, file]) => {
        if (text && file) {
          const nfc = String(text).normalize('NFC');
          const trimmed = nfc.trim();
          this.normalizedManifest.set(trimmed, file);
          this.normalizedManifest.set(trimmed.toLowerCase(), file);
          
          // Store without trailing punctuation
          const stripped = trimmed.replace(/[.,?!;:…]+$/g, '').trim();
          if (stripped) {
            this.normalizedManifest.set(stripped, file);
            this.normalizedManifest.set(stripped.toLowerCase(), file);
          }
        }
      });
    }
    Object.entries(zhData || {}).forEach(([text, file]) => {
      if (!text || !file) return;
      const key = String(text).normalize('NFC').trim();
      this.zhManifest.set(key, file);
      const stripped = key.replace(/[。！？，、.!?,\s]+$/u, '').trim();
      if (stripped) this.zhManifest.set(stripped, file);
    });
  }

  /**
   * Notified whenever playback is stopped from outside a speak() call
   * (user hit stop, module switched, tone synth took over, ...).
   */
  onStop(listener) {
    this.stopListeners.add(listener);
    return () => this.stopListeners.delete(listener);
  }

  getMediaElement() {
    if (!this.mediaEl) {
      this.mediaEl = new Audio();
      this.mediaEl.preload = 'auto';
    }
    return this.mediaEl;
  }

  buildAudioUrl(file) {
    const baseUrl = import.meta.env.BASE_URL || '/';
    return `${baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'}audio/${file}`;
  }

  /**
   * Resolves a pre-generated neural narration clip for a Chinese translation (zh-TW bank)
   */
  resolveNativeFile(text, lang = 'zh') {
    if (lang !== 'zh' || !text) return null;
    const cleaned = this.cleanNativeText(text, 'zh');
    if (!cleaned) return null;
    const stripped = cleaned.replace(/[。！？，、.!?,\s]+$/u, '').trim();
    return this.zhManifest.get(cleaned) || this.zhManifest.get(stripped) || null;
  }

  initVoices() {
    if (!this.synth) return;
    this.voices = this.synth.getVoices() || [];
    this.hasNativeVietVoice = this.voices.some(v => 
      (v.lang && (v.lang.startsWith('vi') || v.lang.includes('VI'))) ||
      (v.name && (v.name.toLowerCase().includes('vietnam') || v.name.toLowerCase().includes('vietnamese')))
    );
  }

  getVietnameseVoice() {
    if (!this.synth) return null;
    if (this.voices.length === 0) {
      this.voices = this.synth.getVoices() || [];
    }
    return this.voices.find(v => 
      (v.lang && (v.lang.startsWith('vi') || v.lang.includes('VI'))) ||
      (v.name && (v.name.toLowerCase().includes('vietnam') || v.name.toLowerCase().includes('vietnamese')))
    ) || null;
  }

  /**
   * Converts standard Vietnamese text phonetically into Southern Vietnamese dialect:
   * 1. Merges all Thanh Ngã (~) into Thanh Hỏi (?) as per Southern phonology
   * 2. Replaces Northern regional lexical terms with Southern equivalents
   * 3. Adapts initial/final consonants for authentic Southern TTS pronunciation
   */
  toSouthernPhonetic(text) {
    if (!text) return '';
    let res = String(text);

    // 1. Dấu Ngã (~) -> Dấu Hỏi (?) conversion (Saigon Hỏi/Ngã Merger)
    const ngaToHoiMap = {
      'ã': 'ả', 'ẽ': 'ẻ', 'ĩ': 'ỉ', 'õ': 'ỏ', 'ũ': 'ủ', 'ỹ': 'ỷ',
      'ẵ': 'ẳ', 'ẫ': 'ẩ', 'ỗ': 'ổ', 'ỡ': 'ở', 'ữ': 'ử',
      'Ã': 'Ả', 'Ẽ': 'Ẻ', 'Ĩ': 'Ỉ', 'Õ': 'Ỏ', 'Ũ': 'Ủ', 'Ỹ': 'Ỷ',
      'Ẵ': 'Ẳ', 'Ẫ': 'Ẩ', 'Ỗ': 'Ổ', 'Ỡ': 'Ở', 'Ữ': 'Ử'
    };
    res = res.replace(/[ãẽĩõũỹẵẫỗỡữÃẼĨÕŨỸẴẪỖỠỮ]/g, char => ngaToHoiMap[char] || char);

    // 2. Dialect Lexicon adaptations for Southern speech
    res = res.replace(/\bnghìn\b/gi, 'ngàn');
    res = res.replace(/\bnhé\b/gi, 'nha');
    res = res.replace(/\bthế à\b/gi, 'vậy hả');
    res = res.replace(/\bvâng\b/gi, 'dạ');
    res = res.replace(/\bhoa quả\b/gi, 'trái cây');
    res = res.replace(/\blạc\b/gi, 'đậu phộng');
    res = res.replace(/\bbát\b/gi, 'chén');
    res = res.replace(/\bthìa\b/gi, 'muỗng');
    res = res.replace(/\bngô\b/gi, 'bắp');
    res = res.replace(/\bdứa\b/gi, 'thơm');
    res = res.replace(/\bđậu phụ\b/gi, 'tàu hũ');
    res = res.replace(/\bchăn\b/gi, 'mền');
    res = res.replace(/\btất\b/gi, 'vớ');
    res = res.replace(/\bmũ\b/gi, 'nón');

    // 3. Phonetic rendering adjustments for single-word / isolated TTS audio
    const wordMappings = {
      'da': 'ya', 'Da': 'Ya',
      'giờ': 'yờ', 'Giờ': 'Yờ',
      'vào': 'vô', 'Vào': 'Vô',
      'về': 'dề', 'Về': 'Dề',
      'vui vẻ': 'dui dẻ', 'Vui vẻ': 'Dui dẻ',
      'quá': 'oá', 'Quá': 'Oá',
      'quên': 'uên', 'Quên': 'Uên',
      'bán': 'báng', 'Bán': 'Báng',
      'mắt': 'mắc', 'Mắt': 'Mắc',
      'ăn': 'ăng', 'Ăn': 'Ăng',
      'bệnh': 'bện', 'Bệnh': 'Bện',
      'chính': 'chín', 'Chính': 'Chín',
      'thích': 'thít', 'Thích': 'Thít',
      'mã': 'mả', 'Mã': 'Mả',
      'sữa': 'sửa', 'Sữa': 'Sửa'
    };

    const trimmed = res.trim();
    if (wordMappings[trimmed]) {
      return wordMappings[trimmed];
    }

    return res;
  }

  /**
   * Subscribe to audio state changes (e.g. for UI active/pulse indicators)
   */
  subscribe(listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  notifyState(updates) {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => {
      try {
        listener(this.state);
      } catch (err) {
        console.error('AudioEngine state listener error:', err);
      }
    });
  }

  /**
   * Cleans Vietnamese text for crystal-clear TTS pronunciation
   * Removes HTML tags, markdown, Chinese/English annotations, brackets, symbols, and formatting
   */
  cleanText(text) {
    if (!text) return '';
    let cleaned = String(text).normalize('NFC');

    // 1. Remove HTML tags completely (e.g. <mark>bánh</mark> -> bánh)
    cleaned = cleaned.replace(/<[^>]+>/g, ' ');

    // 2. Remove markdown formatting (*bold*, _italic_, `code`, ~strike~)
    cleaned = cleaned.replace(/[*_#`~]/g, ' ');

    // 3. Remove parenthetical annotations, translations, and bracketed notes e.g. (店員), （客棧）, (hoặc Bác/Chú), [Tên]
    cleaned = cleaned.replace(/\([^)]*\)/g, ' ');
    cleaned = cleaned.replace(/（[^）]*）/g, ' ');
    cleaned = cleaned.replace(/\[[^\]]*\]/g, ' ');

    // 4. Remove isolated Chinese characters and Chinese fullwidth punctuation
    cleaned = cleaned.replace(/[\u4e00-\u9fa5]/g, ' ');
    cleaned = cleaned.replace(/[，。！？；：（）「」『』、《》“”‘’…—]/g, ' ');

    // 5. Clean currency symbols: only when preceded by digits
    cleaned = cleaned.replace(/(\d+[\d.,]*)\s*(?:đ|₫|VND)(?![a-zA-Zà-ỹÀ-Ỹ])/gi, (_, num) => `${num} đồng `);
    cleaned = cleaned.replace(/(\d+[\d.,]*)\s*k(?![a-zA-Zà-ỹÀ-Ỹ])/gi, (_, num) => `${num} nghìn `);
    cleaned = cleaned.replace(/NT\$/gi, ' ');
    cleaned = cleaned.replace(/\$/g, ' ');
    cleaned = cleaned.replace(/~/g, ' ');

    // 6. Remove unwanted symbols while keeping valid Vietnamese diacritics
    cleaned = cleaned.replace(/[—_=+*#@$%^&|\\/<>]/g, ' ');
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    return cleaned;
  }

  /**
   * Cleans Chinese or English definitions/translations for natural TTS reading
   */
  cleanNativeText(text, lang = 'zh') {
    if (!text) return '';
    let cleaned = String(text).normalize('NFC');

    // 1. Remove HTML tags and markdown
    cleaned = cleaned.replace(/<[^>]+>/g, ' ');
    cleaned = cleaned.replace(/[*_#`~]/g, ' ');

    // 2. Remove parenthetical annotations e.g. (名詞), (熱), [formal]
    cleaned = cleaned.replace(/\([^)]*\)/g, ' ');
    cleaned = cleaned.replace(/（[^）]*）/g, ' ');
    cleaned = cleaned.replace(/\[[^\]]*\]/g, ' ');

    // 3. Replace slashes so TTS does not pronounce "斜線" or "slash"
    if (lang === 'zh') {
      cleaned = cleaned.replace(/[/／]/g, '、');
    } else {
      cleaned = cleaned.replace(/[/／]/g, ' or ');
    }

    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    return cleaned;
  }

  /**
   * Resolves the best audio file from manifest with dialect awareness
   */
  resolveManifestFile(text, accent = 'north') {
    if (!text) return null;
    const nfc = String(text).normalize('NFC');
    const rawClean = nfc.replace(/<[^>]+>/g, ' ').replace(/[*_#`~]/g, ' ').trim();
    const isSouth = accent === 'south';
    const stripped = rawClean.replace(/[.,?!;:…]+$/g, '').trim();
    const lower = rawClean.toLowerCase();
    const strippedLower = stripped.toLowerCase();

    if (isSouth) {
      const candidates = [
        `${rawClean}_south`,
        rawClean,
        stripped,
        this.normalizedManifest.get(rawClean),
        this.normalizedManifest.get(lower),
        this.normalizedManifest.get(stripped),
        this.normalizedManifest.get(strippedLower)
      ];
      for (const cand of candidates) {
        if (cand && this.manifest[cand]) return this.manifest[cand];
        if (cand && typeof cand === 'string' && cand.endsWith('.mp3')) return cand;
      }
    } else {
      const northPhonetic = rawClean.replace(/\bngàn\b/gi, 'nghìn');
      const northStripped = northPhonetic.replace(/[.,?!;:…]+$/g, '').trim();
      const candidates = [
        `${rawClean}_north`,
        rawClean,
        stripped,
        northPhonetic,
        northStripped,
        this.normalizedManifest.get(rawClean),
        this.normalizedManifest.get(lower),
        this.normalizedManifest.get(stripped),
        this.normalizedManifest.get(strippedLower),
        this.normalizedManifest.get(northPhonetic),
        this.normalizedManifest.get(northStripped)
      ];
      for (const cand of candidates) {
        if (cand && this.manifest[cand]) return this.manifest[cand];
        if (cand && typeof cand === 'string' && cand.endsWith('.mp3')) return cand;
      }
    }

    return null;
  }

  /**
   * Preload an audio file into the HTTP cache so the shared player starts it instantly.
   * Warm-up elements are capped (oldest evicted) so long listening sessions don't pile up buffers.
   */
  preload(rawText, options = {}) {
    if (!rawText || typeof window === 'undefined') return;
    if (!this.manifestLoaded) {
      this.ensureManifest().then(() => {
        if (this.manifestLoaded) this.preload(rawText, options);
      });
      return;
    }
    const accent = options.accent || 'north';
    const lang = options.lang || 'vi';
    let manifestFile = null;
    if (lang === 'vi') {
      const cleanedText = this.cleanText(rawText);
      manifestFile = this.resolveManifestFile(cleanedText, accent) || this.resolveManifestFile(rawText, accent);
    } else {
      manifestFile = this.resolveNativeFile(rawText, lang);
    }
    if (manifestFile) {
      const audioPath = this.buildAudioUrl(manifestFile);
      if (!this.audioCache.has(audioPath)) {
        try {
          const audio = new Audio(audioPath);
          audio.preload = 'auto';
          this.audioCache.set(audioPath, audio);
          if (this.audioCache.size > 120) {
            const [oldPath, oldAudio] = this.audioCache.entries().next().value;
            this.audioCache.delete(oldPath);
            oldAudio.removeAttribute('src');
            oldAudio.load();
          }
        } catch (e) {}
      }
    }
  }

  dispatchResolvedPlayback(manifestFile, cleanedText, rate, fileRate, accent, options, session) {
    if (this.sessionId !== session) return;
    if (manifestFile) {
      const audioPath = this.buildAudioUrl(manifestFile);
      this.playLocalFile(audioPath, fileRate, options, session)
        .catch((err) => {
          if (this.sessionId !== session) return;
          if (err?.name === 'AbortError') return;
          const relativeAudioPath = `./audio/${manifestFile}`;
          if (relativeAudioPath !== audioPath) {
            this.playLocalFile(relativeAudioPath, fileRate, options, session)
              .catch((err2) => {
                if (this.sessionId !== session) return;
                if (err2?.name === 'AbortError') return;
                this.fallbackSpeech(cleanedText, rate, { ...options, accent }, session);
              });
          } else {
            this.fallbackSpeech(cleanedText, rate, { ...options, accent }, session);
          }
        });
      return;
    }
    this.fallbackSpeech(cleanedText, rate, { ...options, accent }, session);
  }

  /**
   * Main speech method with prioritized pre-bundled audio bank fallback
   * @param {string} rawText - Vietnamese text or native translation
   * @param {object} options - { rate, accent, key, lang, localFile, onEnd, onStart }; localFile is relative to public/audio
   */
  speak(rawText, options = {}) {
    if (!rawText) return;

    // Stop previous audio completely & invalidate any previous async session
    this.haltPlayback();

    this.sessionId = (this.sessionId || 0) + 1;
    const session = this.sessionId;

    const accent = options.accent || 'north';
    const lang = options.lang || 'vi';
    
    // Clean text properly by language
    const cleanedText = lang === 'vi' 
      ? this.cleanText(rawText) 
      : this.cleanNativeText(rawText, lang);
    if (!cleanedText) return;

    const defaultBaseRate = accent === 'south' ? 1.04 : 0.96;
    const rate = options.rate || (this.speechRate && this.speechRate !== 1.0 ? this.speechRate : defaultBaseRate);
    const key = options.key || rawText;
    // Native-language clips are recorded at natural speed; never slow the translation down
    const fileRate = lang === 'vi' ? rate : (options.rate || 1.0);

    this.notifyState({
      isPlaying: true,
      activeText: rawText,
      activeKey: key,
      accent,
      error: null
    });

    if (options.onStart) options.onStart();

    // 1. Priority 0a: Direct localFile bypasses manifest lookup completely (0ms startup)
    if (options.localFile) {
      this.dispatchResolvedPlayback(options.localFile, cleanedText, rate, fileRate, accent, options, session);
      return;
    }

    // 2. Priority 0b: Synchronous manifest hit once lazy manifest is warm
    const resolveFromManifest = () => (lang === 'vi'
      ? (this.resolveManifestFile(cleanedText, accent) || this.resolveManifestFile(rawText, accent))
      : this.resolveNativeFile(rawText, lang));

    if (this.manifestLoaded) {
      this.dispatchResolvedPlayback(resolveFromManifest(), cleanedText, rate, fileRate, accent, options, session);
      return;
    }

    // 3. First-tap before idle warmup completed: prime media element inside gesture, then play
    if (typeof window !== 'undefined') this.getMediaElement();
    this.ensureManifest().then(() => {
      if (this.sessionId !== session) return;
      this.dispatchResolvedPlayback(resolveFromManifest(), cleanedText, rate, fileRate, accent, options, session);
    });
  }

  /**
   * Points the shared media element at a new clip. Changing src resets playbackRate to
   * defaultPlaybackRate, so both are set after the swap.
   */
  loadIntoMediaElement(audioUrl, rate = 1.0) {
    const audio = this.getMediaElement();
    const clamped = Math.min(Math.max(rate, 0.5), 2.0);
    if (audio.src !== new URL(audioUrl, window.location.href).href) {
      audio.src = audioUrl;
    } else {
      try { audio.currentTime = 0; } catch (e) {}
    }
    audio.defaultPlaybackRate = clamped;
    audio.playbackRate = clamped;
    return audio;
  }

  /**
   * Plays a pre-bundled local MP3 audio file with session safety and memory protection
   */
  playLocalFile(audioUrl, rate = 1.0, options = {}, session = null) {
    // If auto-cache is enabled, cache in background for future offline use
    if (this.offlineService && this.offlineService.isAutoCacheEnabled()) {
      this.offlineService.cacheAudioUrl(audioUrl).catch(() => {});
    }

    return new Promise((resolve, reject) => {
      if (session !== null && this.sessionId !== session) {
        return resolve();
      }

      const attemptPlay = (targetUrl) => {
        try {
          const audio = this.loadIntoMediaElement(targetUrl, rate);
          this.currentAudio = audio;

        let finished = false;
        const cleanup = () => {
          if (finished) return;
          finished = true;
          audio.removeEventListener('ended', handleEnded);
          audio.removeEventListener('error', handleError);
          audio.removeEventListener('pause', handlePause);
          if (this.currentCleanup === cleanup) {
            this.currentCleanup = null;
          }
        };
        this.currentCleanup = cleanup;

        const handleEnded = () => {
          cleanup();
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          if (session === null || this.sessionId === session) {
            this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
            if (options.onEnd) options.onEnd();
          }
          resolve();
        };

        const handlePause = () => {
          // A clip that finishes fires `pause` immediately before `ended` (HTML spec);
          // leave that case to handleEnded so onEnd still runs and sequences can advance.
          // `pause` is also dispatched asynchronously: when the previous clip was interrupted and
          // this one has already started on the shared element, the stale event finds it playing.
          if (audio.ended || !audio.paused) return;
          cleanup();
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          if (session === null || this.sessionId === session) {
            this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
          }
        };

        const tryOfflineFallback = async (originalErr) => {
          if (this.offlineService && targetUrl === audioUrl) {
            try {
              const cachedBlobUrl = await this.offlineService.getCachedBlobUrl(audioUrl);
              if (cachedBlobUrl && cachedBlobUrl !== audioUrl) {
                return attemptPlay(cachedBlobUrl);
              }
            } catch (err) {}
          }
          reject(originalErr);
        };

        const handleError = (e) => {
          cleanup();
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          if (session !== null && this.sessionId !== session) {
            return resolve();
          }
          tryOfflineFallback(e);
        };

        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);
        audio.addEventListener('pause', handlePause);

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((e) => {
            cleanup();
            if (this.currentAudio === audio) {
              this.currentAudio = null;
            }
            if (e?.name === 'AbortError' || (session !== null && this.sessionId !== session)) {
              return resolve();
            }
            tryOfflineFallback(e);
          });
        }
      } catch (err) {
        if (this.offlineService && targetUrl === audioUrl) {
          this.offlineService.getCachedBlobUrl(audioUrl).then(blobUrl => {
            if (blobUrl) attemptPlay(blobUrl);
            else reject(err);
          }).catch(() => reject(err));
        } else {
          reject(err);
        }
      }
    };

    attemptPlay(audioUrl);
  });
}

  /**
   * Fallback to Web Speech API first, then online audio stream
   */
  fallbackSpeech(cleanedText, rate, options = {}, session = null) {
    if (session !== null && this.sessionId !== session) return;

    // Preserve spelling and meaning. Dialect requires a recorded voice, not altered words.
    const speechText = cleanedText;

    this.playWebSpeech(speechText, rate, options, session)
      .catch(() => {
        if (session !== null && this.sessionId !== session) return;
        this.playOnlineStream(speechText, rate, options, session)
          .catch((err) => {
            if (session !== null && this.sessionId !== session) return;
            console.warn('Audio fallback stream failed:', err);
            this.notifyState({ isPlaying: false, activeText: null, activeKey: null, error: 'audio-unavailable' });
            if (options.onError) options.onError(err);
            // Older single-clip callers use onEnd to release their busy indicator.
            // Dialogue sequencers supply onError and never advance on this path.
            else options.onEnd?.();
          });
      });
  }

  /**
   * Tier 1: Web Speech API (synthesizes vi-VN natively with dialect pitch/rate contour)
   * Strictly verifies native Vietnamese voice presence to avoid English voices mispronouncing Vietnamese
   */
  playWebSpeech(text, rate = 1.0, options = {}, session = null) {
    return new Promise((resolve, reject) => {
      if (!this.synth) {
        return reject(new Error('Speech synthesis not supported'));
      }
      if (session !== null && this.sessionId !== session) {
        return resolve();
      }

      try {
        this.synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        
        let targetLang = 'vi-VN';
        if (options.lang === 'zh') targetLang = 'zh-TW';
        else if (options.lang === 'en') targetLang = 'en-US';

        utterance.lang = targetLang;
        utterance.rate = Math.min(Math.max(rate, 0.5), 2.0);
        utterance.pitch = 1.0;

        if (targetLang === 'vi-VN') {
          const vietVoice = this.getVietnameseVoice();
          if (vietVoice) {
            utterance.voice = vietVoice;
          } else {
            // Strictly reject if no genuine native Vietnamese voice is installed!
            // This immediately routes to Google's authentic native Vietnamese TTS stream
            return reject(new Error('No native vi-VN voice installed'));
          }
        } else {
          const voices = this.synth.getVoices() || [];
          const voice = options.lang === 'zh'
            ? voices.find(v => /^zh[-_]TW$/i.test(v.lang)) || voices.find(v => /^zh[-_]Hant/i.test(v.lang))
            : voices.find(v => v.lang.startsWith('en'));
          if (options.lang === 'zh' && !voice) return reject(new Error('No Taiwan Mandarin voice installed'));
          if (voice) {
            utterance.voice = voice;
          }
        }

        utterance.onend = () => {
          if (session === null || this.sessionId === session) {
            this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
            if (options.onEnd) options.onEnd();
          }
          resolve();
        };

        utterance.onerror = (e) => {
          if (session === null || this.sessionId === session) {
            this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
          }
          reject(e);
        };

        this.synth.speak(utterance);
      } catch (err) {
        if (session === null || this.sessionId === session) {
          this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
        }
        reject(err);
      }
    });
  }

  /**
   * Tier 2: Online audio stream fallback (Google Neural Stream)
   */
  splitSpeechText(text, maxChars = 180) {
    const segments = [];
    let rest = String(text).trim();
    while (rest.length > maxChars) {
      const space = rest.lastIndexOf(' ', maxChars);
      const end = space > maxChars / 2 ? space : maxChars;
      segments.push(rest.slice(0, end));
      rest = rest.slice(end).trimStart();
    }
    if (rest) segments.push(rest);
    return segments;
  }

  async playOnlineStream(text, rate = 1.0, options = {}, session = null) {
    for (const segment of this.splitSpeechText(text)) {
      if (session !== null && this.sessionId !== session) return;
      this.notifyState({ isPlaying: true, activeText: text, activeKey: options.key || text, error: null });
      await this.playOnlineSegment(segment, rate, { ...options, onEnd: undefined }, session);
    }
    if (session === null || this.sessionId === session) options.onEnd?.();
  }

  playOnlineSegment(text, rate = 1.0, options = {}, session = null) {
    return new Promise((resolve, reject) => {
      if (session !== null && this.sessionId !== session) {
        return resolve();
      }

      try {
        const encodedText = encodeURIComponent(text);
        const tl = options.lang === 'zh' ? 'zh-TW' : (options.lang === 'en' ? 'en-US' : 'vi');
        const audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${tl}&client=tw-ob&q=${encodedText}`;

        const audio = this.loadIntoMediaElement(audioUrl, rate);
        this.currentAudio = audio;

        let finished = false;
        const cleanup = () => {
          if (finished) return;
          finished = true;
          audio.removeEventListener('ended', handleEnded);
          audio.removeEventListener('error', handleError);
          audio.removeEventListener('pause', handlePause);
          if (this.currentCleanup === cleanup) {
            this.currentCleanup = null;
          }
        };
        this.currentCleanup = cleanup;

        const handleEnded = () => {
          cleanup();
          if (session === null || this.sessionId === session) {
            this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
            if (options.onEnd) options.onEnd();
          }
          resolve();
        };

        const handlePause = () => {
          if (audio.ended || !audio.paused) return;
          if (this.currentAudio === audio && audio.currentTime === 0) {
            cleanup();
            if (session === null || this.sessionId === session) {
              this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
            }
          }
        };

        const handleError = (e) => {
          cleanup();
          if (session !== null && this.sessionId !== session) {
            return resolve();
          }
          reject(e);
        };

        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);
        audio.addEventListener('pause', handlePause);

        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((e) => {
            cleanup();
            if (e?.name === 'AbortError' || (session !== null && this.sessionId !== session)) {
              return resolve();
            }
            reject(e);
          });
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Pronounces alphabet cards cleanly (Letter Name + Example Word)
   */
  speakAlphabet(item, options = {}) {
    if (!item) return;
    const exampleWord = item.example || '';
    const speechText = `${item.name}. ${exampleWord}.`;
    this.speak(speechText, { ...options, key: item.char });
  }

  /**
   * Tier 3: High-Fidelity Harmonic 6-Tone Pitch Synthesizer (Web Audio API)
   * Accurately reproduces authentic Vietnamese acoustic pitch contours:
   * - Hanoi North: 6 distinct tones with glottal stops on Ngã (3ˀ5) and Nặng (21ˀ)
   * - Saigon South: 5 tones with Hỏi/Ngã unified into a smooth 32-23 dipping tone, softer Nặng, and relaxed Ngang
   * 
   * @param {string} toneType - 'ngang', 'huyen', 'hoi', 'nga', 'sac', 'nang'
   * @param {string} accent - 'north' | 'south'
   */
  playTonePitch(toneType, accent = 'north') {
    try {
      this.stop();

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;

      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const isSouth = accent === 'south';
      const duration = isSouth ? 0.52 : 0.56;
      const baseFreq = isSouth ? 230 : 220; // A3 pitch fundamental

      // Master Gain with gentle acoustic envelope
      const masterGain = ctx.createGain();
      masterGain.connect(ctx.destination);
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.25, now + 0.05);

      // Dual Oscillators for rich, natural harmonic timbre (Sine + Triangle)
      const oscSine = ctx.createOscillator();
      const oscTri = ctx.createOscillator();
      const triGain = ctx.createGain();

      oscSine.type = 'sine';
      oscTri.type = 'triangle';
      triGain.gain.setValueAtTime(isSouth ? 0.12 : 0.16, now);

      oscSine.connect(masterGain);
      oscTri.connect(triGain);
      triGain.connect(masterGain);

      this.currentOscillators = [oscSine, oscTri];

      // Pitch Contour Trajectories according to Vietnamese Phonology
      if (isSouth) {
        // ========== SOUTHERN (SAIGON) 5-TONE DIALECTAL SYSTEM ==========
        switch (toneType) {
          case 'ngang': // 1. Thanh Ngang (33): Relaxed mid-level pitch
            oscSine.frequency.setValueAtTime(baseFreq * 1.12, now);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 1.12, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.12, now);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 1.12, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'huyen': // 2. Thanh Huyền (21): Gentle soft low falling
            oscSine.frequency.setValueAtTime(baseFreq * 1.02, now);
            oscSine.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.02, now);
            oscTri.frequency.exponentialRampToValueAtTime(baseFreq * 0.88, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'hoi':
          case 'nga': // 3 & 4. Thanh Hỏi & Thanh Ngã MERGED (323): Smooth dipping curve, NO glottal interruption
            oscSine.frequency.setValueAtTime(baseFreq * 1.02, now);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 0.84, now + duration * 0.45);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 1.20, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.02, now);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 0.84, now + duration * 0.45);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 1.20, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'sac': // 5. Thanh Sắc (35): Smooth mid-high rising climb
            oscSine.frequency.setValueAtTime(baseFreq * 1.06, now);
            oscSine.frequency.exponentialRampToValueAtTime(baseFreq * 1.50, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.06, now);
            oscTri.frequency.exponentialRampToValueAtTime(baseFreq * 1.50, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'nang': // 6. Thanh Nặng (21-12): Softer low drop without harsh glottal cutoff
            oscSine.frequency.setValueAtTime(baseFreq * 0.95, now);
            oscSine.frequency.exponentialRampToValueAtTime(baseFreq * 0.68, now + duration * 0.60);
            oscTri.frequency.setValueAtTime(baseFreq * 0.95, now);
            oscTri.frequency.exponentialRampToValueAtTime(baseFreq * 0.68, now + duration * 0.60);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.70);
            break;

          default:
            oscSine.frequency.setValueAtTime(baseFreq, now);
            oscTri.frequency.setValueAtTime(baseFreq, now);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        }
      } else {
        // ========== NORTHERN (HANOI) 6-TONE STANDARD SYSTEM ==========
        switch (toneType) {
          case 'ngang': // 1. Thanh Ngang (44): High level pitch
            oscSine.frequency.setValueAtTime(baseFreq * 1.28, now);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 1.28, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.28, now);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 1.28, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'huyen': // 2. Thanh Huyền (31): Deep low falling
            oscSine.frequency.setValueAtTime(baseFreq * 1.15, now);
            oscSine.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.15, now);
            oscTri.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'hoi': // 3. Thanh Hỏi (313): Deep dipping-rising contour
            oscSine.frequency.setValueAtTime(baseFreq * 1.05, now);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 0.70, now + duration * 0.45);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 1.35, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.05, now);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 0.70, now + duration * 0.45);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 1.35, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'nga': // 4. Thanh Ngã (35): Rising with sharp mid-glottal break
            oscSine.frequency.setValueAtTime(baseFreq * 1.02, now);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 1.25, now + duration * 0.38);
            // Glottal drop effect (voice cuts off briefly)
            masterGain.gain.setValueAtTime(0.01, now + duration * 0.40);
            masterGain.gain.setValueAtTime(0.24, now + duration * 0.50);
            oscSine.frequency.linearRampToValueAtTime(baseFreq * 1.62, now + duration);

            oscTri.frequency.setValueAtTime(baseFreq * 1.02, now);
            oscTri.frequency.linearRampToValueAtTime(baseFreq * 1.62, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'sac': // 5. Thanh Sắc (35): Sharp steep high rising climb
            oscSine.frequency.setValueAtTime(baseFreq * 1.08, now);
            oscSine.frequency.exponentialRampToValueAtTime(baseFreq * 1.68, now + duration);
            oscTri.frequency.setValueAtTime(baseFreq * 1.08, now);
            oscTri.frequency.exponentialRampToValueAtTime(baseFreq * 1.68, now + duration);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            break;

          case 'nang': // 6. Thanh Nặng (21): Abrupt constricted heavy drop with rapid glottal cutoff
            oscSine.frequency.setValueAtTime(baseFreq * 0.95, now);
            oscSine.frequency.exponentialRampToValueAtTime(baseFreq * 0.50, now + duration * 0.28);
            oscTri.frequency.setValueAtTime(baseFreq * 0.95, now);
            oscTri.frequency.exponentialRampToValueAtTime(baseFreq * 0.50, now + duration * 0.28);
            masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.32);
            break;

          default:
            oscSine.frequency.setValueAtTime(baseFreq, now);
            oscTri.frequency.setValueAtTime(baseFreq, now);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        }
      }

      this.notifyState({ isPlaying: true, activeText: toneType, activeKey: `${toneType}_${accent}` });

      oscSine.start(now);
      oscTri.start(now);
      oscSine.stop(now + duration);
      oscTri.stop(now + duration);

      setTimeout(() => {
        this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
      }, duration * 1000);

    } catch (e) {
      console.warn('Web Audio pitch synth failed:', e);
    }
  }

  /**
   * Play a crystal-clear pleasant success chime (Web Audio synthesis)
   */
  playSuccessChime() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const now = ctx.currentTime;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);

        gain.gain.setValueAtTime(0.001, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.36);
      });
    } catch (e) {
      // Audio SFX fallback
    }
  }

  /**
   * Play dynamic combo pitch sound based on current combo count
   */
  playComboSound(combo = 1) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const baseFreq = 440; // A4
      const pitchMultiplier = Math.min(Math.pow(1.08, combo - 1), 2.2);
      const freq = baseFreq * pitchMultiplier;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.15);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play exciting level-up fanfare chord
   */
  playLevelUpFanfare() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const chords = [
        { freqs: [523.25, 659.25, 783.99], time: 0, dur: 0.18 }, // C major
        { freqs: [587.33, 739.99, 880.00], time: 0.20, dur: 0.18 }, // D major
        { freqs: [659.25, 830.61, 987.77], time: 0.40, dur: 0.18 }, // E major
        { freqs: [783.99, 987.77, 1046.50, 1318.51], time: 0.60, dur: 0.65 } // G-C major triumphal
      ];

      const now = ctx.currentTime;
      chords.forEach(({ freqs, time, dur }) => {
        freqs.forEach(f => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + time);

          gain.gain.setValueAtTime(0.001, now + time);
          gain.gain.exponentialRampToValueAtTime(0.15, now + time + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now + time);
          osc.stop(now + time + dur + 0.05);
        });
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play achievement badge unlock sparkle
   */
  playBadgeUnlockSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const notes = [659.25, 830.61, 987.77, 1318.51, 1661.22, 1975.53]; // E major glitter
      const now = ctx.currentTime;

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);

        gain.gain.setValueAtTime(0.001, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.16, now + i * 0.05 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.42);
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play gentle encouraging try-again sound
   */
  playGentleError() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.22);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.26);
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play Daily Quest completion triumphant chime
   */
  playQuestCompleteSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; // C - E - G - C5 - E5

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.07);

        gain.gain.setValueAtTime(0.001, now + i * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.2, now + i * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.38);
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play dynamic ascending combo sound
   */
  playComboSound(combo = 1) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const baseFreq = 440 + Math.min(combo, 12) * 55; // Ascends with combo

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.12);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.24);
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play cash register coin chime for currency conversions & deals
   */
  playCashChime() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const freqs = [1046.50, 1567.98, 2093.00];

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);

        gain.gain.setValueAtTime(0.001, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.15, now + idx * 0.04 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.04 + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.32);
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play business deal signed celebration sound
   */
  playDealSuccessSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 1046.50]; // C Major

      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.8);
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play glass toast clink sound for Nhậu toasts
   */
  playGlassClinkSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      [2800, 3150].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.02);

        gain.gain.setValueAtTime(0.001, now + idx * 0.02);
        gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.02 + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.02 + 0.45);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.02);
        osc.stop(now + idx * 0.02 + 0.48);
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Play streak shield activate/protect sound
   */
  playStreakShieldSound() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.audioCtx = new AudioContext();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const freqs = [440, 554.37, 659.25, 880];

      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);

        gain.gain.setValueAtTime(0.001, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.04 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.38);
      });
    } catch (e) {
      // ignore
    }
  }

  /**
   * Immediately stops any playing audio, utterance, or oscillator (public API).
   * Listeners registered with onStop() are told so running sequences can end cleanly.
   */
  stop() {
    this.haltPlayback();
    this.stopListeners.forEach(listener => {
      try {
        listener();
      } catch (err) {
        console.error('AudioEngine stop listener error:', err);
      }
    });
  }

  /**
   * Silences everything and invalidates pending callbacks without announcing an external stop
   * (used internally when one clip replaces another).
   */
  haltPlayback() {
    this.sessionId = (this.sessionId || 0) + 1;

    // 0. Clean up active audio event listeners
    if (this.currentCleanup) {
      try {
        this.currentCleanup();
      } catch (e) {}
      this.currentCleanup = null;
    }

    // 1. Stop HTML5 Audio
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch (e) {
        // ignore
      }
      this.currentAudio = null;
    }

    // 2. Stop Web Speech Synthesis
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch (e) {
        // ignore
      }
    }

    // 3. Stop active oscillators
    if (this.currentOscillators.length > 0) {
      this.currentOscillators.forEach(osc => {
        try {
          osc.stop();
          osc.disconnect();
        } catch (e) {
          // ignore
        }
      });
      this.currentOscillators = [];
    }

    this.notifyState({ isPlaying: false, activeText: null, activeKey: null });
  }
}

export const audioEngine = new AudioEngine();
export default audioEngine;
