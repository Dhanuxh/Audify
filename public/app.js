/* ============================================
   AUDIFY — Main Application
   ============================================ */

// ==================== STATE ====================
const state = {
  // Navigation
  currentUrl: null,
  history: JSON.parse(localStorage.getItem('audify_history') || '[]'),
  historyIndex: -1,
  navStack: [],
  navIndex: -1,
  bookmarks: JSON.parse(localStorage.getItem('audify_bookmarks') || '[]'),
  currentLinks: [],
  currentNextPage: null,

  // TTS
  sentences: [],
  currentSentenceIndex: -1,
  isPlaying: false,
  isPaused: false,
  utterance: null,
  voices: [],
  selectedVoiceURI: localStorage.getItem('audify_voice') || '',

  // TTS Settings
  speed: parseFloat(localStorage.getItem('audify_speed') || '1'),
  pitch: parseFloat(localStorage.getItem('audify_pitch') || '1'),
  volume: parseFloat(localStorage.getItem('audify_volume') || '1'),
  chunkMode: localStorage.getItem('audify_chunk') || 'sentence',
  pauseBetween: parseInt(localStorage.getItem('audify_pause') || '300'),
  ttsEngine: localStorage.getItem('audify_ttsEngine') || 'browser', // 'browser', 'cloud', or 'ai'
  cloudVoices: [],
  selectedCloudVoice: localStorage.getItem('audify_cloudVoice') || 'en-US-AriaNeural',
  cloudAudio: null, // Audio element for cloud TTS
  aiVoices: [],
  selectedAiVoice: localStorage.getItem('audify_aiVoice') || 'af_heart',
  aiAudio: null, // Audio element for AI TTS

  // TTS Toggles
  autoScroll: localStorage.getItem('audify_autoScroll') !== 'false',
  highlight: localStorage.getItem('audify_highlight') !== 'false',
  autoNext: localStorage.getItem('audify_autoNext') === 'true',
  dimUnread: localStorage.getItem('audify_dimUnread') === 'true',
  focusMode: localStorage.getItem('audify_focusMode') === 'true',

  // Appearance
  theme: localStorage.getItem('audify_theme') || 'dark',
  accent: localStorage.getItem('audify_accent') || 'purple',
  highlightColor: localStorage.getItem('audify_highlightColor') || 'purple',
  highlightStyle: localStorage.getItem('audify_highlightStyle') || 'background',
  font: localStorage.getItem('audify_font') || 'Inter',
  fontSize: parseInt(localStorage.getItem('audify_fontSize') || '18'),
  lineHeight: parseFloat(localStorage.getItem('audify_lineHeight') || '1.8'),
  contentWidth: parseInt(localStorage.getItem('audify_contentWidth') || '720'),
  letterSpacing: parseFloat(localStorage.getItem('audify_letterSpacing') || '0'),
  wordSpacing: parseFloat(localStorage.getItem('audify_wordSpacing') || '0'),

  // UI
  sidebarOpen: localStorage.getItem('audify_sidebar') !== 'false',
  voicePanelOpen: false,
  settingsOpen: false,
  isLoading: false,

  // View Mode
  viewMode: 'website', // 'website' or 'reader'
  readerDataReady: false,
  readerData: null,
  iframeLoaded: false,
};

// ==================== DOM REFS ====================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const dom = {
  app: $('#app'),
  urlInput: $('#url-input'),
  urlLoading: $('#url-loading'),
  btnGo: $('#btn-go'),
  btnBack: $('#btn-back'),
  btnForward: $('#btn-forward'),
  btnRefresh: $('#btn-refresh'),
  btnHome: $('#btn-home'),
  btnBookmark: $('#btn-bookmark'),
  btnSidebarToggle: $('#btn-sidebar-toggle'),
  btnSettings: $('#btn-settings'),

  sidebar: $('#sidebar'),
  sidebarSearchInput: $('#sidebar-search-input'),
  panelHistory: $('#panel-history'),
  panelBookmarks: $('#panel-bookmarks'),
  panelLinks: $('#panel-links'),
  btnClearHistory: $('#btn-clear-history'),
  btnExportBookmarks: $('#btn-export-bookmarks'),

  welcomeScreen: $('#welcome-screen'),
  searchResults: $('#search-results'),
  searchQueryDisplay: $('#search-query-display'),
  searchResultsList: $('#search-results-list'),
  readerView: $('#reader-view'),
  readerTitle: $('#reader-title'),
  readerByline: $('#reader-byline'),
  readerSite: $('#reader-site'),
  readerArticle: $('#reader-article'),
  readerWrapper: $('#reader-wrapper'),
  readTime: $('#read-time'),
  wordCount: $('#word-count'),
  readerProgressFill: $('#reader-progress-fill'),
  btnNextPage: $('#btn-next-page'),
  errorScreen: $('#error-screen'),
  errorMessage: $('#error-message'),
  btnRetry: $('#btn-retry'),

  // View Mode
  viewModeBar: $('#view-mode-bar'),
  tabWebsite: $('#tab-website'),
  tabReader: $('#tab-reader'),
  websiteView: $('#website-view'),
  websiteIframe: $('#website-iframe'),
  websiteLoadingOverlay: $('#website-loading-overlay'),
  btnImportText: $('#btn-import-text'),
  btnOpenNewTab: $('#btn-open-newtab'),

  // TTS
  ttsProgressFill: $('#tts-progress-fill'),
  ttsPulse: $('#tts-pulse'),
  ttsStatusText: $('#tts-status-text'),
  ttsCurrentText: $('#tts-current-text'),
  btnPlay: $('#btn-play'),
  playIcon: $('#play-icon'),
  btnStop: $('#btn-stop'),
  btnPrevSentence: $('#btn-prev-sentence'),
  btnNextSentence: $('#btn-next-sentence'),
  btnAutoScroll: $('#btn-auto-scroll'),
  btnHighlight: $('#btn-highlight'),
  btnAutoNext: $('#btn-auto-next'),
  btnVoicePanel: $('#btn-voice-panel'),

  // Voice Panel
  voicePanel: $('#voice-panel'),
  voicePanelClose: $('#voice-panel-close'),
  voiceSelect: $('#voice-select'),
  voiceFilterInput: $('#voice-filter-input'),
  btnVoicePreview: $('#btn-voice-preview'),

  // TTS Engine toggle
  engineBrowser: $('#engine-browser'),
  engineCloud: $('#engine-cloud'),
  engineAi: $('#engine-ai'),
  engineHint: $('#engine-hint'),
  speedSlider: $('#speed-slider'),
  speedValue: $('#speed-value'),
  pitchSlider: $('#pitch-slider'),
  pitchValue: $('#pitch-value'),
  volumeSlider: $('#volume-slider'),
  volumeValue: $('#volume-value'),
  volumeIcon: $('#volume-icon'),
  pauseSlider: $('#pause-slider'),
  pauseValue: $('#pause-value'),

  // Settings
  settingsOverlay: $('#settings-overlay'),
  settingsClose: $('#settings-close'),
  settingFont: $('#setting-font'),
  settingFontSize: $('#setting-font-size'),
  fontSizeVal: $('#font-size-val'),
  settingLineHeight: $('#setting-line-height'),
  lineHeightVal: $('#line-height-val'),
  settingContentWidth: $('#setting-content-width'),
  contentWidthVal: $('#content-width-val'),
  settingLetterSpacing: $('#setting-letter-spacing'),
  letterSpacingVal: $('#letter-spacing-val'),
  settingWordSpacing: $('#setting-word-spacing'),
  wordSpacingVal: $('#word-spacing-val'),
  settingHighlightStyle: $('#setting-highlight-style'),
  settingAutoScroll: $('#setting-auto-scroll'),
  settingAutoNext: $('#setting-auto-next'),
  settingDimUnread: $('#setting-dim-unread'),
  settingFocusMode: $('#setting-focus-mode'),

  toastContainer: $('#toast-container'),

  // PDF Upload
  btnUploadPdf: $('#btn-upload-pdf'),
  pdfFileInput: $('#pdf-file-input'),
  pdfUploadArea: $('#pdf-upload-area'),
  btnPdfBrowse: $('#btn-pdf-browse'),
};

// ==================== INITIALIZATION ====================
function init() {
  applyTheme();
  applyAccent();
  applyReaderStyles();
  applyToggles();
  updateNavButtons();
  renderSidebar();
  initVoices();
  initSliders();
  initEventListeners();
  applyTTSEngine();
  loadCloudVoices();
  loadAiVoices();

  // Toggle sidebar based on saved state
  if (!state.sidebarOpen) {
    dom.sidebar.classList.add('collapsed');
  }
}

// ==================== THEME & APPEARANCE ====================
function applyTheme() {
  dom.app.setAttribute('data-theme', state.theme);
  $$('.theme-option').forEach(b => {
    b.classList.toggle('active', b.dataset.theme === state.theme);
  });
}

function applyAccent() {
  dom.app.setAttribute('data-accent', state.accent);
  $$('.accent-option').forEach(b => {
    b.classList.toggle('active', b.dataset.accent === state.accent);
  });
}

function applyReaderStyles() {
  const root = document.documentElement;
  root.style.setProperty('--reader-font', `'${state.font}', system-ui, sans-serif`);
  root.style.setProperty('--reader-size', `${state.fontSize}px`);
  root.style.setProperty('--reader-line-height', state.lineHeight);
  root.style.setProperty('--reader-max-width', `${state.contentWidth}px`);
  root.style.setProperty('--reader-letter-spacing', `${state.letterSpacing}px`);
  root.style.setProperty('--reader-word-spacing', `${state.wordSpacing}px`);

  dom.app.setAttribute('data-highlight-color', state.highlightColor);

  dom.settingFont.value = state.font;
  dom.settingFontSize.value = state.fontSize;
  dom.fontSizeVal.textContent = `${state.fontSize}px`;
  dom.settingLineHeight.value = state.lineHeight;
  dom.lineHeightVal.textContent = state.lineHeight;
  dom.settingContentWidth.value = state.contentWidth;
  dom.contentWidthVal.textContent = `${state.contentWidth}px`;
  dom.settingLetterSpacing.value = state.letterSpacing;
  dom.letterSpacingVal.textContent = `${state.letterSpacing}px`;
  dom.settingWordSpacing.value = state.wordSpacing;
  dom.wordSpacingVal.textContent = `${state.wordSpacing}px`;
  dom.settingHighlightStyle.value = state.highlightStyle;

  $$('.highlight-color').forEach(b => {
    b.classList.toggle('active', b.dataset.color === state.highlightColor);
  });
}

