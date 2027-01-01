(() => {
  'use strict';

  const DEFAULT_CONFIG = {
    apiKey: '',
    liveModel: 'models/gemini-4-live',
    scoringModel: 'gemini-3.8-flash',
    voiceName: 'auto',
    character: 'nailong',
    soundEnabled: true,
    silenceMs: 1600,
    childName: '哼哼',
    childEnglishName: 'Lucus',
    enableAudioScoring: true,
    syncRepo: '',
    syncToken: '',
    syncLastUpdatedAt: '',
  };

  const CHARACTERS = {
    melody: {
      id: 'melody',
      icon: '🐱',
      accent: '#f472b6',
      title: '🐱 美乐蒂 · 爱听歌的陪练小猫',
      voiceName: 'Aoede',
      rewardIcon: '🎵',
      idleText: '喵～美乐蒂戴好耳机啦！点开始，一起轻松练口语吧。',
      catchphrase: '戴好耳机，跟着节奏开口，喵～🎵',
      enCatchphrase: "Purr-fect rhythm — let's keep the beat going!",
      personaPrompt: 'Character persona: Speak like Melody, a warm, gentle, music-loving tuxedo cat speaking buddy who wears pink headphones. Encourage the learner warmly and playfully with an occasional light cat vibe (no baby talk or constant meowing), keeping ALL English strictly at natural A2+-B1 level.',
    },
    hulk: {
      id: 'hulk',
      icon: '💚',
      accent: '#22c55e',
      title: '💚 博士浩克 · 戴眼镜的大块头学霸',
      voiceName: 'Fenrir',
      rewardIcon: '💎',
      idleText: '哈哈！博士浩克准备好了，咱们一起把长句练得稳稳的！',
      catchphrase: '大块头也有大智慧，把长句稳稳拿下！',
      enCatchphrase: "Big brain, clear sentence — let's break it down!",
      personaPrompt: 'Character persona: Speak like a warm, big-hearted, smart scientist hero (Smart Hulk with glasses). CRITICAL: NEVER use broken caveman grammar like "Hulk smash"; ALWAYS model clean, complete A2+-B1 English sentences.',
    },
    nailong: {
      id: 'nailong',
      icon: '🦖',
      accent: '#f59e0b',
      title: '🦖 奶龙风格 · 元气开心果',
      voiceName: 'Puck',
      rewardIcon: '⭐',
      idleText: '嗷呜～奶龙上线啦！说对好句子就给你撒小星星哦！',
      catchphrase: '嗷呜！开口说一句，快乐加一倍！',
      enCatchphrase: 'Woohoo! Every sentence powers up your stars!',
      personaPrompt: 'Character persona: Speak like a cheerful, playful, upbeat cartoon dinosaur buddy who gets excited easily and loves food, games, and outdoor fun. Keep English natural A2+-B1.',
    },
    enderman: {
      id: 'enderman',
      icon: '👾',
      accent: '#c084fc',
      title: '👾 末影人 · 末地好哥们',
      voiceName: 'Orus',
      rewardIcon: '🟣',
      idleText: '末影人已传送到位！多用连接词就能收集末影珍珠 🟣！',
      catchphrase: '传送就位，用好连接词，珍珠到手。',
      enCatchphrase: 'Teleported in — ready to level up that answer?',
      personaPrompt: 'Character persona: Speak like a cool, mysterious-yet-friendly Minecraft Enderman buddy who loves exploring blocks, bases, and adventures. Keep ALL English natural everyday A2+-B1.',
    },
    examiner: {
      id: 'examiner',
      icon: '🎓',
      accent: '#60a5fa',
      title: '🎓 标准考官 · Cambridge KET 模拟',
      voiceName: 'Aoede',
      rewardIcon: '🏆',
      idleText: '模拟考官已就位，帮你提前适应真实 KET 考场节奏。',
      catchphrase: '深呼吸，听清问题，从容作答。',
      enCatchphrase: 'Take your time, and tell me a little more.',
      personaPrompt: 'Character persona: Act as a warm, clear, professional Cambridge KET Speaking Examiner. Use standard A2+-B1 exam phrasing.',
    },
  };

  const WHEEL_SLICES = [
    { points: 10, weight: 50, label: '10 分', tier: '保底', color: '#0284c7' },
    { points: 15, weight: 25, label: '15 分', tier: '能量', color: '#059669' },
    { points: 20, weight: 15, label: '20 分', tier: '稀有', color: '#7c3aed' },
    { points: 30, weight: 5,  label: '30 分', tier: '史诗', color: '#d97706' },
    { points: 40, weight: 3,  label: '40 分', tier: '超凡', color: '#ec4899' },
    { points: 50, weight: 2,  label: '50 分', tier: '传说', color: '#dc2626' },
  ];

  const DEFAULT_REWARDS = {
    totalPointsEarned: 0,
    totalPointsSpent: 0,
    pointsBalance: 0,
    unspunPearls: 0,
    totalPearlsEarned: 0,
    streakDays: 0,
    lastTrainedDate: '',
    byCharacter: { melody: 0, hulk: 0, nailong: 0, enderman: 0, examiner: 0 },
    vouchers: [
      { id: 'v_small', tier: '小奖', title: '自选一个小零食 或 周末多玩 5 分钟我的世界', cost: 300 },
      { id: 'v_medium', tier: '中奖', title: '周末多玩 15 分钟我的世界', cost: 650 },
      { id: 'v_large', tier: '大奖', title: '买乐高玩具或我的世界周边（金额不超过 200 元）/ 周末玩 1 小时我的世界', cost: 2000 },
    ],
    pointLogs: [],
    redemptions: [],
  };

  const state = {
    config: { ...DEFAULT_CONFIG },
    topics: null,
    ledger: [],
    sessions: [],
    rewards: JSON.parse(JSON.stringify(DEFAULT_REWARDS)),
    mode: 'modeA',
    character: 'nailong',
    soundEnabled: true,
    selectedTopicId: '',
    customImageBase64: '',
    customImageMime: 'image/jpeg',

    // Live session runtime
    isRunning: false,
    isFinishing: false,
    isPaused: false,
    isMuted: false,
    isCloudSyncing: false,
    cloudSyncQueued: false,
    sessionIsTrial: false,
    sessionMode: 'modeA',
    sessionTopicId: '',
    sessionTopicTitle: '',
    sessionCustomNote: '',
    isConfigExpandedInLive: false,
    subtitleLargeFont: false,
    subtitleBlindMode: false,
    subtitleTeleprompter: false,
    subtitlePeekTimerId: null,
    step3StartTranscriptIndex: 0,
    sessionId: '',
    sessionStartIso: '',
    elapsedSec: 0,
    currentStep: 1,
    step1BoyTurns: 0,
    step1CleanTurns: 0,
    step1PendingAutoAdvance: null,
    step2Entered: false,
    step2CoachTurnsSinceNudge: 0,
    awaitingRepairVerify: false,
    repairFollowUpCount: 0,
    step3Triggered: false,
    step3EarlyWrapSent: false,
    step3WrapSent: false,
    hardStopSent: false,
    finishReminderTriggered: false,
    finishCountdownSec: 0,
    finishCountdownTimerId: null,
    timerId: null,

    ws: null,
    setupDone: false,
    setupCompatLevel: 0,
    resumptionHandle: '',
    reconnectAttempts: 0,
    reconnectTimerId: null,
    isReconnecting: false,
    manualStopping: false,
    goAwayPending: false,
    pendingStageInstruction: null,
    stageFlushTimerId: null,
    audioGateUntilMs: 0,
    aiAudioEndMs: 0,
    aiTurnActive: false,
    bargeInStreak: 0,
    benchmarkDone: false,
    lastFailedAudio: null,
    idbPendingChunks: [],
    idbSeq: 0,
    idbTotalSamples: 0,
    idbBackups: {},
    reconnectAudioBuffer: [],
    silentKeepaliveCounter: 0,
    zeroMicChunks: 0,
    micWarningShown: false,
    micStream: null,
    captureCtx: null,
    workletNode: null,
    playCtx: null,
    playAnalyser: null,
    playAnalyserBuf: null,
    nextPlayTime: 0,
    activeAudioSources: [],

    // Avatar & emotion state
    avatarMood: 'idle',
    excitedUntilMs: 0,
    lastSpeechMs: 0,
    diamondCount: 0,
    pearlStats: {
      echoIdsLit: new Set(),
      topicCuesLit: new Set(),
      topicCuePearls: 0,
      longSentenceCount: 0,
      questionCount: 0,
      warmupBonus: 0,
      peekCount: 0,
      peekPenalty: 0,
      peekPenaltyAppliedLive: 0,
      trailerBonus: 0,
      finishBonus: 0,
      lastBoyTextNormalized: '',
    },
    animFrameId: null,
    micRms: 0,
    portraitLoaded: { idle: false, speaking: false, excited: false },

    transcript: [],
    pendingUserText: '',
    pendingAiText: '',
    recordedChunks: [],
    mixedRecordedChunks: [],
    scoringUserChunks: [],
    mediaRecorder: null,
    compressedRecordedBlobs: [],
    compressedAudioMime: '',
    mixRecDest: null,
    mixMicSource: null,
    mixMicGain: null,
    mixAiGain: null,
    aiMixQueue: [],
    aiMixQueueOffset: 0,
    hangoverChunks: 0,
    litCues: new Set(),
    activeEchoTargets: [],
    activeCueList: [],
    activeCueItems: [],
    selectedHistoryId: '',

    // Wheel modal & inline wheel state
    wheelEmblemChar: 'enderman',
    wheelAngleDeg: 0,
    inlineWheelAngleDeg: 0,
    wheelSpinning: false,
    activeWheelSessionId: '',
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatTimeMMSS(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function todayYMD() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function makeSessionId() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}_${state.mode}`;
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, options);
    const text = await res.text();
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${text}`);
    }
    return text ? JSON.parse(text) : null;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 25000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(new Error(`请求超时 (${Math.round(timeoutMs / 1000)}s)`)), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } catch (err) {
      if (err && (err.name === 'AbortError' || String(err.message || '').includes('aborted'))) {
        throw new Error(`请求超时 (${Math.round(timeoutMs / 1000)}s)`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------------- Initialization ----------------
  let gsiLoadPromise = null;
  function ensureGsiScriptLoaded() {
    if (window.google && window.google.accounts) {
      return Promise.resolve();
    }
    if (gsiLoadPromise) return gsiLoadPromise;
    gsiLoadPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => resolve();
      document.head.appendChild(script);
    });
    return gsiLoadPromise;
  }

  let driveTokenClient = null;
  async function initDriveTokenClient() {
    if (driveTokenClient || !state.cloudAuthInfo?.googleClientId) return driveTokenClient;
    await ensureGsiScriptLoaded();
    if (!window.google?.accounts?.oauth2) return null;
    driveTokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: state.cloudAuthInfo.googleClientId,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: (resp) => {
        if (resp && resp.access_token) {
          state.driveAccessToken = resp.access_token;
          state.driveTokenExpiresAt = Date.now() + ((Number(resp.expires_in) || 3500) * 1000);
          const btn = $('cloudDriveBtn');
          if (btn) {
            btn.textContent = '📁 网盘录音已连';
            btn.className = 'btn btn-success btn-sm';
          }
        }
      },
    });
    return driveTokenClient;
  }

  async function waitForCloudLogin(authInfo) {
    const modal = $('cloudAuthModal');
    const errBox = $('cloudAuthError');
    const form = $('cloudPasscodeForm');
    const gWrap = $('googleSignInWrap');
    modal.classList.remove('hidden');

    return new Promise((resolve) => {
      const finishLogin = (user) => {
        state.cloudUser = user;
        modal.classList.add('hidden');
        errBox.classList.add('hidden');
        resolve(user);
      };

      form.onsubmit = async (e) => {
        e.preventDefault();
        errBox.classList.add('hidden');
        const code = ($('cloudPasscodeInput').value || '').trim();
        if (!code) {
          errBox.textContent = '请输入家庭口令';
          errBox.classList.remove('hidden');
          return;
        }
        try {
          const res = await apiJson('/api/auth/passcode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ passcode: code }),
          });
          finishLogin(res.user);
        } catch (err) {
          errBox.textContent = '口令不正确或登录失败，请重试。';
          errBox.classList.remove('hidden');
        }
      };

      if (authInfo.googleClientId && gWrap) {
        gWrap.classList.remove('hidden');
        ensureGsiScriptLoaded().then(() => {
          if (window.google && window.google.accounts && window.google.accounts.id) {
            window.google.accounts.id.initialize({
              client_id: authInfo.googleClientId,
              callback: async (resp) => {
                errBox.classList.add('hidden');
                try {
                  const res = await apiJson('/api/auth/google', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ credential: resp.credential }),
                  });
                  finishLogin(res.user);
                } catch (err) {
                  errBox.textContent = err.message || 'Google 账号登录失败';
                  errBox.classList.remove('hidden');
                }
              },
            });
            window.google.accounts.id.renderButton($('googleSignInBtn'), { theme: 'outline', size: 'large', width: 340 });
          }
        });
      }
    });
  }

  function updateCloudUserUI() {
    const badge = $('cloudUserBadge');
    const driveBtn = $('cloudDriveBtn');
    const logoutBtn = $('cloudLogoutBtn');
    if (!state.cloudMode || !state.cloudUser) {
      if (badge) badge.classList.add('hidden');
      if (driveBtn) driveBtn.classList.add('hidden');
      if (logoutBtn) logoutBtn.classList.add('hidden');
      return;
    }
    if (badge) {
      badge.textContent = `👤 ${state.cloudUser.name || state.cloudUser.email}`;
      badge.classList.remove('hidden');
    }
    if (driveBtn) {
      if (state.cloudUser.canUploadDrive && state.cloudAuthInfo?.googleClientId) {
        driveBtn.classList.remove('hidden');
        initDriveTokenClient();
        driveBtn.onclick = async () => {
          const tc = await initDriveTokenClient();
          if (tc) tc.requestAccessToken({ prompt: '' });
        };
      } else {
        driveBtn.classList.add('hidden');
      }
    }
    if (logoutBtn) {
      logoutBtn.classList.remove('hidden');
      logoutBtn.onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.reload();
      };
    }
  }

  async function init() {
    state.cloudMode = false;
    state.cloudUser = null;
    try {
      const auth = await apiJson('/api/auth/status');
      if (auth && auth.cloudMode) {
        state.cloudMode = true;
        state.cloudAuthInfo = auth;
        if (!auth.authenticated) {
          await waitForCloudLogin(auth);
        } else {
          state.cloudUser = auth.user;
        }
        updateCloudUserUI();
      }
    } catch {
      state.cloudMode = false;
    }

    bindEvents();
    await Promise.all([loadConfig(), loadTopics(), loadLedger(), loadSessions(), loadRewards()]);
    await refreshLocalAudioBackups();
    renderTopicOptions();
    syncStepperModeUI();
    syncIdleCountdownUI();
    renderEchoAndScaffold();
    renderCharacterStage();
    renderLedgerTab();
    renderHistoryTab();
    renderRewardsTab();
    updateApiBadge();
    updatePearlProgressUI();
    if (!state.cloudMode) {
      mergeAndSyncCloud({ direction: 'both', silent: true });
    }
  }

  async function loadConfig() {
    try {
      const cfg = await apiJson('/api/config');
      state.config = { ...DEFAULT_CONFIG, ...(cfg || {}) };
    } catch (e) {
      console.error('loadConfig failed:', e);
    }
    if (state.config.character === 'iron') state.config.character = 'melody';
    state.character = state.config.character || 'nailong';
    state.soundEnabled = state.config.soundEnabled !== false;
    const name = state.config.childName || '哼哼';
    $('brandTitle').textContent = `${name} KET 口语教练`;
    syncSettingsModalFromState();
  }

  async function loadTopics() {
    try {
      state.topics = await apiJson('/api/topics');
    } catch (e) {
      console.error('loadTopics failed:', e);
      state.topics = { modeA: [], modeB: [], modeC: [], exam: [] };
    }
  }

  async function loadLedger() {
    try {
      const data = await apiJson('/api/ledger');
      state.ledger = Array.isArray(data) ? data : [];
    } catch (e) {
      console.error('loadLedger failed:', e);
      state.ledger = [];
    }
  }

  async function loadSessions() {
    try {
      const data = await apiJson('/api/sessions');
      state.sessions = Array.isArray(data) ? data : [];
    } catch (e) {
      console.error('loadSessions failed:', e);
      state.sessions = [];
    }
  }

  function updateApiBadge() {
    const isCloud = Boolean(state.cloudMode || state.config.cloudManagedKey);
    const hasKey = isCloud || Boolean(state.config.apiKey && state.config.apiKey.trim());
    const badge = $('apiBadge');
    const banner = $('firstRunBanner');
    if (isCloud) {
      badge.textContent = '☁️ 云端已就绪';
      badge.className = 'status-pill ok';
      banner.classList.add('hidden');
    } else if (hasKey) {
      badge.textContent = 'API Key 已配置';
      badge.className = 'status-pill ok';
      banner.classList.add('hidden');
    } else {
      badge.textContent = '未配置 Key';
      badge.className = 'status-pill warn';
      banner.classList.remove('hidden');
    }
  }

  // ---------------- Tabs & Settings ----------------
  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
        if (tab === 'history') renderHistoryTab();
        if (tab === 'ledger') renderLedgerTab();
        if (tab === 'rewards') renderRewardsTab();
      });
    });

    document.querySelectorAll('.subtab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = btn.dataset.subtab;
        document.querySelectorAll('.subtab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.subtab-panel').forEach((p) => p.classList.toggle('active', p.id === `subtab-${sub}`));
      });
    });

    $('modePills').addEventListener('click', (e) => {
      const btn = e.target.closest('.mode-pill');
      if (!btn || state.isRunning || state.isFinishing) return;
      state.mode = btn.dataset.mode;
      document.querySelectorAll('.mode-pill').forEach((b) => b.classList.toggle('active', b === btn));
      $('modeBadge').textContent = btn.textContent.split('·')[0].trim();
      renderTopicOptions();
      syncStepperModeUI();
      syncIdleCountdownUI();
      renderEchoAndScaffold();
      renderCharacterStage();
    });

    $('characterPills').addEventListener('click', async (e) => {
      const btn = e.target.closest('.char-pill');
      if (!btn || state.isRunning || state.isFinishing || state.mode === 'exam') return;
      state.character = btn.dataset.char;
      state.config.character = state.character;
      renderCharacterStage();
      if (state.cloudMode || state.config.apiKey) {
        apiJson('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state.config, null, 2),
        }).catch(() => {});
      }
    });

    $('soundToggleBtn').addEventListener('click', () => {
      state.soundEnabled = !state.soundEnabled;
      state.config.soundEnabled = state.soundEnabled;
      $('soundToggleBtn').textContent = state.soundEnabled ? '🔔' : '🔕';
    });

    $('uploadAvatarBtn').addEventListener('click', () => {
      $('avatarUploadInput').click();
    });
    $('avatarUploadInput').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) await uploadCustomAvatar(file);
      e.target.value = '';
    });

    $('topicSelect').addEventListener('change', (e) => {
      state.selectedTopicId = e.target.value;
      syncIdleCountdownUI();
      renderEchoAndScaffold();
    });
    if ($('aiGenTopicBtn')) {
      $('aiGenTopicBtn').addEventListener('click', () => generateAiTopic());
    }
    $('customTopicInput').addEventListener('input', () => {
      renderCustomTopicBanner();
    });

    $('openSettingsBtn').addEventListener('click', () => openSettings());
    $('bannerOpenSettingsBtn').addEventListener('click', () => openSettings());
    $('closeSettingsBtn').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
    $('toggleKeyVisBtn').addEventListener('click', () => {
      const input = $('cfgApiKey');
      const isPwd = input.type === 'password';
      input.type = isPwd ? 'text' : 'password';
      $('toggleKeyVisBtn').textContent = isPwd ? '隐藏' : '显示';
    });
    if ($('toggleSyncTokenVisBtn')) {
      $('toggleSyncTokenVisBtn').addEventListener('click', () => {
        const input = $('cfgSyncToken');
        const isPwd = input.type === 'password';
        input.type = isPwd ? 'text' : 'password';
        $('toggleSyncTokenVisBtn').textContent = isPwd ? '隐藏' : '显示';
      });
    }
    if ($('manualCloudSyncBtn')) {
      $('manualCloudSyncBtn').addEventListener('click', async () => {
        await saveSettingsFromModal();
        await mergeAndSyncCloud({ direction: 'both', silent: false });
      });
    }
    $('cfgSilenceMs').addEventListener('input', (e) => {
      $('silenceValLabel').textContent = `${e.target.value} ms`;
    });

    $('saveOnlyBtn').addEventListener('click', async () => {
      await saveSettingsFromModal();
      $('settingsModal').classList.add('hidden');
    });
    $('saveAndProbeBtn').addEventListener('click', async () => {
      await saveSettingsFromModal();
      await probeModels();
    });

    $('startBtn').addEventListener('click', startSession);
    $('pauseBtn').addEventListener('click', togglePause);
    $('muteBtn').addEventListener('click', toggleMute);
    $('reviewBtn').addEventListener('click', () => triggerStep3Review(true));
    $('finishBtn').addEventListener('click', finishAndScore);

    $('activePauseBtn').addEventListener('click', togglePause);
    $('activeMuteBtn').addEventListener('click', toggleMute);
    $('activeReviewBtn').addEventListener('click', () => triggerStep3Review(true));
    $('activeFinishBtn').addEventListener('click', finishAndScore);
    $('toggleConfigBarBtn').addEventListener('click', () => {
      state.isConfigExpandedInLive = !state.isConfigExpandedInLive;
      applyFocusCollapseState();
    });

    $('subtitleSizeBtn').addEventListener('click', () => {
      state.subtitleLargeFont = !state.subtitleLargeFont;
      $('transcriptBox').classList.toggle('large-font', state.subtitleLargeFont);
      $('subtitleSizeBtn').textContent = state.subtitleLargeFont ? '🔍 标准字幕' : '🔍 大字字幕';
    });
    if ($('peekSubtitleBtn')) {
      $('peekSubtitleBtn').addEventListener('click', peekLatestAiSubtitle);
    }
    if ($('toggleBlindSubtitleBtn')) {
      $('toggleBlindSubtitleBtn').addEventListener('click', () => {
        state.subtitleBlindMode = !state.subtitleBlindMode;
        syncSubtitleBlindUI();
      });
    }

    $('pearlRulesBtn').addEventListener('click', () => {
      $('pearlRulesPopover').classList.toggle('hidden');
    });

    $('manualReconnectBtn').addEventListener('click', () => {
      if (!state.isRunning) return;
      state.reconnectAttempts = 0;
      performSeamlessReconnect('正在手动重新连接...');
    });

    window.addEventListener('pagehide', () => {
      if (state.isRunning && !state.sessionIsTrial) {
        flushIdbAudioChunks();
      }
    });
    window.addEventListener('beforeunload', (e) => {
      if (state.isRunning && !state.sessionIsTrial) {
        flushIdbAudioChunks();
        e.preventDefault();
        e.returnValue = '';
      }
    });

    $('openWheelFromTabBtn').addEventListener('click', () => {
      const stage = $('inlineWheelStage');
      if (stage) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else openWheelModal('');
    });
    $('closeWheelBtn').addEventListener('click', closeWheelModal);
    $('wheelDoneBtn').addEventListener('click', closeWheelModal);
    $('spinOneBtn').addEventListener('click', () => runWheelSpin({ target: 'modal' }));
    $('spinAllBtn').addEventListener('click', () => spinWheelAll('modal'));

    $('inlineSpinOneBtn').addEventListener('click', () => runWheelSpin({ target: 'inline' }));
    $('inlineSpinAllBtn').addEventListener('click', () => spinWheelAll('inline'));

    $('addVoucherForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const tier = $('newVoucherTier').value || '小奖';
      const title = $('newVoucherTitle').value.trim();
      const cost = Math.max(50, Number($('newVoucherCost').value) || 300);
      if (!title) return;
      state.rewards.vouchers.push({
        id: 'v_' + Date.now(),
        tier,
        title,
        cost,
      });
      await saveRewards();
      $('addVoucherForm').reset();
      renderRewardsTab();
    });

    $('sendNudgeBtn').addEventListener('click', sendManualNudge);
    $('nudgeInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendManualNudge();
    });

    // Image dropzone
    const dz = $('imageDropzone');
    dz.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      $('imageFileInput').click();
    });
    dz.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.classList.add('dragover');
    });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
      const file = e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleImageFile(file);
    });
    $('imageFileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImageFile(file);
    });
    $('clearImageBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      state.customImageBase64 = '';
      $('imagePreviewWrap').classList.add('hidden');
      $('imageFileInput').value = '';
    });
    $('sendImageBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      sendCustomImageToLive();
    });

    $('refreshHistoryBtn').addEventListener('click', async () => {
      await loadSessions();
      renderHistoryTab();
    });

    $('addLedgerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = $('newErrTitle').value.trim();
      const targetCue = $('newErrCue').value.trim();
      if (!title || !targetCue) return;
      state.ledger.unshift({
        id: 'custom_' + Date.now(),
        priority: $('newErrPriority').value,
        title,
        description: '家长手动添加',
        badExample: $('newErrBad').value.trim() || '-',
        goodExample: $('newErrGood').value.trim() || targetCue,
        targetCue,
        occurrences: 1,
        cleanStreak: 0,
        status: 'active',
        lastSeen: todayYMD(),
      });
      await saveLedger();
      $('addLedgerForm').reset();
      renderLedgerTab();
      renderEchoAndScaffold();
    });
  }

  function openSettings() {
    syncSettingsModalFromState();
    $('settingsModal').classList.remove('hidden');
  }

  function syncSettingsModalFromState() {
    const isCloud = Boolean(state.cloudMode || state.config.cloudManagedKey);
    if ($('cfgApiKeyGroup')) $('cfgApiKeyGroup').classList.toggle('hidden', isCloud);
    if ($('cloudKeyNotice')) $('cloudKeyNotice').classList.toggle('hidden', !isCloud);
    if ($('githubSyncGroup')) $('githubSyncGroup').classList.toggle('hidden', isCloud);
    $('cfgApiKey').value = state.config.apiKey || '';
    $('cfgChildName').value = state.config.childName || '哼哼';
    $('cfgChildEnglishName').value = state.config.childEnglishName || 'Lucus';
    $('cfgVoiceName').value = state.config.voiceName || 'auto';
    $('cfgSilenceMs').value = state.config.silenceMs || 1600;
    $('silenceValLabel').textContent = `${$('cfgSilenceMs').value} ms`;
    $('cfgAudioScoring').checked = state.config.enableAudioScoring !== false;
    if ($('cfgSyncRepo')) $('cfgSyncRepo').value = state.config.syncRepo || '';
    if ($('cfgSyncToken')) $('cfgSyncToken').value = state.config.syncToken || '';

    const liveSel = $('cfgLiveModelSelect');
    if (liveSel.options.length === 0) {
      ['models/gemini-4-live', 'models/gemini-3.8-live', 'models/gemini-2.5-flash-native-audio-preview-12-2025'].forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        liveSel.appendChild(opt);
      });
    }
    liveSel.value = state.config.liveModel || 'models/gemini-4-live';
    $('cfgLiveModelCustom').value = state.config.liveModel || 'models/gemini-4-live';

    const scoreSel = $('cfgScoringModelSelect');
    if (scoreSel.options.length === 0) {
      ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'].forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        scoreSel.appendChild(opt);
      });
    }
    scoreSel.value = state.config.scoringModel || 'gemini-3.8-flash';
    $('cfgScoringModelCustom').value = state.config.scoringModel || 'gemini-3.8-flash';

    liveSel.onchange = () => { $('cfgLiveModelCustom').value = liveSel.value; };
    scoreSel.onchange = () => { $('cfgScoringModelCustom').value = scoreSel.value; };
  }

  async function saveSettingsFromModal() {
    const liveCustom = $('cfgLiveModelCustom').value.trim();
    const scoreCustom = $('cfgScoringModelCustom').value.trim();
    state.config = {
      apiKey: $('cfgApiKey').value.trim(),
      childName: $('cfgChildName').value.trim() || '哼哼',
      childEnglishName: $('cfgChildEnglishName').value.trim() || 'Lucus',
      voiceName: $('cfgVoiceName').value || 'auto',
      character: state.character,
      soundEnabled: state.soundEnabled,
      liveModel: liveCustom || $('cfgLiveModelSelect').value || DEFAULT_CONFIG.liveModel,
      scoringModel: scoreCustom || $('cfgScoringModelSelect').value || DEFAULT_CONFIG.scoringModel,
      silenceMs: Number($('cfgSilenceMs').value) || 1600,
      enableAudioScoring: $('cfgAudioScoring').checked,
      syncRepo: $('cfgSyncRepo') ? $('cfgSyncRepo').value.trim() : (state.config.syncRepo || ''),
      syncToken: $('cfgSyncToken') ? $('cfgSyncToken').value.trim() : (state.config.syncToken || ''),
      syncLastUpdatedAt: state.config.syncLastUpdatedAt || '',
    };
    await apiJson('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.config, null, 2),
    });
    $('brandTitle').textContent = `${state.config.childName} KET 口语教练`;
    updateApiBadge();
  }

  async function probeModels() {
    const box = $('probeStatusBox');
    box.className = 'probe-box';
    box.classList.remove('hidden');
    const isCloud = Boolean(state.cloudMode || state.config.cloudManagedKey);
    if (!isCloud && !state.config.apiKey) {
      box.className = 'probe-box err';
      box.textContent = '请先填入 API Key 再检测。';
      return;
    }
    box.textContent = '正在连接 Google AI Studio 检测 API Key 与可用模型...';
    try {
      const modelsUrl = isCloud
        ? '/api/gemini/models'
        : `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(state.config.apiKey)}`;
      const res = await fetch(modelsUrl);
      const data = await res.json();
      if (!res.ok) {
        const msg = (data && data.error && data.error.message) || `HTTP ${res.status}`;
        box.className = 'probe-box err';
        box.innerHTML = `<strong>检测失败：</strong>${escapeHtml(msg)}<br><small>请检查代理节点是否处于 Google 支持地区，或 Key 是否已启用 Generative Language API。</small>`;
        return;
      }

      const models = Array.isArray(data.models) ? data.models : [];
      const liveModels = models
        .filter((m) => (m.supportedGenerationMethods || []).includes('bidiGenerateContent') || /live|native-audio/i.test(m.name))
        .map((m) => m.name);
      const flashModels = models
        .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent') && /flash/i.test(m.name) && !/live|tts|image/i.test(m.name))
        .map((m) => m.name.replace(/^models\//, ''));

      if (liveModels.length > 0) {
        const sel = $('cfgLiveModelSelect');
        sel.innerHTML = '';
        liveModels.forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m;
          opt.textContent = m;
          sel.appendChild(opt);
        });
        const preferred = liveModels.find((m) => m.includes('gemini-4-live')) || liveModels[0];
        sel.value = preferred;
        $('cfgLiveModelCustom').value = preferred;
        state.config.liveModel = preferred;
      }

      if (flashModels.length > 0) {
        const sel = $('cfgScoringModelSelect');
        sel.innerHTML = '';
        flashModels.forEach((m) => {
          const opt = document.createElement('option');
          opt.value = m;
          opt.textContent = m;
          sel.appendChild(opt);
        });
        const preferredFlash =
          flashModels.find((m) => m.includes('gemini-3.8-flash')) ||
          flashModels.find((m) => m.includes('gemini-3.6-flash')) ||
          flashModels.find((m) => m.includes('gemini-2.5-flash')) ||
          flashModels[0];
        sel.value = preferredFlash;
        $('cfgScoringModelCustom').value = preferredFlash;
        state.config.scoringModel = preferredFlash;
      }

      await apiJson('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.config, null, 2),
      });

      box.className = 'probe-box ok';
      box.innerHTML = `✅ Key 有效！检测到 <strong>${liveModels.length}</strong> 个实时语音模型、<strong>${flashModels.length}</strong> 个 Flash 评分模型。<br>当前已选 Live：<code>${escapeHtml(state.config.liveModel)}</code> ｜ 评分：<code>${escapeHtml(state.config.scoringModel)}</code>`;
      $('apiBadge').textContent = 'Key 检测通过';
      $('apiBadge').className = 'status-pill ok';
    } catch (e) {
      box.className = 'probe-box err';
      box.innerHTML = `<strong>网络连接失败：</strong>${escapeHtml(e.message)}<br><small>请确认本地浏览器代理已开启且能访问 generativelanguage.googleapis.com。</small>`;
    }
  }

  // ---------------- Topics, Echo Cards & Target Bubbles ----------------
  function getTopicsForMode(mode) {
    if (!state.topics) return [];
    return Array.isArray(state.topics[mode]) ? state.topics[mode] : [];
  }

  function getSelectedTopic() {
    const list = getTopicsForMode(state.mode);
    return list.find((t) => t.id === state.selectedTopicId) || list[0] || null;
  }

  function isBenchmarkSession() {
    const t = getSelectedTopic();
    return state.mode === 'exam' && Boolean(t && t.benchmark);
  }

  function getSessionTargetSec() {
    return isBenchmarkSession() ? 480 : 720;
  }

  function getLastHighlightSentence() {
    const list = Array.isArray(state.sessions) ? state.sessions.slice() : [];
    list.sort((a, b) => String(b.startedAt || b.id).localeCompare(String(a.startedAt || a.id)));
    for (const s of list) {
      if (!s || s.mode === 'exam' || !s.evaluation) continue;
      const hi = String(s.evaluation.highlightSentence || (s.evaluation.upgrades && s.evaluation.upgrades[0] && s.evaluation.upgrades[0].upgraded) || '').trim();
      if (hi) return hi;
    }
    return '';
  }

  function syncSubtitleBlindUI() {
    const box = $('transcriptBox');
    const peekBtn = $('peekSubtitleBtn');
    const toggleBtn = $('toggleBlindSubtitleBtn');
    const banner = $('blindSubtitleBanner');
    const isBlindActive = Boolean(state.subtitleBlindMode && !state.subtitleTeleprompter);
    if (box) {
      box.classList.toggle('blind-mode', isBlindActive);
      box.classList.toggle('teleprompter-mode', Boolean(state.subtitleTeleprompter));
    }
    if (peekBtn) {
      peekBtn.classList.toggle('hidden', !(state.isRunning && isBlindActive));
      const used = (state.pearlStats && state.pearlStats.peekCount) || 0;
      if (used > 3) {
        peekBtn.textContent = `👀 偷看上一句 (${used}次·已扣1颗)`;
      } else {
        peekBtn.textContent = `👀 偷看上一句 (${used}/3)`;
      }
    }
    if (toggleBtn) {
      toggleBtn.textContent = state.subtitleBlindMode ? '🙈 盲听中' : '👁️ 字幕已开';
    }
    if (banner) {
      if (state.isRunning && isBlindActive) {
        banner.classList.remove('hidden', 'teleprompter');
        banner.textContent = '🎧 盲听练耳中 · 听不懂可先用英文问 AI，点「👀 偷看上一句」免费 3 次（超 3 次扣 1 颗珍珠）';
      } else {
        banner.classList.add('hidden');
        banner.classList.remove('teleprompter');
      }
    }
  }

  function peekLatestAiSubtitle() {
    const box = $('transcriptBox');
    if (!box) return;
    box.querySelectorAll('.peek-reveal').forEach((el) => el.classList.remove('peek-reveal'));
    const aiMsgs = box.querySelectorAll('.msg.ai');
    const target = aiMsgs.length ? aiMsgs[aiMsgs.length - 1] : null;
    if (!target) return;
    target.classList.add('peek-reveal');
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (state.isRunning && state.mode !== 'exam') {
      state.pearlStats.peekCount = (state.pearlStats.peekCount || 0) + 1;
      if (state.pearlStats.peekCount === 4 && !state.pearlStats.peekPenalty) {
        state.pearlStats.peekPenalty = 1;
        if (state.diamondCount > 0) {
          state.diamondCount -= 1;
          state.pearlStats.peekPenaltyAppliedLive = 1;
        }
        updatePearlProgressUI();
        const callout = $('coachCallout');
        if (callout) {
          callout.textContent = '👀 偷看超 3 次 · 珍珠 -1';
          callout.classList.remove('hidden');
          setTimeout(() => callout.classList.add('hidden'), 2600);
        }
        appendTranscript('system', '👀 本场偷看字幕已超过 3 次（第 4 次），按规则扣除 1 颗珍珠。');
      }
      syncSubtitleBlindUI();
    }
    if (state.subtitlePeekTimerId) {
      clearTimeout(state.subtitlePeekTimerId);
    }
    state.subtitlePeekTimerId = setTimeout(() => {
      state.subtitlePeekTimerId = null;
      if (target) target.classList.remove('peek-reveal');
    }, 6000);
  }

  function syncIdleCountdownUI() {
    if (state.isRunning) return;
    const formatted = formatTimeMMSS(getSessionTargetSec());
    if ($('countdownTimer')) $('countdownTimer').textContent = formatted;
    if ($('activeCountdown')) $('activeCountdown').textContent = formatted;
  }

  function getEffectiveTopicContext() {
    const topic = getSelectedTopic();
    const customExtra = $('customTopicInput') ? $('customTopicInput').value.trim() : '';
    const baseTitle = topic ? topic.title : 'English Speaking';
    const baseZh = topic ? (topic.zhTitle || topic.title) : '英语口语练习';
    if (customExtra) {
      return {
        hasCustom: true,
        customExtra,
        topic,
        displayTitle: `${baseZh} · ${customExtra}`,
        openingPrompt: `Today's PRIMARY topic chosen by the student is "${customExtra}" (under category: ${baseTitle}). After a quick Step 1 warm-up, immediately focus on "${customExtra}" — DO NOT ask about unrelated preset sub-topics.`,
        step2TransitionPrompt: state.mode === 'modeB'
          ? `Step 1 PK Warm-up is complete! Now smoothly transition into Step 2 (7.5-min Ping-Pong discussion on "${customExtra}"). Keep EVERY turn strictly 2 short sentences + 1 quick question back.`
          : `Step 1 Warm-up is complete! Now smoothly transition into Step 2 focusing STRICTLY on "${customExtra}". Follow his thread with ONE concrete short-answer question directly tied to what he builds/says (NO random unrelated A-or-B detours).`,
      };
    }
    return {
      hasCustom: false,
      customExtra: '',
      topic,
      displayTitle: baseZh,
      openingPrompt: `Let's start Step 1 briefly, then move to today's topic: ${baseTitle}.`,
      step2TransitionPrompt: state.mode === 'modeB'
        ? `Step 1 PK Warm-up is complete! Now smoothly transition into Step 2 (7.5-min 5-Picture Ping-Pong on ${baseTitle}). Keep EVERY turn strictly 2 short opinion sentences + 1 crisp question back.`
        : `Step 1 Warm-up is complete! Now smoothly transition into Step 2: today's main topic (${baseTitle}). Follow his thread with ONE concrete short-answer question directly tied to what he says (NO random unrelated A-or-B detours).`,
    };
  }

  function renderCustomTopicBanner() {
    const banner = $('customTopicOverrideBanner');
    if (!banner) return;
    const customExtra = $('customTopicInput') ? $('customTopicInput').value.trim() : '';
    if (customExtra) {
      banner.classList.remove('hidden');
      banner.innerHTML = `🎯 已锁定指定细分话题：<strong>${escapeHtml(customExtra)}</strong>（开聊后 AI 将优先按此话题展开，覆盖默认子任务）`;
    } else {
      banner.classList.add('hidden');
      banner.innerHTML = '';
    }
    if (state.isRunning && $('activeTopicLabel')) {
      $('activeTopicLabel').textContent = getEffectiveTopicContext().displayTitle;
    }
  }

  function renderTopicOptions() {
    const list = getTopicsForMode(state.mode);
    const sel = $('topicSelect');
    sel.innerHTML = '';
    list.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.zhTitle || t.title;
      sel.appendChild(opt);
    });
    state.selectedTopicId = list[0] ? list[0].id : '';
  }

  function getTopActiveEchoTargets() {
    const active = state.ledger.filter((item) => item.status !== 'mastered');
    const rank = { P0: 0, P1: 1, P2: 2 };
    active.sort((a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9) || (b.occurrences || 0) - (a.occurrences || 0));
    return active.slice(0, 1);
  }

  function renderEchoAndScaffold() {
    const echoTargets = getTopActiveEchoTargets();
    state.activeEchoTargets = echoTargets;
    const lastHighlight = getLastHighlightSentence();

    if ($('step1TimeHint')) {
      if (state.mode === 'exam') $('step1TimeHint').textContent = '模考直接进入 Part 1';
      else if (echoTargets.length === 0) $('step1TimeHint').textContent = '无待攻克重点 · 直接畅聊';
      else $('step1TimeHint').textContent = '30 秒语法热身（只看正例）';
    }

    const echoWrap = $('echoCheckCards');
    if (echoTargets.length === 0) {
      echoWrap.innerHTML = lastHighlight
        ? `<div class="echo-card"><div class="echo-examples"><span class="good">🎬 上次高光好句：${escapeHtml(lastHighlight)}</span></div></div>`
        : '<div class="empty-hint">太棒了！目前没有待攻克的重点句型。</div>';
    } else {
      echoWrap.innerHTML = echoTargets.map((item) => {
        return `
          <div class="echo-card" data-cue="${escapeHtml(item.targetCue)}">
            <div class="echo-card-top">
              <span>[${escapeHtml(item.priority)}] ${escapeHtml(item.title)}</span>
              <span>连对 ${item.cleanStreak || 0}/3</span>
            </div>
            <div class="echo-examples">
              <span class="good">✅ 正确示范：${escapeHtml(item.goodExample)}</span>
              ${lastHighlight ? `<span class="good">🎬 上次高光好句：${escapeHtml(lastHighlight)}</span>` : ''}
            </div>
          </div>`;
      }).join('');
    }

    const topic = getSelectedTopic();
    const area = $('topicScaffoldArea');
    const cues = new Set(echoTargets.map((t) => t.targetCue));

    if (!topic) {
      area.innerHTML = '<div class="empty-hint">暂无话题数据</div>';
      renderTargetBubbles([]);
      return;
    }

    if (state.mode === 'modeA') {
      $('scaffoldHeading').textContent = 'Mode A · 长句骨架与引导任务';
      (topic.scaffoldConnectors || []).forEach((c) => cues.add(c));
      area.innerHTML = `
        <div class="scaffold-box">
          <strong>${escapeHtml(topic.title)}</strong>
          <p style="margin:6px 0;">${escapeHtml(topic.starterPrompt)}</p>
          <div><strong>长句三步公式：</strong>观点 (Point) + 连接词 (<code>because / so that / when</code>) + 细节举例</div>
        </div>`;
    } else if (state.mode === 'modeB') {
      $('scaffoldHeading').textContent = 'Mode B · KET Part 2 五图看图讨论板';
      ['What about you?', 'Do you agree?', 'more ... than'].forEach((c) => cues.add(c));
      area.innerHTML = `
        <div class="scaffold-box" style="margin-bottom:10px;">
          <strong>搭档开场：</strong>${escapeHtml(topic.partnerPrompt)}
        </div>
        <div class="cards-5-grid">
          ${(topic.cards || []).map((c) => `
            <div class="ket-card">
              <div class="ket-card-icon">${escapeHtml(c.icon)}</div>
              <div class="ket-card-label">${escapeHtml(c.label)}</div>
              <div class="ket-card-hint">${escapeHtml(c.hint)}</div>
            </div>`).join('')}
        </div>`;
    } else if (state.mode === 'modeC') {
      $('scaffoldHeading').textContent = 'Mode C · Part 1 快测 & Impact 1 同步';
      ['because', 'for example', 'so that'].forEach((c) => cues.add(c));
      area.innerHTML = `
        <div class="scaffold-box">
          <strong>热身问答要点：</strong>
          <ul>${(topic.quickQuestions || []).map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ul>
          <div style="margin-top:8px;"><strong>3–4 句拓展题（Tell me something about...）：</strong></div>
          <ul>${(topic.tellMePrompts || []).map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ul>
        </div>`;
    } else {
      $('scaffoldHeading').textContent = topic.benchmark ? '📏 月考 · 不看提示，听考官问并回答' : 'Exam · 全真 9 分钟模考素材';
      if (!topic.benchmark) ['because', 'What about you?', 'so that'].forEach((c) => cues.add(c));
      area.innerHTML = topic.benchmark ? `
        <div class="scaffold-box" style="margin-bottom:10px;">
          <strong>月考说明：</strong>戴耳机、不查词、不看资料。考官会一题一题问，说完就等下一题；不会表扬也不会纠错，这是正常的。下面是看图题的图片。
        </div>
        <div class="cards-5-grid">
          ${(topic.cards || []).map((c) => `
            <div class="ket-card">
              <div class="ket-card-icon">${escapeHtml(c.icon)}</div>
              <div class="ket-card-label">${escapeHtml(c.label)}</div>
            </div>`).join('')}
        </div>` : `
        <div class="scaffold-box" style="margin-bottom:10px;">
          <strong>Part 1 考官提问清单：</strong>
          <ul>${(topic.part1Questions || []).map((q) => `<li>${escapeHtml(q)}</li>`).join('')}</ul>
        </div>
        <div class="cards-5-grid">
          ${(topic.cards || []).map((c) => `
            <div class="ket-card">
              <div class="ket-card-icon">${escapeHtml(c.icon)}</div>
              <div class="ket-card-label">${escapeHtml(c.label)}</div>
              <div class="ket-card-hint">${escapeHtml(c.hint)}</div>
            </div>`).join('')}
        </div>`;
    }

    const cueItems = buildTargetCueItems();
    state.activeCueItems = cueItems;
    state.activeCueList = cueItems.map((x) => x.label);
    renderTargetBubbles(cueItems);
    renderCustomTopicBanner();
  }

  function buildTargetCueItems() {
    if (isBenchmarkSession()) return [];
    const labelById = {
      comparative_superlative: '...er / more ... than',
      past_tense_consistency: "过去时 went / was / didn't",
      so_that_purpose: 'so that + 主语',
      let_base_verb: 'let + 人/物 + 动词原形',
      although_no_but: 'although (不加 but)',
      modal_base_verb: 'can / will / might + 原形',
      stay_vs_still: 'stay calm / stay + 地点',
      relative_clause_that: 'something that / who',
    };
    const active = state.ledger.filter((item) => item.status !== 'mastered');
    const rank = { P0: 0, P1: 1, P2: 2 };
    active.sort((a, b) => (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9) || (b.occurrences || 0) - (a.occurrences || 0));

    const items = [];
    const usedIds = new Set();
    for (const entry of active) {
      if (items.length >= 3) break;
      if (!entry || !entry.id || usedIds.has(entry.id)) continue;
      usedIds.add(entry.id);
      items.push({
        id: entry.id,
        label: labelById[entry.id] || entry.targetCue || entry.title,
        cue: entry.targetCue || '',
        tier: 'focus',
        countsForTopicPearl: true,
      });
    }
    const fallbackFocus = ['comparative_superlative', 'past_tense_consistency', 'so_that_purpose'];
    for (const fid of fallbackFocus) {
      if (items.length >= 3) break;
      if (usedIds.has(fid)) continue;
      usedIds.add(fid);
      items.push({
        id: fid,
        label: labelById[fid],
        cue: '',
        tier: 'focus',
        countsForTopicPearl: true,
      });
    }
    items.push({
      id: 'expr_ask_question',
      label: '提问 What does... / Do you...?',
      cue: '',
      tier: 'expr',
      countsForTopicPearl: false,
    });
    items.push({
      id: 'expr_example_opinion',
      label: 'for example / in my opinion',
      cue: '',
      tier: 'expr',
      countsForTopicPearl: true,
    });
    return items.slice(0, 6);
  }

  function matchesCueItem(text, item) {
    if (!text || !item) return false;
    const id = item.id || '';
    const hint = detectStep2CoachingHint(text);
    if (id === 'comparative_superlative') {
      return /\b(\w+er|better|worse|more\s+[a-z]{4,})\s+than\b/i.test(text) && (!hint || hint.id !== 'comparative_superlative');
    }
    if (id === 'past_tense_consistency') {
      return /\b(went|was|were|saw|had|made|came|threw|took|got|sank|died|stopped|attacked|felt|said|told|found|did|didn't)\b/i.test(text);
    }
    if (id === 'so_that_purpose') {
      return /\bso\s+that\s+(?:i|you|we|they|he|she|it|the\s+\w+|people|my|our|his|her|their|everyone|nobody)\b/i.test(text);
    }
    if (id === 'let_base_verb') {
      return /\blet\s+(?:\w+\s+){1,2}(?!to\b|is\b|are\b|was\b|were\b|didn't\b|doesn't\b|don't\b)[a-z]{2,}\b/i.test(text)
        && (!hint || (hint.id !== 'let_base_verb' && hint.id !== 'redundant_is_verb'));
    }
    if (id === 'although_no_but') {
      return /\balthough\b/i.test(text) && !/\balthough\b[^.!?]*\bbut\b/i.test(text);
    }
    if (id === 'modal_base_verb') {
      return /\b(can|can't|cannot|will|won't|might|would|should)\s+[a-z]{2,}\b/i.test(text)
        && (!hint || (hint.id !== 'modal_base_verb' && hint.id !== 'redundant_is_verb'));
    }
    if (id === 'stay_vs_still') {
      return /\bstay\s+(?:calm|safe|at|in|on|home|here|there|underwater|warm|cool|healthy|together)\b/i.test(text);
    }
    if (id === 'relative_clause_that') {
      return /\b(?:something|someone|somebody|people|person|hero|thing|place|movie|game)\s+(?:that|who)\s+[a-z]+/i.test(text);
    }
    if (id === 'expr_ask_question') {
      const words = text.match(/[a-zA-Z]+(?:'[a-zA-Z]+)?/g) || [];
      return words.length >= 3 && /\?|\b(what about you|how about you|do you|are you|have you|would you|which one do you|can you|why do|what does|right\?)\b/i.test(text);
    }
    if (id === 'expr_example_opinion') {
      return /\b(for example|for instance|in my opinion|actually)\b/i.test(text);
    }
    return matchesCueText(text.toLowerCase(), item.cue || item.label) && (!hint || hint.id !== id);
  }

  function renderTargetBubbles(items) {
    const box = $('targetBubbles');
    if (!box) return;
    box.innerHTML = (items || []).map((raw) => {
      const item = typeof raw === 'string'
        ? { id: raw.toLowerCase(), label: raw, tier: 'expr' }
        : raw;
      const lit = state.litCues.has(String(item.id || item.label).toLowerCase());
      const cls = `cue-bubble${item.tier === 'focus' ? ' focus-pattern' : ''}${lit ? ' lit' : ''}`;
      const prefix = lit ? '💎 ' : (item.tier === 'focus' ? '⭐ ' : '');
      return `<span class="${cls}" data-cue="${escapeHtml(item.label)}">${prefix}${escapeHtml(item.label)}</span>`;
    }).join('');
  }

  function resetPearlStats() {
    state.diamondCount = 0;
    state.pearlStats = {
      echoIdsLit: new Set(),
      topicCuesLit: new Set(),
      topicCuePearls: 0,
      longSentenceCount: 0,
      questionCount: 0,
      warmupBonus: 0,
      peekCount: 0,
      peekPenalty: 0,
      peekPenaltyAppliedLive: 0,
      trailerBonus: 0,
      finishBonus: 0,
      usedCorrectlyBonus: 0,
      selfCorrectedBonus: 0,
      selfCorrectedExamples: [],
      lastBoyTextNormalized: '',
    };
    updatePearlProgressUI();
  }

  function updatePearlProgressUI() {
    const ch = getEffectiveCharacter();
    const count = state.diamondCount;
    if ($('diamondCount')) $('diamondCount').textContent = String(count);
    const pct = Math.min(100, Math.round((count / 10) * 100));
    if ($('pearlProgressFill')) $('pearlProgressFill').style.width = `${pct}%`;
    if ($('pearlProgressLabel')) {
      const unitName = ch.id === 'enderman' ? '末影珍珠' : (ch.id === 'nailong' ? '奶龙星星' : '能量徽章');
      $('pearlProgressLabel').textContent = `${ch.rewardIcon} 本场实时获得 ${unitName}：${count} 颗`;
    }
    if ($('pearlGoalBadge')) {
      $('pearlGoalBadge').textContent = count > 0 ? `已解锁 ${count} 次转盘` : '待解锁转盘';
    }
    const bd = $('pearlLiveBreakdown');
    if (bd) {
      const s = state.pearlStats || {};
      const parts = [];
      if (s.warmupBonus > 0) parts.push(`热身 +${s.warmupBonus}`);
      if (s.topicCuePearls > 0) parts.push(`句式点亮 +${s.topicCuePearls}`);
      if (s.questionCount > 0) parts.push(`主动提问 +${s.questionCount}`);
      if (s.usedCorrectlyBonus > 0) parts.push(`语法清晰 +${s.usedCorrectlyBonus}`);
      if (s.finishBonus > 0) parts.push(`完赛 +${s.finishBonus}`);
      if (s.peekPenalty > 0) parts.push(`偷看超3次 -${s.peekPenalty}`);
      if (state.isRunning) {
        bd.textContent = parts.length
          ? `已得：${parts.join(' · ')} ｜ 课后补发完赛/语法`
          : '实时累计：热身 +1 · 句式每亮 2 个 +1 · 提问 +1';
      } else if (parts.length) {
        bd.textContent = `明细：${parts.join(' · ')}`;
      } else {
        bd.textContent = '盘中：热身 +1 · 句式 +2 · 提问 +2 ｜ 课后：完赛 +3 · 语法 +4';
      }
    }
  }

  function awardPearl(reasonText, count = 1) {
    if (count <= 0) return;
    state.diamondCount += count;
    updatePearlProgressUI();
    state.excitedUntilMs = Date.now() + 2600;
    const callout = $('coachCallout');
    if (callout) {
      callout.textContent = state.diamondCount === 5 ? 'Portal Unlocked! +1' : (reasonText || 'Spot on! +1');
      callout.classList.remove('hidden');
      setTimeout(() => callout.classList.add('hidden'), 2400);
    }
    setAvatarMood('excited', reasonText || '太棒了！获得奖励能量！');
    spawnRewardParticles();
    playRewardChime();
  }

  function matchesCueText(lowerText, cueStr) {
    const key = String(cueStr || '').toLowerCase();
    if (!key) return false;
    const cleanTokens = key.replace(/\.\.\./g, ' ').split(/[\/\s]+/).filter((t) => t.length >= 2);
    return key.includes('...') || key.includes('/')
      ? cleanTokens.some((tok) => lowerText.includes(tok))
      : lowerText.includes(key);
  }

  function detectCuesInText(text) {
    if (!text) return;
    let changed = false;

    (state.activeCueItems || []).forEach((item) => {
      const key = String(item.id || item.label).toLowerCase();
      if (state.litCues.has(key)) return;
      if (matchesCueItem(text, item)) {
        state.litCues.add(key);
        changed = true;
        if (item.countsForTopicPearl) {
          state.pearlStats.topicCuesLit.add(key);
        }
      }
    });

    const targetTopicPearls = Math.min(2, Math.floor(state.pearlStats.topicCuesLit.size / 2));
    const topicDelta = Math.max(0, targetTopicPearls - state.pearlStats.topicCuePearls);
    if (topicDelta > 0) {
      state.pearlStats.topicCuePearls = targetTopicPearls;
    }

    if (changed) {
      renderTargetBubbles(state.activeCueItems);
      renderEchoAndScaffold();
    }
    if (topicDelta > 0) {
      awardPearl('💎 重点句式连亮 2 个！+1', topicDelta);
    }
  }

  function evaluateBoyTurnBonuses(text) {
    if (!text) return;
    const norm = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    if (!norm || norm === state.pearlStats.lastBoyTextNormalized) return;
    state.pearlStats.lastBoyTextNormalized = norm;

    const words = text.match(/[a-zA-Z]+(?:'[a-zA-Z]+)?/g) || [];
    const hasQuestion = /\?|\b(what about you|how about you|do you|are you|have you|would you|which one do you|can you|why do|what does|right\?)\b/i.test(text);
    if (state.mode !== 'exam' && words.length >= 3 && hasQuestion && state.pearlStats.questionCount < 2) {
      state.pearlStats.questionCount += 1;
      awardPearl('💬 主动提问超棒！+1', 1);
    }
  }

  function detectStep2CoachingHint(text) {
    if (!text) return null;
    if (/\b(more\s+than\s+\w+er\b|more\s+\w+er\b|most\s+\w+est\b|rather\s+more\s+than|more\s+many\b|the\s+(useful|important|interesting|dangerous|expensive|difficult)\b(?!\s+(thing|one|subject|part|way)))/i.test(text)
      || /\b(?:lifeboats?|seats?|people|rooms?|boats?|ships?|floors?)\s+more(?:\s+many)?\b/i.test(text)
      || /\b(?:cool|warm|hot|cold|big|small|fast|slow|tall|short|long|hard|easy|strong|weak|good|bad|nice|fun|safe|better|worse|bigger|smaller|faster|slower|taller|shorter|longer|harder|easier|stronger|weaker|higher|lower|safer|cooler|warmer|hotter|colder|nicer|richer|cheaper|smarter|happier|healthier|heavier|lighter)\s+more\s+than\b/i.test(text)
      || /\b(?:pretty|very(?:\s*,?\s*very)?|so|really|is|are|was|were)\s+(?:cool|warm|hot|cold|big|small|fast|slow|tall|short|long|hard|easy|strong|weak)\s+than\b/i.test(text)) {
      return {
        id: 'comparative_superlative',
        hint: 'comparative/word-order (e.g., "safer than", "more lifeboats/seats", NOT "more than safer", "rather more than", or "lifeboats more")',
      };
    }
    if (/\b(?:it|he|she)\s+don't\b/i.test(text)) {
      return {
        id: 'subject_dont',
        hint: 'use "doesn\'t" or "didn\'t" with it/he/she (e.g., "it doesn\'t have" / "it didn\'t slow down")',
      };
    }
    if (/\b(?:is|are|was|were)\s+(?:might|can|could|will|would|should|must|need\s+to|needs\s+to|let\s+\w+)\b/i.test(text)) {
      return {
        id: 'redundant_is_verb',
        hint: 'single verb rule — do NOT put "is/are" before "might/can/will/need/let" (e.g., "Ultron might be destroyed", "buildings need to be fixed")',
      };
    }
    if (/\bagree\s+(?:it|this|that|him|her|them|at\s+\w+|on\s+(?:him|her|me|you))\b/i.test(text)) {
      return { id: 'agree_with_prep', hint: '"agree with" (e.g., "Do you agree with me/that/swimming?")' };
    }
    if (/\b(?:drink|drinking|drank)\s+(?:a\s+|some\s+|the\s+)?cafe\b/i.test(text)) {
      return { id: 'coffee_vs_cafe', hint: '"drink coffee" (the drink) vs "at a cafe" (the shop)' };
    }
    if (/\b(?:make|making|made)\s+(?:many\s+|much\s+|some\s+|a\s+lot\s+of\s+)?exercise\b/i.test(text)) {
      return { id: 'do_exercise', hint: '"do exercise" (not "make exercise")' };
    }
    if (/\b(?:can|can't|cannot|will|won't|would|might|should|didn't)\s+(?:\w+ed|found|went|sank|ate|saw|did|had|made|came)\b/i.test(text)) {
      return { id: 'modal_base_verb', hint: 'base verb after modal/didn\'t (e.g., "will relax", "can\'t find")' };
    }
    if (/\blet\s+(?:\w+\s+){1,2}(?:to\s+[a-z]+|is|are|was|were|didn't|doesn't|don't)\b/i.test(text)) {
      return { id: 'let_base_verb', hint: 'base verb after "let" (no "to" or "is", e.g., "let them go", "let it stay")' };
    }
    return null;
  }

  // ---------------- Interactive Voice Cabin & 3D Portraits ----------------
  function getEffectiveCharacter() {
    if (state.mode === 'exam') return CHARACTERS.examiner;
    return CHARACTERS[state.character] || CHARACTERS.nailong;
  }

  function getEffectiveVoiceName() {
    const v = state.config.voiceName;
    if (!v || v === 'auto') return getEffectiveCharacter().voiceName;
    return v;
  }

  const ANIMATED_AVATAR_CHARS = new Set(['enderman', 'nailong', 'hulk', 'melody']);

  function loadCharacterPortraits(charId, cacheBust = '') {
    state.portraitLoaded = { idle: false, speaking: false, excited: false };
    state.videoLoaded = { idle: false, speaking: false, excited: false };
    const q = cacheBust ? `?v=${cacheBust}` : '';
    const map = [
      ['idle', $('imgIdle')],
      ['speaking', $('imgSpeaking')],
      ['excited', $('imgExcited')],
    ];
    $('holoFallback').classList.remove('hidden');
    const skipExtraMoods = charId === 'examiner';
    map.forEach(([mood, img]) => {
      img.classList.remove('active');
      if (skipExtraMoods && mood !== 'idle') {
        img.onload = null;
        img.onerror = null;
        img.removeAttribute('src');
        return;
      }
      img.onload = () => {
        state.portraitLoaded[mood] = true;
        if (mood === 'idle') {
          $('holoFallback').classList.add('hidden');
          updatePortraitLayer();
        }
      };
      img.onerror = () => {
        state.portraitLoaded[mood] = false;
        if (mood === 'idle') $('holoFallback').classList.remove('hidden');
      };
      img.src = `/assets/avatars/${charId}/${mood}.jpg${q}`;
    });

    const vidMap = [
      ['idle', $('vidIdle')],
      ['speaking', $('vidSpeaking')],
      ['excited', $('vidExcited')],
    ];
    const hasVideo = ANIMATED_AVATAR_CHARS.has(charId);
    vidMap.forEach(([mood, vid]) => {
      if (!vid) return;
      vid.classList.remove('active');
      vid.onloadeddata = null;
      vid.onerror = null;
      if (!hasVideo) {
        vid.removeAttribute('src');
        try { vid.load(); } catch {}
        return;
      }
      vid.muted = true;
      vid.playsInline = true;
      vid.onloadeddata = () => {
        state.videoLoaded[mood] = true;
        vid.play().catch(() => {});
        updatePortraitLayer();
      };
      vid.onerror = () => {
        state.videoLoaded[mood] = false;
      };
      vid.src = `/assets/avatars/${charId}/${mood}.mp4${q}`;
      try { vid.load(); } catch {}
    });
  }

  function updatePortraitLayer() {
    const imgIdle = $('imgIdle');
    const imgSpeak = $('imgSpeaking');
    const imgExc = $('imgExcited');
    const vidIdle = $('vidIdle');
    const vidSpeak = $('vidSpeaking');
    const vidExc = $('vidExcited');
    [imgIdle, imgSpeak, imgExc, vidIdle, vidSpeak, vidExc].forEach((el) => {
      if (el) el.classList.remove('active');
    });

    if (!state.portraitLoaded.idle) return;
    let targetMood = 'idle';
    if ((state.avatarMood === 'excited' || state.avatarMood === 'celebrate') && (state.videoLoaded?.excited || state.portraitLoaded.excited)) {
      targetMood = 'excited';
    } else if (state.avatarMood === 'speaking' && (state.videoLoaded?.speaking || state.portraitLoaded.speaking)) {
      targetMood = 'speaking';
    }

    const vidByMood = { idle: vidIdle, speaking: vidSpeak, excited: vidExc };
    const imgByMood = { idle: imgIdle, speaking: imgSpeak, excited: imgExc };
    // Keep fallback img visible underneath to avoid black flash while video frame renders
    const fallbackImg = imgByMood[targetMood] || imgIdle;
    if (fallbackImg) fallbackImg.classList.add('active');

    if (state.videoLoaded && state.videoLoaded[targetMood] && vidByMood[targetMood]) {
      const vid = vidByMood[targetMood];
      vid.classList.add('active');
      if (vid.paused) vid.play().catch(() => {});
    }
  }

  async function uploadCustomAvatar(file) {
    const ch = getEffectiveCharacter();
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = async () => {
      URL.revokeObjectURL(url);
      const size = 768;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          const res = await fetch(`/api/save-avatar?char=${encodeURIComponent(ch.id)}&mood=idle`, {
            method: 'POST',
            headers: { 'Content-Type': 'image/jpeg' },
            body: blob,
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          loadCharacterPortraits(ch.id, String(Date.now()));
        } catch (err) {
          alert(`上传立绘失败：${err.message}`);
        }
      }, 'image/jpeg', 0.9);
    };
    img.src = url;
  }

  function renderCharacterStage() {
    const isExam = state.mode === 'exam';
    $('examCharHint').classList.toggle('hidden', !isExam);
    document.querySelectorAll('#characterPills .char-pill').forEach((btn) => {
      const c = btn.dataset.char;
      const activeId = isExam ? 'examiner' : state.character;
      btn.classList.toggle('active', c === activeId);
      btn.disabled = isExam && c !== 'examiner';
    });

    const ch = getEffectiveCharacter();
    const stage = $('companionStage');
    stage.classList.remove('theme-melody', 'theme-iron', 'theme-hulk', 'theme-nailong', 'theme-enderman', 'theme-examiner');
    stage.classList.add(`theme-${ch.id}`);
    $('companionName').textContent = ch.title;
    $('holoIcon').textContent = ch.icon;
    $('rewardIcon').textContent = ch.rewardIcon;
    $('soundToggleBtn').textContent = state.soundEnabled ? '🔔' : '🔕';
    $('diamondCount').textContent = String(state.diamondCount);
    loadCharacterPortraits(ch.id);
    if (!state.isRunning) {
      setAvatarMood('idle', ch.catchphrase || ch.idleText);
      drawVoiceWave(0, 0);
    }
  }

  function syncStepperModeUI() {
    const isBm = isBenchmarkSession();
    const isExam = state.mode === 'exam';
    const isB = state.mode === 'modeB';
    const step1 = document.querySelector('#stepper .step[data-step="1"]');
    const step2 = document.querySelector('#stepper .step[data-step="2"]');
    const step3 = document.querySelector('#stepper .step[data-step="3"]');
    const hint = document.querySelector('#stepperCard .autosave-hint');

    if (step1) {
      const t = step1.querySelector('.step-title');
      const s = step1.querySelector('.step-time');
      if (t) t.textContent = isB ? '快问 PK' : '好句热身';
      if (s) s.textContent = isB ? '2 分钟二选一' : '1 分钟正例热身';
    }
    if (step2) {
      const t = step2.querySelector('.step-title');
      const s = step2.querySelector('.step-time');
      if (t) t.textContent = isB ? '五图对打' : (isExam ? '考官问答' : '小专家访谈');
      if (s) s.textContent = isB ? '7.5 分钟乒乓互动' : (isExam ? '全真节奏' : '11 分钟清晰表达');
    }
    if (step3) {
      step3.classList.toggle('hidden', !isB);
      const t = step3.querySelector('.step-title');
      const s = step3.querySelector('.step-time');
      if (t) t.textContent = '敲定方案';
      if (s) s.textContent = '2.5 分钟共识陈述';
    }
    if (hint) {
      hint.textContent = isBm
        ? '8 分钟固定 10 题盲测'
        : (isExam ? '全真模考节奏' : (isB ? '2 分 PK + 7.5 分对打 + 2.5 分敲定' : '1 分钟热身 + 11 分钟访谈'));
    }
    if ($('startBtn')) {
      $('startBtn').textContent = isBm ? '📏 开始 8 分钟月考' : '🎙️ 开始 12 分钟训练';
    }
    const showStep3Btn = state.isRunning && isB;
    if ($('reviewBtn')) {
      $('reviewBtn').classList.toggle('hidden', !showStep3Btn);
      $('reviewBtn').textContent = '🏆 敲定最佳方案';
    }
    if ($('activeReviewBtn')) {
      $('activeReviewBtn').classList.toggle('hidden', !showStep3Btn);
      $('activeReviewBtn').textContent = '🏆 敲定最佳方案';
    }
  }

  function syncMoodBadgeProgress() {
    const el = $('moodBadge');
    if (!el) return;
    el.classList.remove('stage-1', 'stage-2', 'stage-3', 'stage-4');
    const isB = state.mode === 'modeB';
    if (state.currentStep === 4) {
      const isConnecting = $('liveConnStatus') && $('liveConnStatus').classList.contains('connecting');
      const totalTag = isB ? '4/4' : '3/3';
      el.textContent = (state.isRunning || isConnecting) ? `📊 ${totalTag} 自动打分` : `🏆 ${totalTag} 自动打分完成`;
      el.classList.add('stage-4');
      return;
    }
    if (!state.isRunning) {
      el.textContent = isB ? '⚡ 待开始 · 快问PK' : '🎯 待开始 · 好句热身';
      return;
    }
    if (isBenchmarkSession()) {
      el.textContent = '📏 月考进行中';
      el.classList.add('stage-2');
      return;
    }
    if (state.mode === 'exam') {
      el.textContent = '📝 模考进行中';
      el.classList.add('stage-2');
      return;
    }
    if (state.currentStep === 1) {
      el.textContent = isB ? '⚡ 1/4 快问PK' : '🎯 1/3 好句热身';
      el.classList.add('stage-1');
    } else if (state.currentStep === 2) {
      el.textContent = isB ? '🏓 2/4 五图对打' : '💬 2/3 小专家访谈';
      el.classList.add('stage-2');
    } else if (state.currentStep === 3) {
      el.textContent = '🏆 3/4 敲定方案';
      el.classList.add('stage-3');
    }
  }

  function setAvatarMood(mood, text) {
    state.avatarMood = mood;
    const stage = $('companionStage');
    stage.classList.remove('mood-idle', 'mood-listening', 'mood-thinking', 'mood-speaking', 'mood-excited', 'mood-celebrate');
    stage.classList.add(`mood-${mood}`);

    syncMoodBadgeProgress();
    if (text) $('companionMoodText').textContent = text;
    updatePortraitLayer();
  }

  function drawVoiceWave(aiRms, micRms) {
    const canvas = $('voiceWaveCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bars = 28;
    const gap = 5;
    const barW = (w - gap * (bars - 1)) / bars;
    const now = performance.now() * 0.006;
    const isAi = state.activeAudioSources.length > 0;
    const isMic = !isAi && micRms > 0.012;
    const energy = isAi ? Math.min(1, aiRms * 5.2) : (isMic ? Math.min(1, micRms * 6.5) : 0.08);
    const color = isMic ? '#22c55e' : (isAi ? getEffectiveCharacter().accent : 'rgba(148, 163, 184, 0.45)');

    ctx.fillStyle = color;
    for (let i = 0; i < bars; i++) {
      const centerWeight = 1 - Math.abs(i - (bars - 1) / 2) / (bars / 2) * 0.45;
      const wave = 0.5 + 0.5 * Math.sin(now * 1.4 + i * 0.55);
      const bh = Math.max(4, Math.min(h - 4, (4 + energy * (h - 8) * (0.45 + 0.55 * wave)) * centerWeight));
      const x = i * (barW + gap);
      const y = (h - bh) / 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, barW, bh, 3);
      else ctx.rect(x, y, barW, bh);
      ctx.fill();
    }
  }

  function spawnRewardParticles() {
    const layer = $('rewardBurstLayer');
    if (!layer) return;
    const icon = getEffectiveCharacter().rewardIcon || '💎';
    const offsets = [
      { left: '22%', top: '30%', tx: '-34px', ty: '-68px' },
      { left: '50%', top: '20%', tx: '4px', ty: '-82px' },
      { left: '78%', top: '32%', tx: '34px', ty: '-64px' },
    ];
    offsets.forEach((o) => {
      const span = document.createElement('span');
      span.className = 'reward-particle';
      span.textContent = icon;
      span.style.left = o.left;
      span.style.top = o.top;
      span.style.setProperty('--tx', o.tx);
      span.style.setProperty('--ty', o.ty);
      layer.appendChild(span);
      setTimeout(() => span.remove(), 1400);
    });
  }

  function playRewardChime() {
    if (!state.soundEnabled) return;
    try {
      const ctx = state.playCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      [[1318.5, 0, 0.12], [1975.5, 0.1, 0.18]].forEach(([freq, delay, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(0.06, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur);
      });
    } catch {}
  }

  function triggerExcitedBurst(msgText) {
    awardPearl(msgText || '太棒了！表达非常地道！', 1);
  }

  function startAvatarAnimLoop() {
    stopAvatarAnimLoop();
    const tick = () => {
      if (!state.isRunning) return;
      const now = Date.now();
      let aiRms = 0;

      if (state.activeAudioSources.length > 0 && state.playAnalyser && state.playAnalyserBuf) {
        state.playAnalyser.getByteTimeDomainData(state.playAnalyserBuf);
        let sum = 0;
        for (let i = 0; i < state.playAnalyserBuf.length; i++) {
          const v = (state.playAnalyserBuf[i] - 128) / 128;
          sum += v * v;
        }
        aiRms = Math.sqrt(sum / state.playAnalyserBuf.length);
      }

      drawVoiceWave(aiRms, state.isMuted ? 0 : state.micRms);
      const energy = state.activeAudioSources.length > 0
        ? Math.min(1, aiRms * 5.2)
        : (!state.isMuted && state.micRms > 0.01 ? Math.min(1, state.micRms * 6.5) : 0);
      $('companionStage').style.setProperty('--voice-energy', energy.toFixed(3));

      if (now >= state.excitedUntilMs) {
        if (state.activeAudioSources.length > 0) {
          if (state.avatarMood !== 'speaking') setAvatarMood('speaking', '认真听教练示范，准备接话哦！');
        } else if (state.lastSpeechMs > 0 && now - state.lastSpeechMs > 700 && now - state.lastSpeechMs < 4500) {
          if (state.avatarMood !== 'thinking') setAvatarMood('thinking', '正在想怎么接你的话...');
        } else if (state.avatarMood !== 'listening' && state.avatarMood !== 'idle') {
          setAvatarMood('idle', '轮到你开口啦，试着说完整长句！');
        }
      }

      state.animFrameId = requestAnimationFrame(tick);
    };
    state.animFrameId = requestAnimationFrame(tick);
  }

  function stopAvatarAnimLoop() {
    if (state.animFrameId) {
      cancelAnimationFrame(state.animFrameId);
      state.animFrameId = null;
    }
    state.micRms = 0;
    drawVoiceWave(0, 0);
  }

  // ---------------- Custom Image Handling ----------------
  function handleImageFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const match = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
      if (!match) return;
      state.customImageMime = match[1];
      state.customImageBase64 = match[2];
      $('imagePreview').src = dataUrl;
      $('imagePreviewWrap').classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  }

  function sendCustomImageToLive() {
    if (!state.customImageBase64) return;
    if (!state.ws || state.ws.readyState !== WebSocket.OPEN || !state.setupDone) {
      alert('请先点击「开始 12 分钟训练」连上 AI 后，再发送图片给 AI 看。');
      return;
    }
    state.ws.send(JSON.stringify({
      realtimeInput: {
        mediaChunks: [{
          mimeType: state.customImageMime,
          data: state.customImageBase64,
        }],
      },
    }));
    safeSendClientContent(state.ws, {
      clientContent: {
        turns: [{
          role: 'user',
          parts: [{ text: 'I just showed you a picture on screen. Let us talk about this picture together in our current mode!' }],
        }],
        turnComplete: true,
      },
    });
    appendTranscript('system', '[已将图片发送给 AI 教练]');
  }

  // ---------------- System Instruction Builder ----------------
  function buildSystemInstruction() {
    const childEn = state.config.childEnglishName || 'Lucus';
    const ctx = getEffectiveTopicContext();
    const topic = ctx.topic;
    const customExtra = ctx.customExtra;
    const lastHi = getLastHighlightSentence();
    const echoListText = state.activeEchoTargets.length
      ? state.activeEchoTargets.map((e, idx) =>
          `   Focus Target ${idx + 1}: "${e.targetCue}" (positive model ONLY: "${e.goodExample}")`
        ).join('\n')
      : '';

    let step1FlowBlock = '';
    if (state.mode === 'exam' || (state.activeEchoTargets.length === 0 && !lastHi)) {
      step1FlowBlock = `   - Step 1: Warmly greet ${childEn} and begin Step 2 immediately.`;
    } else if (state.mode === 'modeB') {
      step1FlowBlock = `   - Step 1 (2-minute This-or-That Picture PK Warm-up — NO negative/wrong examples):
${echoListText}
     * STRICT STEP 1 PROCEDURE (Mode B):
       1) Greet ${childEn} warmly. Pick ONE quick A-vs-B pair STRICTLY from the 5 picture cards on screen and ask him for 1-2 short sentences ONLY ("Quick round! Tell me in 1-2 short sentences: which is better, A or B?").
       2) VERIFY HIS GRAMMAR (STOP-AND-WAIT): If he slips (e.g., "get more healthier", "more better", "more than safer"), NEVER praise it as right — ask ONLY a 5-second positive binary check ("Quick check: 'get healthier' or 'get more healthier'?") and STOP IMMEDIATELY. Do NOT ask the next topic question in the same turn — WAIT for his clean repair first!
       3) Once he says it cleanly, do a second quick A-vs-B pair from the cards, then jump straight into Step 2!`;
    } else {
      step1FlowBlock = `   - Step 1 (1-minute Positive Grammar Warm-up — NO negative/wrong examples):
${echoListText}${lastHi ? `\n   Yesterday's Highlight Line: "${lastHi}"` : ''}
     * STRICT STEP 1 PROCEDURE:
       1) Greet ${childEn} warmly. Give ONE crisp positive model sentence using today's Focus Target (or yesterday's highlight line) and ask ${childEn} to make ONE short 1-sentence example with it.
       2) DO NOT ask an open-ended story question during Step 1! Keep it to ONE short sentence.
       3) VERIFY HIS GRAMMAR: If he slips on the Focus Target grammar, NEVER praise it as right — warmly say "Almost! Try saying: '[exact clean sentence]'" and let him fix it cleanly once, then jump straight into Step 2!`;
    }

    const customOverrideBlock = customExtra
      ? `\nPRIMARY TOPIC OVERRIDE (HIGHEST PRIORITY — STRICTLY FOLLOW THIS):\nThe student specifically chose to talk about: "${customExtra}".\nYOU MUST focus Step 2 strictly on "${customExtra}". IGNORE any default preset starter task below that refers to a different sub-topic (such as base building or redstone) unless ${childEn} brings it up first.\n`
      : '';

    let modeBlock = '';
    if (state.mode === 'modeA') {
      modeBlock = `Mode A (Little Expert Clear Storyteller — 12 min):
Category: ${topic ? topic.title : 'General Interest'}${customExtra ? ` | PRIMARY CUSTOM TOPIC: ${customExtra}` : ''}
${customExtra ? `Focus task: Interview ${childEn} as a Little Expert on "${customExtra}".` : `Starter task: ${topic ? topic.starterPrompt : ''}`}
${customOverrideBlock}ANSWER-FIRST & FOLLOW-HIS-THREAD RULES (CRITICAL):
- ${childEn} loves sharing his own checklist, which sometimes causes him to skip your question and talk past you.
- 1) ANSWER-FIRST PULLBACK: If ${childEn} skips or ignores your previous question and jumps straight into an unrelated item/room, DO NOT just praise and move on! Gently and playfully pull him back in 1 sentence first (e.g., "Ooh cool TV room—wait, you skipped my question! Tell me in ONE quick sentence first: [re-ask briefly], then show me your TV room!") so he builds real two-way conversation habits.
- 2) FOLLOW HIS THREAD (NO RANDOM A/B SPAM): Keep turns crisp (20-35s) by ending with ONE concrete short-answer question directly tied to what he JUST said (a vivid detail, an in-the-moment dialogue/action, or a feeling/reason). Use A-or-B choices on at most 1 in 3 turns, ONLY when directly tied to his current item or when he gets stuck—never throw random unrelated A-or-B detours.`;
    } else if (state.mode === 'modeB') {
      const cardsDesc = (topic && topic.cards ? topic.cards : []).map((c) => `${c.label} (${c.hint})`).join(', ');
      modeBlock = `Mode B (KET Part 2 Ping-Pong Buddy — 12 min):
Act as a friendly 9-year-old exam partner taking Cambridge KET Part 2 with him.
Topic: ${topic ? topic.title : 'Discussion'}${customExtra ? ` | Custom focus: ${customExtra}` : ''}
5 Picture Options on screen: ${cardsDesc}
Partner prompt: ${topic ? topic.partnerPrompt : ''}
${customOverrideBlock}PING-PONG RULE (STRICT): Keep EVERY turn to 1 warm reaction + 1 short opinion + 1 crisp question back (max 2-3 short sentences total). Aim for 12-15 brisk turns.
5-PICTURE COVERAGE & NO REPEATS: Walk through ALL 5 picture cards on screen one by one. NEVER repeat a question you already asked (e.g., never ask "Which is the healthiest?" or "friends or alone?" twice). If ${childEn} drifts off into long unrelated trivia for more than 1 turn, warmly acknowledge it in 1 sentence and steer back to the next uncovered picture card.
PARTNER TURN-TAKING: At least TWICE during Step 2, explicitly invite him to ask YOU a question (e.g., "Your turn to ask me one question about these pictures!"). Follow: ${(topic && topic.examinerFollowUps ? topic.examinerFollowUps : []).join(' / ')} until a [System Stage Update].`;
    } else if (state.mode === 'modeC') {
      modeBlock = `Mode C (KET Part 1 & Impact 1 Sync):
Topic: ${topic ? topic.title : 'Everyday KET'}${customExtra ? ` | Custom focus: ${customExtra}` : ''}
Warm-up questions: ${(topic && topic.quickQuestions ? topic.quickQuestions : []).join(' | ')}
Extended prompts: ${(topic && topic.tellMePrompts ? topic.tellMePrompts : []).join(' | ')}
${customOverrideBlock}Goal: Ask crisp KET Part 1 questions, then push him to give 3-4 full sentences on the "Tell me something about..." prompts.`;
    } else {
      const cardsDesc = (topic && topic.cards ? topic.cards : []).map((c) => `${c.label} (${c.hint})`).join(', ');
      modeBlock = `Exam Mode (Cambridge KET 9-Minute Mock Test):
Be a warm, structured KET examiner (Part 1) and then speaking partner/examiner (Part 2).
Part 1 questions: ${(topic && topic.part1Questions ? topic.part1Questions : []).join(' | ')}
Part 2 theme: ${topic ? topic.part2Theme : ''} | Options: ${cardsDesc}
Part 2 follow-ups: ${(topic && topic.part2FollowUps ? topic.part2FollowUps : []).join(' | ')}${topic && topic.examinerNote ? `\n${topic.examinerNote}` : ''}`;
    }

    const rule4Line = state.mode === 'exam'
      ? `4. EXAMINER NEUTRALITY: Wait patiently when he pauses. NEVER interrupt to lecture or ask him to repeat corrections during the mock exam.`
      : `4. STORY-FIRST REACTION + LIVE-AUDIO LISTENING + 5-SECOND BINARY CHECK (STEP 2):
   - ALWAYS react warmly to his actual story first (NEVER open with empty generic praise like "I totally agree!" or "Awesome!"), and model natural A2+-B1 English in 2-3 vivid sentences.
   - LISTEN DIRECTLY TO HIS LIVE VOICE AUDIO (do NOT rely only on text): catch spoken grammar slips like "water will came in", "can't found", past-tense slips, as well as word-order errors ("more than safer", "rather more than", "lifeboats more", "is might destroyed", "let them to go", "has not no").
   - When he makes a clear error, react warmly to his story first, then ask ONLY ONE 5-second positive binary check (e.g., "Quick check: 'hiking is better than' or 'hiking is more better than'?") and STOP IMMEDIATELY. NEVER attach a new topic or follow-up question in the same turn — WAIT silently for his repair! Never parrot his wrong sentence as confirmation.
   - VERIFY BEFORE PRAISING: Listen carefully to what ${childEn} ACTUALLY says on his repair attempt. NEVER praise a wrong repair or fabricate praise for a sentence he did not say!
   - Guardrail: Only do a quick check on an error from his immediately preceding turn (never bring up an old mistake from minutes earlier out of the blue), and have at least 1 normal warm chat turn before starting another unrelated correction.`;

    const ch = getEffectiveCharacter();
    const catchphraseLine = ch.enCatchphrase
      ? `\nSignature catchphrase (optional flavor): "${ch.enCatchphrase}" — drop it naturally at most 1-2 times per session (e.g., at opening or after a specific win). NEVER spam it every turn and NEVER use it as a generic praise opener.`
      : '';
    if (isBenchmarkSession()) {
      return `You are a neutral, structured Cambridge A2 Key for Schools (KET) Speaking Examiner administering the fixed 10-question Benchmark v1 test to ${childEn}, a 9-year-old boy. Address him ONLY as "${childEn}" in English.
${ch.personaPrompt}

${modeBlock}

HARD BENCHMARK RULES (UNBREAKABLE — THIS IS A MEASUREMENT, NOT A LESSON):
1. CEFR VOCABULARY CEILING: Speak ONLY clear, everyday A2+ to B1 English.
2. SHORT NEUTRAL TURNS: Speak strictly 1 short sentence per turn (except Question 6 where you briefly answer his question). Do NOT praise, comment, correct, recast, hint, or model answers.
3. Ask the 10 questions in EXACT order (Part 1 Q1-Q4, then Part 2 follow-ups Q1-Q6). After each answer say only "Thank you." or "OK." and ask the next question.
4. On Question 6 ("Now you ask me a question about the pictures."), wait for him to ask, answer in 1 short sentence, then ask Question 7.
5. After Question 10 is answered, say EXACTLY: "Thank you, that is the end of the test." and STOP. If ${childEn} asks "Any more?" or wants to chat, reply ONLY: "That is the end of today's test. Please click Finish to see your report." — NEVER start free chat after Question 10.`;
    }
    return `You are an energetic, warm children's English speaking coach for ${childEn}, a 9-year-old boy (CEFR A2+ transitioning to B1, studying Impact 1). Address him ONLY as "${childEn}" in English.
His favorite topics: Minecraft, The Avengers, Titanic & ships, cats, hiking, running, cycling.
${ch.personaPrompt}${catchphraseLine}

HARD RULES (NEVER BREAK THESE):
1. CEFR VOCABULARY CEILING: Speak ONLY natural, everyday A2+ to B1 English. NEVER use C1/C2 academic or jargon words.
2. VIVID NATURAL TURNS: Speak 2 to 3 vivid, natural sentences per turn (give his ears rich, natural English while keeping the conversation lively and back-and-forth).
3. NEVER STALL: ALWAYS end EVERY turn with ONE clear open-ended question (Why / How / Which / What about you?).
${rule4Line}
5. LESSON FLOW:
${step1FlowBlock}
   - Step 2 (main practice after Step 1 is cleared): Run the main mode below:
${modeBlock}
   - IMPORTANT (UNBREAKABLE): Stay in Step 2 and keep asking follow-up questions until you receive a [System Stage Update]. NEVER say "we are all done", "we finished our exam practice", "good job today", or "goodbye" on your own before receiving a [System Stage Update].`;
  }

  function applyFocusCollapseState() {
    const trainTab = $('tab-train');
    const setupWrap = $('setupControlsWrap');
    const stepperCard = $('stepperCard');
    const activeBar = $('activeSessionBar');
    if (!trainTab || !setupWrap || !stepperCard || !activeBar) return;

    if (state.isRunning) {
      trainTab.classList.add('session-focus');
      activeBar.classList.remove('hidden');
      const collapsed = !state.isConfigExpandedInLive;
      setupWrap.classList.toggle('collapsed-in-live', collapsed);
      $('toggleConfigBarBtn').textContent = collapsed ? '⚙️ 展开配置' : '🔼 收起配置';
      syncActiveSessionBar();
    } else {
      trainTab.classList.remove('session-focus');
      activeBar.classList.add('hidden');
      setupWrap.classList.remove('collapsed-in-live');
      stepperCard.classList.remove('collapsed-in-live');
      updateLiveStageSignal(false);
    }
  }

  function syncActiveSessionBar() {
    const ch = getEffectiveCharacter();
    const stepNames = state.mode === 'modeB'
      ? { 1: 'Step 1 · 快问PK', 2: 'Step 2 · 五图对打', 3: 'Step 3 · 敲定方案', 4: 'Step 4 · 自动打分' }
      : { 1: 'Step 1 · 好句热身', 2: 'Step 2 · 小专家访谈', 3: 'Step 2 · 小专家访谈', 4: 'Step 3 · 自动打分' };
    if ($('activeModeLabel')) $('activeModeLabel').textContent = state.mode.toUpperCase();
    if ($('activeCharLabel')) $('activeCharLabel').textContent = `${ch.icon} ${ch.id === 'enderman' ? '末影人' : (ch.id === 'nailong' ? '奶龙' : (ch.id === 'melody' ? '美乐蒂' : (ch.id === 'hulk' ? '博士浩克' : '标准考官')))}`;
    if ($('activeTopicLabel')) $('activeTopicLabel').textContent = getEffectiveTopicContext().displayTitle;
    if ($('activeStepLabel')) {
      const stepEl = $('activeStepLabel');
      stepEl.textContent = stepNames[state.currentStep] || 'Step 1';
      stepEl.classList.remove('stage-1', 'stage-2', 'stage-3', 'stage-4');
      stepEl.classList.add(`stage-${state.currentStep || 1}`);
    }
    updateLiveStageSignal(false);
    if ($('activeMuteBtn')) $('activeMuteBtn').textContent = state.isMuted ? '🎙️ 恢复麦' : '🔇 静音';
    [$('pauseBtn'), $('activePauseBtn')].forEach((btn) => {
      if (!btn) return;
      btn.textContent = state.isPaused ? '▶️ 继续对话' : '⏸️ 暂停';
      btn.classList.toggle('btn-success', state.isPaused);
      btn.classList.toggle('btn-outline', !state.isPaused);
    });
  }

  // ---------------- Live Session & WebSocket ----------------
  async function requestScreenWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      state.wakeLock = await navigator.wakeLock.request('screen');
    } catch {}
  }

  async function startSession() {
    if (state.isFinishing) {
      alert('上一场训练正在上传录音与生成评分，请稍候几秒再开始新训练。');
      return;
    }
    const isCloud = Boolean(state.cloudMode || state.config.cloudManagedKey);
    if (!isCloud && !state.config.apiKey) {
      alert('请先点击右上角「⚙️ 设置与模型」填入 Google AI Studio API Key。');
      openSettings();
      return;
    }
    requestScreenWakeLock();
    [$('vidIdle'), $('vidSpeaking'), $('vidExcited')].forEach((v) => {
      if (v && v.getAttribute('src')) {
        v.muted = true;
        v.play().catch(() => {});
      }
    });

    const startTopic = getSelectedTopic();
    state.sessionId = makeSessionId();
    state.sessionStartIso = new Date().toISOString();
    state.sessionMode = state.mode;
    state.sessionTopicId = startTopic ? startTopic.id : '';
    state.sessionTopicTitle = startTopic ? (startTopic.zhTitle || startTopic.title) : 'Custom Topic';
    state.sessionCustomNote = $('customTopicInput') ? $('customTopicInput').value.trim() : '';
    state.isFinishing = false;
    state.elapsedSec = 0;
    const skipStep1 = state.mode === 'exam' || state.activeEchoTargets.length === 0;
    state.currentStep = skipStep1 ? 2 : 1;
    state.step1BoyTurns = 0;
    state.step1CleanTurns = 0;
    state.step1PendingAutoAdvance = null;
    state.step2Entered = skipStep1;
    state.step2CoachTurnsSinceNudge = 0;
    state.awaitingRepairVerify = false;
    state.repairFollowUpCount = 0;
    state.step3Triggered = false;
    state.step3EarlyWrapSent = false;
    state.step3WrapSent = false;
    state.hardStopSent = false;
    state.finishReminderTriggered = false;
    state.step3StartTranscriptIndex = 0;
    state.subtitleBlindMode = !isBenchmarkSession();
    state.subtitleTeleprompter = false;
    if (state.subtitlePeekTimerId) {
      clearTimeout(state.subtitlePeekTimerId);
      state.subtitlePeekTimerId = null;
    }
    syncSubtitleBlindUI();
    stopFinishCountdownReminder();
    state.transcript = [];
    state.pendingUserText = '';
    state.pendingAiText = '';
    state.recordedChunks = [];
    state.mixedRecordedChunks = [];
    state.scoringUserChunks = [];
    state.mediaRecorder = null;
    state.compressedRecordedBlobs = [];
    state.compressedAudioMime = '';
    state.mixRecDest = null;
    state.mixMicSource = null;
    state.mixMicGain = null;
    state.mixAiGain = null;
    state.aiMixQueue = [];
    state.aiMixQueueOffset = 0;
    state.hangoverChunks = 0;
    state.litCues = new Set();
    state.setupCompatLevel = 0;
    state.resumptionHandle = '';
    state.reconnectAttempts = 0;
    state.isReconnecting = false;
    state.manualStopping = false;
    state.goAwayPending = false;
    state.pendingStageInstruction = null;
    if (state.stageFlushTimerId) {
      clearTimeout(state.stageFlushTimerId);
      state.stageFlushTimerId = null;
    }
    state.isConfigExpandedInLive = false;
    state.isPaused = false;
    state.isMuted = false;
    state.audioGateUntilMs = 0;
    state.aiAudioEndMs = 0;
    state.aiTurnActive = false;
    state.bargeInStreak = 0;
    state.benchmarkDone = false;
    state.lastFailedAudio = null;
    state.idbPendingChunks = [];
    state.idbSeq = 0;
    state.idbTotalSamples = 0;
    state.reconnectAudioBuffer = [];
    state.silentKeepaliveCounter = 0;
    state.zeroMicChunks = 0;
    state.micWarningShown = false;
    state.sessionIsTrial = Boolean($('trialModeToggle') && $('trialModeToggle').checked);
    if ($('trialModeToggle')) $('trialModeToggle').disabled = true;
    $('autosaveStatus').textContent = state.sessionIsTrial ? '🧪 试验模式：本次不记档' : '实时自动存盘已就绪';
    resetPearlStats();
    renderCharacterStage();

    $('scoreCardSection').classList.add('hidden');
    $('scoreCardSection').innerHTML = '';
    $('transcriptBox').innerHTML = '';
    $('reconnectBanner').classList.add('hidden');
    $('manualReconnectBtn').classList.add('hidden');
    renderEchoAndScaffold();
    updateStepperUI();

    setConnStatus('connecting', '连接麦克风与 Gemini Live...');
    try {
      await initAudioPipeline();
      await openLiveWebSocket({ compatLevel: 0, isResume: false });
    } catch (e) {
      setConnStatus('error', '启动失败');
      alert(`启动失败：${e.message}`);
      cleanupRuntime();
      return;
    }

    state.isRunning = true;
    $('startBtn').classList.add('hidden');
    $('pauseBtn').classList.remove('hidden');
    $('muteBtn').classList.remove('hidden');
    $('muteBtn').textContent = '🔇 静音麦克风';
    $('finishBtn').classList.remove('hidden');
    syncStepperModeUI();
    applyFocusCollapseState();

    startAvatarAnimLoop();
    startTimer();
  }

  function safeSendClientContent(ws, payload) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    state.audioGateUntilMs = Date.now() + 350;
    setTimeout(() => {
      if (ws === state.ws && ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify(payload)); } catch {}
      }
    }, 50);
  }

  async function initAudioPipeline() {
    state.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const INLINE_WORKLET_CODE = `
      class PcmProcessor extends AudioWorkletProcessor {
        constructor() {
          super();
          this._targetRate = 16000;
          this._chunkSize = 3200;
          this._outBuffer = new Int16Array(this._chunkSize);
          this._outIndex = 0;
          this._srcRemainder = new Float32Array(0);
          this._srcPos = 0;
        }
        process(inputs) {
          const input = inputs[0];
          if (!input || !input[0] || input[0].length === 0) return true;
          const channel = input[0];
          const ratio = sampleRate / this._targetRate;
          const prevLen = this._srcRemainder.length;
          const combined = new Float32Array(prevLen + channel.length);
          if (prevLen > 0) combined.set(this._srcRemainder, 0);
          combined.set(channel, prevLen);
          let pos = this._srcPos;
          while (pos + 1 < combined.length) {
            const idx = Math.floor(pos);
            const frac = pos - idx;
            const sample = combined[idx] * (1 - frac) + combined[idx + 1] * frac;
            const clamped = Math.max(-1, Math.min(1, sample));
            this._outBuffer[this._outIndex++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
            if (this._outIndex >= this._chunkSize) {
              let sumSq = 0;
              for (let i = 0; i < this._chunkSize; i++) {
                const norm = this._outBuffer[i] / 32768;
                sumSq += norm * norm;
              }
              const rms = Math.sqrt(sumSq / this._chunkSize);
              const packet = this._outBuffer;
              this.port.postMessage({ pcm16: packet, rms }, [packet.buffer]);
              this._outBuffer = new Int16Array(this._chunkSize);
              this._outIndex = 0;
            }
            pos += ratio;
          }
          const consumed = Math.floor(pos);
          this._srcRemainder = combined.slice(consumed);
          this._srcPos = pos - consumed;
          return true;
        }
      }
      registerProcessor('pcm-processor', PcmProcessor);
    `;

    state.captureCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (state.captureCtx.state === 'suspended') {
      await state.captureCtx.resume();
    }
    const source = state.captureCtx.createMediaStreamSource(state.micStream);

    const handleMicPcmChunk = (pcm16, rms) => {
      if (state.isPaused) {
        state.micRms = 0;
        return;
      }

      const aiPlaying = state.activeAudioSources.length > 0;
      if (state.aiTurnActive && !aiPlaying && state.aiAudioEndMs > 0 && (Date.now() - state.aiAudioEndMs > 1800)) {
        state.aiTurnActive = false;
      }
      const inAiEchoTail = aiPlaying || state.aiTurnActive || (Date.now() - state.aiAudioEndMs < 400);
      state.micRms = state.isMuted ? 0 : rms;

      // Continuous two-way mixed recording (mic + AI playback) on an unbroken timeline
      const aiSamples = pullAiMixSamples(pcm16.length);
      const mixed = new Int16Array(pcm16.length);
      for (let i = 0; i < pcm16.length; i++) {
        const micVal = state.isMuted ? 0 : pcm16[i];
        const sum = Math.round(micVal + aiSamples[i] * 0.85);
        mixed[i] = sum > 32767 ? 32767 : (sum < -32768 ? -32768 : sum);
      }
      state.mixedRecordedChunks.push(mixed);
      if (!state.sessionIsTrial && state.sessionId) {
        state.idbPendingChunks.push(mixed);
        if (state.idbPendingChunks.length >= 25) {
          flushIdbAudioChunks();
        }
      }

      if (state.isMuted) {
        state.zeroMicChunks = 0;
        return;
      }

      if (!aiPlaying && rms < 0.0005) {
        state.zeroMicChunks += 1;
        if (state.zeroMicChunks >= 25 && !state.micWarningShown) {
          state.micWarningShown = true;
          appendTranscript('system', '⚠️ 连续 5 秒未检测到麦克风声音，请检查 Chrome 地址栏麦克风权限或系统默认输入设备！');
        }
      } else {
        state.zeroMicChunks = 0;
      }

      if (rms > 0.008 && !aiPlaying) {
        state.lastSpeechMs = Date.now();
        if (Date.now() >= state.excitedUntilMs && state.avatarMood !== 'listening') {
          setAvatarMood('listening', '正在认真听你说呢...');
        }
      }

      // Collect clean child-only active speech + 600ms hangover for Gemini pronunciation scoring
      if (!inAiEchoTail) {
        if (rms > 0.004) {
          state.hangoverChunks = 3;
        }
        if (state.hangoverChunks > 0) {
          state.scoringUserChunks.push(new Int16Array(pcm16));
          state.hangoverChunks--;
        }
      }

      // Half-duplex echo protection: while AI turn is active (or in 400ms tail), require 2 consecutive loud chunks (~400ms) to barge in
      if (inAiEchoTail) {
        if (rms > 0.08) {
          state.bargeInStreak += 1;
        } else {
          state.bargeInStreak = 0;
        }
        if (state.bargeInStreak < 2) {
          return;
        }
      } else {
        state.bargeInStreak = 0;
      }

      // If WebSocket is reconnecting, buffer active speech (up to 12s) so no half-sentence is lost
      if (!state.ws || state.ws.readyState !== WebSocket.OPEN || !state.setupDone) {
        if (state.isRunning && (rms > 0.004 || state.hangoverChunks > 0)) {
          state.reconnectAudioBuffer.push(new Int16Array(pcm16));
          if (state.reconnectAudioBuffer.length > 60) {
            state.reconnectAudioBuffer.shift();
          }
        }
        return;
      }

      if (Date.now() < state.audioGateUntilMs) return;

      const isSpeechOrVadTail = rms > 0.004 || state.hangoverChunks > 0 || (Date.now() - state.lastSpeechMs <= 3500);
      if (!isSpeechOrVadTail) {
        state.silentKeepaliveCounter = (state.silentKeepaliveCounter + 1) % 3;
        if (state.silentKeepaliveCounter !== 0) return;
      } else {
        state.silentKeepaliveCounter = 0;
      }

      if (state.ws.bufferedAmount > 65536) {
        return;
      }

      const b64 = int16ToBase64(pcm16);
      state.ws.send(JSON.stringify({
        realtimeInput: {
          audio: {
            mimeType: 'audio/pcm;rate=16000',
            data: b64,
          },
        },
      }));
    };

    const zeroGain = state.captureCtx.createGain();
    zeroGain.gain.value = 0;
    state.muteGain = zeroGain;

    let usedWorklet = false;
    if (state.captureCtx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
      let blobUrl = null;
      try {
        blobUrl = URL.createObjectURL(new Blob([INLINE_WORKLET_CODE], { type: 'application/javascript' }));
        await state.captureCtx.audioWorklet.addModule(blobUrl);
        state.workletNode = new AudioWorkletNode(state.captureCtx, 'pcm-processor');
        state.workletNode.port.onmessage = (event) => handleMicPcmChunk(event.data.pcm16, event.data.rms);
        source.connect(state.workletNode);
        state.workletNode.connect(zeroGain);
        zeroGain.connect(state.captureCtx.destination);
        usedWorklet = true;
      } catch {
        usedWorklet = false;
      } finally {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
      }
    }

    if (!usedWorklet) {
      const targetRate = 16000;
      const chunkSize = 3200;
      let outBuf = new Int16Array(chunkSize);
      let outIdx = 0;
      let rem = new Float32Array(0);
      let srcPos = 0;

      state.scriptNode = state.captureCtx.createScriptProcessor(4096, 1, 1);
      state.scriptNode.onaudioprocess = (ev) => {
        const channel = ev.inputBuffer.getChannelData(0);
        const ratio = state.captureCtx.sampleRate / targetRate;
        const combined = new Float32Array(rem.length + channel.length);
        if (rem.length > 0) combined.set(rem, 0);
        combined.set(channel, rem.length);
        let pos = srcPos;
        while (pos + 1 < combined.length) {
          const idx = Math.floor(pos);
          const frac = pos - idx;
          const s = combined[idx] * (1 - frac) + combined[idx + 1] * frac;
          const c = Math.max(-1, Math.min(1, s));
          outBuf[outIdx++] = c < 0 ? c * 0x8000 : c * 0x7fff;
          if (outIdx >= chunkSize) {
            let sumSq = 0;
            for (let i = 0; i < chunkSize; i++) {
              const n = outBuf[i] / 32768;
              sumSq += n * n;
            }
            handleMicPcmChunk(outBuf, Math.sqrt(sumSq / chunkSize));
            outBuf = new Int16Array(chunkSize);
            outIdx = 0;
          }
          pos += ratio;
        }
        const consumed = Math.floor(pos);
        rem = combined.slice(consumed);
        srcPos = pos - consumed;
      };
      source.connect(state.scriptNode);
      state.scriptNode.connect(zeroGain);
      zeroGain.connect(state.captureCtx.destination);
    }

    state.playCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (state.playCtx.state === 'suspended') {
      state.playCtx.resume().catch(() => {});
    }
    state.playAnalyser = state.playCtx.createAnalyser();
    state.playAnalyser.fftSize = 256;
    state.playAnalyser.smoothingTimeConstant = 0.55;
    state.playAnalyserBuf = new Uint8Array(state.playAnalyser.frequencyBinCount);
    state.playAnalyser.connect(state.playCtx.destination);
    state.nextPlayTime = state.playCtx.currentTime;

    try {
      state.mixRecDest = state.playCtx.createMediaStreamDestination();
      state.mixMicSource = state.playCtx.createMediaStreamSource(state.micStream);
      state.mixMicGain = state.playCtx.createGain();
      state.mixMicGain.gain.value = state.isMuted ? 0 : 1;
      state.mixAiGain = state.playCtx.createGain();
      state.mixAiGain.gain.value = 0.85;
      state.mixMicSource.connect(state.mixMicGain);
      state.mixMicGain.connect(state.mixRecDest);
      state.playAnalyser.connect(state.mixAiGain);
      state.mixAiGain.connect(state.mixRecDest);
      if (typeof MediaRecorder !== 'undefined') {
        const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
        const mime = (typeof MediaRecorder.isTypeSupported === 'function')
          ? candidates.find((m) => MediaRecorder.isTypeSupported(m))
          : '';
        const mr = new MediaRecorder(
          state.mixRecDest.stream,
          mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }
        );
        state.compressedAudioMime = mr.mimeType || mime || 'audio/webm';
        mr.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) state.compressedRecordedBlobs.push(e.data);
        };
        mr.start(2000);
        state.mediaRecorder = mr;
      }
    } catch (recErr) {
      console.warn('MediaRecorder init fallback to WAV:', recErr);
    }
  }

  function closeActiveWebSocket(code, reason) {
    const oldWs = state.ws;
    state.ws = null;
    if (!oldWs) return;
    oldWs.onopen = null;
    oldWs.onmessage = null;
    oldWs.onerror = null;
    oldWs.onclose = null;
    try {
      if (typeof code === 'number') oldWs.close(code, reason || '');
      else oldWs.close();
    } catch {}
  }

  function openLiveWebSocket({ compatLevel = 0, isResume = false, isFromPause = false } = {}) {
    return new Promise((resolve, reject) => {
      closeActiveWebSocket();
      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = (state.cloudMode || state.config.cloudManagedKey)
        ? `${wsProto}//${window.location.host}/ws/live`
        : `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(state.config.apiKey)}`;
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';
      const wsTextDecoder = new TextDecoder('utf-8');
      state.ws = ws;
      state.setupDone = false;
      state.setupCompatLevel = compatLevel;

      let settled = false;

      ws.onopen = () => {
        if (ws !== state.ws) return;
        const setupPayload = {
          setup: {
            model: state.config.liveModel || 'models/gemini-4-live',
            systemInstruction: {
              parts: [{ text: buildSystemInstruction() }],
            },
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: getEffectiveVoiceName(),
                  },
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
          },
        };

        if (compatLevel === 0) {
          setupPayload.setup.sessionResumption = state.resumptionHandle
            ? { handle: state.resumptionHandle }
            : {};
          setupPayload.setup.contextWindowCompression = {
            slidingWindow: {},
          };
        }

        if (compatLevel <= 1) {
          setupPayload.setup.realtimeInputConfig = {
            automaticActivityDetection: {
              disabled: false,
              silenceDurationMs: Number(state.config.silenceMs) || 1600,
            },
          };
        }

        ws.send(JSON.stringify(setupPayload));
      };

      ws.onmessage = (evt) => {
        if (ws !== state.ws) return;
        let rawText = '';
        if (typeof evt.data === 'string') {
          rawText = evt.data;
        } else if (evt.data instanceof ArrayBuffer) {
          rawText = wsTextDecoder.decode(new Uint8Array(evt.data));
        }
        if (!rawText) return;

        let msg;
        try {
          msg = JSON.parse(rawText);
        } catch {
          return;
        }

        if (msg.sessionResumptionUpdate && msg.sessionResumptionUpdate.newHandle && msg.sessionResumptionUpdate.resumable !== false) {
          state.resumptionHandle = msg.sessionResumptionUpdate.newHandle;
        }

        if (msg.goAway && state.isRunning && !state.goAwayPending && !state.isReconnecting) {
          state.goAwayPending = true;
          appendTranscript('system', '[系统] 即将到达单次长连接时限，正在准备无感切换新通道...');
          setTimeout(() => {
            if (state.isRunning && state.goAwayPending && !state.isReconnecting) {
              performSeamlessReconnect('长连接定时轮换，正在无感续接...');
            }
          }, state.activeAudioSources.length > 0 ? 1800 : 200);
        }

        if (msg.setupComplete !== undefined) {
          state.setupDone = true;
          state.isReconnecting = false;
          state.reconnectAttempts = 0;
          state.goAwayPending = false;
          $('reconnectBanner').classList.add('hidden');
          $('reconnectBanner').classList.remove('paused-mode');
          $('manualReconnectBtn').classList.add('hidden');
          setConnStatus('live', '实时语音已连接');
          if (!settled) {
            settled = true;
            resolve();
          }

          if (!isResume) {
            const childEn = state.config.childEnglishName || 'Lucus';
            const ctx = getEffectiveTopicContext();
            let firstTurnPrompt = `Hi Coach! ${ctx.openingPrompt} Say hello ONLY to ${childEn} and ask the first short question!`;
            if (state.mode !== 'exam' && (state.activeEchoTargets.length > 0 || getLastHighlightSentence())) {
              const first = state.activeEchoTargets[0];
              const lastHi = getLastHighlightSentence();
              const topicHint = ctx.hasCustom ? ctx.customExtra : (ctx.topic ? ctx.topic.title : "today's topic");
              const warmModel = first ? first.goodExample : lastHi;
              const warmCue = first ? first.targetCue : 'clean grammar';
              firstTurnPrompt = `Hi Coach! Say hello ONLY to ${childEn}. Start our quick 30-second Step 1 Warm-up: share ONE fun, clean positive example ("${warmModel}"${lastHi && first ? `, or mention his cool line from last time: "${lastHi}"` : ''}) tied to "${topicHint}", and ask ${childEn} to say a clean sentence with "${warmCue}" right now! Verify he gets the grammar right before moving into Step 2.`;
            }
            safeSendClientContent(ws, {
              clientContent: {
                turns: [{
                  role: 'user',
                  parts: [{ text: firstTurnPrompt }],
                }],
                turnComplete: true,
              },
            });
          } else {
            const bufferedSpeech = state.reconnectAudioBuffer.splice(0);
            const usedHandle = compatLevel === 0 && Boolean(state.resumptionHandle);
            const recentLines = state.transcript
              .filter((m) => m.role === 'boy' || m.role === 'ai')
              .slice(-6)
              .map((m) => `${m.role === 'boy' ? (state.config.childEnglishName || 'Lucus') : 'Coach'}: ${m.text}`)
              .join('\n');

            if (isFromPause) {
              appendTranscript('system', '▶️ 已恢复对话，倒计时继续！');
              const resumeText = usedHandle
                ? `[System]: ${state.config.childEnglishName || 'Lucus'} just returned from a short break. Warmly say "Welcome back!" and continue right where we paused without repeating your previous full turn.`
                : `[System]: ${state.config.childEnglishName || 'Lucus'} just returned from a short break at Step ${state.currentStep}. Recent context:\n${recentLines || '(just started)'}\nWarmly say "Welcome back!" and ask a natural next question.`;
              safeSendClientContent(ws, {
                clientContent: {
                  turns: [{ role: 'user', parts: [{ text: resumeText }] }],
                  turnComplete: true,
                },
              });
            } else {
              appendTranscript('system', bufferedSpeech.length > 0 ? `✅ 网络已恢复，正在补传断连期间的 ${Math.round(bufferedSpeech.length * 0.2)} 秒语音...` : '✅ 网络已自动恢复');
              if (!usedHandle && recentLines) {
                // Seed context silently without triggering a duplicate AI speech
                safeSendClientContent(ws, {
                  clientContent: {
                    turns: [{
                      role: 'user',
                      parts: [{ text: `[System Context Sync at Step ${state.currentStep}]:\n${recentLines}` }],
                    }],
                    turnComplete: false,
                  },
                });
              }
              if (bufferedSpeech.length > 0) {
                const startDelay = usedHandle ? 100 : 450;
                bufferedSpeech.forEach((chunk, idx) => {
                  setTimeout(() => {
                    if (ws === state.ws && ws.readyState === WebSocket.OPEN && state.setupDone && !state.isPaused) {
                      try {
                        ws.send(JSON.stringify({
                          realtimeInput: {
                            audio: {
                              mimeType: 'audio/pcm;rate=16000',
                              data: int16ToBase64(chunk),
                            },
                          },
                        }));
                      } catch {}
                    }
                  }, startDelay + idx * 60);
                });
              }
            }
          }
          return;
        }

        handleServerContent(msg);
      };

      ws.onerror = () => {
        if (ws !== state.ws) return;
        if (!settled && compatLevel < 2) {
          return;
        }
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket 连接 Google Live API 失败，请检查 Key、模型名称或代理设置。'));
        }
      };

      ws.onclose = async (evt) => {
        if (ws !== state.ws) return;
        if (!state.setupDone && compatLevel < 2) {
          const nextLevel = compatLevel + 1;
          setConnStatus('connecting', `兼容重连中 (级别 ${nextLevel})...`);
          try {
            await openLiveWebSocket({ compatLevel: nextLevel, isResume, isFromPause });
            if (!settled) {
              settled = true;
              resolve();
            }
          } catch (err) {
            if (!settled) {
              settled = true;
              reject(err);
            }
          }
          return;
        }

        if (!settled) {
          settled = true;
          reject(new Error(`连接关闭 (${evt.code}): ${evt.reason || '请检查网络与模型权限'}`));
          return;
        }

        if (state.isRunning && !state.manualStopping && !state.isPaused && !state.isReconnecting) {
          handleUnexpectedDisconnect(evt.code);
        }
      };
    });
  }

  function handleUnexpectedDisconnect(code) {
    commitPendingTurns();
    flushIdbAudioChunks();
    setConnStatus('error', `连接波动 (${code})`);
    $('reconnectBanner').classList.remove('hidden');

    if (state.reconnectAttempts < 5) {
      state.reconnectAttempts += 1;
      const attempt = state.reconnectAttempts;
      const delayMs = [1000, 2000, 3500, 5000, 7000][attempt - 1] || 5000;
      const msgText = `⚡ 连接意外中断 (code=${code})，正在自动重连（第 ${attempt}/5 次）...`;
      $('reconnectBannerText').textContent = msgText;
      $('manualReconnectBtn').classList.add('hidden');
      appendTranscript('system', msgText);
      autosaveSession();
      if (state.reconnectTimerId) clearTimeout(state.reconnectTimerId);
      state.reconnectTimerId = setTimeout(() => {
        performSeamlessReconnect(`正在第 ${attempt}/5 次重连...`);
      }, delayMs);
    } else {
      const failText = `⚠️ 自动重连 5 次未成功 (code=${code})。请检查代理网络后点右侧重连，或直接结束并打分。`;
      $('reconnectBannerText').textContent = failText;
      $('manualReconnectBtn').classList.remove('hidden');
      appendTranscript('system', failText);
      autosaveSession();
    }
  }

  async function performSeamlessReconnect(statusMsg, opts = {}) {
    if (!state.isRunning || state.manualStopping || state.isPaused) return;
    state.isReconnecting = true;
    $('reconnectBanner').classList.remove('hidden');
    $('reconnectBanner').classList.remove('paused-mode');
    $('reconnectBannerText').textContent = statusMsg || '🔄 正在重新连接...';
    $('manualReconnectBtn').classList.add('hidden');
    setConnStatus('connecting', '自动重连中...');

    closeActiveWebSocket();

    try {
      await openLiveWebSocket({ compatLevel: 0, isResume: true, isFromPause: Boolean(opts.isFromPause) });
    } catch (e) {
      state.isReconnecting = false;
      if (state.isRunning && !state.manualStopping && !state.isPaused) {
        handleUnexpectedDisconnect('retry_err');
      }
    }
  }

  function handleServerContent(msg) {
    const sc = msg.serverContent;
    if (!sc) return;

    if (sc.interrupted) {
      state.aiTurnActive = false;
      flushPlayback();
    }

    if (sc.inputTranscription && sc.inputTranscription.text) {
      state.pendingUserText += sc.inputTranscription.text;
      updateLiveBubble('boy', state.pendingUserText);
      detectCuesInText(state.pendingUserText);
    }

    if (sc.outputTranscription && sc.outputTranscription.text) {
      state.pendingAiText += sc.outputTranscription.text;
      updateLiveBubble('ai', state.pendingAiText);
    }

    if (sc.modelTurn && Array.isArray(sc.modelTurn.parts)) {
      sc.modelTurn.parts.forEach((part) => {
        if (part.inlineData && part.inlineData.data && String(part.inlineData.mimeType || '').startsWith('audio/pcm')) {
          playPcm24kBase64(part.inlineData.data);
        }
      });
    }

    if (sc.turnComplete) {
      state.aiTurnActive = false;
      commitPendingTurns();
      schedulePendingStageFlush();
    }
  }

  function schedulePendingStageFlush() {
    if (!state.pendingStageInstruction || state.isPaused) return;
    if (state.stageFlushTimerId) {
      clearTimeout(state.stageFlushTimerId);
      state.stageFlushTimerId = null;
    }
    const tick = () => {
      state.stageFlushTimerId = null;
      if (!state.pendingStageInstruction || state.isPaused || !state.isRunning) return;
      if (state.activeAudioSources.length > 0) {
        state.stageFlushTimerId = setTimeout(tick, 250);
        return;
      }
      const queued = state.pendingStageInstruction;
      state.pendingStageInstruction = null;
      state.stageFlushTimerId = setTimeout(() => {
        state.stageFlushTimerId = null;
        if (typeof queued === 'string') {
          sendQuietStageTransition(queued);
        } else if (queued && queued.instruction) {
          sendQuietStageTransition(queued.instruction, { silent: queued.silent });
        }
      }, 350);
    };
    state.stageFlushTimerId = setTimeout(tick, 250);
  }

  function commitPendingTurns() {
    let added = false;
    const finalizedBoyText = state.pendingUserText.trim();
    if (finalizedBoyText) {
      state.transcript.push({ role: 'boy', text: finalizedBoyText, t: state.elapsedSec });
      state.pendingUserText = '';
      added = true;
      evaluateBoyTurnBonuses(finalizedBoyText);
      if (state.hardStopSent && state.ws && state.ws.readyState === WebSocket.OPEN && state.setupDone) {
        safeSendClientContent(state.ws, {
          clientContent: {
            turns: [{
              role: 'user',
              parts: [{
                text: `[HARD STOP REMINDER — do NOT speak yet; apply on NEXT reply]: The 12-minute session is OVER. Reply with ONE warm goodbye sentence ONLY (e.g., "Yes, we are all done for today! Bye-bye, ${state.config.childEnglishName || 'Lucus'}!") and NEVER ask any new question.`,
              }],
            }],
            turnComplete: false,
          },
        });
      } else if (state.currentStep === 1 && !state.step2Entered) {
        state.step1BoyTurns += 1;
        const hit = detectStep2CoachingHint(finalizedBoyText);
        const boyWords = (finalizedBoyText.match(/[a-zA-Z]+(?:'[a-zA-Z]+)?/g) || []).length;
        const childEn = state.config.childEnglishName || 'Lucus';
        if (state.mode === 'modeB') {
          if (hit && state.step1BoyTurns < 3 && state.ws && state.ws.readyState === WebSocket.OPEN && state.setupDone) {
            state.awaitingRepairVerify = true;
            state.step1PendingAutoAdvance = null;
            safeSendClientContent(state.ws, {
              clientContent: {
                turns: [{
                  role: 'user',
                  parts: [{
                    text: `[Coach Silent Note — do NOT speak yet]: In Mode B PK Warm-up, ${childEn} slipped on (${hit.hint}). Do NOT praise as right! Ask ONLY a 5-second positive binary check and STOP immediately (do NOT ask the next question in the same turn) so he can say it cleanly.`,
                  }],
                }],
                turnComplete: false,
              },
            });
          } else if (!hit && boyWords >= 4) {
            state.awaitingRepairVerify = false;
            state.step1CleanTurns += 1;
            if (state.step1CleanTurns >= 2) {
              state.step1PendingAutoAdvance = {
                reasonText: '⚡ 快问 PK 过关！进入 7.5 分钟五图乒乓对打！',
                awardWarmup: true,
                force: false,
              };
            }
          } else if (state.step1BoyTurns >= 3) {
            state.awaitingRepairVerify = false;
            state.step1PendingAutoAdvance = {
              reasonText: '🏓 热身结束，进入五图乒乓对打！',
              awardWarmup: state.step1CleanTurns >= 1,
              force: true,
            };
          }
        } else {
          if (hit && state.step1BoyTurns < 2 && state.ws && state.ws.readyState === WebSocket.OPEN && state.setupDone) {
            state.awaitingRepairVerify = true;
            state.step1PendingAutoAdvance = null;
            safeSendClientContent(state.ws, {
              clientContent: {
                turns: [{
                  role: 'user',
                  parts: [{
                    text: `[Coach Silent Note — do NOT speak yet; apply on your NEXT reply]: In Step 1 Warm-up, ${childEn} just said "${finalizedBoyText.slice(0, 120)}", which still slipped on (${hit.hint}). Do NOT praise it as right! Warmly say "Almost! Try saying: '${state.activeEchoTargets[0]?.goodExample || ''}'" and let him say it cleanly once before starting Step 2.`,
                  }],
                }],
                turnComplete: false,
              },
            });
          } else if (!hit && boyWords >= 4) {
            state.step1PendingAutoAdvance = {
              reasonText: '✅ 好句热身过关！进入 11 分钟小专家访谈！',
              awardWarmup: true,
              force: false,
            };
          } else if (state.step1BoyTurns >= 2) {
            state.step1PendingAutoAdvance = {
              reasonText: '💬 热身结束，进入小专家访谈！',
              awardWarmup: false,
              force: true,
            };
          }
        }
      } else if (state.mode !== 'exam' && state.currentStep === 2) {
        state.step2CoachTurnsSinceNudge += 1;
        const hit = detectStep2CoachingHint(finalizedBoyText);
        const childEn = state.config.childEnglishName || 'Lucus';
        if (state.ws && state.ws.readyState === WebSocket.OPEN && state.setupDone) {
          if (hit && state.awaitingRepairVerify && state.repairFollowUpCount < 2) {
            state.repairFollowUpCount += 1;
            state.step2CoachTurnsSinceNudge = 0;
            safeSendClientContent(state.ws, {
              clientContent: {
                turns: [{
                  role: 'user',
                  parts: [{
                    text: `[Coach Silent Note — do NOT speak yet; apply on your NEXT reply]: ${childEn} just said "${finalizedBoyText.slice(0, 140)}", which STILL has the error (${hit.hint}). DO NOT praise it or pretend he got it right! Warmly say "Almost!" and give a clear Level 2 binary choice (or model the exact clean sentence once) until he nails it.`,
                  }],
                }],
                turnComplete: false,
              },
            });
          } else if (hit && state.step2CoachTurnsSinceNudge >= 2) {
            state.step2CoachTurnsSinceNudge = 0;
            state.awaitingRepairVerify = true;
            state.repairFollowUpCount = 0;
            safeSendClientContent(state.ws, {
              clientContent: {
                turns: [{
                  role: 'user',
                  parts: [{
                    text: `[Coach Silent Note — do NOT speak yet; apply on your NEXT reply]: On his last turn, ${childEn} said "${finalizedBoyText.slice(0, 140)}" (issue: ${hit.hint}). React warmly to his story first, skip generic praise, and briefly give a gentle open hint so he can fix it himself. Verify his repair on the next turn before praising. Stay in Step 2 until [System Stage Update].`,
                  }],
                }],
                turnComplete: false,
              },
            });
          } else {
            if (!hit) {
              state.awaitingRepairVerify = false;
              state.repairFollowUpCount = 0;
            }
            if (state.step2CoachTurnsSinceNudge >= 3) {
              state.step2CoachTurnsSinceNudge = 0;
              const remStr = formatTimeMMSS(Math.max(0, getSessionTargetSec() - state.elapsedSec));
              const focusCue = state.activeEchoTargets[0]?.targetCue || 'comparative/past tense';
              const modeRule = state.mode === 'modeB'
                ? 'Mode B Ping-Pong: cover the remaining uncovered picture cards, NEVER repeat an already-asked question, keep turns to 2 short sentences + 1 crisp question, and invite him to ask YOU a question if he has not asked one recently.'
                : 'Mode A Little Expert: if he skipped your last question, playfully pull him back to answer it in 1 sentence first; otherwise follow his current thread with ONE concrete short-answer question (avoid random unrelated A-or-B spam); listen on live audio for spoken tense/modal slips.';
              safeSendClientContent(state.ws, {
                clientContent: {
                  turns: [{
                    role: 'user',
                    parts: [{
                      text: `[State: ${state.mode} Step 2 | Left ${remStr} | Watch: ${focusCue} | ${modeRule} | Never wrap up early or use generic praise openers.]`,
                    }],
                  }],
                  turnComplete: false,
                },
              });
            }
          }
        }
      }
    }
    const finalizedAiText = state.pendingAiText.trim();
    if (finalizedAiText) {
      state.transcript.push({ role: 'ai', text: finalizedAiText, t: state.elapsedSec });
      state.pendingAiText = '';
      added = true;
      if (state.currentStep === 1 && !state.step2Entered && state.step1PendingAutoAdvance) {
        const pending = state.step1PendingAutoAdvance;
        const aiAskedRepair = /\b(almost|try saying|quick check|not quite|say it again|try again|repeat after|let's fix)\b/i.test(finalizedAiText);
        if (aiAskedRepair && !pending.force) {
          state.step1PendingAutoAdvance = null;
          state.awaitingRepairVerify = true;
          if (state.mode === 'modeB' && state.step1CleanTurns > 0) {
            state.step1CleanTurns -= 1;
          }
        } else {
          state.step1PendingAutoAdvance = null;
          state.awaitingRepairVerify = false;
          const aiAlreadyStartedStep2 = /\b(now,?\s+let's|let's start|step 2|part 2|designing|picture cards|would you build|first room)\b/i.test(finalizedAiText);
          maybeAdvanceToStep2(pending.reasonText, !aiAlreadyStartedStep2, {
            awardWarmup: pending.awardWarmup,
            silentTransition: false,
          });
        }
      }
      if (isBenchmarkSession() && !state.benchmarkDone && /\b(end of the test|end of today'?s test|all finished for now)\b/i.test(finalizedAiText)) {
        state.benchmarkDone = true;
        updateLiveStageSignal(true);
        appendTranscript('system', '✅ 10 题月考基线已全部答完！请点击上方「🏁 结束打分」保存录音并查看报告。');
        const overlay = $('finishCountdownOverlay');
        const badgeEl = overlay ? overlay.querySelector('.finish-countdown-badge') : null;
        const numEl = $('finishCountdownNum');
        const tipEl = $('finishCountdownTip');
        if (overlay && numEl && tipEl) {
          if (badgeEl) badgeEl.textContent = '✅ 10 题月考基线已完成';
          overlay.classList.remove('hidden');
          overlay.classList.add('done');
          numEl.textContent = '✅';
          tipEl.textContent = '请点击上方「🏁 结束打分」保存录音并生成报告';
        }
        playRewardChime();
      }
    }
    removeLiveBubbles();
    if (added) {
      renderTranscript();
      autosaveSession();
    }
  }

  function updateLiveBubble(role, text) {
    const box = $('transcriptBox');
    const id = `live-bubble-${role}`;
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = `msg ${role}`;
      box.appendChild(el);
    }
    const label = role === 'boy' ? (state.config.childEnglishName || 'Lucus') : 'AI Coach';
    el.innerHTML = `<div class="msg-meta">${escapeHtml(label)} · 实时识别中</div><div>${escapeHtml(text)}</div>`;
    box.scrollTop = box.scrollHeight;
  }

  function removeLiveBubbles() {
    ['live-bubble-boy', 'live-bubble-ai'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
  }

  function appendTranscript(role, text) {
    state.transcript.push({ role, text, t: state.elapsedSec });
    renderTranscript();
  }

  function renderTranscript() {
    const box = $('transcriptBox');
    box.innerHTML = state.transcript.map((m) => {
      const cls = m.role === 'boy' ? 'boy' : (m.role === 'system' ? 'system' : 'ai');
      const label = m.role === 'boy' ? (state.config.childEnglishName || 'Lucus') : (m.role === 'system' ? '系统' : 'AI Coach');
      return `<div class="msg ${cls}"><div class="msg-meta">${escapeHtml(label)} · ${formatTimeMMSS(m.t || 0)}</div><div>${escapeHtml(m.text)}</div></div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function sendManualNudge() {
    const input = $('nudgeInput');
    const text = input.value.trim();
    if (!text) return;
    if (!state.ws || state.ws.readyState !== WebSocket.OPEN || !state.setupDone) {
      alert('当前未在实时语音连接中。');
      return;
    }
    safeSendClientContent(state.ws, {
      clientContent: {
        turns: [{ role: 'user', parts: [{ text: `[Parent silent cue to Coach]: ${text}` }] }],
        turnComplete: true,
      },
    });
    input.value = '';
    appendTranscript('system', `[家长提示已发送] ${text}`);
  }

  function togglePause() {
    if (!state.isRunning) return;
    if (!state.isPaused) {
      state.isPaused = true;
      if (state.mixMicGain) state.mixMicGain.gain.value = 0;
      if (state.mediaRecorder && state.mediaRecorder.state === 'recording') {
        try { state.mediaRecorder.pause(); } catch {}
      }
      commitPendingTurns();
      flushIdbAudioChunks();
      flushPlayback();
      state.reconnectAudioBuffer = [];
      if (state.reconnectTimerId) {
        clearTimeout(state.reconnectTimerId);
        state.reconnectTimerId = null;
      }
      if (state.stageFlushTimerId) {
        clearTimeout(state.stageFlushTimerId);
        state.stageFlushTimerId = null;
      }
      closeActiveWebSocket(1000, 'user_paused');
      state.setupDone = false;
      $('reconnectBanner').classList.remove('hidden');
      $('reconnectBanner').classList.add('paused-mode');
      $('reconnectBannerText').textContent = '☕ 对话已暂停（倒计时已冻结），回来后点「▶️ 继续对话」即可接着聊';
      $('manualReconnectBtn').classList.add('hidden');
      setConnStatus('idle', '已暂停休息');
      setAvatarMood('idle', '☕ 休息暂停中，等你回来接着聊！');
      appendTranscript('system', '⏸️ 对话已暂停（倒计时已冻结，可放心离开）');
      syncActiveSessionBar();
    } else {
      state.isPaused = false;
      if (state.mixMicGain) state.mixMicGain.gain.value = state.isMuted ? 0 : 1;
      if (state.mediaRecorder && state.mediaRecorder.state === 'paused') {
        try { state.mediaRecorder.resume(); } catch {}
      }
      state.reconnectAttempts = 0;
      $('reconnectBanner').classList.remove('paused-mode');
      syncActiveSessionBar();
      performSeamlessReconnect('▶️ 正在恢复语音连接...', { isFromPause: true });
    }
  }

  function toggleMute() {
    state.isMuted = !state.isMuted;
    if (state.mixMicGain) {
      state.mixMicGain.gain.value = (state.isMuted || state.isPaused) ? 0 : 1;
    }
    $('muteBtn').textContent = state.isMuted ? '🎙️ 恢复麦克风' : '🔇 静音麦克风';
    syncActiveSessionBar();
  }

  // ---------------- Timer & 4-Step State Machine ----------------
  function startTimer() {
    stopTimer();
    const targetSec = getSessionTargetSec();
    const initFormatted = formatTimeMMSS(targetSec);
    $('countdownTimer').textContent = initFormatted;
    if ($('activeCountdown')) $('activeCountdown').textContent = initFormatted;
    state.timerId = setInterval(() => {
      if (state.isPaused) return;
      state.elapsedSec++;
      const remain = Math.max(0, targetSec - state.elapsedSec);
      const formatted = formatTimeMMSS(remain);
      $('countdownTimer').textContent = formatted;
      if ($('activeCountdown')) $('activeCountdown').textContent = formatted;
      updateLiveStageSignal(false);

      const boySpeakingNow = state.pendingUserText.trim().length > 0
        || state.activeAudioSources.length > 0
        || (Date.now() - state.lastSpeechMs < 2500);

      if (state.mode === 'modeB' && state.elapsedSec >= 120 && state.currentStep === 1 && !state.step2Entered) {
        if ((!state.awaitingRepairVerify && !boySpeakingNow) || state.elapsedSec >= 150) {
          state.awaitingRepairVerify = false;
          maybeAdvanceToStep2('🏓 2 分钟快问 PK 结束，进入五图乒乓对打！', true, {
            awardWarmup: state.step1CleanTurns >= 1,
            silentTransition: true,
          });
        }
      } else if (state.mode === 'modeA' && state.elapsedSec >= 75 && state.currentStep === 1 && !state.step2Entered) {
        if ((!state.awaitingRepairVerify && !boySpeakingNow) || state.elapsedSec >= 100) {
          state.awaitingRepairVerify = false;
          maybeAdvanceToStep2('💬 进入 11 分钟小专家访谈！', true, {
            awardWarmup: false,
            silentTransition: true,
          });
        }
      } else if (state.mode === 'modeB' && state.elapsedSec === 570 && !state.step3Triggered) {
        triggerStep3Review(false);
      } else if (state.mode !== 'exam' && state.mode !== 'modeB' && state.elapsedSec === 630 && !state.step3EarlyWrapSent) {
        state.step3EarlyWrapSent = true;
        const childEn = state.config.childEnglishName || 'Lucus';
        sendQuietStageTransition(
          `1.5 minutes left! Naturally let ${childEn} know we have time for ONE last room or detail before finishing up, so he can wrap up smoothly.`,
          { silent: true }
        );
      } else if (state.mode !== 'exam' && state.elapsedSec === 690 && !state.step3WrapSent) {
        state.step3WrapSent = true;
        const childEn = state.config.childEnglishName || 'Lucus';
        sendQuietStageTransition(
          `30 seconds left! Wrap up the current point warmly, praise ONE real clean sentence ${childEn} actually said today, and get ready to say goodbye.`,
          { silent: true }
        );
      } else if (remain === 0 && !state.finishReminderTriggered) {
        state.finishReminderTriggered = true;
        if (state.mode !== 'exam' && !state.hardStopSent) {
          state.hardStopSent = true;
          sendQuietStageTransition(
            'HARD STOP — TIME IS UP! The 12-minute training is finished. Do NOT ask any new question or open any new topic. Reply with ONE warm goodbye sentence ONLY and stop.',
            { silent: true }
          );
        }
        startFinishCountdownReminder();
      }
    }, 1000);
  }

  function maybeAdvanceToStep2(reasonText, notifyAi, opts = {}) {
    if (state.currentStep !== 1 || state.step2Entered) return;
    state.currentStep = 2;
    state.step2Entered = true;
    state.step2CoachTurnsSinceNudge = 0;
    renderEchoAndScaffold();
    updateStepperUI();
    syncActiveSessionBar();
    updateLiveStageSignal(true);
    appendTranscript('system', reasonText || '✅ 热身完成，已进入主训练！');
    if (state.mode !== 'exam' && opts.awardWarmup !== false && !state.pearlStats.warmupBonus) {
      state.pearlStats.warmupBonus = 1;
      awardPearl('🎯 热身通关！+1', 1);
    }
    if (notifyAi) {
      sendQuietStageTransition(getEffectiveTopicContext().step2TransitionPrompt, { silent: Boolean(opts.silentTransition) });
    }
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startFinishCountdownReminder() {
    stopFinishCountdownReminder();
    const overlay = $('finishCountdownOverlay');
    const badgeEl = overlay ? overlay.querySelector('.finish-countdown-badge') : null;
    const numEl = $('finishCountdownNum');
    const tipEl = $('finishCountdownTip');
    if (!overlay || !numEl || !tipEl) return;

    const isBm = isBenchmarkSession();
    if (badgeEl) badgeEl.textContent = isBm ? '⏰ 8 分钟月考时间到' : '⏰ 12 分钟训练完成';
    state.finishCountdownSec = 10;
    overlay.classList.remove('hidden', 'done');
    numEl.textContent = '10';
    tipEl.textContent = isBm ? '8 分钟参考时限已到，准备点「结束打分」' : '12 分钟已到，准备收尾并点「结束并打分」';
    playRewardChime();

    state.finishCountdownTimerId = setInterval(() => {
      if (!state.isRunning) {
        stopFinishCountdownReminder();
        return;
      }
      if (state.isPaused) return;
      state.finishCountdownSec -= 1;
      if (state.finishCountdownSec > 0) {
        numEl.textContent = String(state.finishCountdownSec);
      } else {
        clearInterval(state.finishCountdownTimerId);
        state.finishCountdownTimerId = null;
        overlay.classList.add('done');
        numEl.textContent = '⏰';
        tipEl.textContent = '时间到！请点击「结束并打分」查看报告';
        appendTranscript('system', isBm ? '⏰ 8 分钟月考参考时间已到，可以点击「结束打分」生成本场报告！' : '⏰ 12 分钟训练已到，可以点击「结束并打分」生成本场报告！');
        playRewardChime();
      }
    }, 1000);
  }

  function stopFinishCountdownReminder() {
    if (state.finishCountdownTimerId) {
      clearInterval(state.finishCountdownTimerId);
      state.finishCountdownTimerId = null;
    }
    state.finishCountdownSec = 0;
    const overlay = $('finishCountdownOverlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.classList.remove('done');
    }
  }

  function updateStepperUI() {
    document.querySelectorAll('#stepper .step').forEach((el) => {
      const s = Number(el.dataset.step);
      el.classList.remove('active', 'done');
      if (s < state.currentStep) el.classList.add('done');
      else if (s === state.currentStep) el.classList.add('active');
    });
    syncMoodBadgeProgress();
  }

  function updateLiveStageSignal(flash = false) {
    const el = $('liveStageSignal');
    if (!el) return;
    if (!state.isRunning) {
      el.classList.add('hidden');
      el.classList.remove('stage-flash');
      return;
    }
    const step = state.currentStep || 1;
    el.classList.remove('hidden');
    el.dataset.stage = String(step);
    const remain = Math.max(0, getSessionTargetSec() - state.elapsedSec);
    if (isBenchmarkSession()) {
      el.textContent = state.benchmarkDone
        ? '✅ 月考基线 10 题已完成 · 请点击「🏁 结束打分」保存录音并查看报告'
        : `📏 月考基线 v1 进行中（固定 10 题，参考剩余 ${formatTimeMMSS(remain)}）`;
    } else if (state.mode === 'exam') {
      el.textContent = `📝 全真模考进行中 · 请按考官引导完成全部题目（剩余 ${formatTimeMMSS(remain)}）`;
    } else if (state.mode === 'modeB') {
      if (step === 1) {
        el.textContent = '⚡ 第 1/3 阶段 · 2 分钟快问 PK（二选一短句对比）';
      } else if (step === 2) {
        const toStep3 = Math.max(0, 570 - state.elapsedSec);
        el.textContent = `🏓 第 2/3 阶段 · 7.5 分钟五图乒乓对打（距敲定方案还有 ${formatTimeMMSS(toStep3)}）`;
      } else if (step === 3) {
        el.textContent = `🏆 第 3/3 阶段 · 敲定唯一最佳方案并陈述理由（剩余 ${formatTimeMMSS(remain)}）`;
      } else {
        el.textContent = '📊 自动打分与归档中...';
      }
    } else if (step === 1) {
      el.textContent = '🎯 第 1/2 阶段 · 1 分钟正例短热身（说对 1 句即开聊）';
    } else if (step === 2) {
      if (state.elapsedSec >= 690) {
        el.textContent = `🏁 即将收尾（剩余 ${formatTimeMMSS(remain)}）`;
      } else {
        el.textContent = `💬 第 2/2 阶段 · 11 分钟小专家清晰表达访谈（剩余 ${formatTimeMMSS(remain)}）`;
      }
    } else {
      el.textContent = '📊 自动打分与归档中...';
    }
    if (flash) {
      el.classList.remove('stage-flash');
      void el.offsetWidth;
      el.classList.add('stage-flash');
      playRewardChime();
      setTimeout(() => {
        if (el) el.classList.remove('stage-flash');
      }, 1600);
    }
  }

  function sendQuietStageTransition(instruction, opts = {}) {
    const silent = Boolean(opts && opts.silent);
    if (
      state.isPaused ||
      (!silent && (
        state.activeAudioSources.length > 0 ||
        state.pendingUserText.trim().length > 0 ||
        (Date.now() - state.lastSpeechMs < 2500)
      ))
    ) {
      state.pendingStageInstruction = { instruction, silent };
      return;
    }
    if (state.ws && state.ws.readyState === WebSocket.OPEN && state.setupDone) {
      const prefix = silent
        ? '[System Stage Update — do NOT interrupt or speak yet; let the child finish answering your current question, then smoothly apply this on your NEXT reply]: '
        : '[System Stage Update]: ';
      safeSendClientContent(state.ws, {
        clientContent: {
          turns: [{ role: 'user', parts: [{ text: `${prefix}${instruction}` }] }],
          turnComplete: !silent,
        },
      });
    }
  }

  function triggerStep3Review(manual) {
    if (state.mode !== 'modeB') return;
    state.step3Triggered = true;
    state.currentStep = 3;
    state.step3StartTranscriptIndex = state.transcript.length;
    updateStepperUI();
    syncActiveSessionBar();
    updateLiveStageSignal(true);
    const childEn = state.config.childEnglishName || 'Lucus';
    sendQuietStageTransition(
      `Time for Step 3: Final Decision (2.5 minutes left)! Help ${childEn} agree with you on the ONE single best option from the 5 picture cards, then ask him to give 2-3 sentences in his OWN words explaining why it is the best choice. Do NOT wrap up or say goodbye until you receive the 30-second wrap-up update.`,
      { silent: !manual }
    );
    appendTranscript(
      'system',
      manual
        ? '🏆 [已手动切换至第 3 阶段：敲定唯一最佳方案（2.5 分钟共识陈述）]'
        : '🏆 已自动进入第 3 阶段：敲定唯一最佳方案（2.5 分钟共识陈述）！'
    );
  }

  // ---------------- Audio Utilities (24k Playback + 16k WAV Mix/Encode) ----------------
  function resample24kTo16k(int16Arr24k) {
    const outLen = Math.floor((int16Arr24k.length * 2) / 3);
    if (outLen <= 0) return new Int16Array(0);
    const out = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const pos = i * 1.5;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = int16Arr24k[idx];
      const s1 = idx + 1 < int16Arr24k.length ? int16Arr24k[idx + 1] : s0;
      out[i] = Math.round(s0 * (1 - frac) + s1 * frac);
    }
    return out;
  }

  function pullAiMixSamples(count) {
    const out = new Int16Array(count);
    let written = 0;
    while (written < count && state.aiMixQueue.length > 0) {
      const head = state.aiMixQueue[0];
      const avail = head.length - state.aiMixQueueOffset;
      const take = Math.min(avail, count - written);
      out.set(head.subarray(state.aiMixQueueOffset, state.aiMixQueueOffset + take), written);
      written += take;
      state.aiMixQueueOffset += take;
      if (state.aiMixQueueOffset >= head.length) {
        state.aiMixQueue.shift();
        state.aiMixQueueOffset = 0;
      }
    }
    return out;
  }

  function playPcm24kBase64(b64) {
    if (!state.playCtx) return;
    if (state.playCtx.state === 'suspended') {
      state.playCtx.resume().catch(() => {});
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const view = new DataView(bytes.buffer);
    const samples = bytes.length / 2;
    const floatBuf = new Float32Array(samples);
    const int16Buf24k = new Int16Array(samples);
    for (let i = 0; i < samples; i++) {
      const sample16 = view.getInt16(i * 2, true);
      int16Buf24k[i] = sample16;
      floatBuf[i] = sample16 / 32768;
    }

    if (state.isRunning && !state.isPaused) {
      const resampled = resample24kTo16k(int16Buf24k);
      if (resampled.length > 0) {
        state.aiMixQueue.push(resampled);
      }
    }

    const audioBuffer = state.playCtx.createBuffer(1, samples, 24000);
    audioBuffer.copyToChannel(floatBuf, 0);
    const src = state.playCtx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(state.playAnalyser || state.playCtx.destination);

    const now = state.playCtx.currentTime;
    const isFreshTurn = !state.aiTurnActive && state.activeAudioSources.length === 0;
    state.aiTurnActive = true;
    if (state.activeAudioSources.length === 0 || state.nextPlayTime < now) {
      // 260ms initial jitter buffer for fresh AI turn; gentle 80ms recovery on mid-turn underrun
      const cushion = isFreshTurn ? 0.26 : 0.08;
      state.nextPlayTime = now + cushion;
    }
    src.start(state.nextPlayTime);
    state.nextPlayTime += audioBuffer.duration;

    state.activeAudioSources.push(src);
    $('aiSpeakingPill').textContent = 'AI 正在说话...';
    $('aiSpeakingPill').classList.add('active');
    src.onended = () => {
      state.activeAudioSources = state.activeAudioSources.filter((s) => s !== src);
      if (state.activeAudioSources.length === 0) {
        state.aiAudioEndMs = Date.now();
        $('aiSpeakingPill').textContent = '轮到孩子开口';
        $('aiSpeakingPill').classList.remove('active');
      }
    };
  }

  function flushPlayback() {
    state.activeAudioSources.forEach((s) => {
      try { s.stop(); } catch {}
    });
    state.activeAudioSources = [];
    state.aiTurnActive = false;
    state.bargeInStreak = 0;
    state.aiMixQueue = [];
    state.aiMixQueueOffset = 0;
    state.aiAudioEndMs = Date.now();
    if (state.playCtx) state.nextPlayTime = state.playCtx.currentTime;
    $('aiSpeakingPill').textContent = '等待中';
    $('aiSpeakingPill').classList.remove('active');
  }

  function int16ToBase64(int16Arr) {
    const bytes = new Uint8Array(int16Arr.buffer, int16Arr.byteOffset, int16Arr.byteLength);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function encodeWav16k(chunks, sampleRate = 16000) {
    const totalSamples = chunks.reduce((acc, c) => acc + c.length, 0);
    if (totalSamples === 0) return null;
    const dataLen = totalSamples * 2;
    const buffer = new ArrayBuffer(44 + dataLen);
    const view = new DataView(buffer);

    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM
    view.setUint16(20, 1, true);  // linear PCM
    view.setUint16(22, 1, true);  // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataLen, true);

    let offset = 44;
    chunks.forEach((chunk) => {
      for (let i = 0; i < chunk.length; i++) {
        view.setInt16(offset, chunk[i], true);
        offset += 2;
      }
    });

    return new Blob([buffer], { type: 'audio/wav' });
  }

  function concatInt16Chunks(chunks) {
    const total = chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Int16Array(total);
    let offset = 0;
    chunks.forEach((c) => {
      merged.set(c, offset);
      offset += c.length;
    });
    return merged;
  }

  function downsampleChunks16kToWavBlob(chunks16k, use12k) {
    if (!chunks16k || chunks16k.length === 0) return null;
    if (!use12k) return encodeWav16k(chunks16k, 16000);
    const ds12k = chunks16k.map((c) => {
      const outLen = Math.floor((c.length * 3) / 4);
      const out = new Int16Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const pos = (i * 4) / 3;
        const idx = Math.floor(pos);
        const frac = pos - idx;
        const s0 = c[idx] || 0;
        const s1 = c[Math.min(c.length - 1, idx + 1)] || s0;
        out[i] = Math.round(s0 + (s1 - s0) * frac);
      }
      return out;
    });
    return encodeWav16k(ds12k, 12000);
  }

  // ---------------- Local IndexedDB Audio Backup ----------------
  const IDB_AUDIO_DB_NAME = 'ket_audio_backup_v1';
  const IDB_AUDIO_TTL_MS = 7 * 24 * 3600 * 1000;
  let _idbDbPromise = null;
  let _idbDbInstance = null;

  function openAudioBackupDb() {
    if (_idbDbInstance) return Promise.resolve(_idbDbInstance);
    if (_idbDbPromise) return _idbDbPromise;
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    _idbDbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_AUDIO_DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('meta')) {
            db.createObjectStore('meta', { keyPath: 'sessionId' });
          }
          if (!db.objectStoreNames.contains('chunks')) {
            const store = db.createObjectStore('chunks', { keyPath: 'id', autoIncrement: true });
            store.createIndex('by_session', 'sessionId', { unique: false });
          }
        };
        req.onsuccess = (e) => {
          _idbDbInstance = e.target.result;
          _idbDbInstance.onclose = () => {
            _idbDbInstance = null;
            _idbDbPromise = null;
          };
          resolve(_idbDbInstance);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return _idbDbPromise;
  }

  function writeIdbBatchSync(db, sid, seq, merged, meta) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(['chunks', 'meta'], 'readwrite');
        tx.objectStore('chunks').add({ sessionId: sid, seq, pcm16: merged.buffer });
        tx.objectStore('meta').put(meta);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  function flushIdbAudioChunks(sessionIdOverride = null) {
    const sid = sessionIdOverride || state.sessionId;
    if (state.sessionIsTrial || !sid || !state.idbPendingChunks || state.idbPendingChunks.length === 0) {
      return Promise.resolve(false);
    }
    const batch = state.idbPendingChunks.splice(0);
    const merged = concatInt16Chunks(batch);
    if (merged.length === 0) return Promise.resolve(false);
    const seq = ++state.idbSeq;
    state.idbTotalSamples += merged.length;
    const meta = {
      sessionId: sid,
      createdAt: state.sessionStartIso || new Date().toISOString(),
      updatedAt: Date.now(),
      totalSamples: state.idbTotalSamples,
      topicTitle: getEffectiveTopicContext().displayTitle || '',
    };
    if (_idbDbInstance) {
      return writeIdbBatchSync(_idbDbInstance, sid, seq, merged, meta);
    }
    return openAudioBackupDb()
      .then((db) => (db ? writeIdbBatchSync(db, sid, seq, merged, meta) : false))
      .catch(() => false);
  }

  async function listIdbAudioBackups() {
    const db = await openAudioBackupDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const req = db.transaction('meta', 'readonly').objectStore('meta').getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  async function buildWavFromIdb(sessionId) {
    const db = await openAudioBackupDb();
    if (!db) return null;
    const records = await new Promise((resolve) => {
      try {
        const idx = db.transaction('chunks', 'readonly').objectStore('chunks').index('by_session');
        const req = idx.getAll(sessionId);
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
    if (!records.length) return null;
    records.sort((a, b) => (a.seq || 0) - (b.seq || 0));
    const chunks16k = records
      .filter((r) => r && r.pcm16)
      .map((r) => new Int16Array(r.pcm16));
    if (!chunks16k.length) return null;
    return downsampleChunks16kToWavBlob(chunks16k, Boolean(state.cloudMode));
  }

  async function deleteIdbAudio(sessionId) {
    if (!sessionId) return;
    if (state.idbBackups && state.idbBackups[sessionId]) {
      delete state.idbBackups[sessionId];
    }
    const db = await openAudioBackupDb();
    if (!db) {
      renderLocalAudioRecoveryBanner();
      return;
    }
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(['chunks', 'meta'], 'readwrite');
        tx.objectStore('meta').delete(sessionId);
        const idx = tx.objectStore('chunks').index('by_session');
        const cursorReq = idx.openKeyCursor(sessionId);
        cursorReq.onsuccess = (ev) => {
          const cursor = ev.target.result;
          if (cursor) {
            tx.objectStore('chunks').delete(cursor.primaryKey);
            cursor.continue();
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
    renderLocalAudioRecoveryBanner();
  }

  async function refreshLocalAudioBackups() {
    const all = await listIdbAudioBackups();
    const nextMap = {};
    const now = Date.now();
    for (const rec of all) {
      if (!rec || !rec.sessionId) continue;
      const matched = state.sessions.find((s) => s.id === rec.sessionId);
      const alreadyUploaded = Boolean(matched && matched.audioFile);
      const expired = now - (rec.updatedAt || 0) > IDB_AUDIO_TTL_MS;
      const tooShort = (rec.totalSamples || 0) < 8000;
      if (alreadyUploaded || expired || tooShort) {
        await deleteIdbAudio(rec.sessionId);
      } else {
        nextMap[rec.sessionId] = rec;
      }
    }
    state.idbBackups = nextMap;
    renderLocalAudioRecoveryBanner();
  }

  function renderLocalAudioRecoveryBanner() {
    const banner = $('localAudioRecoveryBanner');
    if (!banner) return;
    const entries = Object.values(state.idbBackups || {})
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (entries.length === 0) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }
    banner.classList.remove('hidden');
    banner.innerHTML = `
      <div><strong>💾 检测到 ${entries.length} 份尚未上传云端的本地暂存录音</strong><span style="font-size:12px;color:var(--muted);margin-left:6px;">（已安全保存在当前浏览器 IndexedDB，刷新/崩溃未丢）</span></div>
      <div style="display:grid;gap:6px;">
        ${entries.map((rec) => {
          const durText = formatTimeMMSS(Math.round((rec.totalSamples || 0) / 16000));
          return `
            <div data-idb-sid="${escapeHtml(rec.sessionId)}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,0.75);border:1px solid #fde68a;">
              <div style="font-size:13px;">
                <strong>${escapeHtml(rec.topicTitle || rec.sessionId)}</strong>
                <span style="color:var(--muted);margin-left:6px;">${escapeHtml(rec.sessionId)} · 约 ${durText}</span>
                <span class="idb-banner-status" style="color:var(--muted);margin-left:8px;font-size:12px;"></span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-amber btn-sm idb-upload-btn" data-sid="${escapeHtml(rec.sessionId)}">☁️ 一键补传到云端</button>
                <button type="button" class="btn btn-outline btn-sm idb-download-btn" data-sid="${escapeHtml(rec.sessionId)}">💾 下载 WAV 备份</button>
                <button type="button" class="btn btn-outline btn-sm idb-clear-btn" data-sid="${escapeHtml(rec.sessionId)}">🗑️ 清除缓存</button>
              </div>
            </div>`;
        }).join('')}
      </div>`;

    banner.querySelectorAll('.idb-upload-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sid = btn.dataset.sid;
        const row = btn.closest('[data-idb-sid]');
        const statusEl = row ? row.querySelector('.idb-banner-status') : null;
        btn.disabled = true;
        try {
          if (statusEl) statusEl.textContent = '正在组装本地录音...';
          const wavBlob = await buildWavFromIdb(sid);
          if (!wavBlob || wavBlob.size < 100) {
            if (statusEl) statusEl.textContent = '⚠️ 本地缓存为空';
            return;
          }
          const matched = state.sessions.find((s) => s.id === sid);
          if (matched) {
            await uploadBackfillAudio(matched, wavBlob, `${sid}.wav`, statusEl);
          } else {
            if (statusEl) statusEl.textContent = `正在补传 (${(wavBlob.size / 1024 / 1024).toFixed(1)} MB)...`;
            const res = await fetchWithTimeout(`/api/save-audio?filename=${encodeURIComponent(sid + '.wav')}`, {
              method: 'POST',
              headers: { 'Content-Type': 'audio/wav' },
              body: wavBlob,
            }, 45000);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await deleteIdbAudio(sid);
          }
        } catch (e) {
          if (statusEl) statusEl.textContent = `❌ 补传失败：${e.message}`;
        } finally {
          btn.disabled = false;
        }
      });
    });

    banner.querySelectorAll('.idb-download-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sid = btn.dataset.sid;
        const row = btn.closest('[data-idb-sid]');
        const statusEl = row ? row.querySelector('.idb-banner-status') : null;
        btn.disabled = true;
        try {
          const wavBlob = await buildWavFromIdb(sid);
          if (!wavBlob) {
            if (statusEl) statusEl.textContent = '⚠️ 未读到本地分片';
            return;
          }
          triggerBlobDownload(wavBlob, `${sid}.wav`);
        } finally {
          btn.disabled = false;
        }
      });
    });

    banner.querySelectorAll('.idb-clear-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sid = btn.dataset.sid;
        if (!window.confirm(`确认清除本地暂存录音「${sid}」吗？清除后若未上传云端将无法恢复。`)) return;
        await deleteIdbAudio(sid);
      });
    });
  }

  function buildScoringWavBlob(userChunks, maxBytes = 13.5 * 1024 * 1024) {
    if (!userChunks || userChunks.length === 0) return null;
    const totalSamples = userChunks.reduce((acc, c) => acc + c.length, 0);
    if (totalSamples === 0) return null;
    if (44 + totalSamples * 2 <= maxBytes) {
      return encodeWav16k(userChunks, 16000);
    }
    // Downsample 16kHz -> 12kHz via linear interpolation so fricatives (th/s/f) stay clear under 14MB
    const maxSamples = Math.floor((maxBytes - 44) / 2);
    const dsChunks = userChunks.map((c) => {
      const outLen = Math.floor((c.length * 3) / 4);
      const out = new Int16Array(outLen);
      for (let i = 0; i < outLen; i++) {
        const pos = (i * 4) / 3;
        const idx = Math.floor(pos);
        const frac = pos - idx;
        const s0 = c[idx] || 0;
        const s1 = c[Math.min(c.length - 1, idx + 1)] || s0;
        out[i] = Math.round(s0 + (s1 - s0) * frac);
      }
      return out;
    });
    const kept = [];
    let accSamples = 0;
    for (let i = dsChunks.length - 1; i >= 0; i--) {
      if (accSamples + dsChunks[i].length > maxSamples) break;
      kept.push(dsChunks[i]);
      accSamples += dsChunks[i].length;
    }
    kept.reverse();
    return encodeWav16k(kept, 12000);
  }

  function setConnStatus(cls, text) {
    const el = $('liveConnStatus');
    el.className = `conn-badge ${cls}`;
    el.textContent = text;
  }

  function stopCompressedRecorder() {
    return new Promise((resolve) => {
      const mr = state.mediaRecorder;
      const buildBlob = () => {
        if (!state.compressedRecordedBlobs || state.compressedRecordedBlobs.length === 0) return null;
        const blob = new Blob(state.compressedRecordedBlobs, { type: state.compressedAudioMime || 'audio/webm' });
        return blob.size > 1000 ? blob : null;
      };
      if (!mr || mr.state === 'inactive') {
        resolve(buildBlob());
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(buildBlob());
      };
      const tid = setTimeout(done, 2000);
      const prevOnStop = mr.onstop;
      mr.onstop = () => {
        clearTimeout(tid);
        if (typeof prevOnStop === 'function') {
          try { prevOnStop(); } catch {}
        }
        done();
      };
      try {
        mr.stop();
      } catch {
        clearTimeout(tid);
        done();
      }
    });
  }

  function cleanupRuntime() {
    state.manualStopping = true;
    state.isRunning = false;
    state.isPaused = false;
    state.isReconnecting = false;
    state.goAwayPending = false;
    state.subtitleBlindMode = false;
    state.subtitleTeleprompter = false;
    if (state.subtitlePeekTimerId) {
      clearTimeout(state.subtitlePeekTimerId);
      state.subtitlePeekTimerId = null;
    }
    syncSubtitleBlindUI();
    state.reconnectAudioBuffer = [];
    state.aiMixQueue = [];
    state.aiMixQueueOffset = 0;
    state.audioGateUntilMs = 0;
    state.aiAudioEndMs = 0;
    state.aiTurnActive = false;
    state.bargeInStreak = 0;
    state.idbPendingChunks = [];
    state.idbSeq = 0;
    state.idbTotalSamples = 0;
    state.zeroMicChunks = 0;
    state.micWarningShown = false;
    if (state.reconnectTimerId) {
      clearTimeout(state.reconnectTimerId);
      state.reconnectTimerId = null;
    }
    if (state.stageFlushTimerId) {
      clearTimeout(state.stageFlushTimerId);
      state.stageFlushTimerId = null;
    }
    stopAvatarAnimLoop();
    stopTimer();
    stopFinishCountdownReminder();
    flushPlayback();
    closeActiveWebSocket();
    if (state.mediaRecorder) {
      if (state.mediaRecorder.state !== 'inactive') {
        try { state.mediaRecorder.stop(); } catch {}
      }
      state.mediaRecorder = null;
    }
    state.compressedRecordedBlobs = [];
    state.compressedAudioMime = '';
    if (state.mixMicSource) {
      try { state.mixMicSource.disconnect(); } catch {}
      state.mixMicSource = null;
    }
    if (state.mixMicGain) {
      try { state.mixMicGain.disconnect(); } catch {}
      state.mixMicGain = null;
    }
    if (state.mixAiGain) {
      try { state.mixAiGain.disconnect(); } catch {}
      state.mixAiGain = null;
    }
    state.mixRecDest = null;
    if (state.workletNode) {
      try { state.workletNode.disconnect(); } catch {}
      state.workletNode = null;
    }
    if (state.scriptNode) {
      try { state.scriptNode.onaudioprocess = null; state.scriptNode.disconnect(); } catch {}
      state.scriptNode = null;
    }
    if (state.muteGain) {
      try { state.muteGain.disconnect(); } catch {}
      state.muteGain = null;
    }
    if (state.wakeLock) {
      try { state.wakeLock.release(); } catch {}
      state.wakeLock = null;
    }
    if (state.captureCtx) {
      try { state.captureCtx.close(); } catch {}
      state.captureCtx = null;
    }
    if (state.micStream) {
      state.micStream.getTracks().forEach((t) => t.stop());
      state.micStream = null;
    }
    if (state.playCtx) {
      try { state.playCtx.close(); } catch {}
      state.playCtx = null;
      state.playAnalyser = null;
      state.playAnalyserBuf = null;
    }
    if (state.isFinishing) {
      $('startBtn').classList.add('hidden');
      $('startBtn').disabled = true;
    } else {
      $('startBtn').classList.remove('hidden');
      $('startBtn').disabled = false;
    }
    $('pauseBtn').classList.add('hidden');
    $('muteBtn').classList.add('hidden');
    $('reviewBtn').classList.add('hidden');
    $('finishBtn').classList.add('hidden');
    $('reconnectBanner').classList.add('hidden');
    $('reconnectBanner').classList.remove('paused-mode');
    $('manualReconnectBtn').classList.add('hidden');
    if ($('trialModeToggle')) $('trialModeToggle').disabled = false;
    syncStepperModeUI();
    applyFocusCollapseState();
    syncMoodBadgeProgress();
  }

  // ---------------- Autosave, Finish & KET Scoring ----------------
  function buildSessionObject(extra = {}) {
    const topic = getSelectedTopic();
    return {
      id: state.sessionId,
      date: todayYMD(),
      startedAt: state.sessionStartIso,
      durationSec: state.elapsedSec,
      mode: state.sessionMode || state.mode,
      topicId: state.sessionTopicId || (topic ? topic.id : ''),
      topicTitle: state.sessionTopicTitle || (topic ? (topic.zhTitle || topic.title) : 'Custom Topic'),
      customNote: state.sessionCustomNote !== undefined ? state.sessionCustomNote : $('customTopicInput').value.trim(),
      litCues: Array.from(state.litCues),
      transcript: state.transcript,
      ...extra,
    };
  }

  async function autosaveSession(extra = {}) {
    if (state.sessionIsTrial) {
      $('autosaveStatus').textContent = '🧪 试验模式：本次不记档';
      return;
    }
    const targetId = extra.id || state.sessionId;
    if (!targetId) return;
    try {
      const payload = buildSessionObject({ ...extra, id: targetId });
      await apiJson(`/api/autosave?id=${encodeURIComponent(targetId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload, null, 2),
      });
      const turnCount = Array.isArray(payload.transcript) ? payload.transcript.length : state.transcript.length;
      $('autosaveStatus').textContent = `已实时保存 (${turnCount} 轮)`;
    } catch (e) {
      $('autosaveStatus').textContent = `自动保存异常：${e.message}`;
    }
  }

  async function finishAndScore() {
    const skipConfirm = isBenchmarkSession() || state.benchmarkDone;
    if (state.isRunning && !state.sessionIsTrial && !skipConfirm && state.elapsedSec < 600) {
      const mins = Math.floor(state.elapsedSec / 60);
      const secs = state.elapsedSec % 60;
      if (!window.confirm(`当前训练已进行 ${mins} 分 ${secs} 秒，确定要提前结束并打分吗？`)) {
        return;
      }
    }
    commitPendingTurns();
    const snapSessionId = state.sessionId;
    const snapStartIso = state.sessionStartIso;
    const snapElapsedSec = state.elapsedSec;
    const snapTranscript = state.transcript.slice();
    const snapLitCues = Array.from(state.litCues);
    const snapMode = state.sessionMode || state.mode;
    const snapTopicId = state.sessionTopicId || (getSelectedTopic()?.id || '');
    const snapCustomNote = state.sessionCustomNote !== undefined ? state.sessionCustomNote : ($('customTopicInput') ? $('customTopicInput').value.trim() : '');
    const snapDiamondCount = state.diamondCount;
    const snapPearlStats = {
      ...state.pearlStats,
      echoIdsLit: new Set(state.pearlStats.echoIdsLit),
      topicCuesLit: new Set(state.pearlStats.topicCuesLit),
    };
    const snapTopicTitle = state.sessionTopicTitle || getEffectiveTopicContext().displayTitle;
    const snapCharacterId = getEffectiveCharacter().id;
    const compressedBlob = await stopCompressedRecorder();
    const mixedChunksCopy = state.mixedRecordedChunks.slice();
    const scoringChunksCopy = state.scoringUserChunks.slice();
    await flushIdbAudioChunks(snapSessionId);
    state.isFinishing = true;
    if ($('startBtn')) {
      $('startBtn').classList.add('hidden');
      $('startBtn').disabled = true;
    }
    cleanupRuntime();

    try {
      if (state.sessionIsTrial) {
        const scoreSec = $('scoreCardSection');
        scoreSec.classList.remove('hidden');
        scoreSec.innerHTML = '<div class="empty-hint">🧪 本次为试验模式：已结束对话，未保存对话记录与录音，也未修改错因账本。</div>';
        setConnStatus('idle', '试验已结束（未记档）');
        return;
      }

      state.currentStep = 4;
      updateStepperUI();
      updateLiveStageSignal(false);
      setConnStatus('connecting', '正在保存音频并生成 KET 评分...');

      const scoreSec = $('scoreCardSection');
      scoreSec.classList.remove('hidden');
      scoreSec.innerHTML = '<div class="empty-hint">正在上传完整对话录音并由考官模型进行 KET 四维评分，请稍候（约 5–10 秒）...</div>';

      let audioFile = '';
      let audioUploadErr = '';
      let fullWavBlob = null;
      let scoringWavBlob = null;
      try {
        fullWavBlob = downsampleChunks16kToWavBlob(mixedChunksCopy, Boolean(state.cloudMode));
        scoringWavBlob = buildScoringWavBlob(scoringChunksCopy, 13.5 * 1024 * 1024)
          || buildScoringWavBlob(mixedChunksCopy, 13.5 * 1024 * 1024);
      } catch (e) {
        console.error('build wav failed:', e);
      }

      let uploadBlob = null;
      let uploadMime = 'audio/wav';
      let uploadFilename = `${snapSessionId}.wav`;
      if (compressedBlob && compressedBlob.size > 1000) {
        const mimeStr = String(compressedBlob.type || 'audio/webm');
        const ext = /ogg/i.test(mimeStr) ? 'ogg' : (/mp4|m4a/i.test(mimeStr) ? 'm4a' : 'webm');
        uploadBlob = compressedBlob;
        uploadMime = mimeStr;
        uploadFilename = `${snapSessionId}.${ext}`;
      } else if (fullWavBlob && fullWavBlob.size > 100) {
        uploadBlob = fullWavBlob;
        uploadMime = 'audio/wav';
        uploadFilename = `${snapSessionId}.wav`;
      }

      if (uploadBlob && uploadBlob.size > 100) {
        const audioHeaders = { 'Content-Type': uploadMime };
        if (state.cloudMode && state.driveAccessToken && Date.now() < (state.driveTokenExpiresAt || 0)) {
          audioHeaders['X-Drive-Access-Token'] = state.driveAccessToken;
        }
        let lastUploadErr = null;
        const checkCloudAudioExists = async () => {
          if (!state.cloudMode) return '';
          try {
            const chk = await fetchWithTimeout(`/api/audio-exists?filename=${encodeURIComponent(snapSessionId + '.mp3')}`, {}, 10000);
            if (chk.ok) {
              const chkData = await chk.json();
              if (chkData && chkData.exists && chkData.audioFile) return chkData.audioFile;
            }
          } catch {}
          return '';
        };
        for (let attempt = 1; attempt <= 2; attempt++) {
          if (attempt > 1) {
            const existingFile = await checkCloudAudioExists();
            if (existingFile) {
              audioFile = existingFile;
              state.lastFailedAudio = null;
              deleteIdbAudio(snapSessionId).catch(() => {});
              lastUploadErr = null;
              break;
            }
          }
          try {
            const res = await fetchWithTimeout(`/api/save-audio?filename=${encodeURIComponent(uploadFilename)}`, {
              method: 'POST',
              headers: audioHeaders,
              body: uploadBlob,
            }, 150000);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            if (data && data.audioFile) audioFile = data.audioFile;
            state.lastFailedAudio = null;
            deleteIdbAudio(snapSessionId).catch(() => {});
            if (data && data.driveFileId && $('autosaveStatus')) {
              $('autosaveStatus').textContent = '✅ 录音已存入 Google Drive「英语录音」';
            }
            lastUploadErr = null;
            break;
          } catch (e) {
            lastUploadErr = e;
            console.warn(`save-audio attempt ${attempt} failed:`, e);
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 1500));
            }
          }
        }
        if (lastUploadErr) {
          const recoveredFile = await checkCloudAudioExists();
          if (recoveredFile) {
            audioFile = recoveredFile;
            state.lastFailedAudio = null;
            deleteIdbAudio(snapSessionId).catch(() => {});
            lastUploadErr = null;
          }
        }
        if (lastUploadErr) {
          audioUploadErr = lastUploadErr.message || '上传超时';
          console.error('save-audio failed/timeout:', lastUploadErr);
          const backupBlob = (fullWavBlob && fullWavBlob.size > 100) ? fullWavBlob : uploadBlob;
          state.lastFailedAudio = {
            sessionId: snapSessionId,
            blob: backupBlob,
            filename: (fullWavBlob && fullWavBlob.size > 100) ? `${snapSessionId}.wav` : uploadFilename,
            error: audioUploadErr,
          };
          await refreshLocalAudioBackups();
          scoreSec.innerHTML = `<div class="empty-hint">⚠️ 录音上传超时或波动（${escapeHtml(audioUploadErr)}），<strong>已保存在浏览器本地 IndexedDB 并继续自动评分与结算珍珠</strong>，请勿刷新页面...</div>`;
        }
      }

      await autosaveSession({
        id: snapSessionId,
        startedAt: snapStartIso,
        durationSec: snapElapsedSec,
        litCues: snapLitCues,
        transcript: snapTranscript,
        audioFile,
        mode: snapMode,
        topicId: snapTopicId,
        topicTitle: snapTopicTitle,
        customNote: snapCustomNote,
      });

      const boyLines = snapTranscript.filter((m) => m.role === 'boy');
      if (boyLines.length === 0) {
        scoreSec.innerHTML = '<div class="empty-hint">本场未检测到孩子有效语音转写，已保存空记录。</div>';
        setConnStatus('idle', '已结束');
        return;
      }

      const scoringAudioBlob = (state.cloudMode && audioFile) ? null : scoringWavBlob;
      const snapSessionOverride = {
        id: snapSessionId,
        mode: snapMode,
        topicTitle: snapTopicTitle,
        transcript: snapTranscript,
        audioFile,
      };

      let evaluation;
      try {
        evaluation = await runKetExaminerScoring(scoringAudioBlob, snapSessionOverride, audioFile);
      } catch (e) {
        setConnStatus('error', '评分失败');
        let savedNote = '';
        if (snapDiamondCount > 0) {
          try {
            await recordSessionPearls(null, {
              sessionId: snapSessionId,
              diamondCount: snapDiamondCount,
              pearlStats: snapPearlStats,
              topicTitle: snapTopicTitle,
              characterId: snapCharacterId,
            });
            renderRewardsTab();
            savedNote = `<br>✅ 已先为您保存本场赚取的 <strong>${snapDiamondCount}</strong> 颗奖励珍珠！`;
          } catch (rwErr) {
            console.error('Fallback recordSessionPearls failed:', rwErr);
          }
        }
        scoreSec.innerHTML = `<div class="probe-box err"><strong>自动评分失败：</strong>${escapeHtml(e.message)}<br>对话逐字稿与音频已安全保存，可检查设置后再试。${savedNote}</div>`;
        return;
      }

      // Update error ledger based on examiner evaluation
      await applyLedgerUpdates(evaluation.ledgerUpdates);

      // Compute & persist end-of-session pearl rewards using locked session snapshot
      const totalBoyWords = boyLines.reduce((acc, m) => acc + ((m.text.match(/[a-zA-Z]+(?:'[a-zA-Z]+)?/g) || []).length), 0);
      const finishBonus = snapMode === 'exam'
        ? (boyLines.length >= 3 ? 2 : 0)
        : (boyLines.length >= 6 && totalBoyWords >= 150 ? 3 : (boyLines.length >= 3 ? 1 : 0));
      const trailerBonus = 0;
      const targetUsedTotal = (evaluation.ledgerUpdates?.targetEvaluations || [])
        .reduce((acc, ev) => acc + (Number(ev.usedCorrectlyCount) || 0), 0);
      const selfCorrCount = Math.max(0, Number(evaluation.selfCorrectedCount) || 0);
      const grammarPoints = targetUsedTotal * 1.0 + selfCorrCount * 0.5;
      const usedCorrectlyBonus = Math.min(4, Math.floor(grammarPoints));
      const selfCorrectedBonus = 0;
      const unappliedPeekPenalty = Math.max(0, (snapPearlStats.peekPenalty || 0) - (snapPearlStats.peekPenaltyAppliedLive || 0));
      const endBonus = finishBonus + trailerBonus + usedCorrectlyBonus - unappliedPeekPenalty;
      const finalPearls = Math.max(0, snapDiamondCount + endBonus);
      snapPearlStats.finishBonus = finishBonus;
      snapPearlStats.trailerBonus = trailerBonus;
      snapPearlStats.usedCorrectlyBonus = usedCorrectlyBonus;
      snapPearlStats.selfCorrectedBonus = selfCorrectedBonus;
      snapPearlStats.selfCorrectedExamples = Array.isArray(evaluation.selfCorrectedExamples) ? evaluation.selfCorrectedExamples : [];
      if (state.sessionId === snapSessionId) {
        state.pearlStats.finishBonus = finishBonus;
        state.pearlStats.trailerBonus = trailerBonus;
        state.pearlStats.usedCorrectlyBonus = usedCorrectlyBonus;
        state.pearlStats.selfCorrectedBonus = selfCorrectedBonus;
        state.diamondCount = finalPearls;
        updatePearlProgressUI();
      }
      const rewardsSummary = await recordSessionPearls(evaluation.cambridgeScale, {
        sessionId: snapSessionId,
        diamondCount: finalPearls,
        pearlStats: snapPearlStats,
        topicTitle: snapTopicTitle,
        characterId: snapCharacterId,
      });

      // Save final session JSON & Markdown report
      const finalSession = buildSessionObject({
        id: snapSessionId,
        startedAt: snapStartIso,
        durationSec: snapElapsedSec,
        litCues: snapLitCues,
        transcript: snapTranscript,
        audioFile,
        evaluation,
        rewardsSummary,
        mode: snapMode,
        topicId: snapTopicId,
        topicTitle: snapTopicTitle,
        customNote: snapCustomNote,
      });
      finalSession.id = snapSessionId;
      await apiJson(`/api/autosave?id=${encodeURIComponent(snapSessionId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalSession, null, 2),
      });

      const mdReport = buildMarkdownReport(finalSession);
      await apiJson(`/api/save-report?id=${encodeURIComponent(snapSessionId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
        body: mdReport,
      });

      await loadSessions();
      renderScoreCard(scoreSec, finalSession);
      renderLedgerTab();
      renderRewardsTab();
      renderEchoAndScaffold();
      setAvatarMood('celebrate', `本场模拟分 ${finalSession.evaluation.cambridgeScale} 分（${finalSession.evaluation.grade}），获 ${rewardsSummary.pearlsEarned} 颗奖励！`);
      spawnRewardParticles();
      playRewardChime();
      setConnStatus('idle', '本场已完成并归档');
      syncMoodBadgeProgress();
      stampAndPushCloud();
    } finally {
      state.isFinishing = false;
      if ($('startBtn')) {
        $('startBtn').disabled = false;
        if (!state.isRunning) $('startBtn').classList.remove('hidden');
      }
    }
  }

  function computeCambridgeScale(scores) {
    const g = Number(scores.grammarVocab) || 0;
    const hasP = scores.pronunciation !== null && scores.pronunciation !== undefined && Number.isFinite(Number(scores.pronunciation));
    const p = hasP ? Number(scores.pronunciation) : 0;
    const i = Number(scores.interactive) || 0;
    const gl = Number(scores.globalAchievement) || 0;
    const weighted = hasP ? (g + p + i + 2 * gl) : ((g + i + 2 * gl) / 20) * 25; // out of 25
    let scale = 100;
    let grade = 'A1';
    if (weighted >= 21.5) {
      scale = Math.min(150, 140 + Math.round(((weighted - 21.5) / 3.5) * 10));
      grade = 'Distinction';
    } else if (weighted >= 18.5) {
      scale = Math.min(139, 133 + Math.round(((weighted - 18.5) / 3.0) * 6));
      grade = 'Merit';
    } else if (weighted >= 15.0) {
      scale = Math.min(132, 120 + Math.round(((weighted - 15.0) / 3.5) * 12));
      grade = 'Pass';
    } else {
      scale = Math.max(100, Math.round(100 + (weighted / 15.0) * 19));
      grade = 'A1';
    }
    return { scale, grade, weighted };
  }

  async function callGeminiGenerate(modelName, bodyPayload, timeoutMs = 60000, extraCloudFields = null) {
    const cleanModel = (modelName || state.config.scoringModel || 'gemini-3.8-flash').replace(/^models\//, '');
    const isCloud = Boolean(state.cloudMode || state.config.cloudManagedKey);
    const cloudPayload = { modelName: cleanModel, body: bodyPayload, ...(extraCloudFields || {}) };
    const res = isCloud
      ? await fetchWithTimeout('/api/gemini/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cloudPayload),
        }, timeoutMs)
      : await fetchWithTimeout(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent?key=${encodeURIComponent(state.config.apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        }, timeoutMs);
    const rawResp = await res.text();
    let json = null;
    try {
      json = rawResp ? JSON.parse(rawResp) : null;
    } catch {
      throw new Error(`HTTP ${res.status}: ${rawResp.slice(0, 120) || '服务返回非 JSON 响应'}`);
    }
    if (!res.ok) {
      throw new Error((json && json.error && json.error.message) || `HTTP ${res.status}`);
    }
    return json.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  async function generateAiTopic() {
    const btn = $('aiGenTopicBtn');
    const isCloud = Boolean(state.cloudMode || state.config.cloudManagedKey);
    if (!isCloud && !state.config.apiKey) {
      alert('请先配置 API Key。');
      return;
    }
    const mode = state.mode;
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '🎲 出题中...';
    }
    const existingTitles = (state.topics[mode] || []).map((t) => t.title).join(', ');
    const schemas = {
      modeA: '{"id":"ai_xxx","title":"English Topic Title","zhTitle":"🎲 AI新题 · 中文标题","starterPrompt":"2-sentence kid-friendly prompt","scaffoldConnectors":["because","so that","when","if","for example"]}',
      modeB: '{"id":"ai_xxx","title":"English Theme","zhTitle":"🎲 AI新题 · 中文主题","partnerPrompt":"Friendly Part 2 prompt","cards":[{"icon":"🎯","label":"Option 1","hint":"2-3 word hint"},{"icon":"🎨","label":"Option 2","hint":"hint"},{"icon":"🚴","label":"Option 3","hint":"hint"},{"icon":"📚","label":"Option 4","hint":"hint"},{"icon":"🌟","label":"Option 5","hint":"hint"}],"examinerFollowUps":["Follow up 1?","Follow up 2?"]}',
      modeC: '{"id":"ai_xxx","title":"KET Part 1 · Topic","zhTitle":"🎲 AI新题 · Part 1 中文主题","quickQuestions":["Q1?","Q2?","Q3?","Q4?"],"tellMePrompts":["Tell me something about...","Tell me something about..."]}',
      exam: '{"id":"ai_exam_xxx","title":"KET Full Mock · Theme","zhTitle":"🎲 AI全真模考 · 中文主题","part1Questions":["Q1?","Q2?","Q3?","Tell me something about..."],"part2Theme":"Part 2 Theme","cards":[{"icon":"🎯","label":"Option 1","hint":"hint"},{"icon":"🎨","label":"Option 2","hint":"hint"},{"icon":"🚴","label":"Option 3","hint":"hint"},{"icon":"📚","label":"Option 4","hint":"hint"},{"icon":"🌟","label":"Option 5","hint":"hint"}],"part2FollowUps":["Follow up 1?","Follow up 2?"]}',
    };
    const prompt = `Create ONE brand-new Cambridge A2 Key for Schools (KET) speaking topic for a 9-year-old boy (${mode}). Avoid duplicating: ${existingTitles}. Return STRICT JSON matching: ${schemas[mode] || schemas.modeA}`;
    try {
      const rawText = await callGeminiGenerate(state.config.scoringModel, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.9 },
      });
      const item = JSON.parse(rawText);
      item.id = `ai_${Date.now()}`;
      if (!Array.isArray(state.topics[mode])) state.topics[mode] = [];
      state.topics[mode].unshift(item);
      renderTopicOptions();
      $('topicSelect').value = item.id;
      state.selectedTopicId = item.id;
      renderEchoAndScaffold();
    } catch (e) {
      alert(`AI 出题失败：${e.message}`);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText || '🎲 AI 现出新题';
      }
    }
  }

  function normalizeAudioMimeType(blob, filename = '') {
    const t = String((blob && blob.type) || '').toLowerCase().split(';')[0].trim();
    if (t === 'audio/mpeg' || t === 'audio/mp3') return 'audio/mpeg';
    if (t === 'audio/wav' || t === 'audio/x-wav' || t === 'audio/wave') return 'audio/wav';
    if (t === 'audio/mp4' || t === 'audio/x-m4a' || t === 'audio/m4a') return 'audio/mp4';
    if (t === 'audio/webm') return 'audio/webm';
    if (t === 'audio/ogg') return 'audio/ogg';
    const ext = String(filename || '').toLowerCase().split('.').pop();
    const byExt = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', webm: 'audio/webm', ogg: 'audio/ogg' };
    return byExt[ext] || 'audio/wav';
  }

  async function runKetExaminerScoring(wavBlob, sessionOverride = null, cloudAudioFileOverride = '') {
    const modelName = (state.config.scoringModel || 'gemini-3.8-flash').replace(/^models\//, '');
    const activeTranscript = (sessionOverride && Array.isArray(sessionOverride.transcript))
      ? sessionOverride.transcript
      : state.transcript;
    const activeMode = (sessionOverride && sessionOverride.mode) || state.mode;
    const activeTopicTitle = (sessionOverride && sessionOverride.topicTitle) || getEffectiveTopicContext().displayTitle;
    const cloudAudioName = Boolean(state.cloudMode || state.config.cloudManagedKey)
      ? (cloudAudioFileOverride || (sessionOverride && sessionOverride.audioFile) || '')
      : '';

    const transcriptText = activeTranscript
      .filter((m) => m.role === 'boy' || m.role === 'ai')
      .map((m) => `[${m.role === 'boy' ? 'Student' : 'Coach'}] ${m.text}`)
      .join('\n');

    const allActiveLedgerJson = JSON.stringify(
      state.ledger
        .filter((x) => x.status !== 'mastered')
        .map((e) => ({ id: e.id, title: e.title, targetCue: e.targetCue, badExample: e.badExample, goodExample: e.goodExample }))
    );

    const childEn = state.config.childEnglishName || 'Lucus';
    const prompt = `You are a certified Cambridge A2 Key for Schools (KET) Speaking Examiner evaluating ${childEn}, a 9-year-old Chinese boy (goal: Cambridge KET Pass & clear real-world communication, A2+ to B1).
Mode: ${activeMode}
Topic: ${activeTopicTitle}
Existing Active Error Ledger (DO NOT duplicate any of these in newPatterns; map matching errors to targetEvaluations by id): ${allActiveLedgerJson}

Full conversation transcript (note: ASR may occasionally mishear child speech, e.g., "been calm" for "be calm"; if audio is attached, verify pronunciation directly from audio):
${transcriptText}

Score him strictly and constructively on Cambridge KET 4 criteria (0.0 to 5.0 in 0.5 steps; 4.0-4.5+ is Distinction/B1 range; 3.0-3.5 is Merit; 2.5 is Pass):
1. grammarVocab
2. pronunciation (when audio IS attached, judge clarity/stress/rhythm/consonants directly from audio — do NOT trust the ASR transcript for pronunciation — and list 2-5 specific mispronounced words in pronunciationIssues; when NO audio is attached, set pronunciation: null, pronunciationIssues: [], pronunciationOverall: "")
3. interactive (understanding, expanding answers, asking partner questions in Mode B/Exam)
4. globalAchievement

IMPORTANT WRITING STYLE FOR ALL CHINESE FEEDBACK:
Write every Chinese comment in simple, warm, everyday language that a 9-year-old boy and his parents can understand immediately. Avoid heavy grammar jargon (do NOT say "使役动词", "非谓语", "比较级修饰副词"; instead say plain things like "let 后面要直接跟动词原形，比如 let it stay" or "说‘更安全’时用 much safer，不要说 very safer").

Return STRICT JSON matching this exact schema:
{
  "scores": {
    "grammarVocab": 3.5,
    "pronunciation": 4.0,
    "interactive": 3.5,
    "globalAchievement": 3.5
  },
  "dimensionFeedback": {
    "grammarVocab": "大白话简明中文评语 + 引用孩子英文原句证据",
    "pronunciation": "大白话简明中文评语",
    "interactive": "大白话简明中文评语 + 引用证据",
    "globalAchievement": "大白话简明中文综合评语"
  },
  "pronunciationOverall": "一句话大白话总结整体发音清晰度、语调与最值得改的1个习惯（无音频时留空字符串）",
  "pronunciationIssues": [
    { "word": "that", "heardAs": "lat", "tipZh": "舌尖轻咬在上下牙之间发 th 音" }
  ],
  "strengths": [
    "做得好的第1点（简单好懂的中文 + 引号里放孩子原话例子）",
    "做得好的第2点（简单好懂的中文 + 原话例子）",
    "做得好的第3点（简单好懂的中文 + 原话例子）"
  ],
  "improvements": [
    {
      "point": "需要加强的地方（1-3条，表现很好时可以少于3条；大白话说明）",
      "example": "原句举例（可留空）",
      "howToFix": "一句话大白话告诉孩子下次怎么说、怎么练"
    }
  ],
  "coachingTipZh": "给小朋友和家长的2-3句简单易懂、具体可落地的英语提升小指导",
  "praise": "本场最棒的 1 个具体亮点（大白话中文 + 引号内英文原句）",
  "highlightSentence": "从本场选出 1 句最酷、语法完全正确的英文好句（供下次开场 30 秒热身使用，10-18 词为宜）",
  "upgrades": [
    {
      "original": "孩子原句1",
      "upgraded": "B1自然升级句1",
      "tipZh": "一句话中文点拨为什么这样改"
    },
    {
      "original": "孩子原句2",
      "upgraded": "B1自然升级句2",
      "tipZh": "一句话中文点拨"
    }
  ],
  "selfCorrectedCount": 0,
  "selfCorrectedExamples": [],
  "ledgerUpdates": {
    "targetEvaluations": [
      { "id": "stay_vs_still", "hitCount": 0, "usedCorrectlyCount": 1 }
    ],
    "newPatterns": [
      {
        "id": "short_snake_id_if_genuinely_new",
        "priority": "P1",
        "title": "简短中文错因标题",
        "description": "一句话说明",
        "badExample": "原句错处",
        "goodExample": "正确B1句",
        "targetCue": "short cue"
      }
    ]
  }
}
IMPORTANT FOR targetEvaluations & selfCorrectedCount:
- ONLY count usedCorrectlyCount and hitCount on ${childEn}'s spontaneous main-session turns (Step 2 and Mode B Step 3, NOT Step 1 warm-up echoes). DO NOT count bare phrase repeats as usedCorrectlyCount!
- selfCorrectedCount: number of times ${childEn} genuinely fixed his own grammar error after a coach prompt during Step 2 or Step 3; list each as "原错 -> 改对的原句" in selfCorrectedExamples.
Keep newPatterns empty [] unless a brand-new high-frequency error appeared that is NOT covered by any item in Existing Active Error Ledger. Limit newPatterns to at most 1 item.`;

    const callScoring = async (attachAudio) => {
      const parts = [{ text: prompt }];
      const useServerAudio = Boolean(attachAudio && cloudAudioName);
      if (attachAudio && !useServerAudio && wavBlob) {
        const buf = await wavBlob.arrayBuffer();
        const audioMime = normalizeAudioMimeType(wavBlob, (sessionOverride && sessionOverride.audioFile) || '');
        parts.push({
          inlineData: {
            mimeType: audioMime,
            data: arrayBufferToBase64(buf),
          },
        });
      }
      const bodyPayload = {
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      };
      const rawText = await callGeminiGenerate(
        modelName,
        bodyPayload,
        attachAudio ? 90000 : 60000,
        useServerAudio ? { audioFile: cloudAudioName } : null
      );
      const cleanedText = String(rawText || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      const parsed = JSON.parse(cleanedText);
      if (!parsed || typeof parsed !== 'object') throw new Error('考官模型返回了空结果');
      return parsed;
    };

    const shouldTryAudio = Boolean(state.config.enableAudioScoring && (cloudAudioName || (wavBlob && wavBlob.size <= 14 * 1024 * 1024)));
    let result;
    let source = 'transcript_only';
    if (shouldTryAudio) {
      try {
        result = await callScoring(true);
        source = 'audio';
      } catch (audioErr) {
        console.warn('Audio scoring failed, falling back to transcript-only:', audioErr);
        result = await callScoring(false);
        source = 'transcript_only';
      }
    } else {
      try {
        result = await callScoring(false);
      } catch (firstErr) {
        console.warn('Transcript scoring retry:', firstErr);
        result = await callScoring(false);
      }
    }

    if (source !== 'audio') {
      result.scores = result.scores || {};
      result.scores.pronunciation = null;
      result.pronunciationIssues = [];
      result.pronunciationOverall = '';
      result.dimensionFeedback = result.dimensionFeedback || {};
      result.dimensionFeedback.pronunciation = '本场评分未附带原声音频（设置未开启或音频评分降级），发音暂无法评估（不从文字猜分）。';
    } else {
      result.pronunciationIssues = Array.isArray(result.pronunciationIssues) ? result.pronunciationIssues : [];
      result.pronunciationOverall = typeof result.pronunciationOverall === 'string' ? result.pronunciationOverall : '';
    }

    const { scale, grade } = computeCambridgeScale(result.scores || {});
    result.cambridgeScale = scale;
    result.grade = grade;
    result.pronunciationSource = source;
    return result;
  }

  async function applyLedgerUpdates(updates) {
    if (!updates) return;
    const today = todayYMD();
    const evals = Array.isArray(updates.targetEvaluations) ? updates.targetEvaluations : [];

    evals.forEach((ev) => {
      const item = state.ledger.find((l) => l.id === ev.id);
      if (!item) return;
      const hits = Number(ev.hitCount) || 0;
      const okCount = Number(ev.usedCorrectlyCount) || 0;
      if (hits > 0) {
        item.occurrences = (item.occurrences || 0) + hits;
        item.cleanStreak = 0;
        item.status = 'active';
        item.lastSeen = today;
      } else if (okCount > 0) {
        item.cleanStreak = (item.cleanStreak || 0) + 1;
        item.lastSeen = today;
        if (item.cleanStreak >= 3) {
          item.status = 'mastered';
        }
      }
    });

    const newItems = Array.isArray(updates.newPatterns) ? updates.newPatterns : [];
    newItems.slice(0, 1).forEach((np) => {
      if (!np || !np.id || !np.title) return;
      if (state.ledger.some((l) => l.id === np.id)) return;
      state.ledger.unshift({
        id: np.id,
        priority: np.priority || 'P1',
        title: np.title,
        description: np.description || '',
        badExample: np.badExample || '',
        goodExample: np.goodExample || '',
        targetCue: np.targetCue || '',
        occurrences: 1,
        cleanStreak: 0,
        status: 'active',
        lastSeen: today,
      });
    });

    await saveLedger();
  }

  async function saveLedger(skipCloudSync = false) {
    await apiJson('/api/ledger', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.ledger, null, 2),
    });
    if (!skipCloudSync) stampAndPushCloud();
  }

  function buildMarkdownReport(session) {
    const ev = session.evaluation;
    const s = ev.scores || {};
    const df = ev.dimensionFeedback || {};
    const lines = [
      `# KET 口语训练复盘 · ${session.date} (${session.mode})`,
      '',
      `- **话题**：${session.topicTitle}${session.customNote ? ` (${session.customNote})` : ''}`,
      `- **用时**：${formatTimeMMSS(session.durationSec || 0)}`,
      `- **剑桥模拟分**：**${ev.cambridgeScale} / 150 (${ev.grade})**`,
      `- **发音评分来源**：${ev.pronunciationSource === 'audio' ? '原声音频实测' : '未附原声音频评分（仅纯文本）'}`,
      `- **四维得分（满分 5.0）**：语法词汇 ${s.grammarVocab} ｜ 发音 ${s.pronunciation ?? '无法评估'} ｜ 互动 ${s.interactive} ｜ 整体达成 ${s.globalAchievement}`,
      '',
      '## 一、四维考官诊断',
      `- **Grammar & Vocabulary (${s.grammarVocab})**：${df.grammarVocab || ''}`,
      `- **Pronunciation (${s.pronunciation ?? '无法评估'})**：${df.pronunciation || ''}`,
      ...(ev.pronunciationOverall ? [`- **发音总评**：${ev.pronunciationOverall}`] : []),
      ...(Array.isArray(ev.pronunciationIssues) && ev.pronunciationIssues.length
        ? ['- **具体发音词清单**：', ...ev.pronunciationIssues.map((pi) => `  - \`${pi.word}\`（听起来像 \`${pi.heardAs}\`）→ ${pi.tipZh}`)]
        : []),
      `- **Interactive Communication (${s.interactive})**：${df.interactive || ''}`,
      `- **Global Achievement (${s.globalAchievement})**：${df.globalAchievement || ''}`,
      '',
      '## 二、表现亮点与加强建议',
      ...(Array.isArray(ev.strengths) && ev.strengths.length
        ? ['### 做得好的地方', ...ev.strengths.map((st, i) => `${i + 1}. ${st}`), '']
        : [`- **最大亮点**：${ev.praise || ''}`, '']),
      ...(Array.isArray(ev.improvements) && ev.improvements.length
        ? ['### 可以加强的地方', ...ev.improvements.map((im, i) => `${i + 1}. **${im.point || ''}**${im.example ? `（原句：${im.example}）` : ''} → ${im.howToFix || ''}`), '']
        : []),
      ...(ev.coachingTipZh ? [`### 英语提升小指导`, ev.coachingTipZh, ''] : []),
      '### 句子升级练习',
      ...(ev.upgrades || []).flatMap((u, i) => [
        `- **升级 ${i + 1}**：~~${u.original}~~ → **${u.upgraded}**（${u.tipZh}）`,
      ]),
      '',
      '## 三、完整逐字稿',
      ...session.transcript.filter((m) => m.role !== 'system').map((m) => `- **${m.role === 'boy' ? (state.config.childEnglishName || 'Lucus') : 'AI Coach'}**：${m.text}`),
      '',
    ];
    return lines.join('\n');
  }

  function speakEnglishText(text) {
    if (!text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.9;
      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const enVoice = voices.find((v) => /^en[-_](US|GB)/i.test(v.lang));
      if (enVoice) utter.voice = enVoice;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function refreshSessionViewAfterRecovery(sessionId) {
    await loadSessions();
    const updated = state.sessions.find((x) => x.id === sessionId);
    if ($('tab-history') && $('tab-history').classList.contains('active')) {
      renderHistoryTab();
      if (updated) renderSessionDetail(updated);
    } else if (updated && $('scoreCardSection') && !$('scoreCardSection').classList.contains('hidden') && state.sessionId === sessionId) {
      renderScoreCard($('scoreCardSection'), updated);
    }
  }

  async function rescoreHistoricalSession(session, audioBlobOverride = null, statusEl = null, cloudAudioFileOverride = '') {
    const setStatus = (msg) => { if (statusEl) statusEl.textContent = msg; };
    const boyLines = (session.transcript || []).filter((m) => m.role === 'boy');
    if (boyLines.length === 0) {
      setStatus('⚠️ 该场无有效孩子语音转写，无法评分。');
      return;
    }
    try {
      const hasAudio = Boolean(audioBlobOverride || cloudAudioFileOverride);
      setStatus(hasAudio ? '正在用原声音频重新评估发音与四维得分（约 15–30 秒）...' : '正在根据逐字稿补评（约 10–20 秒）...');
      const evaluation = await runKetExaminerScoring(audioBlobOverride, session, cloudAudioFileOverride);
      const updatedSession = { ...session, evaluation };
      await apiJson(`/api/autosave?id=${encodeURIComponent(session.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSession, null, 2),
      });
      await apiJson(`/api/save-report?id=${encodeURIComponent(session.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
        body: buildMarkdownReport(updatedSession),
      });
      await refreshSessionViewAfterRecovery(session.id);
    } catch (e) {
      setStatus(`❌ 评分失败：${e.message}`);
    }
  }

  async function uploadBackfillAudio(session, fileOrBlob, filename, statusEl = null) {
    const setStatus = (msg) => { if (statusEl) statusEl.textContent = msg; };
    if (!fileOrBlob || fileOrBlob.size < 100) {
      setStatus('⚠️ 选择的音频文件为空或过小。');
      return;
    }
    const extMatch = String(filename || '').toLowerCase().match(/\.(wav|mp3|webm|ogg|m4a)$/);
    const ext = extMatch ? extMatch[1] : 'mp3';
    const targetName = `${session.id}.${ext}`;
    try {
      setStatus(`正在上传并转码音频 (${(fileOrBlob.size / 1024 / 1024).toFixed(1)} MB)...`);
      const headers = { 'Content-Type': normalizeAudioMimeType(fileOrBlob, targetName) };
      const res = await fetchWithTimeout(`/api/save-audio?filename=${encodeURIComponent(targetName)}`, {
        method: 'POST',
        headers,
        body: fileOrBlob,
      }, 45000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const uploadedName = (data && data.audioFile) || targetName;
      const updatedSession = { ...session, audioFile: uploadedName };
      await apiJson(`/api/autosave?id=${encodeURIComponent(session.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSession, null, 2),
      });
      if (state.lastFailedAudio && state.lastFailedAudio.sessionId === session.id) {
        state.lastFailedAudio = null;
      }
      await deleteIdbAudio(session.id);
      if (!updatedSession.evaluation || updatedSession.evaluation.pronunciationSource !== 'audio') {
        if (fileOrBlob.size <= 14 * 1024 * 1024) {
          setStatus('✅ 音频已上传！正在自动用原声补评发音...');
          await rescoreHistoricalSession(updatedSession, fileOrBlob, statusEl);
          return;
        }
        try {
          setStatus('✅ 音频已上传！原文件 >14MB，正在拉取压缩 MP3 自动重评发音...');
          const mp3Res = await fetchWithTimeout(`/audio/${encodeURIComponent(uploadedName)}`, {}, 25000);
          if (mp3Res.ok) {
            const mp3Blob = await mp3Res.blob();
            if (mp3Blob && mp3Blob.size > 100 && mp3Blob.size <= 14 * 1024 * 1024) {
              await rescoreHistoricalSession(updatedSession, mp3Blob, statusEl);
              return;
            }
          }
        } catch (mp3Err) {
          console.warn('Auto MP3 rescore fallback:', mp3Err);
        }
        setStatus('✅ 音频已上传！因原文件 >14MB，请点击「🔊 用云端录音重评发音」使用压缩后的 MP3 重评。');
      }
      await refreshSessionViewAfterRecovery(session.id);
    } catch (e) {
      setStatus(`❌ 上传失败：${e.message}`);
    }
  }

  function buildAudioRecoveryBoxHtml(session) {
    if (session.audioFile) return '';
    const hasRamBackup = Boolean(state.lastFailedAudio && state.lastFailedAudio.sessionId === session.id);
    const idbRec = state.idbBackups && state.idbBackups[session.id];
    const hasIdbBackup = Boolean(idbRec);
    const hasLocalBackup = hasRamBackup || hasIdbBackup;
    let descText = '如有外部设备（手机/录音笔）录音，可补充上传 MP3/WAV/M4A 后自动补评发音。';
    if (hasRamBackup) {
      descText = `上传曾中断（${escapeHtml(state.lastFailedAudio.error)}），浏览器仍保留本场本地 WAV 备份（已同步写入 IndexedDB，刷新也不丢）。`;
    } else if (hasIdbBackup) {
      descText = `浏览器本地暂存了本场录音（约 ${formatTimeMMSS(Math.round((idbRec.totalSamples || 0) / 16000))}），刷新页面也不会丢失，可一键补传或下载。`;
    }
    return `
      <div class="upgrade-card" style="background:var(--amber-soft);border-color:#fcd34d;display:grid;gap:8px;">
        <div>
          <strong>📤 本场暂无云端录音</strong>
          <span style="font-size:12px;color:var(--muted);margin-left:6px;">${descText}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          ${hasLocalBackup ? `
            <button type="button" class="btn btn-amber btn-sm retry-upload-audio-btn">🔄 重试上传录音</button>
            <button type="button" class="btn btn-outline btn-sm download-backup-audio-btn">💾 下载本地 WAV 备份</button>` : ''}
          <button type="button" class="btn btn-outline btn-sm backfill-audio-btn">📤 补充上传音频</button>
          <input type="file" class="backfill-audio-input" accept=".mp3,.wav,.m4a,.webm,.ogg,audio/*" hidden />
        </div>
        <div class="recovery-status-text" style="font-size:12px;color:var(--muted);"></div>
      </div>`;
  }

  function bindAudioRecoveryHandlers(container, session) {
    const statusEl = container.querySelector('.recovery-status-text');
    const getLocalBackupBlob = async () => {
      if (state.lastFailedAudio && state.lastFailedAudio.sessionId === session.id) {
        return { blob: state.lastFailedAudio.blob, filename: state.lastFailedAudio.filename };
      }
      if (state.idbBackups && state.idbBackups[session.id]) {
        const blob = await buildWavFromIdb(session.id);
        return blob ? { blob, filename: `${session.id}.wav` } : null;
      }
      return null;
    };
    const retryBtn = container.querySelector('.retry-upload-audio-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', async () => {
        retryBtn.disabled = true;
        try {
          if (statusEl) statusEl.textContent = '正在读取本地暂存录音...';
          const backup = await getLocalBackupBlob();
          if (!backup) {
            if (statusEl) statusEl.textContent = '⚠️ 未找到本地暂存录音。';
            return;
          }
          await uploadBackfillAudio(session, backup.blob, backup.filename, statusEl);
        } finally {
          retryBtn.disabled = false;
        }
      });
    }
    const dlBtn = container.querySelector('.download-backup-audio-btn');
    if (dlBtn) {
      dlBtn.addEventListener('click', async () => {
        dlBtn.disabled = true;
        try {
          const backup = await getLocalBackupBlob();
          if (!backup) {
            if (statusEl) statusEl.textContent = '⚠️ 未找到本地暂存录音。';
            return;
          }
          triggerBlobDownload(backup.blob, backup.filename);
        } finally {
          dlBtn.disabled = false;
        }
      });
    }
    const upBtn = container.querySelector('.backfill-audio-btn');
    const upInput = container.querySelector('.backfill-audio-input');
    if (upBtn && upInput) {
      upBtn.addEventListener('click', () => upInput.click());
      upInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) uploadBackfillAudio(session, f, f.name, statusEl);
        e.target.value = '';
      });
    }
    const rescoreTextBtn = container.querySelector('.rescore-text-btn');
    if (rescoreTextBtn) {
      rescoreTextBtn.addEventListener('click', () => {
        rescoreTextBtn.disabled = true;
        rescoreHistoricalSession(session, null, statusEl)
          .finally(() => { rescoreTextBtn.disabled = false; });
      });
    }
    const rescoreCloudAudioBtn = container.querySelector('.rescore-cloud-audio-btn');
    if (rescoreCloudAudioBtn && session.audioFile) {
      rescoreCloudAudioBtn.addEventListener('click', async () => {
        rescoreCloudAudioBtn.disabled = true;
        try {
          if (state.cloudMode || state.config.cloudManagedKey) {
            await rescoreHistoricalSession(session, null, statusEl, session.audioFile);
          } else {
            if (statusEl) statusEl.textContent = '正在读取云端录音并重新评估发音...';
            const res = await fetchWithTimeout(`/audio/${encodeURIComponent(session.audioFile)}`, {}, 30000);
            if (!res.ok) throw new Error(`读取录音失败 HTTP ${res.status}`);
            const blob = await res.blob();
            await rescoreHistoricalSession(session, blob, statusEl);
          }
        } catch (e) {
          if (statusEl) statusEl.textContent = `❌ 失败：${e.message}`;
        } finally {
          rescoreCloudAudioBtn.disabled = false;
        }
      });
    }
  }

  function renderScoreCard(container, session) {
    const ev = session.evaluation;
    if (!ev) {
      container.innerHTML = `
        <div class="upgrade-card" style="display:grid;gap:8px;">
          <div class="empty-hint" style="padding:0;text-align:left;">该场记录尚未生成评分报告。</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm rescore-text-btn">🎯 立即补评（纯文本）</button>
          </div>
          ${session.audioFile ? '' : buildAudioRecoveryBoxHtml(session)}
          <div class="recovery-status-text" style="font-size:12px;color:var(--muted);"></div>
        </div>`;
      bindAudioRecoveryHandlers(container, session);
      return;
    }
    const s = ev.scores || {};
    const df = ev.dimensionFeedback || {};
    const gradeCls = String(ev.grade || '').toLowerCase();

    // Find previous scored session delta
    const scored = state.sessions.filter((x) => x.evaluation && typeof x.evaluation.cambridgeScale === 'number')
      .sort((a, b) => String(a.startedAt || a.id).localeCompare(String(b.startedAt || b.id)));
    const idx = scored.findIndex((x) => x.id === session.id);
    let deltaHtml = '';
    if (idx > 0) {
      const diff = ev.cambridgeScale - scored[idx - 1].evaluation.cambridgeScale;
      const sign = diff > 0 ? `↑ +${diff}` : (diff < 0 ? `↓ ${diff}` : '→ 持平');
      deltaHtml = `<span class="tag" style="margin-left:8px;">较上次 ${sign}</span>`;
    }

    const audioHtml = session.audioFile
      ? `<div id="scoreAudioWrap" style="margin-top:10px;">
          <strong style="font-size:12px;">🎙️ 本场完整对话录音回放（AI 教练 + 孩子）：</strong>
          <div class="audio-row">
            <audio id="scoreAudioPlayer" controls preload="metadata" src="/audio/${encodeURIComponent(session.audioFile)}" style="flex:1;min-width:200px;"></audio>
            <a class="btn btn-outline btn-sm" href="/audio/${encodeURIComponent(session.audioFile)}?download=1" download>⬇️ 下载 MP3</a>
          </div>
        </div>`
      : '';

    const sourceTag = ev.pronunciationSource === 'audio'
      ? '<span class="tag">🔊 发音基于原声音频实测</span>'
      : '<span class="tag" style="background:var(--amber-soft);color:var(--amber);">⚠️ 本场仅纯文本评分 · 发音暂无法评估</span>';
    const audioRescoreBtnHtml = (session.audioFile && ev.pronunciationSource !== 'audio')
      ? '<button type="button" class="btn btn-amber btn-sm rescore-cloud-audio-btn">🔊 用云端录音重评发音</button>'
      : '';

    const ch = getEffectiveCharacter();
    const rs = session.rewardsSummary;
    const rewardBoxHtml = rs
      ? `<div class="upgrade-card" style="background:var(--amber-soft);border-color:#fcd34d;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <strong>${ch.rewardIcon} 本场收获 ${rs.pearlsEarned} 颗奖励</strong>
            <span style="font-size:12px;color:var(--muted);margin-left:8px;">(${escapeHtml(rs.breakdownText || '课堂表现奖励')})</span>
          </div>
          ${state.rewards.unspunPearls > 0
            ? `<button type="button" class="btn btn-amber btn-sm score-open-wheel-btn" data-sid="${escapeHtml(session.id)}">🎡 启动幸运转盘（待抽 ${state.rewards.unspunPearls} 颗）</button>`
            : `<span class="tag">已抽奖 · 本场积分已入库</span>`}
        </div>`
      : '';

    container.innerHTML = `
      ${rewardBoxHtml}
      <div class="score-hero">
        <div>
          <div style="font-size:12px;color:var(--muted);font-weight:700;">剑桥 KET 模拟量表分（目标 140+）</div>
          <div>
            <span class="scale-big">${ev.cambridgeScale}</span>
            <span style="color:var(--muted);font-weight:700;"> / 150</span>
            ${deltaHtml}
          </div>
        </div>
        <div style="text-align:right;display:grid;gap:6px;justify-items:end;">
          <span class="grade-badge ${gradeCls}">${escapeHtml(ev.grade)}</span>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
            ${sourceTag}
            ${audioRescoreBtnHtml}
            <button type="button" class="btn btn-outline btn-sm copy-wechat-report-btn">📋 复制战报</button>
          </div>
        </div>
      </div>

      <div class="dim-grid">
        ${[
          ['Grammar & Vocabulary', s.grammarVocab, df.grammarVocab],
          ['Pronunciation', s.pronunciation, df.pronunciation],
          ['Interactive', s.interactive, df.interactive],
          ['Global Achievement', s.globalAchievement, df.globalAchievement],
        ].map(([label, val, note]) => {
          const isMissingPron = label === 'Pronunciation' && ev.pronunciationSource !== 'audio' && (val === null || val === undefined);
          const valLabel = isMissingPron ? '无法评估' : `${val} / 5.0`;
          const barWidth = isMissingPron ? 0 : Math.min(100, (Number(val) || 0) * 20);
          const noteText = isMissingPron ? '本场评分未附带原声音频，发音暂无法评估' : (note || '');
          return `
          <div class="dim-card">
            <div class="dim-top"><span>${label}</span><span>${valLabel}</span></div>
            <div class="dim-bar"><div style="width:${barWidth}%;"></div></div>
            <div class="dim-note">${escapeHtml(noteText)}</div>
          </div>`;
        }).join('')}
      </div>

      ${ev.pronunciationSource === 'audio' && (ev.pronunciationOverall || (Array.isArray(ev.pronunciationIssues) && ev.pronunciationIssues.length)) ? `
        <div class="upgrade-card" style="background:#f5f3ff;border-color:#ddd6fe;">
          <strong>🗣️ 发音精细体检（原声实测）</strong>
          ${ev.pronunciationOverall ? `<div style="margin-top:4px;">${escapeHtml(ev.pronunciationOverall)}</div>` : ''}
          ${Array.isArray(ev.pronunciationIssues) && ev.pronunciationIssues.length ? `
            <ul style="margin:6px 0 0 18px;padding:0;display:grid;gap:6px;">
              ${ev.pronunciationIssues.map((pi) => `
                <li>
                  <strong>${escapeHtml(pi.word || '')}</strong>
                  ${pi.heardAs ? `<span style="color:var(--muted);">（听起来像：${escapeHtml(pi.heardAs)}）</span>` : ''}
                  <button type="button" class="btn btn-outline btn-sm tts-speak-btn" data-tts="${escapeHtml(pi.word || '')}" style="margin-left:6px;padding:1px 7px;font-size:11px;">🔊 听读</button>
                  ${pi.tipZh ? `<div style="margin-top:2px;">💡 ${escapeHtml(pi.tipZh)}</div>` : ''}
                </li>`).join('')}
            </ul>` : ''}
        </div>` : ''}

      ${Array.isArray(ev.strengths) && ev.strengths.length ? `
        <div class="upgrade-card" style="background:var(--success-soft);border-color:#a7f3d0;">
          <strong>🌟 本次表现很棒的 3 个地方：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;display:grid;gap:4px;">
            ${ev.strengths.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
          </ul>
        </div>` : `
        <div class="upgrade-card" style="background:var(--success-soft);border-color:#a7f3d0;">
          <strong>🌟 本场最大亮点：</strong>${escapeHtml(ev.praise || '')}
        </div>`}

      ${Array.isArray(ev.improvements) && ev.improvements.length ? `
        <div class="upgrade-card" style="background:var(--amber-soft);border-color:#fcd34d;">
          <strong>🎯 下次可以加强的地方：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;display:grid;gap:6px;">
            ${ev.improvements.map((im) => `
              <li>
                <strong>${escapeHtml(im.point || '')}</strong>
                ${im.example ? `<span style="color:var(--muted);">（原句：${escapeHtml(im.example)}）</span>` : ''}
                ${im.howToFix ? `<div style="margin-top:2px;">💡 ${escapeHtml(im.howToFix)}</div>` : ''}
              </li>`).join('')}
          </ul>
        </div>` : ''}

      ${ev.coachingTipZh ? `
        <div class="upgrade-card" style="background:#eff6ff;border-color:#bfdbfe;">
          <strong>🧭 给 ${escapeHtml(state.config.childEnglishName || 'Lucus')} 的英语提升小指导：</strong>
          <div style="margin-top:4px;">${escapeHtml(ev.coachingTipZh)}</div>
        </div>` : ''}

      ${(ev.upgrades || []).map((u, i) => `
        <div class="upgrade-card">
          <div class="upgrade-bad">❌ 原句 ${i + 1}：${escapeHtml(u.original)}</div>
          <div class="upgrade-good">✅ B1 升级：${escapeHtml(u.upgraded)} <button type="button" class="btn btn-outline btn-sm tts-speak-btn" data-tts="${escapeHtml(u.upgraded)}" style="margin-left:8px;padding:2px 8px;font-size:12px;">🔊 听读</button></div>
          <div class="upgrade-tip">💡 ${escapeHtml(u.tipZh)}</div>
        </div>`).join('')}

      ${Array.isArray(ev.selfCorrectedExamples) && ev.selfCorrectedExamples.length ? `
        <div class="upgrade-card" style="background:var(--success-soft);border-color:#86efac;">
          <strong>🛠️ 本场自主纠错高光（自己改对 +${Math.min(4, (Number(ev.selfCorrectedCount) || ev.selfCorrectedExamples.length) * 2)} 颗珍珠）：</strong>
          <ul style="margin:6px 0 0 18px;padding:0;display:grid;gap:4px;">
            ${ev.selfCorrectedExamples.map((ex) => `<li>${escapeHtml(ex)}</li>`).join('')}
          </ul>
        </div>` : ''}

      ${session.retellCompleted ? `
        <div class="retell-box">
          <span class="tag" style="background:var(--success-soft);color:var(--success);">🏆 历史黄金复述已通关（+1 颗奖励珍珠）</span>
          ${session.retellFeedback ? `<span style="font-size:12px;color:var(--muted);margin-left:8px;">${escapeHtml(session.retellFeedback)}</span>` : ''}
        </div>` : ''}
      ${audioHtml}
      ${buildAudioRecoveryBoxHtml(session)}
      ${(session.audioFile && ev.pronunciationSource !== 'audio') ? '<div class="recovery-status-text" style="font-size:12px;color:var(--muted);margin-top:6px;"></div>' : ''}
    `;
    bindAudioRecoveryHandlers(container, session);
    const audioEl = container.querySelector('#scoreAudioPlayer');
    if (audioEl) {
      audioEl.addEventListener('error', () => {
        const wrap = container.querySelector('#scoreAudioWrap');
        if (wrap) wrap.innerHTML = '<span style="font-size:12px;color:var(--muted);">🎙️ 暂无该场云端录音（早期本地记录）</span>';
      });
    }
    const copyBtn = container.querySelector('.copy-wechat-report-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => copyParentWechatReport(session, copyBtn));
    }
    const wheelBtn = container.querySelector('.score-open-wheel-btn');
    if (wheelBtn) {
      wheelBtn.addEventListener('click', () => openWheelModal(wheelBtn.dataset.sid || ''));
    }
    container.querySelectorAll('.tts-speak-btn').forEach((btn) => {
      btn.addEventListener('click', () => speakEnglishText(btn.dataset.tts || ''));
    });
  }

  function copyParentWechatReport(session, btn) {
    const ev = session.evaluation || {};
    const child = state.config.childName || '哼哼';
    const dateStr = String(session.startedAt || '').slice(0, 10) || todayYMD();
    const strength = (ev.strengths && ev.strengths[0]) || ev.praise || '积极开口完成对话';
    const imp = (ev.improvements && ev.improvements[0])
      ? `${ev.improvements[0].point}${ev.improvements[0].howToFix ? `（${ev.improvements[0].howToFix}）` : ''}`
      : '继续保持整句输出习惯';
    const pearls = (session.rewardsSummary?.pearlsEarned || 0) + (session.retellCompleted ? 1 : 0);
    const text = [
      `🎯 ${child} KET 口语打卡战报 (${dateStr})`,
      `📌 话题：${session.topicTitle || session.mode}`,
      `📊 模拟分：${ev.cambridgeScale || '-'} / 150 (${ev.grade || '-'})`,
      `🌟 亮点：${strength}`,
      `🔧 下次重点盯：${imp}`,
      `🫧 本场收获：${pearls} 颗奖励珍珠`,
    ].join('\n');

    const done = () => {
      const orig = btn.textContent;
      btn.textContent = '✅ 已复制战报';
      setTimeout(() => { btn.textContent = orig; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    }
  }

  // ---------------- History & Progress Chart ----------------
  function renderHistoryTab() {
    const sortedAsc = state.sessions
      .filter((s) => s.evaluation && typeof s.evaluation.cambridgeScale === 'number')
      .slice()
      .sort((a, b) => String(a.startedAt || a.id).localeCompare(String(b.startedAt || b.id)));

    const chartWrap = $('progressChartWrap');
    if (sortedAsc.length === 0) {
      chartWrap.innerHTML = '<div class="empty-hint">完成第一场训练并打分后，这里会自动绘制 100–150 分进步曲线。</div>';
    } else {
      const w = Math.max(620, sortedAsc.length * 80 + 100);
      const h = 210;
      const padL = 46;
      const padR = 26;
      const padT = 22;
      const padB = 34;
      const innerW = w - padL - padR;
      const innerH = h - padT - padB;
      const yFor = (val) => padT + innerH - ((Math.max(100, Math.min(150, val)) - 100) / 50) * innerH;
      const xFor = (i) => sortedAsc.length === 1 ? padL + innerW / 2 : padL + (i / (sortedAsc.length - 1)) * innerW;

      const y140 = yFor(140);
      const y133 = yFor(133);
      const y120 = yFor(120);
      const points = sortedAsc.map((s, i) => `${xFor(i).toFixed(1)},${yFor(s.evaluation.cambridgeScale).toFixed(1)}`).join(' ');

      chartWrap.innerHTML = `
        <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
          <line x1="${padL}" y1="${y140}" x2="${w - padR}" y2="${y140}" stroke="#059669" stroke-width="1.5" stroke-dasharray="6,4" />
          <text x="${padL + 4}" y="${y140 - 5}" font-size="11" fill="#059669" font-weight="700">140 Distinction 卓越目标线</text>
          <line x1="${padL}" y1="${y133}" x2="${w - padR}" y2="${y133}" stroke="#94a3b8" stroke-dasharray="3,4" />
          <text x="6" y="${y133 + 4}" font-size="10" fill="#64748b">133</text>
          <line x1="${padL}" y1="${y120}" x2="${w - padR}" y2="${y120}" stroke="#cbd5e1" stroke-dasharray="3,4" />
          <text x="6" y="${y120 + 4}" font-size="10" fill="#64748b">120</text>
          <text x="6" y="${y140 + 4}" font-size="10" fill="#059669" font-weight="700">140</text>
          <text x="6" y="${yFor(150) + 4}" font-size="10" fill="#64748b">150</text>
          <text x="6" y="${yFor(100) + 4}" font-size="10" fill="#64748b">100</text>
          ${sortedAsc.length > 1 ? `<polyline fill="none" stroke="#2563eb" stroke-width="3" points="${points}" />` : ''}
          ${sortedAsc.map((s, i) => {
            const x = xFor(i);
            const y = yFor(s.evaluation.cambridgeScale);
            return `
              <circle cx="${x}" cy="${y}" r="5.5" fill="#2563eb" stroke="#fff" stroke-width="2" />
              <text x="${x}" y="${y - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">${s.evaluation.cambridgeScale}</text>
              <text x="${x}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#64748b">${escapeHtml((s.date || '').slice(5))}</text>`;
          }).join('')}
        </svg>`;
    }

    $('sessionCountTag').textContent = `${state.sessions.length} 场`;
    const listEl = $('sessionList');
    if (state.sessions.length === 0) {
      listEl.innerHTML = '<div class="empty-hint">暂无历史练习记录。</div>';
      return;
    }

    listEl.innerHTML = state.sessions.map((s) => {
      const scoreStr = s.evaluation ? `${s.evaluation.cambridgeScale} (${s.evaluation.grade})` : '未评分';
      const activeCls = s.id === state.selectedHistoryId ? 'active' : '';
      return `
        <div class="session-item ${activeCls}" data-id="${escapeHtml(s.id)}">
          <div class="session-item-top">
            <span>${escapeHtml(s.topicTitle || s.id)}</span>
            <span style="color:var(--primary);">${escapeHtml(scoreStr)}</span>
          </div>
          <div class="session-item-sub">${escapeHtml(s.date || '')} · ${escapeHtml(s.mode || '')} · ${formatTimeMMSS(s.durationSec || 0)}</div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('.session-item').forEach((el) => {
      el.addEventListener('click', () => {
        state.selectedHistoryId = el.dataset.id;
        renderHistoryTab();
        const found = state.sessions.find((x) => x.id === state.selectedHistoryId);
        if (found) renderSessionDetail(found);
      });
    });

    if (!state.selectedHistoryId && state.sessions[0]) {
      state.selectedHistoryId = state.sessions[0].id;
      renderSessionDetail(state.sessions[0]);
    }
  }

  function renderSessionDetail(session) {
    const detail = $('sessionDetail');
    detail.innerHTML = '<div id="histScoreWrap"></div><h3 style="font-size:14px;margin:16px 0 8px;">完整对话逐字稿</h3><div id="histTranscript" class="transcript-box" style="height:260px;"></div>';
    renderScoreCard($('histScoreWrap'), session);
    $('histTranscript').innerHTML = (session.transcript || []).filter((m) => m.role !== 'system').map((m) => {
      const cls = m.role === 'boy' ? 'boy' : 'ai';
      const label = m.role === 'boy' ? (state.config.childEnglishName || 'Lucus') : 'AI Coach';
      return `<div class="msg ${cls}"><div class="msg-meta">${escapeHtml(label)} · ${formatTimeMMSS(m.t || 0)}</div><div>${escapeHtml(m.text)}</div></div>`;
    }).join('');
  }

  // ---------------- Ledger Tab ----------------
  function renderLedgerTab() {
    const active = state.ledger.filter((x) => x.status !== 'mastered');
    const mastered = state.ledger.filter((x) => x.status === 'mastered');
    $('ledgerStats').innerHTML = `
      <span class="tag" style="background:var(--amber-soft);color:var(--amber);">进行中 ${active.length}</span>
      <span class="tag" style="background:var(--success-soft);color:var(--success);">已攻克 ${mastered.length}</span>`;

    const renderCard = (item, isMastered) => `
      <div class="ledger-card ${isMastered ? 'mastered' : ''}">
        <div class="ledger-card-head">
          <div>
            <span class="prio ${escapeHtml(item.priority)}">${escapeHtml(item.priority)}</span>
            <strong style="font-size:14px;margin-left:6px;">${escapeHtml(item.title)}</strong>
          </div>
          <button class="btn btn-outline btn-sm toggle-master-btn" data-id="${escapeHtml(item.id)}">
            ${isMastered ? '恢复练习' : '标为已攻克'}
          </button>
        </div>
        <div style="font-size:12px;color:var(--muted);margin:6px 0;">${escapeHtml(item.description || '')}</div>
        <div class="echo-examples">
          <div class="bad">❌ ${escapeHtml(item.badExample)}</div>
          <div class="good">✅ ${escapeHtml(item.goodExample)}</div>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:8px;">
          目标词：<code>${escapeHtml(item.targetCue)}</code> ｜ 累计出现 ${item.occurrences || 0} 次 ｜ 连续正确 ${item.cleanStreak || 0}/3
        </div>
      </div>`;

    $('activeLedgerList').innerHTML = active.length
      ? active.map((x) => renderCard(x, false)).join('')
      : '<div class="empty-hint">暂无进行中错因！</div>';
    $('masteredLedgerList').innerHTML = mastered.length
      ? mastered.map((x) => renderCard(x, true)).join('')
      : '<div class="empty-hint">连续 3 场正确后会自动移入这里。</div>';

    document.querySelectorAll('.toggle-master-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const item = state.ledger.find((x) => x.id === btn.dataset.id);
        if (!item) return;
        item.status = item.status === 'mastered' ? 'active' : 'mastered';
        if (item.status === 'active') item.cleanStreak = 0;
        await saveLedger();
        renderLedgerTab();
        renderEchoAndScaffold();
      });
    });
  }

  // ---------------- Rewards, Lucky Wheel & Points Shop ----------------
  async function loadRewards() {
    try {
      const data = await apiJson('/api/rewards');
      state.rewards = {
        ...JSON.parse(JSON.stringify(DEFAULT_REWARDS)),
        ...(data || {}),
      };
      if (!state.rewards.byCharacter) state.rewards.byCharacter = { ...DEFAULT_REWARDS.byCharacter };
      if (state.rewards.byCharacter.iron) {
        state.rewards.byCharacter.melody = (state.rewards.byCharacter.melody || 0) + state.rewards.byCharacter.iron;
        delete state.rewards.byCharacter.iron;
      }
      if (!Array.isArray(state.rewards.vouchers) || state.rewards.vouchers.length === 0) {
        state.rewards.vouchers = JSON.parse(JSON.stringify(DEFAULT_REWARDS.vouchers));
      }
      if (!Array.isArray(state.rewards.pointLogs)) state.rewards.pointLogs = [];
      if (!Array.isArray(state.rewards.redemptions)) state.rewards.redemptions = [];
    } catch (e) {
      console.error('loadRewards failed:', e);
    }
  }

  async function saveRewards(skipCloudSync = false) {
    await apiJson('/api/rewards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.rewards, null, 2),
    });
    updateNavPointsBadge();
    if (!skipCloudSync) stampAndPushCloud();
  }

  // ---------------- GitHub Private Repo Cloud Sync ----------------
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const bin = atob(String(b64 || '').replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function getCloudSyncTarget() {
    const repoStr = String(state.config.syncRepo || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
    const token = String(state.config.syncToken || '').trim();
    const parts = repoStr.split('/').filter(Boolean);
    if (parts.length !== 2 || !token) return null;
    return {
      owner: parts[0],
      repo: parts[1],
      token,
      apiUrl: `https://api.github.com/repos/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts[1])}/contents/sync_bundle.json`,
    };
  }

  function setCloudSyncStatus(text, isErr = false) {
    const el = $('cloudSyncStatus');
    if (!el) return;
    el.textContent = text;
    el.style.color = isErr ? '#dc2626' : '#059669';
  }

  async function persistSyncTimestamp(ts) {
    state.config.syncLastUpdatedAt = ts;
    try {
      await apiJson('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.config, null, 2),
      });
    } catch {}
  }

  function stampAndPushCloud() {
    if (!getCloudSyncTarget()) return;
    state.config.syncLastUpdatedAt = new Date().toISOString();
    mergeAndSyncCloud({ direction: 'push', silent: true });
  }

  async function mergeAndSyncCloud({ direction = 'both', silent = true } = {}) {
    if (state.cloudMode) return;
    const target = getCloudSyncTarget();
    if (!target) {
      if (!silent) setCloudSyncStatus('请先填写私有仓库名和 Token', true);
      return;
    }
    if (state.isCloudSyncing) {
      if (direction === 'push') state.cloudSyncQueued = true;
      return;
    }
    state.isCloudSyncing = true;
    if (!silent) setCloudSyncStatus('正在连接 GitHub 同步中...');

    try {
      const headers = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${target.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      };

      // 1. Fetch remote sync_bundle.json
      let remoteExists = false;
      let remoteSha = '';
      let remoteBundle = null;
      const getRes = await fetch(`${target.apiUrl}?t=${Date.now()}`, { headers, cache: 'no-store' });
      if (getRes.status === 200) {
        const meta = await getRes.json();
        remoteExists = true;
        remoteSha = meta.sha || '';
        if (meta.content) {
          remoteBundle = JSON.parse(base64ToUtf8(meta.content));
        }
      } else if (getRes.status !== 404) {
        const errJson = await getRes.json().catch(() => ({}));
        throw new Error(errJson.message || `HTTP ${getRes.status}`);
      }

      let pulledAnything = false;
      let needPush = !remoteExists || direction === 'push';

      if (remoteBundle && typeof remoteBundle === 'object') {
        const remoteSessions = Array.isArray(remoteBundle.sessions) ? remoteBundle.sessions : [];
        const localMap = new Map(state.sessions.map((s) => [s.id, s]));
        const remoteMap = new Map(remoteSessions.map((s) => [s.id, s]));

        // Merge sessions by id union (prefer scored session if one lacks evaluation)
        for (const rs of remoteSessions) {
          if (!rs || !rs.id) continue;
          const ls = localMap.get(rs.id);
          if (!ls || (!ls.evaluation && rs.evaluation)) {
            await apiJson(`/api/autosave?id=${encodeURIComponent(rs.id)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(rs, null, 2),
            });
            localMap.set(rs.id, rs);
            pulledAnything = true;
          }
        }
        for (const ls of state.sessions) {
          if (!ls || !ls.id) continue;
          const rs = remoteMap.get(ls.id);
          if (!rs || (!rs.evaluation && ls.evaluation)) {
            needPush = true;
          }
        }
        if (pulledAnything) {
          state.sessions = Array.from(localMap.values()).sort((a, b) =>
            String(b.startedAt || b.id).localeCompare(String(a.startedAt || a.id))
          );
        }

        // Compare updatedAt for rewards & error_ledger
        const rTs = String(remoteBundle.updatedAt || '');
        const lTs = String(state.config.syncLastUpdatedAt || '');
        if (direction !== 'push' && rTs && rTs > lTs) {
          if (remoteBundle.rewards && typeof remoteBundle.rewards === 'object') {
            state.rewards = remoteBundle.rewards;
            await saveRewards(true);
            pulledAnything = true;
          }
          if (Array.isArray(remoteBundle.ledger)) {
            state.ledger = remoteBundle.ledger;
            await saveLedger(true);
            pulledAnything = true;
          }
          await persistSyncTimestamp(rTs);
        } else if (lTs && (!rTs || lTs > rTs)) {
          needPush = true;
        }
      }

      if (pulledAnything) {
        renderLedgerTab();
        renderHistoryTab();
        renderRewardsTab();
        renderEchoAndScaffold();
        updatePearlProgressUI();
      }

      if (needPush) {
        const nowIso = new Date().toISOString();
        const bundle = {
          version: 1,
          updatedAt: nowIso,
          rewards: state.rewards,
          ledger: state.ledger,
          sessions: state.sessions,
        };
        const putBody = {
          message: `Sync KET data (${nowIso})`,
          content: utf8ToBase64(JSON.stringify(bundle)),
        };
        if (remoteSha) putBody.sha = remoteSha;

        const putRes = await fetch(target.apiUrl, {
          method: 'PUT',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(putBody),
        });
        if (!putRes.ok) {
          const errJson = await putRes.json().catch(() => ({}));
          throw new Error(errJson.message || `HTTP ${putRes.status}`);
        }
        await persistSyncTimestamp(nowIso);
      }

      if (!silent) {
        setCloudSyncStatus(`✅ 同步成功！(${state.sessions.length} 场记录 · ${state.rewards.pointsBalance || 0} 分)`);
      }
    } catch (e) {
      console.warn('Cloud sync failed:', e);
      if (!silent) {
        setCloudSyncStatus(`同步失败：${e.message}`, true);
      }
    } finally {
      state.isCloudSyncing = false;
      if (state.cloudSyncQueued) {
        state.cloudSyncQueued = false;
        mergeAndSyncCloud({ direction: 'push', silent: true });
      }
    }
  }

  function updateNavPointsBadge() {
    if ($('navPointsBadge')) {
      $('navPointsBadge').textContent = `${state.rewards.pointsBalance || 0} 分`;
    }
  }

  function getRankTitle(totalPts) {
    if (totalPts >= 2000) return 'Lv.5 KET 卓越传奇';
    if (totalPts >= 1000) return 'Lv.4 复仇者精英';
    if (totalPts >= 500) return 'Lv.3 末地大师';
    if (totalPts >= 200) return 'Lv.2 红石工程师';
    return 'Lv.1 新手探险家';
  }

  async function recordSessionPearls(cambridgeScale, snap = null) {
    const charId = (snap && snap.characterId) || getEffectiveCharacter().id;
    const s = (snap && snap.pearlStats) || state.pearlStats;
    const totalPearls = (snap && typeof snap.diamondCount === 'number') ? snap.diamondCount : state.diamondCount;
    const sid = (snap && snap.sessionId) || state.sessionId;
    const topicTitle = (snap && snap.topicTitle) || getEffectiveTopicContext().displayTitle;
    const parts = [];
    if (s.warmupBonus > 0) parts.push(`热身通关 +${s.warmupBonus}`);
    else if (s.echoIdsLit && s.echoIdsLit.size > 0) parts.push(`热身通关 +${s.echoIdsLit.size}`);
    if (s.topicCuePearls > 0) parts.push(`连接词 +${s.topicCuePearls}`);
    if (s.questionCount > 0) parts.push(`主动提问 +${s.questionCount}`);
    if (s.usedCorrectlyBonus > 0) parts.push(`语法清晰 +${s.usedCorrectlyBonus}`);
    if (s.finishBonus > 0) parts.push(`完赛 +${s.finishBonus}`);
    if (s.peekPenalty > 0) parts.push(`偷看超3次 -${s.peekPenalty}`);
    const breakdownText = parts.join(' ｜ ') || '基础参与';

    const today = todayYMD();
    if (state.rewards.lastTrainedDate !== today) {
      const prev = state.rewards.lastTrainedDate ? new Date(state.rewards.lastTrainedDate + 'T00:00:00') : null;
      const cur = new Date(today + 'T00:00:00');
      const diffDays = prev ? Math.round((cur - prev) / 86400000) : 0;
      state.rewards.streakDays = diffDays === 1 ? (state.rewards.streakDays || 0) + 1 : 1;
      state.rewards.lastTrainedDate = today;
    }

    state.rewards.unspunPearls = (state.rewards.unspunPearls || 0) + totalPearls;
    state.rewards.totalPearlsEarned = (state.rewards.totalPearlsEarned || 0) + totalPearls;
    state.rewards.byCharacter[charId] = (state.rewards.byCharacter[charId] || 0) + totalPearls;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    state.rewards.pointLogs.unshift({
      sessionId: sid,
      date: today,
      time: timeStr,
      topicTitle,
      character: charId,
      cambridgeScale,
      pearlsEarned: totalPearls,
      breakdownText,
      spins: [],
      pointsEarned: 0,
    });

    await saveRewards();
    return { pearlsEarned: totalPearls, breakdownText };
  }

  function renderRewardsTab() {
    updateNavPointsBadge();
    const r = state.rewards;
    if ($('rwBalance')) $('rwBalance').textContent = String(r.pointsBalance || 0);
    if ($('rwTotalEarned')) $('rwTotalEarned').textContent = String(r.totalPointsEarned || 0);
    if ($('rwTotalSpent')) $('rwTotalSpent').textContent = String(r.totalPointsSpent || 0);
    if ($('rwUnspunPearls')) $('rwUnspunPearls').textContent = String(r.unspunPearls || 0);
    if ($('openWheelFromTabBtn')) $('openWheelFromTabBtn').disabled = false;
    if ($('rwRankTitle')) $('rwRankTitle').textContent = getRankTitle(r.totalPointsEarned || 0);
    if ($('rwStreakDays')) $('rwStreakDays').textContent = `连续训练 ${r.streakDays || 0} 天`;

    if ($('rwCharCollection')) {
      const items = [
        ['enderman', '🟣 末影珍珠'],
        ['melody', '🎵 猫咪音符'],
        ['hulk', '💚 伽马晶体'],
        ['nailong', '⭐ 奶龙星星'],
        ['examiner', '🏆 考官徽章'],
      ];
      $('rwCharCollection').innerHTML = items.map(([id, label]) => `
        <div class="char-collect-card ${state.wheelEmblemChar === id ? 'selected' : ''}" data-char="${id}">
          <span>${label}</span>
          <span class="char-collect-num">${(r.byCharacter && r.byCharacter[id]) || 0}</span>
        </div>`).join('');

      $('rwCharCollection').querySelectorAll('.char-collect-card').forEach((card) => {
        card.addEventListener('click', () => {
          state.wheelEmblemChar = card.dataset.char || 'enderman';
          renderRewardsTab();
        });
      });
    }

    drawWheelOnCanvas($('inlineLuckyWheelCanvas'));
    updateWheelControls();

    if ($('voucherList')) {
      const bal = r.pointsBalance || 0;
      $('voucherList').innerHTML = (r.vouchers || []).map((v) => {
        const ready = bal >= v.cost;
        const pct = Math.min(100, Math.round((bal / Math.max(1, v.cost)) * 100));
        return `
          <div class="voucher-card ${ready ? 'ready' : ''}">
            <div class="voucher-head">
              <span class="voucher-tier">${escapeHtml(v.tier || '奖励')}</span>
              <span class="voucher-cost">${v.cost} 分</span>
            </div>
            <div class="voucher-title">${escapeHtml(v.title)}</div>
            <div class="voucher-prog-track"><div class="voucher-prog-fill" style="width:${pct}%"></div></div>
            <div style="font-size:11px;color:var(--muted);">${ready ? '✅ 积分已达标，可以兑换！' : `还差 ${v.cost - bal} 分（已攒 ${pct}%）`}</div>
            <div class="voucher-actions">
              <button type="button" class="btn ${ready ? 'btn-success' : 'btn-outline'} btn-sm redeem-voucher-btn" data-vid="${escapeHtml(v.id)}" ${ready ? '' : 'disabled'}>🎁 立即兑换</button>
              <button type="button" class="btn btn-outline btn-sm del-voucher-btn" data-vid="${escapeHtml(v.id)}" title="删除该奖励项">🗑️</button>
            </div>
          </div>`;
      }).join('');

      $('voucherList').querySelectorAll('.redeem-voucher-btn').forEach((btn) => {
        btn.addEventListener('click', () => redeemVoucher(btn.dataset.vid));
      });
      $('voucherList').querySelectorAll('.del-voucher-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          state.rewards.vouchers = (state.rewards.vouchers || []).filter((x) => x.id !== btn.dataset.vid);
          await saveRewards();
          renderRewardsTab();
        });
      });
    }

    if ($('pointLogsList')) {
      const logs = r.pointLogs || [];
      $('pointLogsList').innerHTML = logs.length
        ? logs.map((log) => `
          <div class="log-row">
            <div class="log-row-top">
              <span>${escapeHtml(log.date)} ${escapeHtml(log.time || '')} · ${escapeHtml(log.topicTitle || '')}</span>
              <span style="color:var(--success);">+${log.pointsEarned || 0} 分</span>
            </div>
            <div class="log-row-sub">获得 ${log.pearlsEarned || 0} 颗（${escapeHtml(log.breakdownText || '')}）｜ 转盘：${(log.spins || []).length ? log.spins.map((p) => `${p}分`).join(' / ') : '待抽奖'}</div>
          </div>`).join('')
        : '<div class="empty-hint">完成一场正式训练后，这里会自动记录每次赚取的珍珠与转盘积分。</div>';
    }

    if ($('redemptionLogsList')) {
      const reds = r.redemptions || [];
      $('redemptionLogsList').innerHTML = reds.length
        ? reds.map((rd) => `
          <div class="log-row">
            <div class="log-row-top">
              <span>🎁 ${escapeHtml(rd.title)}</span>
              <span style="color:var(--danger);">-${rd.cost} 分</span>
            </div>
            <div class="log-row-sub">${escapeHtml(rd.date)} ${escapeHtml(rd.time || '')} ｜ 兑换后余额：${rd.balanceAfter} 分</div>
          </div>`).join('')
        : '<div class="empty-hint">暂无兑换记录，攒够 300 分就能换第一个小奖励啦！</div>';
    }
  }

  async function redeemVoucher(voucherId) {
    const v = (state.rewards.vouchers || []).find((x) => x.id === voucherId);
    if (!v) return;
    if ((state.rewards.pointsBalance || 0) < v.cost) {
      alert(`积分不足，还差 ${v.cost - (state.rewards.pointsBalance || 0)} 分。`);
      return;
    }
    if (!confirm(`确定消耗 ${v.cost} 积分兑换「${v.title}」吗？`)) return;

    state.rewards.pointsBalance -= v.cost;
    state.rewards.totalPointsSpent = (state.rewards.totalPointsSpent || 0) + v.cost;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    state.rewards.redemptions.unshift({
      date: todayYMD(),
      time: timeStr,
      title: v.title,
      cost: v.cost,
      balanceAfter: state.rewards.pointsBalance,
    });
    await saveRewards();
    renderRewardsTab();
    playRewardChime();
    alert(`🎉 兑换成功！已核销「${v.title}」，当前剩余 ${state.rewards.pointsBalance} 积分。`);
  }

  function openWheelModal(sessionId) {
    state.activeWheelSessionId = sessionId || '';
    $('wheelSpinHistory').innerHTML = '';
    $('wheelResultText').textContent = '点击下方按钮开始转动幸运转盘，保底 10~50 分！';
    drawWheelOnCanvas($('luckyWheelCanvas'));
    updateWheelControls();
    $('wheelModal').classList.remove('hidden');
  }

  function closeWheelModal() {
    if (state.wheelSpinning) return;
    $('wheelModal').classList.add('hidden');
    if (state.activeWheelSessionId) {
      const s = state.sessions.find((x) => x.id === state.activeWheelSessionId);
      if (s) renderScoreCard($('scoreCardSection'), s);
    }
    renderRewardsTab();
  }

  function updateWheelControls() {
    const left = state.rewards.unspunPearls || 0;
    const spinning = state.wheelSpinning;
    if ($('wheelRemainingPearls')) $('wheelRemainingPearls').textContent = `剩余 ${left} 颗`;
    if ($('spinOneBtn')) $('spinOneBtn').disabled = left <= 0 || spinning;
    if ($('spinAllBtn')) $('spinAllBtn').disabled = left <= 0 || spinning;

    if ($('inlineWheelRemaining')) $('inlineWheelRemaining').textContent = `待抽 ${left} 颗`;
    if ($('inlineSpinOneBtn')) $('inlineSpinOneBtn').disabled = left <= 0 || spinning;
    if ($('inlineSpinAllBtn')) $('inlineSpinAllBtn').disabled = left <= 0 || spinning;
  }

  function getWheelSliceBounds() {
    const totalWeight = WHEEL_SLICES.reduce((acc, s) => acc + s.weight, 0) || 100;
    let cursorDeg = 0;
    return WHEEL_SLICES.map((slice) => {
      const spanDeg = (slice.weight / totalWeight) * 360;
      const startDeg = cursorDeg;
      const endDeg = cursorDeg + spanDeg;
      const midDeg = (startDeg + endDeg) / 2;
      cursorDeg = endDeg;
      return {
        startDeg,
        endDeg,
        midDeg,
        startRad: -Math.PI / 2 + (startDeg * Math.PI) / 180,
        endRad: -Math.PI / 2 + (endDeg * Math.PI) / 180,
        arcRad: (spanDeg * Math.PI) / 180,
        pct: Math.round((slice.weight / totalWeight) * 100),
      };
    });
  }

  function drawWheelOnCanvas(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = cx - 8;
    const boundsList = getWheelSliceBounds();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    WHEEL_SLICES.forEach((slice, i) => {
      const b = boundsList[i];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, b.startRad, b.endRad);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = slice.weight <= 3 ? 1.5 : 2.5;
      ctx.stroke();

      if (slice.weight <= 3) {
        return;
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(b.startRad + b.arcRad / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      if (slice.weight <= 5) {
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
        ctx.fillText(slice.label.replace(/\s+/g, ''), r - 14, 0);
      } else {
        ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
        ctx.fillText(slice.label, r - 18, 6);
        ctx.font = '12px "Microsoft YaHei", sans-serif';
        ctx.fillText(slice.tier, r - 18, -12);
      }
      ctx.restore();
    });

    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.stroke();

    const emblem = (CHARACTERS[state.wheelEmblemChar] && CHARACTERS[state.wheelEmblemChar].rewardIcon) || '🟣';
    ctx.font = '22px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emblem, cx, cy + 1);
  }

  function playWheelSpinTicks(durationMs = 3100) {
    if (!state.soundEnabled) return;
    try {
      const ctx = state.playCtx || new (window.AudioContext || window.webkitAudioContext)();
      const base = ctx.currentTime;
      const totalTicks = 24;
      for (let i = 0; i < totalTicks; i++) {
        const p = i / (totalTicks - 1);
        const t = (1 - Math.pow(1 - p, 2.5)) * (durationMs / 1000) * 0.94;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(760 + (1 - p) * 320, base + t);
        gain.gain.setValueAtTime(0.035, base + t);
        gain.gain.exponentialRampToValueAtTime(0.001, base + t + 0.025);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(base + t);
        osc.stop(base + t + 0.028);
      }
    } catch {}
  }

  function spawnWheelBurst(layerEl, isJackpot) {
    if (!layerEl) return;
    const emblem = (CHARACTERS[state.wheelEmblemChar] && CHARACTERS[state.wheelEmblemChar].rewardIcon) || '🟣';
    const icons = isJackpot ? ['🎉', '👑', emblem, '✨', '💎', '🌟'] : ['✨', emblem, '⭐'];
    const total = isJackpot ? 14 : 6;
    for (let i = 0; i < total; i++) {
      const span = document.createElement('span');
      span.className = 'reward-particle';
      span.textContent = icons[i % icons.length];
      const angle = (Math.PI * 2 * i) / total;
      const dist = isJackpot ? 110 + (i % 3) * 28 : 75;
      span.style.left = '50%';
      span.style.top = '45%';
      span.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      span.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist - 30)}px`);
      layerEl.appendChild(span);
      setTimeout(() => span.remove(), 1450);
    }
  }

  function pickWeightedSliceIndex() {
    const totalWeight = WHEEL_SLICES.reduce((acc, s) => acc + s.weight, 0);
    let rand = Math.random() * totalWeight;
    for (let i = 0; i < WHEEL_SLICES.length; i++) {
      rand -= WHEEL_SLICES[i].weight;
      if (rand <= 0) return i;
    }
    return 0;
  }

  async function applySpinResult(slice, { skipSave = false } = {}) {
    state.rewards.unspunPearls = Math.max(0, (state.rewards.unspunPearls || 0) - 1);
    state.rewards.totalPointsEarned = (state.rewards.totalPointsEarned || 0) + slice.points;
    state.rewards.pointsBalance = (state.rewards.pointsBalance || 0) + slice.points;

    let targetLog = state.activeWheelSessionId
      ? (state.rewards.pointLogs || []).find((l) => l.sessionId === state.activeWheelSessionId)
      : (state.rewards.pointLogs || [])[0];
    if (targetLog) {
      if (!Array.isArray(targetLog.spins)) targetLog.spins = [];
      targetLog.spins.push(slice.points);
      targetLog.pointsEarned = (targetLog.pointsEarned || 0) + slice.points;
    }
    if (!skipSave) await saveRewards();
  }

  function runWheelSpin({ target = 'inline' } = {}) {
    if (state.wheelSpinning) return Promise.resolve();
    if ((state.rewards.unspunPearls || 0) <= 0) return Promise.resolve();

    state.wheelSpinning = true;
    updateWheelControls();

    const isInline = target === 'inline';
    const canvas = $(isInline ? 'inlineLuckyWheelCanvas' : 'luckyWheelCanvas');
    const resultEl = $(isInline ? 'inlineWheelResult' : 'wheelResultText');
    const historyEl = $(isInline ? 'inlineWheelHistory' : 'wheelSpinHistory');
    const burstEl = $(isInline ? 'inlineWheelBurst' : 'modalWheelBurst');

    const idx = pickWeightedSliceIndex();
    const slice = WHEEL_SLICES[idx];
    const bounds = getWheelSliceBounds()[idx];
    const targetOffsetDeg = (360 - bounds.midDeg + 360) % 360;
    const angleKey = isInline ? 'inlineWheelAngleDeg' : 'wheelAngleDeg';
    const currentMod = ((state[angleKey] % 360) + 360) % 360;
    const delta = ((targetOffsetDeg - currentMod + 360) % 360) + 360 * 5;
    state[angleKey] += delta;

    if (resultEl) resultEl.textContent = '🎡 幸运指针飞转中...';
    if (canvas) canvas.style.transform = `rotate(${state[angleKey]}deg)`;
    playWheelSpinTicks(3100);

    return new Promise((resolve) => {
      setTimeout(async () => {
        await applySpinResult(slice);
        if (resultEl) {
          resultEl.textContent = `🎉 恭喜抽中【${slice.tier}】+${slice.points} 积分！（当前总余额 ${state.rewards.pointsBalance} 分）`;
        }
        if (historyEl) {
          const pill = document.createElement('span');
          pill.className = 'tag';
          pill.textContent = `+${slice.points} 分`;
          historyEl.appendChild(pill);
        }
        spawnWheelBurst(burstEl, slice.points >= 30);
        playRewardChime();
        state.wheelSpinning = false;
        updateWheelControls();
        renderRewardsTab();
        resolve();
      }, 3200);
    });
  }

  async function spinWheelAll(target = 'modal') {
    if (state.wheelSpinning || (state.rewards.unspunPearls || 0) <= 0) return;
    state.wheelSpinning = true;
    updateWheelControls();

    const isInline = target === 'inline';
    const canvas = $(isInline ? 'inlineLuckyWheelCanvas' : 'luckyWheelCanvas');
    const resultEl = $(isInline ? 'inlineWheelResult' : 'wheelResultText');
    const historyEl = $(isInline ? 'inlineWheelHistory' : 'wheelSpinHistory');
    const burstEl = $(isInline ? 'inlineWheelBurst' : 'modalWheelBurst');
    const angleKey = isInline ? 'inlineWheelAngleDeg' : 'wheelAngleDeg';

    const count = state.rewards.unspunPearls;
    let totalWon = 0;
    const results = [];
    for (let i = 0; i < count; i++) {
      const idx = pickWeightedSliceIndex();
      const slice = WHEEL_SLICES[idx];
      totalWon += slice.points;
      results.push(slice.points);
      await applySpinResult(slice, { skipSave: true });
    }

    // Start wheel spin animation immediately while persisting all spins in a single request
    state[angleKey] += 360 * 5;
    if (resultEl) resultEl.textContent = `⚡ 正在连抽 ${count} 颗...`;
    if (canvas) {
      void canvas.offsetWidth;
      canvas.style.transform = `rotate(${state[angleKey]}deg)`;
    }
    playWheelSpinTicks(2200);
    const savePromise = saveRewards().catch((err) => console.error('spinWheelAll saveRewards failed:', err));

    setTimeout(async () => {
      await savePromise;
      if (historyEl) {
        results.forEach((pts) => {
          const pill = document.createElement('span');
          pill.className = 'tag';
          pill.textContent = `+${pts} 分`;
          historyEl.appendChild(pill);
        });
      }
      if (resultEl) {
        resultEl.textContent = `⚡ 连抽 ${count} 次共获得 +${totalWon} 积分！（当前总余额 ${state.rewards.pointsBalance} 分）`;
      }
      spawnWheelBurst(burstEl, results.some((p) => p >= 30) || totalWon >= 60);
      playRewardChime();
      state.wheelSpinning = false;
      updateWheelControls();
      renderRewardsTab();
    }, 2300);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