function applyToggles() {
  dom.btnAutoScroll.classList.toggle('active', state.autoScroll);
  dom.btnHighlight.classList.toggle('active', state.highlight);
  dom.btnAutoNext.classList.toggle('active', state.autoNext);

  dom.settingAutoScroll.checked = state.autoScroll;
  dom.settingAutoNext.checked = state.autoNext;
  dom.settingDimUnread.checked = state.dimUnread;
  dom.settingFocusMode.checked = state.focusMode;

  dom.readerArticle.classList.toggle('dim-mode', state.dimUnread);
  dom.readerArticle.classList.toggle('focus-mode', state.focusMode);
}

// ==================== VOICES ====================
function initVoices() {
  const loadVoices = () => {
    state.voices = speechSynthesis.getVoices();
    populateVoiceList();
  };

  loadVoices();
  if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = loadVoices;
  }
  // Some browsers need a delay
  setTimeout(loadVoices, 500);
  setTimeout(loadVoices, 1500);
}

function populateVoiceList(filter = '') {
  const select = dom.voiceSelect;
  const current = select.value;
  select.innerHTML = '';

  // Group voices by language
  const groups = {};
  state.voices.forEach(voice => {
    if (filter && !voice.name.toLowerCase().includes(filter.toLowerCase()) &&
        !voice.lang.toLowerCase().includes(filter.toLowerCase())) return;

    const lang = voice.lang.split('-')[0].toUpperCase();
    const langName = getLanguageName(voice.lang);
    const key = `${langName} (${lang})`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(voice);
  });

  // Sort groups
  const sortedKeys = Object.keys(groups).sort();
  sortedKeys.forEach(key => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = key;
    groups[key].forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name}${voice.default ? ' (Default)' : ''}`;
      option.dataset.lang = voice.lang;
      if (voice.voiceURI === state.selectedVoiceURI) option.selected = true;
      optgroup.appendChild(option);
    });
    select.appendChild(optgroup);
  });

  // If no voice selected, select default
  if (!select.value && state.voices.length > 0) {
    const defaultVoice = state.voices.find(v => v.default) || state.voices[0];
    select.value = defaultVoice.voiceURI;
    state.selectedVoiceURI = defaultVoice.voiceURI;
  }
}

function getLanguageName(langCode) {
  try {
    const displayNames = new Intl.DisplayNames(['en'], { type: 'language' });
    return displayNames.of(langCode.split('-')[0]);
  } catch {
    return langCode;
  }
}

function getSelectedVoice() {
  return state.voices.find(v => v.voiceURI === state.selectedVoiceURI) ||
         state.voices.find(v => v.default) ||
         state.voices[0];
}

// ==================== CLOUD TTS ====================
async function loadCloudVoices() {
  try {
    const resp = await fetch('/api/tts/voices');
    const data = await resp.json();
    if (data.success && data.voices) {
      state.cloudVoices = data.voices;
      if (state.ttsEngine === 'cloud') {
        populateCloudVoiceList();
      }
    }
  } catch (err) {
    console.warn('Could not load cloud voices:', err.message);
  }
}

function applyTTSEngine() {
  const engine = state.ttsEngine;
  dom.engineBrowser.classList.toggle('active', engine === 'browser');
  dom.engineCloud.classList.toggle('active', engine === 'cloud');
  dom.engineAi.classList.toggle('active', engine === 'ai');
  
  if (engine === 'browser') dom.engineHint.textContent = "Uses your browser's built-in voices";
  else if (engine === 'cloud') dom.engineHint.textContent = '300+ high-quality Microsoft Neural voices';
  else if (engine === 'ai') dom.engineHint.textContent = '28 state-of-the-art Kokoro AI voices (Local)';

  if (engine === 'cloud') {
    populateCloudVoiceList();
  } else if (engine === 'ai') {
    populateAiVoiceList();
  } else {
    populateVoiceList(dom.voiceFilterInput.value);
  }
}

function switchTTSEngine(engine) {
  state.ttsEngine = engine;
  localStorage.setItem('audify_ttsEngine', engine);
  stopReading();
  applyTTSEngine();
}

function populateCloudVoiceList(filter = '') {
  const select = dom.voiceSelect;
  select.innerHTML = '';

  if (state.cloudVoices.length === 0) {
    const option = document.createElement('option');
    option.textContent = 'Loading voices...';
    select.appendChild(option);
    return;
  }

  // Group by language
  const groups = {};
  state.cloudVoices.forEach(voice => {
    if (filter) {
      const searchStr = `${voice.FriendlyName} ${voice.ShortName} ${voice.Locale}`.toLowerCase();
      if (!searchStr.includes(filter.toLowerCase())) return;
    }
    const locale = voice.Locale || 'unknown';
    const langName = getLanguageName(locale);
    const key = `${langName} (${locale.split('-').slice(0, 2).join('-')})`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(voice);
  });

  // Sort: English first, then alphabetical
  const sortedKeys = Object.keys(groups).sort((a, b) => {
    const aEn = a.toLowerCase().includes('english');
    const bEn = b.toLowerCase().includes('english');
    if (aEn && !bEn) return -1;
    if (!aEn && bEn) return 1;
    return a.localeCompare(b);
  });

  sortedKeys.forEach(key => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = key;
    groups[key].forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.ShortName;
      const gender = voice.Gender === 'Female' ? '♀' : voice.Gender === 'Male' ? '♂' : '';
      option.textContent = `${gender} ${voice.FriendlyName.replace('Microsoft ', '').replace(' Online (Natural)', '')}`;
      if (voice.ShortName === state.selectedCloudVoice) option.selected = true;
      optgroup.appendChild(option);
    });
    select.appendChild(optgroup);
  });

  // Default selection
  if (!select.value && state.cloudVoices.length > 0) {
    const defaultVoice = state.cloudVoices.find(v => v.ShortName === 'en-US-AriaNeural') || state.cloudVoices[0];
    select.value = defaultVoice.ShortName;
    state.selectedCloudVoice = defaultVoice.ShortName;
  }
}

async function speakCloudSentence() {
  if (state.currentSentenceIndex >= state.sentences.length) {
    onReadingComplete();
    return;
  }
  if (!state.isPlaying) return;

  const sentence = state.sentences[state.currentSentenceIndex];
  let textToSpeak = sentence.text;

  // If chunk mode is paragraph, gather all sentences
  if (state.chunkMode === 'paragraph') {
    const pIdx = sentence.paragraphIndex;
    textToSpeak = state.sentences.filter(s => s.paragraphIndex === pIdx).map(s => s.text).join(' ');
  } else if (state.chunkMode === 'page') {
    textToSpeak = state.sentences.map(s => s.text).join(' ');
  }

  // Highlight current sentence
  highlightSentence(state.currentSentenceIndex);
  updateTTSDisplay();
  dom.ttsPulse.classList.add('playing');

  try {
    const resp = await fetch('/api/tts/speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: textToSpeak,
        voice: state.selectedCloudVoice,
        rate: state.speed,
        pitch: state.pitch,
      }),
    });

    if (!resp.ok) throw new Error('TTS request failed');

    const blob = await resp.blob();
    const audioUrl = URL.createObjectURL(blob);

    // Clean up previous audio
    if (state.cloudAudio) {
      state.cloudAudio.pause();
      URL.revokeObjectURL(state.cloudAudio.src);
    }

    const audio = new Audio(audioUrl);
    audio.volume = state.volume;
    audio.playbackRate = 1; // Rate is handled server-side
    state.cloudAudio = audio;

    audio.onended = () => {
      URL.revokeObjectURL(audioUrl);
      clearWordHighlight();

      if (state.chunkMode === 'page') {
        onReadingComplete();
        return;
      }
      if (state.chunkMode === 'paragraph') {
        const currentPIdx = sentence.paragraphIndex;
        const nextIdx = state.sentences.findIndex((s, i) => i > state.currentSentenceIndex && s.paragraphIndex !== currentPIdx);
        state.currentSentenceIndex = nextIdx >= 0 ? nextIdx : state.sentences.length;
      } else {
        state.currentSentenceIndex++;
      }

      if (state.currentSentenceIndex >= state.sentences.length) {
        onReadingComplete();
      } else if (state.isPlaying && !state.isPaused) {
        setTimeout(() => {
          if (state.isPlaying && !state.isPaused) speakCloudSentence();
        }, state.pauseBetween);
      }
    };

    audio.onerror = () => {
      console.error('Cloud TTS audio error');
      state.currentSentenceIndex++;
      if (state.currentSentenceIndex < state.sentences.length && state.isPlaying) {
        setTimeout(() => speakCloudSentence(), 200);
      }
    };

    audio.play().catch(err => {
      console.error('Audio play failed:', err);
    });

  } catch (err) {
    console.error('Cloud TTS error:', err);
    showToast('Cloud TTS failed, falling back to browser', 'error');
    // Fallback to browser TTS
    state.ttsEngine = 'browser';
    applyTTSEngine();
    speakCurrentSentence();
  }
}

// ==================== AI TTS ====================
async function loadAiVoices() {
  try {
    const resp = await fetch('/api/tts/kokoro-voices');
    const data = await resp.json();
    if (data.success && data.voices) {
      // The API returns an object with voice info
      state.aiVoices = Object.values(data.voices);
      if (state.ttsEngine === 'ai') {
        populateAiVoiceList();
      }
    }
  } catch (err) {
    console.warn('Could not load AI voices:', err.message);
  }
}

function populateAiVoiceList(filter = '') {
  const select = dom.voiceSelect;
  select.innerHTML = '';

  if (state.aiVoices.length === 0) {
    const option = document.createElement('option');
    option.textContent = 'Loading AI voices...';
    select.appendChild(option);
    return;
  }

  // Sort and filter
  let filtered = state.aiVoices;
  if (filter) {
    const lowerFilter = filter.toLowerCase();
    filtered = filtered.filter(v => 
      v.name.toLowerCase().includes(lowerFilter) || 
      (v.traits && v.traits.toLowerCase().includes(lowerFilter))
    );
  }

  const sorted = filtered.sort((a, b) => a.name.localeCompare(b.name));

  sorted.forEach(voice => {
    const option = document.createElement('option');
    // Using the voice dictionary key if available, otherwise lowercase name
    const voiceId = voice.id || (voice.language && voice.gender ? `${voice.language.split('-')[0]}${voice.gender.charAt(0).toLowerCase()}_${voice.name.toLowerCase()}` : `af_${voice.name.toLowerCase()}`);
    // Kokoro doesn't return ID directly in the values array, we'll try to guess based on name or use a mapping. Actually, let's use name.
    // Wait, the API returns the values of the dict. The dict keys are the voice IDs. Let's fix the API to return an array of { id, ...voice }
    // As a workaround, we will rely on the name
    option.value = voice.voiceId || voiceId; // We should probably update the server to inject voiceId
    
    // Determine the actual ID from Kokoro's known convention
    let actualId = Object.keys(state.aiVoices).find(key => state.aiVoices[key] === voice) || voice.voiceId;
    if (actualId) option.value = actualId;

    const gender = voice.gender === 'Female' ? '♀' : voice.gender === 'Male' ? '♂' : '';
    const grade = voice.overallGrade ? `[${voice.overallGrade}]` : '';
    option.textContent = `${gender} ${voice.name} ${grade}`.trim();
    if (option.value === state.selectedAiVoice) option.selected = true;
    select.appendChild(option);
  });

  if (!select.value && sorted.length > 0) {
    select.value = sorted[0].voiceId || sorted[0].id || 'af_heart';
    state.selectedAiVoice = select.value;
  }
}

async function speakAiSentence() {
  if (state.currentSentenceIndex >= state.sentences.length) {
    onReadingComplete();
    return;
  }
  if (!state.isPlaying) return;

  const sentence = state.sentences[state.currentSentenceIndex];
  let textToSpeak = sentence.text;

  if (state.chunkMode === 'paragraph') {
    const pIdx = sentence.paragraphIndex;
    textToSpeak = state.sentences.filter(s => s.paragraphIndex === pIdx).map(s => s.text).join(' ');
  } else if (state.chunkMode === 'page') {
    textToSpeak = state.sentences.map(s => s.text).join(' ');
  }

  highlightSentence(state.currentSentenceIndex);
  updateTTSDisplay();
  dom.ttsPulse.classList.add('playing');

  try {
    const resp = await fetch('/api/tts/kokoro-speak', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: textToSpeak,
        voice: state.selectedAiVoice,
        speed: state.speed,
      }),
    });

    if (!resp.ok) throw new Error('AI TTS request failed');

    const blob = await resp.blob();
    const audioUrl = URL.createObjectURL(blob);

    if (state.aiAudio) {
      state.aiAudio.pause();
      URL.revokeObjectURL(state.aiAudio.src);
    }

    const audio = new Audio(audioUrl);
    audio.volume = state.volume;
    audio.playbackRate = 1;
    state.aiAudio = audio;

    audio.onended = () => {
      URL.revokeObjectURL(audioUrl);
      clearWordHighlight();

      if (state.chunkMode === 'page') {
        onReadingComplete();
        return;
      }
      if (state.chunkMode === 'paragraph') {
        const currentPIdx = sentence.paragraphIndex;
        const nextIdx = state.sentences.findIndex((s, i) => i > state.currentSentenceIndex && s.paragraphIndex !== currentPIdx);
        state.currentSentenceIndex = nextIdx >= 0 ? nextIdx : state.sentences.length;
      } else {
        state.currentSentenceIndex++;
      }

      if (state.currentSentenceIndex >= state.sentences.length) {
        onReadingComplete();
      } else if (state.isPlaying && !state.isPaused) {
        setTimeout(() => {
          if (state.isPlaying && !state.isPaused) speakAiSentence();
        }, state.pauseBetween);
      }
    };

    audio.onerror = () => {
      console.error('AI TTS audio error');
      state.currentSentenceIndex++;
      if (state.currentSentenceIndex < state.sentences.length && state.isPlaying) {
        setTimeout(() => speakAiSentence(), 200);
      }
    };

    audio.play().catch(err => console.error('Audio play failed:', err));
  } catch (err) {
    console.error('AI TTS error:', err);
    showToast('AI TTS failed, falling back to browser', 'error');
    state.ttsEngine = 'browser';
    applyTTSEngine();
    speakCurrentSentence();
  }
}

// ==================== SLIDER INIT ====================
function initSliders() {
  dom.speedSlider.value = state.speed;
  dom.speedValue.textContent = `${state.speed.toFixed(2)}x`;
  dom.pitchSlider.value = state.pitch;
  dom.pitchValue.textContent = state.pitch.toFixed(1);
  dom.volumeSlider.value = state.volume;
  dom.volumeValue.textContent = `${Math.round(state.volume * 100)}%`;
  dom.pauseSlider.value = state.pauseBetween;
  dom.pauseValue.textContent = `${state.pauseBetween}ms`;
  updateVolumeIcon();

  $$('.speed-preset').forEach(btn => {
    btn.classList.toggle('active', parseFloat(btn.dataset.speed) === state.speed);
  });
  $$('.chunk-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.chunk === state.chunkMode);
  });
}

function updateVolumeIcon() {
  const v = state.volume;
  dom.volumeIcon.textContent = v === 0 ? 'volume_off' : v < 0.5 ? 'volume_down' : 'volume_up';
}

// ==================== NAVIGATION ====================
function navigate(input) {
  if (!input || !input.trim()) return;
  input = input.trim();

  // Check if it's a URL
  let url;
  try {
    if (input.match(/^https?:\/\//i)) {
      url = new URL(input).href;
    } else if (input.match(/^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}/i)) {
      url = `https://${input}`;
      new URL(url); // validate
    } else {
      // It's a search query
      doSearch(input);
      return;
    }
  } catch {
    doSearch(input);
    return;
  }

  loadPage(url);
}

async function doSearch(query) {
  stopReading();
  setLoading(true);
  showScreen('search');
  dom.searchQueryDisplay.textContent = query;
  dom.urlInput.value = `Search: ${query}`;

  try {
    const resp = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const data = await resp.json();

    if (!data.success) throw new Error(data.error);

    dom.searchResultsList.innerHTML = '';
    if (data.results.length === 0) {
      dom.searchResultsList.innerHTML = '<p class="search-no-results" style="color:var(--text-muted);text-align:center;padding:40px;">No results found.</p>';
    } else {
      data.results.forEach(r => {
        const el = document.createElement('div');
        el.className = 'search-result-item';
        el.innerHTML = `
          <div class="search-result-title">${escapeHtml(r.title)}</div>
          <div class="search-result-url">${escapeHtml(r.displayUrl || r.url)}</div>
          <div class="search-result-snippet">${escapeHtml(r.snippet)}</div>
        `;
        el.addEventListener('click', () => loadPage(r.url));
        dom.searchResultsList.appendChild(el);
      });
    }
  } catch (err) {
    showError(`Search failed: ${err.message}`);
  } finally {
    setLoading(false);
  }
}

async function loadPage(url) {
  stopReading();
  setLoading(true);

  // Update state
  state.currentUrl = url;
  state.readerDataReady = false;
  state.readerData = null;
  state.iframeLoaded = false;

  // Update URL bar
  dom.urlInput.value = url;

  // Update nav stack
  if (state.navIndex < state.navStack.length - 1) {
    state.navStack = state.navStack.slice(0, state.navIndex + 1);
  }
  state.navStack.push(url);
  state.navIndex = state.navStack.length - 1;
  updateNavButtons();

  // Add to history
  addToHistory({
    url: url,
    title: url,
    time: new Date().toISOString(),
  });

  // Show website view (iframe) by default
  showScreen('website');
  switchViewMode('website');

  // Load website in iframe via proxy
  dom.websiteLoadingOverlay.classList.remove('hidden');
  dom.websiteIframe.src = `/proxy-page?url=${encodeURIComponent(url)}`;
  dom.websiteIframe.onload = () => {
    state.iframeLoaded = true;
    dom.websiteLoadingOverlay.classList.add('hidden');
    setLoading(false);
  };

  // Also fetch reader content in background (may fail for Cloudflare sites)
  fetchReaderContent(url);
}

async function fetchReaderContent(url, forceBrowser = false) {
  try {
    const resp = await fetch('/api/fetch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, forceBrowser }),
    });
    const data = await resp.json();

    if (!data.success) {
      // If Cloudflare blocked and we haven't tried browser yet
      if (data.cloudflare && !forceBrowser) {
        showToast('Cloudflare detected — retrying with browser engine...', 'warning');
        return fetchReaderContent(url, true);
      }
      console.warn('Reader fetch failed:', data.error);
      if (data.cloudflare) {
        showToast('Cloudflare protection active. Use Import Text from Website View.', 'warning');
      }
      return;
    }

    if (data.usedBrowser) {
      showToast('Loaded via browser engine (bypassed Cloudflare)', 'success');
    }

    // Store the data for later use
    state.readerData = data;
    state.readerDataReady = true;
    state.currentUrl = data.url;
    state.currentNextPage = data.nextPage;
    state.currentLinks = data.links || [];

    // Update history entry with actual title
    const histEntry = state.history.find(h => h.url === url || h.url === data.url);
    if (histEntry && histEntry.title === url) {
      histEntry.title = data.title;
      localStorage.setItem('audify_history', JSON.stringify(state.history));
      renderSidebar();
    }

    document.title = `${data.title} \u2014 Audify`;

    // Pre-populate reader view (hidden)
    populateReaderView(data);

    // Update links panel
    renderLinksPanel();
    updateBookmarkButton();

  } catch (err) {
    console.warn('Reader fetch error:', err.message);
  }
}

function populateReaderView(data) {
  dom.readerTitle.textContent = data.title;
  dom.readerByline.textContent = data.byline || '';
  try {
    dom.readerSite.textContent = data.siteName || new URL(data.url).hostname;
  } catch (e) {
    dom.readerSite.textContent = data.siteName || '';
  }
  dom.readTime.textContent = `${Math.max(1, Math.round(data.wordCount / 200))} min read`;
  dom.wordCount.textContent = `${data.wordCount.toLocaleString()} words`;

  // Render content
  dom.readerArticle.innerHTML = data.content;

  // Fix relative image URLs
  dom.readerArticle.querySelectorAll('img').forEach(img => {
    try {
      const src = img.getAttribute('src');
      if (src && !src.startsWith('http') && !src.startsWith('data:')) {
        img.src = new URL(src, data.url).href;
      }
    } catch (e) { /* skip */ }
  });

  // Fix relative link URLs
  dom.readerArticle.querySelectorAll('a').forEach(a => {
    try {
      const href = a.getAttribute('href');
      if (href && !href.startsWith('http') && !href.startsWith('#') && !href.startsWith('javascript:')) {
        a.href = new URL(href, data.url).href;
      }
    } catch (e) { /* skip */ }
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const href = a.href;
      if (href && href.startsWith('http')) {
        loadPage(href);
      }
    });
  });

  // Next page button
  if (data.nextPage) {
    dom.btnNextPage.style.display = 'flex';
    dom.btnNextPage.onclick = () => loadPage(data.nextPage);
  } else {
    dom.btnNextPage.style.display = 'none';
  }

  // Process text for TTS
  processContentForTTS();

  // Reset reading progress
  dom.readerProgressFill.style.width = '0%';
}

// ==================== VIEW MODE ====================
function switchViewMode(mode) {
  state.viewMode = mode;

  // Update tabs
  dom.tabWebsite.classList.toggle('active', mode === 'website');
  dom.tabReader.classList.toggle('active', mode === 'reader');

  // Show/hide views
  dom.websiteView.style.display = mode === 'website' ? '' : 'none';
  dom.readerView.style.display = mode === 'reader' ? '' : 'none';

  // Toggle layout mode
  dom.readerWrapper.classList.toggle('website-mode', mode === 'website');

  // Show/hide import button
  dom.btnImportText.style.display = mode === 'website' ? '' : 'none';

  // If switching to reader and data not ready, try importing from iframe
  if (mode === 'reader' && !state.readerDataReady) {
    importTextFromIframe();
  }
}

function importTextFromIframe() {
  // Try to extract text from the proxied iframe via postMessage
  try {
    if (dom.websiteIframe.contentWindow) {
      dom.websiteIframe.contentWindow.postMessage({ type: 'extractText' }, '*');
      showToast('Extracting text from page...', 'info');
    }
  } catch (e) {
    console.warn('Could not postMessage to iframe:', e.message);
    // Fallback: try API fetch
    if (state.currentUrl) {
      showToast('Fetching page content...', 'info');
      fetchReaderContent(state.currentUrl).then(() => {
        if (state.readerDataReady) {
          switchViewMode('reader');
          showToast('Text imported successfully!', 'success');
        } else {
          showToast('Could not extract text. Try opening in a new tab.', 'error');
        }
      });
    }
  }
}

function handleIframeMessage(event) {
  if (!event.data || typeof event.data !== 'object') return;

  switch (event.data.type) {
    case 'extractedContent': {
      const { title, text, html, url } = event.data;
      if (!text || text.trim().length < 10) {
        showToast('Page has very little text content', 'warning');
      }

      // If reader data wasn't fetched via API, use iframe-extracted content
      if (!state.readerDataReady) {
        const wordCount = text.split(/\s+/).filter(Boolean).length;
        dom.readerTitle.textContent = title || 'Untitled';
        dom.readerByline.textContent = '';
        try {
          dom.readerSite.textContent = new URL(url || state.currentUrl).hostname;
        } catch (e) {
          dom.readerSite.textContent = '';
        }
        dom.readTime.textContent = `${Math.max(1, Math.round(wordCount / 200))} min read`;
        dom.wordCount.textContent = `${wordCount.toLocaleString()} words`;

        // Clean the HTML - remove scripts, styles, etc.
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        tempDiv.querySelectorAll('script, style, noscript, iframe, nav, footer, header, [data-audify-helper]').forEach(el => el.remove());
        dom.readerArticle.innerHTML = tempDiv.innerHTML;

        processContentForTTS();
        dom.readerProgressFill.style.width = '0%';
        state.readerDataReady = true;

        document.title = `${title || 'Page'} — Audify`;
      }

      // Switch to reader view
      switchViewMode('reader');
      dom.readerWrapper.scrollTop = 0;
      showToast('Text imported successfully!', 'success');
      break;
    }

    case 'proxyNavigation': {
      // User clicked a link inside the iframe
      const newUrl = event.data.url;
      if (newUrl) {
        state.currentUrl = newUrl;
        dom.urlInput.value = newUrl;
        state.readerDataReady = false;
        state.readerData = null;
        // Fetch reader content for the new URL in background
        fetchReaderContent(newUrl);
        // Update history
        addToHistory({
          url: newUrl,
          title: newUrl,
          time: new Date().toISOString(),
        });
        dom.websiteLoadingOverlay.classList.remove('hidden');
      }
      break;
    }

    case 'proxyLoaded': {
      state.iframeLoaded = true;
      dom.websiteLoadingOverlay.classList.add('hidden');
      setLoading(false);
      if (event.data.title) {
        document.title = `${event.data.title} — Audify`;
        // Update history
        const histEntry = state.history.find(h => h.url === state.currentUrl || h.url === event.data.url);
        if (histEntry && (histEntry.title === state.currentUrl || histEntry.title === event.data.url)) {
          histEntry.title = event.data.title;
          localStorage.setItem('audify_history', JSON.stringify(state.history));
          renderSidebar();
        }
      }
      break;
    }
  }
}

function updateNavButtons() {
  dom.btnBack.disabled = state.navIndex <= 0;
  dom.btnForward.disabled = state.navIndex >= state.navStack.length - 1;
}

function goBack() {
  if (state.navIndex > 0) {
    state.navIndex--;
    loadPage(state.navStack[state.navIndex]);
    // Remove the duplicate entry that loadPage adds
    state.navStack.pop();
    state.navIndex = Math.min(state.navIndex, state.navStack.length - 1);
  }
}

function goForward() {
  if (state.navIndex < state.navStack.length - 1) {
    state.navIndex++;
    loadPage(state.navStack[state.navIndex]);
    state.navStack.pop();
    state.navIndex = Math.min(state.navIndex, state.navStack.length - 1);
  }
}

// ==================== DOCUMENT UPLOAD ====================
async function uploadDocument(file) {
  if (!file || (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.epub'))) {
    showToast('Please select a valid PDF or EPUB file', 'warning');
    return;
  }

  if (file.size > 50 * 1024 * 1024) {
    showToast('Document must be under 50MB', 'error');
    return;
  }

  stopReading();
  setLoading(true);
  showToast(`Uploading "${file.name}"...`, 'info');

  try {
    const formData = new FormData();
    formData.append('document', file);

    const resp = await fetch('/api/upload-document', {
      method: 'POST',
      body: formData,
    });
    const data = await resp.json();

    if (!data.success) throw new Error(data.error);

    // Store as reader data
    state.readerData = data;
    state.readerDataReady = true;
    state.currentUrl = data.url;
    state.currentNextPage = null;
    state.currentLinks = [];

    // Update URL bar
    dom.urlInput.value = `📄 ${data.title}`;
    document.title = `${data.title} — Audify`;

    // Add to history
    addToHistory({
      url: data.url,
      title: data.title,
      time: new Date().toISOString(),
    });

    // Populate and show reader view directly (no website view for PDFs)
    populateReaderView(data);
    showScreen('reader');

    // Hide the view mode bar for PDFs (no website view)
    dom.viewModeBar.style.display = 'none';

    // Update sidebar
    renderSidebar();
    updateBookmarkButton();

    const pagesInfo = data.pages ? ` (${data.pages} pages)` : '';
    showToast(`PDF loaded: ${data.wordCount.toLocaleString()} words${pagesInfo}`, 'success');
  } catch (err) {
    showError(`Failed to load PDF: ${err.message}`);
    showToast('PDF upload failed', 'error');
  } finally {
    setLoading(false);
  }
}

// ==================== CONTENT PROCESSING ====================
function processContentForTTS() {
  state.sentences = [];
  state.currentSentenceIndex = -1;

  const article = dom.readerArticle;
  const textNodes = [];

  // Walk through all text-bearing elements
  const walker = document.createTreeWalker(
    article,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: (node) => {
        const text = node.textContent.trim();
        if (!text) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName.toLowerCase();
        if (['script', 'style', 'noscript'].includes(tag)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  let node;
  while (node = walker.nextNode()) {
    textNodes.push(node);
  }

  // Group text by paragraph-level elements and split into sentences
  let currentParagraph = null;
  let textBuffer = '';
  const paragraphTexts = [];

  textNodes.forEach(textNode => {
    const block = getBlockParent(textNode);
    if (block !== currentParagraph) {
      if (textBuffer.trim()) {
        paragraphTexts.push({ text: textBuffer.trim(), element: currentParagraph });
      }
      currentParagraph = block;
      textBuffer = '';
    }
    textBuffer += textNode.textContent + ' ';
  });
  if (textBuffer.trim()) {
    paragraphTexts.push({ text: textBuffer.trim(), element: currentParagraph });
  }

  // Now split into sentences and wrap in spans
  paragraphTexts.forEach((p, pIdx) => {
    const sentences = splitIntoSentences(p.text);
    sentences.forEach((sentenceText, sIdx) => {
      if (!sentenceText.trim()) return;
      state.sentences.push({
        text: sentenceText.trim(),
        paragraphIndex: pIdx,
        element: p.element,
      });
    });
  });

  // Now wrap sentences in the DOM for highlighting
  wrapSentencesInDOM();

  // Update TTS progress
  dom.ttsProgressFill.style.width = '0%';
  dom.ttsStatusText.textContent = `${state.sentences.length} sentences ready`;
  dom.ttsCurrentText.textContent = state.sentences.length > 0
    ? 'Press play to start reading'
    : 'No readable text found on this page';
}

function getBlockParent(node) {
  let el = node.parentElement;
  const blockTags = ['p', 'div', 'li', 'td', 'th', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'article', 'section', 'pre', 'figcaption', 'dt', 'dd'];
  while (el) {
    if (blockTags.includes(el.tagName.toLowerCase())) return el;
    el = el.parentElement;
  }
  return node.parentElement;
}

function splitIntoSentences(text) {
  // User specifically requested to only split on "."
  const sentences = [];
  const regex = /[^.]*\.[\s]*|[^.]+$/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const s = match[0].trim();
    if (s && (/[\p{L}\p{N}]/u.test(s))) {
      sentences.push(s);
    }
  }
  if (sentences.length === 0 && text.trim() && (/[\p{L}\p{N}]/u.test(text.trim()))) {
    sentences.push(text.trim());
  }
  return sentences;
}

function wrapSentencesInDOM() {
  // Create a new innerHTML with sentence spans
  const article = dom.readerArticle;
  const html = article.innerHTML;

  // For each paragraph element, replace its text content with wrapped sentences
  const processed = new Set();
  state.sentences.forEach((s, idx) => {
    if (!s.element || processed.has(s.element)) return;

    // Collect all sentences for this element
    const elSentences = state.sentences.filter(
      (ss, i) => ss.element === s.element
    );
    processed.add(s.element);

    // Get the text content to find and replace
    const el = s.element;
    if (!el || !el.innerHTML) return;

    let newHtml = el.innerHTML;

    // For each sentence in this element, wrap it
    elSentences.forEach((ss) => {
      const globalIdx = state.sentences.indexOf(ss);
      const escapedText = escapeRegex(ss.text);
      // Try to find and wrap the text, being careful with HTML tags
      try {
        const wrappedSpan = `<span class="tts-sentence" data-sentence="${globalIdx}" data-highlight-style="${state.highlightStyle}">${ss.text}</span>`;
        // Only replace first occurrence
        const textIndex = newHtml.indexOf(ss.text);
        if (textIndex !== -1) {
          newHtml = newHtml.substring(0, textIndex) + wrappedSpan + newHtml.substring(textIndex + ss.text.length);
        }
      } catch (e) {
        // Skip if regex fails
      }
    });

    el.innerHTML = newHtml;
  });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ==================== TTS ENGINE ====================
function startReading() {
  if (state.sentences.length === 0) {
    showToast('No text to read on this page', 'warning');
    return;
  }

  if (state.isPaused) {
    resumeReading();
    return;
  }

  state.isPlaying = true;
  state.isPaused = false;

  if (state.currentSentenceIndex < 0) {
    state.currentSentenceIndex = 0;
  }

  // Route to the right engine
  if (state.ttsEngine === 'cloud') {
    speakCloudSentence();
  } else if (state.ttsEngine === 'ai') {
    speakAiSentence();
  } else {
    speakCurrentSentence();
  }
  updatePlayButton();
}

function speakCurrentSentence() {
  if (state.currentSentenceIndex >= state.sentences.length) {
    onReadingComplete();
    return;
  }
  if (!state.isPlaying) return;

  // Cancel any existing speech
  speechSynthesis.cancel();

  const sentence = state.sentences[state.currentSentenceIndex];
  let textToSpeak = sentence.text;

  // If chunk mode is paragraph, gather all sentences in this paragraph
  if (state.chunkMode === 'paragraph') {
    const pIdx = sentence.paragraphIndex;
    const paraTexts = state.sentences
      .filter(s => s.paragraphIndex === pIdx)
      .map(s => s.text);
    textToSpeak = paraTexts.join(' ');
  } else if (state.chunkMode === 'page') {
    textToSpeak = state.sentences.map(s => s.text).join(' ');
  }

  const utterance = new SpeechSynthesisUtterance(textToSpeak);
  const voice = getSelectedVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = state.speed;
  utterance.pitch = state.pitch;
  utterance.volume = state.volume;

  // Events
  utterance.onstart = () => {
    highlightSentence(state.currentSentenceIndex);
    updateTTSDisplay();
    dom.ttsPulse.classList.add('playing');
  };

  utterance.onboundary = (event) => {
    if (event.name === 'word') {
      // Word-level highlighting
      const sentenceEl = $(`.tts-sentence[data-sentence="${state.currentSentenceIndex}"]`);
      if (sentenceEl && state.highlight) {
        // Try to highlight the word
        const text = sentence.text;
        const wordStart = event.charIndex;
        const wordLen = event.charLength || (function() {
          const remaining = text.substring(wordStart);
          const match = remaining.match(/^\S+/);
          return match ? match[0].length : 5;
        })();

        highlightWord(sentenceEl, text, wordStart, wordLen);
      }
    }
  };

  utterance.onend = () => {
    clearWordHighlight();

    if (state.chunkMode === 'page') {
      onReadingComplete();
      return;
    }

    if (state.chunkMode === 'paragraph') {
      // Skip to next paragraph
      const currentPIdx = sentence.paragraphIndex;
      const nextIdx = state.sentences.findIndex(
        (s, i) => i > state.currentSentenceIndex && s.paragraphIndex !== currentPIdx
      );
      if (nextIdx >= 0) {
        state.currentSentenceIndex = nextIdx;
      } else {
        state.currentSentenceIndex = state.sentences.length;
      }
    } else {
      state.currentSentenceIndex++;
    }

    if (state.currentSentenceIndex >= state.sentences.length) {
      onReadingComplete();
    } else if (state.isPlaying) {
      // Pause between chunks
      setTimeout(() => {
        if (state.isPlaying && !state.isPaused) {
          speakCurrentSentence();
        }
      }, state.pauseBetween);
    }
  };

  utterance.onerror = (event) => {
    if (event.error !== 'canceled') {
      console.error('TTS error:', event.error);
      // Try to continue
      state.currentSentenceIndex++;
      if (state.currentSentenceIndex < state.sentences.length && state.isPlaying) {
        setTimeout(() => speakCurrentSentence(), 200);
      }
    }
  };

  state.utterance = utterance;
  speechSynthesis.speak(utterance);
}

function highlightSentence(index) {
  // Clear all highlights
  $$('.tts-sentence.active').forEach(el => el.classList.remove('active'));
  $$('.tts-sentence.read').forEach(el => {
    if (parseInt(el.dataset.sentence) < index) {
      el.classList.add('read');
    }
  });

  // Mark previous as read
  for (let i = 0; i < index; i++) {
    const el = $(`.tts-sentence[data-sentence="${i}"]`);
    if (el) el.classList.add('read');
  }

  if (!state.highlight) return;

  const el = $(`.tts-sentence[data-sentence="${index}"]`);
  if (el) {
    el.classList.add('active');
    el.setAttribute('data-highlight-style', state.highlightStyle);

    // Auto-scroll
    if (state.autoScroll) {
      const rect = el.getBoundingClientRect();
      const wrapperRect = dom.readerWrapper.getBoundingClientRect();
      const offset = rect.top - wrapperRect.top - wrapperRect.height / 3;
      dom.readerWrapper.scrollBy({ top: offset, behavior: 'smooth' });
    }
  }

  // Update progress
  const progress = ((index + 1) / state.sentences.length) * 100;
  dom.ttsProgressFill.style.width = `${progress}%`;
  dom.readerProgressFill.style.width = `${progress}%`;
}

function highlightWord(sentenceEl, fullText, charIndex, charLen) {
  // Remove previous word highlight
  clearWordHighlight();

  const text = sentenceEl.textContent;
  const before = text.substring(0, charIndex);
  const word = text.substring(charIndex, charIndex + charLen);
  const after = text.substring(charIndex + charLen);

  sentenceEl.innerHTML = `${escapeHtml(before)}<span class="tts-word-active">${escapeHtml(word)}</span>${escapeHtml(after)}`;
}

function clearWordHighlight() {
  $$('.tts-word-active').forEach(el => {
    const parent = el.parentElement;
    if (parent) {
      parent.textContent = parent.textContent;
    }
  });
}

function pauseReading() {
  if (!state.isPlaying) return;
  state.isPaused = true;
  if (state.ttsEngine === 'cloud' && state.cloudAudio) {
    state.cloudAudio.pause();
  } else if (state.ttsEngine === 'ai' && state.aiAudio) {
    state.aiAudio.pause();
  } else {
    speechSynthesis.pause();
  }
  updatePlayButton();
  dom.ttsPulse.classList.remove('playing');
  dom.ttsStatusText.textContent = 'Paused';
}

function resumeReading() {
  if (!state.isPaused) return;
  state.isPaused = false;
  state.isPlaying = true;
  if (state.ttsEngine === 'cloud' && state.cloudAudio) {
    state.cloudAudio.play();
  } else if (state.ttsEngine === 'ai' && state.aiAudio) {
    state.aiAudio.play();
  } else {
    speechSynthesis.resume();
  }
  updatePlayButton();
  dom.ttsPulse.classList.add('playing');
  dom.ttsStatusText.textContent = 'Reading...';
}

function stopReading() {
  speechSynthesis.cancel();
  if (state.cloudAudio) {
    state.cloudAudio.pause();
    state.cloudAudio.currentTime = 0;
    URL.revokeObjectURL(state.cloudAudio.src);
    state.cloudAudio = null;
  }
  if (state.aiAudio) {
    state.aiAudio.pause();
    state.aiAudio.currentTime = 0;
    URL.revokeObjectURL(state.aiAudio.src);
    state.aiAudio = null;
  }
  state.isPlaying = false;
  state.isPaused = false;
  state.currentSentenceIndex = -1;
  clearWordHighlight();

  $$('.tts-sentence.active').forEach(el => el.classList.remove('active'));
  $$('.tts-sentence.read').forEach(el => el.classList.remove('read'));

  dom.ttsProgressFill.style.width = '0%';
  dom.readerProgressFill.style.width = '0%';
  dom.ttsPulse.classList.remove('playing');
  dom.ttsStatusText.textContent = 'Ready';
  dom.ttsCurrentText.textContent = 'Press play to start reading';
  updatePlayButton();
}

function togglePlayPause() {
  if (state.isPlaying && !state.isPaused) {
    pauseReading();
  } else {
    startReading();
  }
}

function skipForward() {
  if (state.sentences.length === 0) return;

  clearWordHighlight();
  speechSynthesis.cancel();
  if (state.cloudAudio) {
    state.cloudAudio.pause();
    state.cloudAudio.currentTime = 0;
  }
  if (state.aiAudio) {
    state.aiAudio.pause();
    state.aiAudio.currentTime = 0;
  }

  if (state.chunkMode === 'paragraph') {
    const currentPIdx = state.sentences[Math.max(0, state.currentSentenceIndex)]?.paragraphIndex;
    const nextIdx = state.sentences.findIndex(
      (s, i) => i > state.currentSentenceIndex && s.paragraphIndex !== currentPIdx
    );
    state.currentSentenceIndex = nextIdx >= 0 ? nextIdx : state.sentences.length - 1;
  } else {
    state.currentSentenceIndex = Math.min(state.currentSentenceIndex + 1, state.sentences.length - 1);
  }

  highlightSentence(state.currentSentenceIndex);
  updateTTSDisplay();

  if (state.isPlaying && !state.isPaused) {
    if (state.ttsEngine === 'cloud') {
      speakCloudSentence();
    } else if (state.ttsEngine === 'ai') {
      speakAiSentence();
    } else {
      speakCurrentSentence();
    }
  }
}

function skipBackward() {
  if (state.sentences.length === 0) return;

  clearWordHighlight();
  speechSynthesis.cancel();
  if (state.cloudAudio) {
    state.cloudAudio.pause();
    state.cloudAudio.currentTime = 0;
  }
  if (state.aiAudio) {
    state.aiAudio.pause();
    state.aiAudio.currentTime = 0;
  }

  if (state.chunkMode === 'paragraph') {
    const currentPIdx = state.sentences[Math.max(0, state.currentSentenceIndex)]?.paragraphIndex;
    let prevIdx = -1;
    for (let i = state.currentSentenceIndex - 1; i >= 0; i--) {
      if (state.sentences[i].paragraphIndex !== currentPIdx) {
        // Find the start of that paragraph
        const prevPIdx = state.sentences[i].paragraphIndex;
        prevIdx = state.sentences.findIndex(s => s.paragraphIndex === prevPIdx);
        break;
      }
    }
    state.currentSentenceIndex = prevIdx >= 0 ? prevIdx : 0;
  } else {
    state.currentSentenceIndex = Math.max(state.currentSentenceIndex - 1, 0);
  }

  highlightSentence(state.currentSentenceIndex);
  updateTTSDisplay();

  if (state.isPlaying && !state.isPaused) {
    if (state.ttsEngine === 'cloud') {
      speakCloudSentence();
    } else if (state.ttsEngine === 'ai') {
      speakAiSentence();
    } else {
      speakCurrentSentence();
    }
  }
}

function onReadingComplete() {
  state.isPlaying = false;
  state.isPaused = false;
  state.currentSentenceIndex = -1;
  dom.ttsPulse.classList.remove('playing');
  dom.ttsStatusText.textContent = 'Finished';
  dom.ttsCurrentText.textContent = 'Reading complete';
  updatePlayButton();

  // Auto next page
  if (state.autoNext && state.currentNextPage) {
    showToast('Loading next page...', 'info');
    setTimeout(() => {
      loadPage(state.currentNextPage);
    }, 1000);
  } else {
    showToast('Finished reading this page', 'success');
  }
}

function updatePlayButton() {
  if (state.isPlaying && !state.isPaused) {
    dom.playIcon.textContent = 'pause';
  } else {
    dom.playIcon.textContent = 'play_arrow';
  }
}

function updateTTSDisplay() {
  if (state.currentSentenceIndex >= 0 && state.currentSentenceIndex < state.sentences.length) {
    const sentence = state.sentences[state.currentSentenceIndex];
    dom.ttsCurrentText.textContent = sentence.text;
    dom.ttsStatusText.textContent = `Reading ${state.currentSentenceIndex + 1}/${state.sentences.length}`;
  }
}

// ==================== HISTORY & BOOKMARKS ====================
function addToHistory(item) {
  // Remove duplicate
  state.history = state.history.filter(h => h.url !== item.url);
  state.history.unshift(item);
  // Keep max 100
  if (state.history.length > 100) state.history = state.history.slice(0, 100);
  localStorage.setItem('audify_history', JSON.stringify(state.history));
  renderSidebar();
}

function toggleBookmark() {
  if (!state.currentUrl) {
    showToast('No page loaded to bookmark', 'warning');
    return;
  }

  const exists = state.bookmarks.find(b => b.url === state.currentUrl);
  if (exists) {
    state.bookmarks = state.bookmarks.filter(b => b.url !== state.currentUrl);
    showToast('Bookmark removed', 'info');
  } else {
    state.bookmarks.unshift({
      url: state.currentUrl,
      title: dom.readerTitle.textContent || state.currentUrl,
      time: new Date().toISOString(),
    });
    showToast('Page bookmarked!', 'success');
  }

  localStorage.setItem('audify_bookmarks', JSON.stringify(state.bookmarks));
  updateBookmarkButton();
  renderSidebar();
}

function updateBookmarkButton() {
  const isBookmarked = state.bookmarks.some(b => b.url === state.currentUrl);
  dom.btnBookmark.querySelector('.material-icons-round').textContent =
    isBookmarked ? 'bookmark' : 'bookmark_border';
}

function clearHistory() {
  state.history = [];
  localStorage.setItem('audify_history', JSON.stringify(state.history));
  renderSidebar();
  showToast('History cleared', 'info');
}

function exportBookmarks() {
  if (state.bookmarks.length === 0) {
    showToast('No bookmarks to export', 'warning');
    return;
  }

  let html = '<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Audify Bookmarks</TITLE>\n<H1>Audify Bookmarks</H1>\n<DL><p>\n';
  state.bookmarks.forEach(b => {
    html += `  <DT><A HREF="${escapeHtml(b.url)}">${escapeHtml(b.title)}</A>\n`;
  });
  html += '</DL><p>';

  const blob = new Blob([html], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'audify_bookmarks.html';
  a.click();
  showToast('Bookmarks exported!', 'success');
}

// ==================== SIDEBAR RENDERING ====================
function renderSidebar() {
  renderHistoryPanel();
  renderBookmarksPanel();
}

function renderHistoryPanel() {
  const filter = dom.sidebarSearchInput.value.toLowerCase();
  const items = state.history.filter(h =>
    !filter || h.title.toLowerCase().includes(filter) || h.url.toLowerCase().includes(filter)
  );

  if (items.length === 0) {
    dom.panelHistory.innerHTML = `
      <div class="sidebar-empty">
        <span class="material-icons-round">explore</span>
        <p>${filter ? 'No matching history items' : 'Start browsing to build your history'}</p>
      </div>
    `;
    return;
  }

  dom.panelHistory.innerHTML = items.map((h, i) => `
    <div class="sidebar-item" data-url="${escapeHtml(h.url)}">
      <span class="material-icons-round">schedule</span>
      <div class="sidebar-item-text">
        <div class="sidebar-item-title">${escapeHtml(h.title)}</div>
        <div class="sidebar-item-url">${escapeHtml(h.url)}</div>
        <div class="sidebar-item-time">${formatTime(h.time)}</div>
      </div>
      <button class="sidebar-item-delete" data-index="${i}" title="Remove">
        <span class="material-icons-round">close</span>
      </button>
    </div>
  `).join('');

  // Event listeners
  dom.panelHistory.querySelectorAll('.sidebar-item').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.sidebar-item-delete')) return;
      loadPage(el.dataset.url);
    });
  });

  dom.panelHistory.querySelectorAll('.sidebar-item-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      state.history.splice(idx, 1);
      localStorage.setItem('audify_history', JSON.stringify(state.history));
      renderHistoryPanel();
    });
  });
}

function renderBookmarksPanel() {
  const filter = dom.sidebarSearchInput.value.toLowerCase();
  const items = state.bookmarks.filter(b =>
    !filter || b.title.toLowerCase().includes(filter) || b.url.toLowerCase().includes(filter)
  );

  if (items.length === 0) {
    dom.panelBookmarks.innerHTML = `
      <div class="sidebar-empty">
        <span class="material-icons-round">bookmark_border</span>
        <p>${filter ? 'No matching bookmarks' : 'No bookmarks yet'}</p>
      </div>
    `;
    return;
  }

  dom.panelBookmarks.innerHTML = items.map((b, i) => `
    <div class="sidebar-item" data-url="${escapeHtml(b.url)}">
      <span class="material-icons-round">bookmark</span>
      <div class="sidebar-item-text">
        <div class="sidebar-item-title">${escapeHtml(b.title)}</div>
        <div class="sidebar-item-url">${escapeHtml(b.url)}</div>
      </div>
      <button class="sidebar-item-delete" data-index="${i}" title="Remove">
        <span class="material-icons-round">close</span>
      </button>
    </div>
  `).join('');

  dom.panelBookmarks.querySelectorAll('.sidebar-item').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.sidebar-item-delete')) return;
      loadPage(el.dataset.url);
    });
  });

  dom.panelBookmarks.querySelectorAll('.sidebar-item-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = parseInt(btn.dataset.index);
      state.bookmarks.splice(idx, 1);
      localStorage.setItem('audify_bookmarks', JSON.stringify(state.bookmarks));
      renderBookmarksPanel();
      updateBookmarkButton();
    });
  });
}

function renderLinksPanel() {
  if (state.currentLinks.length === 0) {
    dom.panelLinks.innerHTML = `
      <div class="sidebar-empty">
        <span class="material-icons-round">link_off</span>
        <p>No links found on this page</p>
      </div>
    `;
    return;
  }

  dom.panelLinks.innerHTML = state.currentLinks.map(l => `
    <div class="sidebar-item" data-url="${escapeHtml(l.href)}">
      <span class="material-icons-round">link</span>
      <div class="sidebar-item-text">
        <div class="sidebar-item-title">${escapeHtml(l.text)}</div>
        <div class="sidebar-item-url">${escapeHtml(l.href)}</div>
      </div>
    </div>
  `).join('');

  dom.panelLinks.querySelectorAll('.sidebar-item').forEach(el => {
    el.addEventListener('click', () => loadPage(el.dataset.url));
  });
}

// ==================== UI HELPERS ====================
function showScreen(screen) {
  dom.welcomeScreen.style.display = screen === 'welcome' ? '' : 'none';
  dom.searchResults.style.display = screen === 'search' ? '' : 'none';
  dom.errorScreen.style.display = screen === 'error' ? '' : 'none';

  // View mode bar and website/reader views
  const isPageView = screen === 'website' || screen === 'reader';
  dom.viewModeBar.style.display = isPageView ? '' : 'none';
  dom.websiteView.style.display = screen === 'website' ? '' : 'none';
  dom.readerView.style.display = screen === 'reader' ? '' : 'none';

  // Toggle website-mode class on reader-wrapper
  dom.readerWrapper.classList.toggle('website-mode', screen === 'website');

  // Hide views when going to welcome/search/error
  if (!isPageView) {
    dom.readerWrapper.classList.remove('website-mode');
  }
}

function showError(message) {
  showScreen('error');
  dom.errorMessage.textContent = message;
}

function setLoading(loading) {
  state.isLoading = loading;
  dom.urlLoading.classList.toggle('active', loading);
}

function showToast(message, type = 'info') {
  const icons = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info',
  };

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="material-icons-round">${icons[type]}</span>
    <span>${message}</span>
  `;

  dom.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function formatTime(isoStr) {
  const date = new Date(isoStr);
  const now = new Date();
  const diff = now - date;

  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return date.toLocaleDateString();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ==================== READING PROGRESS ON SCROLL ====================
function updateScrollProgress() {
  if (!dom.readerView.style.display || dom.readerView.style.display === 'none') return;

  const el = dom.readerWrapper;
  const scrollTop = el.scrollTop;
  const scrollHeight = el.scrollHeight - el.clientHeight;
  if (scrollHeight <= 0) return;

  const progress = (scrollTop / scrollHeight) * 100;
  // Only update if not reading (TTS progress takes priority)
  if (!state.isPlaying) {
    dom.readerProgressFill.style.width = `${progress}%`;
  }
}

// ==================== EVENT LISTENERS ====================
function initEventListeners() {
  // Navigation
  dom.urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      navigate(dom.urlInput.value);
      dom.urlInput.blur();
    }
  });
  dom.btnGo.addEventListener('click', () => navigate(dom.urlInput.value));
  dom.btnBack.addEventListener('click', goBack);
  dom.btnForward.addEventListener('click', goForward);
  dom.btnRefresh.addEventListener('click', () => {
    if (state.currentUrl) loadPage(state.currentUrl);
  });
  dom.btnHome.addEventListener('click', () => {
    stopReading();
    showScreen('welcome');
    dom.urlInput.value = '';
    document.title = 'Audify — Read the Web, Out Loud';
    // Reset website view
    dom.websiteIframe.src = 'about:blank';
    state.readerDataReady = false;
    state.readerData = null;
    state.currentUrl = null;
  });
  dom.btnRetry.addEventListener('click', () => {
    if (state.currentUrl) loadPage(state.currentUrl);
  });

  // PDF Upload
  dom.btnUploadPdf.addEventListener('click', () => dom.pdfFileInput.click());
  dom.btnPdfBrowse.addEventListener('click', (e) => {
    e.stopPropagation();
    dom.pdfFileInput.click();
  });
  dom.pdfUploadArea.addEventListener('click', () => dom.pdfFileInput.click());
  dom.pdfFileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) uploadDocument(e.target.files[0]);
    e.target.value = '';
  });

  // Drag & drop on the upload area
  dom.pdfUploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    dom.pdfUploadArea.classList.add('drag-over');
  });
  dom.pdfUploadArea.addEventListener('dragleave', () => {
    dom.pdfUploadArea.classList.remove('drag-over');
  });
  dom.pdfUploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    dom.pdfUploadArea.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.epub'))) {
      uploadDocument(file);
    } else {
      showToast('Please drop a PDF or EPUB file', 'warning');
    }
  });

  // Quick links
  $$('.quick-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const url = btn.dataset.url;
      dom.urlInput.value = url;
      loadPage(url);
    });
  });

  // Next page
  dom.btnNextPage.addEventListener('click', () => {
    if (state.currentNextPage) loadPage(state.currentNextPage);
  });

  // Sidebar
  dom.btnSidebarToggle.addEventListener('click', () => {
    state.sidebarOpen = !state.sidebarOpen;
    dom.sidebar.classList.toggle('collapsed', !state.sidebarOpen);
    localStorage.setItem('audify_sidebar', state.sidebarOpen);
  });

  // Sidebar tabs
  $$('.sidebar-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.sidebar-tab').forEach(t => t.classList.remove('active'));
      $$('.sidebar-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      $(`#panel-${tab.dataset.tab}`).classList.add('active');
    });
  });

  dom.sidebarSearchInput.addEventListener('input', () => renderSidebar());
  dom.btnClearHistory.addEventListener('click', clearHistory);
  dom.btnExportBookmarks.addEventListener('click', exportBookmarks);

  // Bookmarks
  dom.btnBookmark.addEventListener('click', toggleBookmark);

  // View Mode Tabs
  dom.tabWebsite.addEventListener('click', () => switchViewMode('website'));
  dom.tabReader.addEventListener('click', () => {
    if (state.readerDataReady) {
      switchViewMode('reader');
    } else {
      importTextFromIframe();
    }
  });

  // Import Text button
  dom.btnImportText.addEventListener('click', () => {
    if (state.readerDataReady) {
      switchViewMode('reader');
      showToast('Switched to reader view', 'success');
    } else {
      importTextFromIframe();
    }
  });

  // Open in New Tab
  dom.btnOpenNewTab.addEventListener('click', () => {
    if (state.currentUrl) {
      window.open(state.currentUrl, '_blank');
    }
  });

  // Listen for messages from the proxy iframe
  window.addEventListener('message', handleIframeMessage);

  // TTS Controls
  dom.btnPlay.addEventListener('click', togglePlayPause);
  dom.btnStop.addEventListener('click', stopReading);
  dom.btnPrevSentence.addEventListener('click', skipBackward);
  dom.btnNextSentence.addEventListener('click', skipForward);

  // TTS Toggles
  dom.btnAutoScroll.addEventListener('click', () => {
    state.autoScroll = !state.autoScroll;
    dom.btnAutoScroll.classList.toggle('active', state.autoScroll);
    dom.settingAutoScroll.checked = state.autoScroll;
    localStorage.setItem('audify_autoScroll', state.autoScroll);
    showToast(`Auto-scroll ${state.autoScroll ? 'enabled' : 'disabled'}`, 'info');
  });

  dom.btnHighlight.addEventListener('click', () => {
    state.highlight = !state.highlight;
    dom.btnHighlight.classList.toggle('active', state.highlight);
    localStorage.setItem('audify_highlight', state.highlight);
    showToast(`Highlighting ${state.highlight ? 'enabled' : 'disabled'}`, 'info');
  });

  dom.btnAutoNext.addEventListener('click', () => {
    state.autoNext = !state.autoNext;
    dom.btnAutoNext.classList.toggle('active', state.autoNext);
    dom.settingAutoNext.checked = state.autoNext;
    localStorage.setItem('audify_autoNext', state.autoNext);
    showToast(`Auto next page ${state.autoNext ? 'enabled' : 'disabled'}`, 'info');
  });

  // Voice Panel
  dom.btnVoicePanel.addEventListener('click', () => {
    state.voicePanelOpen = !state.voicePanelOpen;
    dom.voicePanel.classList.toggle('open', state.voicePanelOpen);
  });
  dom.voicePanelClose.addEventListener('click', () => {
    state.voicePanelOpen = false;
    dom.voicePanel.classList.remove('open');
  });

  // Voice Selection
  dom.voiceSelect.addEventListener('change', () => {
    if (state.ttsEngine === 'cloud') {
      state.selectedCloudVoice = dom.voiceSelect.value;
      localStorage.setItem('audify_cloudVoice', state.selectedCloudVoice);
    } else if (state.ttsEngine === 'ai') {
      state.selectedAiVoice = dom.voiceSelect.value;
      localStorage.setItem('audify_aiVoice', state.selectedAiVoice);
    } else {
      state.selectedVoiceURI = dom.voiceSelect.value;
      localStorage.setItem('audify_voice', state.selectedVoiceURI);
    }
  });

  dom.voiceFilterInput.addEventListener('input', () => {
    if (state.ttsEngine === 'cloud') {
      populateCloudVoiceList(dom.voiceFilterInput.value);
    } else if (state.ttsEngine === 'ai') {
      populateAiVoiceList(dom.voiceFilterInput.value);
    } else {
      populateVoiceList(dom.voiceFilterInput.value);
    }
  });

  dom.btnVoicePreview.addEventListener('click', async () => {
    const previewText = 'Hello! This is how I sound when reading text for you. How do you like my voice?';

    if (state.ttsEngine === 'cloud' || state.ttsEngine === 'ai') {
      try {
        showToast('Generating preview...', 'info');
        const isCloud = state.ttsEngine === 'cloud';
        const endpoint = isCloud ? '/api/tts/speak' : '/api/tts/kokoro-speak';
        const body = isCloud
          ? { text: previewText, voice: state.selectedCloudVoice, rate: state.speed, pitch: state.pitch }
          : { text: previewText, voice: state.selectedAiVoice, speed: state.speed };

        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        
        if (!resp.ok) throw new Error('Preview request failed');
        
        const blob = await resp.blob();
        const audio = new Audio(URL.createObjectURL(blob));
        audio.volume = state.volume;
        audio.play();
        audio.onended = () => URL.revokeObjectURL(audio.src);
      } catch (err) {
        showToast('Preview failed: ' + err.message, 'error');
      }
    } else {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(previewText);
      const voice = getSelectedVoice();
      if (voice) u.voice = voice;
      u.rate = state.speed;
      u.pitch = state.pitch;
      u.volume = state.volume;
      speechSynthesis.speak(u);
    }
  });

  // TTS Engine Toggle
  dom.engineBrowser.addEventListener('click', () => switchTTSEngine('browser'));
  dom.engineCloud.addEventListener('click', () => switchTTSEngine('cloud'));
  dom.engineAi.addEventListener('click', () => switchTTSEngine('ai'));

  // Speed Slider
  dom.speedSlider.addEventListener('input', () => {
    state.speed = parseFloat(dom.speedSlider.value);
    dom.speedValue.textContent = `${state.speed.toFixed(2)}x`;
    localStorage.setItem('audify_speed', state.speed);
    $$('.speed-preset').forEach(b => {
      b.classList.toggle('active', parseFloat(b.dataset.speed) === state.speed);
    });
  });

  // Speed Presets
  $$('.speed-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      state.speed = parseFloat(btn.dataset.speed);
      dom.speedSlider.value = state.speed;
      dom.speedValue.textContent = `${state.speed.toFixed(2)}x`;
      localStorage.setItem('audify_speed', state.speed);
      $$('.speed-preset').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Pitch Slider
  dom.pitchSlider.addEventListener('input', () => {
    state.pitch = parseFloat(dom.pitchSlider.value);
    dom.pitchValue.textContent = state.pitch.toFixed(1);
    localStorage.setItem('audify_pitch', state.pitch);
  });

  // Volume Slider
  dom.volumeSlider.addEventListener('input', () => {
    state.volume = parseFloat(dom.volumeSlider.value);
    dom.volumeValue.textContent = `${Math.round(state.volume * 100)}%`;
    localStorage.setItem('audify_volume', state.volume);
    updateVolumeIcon();
  });

  // Pause Slider
  dom.pauseSlider.addEventListener('input', () => {
    state.pauseBetween = parseInt(dom.pauseSlider.value);
    dom.pauseValue.textContent = `${state.pauseBetween}ms`;
    localStorage.setItem('audify_pause', state.pauseBetween);
  });

  // Chunk Options
  $$('.chunk-option').forEach(btn => {
    btn.addEventListener('click', () => {
      state.chunkMode = btn.dataset.chunk;
      $$('.chunk-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      localStorage.setItem('audify_chunk', state.chunkMode);
    });
  });

  // TTS Progress click
  $('#tts-progress').addEventListener('click', (e) => {
    if (state.sentences.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newIndex = Math.floor(percent * state.sentences.length);
    state.currentSentenceIndex = Math.max(0, Math.min(newIndex, state.sentences.length - 1));
    highlightSentence(state.currentSentenceIndex);
    updateTTSDisplay();
    if (state.isPlaying && !state.isPaused) {
      speechSynthesis.cancel();
      speakCurrentSentence();
    }
  });

  // Settings
  dom.btnSettings.addEventListener('click', () => {
    state.settingsOpen = true;
    dom.settingsOverlay.classList.add('open');
  });
  dom.settingsClose.addEventListener('click', closeSettings);
  dom.settingsOverlay.addEventListener('click', (e) => {
    if (e.target === dom.settingsOverlay) closeSettings();
  });

  // Theme
  $$('.theme-option').forEach(btn => {
    btn.addEventListener('click', () => {
      state.theme = btn.dataset.theme;
      localStorage.setItem('audify_theme', state.theme);
      applyTheme();
    });
  });

  // Accent
  $$('.accent-option').forEach(btn => {
    btn.addEventListener('click', () => {
      state.accent = btn.dataset.accent;
      localStorage.setItem('audify_accent', state.accent);
      applyAccent();
    });
  });

  // Highlight Color
  $$('.highlight-color').forEach(btn => {
    btn.addEventListener('click', () => {
      state.highlightColor = btn.dataset.color;
      localStorage.setItem('audify_highlightColor', state.highlightColor);
      $$('.highlight-color').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      dom.app.setAttribute('data-highlight-color', state.highlightColor);
    });
  });

  // Highlight Style
  dom.settingHighlightStyle.addEventListener('change', () => {
    state.highlightStyle = dom.settingHighlightStyle.value;
    localStorage.setItem('audify_highlightStyle', state.highlightStyle);
    $$('.tts-sentence').forEach(el => {
      el.setAttribute('data-highlight-style', state.highlightStyle);
    });
  });

  // Font
  dom.settingFont.addEventListener('change', () => {
    state.font = dom.settingFont.value;
    localStorage.setItem('audify_font', state.font);
    applyReaderStyles();
  });

  // Font Size
  dom.settingFontSize.addEventListener('input', () => {
    state.fontSize = parseInt(dom.settingFontSize.value);
    dom.fontSizeVal.textContent = `${state.fontSize}px`;
    localStorage.setItem('audify_fontSize', state.fontSize);
    applyReaderStyles();
  });

  // Line Height
  dom.settingLineHeight.addEventListener('input', () => {
    state.lineHeight = parseFloat(dom.settingLineHeight.value);
    dom.lineHeightVal.textContent = state.lineHeight.toFixed(1);
    localStorage.setItem('audify_lineHeight', state.lineHeight);
    applyReaderStyles();
  });

  // Content Width
  dom.settingContentWidth.addEventListener('input', () => {
    state.contentWidth = parseInt(dom.settingContentWidth.value);
    dom.contentWidthVal.textContent = `${state.contentWidth}px`;
    localStorage.setItem('audify_contentWidth', state.contentWidth);
    applyReaderStyles();
  });

  // Letter Spacing
  dom.settingLetterSpacing.addEventListener('input', () => {
    state.letterSpacing = parseFloat(dom.settingLetterSpacing.value);
    dom.letterSpacingVal.textContent = `${state.letterSpacing.toFixed(1)}px`;
    localStorage.setItem('audify_letterSpacing', state.letterSpacing);
    applyReaderStyles();
  });

  // Word Spacing
  dom.settingWordSpacing.addEventListener('input', () => {
    state.wordSpacing = parseFloat(dom.settingWordSpacing.value);
    dom.wordSpacingVal.textContent = `${state.wordSpacing.toFixed(1)}px`;
    localStorage.setItem('audify_wordSpacing', state.wordSpacing);
    applyReaderStyles();
  });

  // Setting toggles
  dom.settingAutoScroll.addEventListener('change', () => {
    state.autoScroll = dom.settingAutoScroll.checked;
    dom.btnAutoScroll.classList.toggle('active', state.autoScroll);
    localStorage.setItem('audify_autoScroll', state.autoScroll);
  });

  dom.settingAutoNext.addEventListener('change', () => {
    state.autoNext = dom.settingAutoNext.checked;
    dom.btnAutoNext.classList.toggle('active', state.autoNext);
    localStorage.setItem('audify_autoNext', state.autoNext);
  });

  dom.settingDimUnread.addEventListener('change', () => {
    state.dimUnread = dom.settingDimUnread.checked;
    dom.readerArticle.classList.toggle('dim-mode', state.dimUnread);
    localStorage.setItem('audify_dimUnread', state.dimUnread);
  });

  dom.settingFocusMode.addEventListener('change', () => {
    state.focusMode = dom.settingFocusMode.checked;
    dom.readerArticle.classList.toggle('focus-mode', state.focusMode);
    localStorage.setItem('audify_focusMode', state.focusMode);
  });

  // Scroll progress
  dom.readerWrapper.addEventListener('scroll', updateScrollProgress);

  // Keyboard Shortcuts
  document.addEventListener('keydown', handleKeyboard);

  // Close voice panel on outside click
  document.addEventListener('click', (e) => {
    if (state.voicePanelOpen &&
      !dom.voicePanel.contains(e.target) &&
      !dom.btnVoicePanel.contains(e.target)) {
      state.voicePanelOpen = false;
      dom.voicePanel.classList.remove('open');
    }
  });
}

function closeSettings() {
  state.settingsOpen = false;
  dom.settingsOverlay.classList.remove('open');
}

function handleKeyboard(e) {
  // Don't handle if typing in input
  const tag = e.target.tagName.toLowerCase();
  const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';

  // Global shortcuts that work even in inputs
  if (e.ctrlKey || e.metaKey) {
    switch (e.key) {
      case 'l':
        e.preventDefault();
        dom.urlInput.focus();
        dom.urlInput.select();
        return;
      case 'd':
        e.preventDefault();
        toggleBookmark();
        return;
      case 'b':
        e.preventDefault();
        state.sidebarOpen = !state.sidebarOpen;
        dom.sidebar.classList.toggle('collapsed', !state.sidebarOpen);
        localStorage.setItem('audify_sidebar', state.sidebarOpen);
        return;
      case ',':
        e.preventDefault();
        if (state.settingsOpen) closeSettings();
        else {
          state.settingsOpen = true;
          dom.settingsOverlay.classList.add('open');
        }
        return;
    }
  }

  if (e.altKey) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goBack(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); goForward(); return; }
  }

  if (e.key === 'F5') {
    e.preventDefault();
    if (state.currentUrl) loadPage(state.currentUrl);
    return;
  }

  if (e.key === 'Escape') {
    if (state.settingsOpen) { closeSettings(); return; }
    if (state.voicePanelOpen) {
      state.voicePanelOpen = false;
      dom.voicePanel.classList.remove('open');
      return;
    }
    stopReading();
    return;
  }

  if (isInput) return;

  // Non-input shortcuts
  switch (e.key) {
    case ' ':
      e.preventDefault();
      togglePlayPause();
      break;
    case 'ArrowLeft':
      e.preventDefault();
      skipBackward();
      break;
    case 'ArrowRight':
      e.preventDefault();
      skipForward();
      break;
    case 'ArrowUp':
      e.preventDefault();
      state.speed = Math.min(4, state.speed + 0.1);
      dom.speedSlider.value = state.speed;
      dom.speedValue.textContent = `${state.speed.toFixed(2)}x`;
      localStorage.setItem('audify_speed', state.speed);
      showToast(`Speed: ${state.speed.toFixed(1)}x`, 'info');
      break;
    case 'ArrowDown':
      e.preventDefault();
      state.speed = Math.max(0.25, state.speed - 0.1);
      dom.speedSlider.value = state.speed;
      dom.speedValue.textContent = `${state.speed.toFixed(2)}x`;
      localStorage.setItem('audify_speed', state.speed);
      showToast(`Speed: ${state.speed.toFixed(1)}x`, 'info');
      break;
    case 'm':
      state.volume = state.volume > 0 ? 0 : 1;
      dom.volumeSlider.value = state.volume;
      dom.volumeValue.textContent = `${Math.round(state.volume * 100)}%`;
      localStorage.setItem('audify_volume', state.volume);
      updateVolumeIcon();
      showToast(state.volume > 0 ? 'Unmuted' : 'Muted', 'info');
      break;
  }
}

// ==================== BOOT ====================
document.addEventListener('DOMContentLoaded', init);
