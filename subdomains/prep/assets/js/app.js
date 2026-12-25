import { CONFIG } from './config.js';
import { renderMarkdown, escapeHtml } from './markdown.js';
import { FILING_FORUMS, FILING_GUIDES, FORUM_CHOOSER, FILING_DISCLAIMER } from './filing.js';
import {
  SELFHELP_PACKS, SELFHELP_DISCLAIMER, SELFHELP_CONTACTS, getSelfHelpPack, packDocumentsFor,
  SELFHELP_DIFFERENT, PRICING_NOTE, SELFHELP_PLANS, ATTORNEY_PANEL, HANDOVER_QUESTIONS,
  SELFHELP_DEADLINES, SHIELD_RULES,
} from './selfhelp.js';

/* ==========================================================================
   Prep — front end (no build step)
   Flows: full-screen onboarding carousel -> new-client intake wizard ->
          matter workspace (chat with citation chips + source pane,
          Brief Checker, Clients)
   ========================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const KEYS = {
  theme: 'prep.theme',
  auth: 'prep.auth.v1',
};

const state = {
  authToken: null,
  authExpiresAt: 0,
  lockTimer: null,
  pinIntent: 'intake',
  loggingIn: false,
  view: 'onboarding',
  carousel: { slide: 0, clientType: '', lastPracticeType: 'Sole practitioner', needs: '', selfhelpPack: '', touched: false },
  guide: { messages: [], busy: false, pending: '', last: null },
  intake: { step: 1, docs: [], busy: false, result: null, stageTimer: null },
  ws: {
    tab: 'chat',
    clients: [],
    clientsLoaded: false,
    activeMatterId: null,
    matter: null,
    loadedMatterId: null,
    loadingMatterId: null,
    documents: [],
    messages: [],
    streaming: false,
    controller: null,
    usage: null,
    pendingSelfHelp: null,
  },
  audit: { busy: false, data: null, fileName: '' },
  draft: { busy: false, current: null, drafts: [], matterId: '', templateId: '', loadedFor: '', warn: null },
  filing: { forum: '', city: '', matterId: '', mapToken: 0 },
  vault: { clientId: '', data: null, folderFilter: '', datasetFilter: '', search: '', uploadDocs: [], uploadBusy: false },
  selfhelp: {
    matterId: '', packId: '', saved: null, matterData: null, loadToken: 0, saveTimer: null, saveState: '',
    vaultFiles: null, vaultClientId: '', autoMatches: {}, city: '', mapShown: false, mapToken: 0, starting: false,
  },
  signPad: null,
  source: null,
  sourcePane: null,
};

const els = {
  onboarding: $('#view-onboarding'),
  onboardingField: $('#onboarding-field'),
  intake: $('#view-intake'),
  app: $('#view-app'),
  welcomeOpen: $('#welcome-open'),
  welcomeWhy: $('#welcome-why'),
  welcomePricing: $('#welcome-pricing'),
  gateGuideForm: $('#gate-guide-form'),
  gateGuideInput: $('#gate-guide-input'),
  gatePractice: $('#gate-practice'),
  backToGuide: $('#back-to-guide'),
  unlockChange: $('#unlock-change'),
  unlockEyebrow: $('#unlock-eyebrow'),
  unlockTitle: $('#unlock-title'),
  unlockSub: $('#unlock-sub'),
  carouselControls: $('#carousel-controls'),
  guideHome: $('#guide-home'),
  practiceHome: $('#practice-home'),
  guideThread: $('#guide-thread'),
  guideWhyLink: $('#guide-why-link'),
  guidePricingLink: $('#guide-pricing-link'),
  emptyViewClientsP: $('#empty-view-clients-p'),
  newClientLabel: $('#new-client-label'),
  emptyNewLabel: $('#empty-new-label'),
  whyModal: $('#why-modal'),
  whyClose: $('#why-close'),
  whyDone: $('#why-done'),
  whyPricing: $('#why-pricing'),
  whyContent: $('#why-content'),
  pricingModal: $('#pricing-modal'),
  pricingClose: $('#pricing-close'),
  pricingDone: $('#pricing-done'),
  pricingWhy: $('#pricing-why'),
  pricingNote: $('#pricing-note'),
  pricingContent: $('#pricing-content'),
  selfhelpWhy: $('#selfhelp-why'),
  selfhelpPricing: $('#selfhelp-pricing'),
  selfhelpDates: $('#selfhelp-dates'),
  selfhelpShield: $('#selfhelp-shield'),
  datesModal: $('#dates-modal'),
  datesClose: $('#dates-close'),
  datesDone: $('#dates-done'),
  dlType: $('#dl-type'),
  dlDate: $('#dl-date'),
  dlCalc: $('#dl-calc'),
  dlResult: $('#dl-result'),
  chronoInput: $('#chrono-input'),
  chronoFile: $('#chrono-file'),
  chronoBuild: $('#chrono-build'),
  chronoDownload: $('#chrono-download'),
  chronoClear: $('#chrono-clear'),
  chronoResult: $('#chrono-result'),
  shieldModal: $('#shield-modal'),
  shieldClose: $('#shield-close'),
  shieldDone: $('#shield-done'),
  shieldInput: $('#shield-input'),
  shieldRun: $('#shield-run'),
  shieldResult: $('#shield-result'),
  shieldNote: $('#shield-note'),
  composerNote: $('.composer-note'),
  referralModal: $('#referral-modal'),
  referralClose: $('#referral-close'),
  referralCancel: $('#referral-cancel'),
  referralSend: $('#referral-send'),
  referralSummary: $('#referral-summary'),
  referralName: $('#referral-name'),
  referralEmail: $('#referral-email'),
  referralPhone: $('#referral-phone'),
  referralContact: $('#referral-contact'),
  referralNote: $('#referral-note'),
  referralConsent: $('#referral-consent'),
  referralError: $('#referral-error'),
  referralResult: $('#referral-result'),
  practiceTypes: $('#practice-types'),
  trackHint: $('#track-hint'),
  unlockSummary: $('#unlock-summary'),
  carouselTrack: $('#carousel-track'),
  dots: $('#carousel-dots'),
  prev: $('#carousel-prev'),
  next: $('#carousel-next'),
  skip: $('#skip-onboarding'),
  brandHome: $('#brand-home'),
  authedCta: $('#onboarding-authed'),
  startOnboardingBtn: $('#start-onboarding-btn'),
  openWorkspaceBtn: $('#open-workspace-btn'),
  pinForm: $('#pin-form'),
  pinInput: $('#pin-input'),
  pinSubmit: $('#pin-submit'),
  pinError: $('#pin-error'),
  pinHint: $('#pin-hint'),
  pinWorkspaceBtn: $('#pin-workspace-btn'),
  toast: $('#toast'),
  themeToggles: $$('[data-theme-toggle]'),
  // carousel step 2 (practice needs vs self-help packs)
  slide2Eyebrow: $('#slide2-eyebrow'),
  slide2Title: $('#slide2-title'),
  slide2Lead: $('#slide2-lead'),
  needsPractice: $('#needs-practice'),
  needsSelfhelp: $('#needs-selfhelp'),
  // intake
  intakeHeading: $('#intake-heading'),
  intakeSub: $('#intake-sub'),
  intakeExit: $('#intake-exit'),
  intakeHome: $('#intake-home'),
  labelClientName: $('#label-client-name'),
  intakeConsentText: $('#intake-consent-text'),
  fieldFirm: $('#field-firm'),
  fieldRole: $('#field-role'),
  fieldPractice: $('#field-practice'),
  stepperLabel1: $('#stepper-label-1'),
  stepperLabel2: $('#stepper-label-2'),
  stepperLabel3: $('#stepper-label-3'),
  stepper: $('#intake-stepper'),
  selectionTags: $('#intake-selection-tags'),
  intakeDocs: $('#intake-doc-list'),
  intakeDrop: $('#intake-drop'),
  intakeFiles: $('#intake-files'),
  fileStatus: $('#intake-file-status'),
  docPaste: $('#doc-paste'),
  intakeReview: $('#intake-review'),
  prepResult: $('#prep-result'),
  prepError: $('#prep-error'),
  prepActions: $('#prep-result-actions'),
  prepSteps: $('#prep-steps'),
  prepStageTitle: $('#prep-stage-title'),
  prepStageSub: $('#prep-stage-sub'),
  prepOrb: $('#prep-orb'),
  // workspace
  tabButtons: $$('.tab'),
  tabChat: $('#tab-chat'),
  tabDraft: $('#tab-draft'),
  tabFiling: $('#tab-filing'),
  tabVault: $('#tab-vault'),
  tabAudit: $('#tab-audit'),
  tabClients: $('#tab-clients'),
  usagePill: $('#usage-pill'),
  newClientBtn: $('#new-client-btn'),
  lockBtn: $('#lock-btn'),
  chatEmpty: $('#chat-empty'),
  chatBody: $('#chat-body'),
  chatScroll: $('#chat-scroll'),
  matterBar: $('#matter-bar'),
  briefCard: $('#brief-card'),
  starters: $('#chat-starters'),
  messages: $('#messages'),
  composerWrap: $('#composer-wrap'),
  chatDocs: $('#chat-docs'),
  composer: $('#composer'),
  chatInput: $('#chat-input'),
  attachBtn: $('#attach-btn'),
  chatAttach: $('#chat-attach'),
  sendBtn: $('#send-btn'),
  stopBtn: $('#stop-btn'),
  sourcePane: $('#source-pane'),
  // filing guide
  filingMatter: $('#filing-matter'),
  filingForum: $('#filing-forum'),
  filingCity: $('#filing-city'),
  filingBuild: $('#filing-build'),
  filingOutput: $('#filing-output'),
  // vault
  vaultClient: $('#vault-client'),
  vaultStats: $('#vault-stats'),
  vaultFolders: $('#vault-folders'),
  vaultDataset: $('#vault-dataset'),
  vaultSearch: $('#vault-search'),
  vaultNewFolder: $('#vault-new-folder'),
  vaultUploadOpen: $('#vault-upload-open'),
  vaultEmpty: $('#vault-empty'),
  vaultFiles: $('#vault-files'),
  vaultSource: $('#vault-source-pane'),
  vaultUploadModal: $('#vault-upload-modal'),
  vaultUploadClose: $('#vault-upload-close'),
  vaultUploadCancel: $('#vault-upload-cancel'),
  vaultUploadConfirm: $('#vault-upload-confirm'),
  vaultUploadClient: $('#vault-upload-client'),
  vaultUploadFolder: $('#vault-upload-folder'),
  vaultNewFolderField: $('#vault-new-folder-field'),
  vaultNewFolderName: $('#vault-new-folder-name'),
  vaultUploadDataset: $('#vault-upload-dataset'),
  vaultNewDatasetField: $('#vault-new-dataset-field'),
  vaultNewDatasetName: $('#vault-new-dataset-name'),
  vaultUploadMatter: $('#vault-upload-matter'),
  vaultUploadFiles: $('#vault-upload-files'),
  vaultUploadDrop: $('#vault-upload-drop'),
  vaultUploadStatus: $('#vault-upload-status'),
  vaultUploadDocList: $('#vault-upload-doc-list'),
  vaultUploadPaste: $('#vault-upload-paste'),
  vaultUploadAddPaste: $('#vault-upload-add-paste'),
  vaultUploadError: $('#vault-upload-error'),
  // self-help
  tabSelfHelp: $('#tab-selfhelp'),
  selfhelpMatter: $('#selfhelp-matter'),
  selfhelpCity: $('#selfhelp-city'),
  selfhelpPackCards: $('#selfhelp-pack-cards'),
  selfhelpEmpty: $('#selfhelp-empty'),
  selfhelpOutput: $('#selfhelp-output'),
  selfhelpFindHelp: $('#selfhelp-find-help'),
  helpModal: $('#help-modal'),
  helpClose: $('#help-close'),
  helpDone: $('#help-done'),
  helpContacts: $('#help-contacts'),
  signModal: $('#sign-modal'),
  signClose: $('#sign-close'),
  signCancel: $('#sign-cancel'),
  signApply: $('#sign-apply'),
  signClear: $('#sign-clear'),
  signCanvas: $('#sign-canvas'),
  signName: $('#sign-name'),
  signConsent: $('#sign-consent'),
  signError: $('#sign-error'),
  signHint: $('#sign-hint'),
  clientsEyebrow: $('#clients-eyebrow'),
  clientsTitle: $('#clients-title'),
  clientsList: $('#clients-list'),
  // audit
  auditText: $('#audit-text'),
  auditFile: $('#audit-file'),
  auditFileNote: $('#audit-file-note'),
  auditRun: $('#audit-run'),
  auditClear: $('#audit-clear'),
  auditStatus: $('#audit-status'),
  auditResults: $('#audit-results'),
  // modal
  exportModal: $('#export-modal'),
  exportConfirm: $('#export-confirm'),
  exportClose: $('#export-close'),
  exportCancel: $('#export-cancel'),
  signoff1: $('#signoff-1'),
  signoff2: $('#signoff-2'),
  signoff3: $('#signoff-3'),
  signoffName: $('#signoff-name'),
  signoffRef: $('#signoff-ref'),
  // draft studio
  draftMain: $('#draft-main'),
  draftMatter: $('#draft-matter'),
  draftTemplate: $('#draft-template'),
  draftInstructions: $('#draft-instructions'),
  draftTemplateDesc: $('#draft-template-desc'),
  draftGenerate: $('#draft-generate'),
  draftNote: $('#draft-note'),
  draftEmpty: $('#draft-empty'),
  draftOutputWrap: $('#draft-output-wrap'),
  draftOutputTitle: $('#draft-output-title'),
  draftMeta: $('#draft-meta'),
  draftWarning: $('#draft-warning'),
  draftOutput: $('#draft-output'),
  draftExportBtn: $('#draft-export-btn'),
  draftHistoryWrap: $('#draft-history-wrap'),
  draftHistory: $('#draft-history'),
  draftSource: $('#draft-source-pane'),
  // draft sign-off modal
  draftExportModal: $('#draft-export-modal'),
  draftExportClose: $('#draft-export-close'),
  draftExportCancel: $('#draft-export-cancel'),
  draftExportConfirm: $('#draft-export-confirm'),
  dsign1: $('#dsign-1'),
  dsign2: $('#dsign-2'),
  dsign3: $('#dsign-3'),
  dsignName: $('#dsign-name'),
};

/* --------------------------------------------------------------------------
   Tiny helpers
   -------------------------------------------------------------------------- */
function escapeAttr(v) { return escapeHtml(String(v === undefined || v === null ? '' : v)); }
function fmtNum(n) { return Number(n || 0).toLocaleString('en-ZA'); }
function fmtDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  } catch { return String(iso); }
}
function fmtDateTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
  } catch { return String(iso); }
}
function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'NC';
  return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
}
function safeUrl(url) {
  const u = String(url || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

let toastTimer = null;
function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2800);
}

function svgIcon(id, cls = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon' + (cls ? ' ' + cls : ''));
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', '#' + id);
  svg.appendChild(use);
  return svg;
}

/* --------------------------------------------------------------------------
   Theme
   -------------------------------------------------------------------------- */
function applyTheme(theme) {
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}
function initTheme() {
  let stored = null;
  try { stored = localStorage.getItem(KEYS.theme); } catch { /* ignore */ }
  applyTheme(stored);
}
function toggleTheme() {
  const current = document.documentElement.dataset.theme
    || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(KEYS.theme, next); } catch { /* ignore */ }
  if (state.view === 'onboarding' && startOnboardingField) startOnboardingField();
}

/* --------------------------------------------------------------------------
   Auth: PIN -> Worker session token
   -------------------------------------------------------------------------- */
function isAuthed() { return Boolean(state.authToken) && state.authExpiresAt > Date.now() + 5000; }

function setAuth(auth) {
  state.authToken = auth ? auth.token : null;
  state.authExpiresAt = auth ? auth.expiresAt : 0;
  try {
    if (auth) localStorage.setItem(KEYS.auth, JSON.stringify(auth));
    else localStorage.removeItem(KEYS.auth);
  } catch { /* ignore */ }
  clearTimeout(state.lockTimer);
  state.lockTimer = null;
  if (auth && state.authExpiresAt) {
    const delay = Math.max(1000, Math.min(state.authExpiresAt - Date.now(), 2147483000));
    state.lockTimer = setTimeout(() => {
      if (!isAuthed()) lockApp('Your session expired. Enter your PIN to continue.');
    }, delay);
  }
}

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(KEYS.auth);
    if (!raw) return null;
    const a = JSON.parse(raw);
    if (a && typeof a.token === 'string' && typeof a.expiresAt === 'number' && a.expiresAt > Date.now() + 5000) {
      return { token: a.token, expiresAt: a.expiresAt };
    }
  } catch { /* ignore */ }
  return null;
}

async function api(path, { method = 'GET', body, signal, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && state.authToken) headers.Authorization = 'Bearer ' + state.authToken;
  let res;
  try {
    res = await fetch(CONFIG.API_BASE + path, {
      method, headers, signal, body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    const e = new Error("Couldn't reach Prep. Check your connection and try again.");
    e.network = true;
    throw e;
  }
  let data = null;
  try { data = await res.json(); } catch { /* ignore */ }
  if (!res.ok) {
    const e = new Error((data && typeof data.error === 'string' && data.error) || 'Something went wrong. Please try again.');
    e.status = res.status;
    e.locked = res.status === 401 || Boolean(data && data.locked);
    throw e;
  }
  return data;
}

function lockApp(message) {
  if (state.ws.streaming && state.ws.controller) {
    try { state.ws.controller.abort(); } catch { /* ignore */ }
  }
  clearInterval(state.intake.stageTimer);
  state.intake.stageTimer = null;
  setAuth(null);
  closeSource();
  state.ws.matter = null;
  state.ws.messages = [];
  state.ws.documents = [];
  state.ws.activeMatterId = null;
  state.ws.streaming = false;
  state.draft = { busy: false, current: null, drafts: [], matterId: '', templateId: state.draft.templateId || '', loadedFor: '', warn: null };
  state.filing.mapToken++;
  state.filing.matterId = '';
  state.filing.forum = '';
  hideExportModal();
  hideDraftExportModal();
  els.auditResults.hidden = true;
  els.auditStatus.hidden = true;
  els.usagePill.hidden = true;
  state.carousel.touched = true;
  showView('onboarding');
  showSlide(3);
  setPinIntent('workspace');
  renderAuthUI();
  if (message) showPinError(message);
  els.pinInput.focus({ preventScroll: true });
}

function showPinError(message) {
  els.pinError.textContent = message;
  els.pinError.hidden = false;
}
function setPinIntent(intent) {
  state.pinIntent = intent === 'workspace' ? 'workspace' : (intent === 'guide' ? 'guide' : 'intake');
  const label = els.pinSubmit.querySelector('span');
  if (label) {
    label.textContent = state.pinIntent === 'workspace' ? 'Unlock & open' : (state.pinIntent === 'guide' ? 'Unlock & ask Prep' : 'Unlock & start');
  }
  if (els.pinWorkspaceBtn) {
    els.pinWorkspaceBtn.hidden = state.pinIntent === 'guide';
    els.pinWorkspaceBtn.textContent = state.pinIntent === 'workspace'
      ? 'New client? Start onboarding instead'
      : 'Already onboarded? Open the workspace instead';
  }
  updateUnlockSummary();
  updateCarouselChrome();
}

/** Bottom arrows/dots are only for the practitioner onboarding steps — the AI-guided hero and PIN are clean. */
function updateCarouselChrome() {
  if (!els.carouselControls) return;
  const i = state.carousel.slide;
  els.carouselControls.hidden = i === 0 || state.pinIntent === 'guide' || state.pinIntent === 'workspace';
}

function renderAuthUI() {
  const authed = isAuthed();
  if (els.authedCta) els.authedCta.hidden = !authed;
  if (els.pinForm) els.pinForm.hidden = authed;
  if (authed) els.pinError.hidden = true;
  if (els.welcomeOpen) els.welcomeOpen.textContent = authed ? 'Open the workspace →' : 'Already onboarded? Open the workspace';
}

async function submitPin(event) {
  if (event) event.preventDefault();
  if (state.loggingIn) return;
  const pin = els.pinInput.value.replace(/\D+/g, '').trim();
  els.pinError.hidden = true;
  if (!/^\d{4,10}$/.test(pin)) {
    showPinError('Enter your numeric PIN.');
    els.pinInput.focus();
    return;
  }
  state.loggingIn = true;
  els.pinInput.disabled = true;
  els.pinSubmit.disabled = true;
  const label = els.pinSubmit.querySelector('span');
  const previous = label ? label.textContent : '';
  if (label) label.textContent = 'Checking…';
  const intent = state.pinIntent;
  try {
    const data = await api('/login', { method: 'POST', body: { pin }, auth: false });
    if (!data || typeof data.token !== 'string') throw new Error('Unexpected login response.');
    setAuth({ token: data.token, expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : Date.now() + 12 * 3600 * 1000 });
    els.pinInput.value = '';
    renderAuthUI();
    toast('Unlocked');
    if (intent === 'guide') {
      const question = state.guide.pending || '';
      state.guide.pending = '';
      enterGuide(question);
    } else if (intent === 'workspace') goWorkspace('chat');
    else openIntake({ fresh: true });
  } catch (err) {
    showPinError(err.message || 'PIN check failed.');
    els.pinInput.value = '';
    els.pinInput.focus();
  } finally {
    state.loggingIn = false;
    els.pinInput.disabled = false;
    els.pinSubmit.disabled = false;
    if (label) {
      label.textContent = state.pinIntent === 'workspace' ? 'Unlock & open' : (state.pinIntent === 'guide' ? 'Unlock & ask Prep' : 'Unlock & start');
    }
  }
}

/* --------------------------------------------------------------------------
   Views
   -------------------------------------------------------------------------- */
function showView(name) {
  state.view = name;
  els.onboarding.hidden = name !== 'onboarding';
  els.intake.hidden = name !== 'intake';
  els.app.hidden = name !== 'workspace';
  if (name === 'onboarding' && startOnboardingField) startOnboardingField();
}

/* --------------------------------------------------------------------------
   Onboarding carousel
   -------------------------------------------------------------------------- */
const SLIDE_COUNT = 4;
const SLIDE_LABELS = ['Welcome', 'Who are you?', 'What do you need?', 'Unlock & start'];

function initCarousel() {
  for (let i = 0; i < SLIDE_COUNT; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', SLIDE_LABELS[i] || ('Step ' + (i + 1)));
    dot.title = SLIDE_LABELS[i] || ('Step ' + (i + 1));
    dot.addEventListener('click', () => { state.carousel.touched = true; showSlide(i); });
    els.dots.appendChild(dot);
  }
  showSlide(0, { user: false });
}

function showSlide(index, { user = true } = {}) {
  const i = Math.max(0, Math.min(SLIDE_COUNT - 1, Number(index) || 0));
  state.carousel.slide = i;
  $$('.slide').forEach((s) => s.classList.toggle('is-active', Number(s.dataset.slide) === i));
  $$('.carousel-dot', els.dots).forEach((d, di) => {
    d.classList.toggle('is-active', di === i);
    d.setAttribute('aria-selected', di === i ? 'true' : 'false');
  });
  if (els.prev) els.prev.disabled = i === 0;
  if (els.next) els.next.disabled = i === SLIDE_COUNT - 1;
  if (user) state.carousel.touched = true;
  if (i === 3) {
    renderAuthUI();
    updateUnlockSummary();
  }
  updateCarouselChrome();
  if (els.carouselTrack) els.carouselTrack.scrollTop = 0;
}

/** Clicking "Legal practice" switches back to the last practice type (default: sole practitioner). */
function selectPracticeTrack() {
  selectOption('clientType', state.carousel.lastPracticeType || 'Sole practitioner');
}

function selectOption(group, value) {
  $$(`[data-group="${group}"][data-value]`).forEach((card) => {
    const on = card.dataset.value === value;
    card.classList.toggle('is-selected', on);
    card.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  state.carousel[group] = value;
  state.carousel.touched = true;
  if (group === 'clientType') {
    if (value !== 'Self-help (no lawyer)') state.carousel.lastPracticeType = value;
    syncCarouselTrack();
  }
}

function selectedClientType() { return state.carousel.clientType || 'Self-help (no lawyer)'; }
function selectedNeeds() { return state.carousel.needs || 'Both'; }
function isSelfHelpSelected() { return selectedClientType() === 'Self-help (no lawyer)'; }
function selectedSelfHelpPack() { return state.carousel.selfhelpPack || ''; }
function selfHelpPackChoice() { return selectedSelfHelpPack() === 'notsure' ? '' : selectedSelfHelpPack(); }
function selfHelpPackChoiceLabel() {
  const p = getSelfHelpPack(selectedSelfHelpPack());
  if (p) return p.title;
  return selectedSelfHelpPack() === 'notsure' ? 'Not sure yet' : 'Not chosen yet';
}

/** Slide 1/2 adapt: practitioners choose a practice type and first need; self-help users choose their situation. */
function syncCarouselTrack() {
  const sh = isSelfHelpSelected();
  if (els.practiceTypes) els.practiceTypes.hidden = sh;
  if (els.needsPractice) els.needsPractice.hidden = sh;
  // Topbar labels: the public (AI-guided) experience uses "matter" wording; legal practices keep "client".
  if (els.newClientLabel) els.newClientLabel.textContent = sh ? 'New matter' : 'New client';
  if (els.emptyNewLabel) els.emptyNewLabel.textContent = 'New client onboarding';
  if (els.slide2Eyebrow) els.slide2Eyebrow.textContent = 'For legal practices · Step 2 of 2';
  if (els.slide2Title) els.slide2Title.textContent = 'What do you need first?';
  if (els.slide2Lead) els.slide2Lead.textContent = 'This sets up your first matter — you can use everything else later.';
  updateUnlockSummary();
  renderChatEmptyMode();
}

/** Unlock slide: one clean PIN screen for three intents — AI guide (public), intake (practices), workspace (returning). */
function updateUnlockSummary() {
  const host = els.unlockSummary;
  const intent = state.pinIntent;
  const setText = (el, text) => { if (el) el.textContent = text; };
  if (intent === 'workspace') {
    setText(els.unlockEyebrow, 'Welcome back');
    if (els.unlockTitle) els.unlockTitle.innerHTML = 'Open your workspace.<br><span class="grad-text">We kept it ready.</span>';
    setText(els.unlockSub, 'Enter your access PIN to continue.');
  } else if (intent === 'guide') {
    setText(els.unlockEyebrow, 'Unlock & ask Prep');
    if (els.unlockTitle) els.unlockTitle.innerHTML = 'Unlock to ask Prep.<br><span class="grad-text">We will work it out with you.</span>';
    setText(els.unlockSub, 'Enter the access PIN — your question is saved and waiting.');
  } else {
    setText(els.unlockEyebrow, 'For legal practices · Unlock & start');
    if (els.unlockTitle) els.unlockTitle.innerHTML = 'Share the matter.<br><span class="grad-text">We prepare it first.</span>';
    setText(els.unlockSub, 'New clients get a prepared workspace before any invoice. Payment comes later — no card needed today.');
  }
  if (els.unlockChange) {
    els.unlockChange.hidden = intent === 'workspace';
    els.unlockChange.textContent = intent === 'guide' ? '← Edit my question' : '← Change my answers';
  }
  if (!host) return;
  host.textContent = '';
  if (intent === 'workspace') { host.hidden = true; return; }
  host.hidden = false;
  const lead = document.createElement('span');
  if (intent === 'guide') {
    lead.textContent = 'You asked';
    host.appendChild(lead);
    const t = document.createElement('span');
    t.className = 'tag';
    const q = state.guide.pending || 'Prep for help';
    t.textContent = q.length > 90 ? q.slice(0, 90) + '…' : q;
    host.appendChild(t);
    return;
  }
  lead.textContent = 'You chose';
  host.appendChild(lead);
  const t1 = document.createElement('span');
  t1.className = 'tag';
  t1.textContent = selectedClientType();
  host.appendChild(t1);
  const t2 = document.createElement('span');
  t2.className = 'tag';
  t2.textContent = selectedNeeds();
  host.appendChild(t2);
}

/** Skip intro / "Already onboarded": open the workspace, or go straight to the unlock slide for it. */
function skipToWorkspace() {
  state.carousel.touched = true;
  if (isAuthed()) { goWorkspace('chat'); return; }
  showSlide(3);
  setPinIntent('workspace');
  renderAuthUI();
  if (els.pinInput) els.pinInput.focus({ preventScroll: true });
}

/* --------------------------------------------------------------------------
   AI-GUIDED CHAT — the person says what's going on and Prep works it out.
   No survey: the chat asks follow-up questions, then opens the right guided
   Self-Help path (pack + case type) with the matter created automatically.
   -------------------------------------------------------------------------- */
function isGuideMode() {
  return state.view === 'workspace' && isSelfHelpSelected() && !state.ws.matter;
}

/** From the welcome hero: keep the question, ask for the PIN (if needed), then send it in the chat. */
function submitGateGuide(text) {
  const t = String(text || '').trim();
  if (t.length < 3) { toast('Tell Prep a little more about what is going on.'); if (els.gateGuideInput) els.gateGuideInput.focus(); return; }
  if (t.length > 2000) { toast('Keep it under 2000 characters — you can add more in the chat.'); return; }
  state.guide.pending = t;
  if (isAuthed()) { enterGuide(t); return; }
  setPinIntent('guide');
  showSlide(3);
  renderAuthUI();
  if (els.pinInput) els.pinInput.focus({ preventScroll: true });
}

/** Open the Chat tab in AI-guided mode (no matter yet) and optionally send the first question. */
async function enterGuide(firstText) {
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  if (!isSelfHelpSelected()) { selectOption('clientType', 'Self-help (no lawyer)'); }
  state.ws.activeMatterId = null;
  state.ws.matter = null;
  state.ws.loadedMatterId = null;
  state.ws.loadingMatterId = null;
  state.ws.documents = [];
  state.ws.messages = [];
  state.guide.messages = [];
  state.guide.last = null;
  state.guide.busy = false;
  closeSource();
  showView('workspace');
  state.ws.tab = 'chat';
  els.tabButtons.forEach((b) => {
    const on = b.dataset.tab === 'chat';
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  els.tabChat.hidden = false;
  if (els.tabSelfHelp) els.tabSelfHelp.hidden = true;
  els.tabDraft.hidden = true; els.tabFiling.hidden = true; els.tabVault.hidden = true; els.tabAudit.hidden = true; els.tabClients.hidden = true;
  showChatEmpty();
  try { await ensureClients(true); renderClients(); } catch { /* non-fatal */ }
  showChatEmpty();
  const t = String(firstText || '').trim();
  if (t) sendGuideMessage(t);
  else setTimeout(() => { if (els.chatInput) els.chatInput.focus({ preventScroll: true }); }, 80);
}

/** Topbar "New matter" for the public: start a fresh AI-guided conversation in chat. */
function startNewGuide() {
  state.guide.messages = [];
  state.guide.last = null;
  state.guide.busy = false;
  state.guide.pending = '';
  clearChatState();
  switchTab('chat');
  showChatEmpty();
  if (isAuthed()) ensureClients(true).then(renderClients).catch(() => {});
  setTimeout(() => { if (els.chatInput) els.chatInput.focus({ preventScroll: true }); }, 80);
}

function renderChatEmptyMode() {
  const guide = isSelfHelpSelected();
  if (els.guideHome) els.guideHome.hidden = !guide;
  if (els.practiceHome) els.practiceHome.hidden = guide;
  if (guide) renderGuideThread();
  updateComposerMode();
}

function updateComposerMode() {
  const guide = isGuideMode();
  if (els.chatInput) els.chatInput.placeholder = guide ? 'Tell Prep what\'s going on…' : 'Ask about this matter, a section, a case or next steps.';
  if (els.attachBtn) els.attachBtn.hidden = guide;
  if (guide && els.chatDocs) els.chatDocs.hidden = true;
  if (els.composerNote) {
    els.composerNote.textContent = guide
      ? 'Tell Prep what\'s going on in your own words — not legal advice. By sending you agree that Prep may store your message and matter index in Firebase Firestore (Johannesburg). AI processing is done offshore; personal details are redacted first.'
      : 'Answers are locked to verified South African sources (Laws.Africa) · Not legal advice · Personal details are redacted before AI processing is done offshore. Ask Prep which documents it needs, then attach them with the paperclip.';
  }
}

function renderGuideThread({ thinking = false } = {}) {
  const host = els.guideThread;
  if (!host) return;
  const msgs = state.guide.messages || [];
  host.textContent = '';
  host.hidden = msgs.length === 0 && !thinking;
  if (els.guideHome) els.guideHome.classList.toggle('is-talking', msgs.length > 0 || thinking);
  msgs.forEach((m) => {
    const row = document.createElement('div');
    row.className = 'guide-msg ' + (m.role === 'user' ? 'guide-msg--user' : 'guide-msg--assistant');
    const bubble = document.createElement('div');
    bubble.className = 'guide-bubble';
    if (m.error) {
      bubble.classList.add('guide-bubble--error');
      bubble.textContent = m.error;
      row.appendChild(bubble);
      host.appendChild(row);
      return;
    }
    bubble.textContent = m.content || '';
    if (m.role === 'assistant' && m.ready) {
      const pack = getSelfHelpPack(m.packId);
      const card = document.createElement('div');
      card.className = 'guide-card';
      const body = document.createElement('div');
      body.className = 'guide-card-body';
      const strong = document.createElement('strong');
      const meta = document.createElement('span');
      meta.className = 'guide-card-meta';
      if (pack) {
        const path = (pack.paths || []).find((p) => p.id === m.pathId) || (pack.paths || [])[0];
        const ic = document.createElement('span');
        ic.className = 'guide-card-icon';
        ic.appendChild(svgIcon(pack.icon || 'i-compass'));
        card.appendChild(ic);
        strong.textContent = 'This looks like: ' + pack.title + (path ? ' — ' + path.label : '');
        meta.textContent = (path ? 'Deadline: ' + path.deadline.label + '. ' : '') + 'Prep can open the exact steps, documents and pack for this now.';
        body.appendChild(strong);
        body.appendChild(meta);
        card.appendChild(body);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill-btn pill-btn--primary pill-btn--sm';
        btn.dataset.guideOpen = '1';
        btn.dataset.pack = pack.id;
        btn.dataset.path = path ? path.id : '';
        btn.textContent = 'Open my guided path →';
        card.appendChild(btn);
      } else {
        strong.textContent = 'Prep does not have a step-by-step path for this yet';
        meta.textContent = 'Get free advice from Legal Aid SA on 0800 110 110 (weekdays), or find a lawyer through the Legal Practice Council.';
        body.appendChild(strong);
        body.appendChild(meta);
        card.appendChild(body);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill-btn pill-btn--sm';
        btn.dataset.guideHelp = '1';
        btn.textContent = 'Free help & Legal Aid';
        card.appendChild(btn);
      }
      bubble.appendChild(card);
    }
    row.appendChild(bubble);
    host.appendChild(row);
  });
  if (thinking) {
    const row = document.createElement('div');
    row.className = 'guide-msg guide-msg--assistant';
    const bubble = document.createElement('div');
    bubble.className = 'guide-bubble guide-bubble--thinking';
    const sp = document.createElement('span');
    sp.className = 'spinner';
    bubble.appendChild(sp);
    bubble.appendChild(document.createTextNode('Reading what you told me…'));
    row.appendChild(bubble);
    host.appendChild(row);
  }
}

function scrollGuideToEnd() {
  requestAnimationFrame(() => {
    if (els.chatScroll) els.chatScroll.scrollTop = els.chatScroll.scrollHeight;
    if (els.guideThread && els.guideThread.lastElementChild) {
      try { els.guideThread.lastElementChild.scrollIntoView({ block: 'nearest' }); } catch { /* ignore */ }
    }
  });
}

async function sendGuideMessage(rawText) {
  const text = String(rawText || '').trim();
  if (!text || state.guide.busy) return;
  if (text.length > 2000) { toast('Keep each message under 2000 characters.'); return; }
  if (!isSelfHelpSelected()) selectOption('clientType', 'Self-help (no lawyer)');
  closeSource();
  els.chatEmpty.hidden = false;
  els.chatBody.hidden = true;
  els.composerWrap.hidden = false;
  if (els.guideHome) els.guideHome.hidden = false;
  if (els.practiceHome) els.practiceHome.hidden = true;
  state.guide.messages.push({ role: 'user', content: text });
  state.guide.busy = true;
  els.chatInput.value = '';
  autoGrowChat();
  renderGuideThread({ thinking: true });
  scrollGuideToEnd();
  els.chatInput.disabled = true;
  els.sendBtn.disabled = true;
  try {
    const history = state.guide.messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
    const data = await api('/guide', { method: 'POST', body: { messages: history } });
    const assistant = {
      role: 'assistant', content: data.reply || '', ready: Boolean(data.ready),
      packId: data.packId || '', pathId: data.pathId || '', title: data.title || '', summary: data.summary || '',
    };
    state.guide.messages.push(assistant);
    state.guide.last = assistant;
    renderGuideThread();
    scrollGuideToEnd();
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    state.guide.messages.push({ role: 'assistant', content: '', error: (err && err.message) || 'Prep could not answer just now. Please try again.' });
    renderGuideThread();
    scrollGuideToEnd();
  } finally {
    state.guide.busy = false;
    els.chatInput.disabled = false;
    syncSendState();
    autoGrowChat();
    els.chatInput.focus({ preventScroll: true });
  }
}

/** Create the matter from the guided chat and open the chosen Self-Help path. */
async function openGuidedPath(packId, pathId) {
  const pack = getSelfHelpPack(packId);
  if (!pack) return;
  const path = (pack.paths || []).find((p) => p.id === pathId) || (pack.paths || [])[0];
  const last = state.guide.last && state.guide.last.packId === pack.id ? state.guide.last : null;
  const userTexts = (state.guide.messages || []).filter((m) => m.role === 'user').map((m) => m.content);
  const facts = ((last && last.summary) || userTexts.join(' ') || pack.intro).slice(0, 6000) + (userTexts.length ? '\n\nWhat the person told Prep:\n' + userTexts.join('\n') : '');
  toast('Setting up your guided path…');
  try {
    const data = await api('/matter/start', { method: 'POST', body: {
      client: { name: 'You', language: 'en' },
      matter: { title: (last && last.title) || pack.title, packId: pack.id, pathId: path ? path.id : '', facts },
    } });
    const m = data.matter;
    state.ws.activeMatterId = m.id;
    state.ws.matter = m;
    state.ws.loadedMatterId = null;
    state.ws.loadingMatterId = null;
    state.ws.documents = [];
    state.ws.messages = [];
    state.ws.clientsLoaded = false;
    state.selfhelp.matterId = m.id;
    state.selfhelp.packId = pack.id;
    state.selfhelp.pendingPathId = (data.pathId || (path ? path.id : ''));
    state.selfhelp.saved = null;
    state.selfhelp.matterData = null;
    state.selfhelp.autoMatches = {};
    state.selfhelp.vaultClientId = '';
    state.selfhelp.vaultFiles = null;
    state.guide.messages = [];
    state.guide.last = null;
    showView('workspace');
    switchTab('selfhelp');
    initSelfHelpTab();
    toast('Guided path ready — ' + pack.title);
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    toast((err && err.message) || 'Could not open the guided path.');
  }
}

/* ---------- Onboarding ambient field: slow floating dots (calm, TaxPilot-style) ---------- */
let startOnboardingField = null;
function initOnboardingField() {
  const canvas = els.onboardingField;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['87,70,227', '0,179,156', '123,110,240', '0,169,212'];
  let w = 0;
  let h = 0;
  let dots = [];
  let raf = 0;
  const isDark = () => document.documentElement.dataset.theme === 'dark'
    || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth || window.innerWidth;
    h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.max(16, Math.min(38, Math.round((w * h) / 46000)));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 1.1 + Math.random() * 2.4,
      vy: -(0.1 + Math.random() * 0.24), vx: (Math.random() - 0.5) * 0.16,
      a: 0.1 + Math.random() * 0.2, c: COLORS[Math.floor(Math.random() * COLORS.length)], p: Math.random() * Math.PI * 2,
    }));
  }
  function draw(t) {
    raf = 0;
    ctx.clearRect(0, 0, w, h);
    const boost = isDark() ? 1.7 : 1;
    for (const d of dots) {
      if (!reduced) {
        d.y += d.vy;
        d.x += d.vx + Math.sin((t / 2800) + d.p) * 0.07;
        if (d.y < -12) { d.y = h + 12; d.x = Math.random() * w; }
        if (d.x < -12) d.x = w + 12; else if (d.x > w + 12) d.x = -12;
      }
      ctx.beginPath();
      ctx.fillStyle = 'rgba(' + d.c + ',' + Math.min(0.5, d.a * boost).toFixed(3) + ')';
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduced && state.view === 'onboarding') raf = requestAnimationFrame(draw);
  }
  function start() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    resize();
    draw(performance.now());
  }
  startOnboardingField = start;
  window.addEventListener('resize', () => { if (state.view === 'onboarding') start(); });
  start();
}

/* --------------------------------------------------------------------------
   File text extraction (browser-side)
   -------------------------------------------------------------------------- */
async function extractFileText(file) {
  const name = String(file.name || 'Document');
  const ext = (name.toLowerCase().split('.').pop() || '');
  const type = file.type || '';

  if (['txt', 'md', 'markdown', 'csv'].includes(ext) || type.startsWith('text/')) {
    return (await file.text()).slice(0, 200000);
  }
  if (ext === 'pdf' || type === 'application/pdf') {
    const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
    const pages = Math.min(doc.numPages, 45);
    let out = '';
    for (let p = 1; p <= pages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      out += content.items.map((it) => (it && it.str ? it.str : '')).join(' ') + '\n';
    }
    return out.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  if (ext === 'docx' || type.includes('wordprocessingml')) {
    if (!window.mammoth || typeof window.mammoth.extractRawText !== 'function') {
      throw new Error('The DOCX reader did not load. Try a TXT or PDF file.');
    }
    const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return String(result.value || '').trim();
  }
  throw new Error('Unsupported file type. Use PDF, DOCX, TXT or MD.');
}

/* --------------------------------------------------------------------------
   Intake wizard
   -------------------------------------------------------------------------- */
function setIntakeField(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value === undefined || value === null ? '' : String(value);
}

function resetIntakeForm() {
  state.intake.docs = [];
  state.intake.result = null;
  state.intake.busy = false;
  state.intake.step = 1;
  const empty = ['client-name', 'client-firm', 'client-role', 'client-email', 'client-phone', 'client-practice', 'matter-title', 'matter-facts', 'matter-forum', 'doc-paste'];
  empty.forEach((id) => setIntakeField(id, ''));
  setIntakeField('client-language', 'en');
  setIntakeField('matter-language', 'en');
  setIntakeField('matter-type', 'Civil litigation');
  setIntakeField('matter-role', 'Applicant / plaintiff');
  const consent = $('#intake-consent');
  if (consent) consent.checked = false;
  renderSelectionTags();
  renderIntakeDocs();
}

function renderSelectionTags() {
  els.selectionTags.textContent = '';
  const tags = isSelfHelpSelected() ? [selectedClientType(), selfHelpPackChoiceLabel()] : [selectedClientType(), selectedNeeds()];
  tags.forEach((t) => {
    const span = document.createElement('span');
    span.className = 'tag tag--accent';
    span.textContent = t;
    els.selectionTags.appendChild(span);
  });
}

/** Adapt the intake wizard to the chosen track (practitioner onboarding vs self-help). */
function applyIntakeTrackCopy() {
  const sh = isSelfHelpSelected();
  if (els.fieldFirm) els.fieldFirm.hidden = sh;
  if (els.fieldRole) els.fieldRole.hidden = sh;
  if (els.fieldPractice) els.fieldPractice.hidden = sh;
  if (els.labelClientName) els.labelClientName.textContent = sh ? 'Your full name *' : 'Client / contact name *';
  const nameInput = $('#client-name');
  if (nameInput) nameInput.placeholder = sh ? 'e.g. Thabo Mokoena' : 'e.g. Thandi Mokoena';
  if (els.intakeConsentText) {
    els.intakeConsentText.textContent = sh
      ? 'I agree that Prep may store the extracted text of the documents I share and my matter index in Firebase Firestore in Johannesburg, South Africa, to prepare my self-help path. I understand AI processing is done offshore, outside South Africa, that I should redact information I am not allowed to disclose, and that Prep is not a law firm and does not give legal advice — I must verify everything before filing or sending anything.'
      : 'I agree that Prep may store the extracted text of the documents I share, my client record and this matter index in Firebase Firestore in Johannesburg, South Africa, to prepare this matter. I understand AI processing is done offshore, outside South Africa, that I should redact information I am not allowed to disclose, and that Prep is not a law firm and does not give legal advice without practitioner review.';
  }
  if (els.stepperLabel1) els.stepperLabel1.textContent = sh ? 'Your details' : 'Client details';
  if (els.stepperLabel2) els.stepperLabel2.textContent = sh ? 'Your situation' : 'Share the matter';
  if (els.stepperLabel3) els.stepperLabel3.textContent = 'Review & prepare';
}

/** Pre-fill the matter type, forum and placeholders from the self-help situation chosen on slide 2. */
function applySelfHelpIntakePreset() {
  const pack = getSelfHelpPack(selfHelpPackChoice());
  const typeSel = $('#matter-type');
  const forumSel = $('#matter-forum');
  const title = $('#matter-title');
  const facts = $('#matter-facts');
  if (pack) {
    if (typeSel && [...typeSel.options].some((o) => o.value === pack.matterType)) typeSel.value = pack.matterType;
    if (forumSel) {
      const match = [...forumSel.options].find((o) => o.value === pack.matterForum || o.textContent === pack.matterForum);
      if (match) forumSel.value = match.value;
    }
    if (title) title.placeholder = 'e.g. ' + pack.paths[0].label + ' — my matter';
    if (facts) {
      facts.placeholder = pack.id === 'ccma'
        ? 'Tell your story in date order. e.g. I was dismissed on 9 December 2026 after a disciplinary hearing. I was not given the evidence bundle and I want reinstatement or compensation.'
        : 'Tell your story in date order: what happened, when, who was involved and what you want the court or institution to do.';
    }
  } else if (title) {
    title.placeholder = 'e.g. My legal matter — a short title';
  }
  const roleSel = $('#matter-role');
  if (roleSel) roleSel.value = 'Applicant / plaintiff';
}

function openIntake({ fresh = false } = {}) {
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  if (fresh) resetIntakeForm();
  applyIntakeTrackCopy();
  if (fresh && isSelfHelpSelected()) applySelfHelpIntakePreset();
  showView('intake');
  showIntakeStep(1);
  els.intakeExit.hidden = false;
  const nameInput = $('#client-name');
  if (nameInput) setTimeout(() => nameInput.focus({ preventScroll: true }), 60);
}

function showIntakeStep(step) {
  state.intake.step = step;
  $$('.intake-step').forEach((s) => { s.hidden = Number(s.dataset.step) !== step; });
  $$('#intake-stepper li').forEach((li) => {
    const n = Number(li.dataset.step);
    li.classList.toggle('is-active', n === step);
    li.classList.toggle('is-done', n < step);
  });
  const headings = isSelfHelpSelected() ? {
    1: ['Your details', 'Tell us who you are. Fields marked * are required.'],
    2: ['Your situation', 'Describe what happened and add any documents you already have. Prep prepares general information and a document pack — not legal advice.'],
    3: ['Review & prepare', 'Check the details below. Nothing is sent to the AI until you choose "Prepare my matter".'],
    4: ['Preparing your matter', 'We are saving your matter in Johannesburg, looking up relevant South African law and opening your self-help path.'],
  } : {
    1: ['Client details', 'Tell us who we are preparing for. Fields marked * are required.'],
    2: ['Share the matter', 'Give us the facts and any documents the client shared. Everything is prepared for review before anyone relies on it.'],
    3: ['Review & prepare', 'Check the details below. Nothing is sent to the AI until you choose "Prepare my matter".'],
    4: ['Preparing your matter', 'We are indexing your matter in Johannesburg, retrieving South African law and running the citation audit.'],
  };
  const h = headings[step] || headings[1];
  els.intakeHeading.textContent = h[0];
  els.intakeSub.textContent = h[1];
  if (step === 3) renderIntakeReview();
  if (step === 4) resetPrepStage();
  const scroller = $('.intake-scroll');
  if (scroller) scroller.scrollTop = 0;
}

function markFieldError(id, on) {
  const el = document.getElementById(id);
  if (!el) return;
  const field = el.closest('.field');
  if (field) field.classList.toggle('has-error', Boolean(on));
}

function collectClientFromForm() {
  return {
    name: ($('#client-name').value || '').trim(),
    firm: ($('#client-firm').value || '').trim(),
    role: ($('#client-role').value || '').trim(),
    email: ($('#client-email').value || '').trim(),
    phone: ($('#client-phone').value || '').trim(),
    practiceArea: ($('#client-practice').value || '').trim(),
    language: ($('#client-language').value || 'en'),
    clientType: selectedClientType(),
    needs: isSelfHelpSelected() ? 'Self-help' : selectedNeeds(),
    track: isSelfHelpSelected() ? 'selfhelp' : 'practice',
    consent: Boolean($('#intake-consent').checked),
  };
}

function collectMatterFromForm() {
  return {
    title: ($('#matter-title').value || '').trim(),
    matterType: ($('#matter-type').value || 'Civil litigation'),
    forum: ($('#matter-forum').value || '').trim(),
    role: ($('#matter-role').value || '').trim(),
    language: ($('#matter-language').value || 'en'),
    needs: isSelfHelpSelected() ? 'Self-help' : selectedNeeds(),
    track: isSelfHelpSelected() ? 'selfhelp' : 'practice',
    packId: isSelfHelpSelected() ? selfHelpPackChoice() : '',
    facts: ($('#matter-facts').value || '').trim(),
  };
}

function validateStep1() {
  let ok = true;
  const client = collectClientFromForm();
  markFieldError('client-name', client.name.length < 2);
  if (client.name.length < 2) ok = false;
  const emailBad = Boolean(client.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email);
  markFieldError('client-email', emailBad);
  if (emailBad) { toast('That email address does not look valid. Fix it or leave it blank.'); ok = false; }
  if (client.name.length < 2) { toast('Please enter the client or contact name.'); $('#client-name').focus(); return false; }
  if (emailBad) { $('#client-email').focus(); return false; }
  if (!client.consent) { toast('Please tick the consent box so Prep may store the matter index in Firebase.'); $('#intake-consent').focus(); return false; }
  return ok;
}

function validateStep2() {
  const matter = collectMatterFromForm();
  markFieldError('matter-title', matter.title.length < 2);
  if (matter.title.length < 2) { toast('Please give this matter a short title.'); $('#matter-title').focus(); return false; }
  if (!matter.facts && state.intake.docs.length === 0) {
    toast('Share the facts or at least one document so Prep can prepare the matter.');
    $('#matter-facts').focus();
    return false;
  }
  return true;
}

function totalDocChars() { return state.intake.docs.reduce((sum, d) => sum + d.text.length, 0); }

function addIntakeDocument(name, text) {
  let clean = String(text || '').replace(/\u0000/g, '').trim();
  if (!clean) throw new Error('No readable text was found.');
  if (state.intake.docs.length >= CONFIG.MAX_DOCS) throw new Error('You can add up to ' + CONFIG.MAX_DOCS + ' documents.');
  let clipped = clean;
  if (clean.length > CONFIG.MAX_DOC_CHARS) {
    clipped = clean.slice(0, CONFIG.MAX_DOC_CHARS);
    toast('"' + name + '" was trimmed to ' + fmtNum(CONFIG.MAX_DOC_CHARS) + ' characters.');
  }
  const remaining = CONFIG.MAX_DOCS_TOTAL_CHARS - totalDocChars();
  if (remaining < 200) throw new Error('The document total is already at the 60 000 character limit.');
  if (clipped.length > remaining) {
    clipped = clipped.slice(0, remaining);
    toast('"' + name + '" was trimmed to fit the 60 000 character total.');
  }
  state.intake.docs.push({ name: String(name || 'Document').slice(0, 140), text: clipped });
  renderIntakeDocs();
}

function renderIntakeDocs() {
  els.intakeDocs.textContent = '';
  const docs = state.intake.docs;
  els.fileStatus.textContent = docs.length
    ? docs.length + ' of ' + CONFIG.MAX_DOCS + ' documents · ' + fmtNum(totalDocChars()) + ' of ' + fmtNum(CONFIG.MAX_DOCS_TOTAL_CHARS) + ' characters'
    : 'No documents added yet.';
  docs.forEach((d, index) => {
    const li = document.createElement('li');
    li.className = 'doc-item';
    const icon = svgIcon('i-file-text');
    li.appendChild(icon);
    const name = document.createElement('span');
    name.className = 'doc-name';
    name.textContent = d.name;
    li.appendChild(name);
    const meta = document.createElement('span');
    meta.className = 'doc-meta';
    meta.textContent = fmtNum(d.text.length) + ' chars';
    li.appendChild(meta);
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'doc-remove';
    rm.setAttribute('aria-label', 'Remove ' + d.name);
    rm.appendChild(svgIcon('i-x'));
    rm.addEventListener('click', () => { state.intake.docs.splice(index, 1); renderIntakeDocs(); });
    li.appendChild(rm);
    els.intakeDocs.appendChild(li);
  });
}

async function handleIntakeFileList(fileList) {
  const files = Array.from(fileList || []);
  for (const file of files) {
    if (state.intake.docs.length >= CONFIG.MAX_DOCS) { toast('You can add up to ' + CONFIG.MAX_DOCS + ' documents.'); break; }
    const before = els.fileStatus.textContent;
    els.fileStatus.textContent = 'Reading ' + file.name + '…';
    try {
      const text = await extractFileText(file);
      addIntakeDocument(file.name, text);
    } catch (err) {
      toast(file.name + ': ' + (err && err.message ? err.message : 'could not be read.'));
      els.fileStatus.textContent = before;
    }
  }
  els.intakeFiles.value = '';
}

function renderIntakeReview() {
  const client = collectClientFromForm();
  const matter = collectMatterFromForm();
  const docs = state.intake.docs;
  const val = (v, fallback = '—') => escapeHtml(v || fallback);
  const factsPreview = matter.facts ? escapeHtml(matter.facts.slice(0, 700)) + (matter.facts.length > 700 ? '…' : '') : '<em>No narrative facts supplied — relying on documents.</em>';
  const docsHtml = docs.length
    ? '<ul class="review-docs">' + docs.map((d) => '<li><svg class="icon"><use href="#i-file-text"></use></svg>' + escapeHtml(d.name) + ' <span class="doc-meta">' + fmtNum(d.text.length) + ' chars</span></li>').join('') + '</ul>'
    : '<p>No documents added. The brief will be prepared from the facts above.</p>';

  const sh = client.track === 'selfhelp';
  const clientCard = sh ? `
    <div class="review-card">
      <h3>About you</h3>
      <dl>
        <dt>Name</dt><dd>${val(client.name)}</dd>
        <dt>Email</dt><dd>${val(client.email)}</dd>
        <dt>Phone / WhatsApp</dt><dd>${val(client.phone)}</dd>
        <dt>Language</dt><dd>${client.language === 'af' ? 'Afrikaans' : 'English'}</dd>
        <dt>Help path</dt><dd>${escapeHtml(selfHelpPackChoiceLabel())}</dd>
      </dl>
    </div>` : `
    <div class="review-card">
      <h3>New client</h3>
      <dl>
        <dt>Name</dt><dd>${val(client.name)}</dd>
        <dt>Firm</dt><dd>${val(client.firm)}</dd>
        <dt>Role</dt><dd>${val(client.role)}</dd>
        <dt>Email</dt><dd>${val(client.email)}</dd>
        <dt>Phone</dt><dd>${val(client.phone)}</dd>
        <dt>Practice area</dt><dd>${val(client.practiceArea)}</dd>
        <dt>Segment</dt><dd>${val(client.clientType)}</dd>
        <dt>First need</dt><dd>${val(client.needs)}</dd>
        <dt>Language</dt><dd>${client.language === 'af' ? 'Afrikaans' : 'English'}</dd>
      </dl>
    </div>`;
  els.intakeReview.innerHTML = `
    ${clientCard}
    <div class="review-card">
      <h3>${sh ? 'Your matter' : 'Matter'}</h3>
      <dl>
        <dt>Title</dt><dd>${val(matter.title)}</dd>
        <dt>Type</dt><dd>${val(matter.matterType)}</dd>
        <dt>Forum</dt><dd>${val(matter.forum || 'Not sure yet')}</dd>
        <dt>${sh ? 'Your role' : 'Client\'s role'}</dt><dd>${val(matter.role)}</dd>
        <dt>Language</dt><dd>${matter.language === 'af' ? 'Afrikaans' : 'English'}</dd>
      </dl>
    </div>
    <div class="review-card review-card--wide">
      <h3>${sh ? 'What happened (your facts)' : 'Client\'s facts'}</h3>
      <p>${factsPreview}</p>
    </div>
    <div class="review-card">
      <h3>Documents to index</h3>
      ${docsHtml}
    </div>
    <div class="review-card">
      <h3>What happens when you continue</h3>
      <p>${sh
        ? 'Your details, extracted document text and matter index are saved to Firebase Firestore in Johannesburg (africa-south1), and the extracted documents are encrypted in your Vault. Prep prepares a brief with AI (processing is done offshore) and opens your <strong>Self-Help</strong> path with the legal requirements to tick off, the documents you need before you proceed, where to go, tips and a document pack you can sign on the canvas. No card or payment is needed — we help you first. Prep is not a law firm and does not give legal advice.'
        : 'Your client record, extracted document text and matter index are saved to Firebase Firestore in Johannesburg (africa-south1). Prep retrieves South African legislation and judgment summaries from Laws.Africa, drafts a brief with AI (processing is done offshore), and runs a deterministic citation audit. No card or payment is needed — we help new clients first.'}</p>
    </div>
  `;
}

function resetPrepStage() {
  clearInterval(state.intake.stageTimer);
  state.intake.stageTimer = null;
  state.intake.result = null;
  els.prepStageTitle.textContent = 'Preparing your matter…';
  els.prepStageSub.textContent = 'This usually takes 20–40 seconds. Keep this page open.';
  els.prepResult.hidden = true;
  els.prepResult.innerHTML = '';
  els.prepError.hidden = true;
  els.prepError.innerHTML = '';
  els.prepActions.hidden = true;
  els.prepOrb.classList.remove('is-static');
  $$('#prep-steps li').forEach((li) => li.classList.remove('is-active', 'is-done'));
}

function updatePrepStages(active) {
  $$('#prep-steps li').forEach((li) => {
    const n = Number(li.dataset.stage);
    li.classList.toggle('is-done', n < active);
    li.classList.toggle('is-active', n === active);
  });
}

function startPrepAnimation() {
  let stage = 0;
  updatePrepStages(0);
  clearInterval(state.intake.stageTimer);
  state.intake.stageTimer = setInterval(() => {
    if (stage < 2) {
      stage++;
      updatePrepStages(stage);
    } else {
      // Hold on the last stage (audit) until the response arrives
      updatePrepStages(3);
    }
  }, 2300);
}

function finishPrepStages() {
  clearInterval(state.intake.stageTimer);
  state.intake.stageTimer = null;
  $$('#prep-steps li').forEach((li) => { li.classList.remove('is-active'); li.classList.add('is-done'); });
}

function showPrepResult(data) {
  const prepared = Boolean(data && data.prepared);
  const matter = data && data.matter;
  const brief = data && data.brief;
  const citations = (data && data.citations) || [];
  const sh = Boolean(data && data.client && data.client.track === 'selfhelp');
  els.prepStageTitle.textContent = sh
    ? (prepared ? 'Your self-help path is ready.' : 'Saved — your help path is ready.')
    : (prepared ? 'Matter prepared.' : 'Client saved — brief not prepared yet.');
  els.prepStageSub.textContent = sh
    ? (prepared
      ? 'Your matter and documents are saved. Open your Self-Help path to see the exact steps, the legal requirements to tick off, the documents you need and your document pack.'
      : 'Your details, matter and documents were saved in Johannesburg. Your Self-Help path is ready — open it to see the steps and documents you need.')
    : (prepared
      ? 'Your new client and matter index are ready. Open the workspace to review the brief and start chatting.'
      : 'The client, matter and documents were saved in Johannesburg, but the AI brief could not be prepared right now. You can prepare it again from the workspace.');
  const openBtn = $('#prep-open-chat');
  if (openBtn) openBtn.innerHTML = sh ? 'Open my help path <svg class="icon"><use href="#i-arrow-right"></use></svg>' : 'Open workspace &amp; chat <svg class="icon"><use href="#i-arrow-right"></use></svg>';
  const clientsBtn = $('#prep-view-clients');
  if (clientsBtn) clientsBtn.textContent = sh ? 'Back to workspace' : 'View new clients';
  els.prepResult.hidden = false;
  els.prepResult.innerHTML = `
    <h3>${escapeHtml((matter && matter.title) || 'Matter')}</h3>
    <p>${escapeHtml(prepared ? ((brief && brief.summary) || 'The brief is ready for review in the workspace.') : ((data && data.warning) || 'You can try preparing the brief again from the workspace.'))}</p>
    <div class="prep-result-stats">
      <span class="tag">Client: ${escapeHtml((matter && matter.clientName) || '')}</span>
      <span class="tag">Documents indexed: ${escapeHtml(String((matter && matter.documentCount) || 0))}</span>
      <span class="tag">${citations.length ? citations.length + ' verified source' + (citations.length === 1 ? '' : 's') + ' cited' : 'No verified sources cited yet'}</span>
      <span class="tag">Payment: later — client helped first</span>
    </div>
    ${data && data.warning ? '<p class="brief-warn">' + escapeHtml(data.warning) + '</p>' : ''}
  `;
  els.prepActions.hidden = false;
}

function showPrepError(message) {
  els.prepError.hidden = false;
  els.prepError.innerHTML = '<div>' + escapeHtml(message) + '</div><div class="prep-error-actions"><button class="pill-btn pill-btn--sm" type="button" data-prep-action="retry">Try again</button><button class="pill-btn pill-btn--sm" type="button" data-prep-action="review">Back to review</button></div>';
  els.prepOrb.classList.add('is-static');
}

async function submitOnboarding() {
  if (state.intake.busy) return;
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  if (!validateStep1()) { showIntakeStep(1); return; }
  if (!validateStep2()) { showIntakeStep(2); return; }
  const client = collectClientFromForm();
  const matter = collectMatterFromForm();
  const documents = state.intake.docs.map((d) => ({ name: d.name, text: d.text }));

  state.intake.busy = true;
  showIntakeStep(4);
  els.prepOrb.classList.remove('is-static');
  startPrepAnimation();

  try {
    const data = await api('/onboard', { method: 'POST', body: { client, matter, documents } });
    state.intake.result = data;
    state.ws.clientsLoaded = false;
    state.ws.activeMatterId = data.matter && data.matter.id ? data.matter.id : null;
    state.ws.matter = data.matter || null;
    state.ws.loadedMatterId = null;
    const isSh = Boolean(data.client && data.client.track === 'selfhelp');
    state.ws.pendingSelfHelp = isSh ? { matterId: state.ws.activeMatterId || '', packId: (data.matter && data.matter.packId) || '' } : null;
    if (isSh) { state.selfhelp.matterId = state.ws.activeMatterId || ''; state.selfhelp.packId = (data.matter && data.matter.packId) || ''; state.selfhelp.saved = null; state.selfhelp.matterData = null; }
    updateUsage(data.usage);
    finishPrepStages();
    showPrepResult(data);
  } catch (err) {
    clearInterval(state.intake.stageTimer);
    state.intake.stageTimer = null;
    if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    showPrepError(err.message || 'Could not prepare the matter right now.');
  } finally {
    state.intake.busy = false;
  }
}

/* --------------------------------------------------------------------------
   Workspace: tabs, usage, clients
   -------------------------------------------------------------------------- */
function updateUsage(usage) {
  if (!usage) return;
  state.ws.usage = usage;
  const pill = els.usagePill;
  if (!pill) return;
  pill.hidden = false;
  pill.textContent = 'Sources ' + fmtNum(usage.count) + ' / ' + fmtNum(usage.cap);
  pill.title = 'Verified source lookups used today (Laws.Africa daily budget ' + usage.cap + ').';
}

function switchTab(tab) {
  const allowed = ['chat', 'selfhelp', 'draft', 'filing', 'vault', 'audit', 'clients'];
  const t = allowed.includes(tab) ? tab : 'chat';
  const prev = state.ws.tab;
  state.ws.tab = t;
  let activeTabBtn = null;
  els.tabButtons.forEach((b) => {
    const on = b.dataset.tab === t;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on) activeTabBtn = b;
  });
  // On narrow screens the tab strip scrolls — keep the active tab in view.
  if (activeTabBtn && typeof activeTabBtn.scrollIntoView === 'function') {
    try { activeTabBtn.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch { /* ignore */ }
  }
  els.tabChat.hidden = t !== 'chat';
  if (els.tabSelfHelp) els.tabSelfHelp.hidden = t !== 'selfhelp';
  els.tabDraft.hidden = t !== 'draft';
  els.tabFiling.hidden = t !== 'filing';
  els.tabVault.hidden = t !== 'vault';
  els.tabAudit.hidden = t !== 'audit';
  els.tabClients.hidden = t !== 'clients';
  if (prev !== t) closeSource();
  if (t === 'clients') { ensureClients(true).then(renderClients).catch((e) => handleApiError(e)); }
  if (t === 'selfhelp') initSelfHelpTab();
  if (t === 'draft') initDraftTab();
  if (t === 'filing') initFilingTab();
  if (t === 'vault') initVaultTab();
  if (t === 'chat' && state.ws.activeMatterId && state.ws.loadedMatterId !== state.ws.activeMatterId && state.ws.loadingMatterId !== state.ws.activeMatterId) {
    openMatter(state.ws.activeMatterId);
  }
}

function handleApiError(err) {
  if (!err) return;
  if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
  toast(err.message || 'Something went wrong.');
}

async function ensureClients(force = false) {
  if (state.ws.clientsLoaded && !force) return state.ws.clients;
  const data = await api('/clients');
  state.ws.clients = Array.isArray(data.clients) ? data.clients : [];
  state.ws.clientsLoaded = true;
  updateUsage(data.usage);
  return state.ws.clients;
}

async function goWorkspace(tab = 'chat') {
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  showView('workspace');
  switchTab(tab);
  try {
    await ensureClients(true);
    renderClients();
    // Only auto-open the first matter if the person is still looking at Chat (they may have tapped another tab meanwhile).
    if (tab === 'chat' && state.ws.tab === 'chat' && !state.ws.activeMatterId) {
      const firstMatter = state.ws.clients.flatMap((c) => c.matters || [])[0];
      if (firstMatter) await openMatter(firstMatter.id);
      else showChatEmpty();
    }
  } catch (err) {
    handleApiError(err);
  }
}

function statusLabel(status) {
  if (status === 'prepared') return 'Prepared';
  if (status === 'preparing') return 'Preparing';
  return 'Saved';
}
function statusClass(status) {
  if (status === 'prepared') return 'is-prepared';
  if (status === 'saved' || status === 'preparing') return 'is-saving is-saved';
  return '';
}

function renderClients() {
  const clients = state.ws.clients || [];
  els.clientsList.innerHTML = '';
  const allMatters = clients.flatMap((c) => c.matters || []);
  const selfHelpOnly = clients.length > 0 && allMatters.length > 0 && allMatters.every((m) => m.track === 'selfhelp');
  if (els.clientsEyebrow) els.clientsEyebrow.textContent = selfHelpOnly ? 'People we are helping' : (allMatters.some((m) => m.track === 'selfhelp') ? 'Clients & self-help' : 'New clients');
  if (els.clientsTitle) els.clientsTitle.textContent = selfHelpOnly ? 'People we are helping first.' : 'Clients we are helping first.';
  if (!clients.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.innerHTML = '<strong>Nobody onboarded yet</strong><span>Onboard your first client or self-help user: share the matter, index the documents in Johannesburg and get a prepared brief to help them first — payment comes later.</span>';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill-btn pill-btn--primary';
    btn.innerHTML = '<svg class="icon"><use href="#i-plus"></use></svg> Start new client onboarding';
    btn.addEventListener('click', () => openIntake({ fresh: true }));
    empty.appendChild(btn);
    els.clientsList.appendChild(empty);
    return;
  }

  clients.forEach((c) => {
    const card = document.createElement('article');
    card.className = 'client-card';
    const matters = c.matters || [];
    const tags = [
      c.clientType, c.practiceArea, c.needs,
      c.language === 'af' ? 'Afrikaans' : 'English',
    ].filter(Boolean);
    const matterRows = matters.length
      ? matters.map((m) => `
          <div class="matter-row">
            <div class="matter-row-main">
              <span class="status-badge ${statusClass(m.status)}">${escapeHtml(statusLabel(m.status))}</span>
              <span class="matter-row-title">${escapeHtml(m.title)}</span>
              <span class="matter-row-meta">${escapeHtml([m.matterType, m.forum, (m.documentCount || 0) + ' doc' + (m.documentCount === 1 ? '' : 's')].filter(Boolean).join(' · '))}</span>
            </div>
            <div class="matter-row-actions">
              ${m.track === 'selfhelp' ? `<button class="pill-btn pill-btn--sm" type="button" data-action="open-selfhelp" data-id="${escapeAttr(m.id)}"><svg class="icon"><use href="#i-compass"></use></svg> Self-help path</button>` : ''}
              <button class="pill-btn pill-btn--sm" type="button" data-action="open-matter" data-id="${escapeAttr(m.id)}"><svg class="icon"><use href="#i-message"></use></svg> Open chat</button>
              <button class="icon-btn" type="button" data-action="delete-matter" data-id="${escapeAttr(m.id)}" data-title="${escapeAttr(m.title)}" aria-label="Delete matter ${escapeAttr(m.title)}" title="Delete matter"><svg class="icon"><use href="#i-trash"></use></svg></button>
            </div>
          </div>`).join('')
      : '<div class="matter-row"><span class="matter-row-meta">No matters yet.</span></div>';
    card.innerHTML = `
      <div class="client-head">
        <div class="client-id">
          <div class="client-avatar" aria-hidden="true">${escapeHtml(initials(c.name))}</div>
          <div>
            <div class="client-name">${escapeHtml(c.name || 'New client')}</div>
            <div class="client-sub">${escapeHtml([c.firm, c.role, c.email].filter(Boolean).join(' · ') || 'No firm or contact details')}</div>
          </div>
        </div>
        <div class="client-head-actions">
          <span class="tag tag--plan">Pilot · payment later</span>
          <span class="tag">Since ${escapeHtml(fmtDate(c.createdAt))}</span>
        </div>
      </div>
      <div class="client-tags">
        ${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
      </div>
      <div class="matter-list">${matterRows}</div>
    `;
    els.clientsList.appendChild(card);
  });
}

function clearChatState() {
  state.ws.activeMatterId = null;
  state.ws.matter = null;
  state.ws.loadedMatterId = null;
  state.ws.loadingMatterId = null;
  state.ws.documents = [];
  state.ws.messages = [];
  state.draft.current = null;
  state.draft.drafts = [];
  state.draft.loadedFor = '';
  closeSource();
  showChatEmpty();
}

function showChatEmpty() {
  els.chatEmpty.hidden = false;
  els.chatBody.hidden = true;
  // In AI-guided mode the chat is the front door: the composer stays visible with no matter open.
  const guide = isGuideMode();
  els.composerWrap.hidden = !guide;
  els.matterBar.innerHTML = '';
  els.briefCard.hidden = true;
  els.briefCard.innerHTML = '';
  els.messages.innerHTML = '';
  els.starters.hidden = true;
  els.chatInput.value = '';
  if (els.chatDocs) { els.chatDocs.hidden = true; els.chatDocs.textContent = ''; }
  renderChatEmptyMode();
  syncSendState();
  autoGrowChat();
}

/* --------------------------------------------------------------------------
   Workspace: matter, brief, messages, source pane
   -------------------------------------------------------------------------- */
async function openMatter(id) {
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  if (!id) return;
  state.ws.loadingMatterId = id;
  closeSource();
  switchTab('chat');
  els.chatEmpty.hidden = true;
  els.chatBody.hidden = false;
  els.composerWrap.hidden = false;
  els.matterBar.innerHTML = '<div class="matter-bar-main"><div class="matter-bar-title">Loading matter…</div></div>';
  els.messages.innerHTML = '';
  els.briefCard.hidden = true;
  els.starters.hidden = true;
  try {
    const data = await api('/matter?id=' + encodeURIComponent(id));
    state.ws.activeMatterId = id;
    state.ws.matter = data.matter;
    state.ws.loadedMatterId = id;
    state.ws.documents = data.documents || [];
    state.ws.messages = data.messages || [];
    if (state.draft.loadedFor !== id) { state.draft.current = null; state.draft.warn = null; }
    state.draft.drafts = (data.drafts || []).map((d) => ({ ...d, matterId: id }));
    state.draft.loadedFor = id;
    updateUsage(data.usage);
    renderMatterBar();
    renderBriefCard();
    renderChatDocs();
    renderMessages();
    renderStarters();
    updateComposerMode();
    autoGrowChat();
    syncSendState();
    requestAnimationFrame(() => {
      if (state.ws.messages.length > 0) scrollChat(true);
      else els.chatScroll.scrollTop = 0;
      autoGrowChat();
    });
    if (state.ws.tab === 'chat') setTimeout(() => els.chatInput.focus({ preventScroll: true }), 60);
  } catch (err) {
    if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    if (err.status === 404) {
      toast('That matter no longer exists.');
      state.ws.activeMatterId = null;
      state.ws.matter = null;
      showChatEmpty();
      ensureClients(true).then(renderClients).catch(() => {});
    } else {
      toast(err.message || 'Could not load the matter.');
      state.ws.matter = null;
      state.ws.loadedMatterId = null;
      showChatEmpty();
    }
  } finally {
    if (state.ws.loadingMatterId === id) state.ws.loadingMatterId = null;
  }
}

function renderMatterBar() {
  const m = state.ws.matter;
  if (!m) { els.matterBar.innerHTML = ''; return; }
  const tags = [
    m.matterType, m.forum, m.language === 'af' ? 'Afrikaans' : 'English',
    (m.documentCount || 0) + ' doc' + (m.documentCount === 1 ? '' : 's'),
  ].filter(Boolean);
  els.matterBar.innerHTML = `
    <div class="matter-bar-main">
      <div class="matter-bar-kicker">${m.track === 'selfhelp' ? 'Your self-help matter' : 'Active matter'}</div>
      <div class="matter-bar-title">${escapeHtml(m.title || 'Untitled matter')}</div>
      <div class="matter-bar-meta">
        <span class="tag tag--accent">${escapeHtml(m.clientName || 'Client')}</span>
        <span class="status-badge ${statusClass(m.status)}">${escapeHtml(statusLabel(m.status))}</span>
        ${tags.map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
      </div>
    </div>
    <div class="matter-bar-actions">
      <button class="pill-btn pill-btn--sm" type="button" data-matter-action="prepare-brief" id="matter-prepare-btn"><svg class="icon"><use href="#i-refresh"></use></svg> ${m.brief ? 'Regenerate brief' : 'Prepare brief'}</button>
    </div>
  `;
}

function citationChip(citation, paneEl) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cite-chip cite-' + (citation.status || 'review');
  btn.textContent = citation.id || 'S';
  btn.dataset.cite = citation.id || '';
  const kind = citation.kind === 'judgment' ? 'Judgment' : 'Legislation';
  btn.title = kind + ': ' + (citation.caseNameHint || citation.title || '') + ' — click to open the source';
  btn.addEventListener('click', () => openSource(citation, paneEl));
  return btn;
}

function docChip(doc, paneEl) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cite-chip cite-doc';
  btn.textContent = doc.id || 'D';
  btn.dataset.doc = doc.id || '';
  btn.title = 'Shared document: ' + (doc.name || '') + ' — click to view the excerpt used';
  btn.setAttribute('aria-label', 'Shared document ' + (doc.name || doc.id || '') + ' — view excerpt');
  btn.addEventListener('click', () => openDocPane(doc, paneEl));
  return btn;
}

/** Pill-style link to a Vault document (used in the chat tray and upload notes). */
function docLinkButton(file, paneEl, clientId) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'doc-link';
  btn.title = 'Open ' + (file.name || 'document') + ' from the encrypted Vault';
  btn.appendChild(svgIcon('i-paperclip'));
  const nm = document.createElement('span');
  nm.className = 'doc-link-name';
  nm.textContent = file.name || 'Document';
  btn.appendChild(nm);
  if (file.chars) {
    const meta = document.createElement('span');
    meta.className = 'doc-link-meta';
    meta.textContent = fmtNum(file.chars) + ' ch';
    btn.appendChild(meta);
  }
  btn.addEventListener('click', () => openDocPane({
    fileId: file.id, clientId, name: file.name, folder: file.folder, dataset: file.dataset, matterId: file.matterId || '',
  }, paneEl));
  return btn;
}

/** Persistent in-chat links to the documents attached to the active matter. */
function renderChatDocs() {
  const host = els.chatDocs;
  if (!host) return;
  host.textContent = '';
  const m = state.ws.matter;
  const docs = state.ws.documents || [];
  const clientId = (m && m.clientId) || '';
  if (!m || !clientId || !docs.length) { host.hidden = true; return; }
  host.hidden = false;
  const label = document.createElement('span');
  label.className = 'chat-docs-label';
  label.appendChild(svgIcon('i-vault'));
  label.appendChild(document.createTextNode('In this matter\u2019s Vault'));
  host.appendChild(label);
  docs.forEach((d) => host.appendChild(docLinkButton(d, els.sourcePane, clientId)));
}

function enhanceCitations(root, citations, paneEl, docRefs) {
  const hasSources = citations && citations.length;
  const hasDocs = docRefs && docRefs.length;
  if (!hasSources && !hasDocs) return;
  const byId = new Map((citations || []).map((c) => [c.id, c]));
  const docsById = new Map((docRefs || []).map((d) => [d.id, d]));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue || '';
    if (!/\[\[(?:S|D)\d+\]\]/.test(text)) continue;
    if (node.parentElement && node.parentElement.closest('pre, code, a, button')) continue;
    const frag = document.createDocumentFragment();
    let last = 0;
    const re = /\[\[(S\d+|D\d+)\]\]/g;
    let m;
    while ((m = re.exec(text))) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      const id = m[1];
      if (id[0] === 'D') {
        const doc = docsById.get(id);
        if (doc) frag.appendChild(docChip(doc, paneEl));
      } else {
        const c = byId.get(id);
        if (c) frag.appendChild(citationChip(c, paneEl));
        else frag.appendChild(document.createTextNode('[' + id + ']'));
      }
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
}

function statusSummary(citations, blocked) {
  const verified = citations.filter((c) => c.status === 'verified').length;
  const review = citations.filter((c) => c.status !== 'verified').length;
  const blockedCount = (blocked || []).length;
  return { verified, review, blockedCount };
}

function renderBriefCard() {
  const m = state.ws.matter;
  if (!m) { els.briefCard.hidden = true; return; }
  const b = m.brief;
  els.briefCard.hidden = false;

  if (!b || typeof b !== 'object' || !b.summary) {
    els.briefCard.innerHTML = `
      <div class="brief-empty">
        <div>
          <div class="brief-kicker">Matter brief</div>
          <strong>No brief prepared yet.</strong>
          <div class="brief-empty-sub">${escapeHtml(m.prepareError || 'Prepare a structured brief from the shared facts, documents and retrieved South African law.')}</div>
        </div>
        <button class="pill-btn pill-btn--primary pill-btn--sm" type="button" data-brief-action="prepare"><svg class="icon"><use href="#i-refresh"></use></svg> Prepare brief</button>
      </div>`;
    return;
  }

  const citations = Array.isArray(b.citations) ? b.citations : [];
  const blocked = Array.isArray(b.blocked) ? b.blocked : [];
  const stats = statusSummary(citations, blocked);
  const listHtml = (items) => (Array.isArray(items) && items.length)
    ? '<ul>' + items.map((x) => '<li>' + escapeHtml(String(x)) + '</li>').join('') + '</ul>'
    : '<p class="brief-footnote brief-footnote--flush">Nothing recorded.</p>';
  const chronoHtml = Array.isArray(b.chronology) && b.chronology.length
    ? b.chronology.map((c) => '<div class="chrono-item"><span class="chrono-date">' + escapeHtml(c.date || 'Date not stated') + '</span><span>' + escapeHtml(c.event || '') + '</span></div>').join('')
    : '<p class="brief-footnote brief-footnote--flush">No dated events were extracted.</p>';

  els.briefCard.innerHTML = `
    <div class="brief-head">
      <div>
        <div class="brief-kicker">Prepared brief · for practitioner review</div>
        <div class="brief-title">${escapeHtml(m.title || 'Matter')}</div>
      </div>
      <div class="brief-meta">
        <span class="tag">${stats.verified} verified</span>
        <span class="tag">${stats.review} review</span>
        ${stats.blockedCount ? `<span class="tag tag--plan">${stats.blockedCount} citation${stats.blockedCount === 1 ? '' : 's'} removed by audit</span>` : ''}
        ${Number(b.redactions) > 0 ? `<span class="tag">${Number(b.redactions)} detail${Number(b.redactions) === 1 ? '' : 's'} redacted before AI</span>` : ''}
        <span class="tag">Prepared ${escapeHtml(fmtDate(b.generatedAt))}</span>
      </div>
    </div>
    <p class="brief-summary">${escapeHtml(b.summary)}</p>
    <div class="brief-grid">
      <div class="brief-sec"><h4>Chronology</h4>${chronoHtml}</div>
      <div class="brief-sec"><h4>Issues to examine</h4>${listHtml(b.issues)}</div>
      <div class="brief-sec"><h4>Practical next steps</h4>${listHtml(b.nextSteps)}</div>
      <div class="brief-sec"><h4>Gaps &amp; missing information</h4>${listHtml(b.gaps)}</div>
      <div class="brief-sec"><h4>Questions for the client</h4>${listHtml(b.questions)}</div>
    </div>
    ${b.overview ? `<div class="brief-overview"><div class="brief-overview-label">General position — from retrieved South African sources</div><div class="md" id="brief-overview-md"></div></div>` : ''}
    ${m.prepareError ? `<div class="brief-warn">${escapeHtml(m.prepareError)}</div>` : ''}
    <p class="brief-footnote">Prepared by Prep from the client's shared facts/documents and Laws.Africa sources. Judgment sources are indexed summaries — read the full judgment at the source before relying on a paragraph. Not legal advice; practitioner sign-off is required.</p>
  `;
  if (b.overview) {
    const md = $('#brief-overview-md');
    if (md) {
      md.innerHTML = renderMarkdown(b.overview);
      enhanceCitations(md, citations);
    }
  }
}

async function prepareBriefForMatter() {
  const m = state.ws.matter;
  if (!m || !isAuthed()) return;
  const btn = $('#matter-prepare-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Preparing…'; }
  try {
    const data = await api('/prepare', { method: 'POST', body: { matterId: m.id } });
    updateUsage(data.usage);
    if (data.matter) { state.ws.matter = data.matter; }
    renderMatterBar();
    renderBriefCard();
    state.ws.clientsLoaded = false;
    if (data.prepared) toast('Brief prepared and citation-audited.');
    else toast(data.warning || 'The brief could not be prepared right now.');
  } catch (err) {
    handleApiError(err);
    renderMatterBar();
  }
}

function starterPrompts() {
  return [
    'What are the strongest points in this matter?',
    'What should we gather or confirm next?',
    'Which South African law is most relevant here?',
    'Draft a practical next-steps checklist for this matter.',
  ];
}

function renderStarters() {
  els.starters.textContent = '';
  if (!state.ws.messages.length) {
    els.starters.hidden = false;
    starterPrompts().forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'starter';
      b.dataset.prompt = p;
      b.textContent = p;
      els.starters.appendChild(b);
    });
  } else {
    els.starters.hidden = true;
  }
}

function stripMarkers(text) {
  return String(text || '').replace(/\[\[S\d+\]\]/g, '').replace(/[ \t]{2,}/g, ' ').trim();
}

async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
  }
  if (btn) {
    const label = btn.querySelector('span');
    const use = btn.querySelector('use');
    const prev = label ? label.textContent : '';
    if (label) label.textContent = 'Copied';
    if (use) use.setAttribute('href', '#i-check');
    setTimeout(() => { if (label) label.textContent = prev; if (use) use.setAttribute('href', '#i-copy'); }, 1500);
  }
}

function copyAction(text) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'msg-action';
  btn.setAttribute('aria-label', 'Copy answer');
  btn.appendChild(svgIcon('i-copy'));
  const span = document.createElement('span');
  span.textContent = 'Copy';
  btn.appendChild(span);
  btn.addEventListener('click', () => copyText(stripMarkers(text), btn));
  return btn;
}

function avatarEl() {
  const av = document.createElement('div');
  av.className = 'msg-avatar';
  const img = document.createElement('img');
  img.src = 'assets/img/prep-mark.svg';
  img.alt = '';
  img.width = 26; img.height = 26;
  av.appendChild(img);
  return av;
}

function userMessageEl(text) {
  const wrap = document.createElement('div');
  wrap.className = 'msg msg--user';
  const body = document.createElement('div');
  body.className = 'msg-body';
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.textContent = text;
  body.appendChild(bubble);
  wrap.appendChild(body);
  return wrap;
}

function assistantMessageEl(msg) {
  const wrap = document.createElement('div');
  wrap.className = 'msg msg--assistant';
  wrap.appendChild(avatarEl());
  const body = document.createElement('div');
  body.className = 'msg-body';
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble md';
  bubble.innerHTML = renderMarkdown(msg.content || '');
  const citations = Array.isArray(msg.citations) ? msg.citations : [];
  const docRefs = Array.isArray(msg.docRefs) ? msg.docRefs : [];
  enhanceCitations(bubble, citations, undefined, docRefs);
  body.appendChild(bubble);
  if (Array.isArray(msg.blocked) && msg.blocked.length) {
    const note = document.createElement('div');
    note.className = 'blocked-note';
    note.appendChild(svgIcon('i-alert'));
    const span = document.createElement('span');
    span.textContent = 'Citation gate removed ' + msg.blocked.length + ' unverified citation' + (msg.blocked.length === 1 ? '' : 's') + ': ' + msg.blocked.join(', ');
    note.appendChild(span);
    body.appendChild(note);
  }
  if (Array.isArray(msg.unverifiedRefs) && msg.unverifiedRefs.length) {
    const note = document.createElement('div');
    note.className = 'blocked-note ref-check-note';
    note.appendChild(svgIcon('i-alert'));
    const span = document.createElement('span');
    const list = msg.unverifiedRefs
      .map((r) => (r && r.ref ? String(r.ref) : String(r || '')))
      .filter(Boolean).slice(0, 4);
    span.textContent = 'Reference check — ' + list.join('; ') + (msg.unverifiedRefs.length > 4 ? '; and more' : '') + ' could not be matched to the retrieved sources. Confirm at the official source before relying on it.';
    note.appendChild(span);
    body.appendChild(note);
  }
  const actions = document.createElement('div');
  actions.className = 'msg-actions';
  actions.appendChild(copyAction(msg.content || ''));
  if (Number(msg.redactions) > 0) {
    const badge = document.createElement('span');
    badge.className = 'msg-redaction';
    badge.textContent = msg.redactions + ' personal detail' + (Number(msg.redactions) === 1 ? '' : 's') + ' redacted before AI';
    badge.title = 'South African ID numbers, phone numbers, email addresses, labelled account numbers and known client/party names are redacted before any text is sent to the AI service or Laws.Africa.';
    actions.appendChild(badge);
  }
  body.appendChild(actions);
  wrap.appendChild(body);
  return wrap;
}

function errorBubbleEl(message) {
  const wrap = document.createElement('div');
  wrap.className = 'msg msg--assistant msg--error';
  wrap.appendChild(avatarEl());
  const body = document.createElement('div');
  body.className = 'msg-body';
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.appendChild(svgIcon('i-alert'));
  const span = document.createElement('span');
  span.textContent = message;
  bubble.appendChild(span);
  body.appendChild(bubble);
  wrap.appendChild(body);
  return wrap;
}

function renderMessages() {
  els.messages.innerHTML = '';
  state.ws.messages.forEach((m) => {
    if (m.role === 'user') els.messages.appendChild(userMessageEl(m.content));
    else els.messages.appendChild(assistantMessageEl(m));
  });
}

function scrollChat(force = false) {
  const el = els.chatScroll;
  if (!el) return;
  const near = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  if (force || near) el.scrollTop = el.scrollHeight;
}

/* ---------- Source pane ---------- */
function openSource(citation, paneEl) {
  if (!citation) return;
  const target = paneEl || els.sourcePane;
  if (!target) return;
  // Only one source pane is open at a time.
  for (const p of [els.sourcePane, els.draftSource, els.vaultSource]) {
    if (p && p !== target) { p.hidden = true; p.innerHTML = ''; }
  }
  state.source = citation;
  state.sourcePane = target;
  const status = citation.status || 'review';
  const statusLabelText = citation.statusLabel || (status === 'verified'
    ? 'Verified in Laws.Africa provision text'
    : 'Indexed summary / metadata — open the source to check the paragraph');
  const kindLabel = citation.kind === 'judgment' ? 'Judgment · summary & metadata' : 'Legislation · provision text';
  const kindIcon = citation.kind === 'judgment' ? 'i-scale' : 'i-file-text';
  const parents = Array.isArray(citation.parentTitles) && citation.parentTitles.length ? citation.parentTitles.join(' › ') : '';
  const portion = [parents, citation.portionTitle].filter(Boolean).join(' › ');
  const url = safeUrl(citation.publicUrl);
  const metaRows = [
    citation.neutralCitation ? ['Neutral citation', citation.neutralCitation] : null,
    citation.court ? ['Court', citation.court + (citation.courtCode ? ' (' + citation.courtCode + ')' : '')] : null,
    citation.expressionDate ? ['Date', citation.expressionDate] : null,
    portion ? ['Portion', portion] : null,
    citation.portionId ? ['Portion ID', citation.portionId] : null,
    ['Source ID', citation.id || ''],
  ].filter(Boolean);

  target.hidden = false;
  target.innerHTML = `
    <div class="source-head">
      <span class="source-kind"><svg class="icon"><use href="#${kindIcon}"></use></svg> ${escapeHtml(kindLabel)}</span>
      <button class="icon-btn" type="button" id="source-close" aria-label="Close source"><svg class="icon"><use href="#i-x"></use></svg></button>
    </div>
    <div class="source-title">${escapeHtml(citation.title || citation.caseNameHint || 'Source')}</div>
    <div class="source-meta">
      ${metaRows.map(([k, v]) => `<div><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</div>`).join('')}
    </div>
    <div class="source-status ${escapeHtml(status)}"><strong>${escapeHtml(statusLabelText)}</strong>${status === 'review' ? 'This index contains summaries, flynotes and metadata — it is not the full judgment. Read the paragraph and quote at the source before relying on it.' : 'The provision text was retrieved from the Laws.Africa national legislation index. Confirm the current wording and subsections at the source.'}</div>
    ${citation.flynote ? `<div class="source-label">Flynote</div><div class="source-text">${escapeHtml(citation.flynote)}</div>` : ''}
    <div class="source-label">${citation.kind === 'judgment' ? 'Indexed summary' : 'Retrieved provision text'}</div>
    <div class="source-text">${citation.text ? escapeHtml(citation.text) : 'No excerpt available.'}</div>
    <div class="source-actions">
      ${url ? `<a class="pill-btn pill-btn--primary" href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">Open source at LawLibrary <svg class="icon"><use href="#i-external"></use></svg></a>` : ''}
      <button class="pill-btn" type="button" id="source-copy-citation"><svg class="icon"><use href="#i-copy"></use></svg> Copy reference</button>
    </div>
    <p class="source-note">Sources are retrieved live from the Laws.Africa Knowledge Bases (South African judgments and national legislation preview collections) and cached. Coverage is not complete; a missing authority is not proof that it does not exist.</p>
  `;
  const closeBtn = $('#source-close', target);
  if (closeBtn) closeBtn.addEventListener('click', closeSource);
  const copyBtn = $('#source-copy-citation', target);
  if (copyBtn) copyBtn.addEventListener('click', () => copyText((citation.caseNameHint || citation.title || '') + (citation.neutralCitation ? ' ' + citation.neutralCitation : '') + (citation.publicUrl ? ' — ' + citation.publicUrl : ''), copyBtn));
}

/* Source pane for a shared client document ([[D#]] references in answers). */
function openDocPane(doc, paneEl) {
  if (!doc) return;
  const target = paneEl || els.sourcePane;
  if (!target) return;
  for (const p of [els.sourcePane, els.draftSource, els.vaultSource]) {
    if (p && p !== target) { p.hidden = true; p.innerHTML = ''; }
  }
  const active = { kind: 'document', ...doc };
  state.source = active;
  state.sourcePane = target;
  target.hidden = false;

  const render = (bodyHtml) => {
    target.innerHTML = '<div class="source-head"><span class="source-kind"><svg class="icon"><use href="#i-paperclip"></use></svg> Shared document · Vault</span><button class="icon-btn" type="button" id="source-close" aria-label="Close shared document"><svg class="icon"><use href="#i-x"></use></svg></button></div>' + bodyHtml;
    const cb = $('#source-close', target);
    if (cb) cb.addEventListener('click', closeSource);
  };
  const refLabel = doc.id ? escapeHtml(doc.id) : '';
  const refDiv = refLabel ? '<div><strong>Reference:</strong> ' + refLabel + '</div>' : '';
  const metaBase = '<div class="source-meta">' + refDiv + '<div><strong>Folder:</strong> ' + escapeHtml(doc.folder || 'General') + ' · <strong>Dataset:</strong> ' + escapeHtml(doc.dataset || 'General') + '</div></div>';

  if (!doc.fileId || !doc.clientId) {
    render('<div class="source-title">' + escapeHtml(doc.name || 'Shared document') + '</div>' + metaBase + '<div class="source-status review"><strong>Excerpt unavailable</strong>This reference has no Vault file link. Ask Prep again to get a linked Vault reference.</div>');
    return;
  }

  render('<div class="source-title">' + escapeHtml(doc.name || 'Vault document') + '</div>' + metaBase + '<div class="vault-pane-loading"><span class="spinner"></span> Decrypting from the Vault…</div>');

  api('/vault/file?clientId=' + encodeURIComponent(doc.clientId) + '&fileId=' + encodeURIComponent(doc.fileId)).then((data) => {
    if (state.source !== active) return;
    const f = data.file || {};
    render(
      '<div class="source-title">' + escapeHtml(f.name || doc.name || 'Vault document') + '</div>'
      + '<div class="source-meta">'
      + refDiv
      + '<div><strong>Folder:</strong> ' + escapeHtml(f.folder || doc.folder || 'General') + ' · <strong>Dataset:</strong> ' + escapeHtml(f.dataset || doc.dataset || 'General') + '</div>'
      + '<div><strong>Storage:</strong> encrypted AES-256-GCM in Firebase Firestore (Johannesburg)</div>'
      + '</div>'
      + '<div class="source-status verified"><strong>Decrypted for this view</strong>This is an excerpt from the client\'s Vault document (' + fmtNum(f.totalChars || f.chars || 0) + ' characters in total). The AI received only a redacted extract; the full document remains encrypted in the Vault.</div>'
      + '<div class="source-label">Document excerpt</div>'
      + '<div class="source-text">' + (f.text ? escapeHtml(f.text) : 'No readable text.') + '</div>'
      + '<p class="source-note">' + (refLabel ? 'This [[' + refLabel + ']] reference points to a document in the client\'s encrypted Vault. ' : '') + 'It is client-supplied material, not independent evidence — read the original before relying on a fact, date, amount or quotation.</p>'
    );
  }).catch((err) => {
    if (state.source !== active) return;
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    render('<div class="source-title">' + escapeHtml(doc.name || 'Vault document') + '</div>' + metaBase + '<div class="source-status blocked"><strong>Could not open the document</strong>' + escapeHtml(err && err.message ? err.message : 'The Vault document could not be loaded.') + '</div>');
  });
}

function closeSource() {
  state.source = null;
  state.sourcePane = null;
  for (const p of [els.sourcePane, els.draftSource, els.vaultSource]) {
    if (p) { p.hidden = true; p.innerHTML = ''; }
  }
}

/* ---------- Chat sending ---------- */
function autoGrowChat() {
  const ta = els.chatInput;
  ta.style.height = 'auto';
  ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
}

function syncSendState() {
  if (state.ws.streaming) {
    els.sendBtn.hidden = true;
    els.stopBtn.hidden = false;
    els.chatInput.disabled = true;
    return;
  }
  els.sendBtn.hidden = false;
  els.stopBtn.hidden = true;
  els.chatInput.disabled = false;
  els.sendBtn.disabled = (!state.ws.matter && !isSelfHelpSelected()) || state.guide.busy || els.chatInput.value.trim().length === 0;
}

function setChatStreaming(on) {
  state.ws.streaming = on;
  syncSendState();
  if (!on) requestAnimationFrame(() => { autoGrowChat(); if (state.ws.matter) els.chatInput.focus({ preventScroll: true }); });
}

const STAGES = [
  'Searching verified South African sources…',
  'Reading the retrieved legislation and judgments…',
  'Drafting an answer restricted to those sources…',
  'Auditing every citation before display…',
];

async function sendMessage(rawText) {
  const text = String(rawText || '').trim();
  if (!text || state.ws.streaming) return;
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  if (!state.ws.matter) {
    // No matter open: the public chat is AI-guided (triage → guided path).
    if (isSelfHelpSelected()) { sendGuideMessage(text); return; }
    toast('Open or onboard a matter first.'); return;
  }
  if (text.length > CONFIG.MAX_INPUT) { toast('Keep messages under ' + CONFIG.MAX_INPUT + ' characters.'); return; }

  const apiMessages = [
    ...state.ws.messages.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: text },
  ].slice(-12);

  const userMsg = { role: 'user', content: text, citations: [], blocked: [] };
  state.ws.messages.push(userMsg);
  els.messages.appendChild(userMessageEl(text));
  els.starters.hidden = true;
  els.chatInput.value = '';
  autoGrowChat();
  setChatStreaming(true);
  scrollChat(true);

  // Pending assistant bubble with staged status
  const pending = document.createElement('div');
  pending.className = 'msg msg--assistant';
  pending.appendChild(avatarEl());
  const pBody = document.createElement('div');
  pBody.className = 'msg-body';
  const pBubble = document.createElement('div');
  pBubble.className = 'msg-bubble thinking';
  const spinner = document.createElement('span');
  spinner.className = 'spinner';
  const pText = document.createElement('span');
  pText.textContent = STAGES[0];
  pBubble.appendChild(spinner);
  pBubble.appendChild(pText);
  pBody.appendChild(pBubble);
  pending.appendChild(pBody);
  els.messages.appendChild(pending);
  scrollChat(true);

  let stageIdx = 0;
  const stageTimer = setInterval(() => {
    stageIdx = Math.min(stageIdx + 1, STAGES.length - 1);
    pText.textContent = STAGES[stageIdx];
  }, 1900);

  const controller = new AbortController();
  state.ws.controller = controller;

  try {
    const data = await api('/chat', {
      method: 'POST',
      body: { matterId: state.ws.activeMatterId, messages: apiMessages },
      signal: controller.signal,
    });
    clearInterval(stageTimer);
    pending.remove();
    const assistantMsg = {
      role: 'assistant',
      content: data.answer || '',
      citations: Array.isArray(data.citations) ? data.citations : [],
      docRefs: Array.isArray(data.docRefs) ? data.docRefs : [],
      blocked: Array.isArray(data.blocked) ? data.blocked : [],
      unverifiedRefs: Array.isArray(data.unverifiedRefs) ? data.unverifiedRefs : [],
      uncited: Boolean(data.uncited),
      redactions: Number(data.redactions) || 0,
    };
    state.ws.messages.push(assistantMsg);
    els.messages.appendChild(assistantMessageEl(assistantMsg));
    updateUsage(data.usage);
    if (state.ws.matter) state.ws.matter.messageCount = (Number(state.ws.matter.messageCount) || 0) + 2;
    scrollChat(true);
  } catch (err) {
    clearInterval(stageTimer);
    pending.remove();
    if (err && err.name === 'AbortError') {
      els.messages.appendChild(errorBubbleEl('Stopped. Your question is still here — ask again or rephrase it when you are ready.'));
      scrollChat(true);
    } else if (err && err.locked) {
      setChatStreaming(false);
      lockApp('Your session expired. Enter your PIN to continue.');
      return;
    } else {
      els.messages.appendChild(errorBubbleEl((err && err.message) || 'Prep could not answer just now. Please try again.'));
      scrollChat(true);
    }
  } finally {
    clearInterval(stageTimer);
    state.ws.controller = null;
    setChatStreaming(false);
  }
}

/* --------------------------------------------------------------------------
   Chat: attach additional shared documents to the active matter
   -------------------------------------------------------------------------- */
async function handleChatAttachment(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  if (!state.ws.matter || !state.ws.activeMatterId) {
    toast(isSelfHelpSelected() ? 'Tell Prep what\'s going on first — you can attach documents once your guided path opens.' : 'Open or onboard a matter first.');
    return;
  }
  els.attachBtn.disabled = true;
  try {
    const docs = [];
    for (const file of files) {
      try {
        const text = await extractFileText(file);
        if (text && text.trim()) docs.push({ name: file.name, text });
        else toast(file.name + ': no readable text was found.');
      } catch (err) {
        toast(file.name + ': ' + (err && err.message ? err.message : 'could not be read.'));
      }
    }
    if (!docs.length) return;
    const data = await api('/matter/documents', { method: 'POST', body: { matterId: state.ws.activeMatterId, documents: docs } });
    state.ws.documents = data.documents || state.ws.documents;
    if (state.ws.matter) state.ws.matter.documentCount = Number(data.documentCount) || state.ws.matter.documentCount;
    renderMatterBar();
    renderChatDocs();
    const added = Array.isArray(data.added) ? data.added : [];
    const clientId = (state.ws.matter && state.ws.matter.clientId) || '';
    const note = document.createElement('div');
    note.className = 'msg-system';
    const line = document.createElement('span');
    line.className = 'doc-system-line';
    line.textContent = 'Encrypted in the Vault and linked to this matter — tap a document to open it:';
    note.appendChild(line);
    added.forEach((f) => note.appendChild(docLinkButton(f, els.sourcePane, clientId)));
    const tail = document.createElement('span');
    tail.className = 'doc-system-line';
    tail.textContent = 'Ask Prep again and it can cite ' + (added.length === 1 ? 'it' : 'them') + ' as D-chips in answers.';
    note.appendChild(tail);
    els.messages.appendChild(note);
    scrollChat(true);
    toast(added.length + ' document' + (added.length === 1 ? '' : 's') + ' encrypted and linked to this matter.');
  } catch (err) {
    if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    toast(err.message || 'Could not add the document(s).');
  } finally {
    els.attachBtn.disabled = false;
    els.chatAttach.value = '';
  }
}

/* --------------------------------------------------------------------------
   Brief Checker
   -------------------------------------------------------------------------- */
/* Same extraction rules as worker/src/audit.js (duplicated so that the
   document text never has to leave the browser). */
function normalizeCitationText(input) {
  if (typeof input !== 'string') return '';
  const m = input.match(/((?:19|20)\d{2})\s*\]?\s*(ZA[A-Z]{2,8})\s*(\d+)/i);
  if (!m) return input.replace(/\s+/g, ' ').trim().toUpperCase();
  return '[' + m[1] + '] ' + m[2].toUpperCase() + ' ' + m[3];
}

function extractNeutralCitationsClient(text) {
  const found = [];
  const seen = new Set();
  const str = String(text || '');
  const re = /\[\s*(?:19|20)\d{2}\s*\]\s*ZA[A-Z]{2,8}\s+\d+/g;
  let m;
  while ((m = re.exec(str))) {
    const norm = normalizeCitationText(m[0]);
    if (seen.has(norm)) continue;
    seen.add(norm);
    found.push({ citation: norm, raw: m[0], index: m.index });
  }
  return found;
}

function extractCaseNamesClient(text) {
  const str = String(text || '');
  const STOP = new Set(['v', 'vs', 'and', 'others', 'nno', 'no', 'pty', 'ltd', 'inc', 'cc', 'npc', 'rf', 'of', 'the', 'in', 're', 'ex', 'parte']);
  const TOKEN = '(?:[A-Z][A-Za-z0-9&\'’\\-]*|NNO|NO|and|Others|Pty|Ltd|Inc|CC|NPC|RF|of|the|\\(Pty\\)|South|African|Africa|SA|Ltd\\.)';
  const re = new RegExp('\\b([A-Z][A-Za-z0-9&\'’\\-]*(?:\\s+' + TOKEN + '){0,8}?)\\s+v(?:\\.|s\\.?)?\\s+(' + TOKEN + '(?:\\s+' + TOKEN + '){0,10})', 'g');
  const out = [];
  const seen = new Set();
  let m;
  while ((m = re.exec(str))) {
    let name = (m[1] + ' v ' + m[2]).replace(/\s+/g, ' ').replace(/^[^A-Za-z]+/, '').trim();
    name = name.replace(/^(?:In|See|Also|But|And|Compare|Cf|As)\s+(?=[A-Z])/, '').trim();
    let changed = true;
    while (changed) {
      changed = false;
      const words = name.split(' ');
      const last = words[words.length - 1].toLowerCase().replace(/[.,;:]$/, '');
      if (['and', 'of', 'the', 'in', 'v', 'vs'].includes(last) && words.length > 3) { words.pop(); name = words.join(' '); changed = true; }
    }
    if (name.length < 5 || name.length > 160) continue;
    const key = name.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
    const tokens = key.split(' ').filter((w) => !STOP.has(w));
    if (tokens.length < 2 || seen.has(key)) continue;
    seen.add(key);
    out.push({ caseName: name, index: m.index });
  }
  return out;
}

function extractStatutesClient(text) {
  const str = String(text || '');
  const out = [];
  const seen = new Set();
  const re = /\b(?:[Ss]ection|[Ss]ec\.?|[Ss]\.)\s*(\d+[A-Z]?(?:\([0-9a-zA-Z]+\))*)\s+of\s+the\s+([A-Z][A-Za-z'’\-]+(?:\s+(?:[A-Z][A-Za-z'’\-]+|[0-9]+|of|and|the|for|on|in)){0,10}(?:\s+\d+\s+of\s+\d{4})?)/g;
  let m;
  while ((m = re.exec(str))) {
    const section = m[1];
    let act = m[2].replace(/\s+/g, ' ').trim().replace(/\s+(?:of|and|the|for|on|in)$/i, '').replace(/,+$/, '').trim();
    if (act.length < 3) continue;
    const key = (section + '|' + act).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ raw: m[0].replace(/\s+/g, ' ').trim(), section, act, index: m.index });
  }
  return out;
}

function extractQuotesClient(text) {
  const str = String(text || '');
  const out = [];
  const seen = new Set();
  const re = /["“]([^"”\n]{30,600})["”]/g;
  let m;
  while ((m = re.exec(str))) {
    const quote = m[1].replace(/\s+/g, ' ').trim();
    const key = quote.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ quote });
  }
  return out;
}

function extractAuditItems(text) {
  const cases = extractCaseNamesClient(text);
  const citations = extractNeutralCitationsClient(text).map((c) => {
    let best = null;
    for (const cn of cases) {
      const before = c.index - cn.index;
      if (cn.index <= c.index && before <= 240) { if (!best || cn.index > best.index) best = cn; }
      else if (cn.index > c.index && cn.index - c.index <= 100) { if (!best) best = cn; }
    }
    return { type: 'citation', value: c.citation, raw: c.raw, caseName: best ? best.caseName : '' };
  });
  const paired = new Set(citations.map((c) => (c.caseName || '').toLowerCase()));
  const caseItems = cases.filter((c) => !paired.has(c.caseName.toLowerCase())).map((c) => ({ type: 'case', value: c.caseName }));
  const statutes = extractStatutesClient(text).map((s) => ({ type: 'statute', value: s.raw, section: s.section, act: s.act }));
  const quotes = extractQuotesClient(text).map((q) => ({ type: 'quote', value: q.quote }));
  return [...citations, ...caseItems, ...statutes, ...quotes];
}

function setAuditStatus(message, isError = false) {
  if (!message) { els.auditStatus.hidden = true; els.auditStatus.innerHTML = ''; return; }
  els.auditStatus.hidden = false;
  els.auditStatus.classList.toggle('is-error', Boolean(isError));
  els.auditStatus.innerHTML = (isError ? '<svg class="icon"><use href="#i-alert"></use></svg>' : '<span class="spinner"></span>') + '<span>' + escapeHtml(message) + '</span>';
}

async function runAudit() {
  if (state.audit.busy) return;
  const text = (els.auditText.value || '').trim();
  if (!text) { setAuditStatus('Paste a document or upload a PDF, DOCX or TXT file first.', true); els.auditText.focus(); return; }
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  const items = extractAuditItems(text);
  if (!items.length) {
    els.auditResults.hidden = true;
    setAuditStatus('No neutral citations, case names, statutory references or quotations were detected in this text.', true);
    return;
  }
  state.audit.busy = true;
  els.auditRun.disabled = true;
  els.auditResults.hidden = true;
  setAuditStatus('Auditing ' + items.length + ' extracted item' + (items.length === 1 ? '' : 's') + ' against the Laws.Africa indexes…');
  try {
    const data = await api('/audit', { method: 'POST', body: { items } });
    state.audit.data = data;
    updateUsage(data.usage);
    setAuditStatus('');
    renderAuditResults();
  } catch (err) {
    if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    setAuditStatus(err.message || 'The audit could not be completed. Please try again.', true);
  } finally {
    state.audit.busy = false;
    els.auditRun.disabled = false;
  }
}

const STATUS_LABEL = { verified: 'Verified', review: 'Review', blocked: 'Blocked', unchecked: 'Not checked' };
const TYPE_LABEL = { citation: 'Neutral citation', case: 'Case name', statute: 'Statute', quote: 'Quotation' };

function renderAuditResults() {
  const data = state.audit.data;
  if (!data || !Array.isArray(data.results)) { els.auditResults.hidden = true; return; }
  const s = data.summary || {};
  const cards = data.results.map((r) => {
    const statusLabelText = STATUS_LABEL[r.status] || r.status;
    const matched = r.matched;
    const url = matched ? safeUrl(matched.publicUrl) : '';
    const matchedHtml = matched ? `
      <div class="audit-matched">
        ${matched.title ? `<strong>${escapeHtml(matched.title)}</strong>` : ''}
        ${matched.neutralCitation ? `<div class="audit-pairs"><span class="audit-type">Citation</span> ${escapeHtml(matched.neutralCitation)}${matched.court ? ' · ' + escapeHtml(matched.court) : ''}${matched.expressionDate ? ' · ' + escapeHtml(matched.expressionDate) : ''}</div>` : ''}
        ${url ? `<div class="audit-pairs"><a href="${escapeAttr(url)}" target="_blank" rel="noopener noreferrer">Open source at LawLibrary ↗</a></div>` : ''}
        ${matched.excerpt ? `<div class="audit-excerpt">${escapeHtml(matched.excerpt)}</div>` : ''}
      </div>` : '';
    return `
      <article class="audit-card">
        <div class="audit-card-head">
          <div>
            <span class="audit-type">${escapeHtml(TYPE_LABEL[r.type] || r.type)}</span>
            <div class="audit-input-label">${escapeHtml(r.input || r.normalized || r.label || '')}</div>
          </div>
          <span class="badge badge-${escapeHtml(r.status)}">${escapeHtml(statusLabelText)}</span>
        </div>
        ${r.message ? `<div class="audit-msg">${escapeHtml(r.message)}</div>` : ''}
        ${matchedHtml}
      </article>`;
  }).join('');

  els.auditResults.hidden = false;
  els.auditResults.innerHTML = `
    <div class="audit-summary">
      <div class="summary-tile"><strong class="t-total">${fmtNum(s.total)}</strong><span>Checked</span></div>
      <div class="summary-tile"><strong class="t-verified">${fmtNum(s.verified)}</strong><span>Verified</span></div>
      <div class="summary-tile"><strong class="t-review">${fmtNum(s.review)}</strong><span>Review</span></div>
      <div class="summary-tile"><strong class="t-blocked">${fmtNum(s.blocked)}</strong><span>Blocked</span></div>
      <div class="summary-tile"><strong class="t-unchecked">${fmtNum(s.unchecked)}</strong><span>Not checked</span></div>
    </div>
    <div class="audit-meta">
      <p class="audit-meta-note">${escapeHtml(data.note || 'Verification uses the Laws.Africa South African judgments and national legislation indexes (preview collections, not complete). "Verified" means the authority was matched in that index; it is not a guarantee of the legal proposition. Always read the source and have a practitioner sign off.')}${data.usage ? ' Verified retrieval today: ' + fmtNum(data.usage.count) + ' / ' + fmtNum(data.usage.cap) + '.' : ''}</p>
    </div>
    ${cards}
    <div class="audit-export-row">
      <div class="audit-meta-note">Human sign-off is required before exporting. The signed record includes a timestamp, your sign-off statements, the audit results and a SHA-256 hash.</div>
      <button class="pill-btn pill-btn--primary" type="button" id="audit-export-btn"><svg class="icon"><use href="#i-download"></use></svg> Sign off &amp; export record</button>
    </div>
  `;
  const exportBtn = $('#audit-export-btn');
  if (exportBtn) exportBtn.addEventListener('click', openExportModal);
}

async function handleAuditFile(file) {
  if (!file) return;
  state.audit.fileName = file.name || 'Document';
  els.auditFileNote.textContent = 'Reading ' + state.audit.fileName + '…';
  try {
    const text = await extractFileText(file);
    if (!text) throw new Error('No readable text was found in this file.');
    els.auditText.value = text.slice(0, 40000);
    els.auditFileNote.textContent = state.audit.fileName + ' · ' + fmtNum(text.length) + ' characters extracted in your browser';
    setAuditStatus('');
  } catch (err) {
    els.auditFileNote.textContent = '';
    setAuditStatus((err && err.message) || 'Could not read that file.', true);
  } finally {
    els.auditFile.value = '';
  }
}

/* ---------- HITL sign-off & export ---------- */
function updateExportConfirm() {
  const ok = els.signoff1.checked && els.signoff2.checked && els.signoff3.checked;
  els.exportConfirm.disabled = !ok;
}

function openExportModal() {
  if (!state.audit.data) return;
  els.signoff1.checked = false;
  els.signoff2.checked = false;
  els.signoff3.checked = false;
  els.exportConfirm.disabled = true;
  els.exportModal.hidden = false;
  els.signoff1.focus({ preventScroll: true });
}

function hideExportModal() {
  els.exportModal.hidden = true;
}

async function sha256HexClient(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function exportAuditRecord() {
  const data = state.audit.data;
  if (!data) return;
  if (!(els.signoff1.checked && els.signoff2.checked && els.signoff3.checked)) return;
  const practitioner = (els.signoffName.value || '').trim() || 'Not stated';
  const reference = (els.signoffRef.value || '').trim() || 'Not stated';
  const timestamp = new Date().toISOString();
  const resultsJson = JSON.stringify(data.results || []);
  const hash = await sha256HexClient(resultsJson);
  const s = data.summary || {};
  const rows = (data.results || []).map((r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${escapeHtml(TYPE_LABEL[r.type] || r.type)}</strong><br>${escapeHtml(r.input || r.normalized || '')}</td>
      <td><span class="st st-${escapeHtml(r.status)}">${escapeHtml(STATUS_LABEL[r.status] || r.status)}</span></td>
      <td>${escapeHtml(r.message || '')}${r.matched ? '<br><em>Matched:</em> ' + escapeHtml([r.matched.title, r.matched.neutralCitation, r.matched.court, r.matched.expressionDate].filter(Boolean).join(' · ')) + (r.matched.publicUrl ? '<br><a href="' + escapeAttr(safeUrl(r.matched.publicUrl)) + '">' + escapeHtml(safeUrl(r.matched.publicUrl)) + '</a>' : '') : ''}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Prep — Citation Audit &amp; Verification Record</title>
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;color:#141824;margin:36px;line-height:1.55;font-size:13.5px}
  h1{font-size:24px;margin:0 0 4px;letter-spacing:-.4px} h2{font-size:16px;margin:26px 0 8px}
  .brand{color:#5746e3;font-weight:700;letter-spacing:.14em;text-transform:uppercase;font-size:11px}
  .meta{display:grid;grid-template-columns:180px 1fr;gap:4px 12px;margin:14px 0 18px;font-size:13px}
  .meta dt{color:#596175} .meta dd{margin:0}
  .tiles{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0 18px}
  .tile{border:1px solid #e4e7ee;border-radius:10px;padding:8px 14px;min-width:110px}
  .tile strong{display:block;font-size:22px} .tile span{font-size:11px;color:#596175;text-transform:uppercase;letter-spacing:.08em}
  table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12.5px}
  th,td{border:1px solid #e4e7ee;padding:8px 9px;text-align:left;vertical-align:top}
  th{background:#f3f4f8;font-weight:600}
  .st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600}
  .st-verified{background:#e5f6ee;color:#17845a}.st-review{background:#fff4dc;color:#9a6200}.st-blocked{background:#fdecea;color:#b3261e}.st-unchecked{background:#eef0f6;color:#596175}
  .signoff{margin-top:26px;border:1px solid #e4e7ee;border-radius:12px;padding:14px 16px;background:#f8f9fb}
  .signoff li{margin:4px 0} code{font-family:Consolas,monospace;font-size:11.5px;word-break:break-all}
  .foot{margin-top:22px;font-size:11.5px;color:#596175}
</style></head><body>
<div class="brand">Prep · Legal help, guided by AI · An IONITY Global product · www.ionity.co.za</div>
<h1>Citation Audit &amp; Verification Record</h1>
<dl class="meta">
  <dt>Generated</dt><dd>${escapeHtml(timestamp)}</dd>
  <dt>Practitioner</dt><dd>${escapeHtml(practitioner)}</dd>
  <dt>Matter / brief reference</dt><dd>${escapeHtml(reference)}</dd>
  <dt>Audit source</dt><dd>Laws.Africa Knowledge Bases — South African judgments and national legislation (preview collections)</dd>
</dl>
<h2>Summary</h2>
<div class="tiles">
  <div class="tile"><strong>${fmtNum(s.total)}</strong><span>Checked</span></div>
  <div class="tile"><strong>${fmtNum(s.verified)}</strong><span>Verified</span></div>
  <div class="tile"><strong>${fmtNum(s.review)}</strong><span>Review</span></div>
  <div class="tile"><strong>${fmtNum(s.blocked)}</strong><span>Blocked</span></div>
  <div class="tile"><strong>${fmtNum(s.unchecked)}</strong><span>Not checked</span></div>
</div>
<h2>Results</h2>
<table><thead><tr><th style="width:28px">#</th><th style="width:26%">Extracted authority</th><th style="width:12%">Status</th><th>Finding</th></tr></thead><tbody>${rows}</tbody></table>
<div class="signoff">
  <h2 style="margin-top:0">Practitioner sign-off (human-in-the-loop)</h2>
  <p>The signatory confirmed all of the following before export:</p>
  <ol>
    <li>I have reviewed every authority marked Verified, Review, Blocked or Not checked.</li>
    <li>For every citation marked Verified, I have opened the primary source and confirmed the paragraph or provision myself.</li>
    <li>I understand this audit uses the Laws.Africa preview indexes and is not a guarantee; final professional responsibility rests with me.</li>
  </ol>
  <p><strong>Signed off by:</strong> ${escapeHtml(practitioner)} &nbsp;·&nbsp; <strong>Time:</strong> ${escapeHtml(timestamp)}</p>
  <p><strong>SHA-256 of results JSON:</strong><br><code>${escapeHtml(hash)}</code></p>
</div>
<p class="foot">${escapeHtml(data.note || '')} This record is a preparation aid, not legal advice. Laws.Africa indexes are preview collections and may be incomplete; "Blocked" means an authority was not found in the index and must not be relied on. Prep is not a law firm; an attorney remains responsible for all filings.</p>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = timestamp.replace(/[:T]/g, '-').slice(0, 16);
  a.href = url;
  a.download = 'prep-citation-audit-' + stamp + '.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  hideExportModal();
  toast('Signed audit record downloaded.');
}

/* --------------------------------------------------------------------------
   Drafting studio
   -------------------------------------------------------------------------- */
const DRAFT_TEMPLATES_UI = [
  { id: 'letter-of-demand', title: 'Letter of demand', description: 'A formal demand for payment, performance or to stop conduct.' },
  { id: 'particulars-of-claim', title: 'Particulars of claim', description: 'Parties, jurisdiction, material facts, legal elements and relief.' },
  { id: 'founding-affidavit', title: 'Founding affidavit', description: 'Supporting affidavit for an application, with a notice of motion.' },
  { id: 'answering-affidavit', title: 'Answering affidavit', description: 'An affidavit answering an opposing affidavit, admissions and denials included.' },
  { id: 'heads-of-argument', title: 'Heads of argument', description: 'Structured argument with issues, legal framework and authorities.' },
  { id: 'section-129-notice', title: 'Section 129 NCA notice', description: 'Notice to a defaulting consumer under the National Credit Act.' },
  { id: 'legal-memorandum', title: 'Legal memorandum / opinion', description: 'Internal memo: facts, legal framework, application and recommendations.' },
];
const DRAFT_GENERATE_HTML = '<svg class="icon"><use href="#i-file-text"></use></svg> Generate draft';
const DRAFT_NOTE_DEFAULT = 'Retrieves verified sources, drafts with AI (done offshore) and audits every citation before display.';

function draftTemplate(id) { return DRAFT_TEMPLATES_UI.find((t) => t.id === id) || DRAFT_TEMPLATES_UI[0]; }

function updateDraftTemplateDesc() {
  const t = draftTemplate(els.draftTemplate ? els.draftTemplate.value : '');
  state.draft.templateId = t.id;
  if (els.draftTemplateDesc) els.draftTemplateDesc.textContent = t.title + ' — ' + t.description + ' Output is Markdown with [INSERT: …] placeholders and checked citation chips.';
}

function populateDraftTemplates() {
  const sel = els.draftTemplate;
  if (!sel) return;
  if (!sel.options.length) {
    DRAFT_TEMPLATES_UI.forEach((t) => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.title; sel.appendChild(o); });
  }
  if (!state.draft.templateId || !DRAFT_TEMPLATES_UI.some((t) => t.id === state.draft.templateId)) state.draft.templateId = 'letter-of-demand';
  sel.value = state.draft.templateId;
  updateDraftTemplateDesc();
}

function draftMatterList() {
  const out = [];
  (state.ws.clients || []).forEach((c) => (c.matters || []).forEach((m) => out.push({ id: m.id, title: m.title, clientName: c.name, matterType: m.matterType, forum: m.forum || '', track: m.track || 'practice' })));
  return out;
}

// Section 33 of the Legal Practice Act: court pleadings are reserved for legal practitioners.
const RESERVED_DRAFT_TEMPLATES = ['particulars-of-claim', 'founding-affidavit', 'answering-affidavit', 'heads-of-argument'];

function draftMatterTitle(matterId) {
  const m = draftMatterList().find((x) => x.id === matterId);
  return m ? m.title : '';
}

function populateDraftMatters() {
  const sel = els.draftMatter;
  if (!sel) return;
  const list = draftMatterList();
  sel.innerHTML = '';
  if (!list.length) {
    const o = document.createElement('option'); o.value = ''; o.textContent = 'No matters yet — onboard a client first'; sel.appendChild(o);
    els.draftGenerate.disabled = true;
    return;
  }
  list.forEach((m) => {
    const o = document.createElement('option'); o.value = m.id;
    o.textContent = (m.clientName ? m.clientName + ' — ' : '') + m.title;
    sel.appendChild(o);
  });
  const wanted = [state.draft.matterId, state.ws.activeMatterId].find((id) => id && list.some((m) => m.id === id)) || list[0].id;
  sel.value = wanted;
  state.draft.matterId = wanted;
  els.draftGenerate.disabled = false;
}

function hideDraftExportModal() { if (els.draftExportModal) els.draftExportModal.hidden = true; }

function showDraftEmpty(message) {
  els.draftOutputWrap.hidden = true;
  els.draftEmpty.hidden = false;
  els.draftEmpty.textContent = message || 'Choose a matter and a document type, then generate a first draft. Saved drafts for the selected matter appear below.';
}

function renderDraftHistory() {
  const drafts = state.draft.drafts || [];
  els.draftHistoryWrap.hidden = !drafts.length;
  els.draftHistory.innerHTML = '';
  drafts.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'draft-history-item' + (state.draft.current && state.draft.current.id === d.id ? ' is-active' : '');
    btn.dataset.draftId = d.id;
    const left = document.createElement('span');
    left.className = 'draft-history-template'; left.textContent = d.templateTitle || 'Draft';
    const right = document.createElement('span');
    right.className = 'draft-history-meta';
    const c = (d.citations || []).length;
    right.textContent = fmtDateTime(d.createdAt) + (c ? ' · ' + c + ' source' + (c === 1 ? '' : 's') : ' · no authority cited');
    btn.appendChild(left); btn.appendChild(right);
    btn.addEventListener('click', () => {
      state.draft.current = d; state.draft.warn = null;
      renderDraftHistory(); renderDraftCurrent(); closeSource();
    });
    els.draftHistory.appendChild(btn);
  });
}

function renderDraftCurrent() {
  const d = state.draft.current;
  if (!d) { showDraftEmpty(); return; }
  els.draftEmpty.hidden = true;
  els.draftOutputWrap.hidden = false;
  const mTitle = draftMatterTitle(d.matterId || state.draft.matterId);
  els.draftOutputTitle.textContent = (d.templateTitle || 'Draft') + (mTitle ? ' — ' + mTitle : '');
  const citations = Array.isArray(d.citations) ? d.citations : [];
  const verified = citations.filter((c) => c.status === 'verified').length;
  const review = citations.length - verified;
  const tags = [];
  if (d.createdAt) tags.push('<span class="tag">Generated ' + escapeHtml(fmtDateTime(d.createdAt)) + '</span>');
  if (citations.length) tags.push('<span class="tag">' + verified + ' verified</span><span class="tag">' + review + ' review</span>');
  if ((d.blocked || []).length) tags.push('<span class="tag tag--plan">' + d.blocked.length + ' unverified citation' + (d.blocked.length === 1 ? '' : 's') + ' removed by audit</span>');
  if (Number(d.redactions) > 0) tags.push('<span class="tag">' + Number(d.redactions) + ' detail' + (Number(d.redactions) === 1 ? '' : 's') + ' redacted before AI</span>');
  if (!citations.length) tags.push('<span class="tag tag--plan">No verified authority cited</span>');
  els.draftMeta.innerHTML = tags.join('');
  const warn = (state.draft.warn && state.draft.warn.id === d.id) ? state.draft.warn.text : ((d.uncited && !citations.length) ? 'No verified authority was cited in this draft. Verify every legal proposition at source before use.' : '');
  if (warn) { els.draftWarning.hidden = false; els.draftWarning.textContent = warn; } else { els.draftWarning.hidden = true; els.draftWarning.textContent = ''; }
  els.draftOutput.innerHTML = renderMarkdown(d.content || '');
  enhanceCitations(els.draftOutput, citations, els.draftSource);
  const foot = document.createElement('p');
  foot.className = 'brief-footnote';
  foot.textContent = 'First draft generated by Prep for practitioner review — not legal advice. Complete every [INSERT: …] placeholder and verify every authority and fact before use or filing.';
  els.draftOutput.appendChild(foot);
}

async function loadDraftsForSelectedMatter() {
  const id = els.draftMatter.value;
  state.draft.matterId = id || '';
  if (!id) { state.draft.current = null; state.draft.drafts = []; renderDraftHistory(); showDraftEmpty('No matters yet. Onboard a client first, then come back to draft.'); return; }
  showDraftEmpty('Loading saved drafts…');
  let data;
  try {
    data = await api('/matter?id=' + encodeURIComponent(id));
  } catch (err) {
    if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    throw err;
  }
  state.draft.loadedFor = id;
  state.draft.drafts = (data.drafts || []).map((d) => ({ ...d, matterId: id }));
  const stillThere = state.draft.current && state.draft.current.matterId === id && state.draft.drafts.some((d) => d.id === state.draft.current.id);
  if (!stillThere) {
    state.draft.current = state.draft.drafts[0] || null;
    state.draft.warn = null;
  }
  updateUsage(data.usage);
  renderDraftHistory();
  if (state.draft.current) renderDraftCurrent(); else showDraftEmpty('No drafts for this matter yet. Choose a document type and select Generate draft.');
}

async function initDraftTab() {
  if (!isAuthed()) return;
  closeSource();
  try {
    await ensureClients(true);
    populateDraftTemplates();
    populateDraftMatters();
    updateDraftTemplateDesc();
    if (els.draftMatter.value) await loadDraftsForSelectedMatter();
    else { renderDraftHistory(); showDraftEmpty('No matters yet. Onboard a client first, then come back to draft.'); }
  } catch (err) { handleApiError(err); }
}

async function generateDraft() {
  if (state.draft.busy) return;
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  const matterId = els.draftMatter.value;
  const templateId = els.draftTemplate.value;
  if (!matterId) { toast('Onboard a client and matter first.'); return; }
  if (!templateId) { toast('Choose a document type.'); return; }
  const dm = draftMatterList().find((x) => x.id === matterId);
  if (dm && dm.track === 'selfhelp' && RESERVED_DRAFT_TEMPLATES.includes(templateId)) {
    toast('Court pleadings are reserved legal work (Legal Practice Act s 33). Open your Self-Help path and use Attorney handover instead.');
    return;
  }
  state.draft.busy = true;
  state.draft.matterId = matterId;
  state.draft.templateId = templateId;
  state.draft.loadedFor = matterId;
  els.draftGenerate.disabled = true;
  els.draftGenerate.textContent = 'Drafting…';
  els.draftNote.textContent = 'Retrieving verified sources, drafting with AI (done offshore) and auditing citations — this can take 20–40 seconds…';
  try {
    const data = await api('/draft', { method: 'POST', body: { matterId, templateId, instructions: (els.draftInstructions.value || '').trim() } });
    const draft = { ...(data.draft || {}), matterId };
    state.draft.current = draft;
    state.draft.warn = data.warning ? { id: draft.id, text: data.warning } : null;
    state.draft.drafts = [draft, ...(state.draft.drafts || []).filter((d) => d.id !== draft.id)].slice(0, 10);
    updateUsage(data.usage);
    renderDraftHistory();
    renderDraftCurrent();
    closeSource();
    toast(data.warning ? 'Draft ready — see the verification note.' : 'Draft ready for practitioner review.');
    if (els.draftOutputWrap && !els.draftOutputWrap.hidden) els.draftOutputWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    els.draftNote.textContent = err.message || 'The draft could not be generated. Please try again.';
    toast(err.message || 'The draft could not be generated.');
  } finally {
    state.draft.busy = false;
    if (els.draftMatter.value) els.draftGenerate.disabled = false;
    els.draftGenerate.innerHTML = DRAFT_GENERATE_HTML;
    if (els.draftNote.textContent.indexOf('Retrieving verified') === 0) els.draftNote.textContent = DRAFT_NOTE_DEFAULT;
  }
}

function updateDraftExportConfirm() {
  els.draftExportConfirm.disabled = !(els.dsign1.checked && els.dsign2.checked && els.dsign3.checked);
}

function openDraftExportModal() {
  if (!state.draft.current) return;
  els.dsign1.checked = false; els.dsign2.checked = false; els.dsign3.checked = false;
  els.draftExportConfirm.disabled = true;
  els.draftExportModal.hidden = false;
  els.dsign1.focus({ preventScroll: true });
}

async function exportDraftDoc() {
  const draft = state.draft.current;
  if (!draft) return;
  if (!(els.dsign1.checked && els.dsign2.checked && els.dsign3.checked)) return;
  const practitioner = (els.dsignName.value || '').trim() || 'Not stated';
  const timestamp = new Date().toISOString();
  const hash = await sha256HexClient(JSON.stringify({ templateId: draft.templateId, content: draft.content, citations: draft.citations || [] }));
  const bodyHtml = renderMarkdown(stripMarkers(draft.content || ''));
  const citations = draft.citations || [];
  const authorities = citations.length
    ? citations.map((c) => '<li><strong>' + escapeHtml(c.kind || 'Authority') + ':</strong> ' + escapeHtml(c.title || '') + (c.neutralCitation ? ' — ' + escapeHtml(c.neutralCitation) : '') + ' <em>(' + escapeHtml(c.status || 'review') + ')</em>' + (c.publicUrl ? ' — <a href="' + escapeAttr(safeUrl(c.publicUrl)) + '">' + escapeHtml(safeUrl(c.publicUrl)) + '</a>' : '') + '</li>').join('')
    : '<li>No verified authorities were cited in this draft.</li>';
  const doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + escapeHtml(draft.templateTitle || 'Draft') + '</title>'
    + '<style>body{font-family:Calibri,Arial,sans-serif;color:#141824;font-size:11.5pt;line-height:1.55} h1{font-size:16pt} h2{font-size:13pt;margin-top:16pt} h3{font-size:12pt} blockquote{border-left:3px solid #5746e3;margin-left:0;padding-left:10pt;color:#596175} table{border-collapse:collapse} th,td{border:1px solid #c8ccd8;padding:5pt;text-align:left} .record{margin-top:22pt;border-top:1px solid #c8ccd8;padding-top:10pt;font-size:10pt;color:#3a4154} code{font-family:Consolas,monospace;font-size:10pt}</style></head><body>'
    + bodyHtml
    + '<div class="record"><h2>Authorities relied on (from the automated citation audit)</h2><ul>' + authorities + '</ul>'
    + '<h2>Practitioner sign-off record</h2>'
    + '<p>The signatory confirmed before export that: (1) the full draft and every fact, date, amount, party name and placeholder were checked; (2) every cited authority and legal proposition was verified against the primary source and current legislation; (3) the signatory understands this is a first draft generated with AI assistance and remains professionally responsible for it.</p>'
    + '<p><strong>Practitioner:</strong> ' + escapeHtml(practitioner) + ' &nbsp;·&nbsp; <strong>Exported:</strong> ' + escapeHtml(timestamp) + '</p>'
    + '<p><strong>SHA-256 of draft + citations:</strong> ' + escapeHtml(hash) + '</p>'
    + '<p>Prep is a preparation and drafting aid, not a law firm. Placeholders must be completed and all authorities verified before filing or sending.</p></div>'
    + '</body></html>';
  const blob = new Blob(['\ufeff', doc], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = timestamp.replace(/[:T]/g, '-').slice(0, 16);
  a.href = url;
  a.download = 'prep-draft-' + (draft.templateId || 'draft') + '-' + stamp + '.doc';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  hideDraftExportModal();
  toast('Signed draft downloaded as a Word-compatible .doc');
}

/* --------------------------------------------------------------------------
   Filing guide (South Africa) — fixed procedural content + indicative map
   -------------------------------------------------------------------------- */
function populateFilingForums() {
  const sel = els.filingForum;
  if (!sel) return;
  const prev = state.filing.forum || sel.value || '';
  sel.innerHTML = '';
  const o0 = document.createElement('option');
  o0.value = ''; o0.textContent = 'Choose a forum (or leave blank for help choosing)';
  sel.appendChild(o0);
  FILING_FORUMS.forEach((f) => { const o = document.createElement('option'); o.value = f; o.textContent = f; sel.appendChild(o); });
  sel.value = FILING_FORUMS.includes(prev) ? prev : '';
  state.filing.forum = sel.value;
}

function populateFilingMatters() {
  const sel = els.filingMatter;
  if (!sel) return;
  const list = draftMatterList();
  sel.innerHTML = '';
  if (!list.length) {
    const o = document.createElement('option');
    o.value = ''; o.textContent = 'No matters yet — choose a forum below';
    sel.appendChild(o);
    return;
  }
  list.forEach((m) => {
    const o = document.createElement('option');
    o.value = m.id; o.textContent = (m.clientName ? m.clientName + ' — ' : '') + m.title;
    sel.appendChild(o);
  });
  const wanted = [state.filing.matterId, state.ws.activeMatterId].find((id) => id && list.some((m) => m.id === id)) || list[0].id;
  sel.value = wanted;
  state.filing.matterId = wanted;
}

function syncFilingForumFromMatter(force = false) {
  const list = draftMatterList();
  const m = list.find((x) => x.id === els.filingMatter.value);
  let matched = '';
  if (m && m.forum) {
    const f = String(m.forum).trim().toLowerCase();
    matched = FILING_FORUMS.find((x) => x.toLowerCase() === f) || '';
  }
  if (matched) { els.filingForum.value = matched; state.filing.forum = matched; }
  else if (force) { els.filingForum.value = ''; state.filing.forum = ''; }
}

function renderFilingChooser() {
  els.filingOutput.hidden = false;
  els.filingOutput.innerHTML = `
    <div class="filing-summary"><h2>Which forum should I use?</h2><p>Select the forum above if you know it, or use this quick South African chooser. Once a forum is selected, the steps, required documents and map will appear here.</p></div>
    <div class="filing-card"><h3>Quick chooser</h3><ul class="filing-chooser">${FORUM_CHOOSER.map((x) => `<li><strong>${escapeHtml(x.situation)}</strong><span>Likely forum: ${escapeHtml(x.forum)}. ${escapeHtml(x.note)}</span></li>`).join('')}</ul></div>
    <div class="filing-banner">${escapeHtml(FILING_DISCLAIMER)}</div>`;
}

function renderFilingOutput() {
  const forum = els.filingForum.value;
  state.filing.forum = forum;
  state.filing.city = (els.filingCity.value || '').trim();
  state.filing.matterId = els.filingMatter ? els.filingMatter.value : '';
  if (!forum || !FILING_GUIDES[forum]) { state.filing.mapToken++; renderFilingChooser(); return; }
  const guide = FILING_GUIDES[forum];
  els.filingOutput.hidden = false;
  els.filingOutput.innerHTML = `
    <div class="filing-summary"><h2>${escapeHtml(guide.label)}</h2><p>${escapeHtml(guide.summary)}</p></div>
    <div class="filing-banner">${escapeHtml(FILING_DISCLAIMER)}</div>
    <div class="filing-card"><h3>Step-by-step in South Africa</h3><ol class="filing-steps">${guide.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol></div>
    <div class="filing-grid">
      <div class="filing-card"><h3>Documents usually required</h3><ul class="filing-list filing-list--docs">${guide.documents.map((d) => `<li><span>${escapeHtml(d)}</span></li>`).join('')}</ul><p class="filing-map-note">Already have some of these? Attach them in the Chat tab with the paperclip — Prep will then reference them in its answers as D-chips. Missing documents are also listed by Prep under "Documents to share next".</p></div>
      <div class="filing-card"><h3>What to expect</h3><ul class="filing-list">${guide.expect.map((e) => `<li><svg class="icon"><use href="#i-check"></use></svg><span>${escapeHtml(e)}</span></li>`).join('')}</ul>
        <div class="filing-links">${guide.links.map((l) => `<a class="pill-btn pill-btn--sm" href="${escapeAttr(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} <svg class="icon"><use href="#i-external"></use></svg></a>`).join('')}</div>
      </div>
    </div>
    <div class="filing-card"><h3>Where to file — map &amp; directions</h3><div id="filing-map-area"></div></div>`;
  loadFilingMap(guide, state.filing.city);
}

async function loadFilingMap(guide, city) {
  const token = ++state.filing.mapToken;
  const findArea = () => document.getElementById('filing-map-area');
  let area = findArea();
  if (!area) return;
  if (!city) {
    area.innerHTML = '<div class="filing-map-frame"><div class="filing-map-placeholder">Enter a town or city above (for example Johannesburg) and select "Show filing guide &amp; map" to see an indicative map and directions.</div></div>';
    return;
  }
  const venueQuery = guide.mapQuery.replace('{city}', city);
  area.innerHTML = '<div class="filing-map-frame"><div class="filing-map-placeholder"><span class="spinner"></span>&nbsp; Looking up ' + escapeHtml(city) + '…</div></div>';
  let geo = null;
  let usedQuery = venueQuery;
  let fallback = false;
  try { geo = await api('/geo?q=' + encodeURIComponent(venueQuery)); } catch (err) { if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; } }
  if ((!geo || !geo.ok) && token === state.filing.mapToken) {
    fallback = true;
    usedQuery = city + ', South Africa';
    try { geo = await api('/geo?q=' + encodeURIComponent(usedQuery)); } catch (err) { if (err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; } }
  }
  if (token !== state.filing.mapToken) return;
  area = findArea();
  if (!area) return;
  const lat = geo && geo.ok ? Number(geo.lat) : NaN;
  const lon = geo && geo.ok ? Number(geo.lon) : NaN;
  let mapHtml = '';
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    const dLon = 0.02;
    const dLat = 0.014;
    const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map((n) => n.toFixed(5)).join('%2C');
    const src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + lat.toFixed(5) + '%2C' + lon.toFixed(5);
    const note = fallback
      ? 'Indicative map centred on ' + city + ' — a specific ' + guide.mapLabel + ' could not be pinpointed automatically. '
      : 'Indicative map for "' + (geo.query || usedQuery) + '"' + (geo.display ? ' — ' + geo.display : '') + '. ';
    mapHtml = '<div class="filing-map-frame"><iframe title="Map for ' + escapeAttr(venueQuery) + '" src="' + escapeAttr(src) + '" referrerpolicy="no-referrer"></iframe><div class="filing-map-loading" id="filing-map-loading"><span class="spinner"></span> Loading map…</div></div>'
      + '<p class="filing-map-note">' + escapeHtml(note) + 'Maps are indicative only: confirm the exact office, street address, room and operating hours with the institution before you travel.</p>';
  } else {
    mapHtml = '<div class="filing-map-frame"><div class="filing-map-placeholder">No map location could be found for "' + escapeHtml(city) + '". Use the Google Maps search link below or check the official office list.</div></div>';
  }
  const googleUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venueQuery);
  const osmUrl = 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(fallback ? city + ', South Africa' : usedQuery);
  area.innerHTML = mapHtml
    + '<div class="filing-map-actions"><a class="pill-btn pill-btn--primary pill-btn--sm" href="' + escapeAttr(googleUrl) + '" target="_blank" rel="noopener noreferrer">Search "' + escapeHtml(venueQuery) + '" on Google Maps <svg class="icon"><use href="#i-external"></use></svg></a>'
    + '<a class="pill-btn pill-btn--sm" href="' + escapeAttr(osmUrl) + '" target="_blank" rel="noopener noreferrer">Open in OpenStreetMap</a></div>'
    + '<p class="filing-map-note">The map lookup sends only the town/venue search text — no client data leaves Prep for the map. Map data © OpenStreetMap contributors.</p>';
  const frame = area.querySelector('iframe');
  const loading = area.querySelector('#filing-map-loading');
  if (frame && loading) {
    const hideLoader = () => { if (loading.isConnected) loading.remove(); };
    frame.addEventListener('load', hideLoader);
    setTimeout(hideLoader, 9000);
  }
}

async function initFilingTab() {
  if (!isAuthed()) return;
  try {
    await ensureClients(true);
    populateFilingForums();
    populateFilingMatters();
    syncFilingForumFromMatter();
    els.filingCity.value = state.filing.city || '';
    renderFilingOutput();
  } catch (err) { handleApiError(err); }
}

/* --------------------------------------------------------------------------
   Events
   -------------------------------------------------------------------------- */
function bindEvents() {
  // Theme
  els.themeToggles.forEach((b) => b.addEventListener('click', toggleTheme));

  // Onboarding — AI-guided welcome for the public; the 2-step survey is only for legal practices
  $$('[data-next-slide]').forEach((b) => b.addEventListener('click', () => {
    const n = Number(b.dataset.nextSlide);
    if (n === 3) setPinIntent('intake');
    showSlide(n);
  }));
  els.prev.addEventListener('click', () => showSlide(state.carousel.slide - 1));
  els.next.addEventListener('click', () => showSlide(state.carousel.slide + 1));
  $$('[data-group][data-value]').forEach((card) => card.addEventListener('click', () => selectOption(card.dataset.group, card.dataset.value)));
  if (els.gateGuideForm) els.gateGuideForm.addEventListener('submit', (e) => {
    e.preventDefault();
    submitGateGuide(els.gateGuideInput.value);
  });
  if (els.gateGuideInput) els.gateGuideInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submitGateGuide(els.gateGuideInput.value); }
  });
  $$('.gate-example').forEach((b) => b.addEventListener('click', () => {
    if (els.gateGuideInput) els.gateGuideInput.value = b.dataset.example || '';
    submitGateGuide(b.dataset.example || '');
  }));
  if (els.gatePractice) els.gatePractice.addEventListener('click', () => { selectOption('clientType', 'Sole practitioner'); showSlide(1); });
  if (els.backToGuide) els.backToGuide.addEventListener('click', () => { selectOption('clientType', 'Self-help (no lawyer)'); showSlide(0); });
  if (els.unlockChange) els.unlockChange.addEventListener('click', () => { showSlide(state.pinIntent === 'guide' ? 0 : 1); });
  $$('.guide-example').forEach((b) => b.addEventListener('click', () => sendGuideMessage(b.dataset.example || '')));
  if (els.guideThread) els.guideThread.addEventListener('click', (e) => {
    const openBtn = e.target.closest('[data-guide-open]');
    if (openBtn) { openGuidedPath(openBtn.dataset.pack, openBtn.dataset.path); return; }
    const helpBtn = e.target.closest('[data-guide-help]');
    if (helpBtn) openHelpModal();
  });
  if (els.guideWhyLink) els.guideWhyLink.addEventListener('click', openWhyModal);
  if (els.guidePricingLink) els.guidePricingLink.addEventListener('click', openPricingModal);
  if (els.emptyViewClientsP) els.emptyViewClientsP.addEventListener('click', () => switchTab('clients'));
  els.skip.addEventListener('click', skipToWorkspace);
  if (els.welcomeOpen) els.welcomeOpen.addEventListener('click', skipToWorkspace);
  // Swipe left / right on touch screens (buttons and inputs still work normally).
  let swipeStart = null;
  els.carouselTrack.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) { swipeStart = null; return; }
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select')) { swipeStart = null; return; }
    swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  els.carouselTrack.addEventListener('touchend', (e) => {
    if (!swipeStart || !e.changedTouches || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - swipeStart.x;
    const dy = e.changedTouches[0].clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    showSlide(state.carousel.slide + (dx < 0 ? 1 : -1));
  }, { passive: true });
  if (els.brandHome) els.brandHome.addEventListener('click', (e) => { e.preventDefault(); showView('onboarding'); showSlide(0, { user: false }); });
  els.startOnboardingBtn.addEventListener('click', () => openIntake({ fresh: true }));
  els.openWorkspaceBtn.addEventListener('click', () => goWorkspace('chat'));
  els.pinForm.addEventListener('submit', submitPin);
  els.pinInput.addEventListener('input', () => {
    const digits = els.pinInput.value.replace(/\D+/g, '').slice(0, 10);
    if (els.pinInput.value !== digits) els.pinInput.value = digits;
    els.pinError.hidden = true;
  });
  els.pinWorkspaceBtn.addEventListener('click', () => {
    setPinIntent(state.pinIntent === 'workspace' || state.pinIntent === 'guide' ? 'intake' : 'workspace');
    els.pinInput.focus({ preventScroll: true });
  });

  // Intake wizard
  if (els.intakeHome) els.intakeHome.addEventListener('click', (e) => { e.preventDefault(); showView('onboarding'); showSlide(0, { user: false }); });
  els.intakeExit.addEventListener('click', () => goWorkspace('chat'));
  $('#intake-back-carousel').addEventListener('click', () => { showView('onboarding'); showSlide(3); });
  $('#intake-next-1').addEventListener('click', () => { if (validateStep1()) showIntakeStep(2); });
  $('#intake-back-1').addEventListener('click', () => showIntakeStep(1));
  $('#intake-next-2').addEventListener('click', () => { if (validateStep2()) showIntakeStep(3); });
  $('#intake-back-2').addEventListener('click', () => showIntakeStep(2));
  $('#intake-submit').addEventListener('click', submitOnboarding);
  els.intakeFiles.addEventListener('change', (e) => { handleIntakeFileList(e.target.files); });
  els.intakeDrop.addEventListener('click', () => els.intakeFiles.click());
  els.intakeDrop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.intakeFiles.click(); } });
  els.intakeDrop.addEventListener('dragover', (e) => { e.preventDefault(); els.intakeDrop.classList.add('is-dragover'); });
  els.intakeDrop.addEventListener('dragleave', () => els.intakeDrop.classList.remove('is-dragover'));
  els.intakeDrop.addEventListener('drop', (e) => {
    e.preventDefault(); els.intakeDrop.classList.remove('is-dragover');
    if (e.dataTransfer && e.dataTransfer.files) handleIntakeFileList(e.dataTransfer.files);
  });
  $('#doc-add-paste').addEventListener('click', () => {
    const text = (els.docPaste.value || '').trim();
    if (text.length < 20) { toast('Paste at least a sentence to add it as a document.'); els.docPaste.focus(); return; }
    try {
      addIntakeDocument('Pasted notes ' + (state.intake.docs.length + 1), text);
      els.docPaste.value = '';
    } catch (err) { toast(err.message || 'Could not add that text.'); }
  });
  els.prepError.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-prep-action]');
    if (!btn) return;
    if (btn.dataset.prepAction === 'retry') submitOnboarding();
    else showIntakeStep(3);
  });
  $('#prep-open-chat').addEventListener('click', () => {
    const matterId = (state.intake.result && state.intake.result.matter && state.intake.result.matter.id) || state.ws.activeMatterId;
    const pending = state.ws.pendingSelfHelp;
    if (pending) {
      state.ws.pendingSelfHelp = null;
      state.selfhelp.matterId = pending.matterId || matterId || '';
      state.selfhelp.packId = pending.packId || '';
      state.selfhelp.saved = null;
      state.selfhelp.matterData = null;
      state.selfhelp.autoMatches = {};
      goWorkspace('selfhelp');
      return;
    }
    goWorkspace('chat').then(() => { if (matterId) openMatter(matterId); });
  });
  $('#prep-view-clients').addEventListener('click', () => goWorkspace('clients'));

  // Workspace tabs and topbar
  els.tabButtons.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  els.newClientBtn.addEventListener('click', () => {
    // Public users start a fresh AI-guided chat; legal practices open the onboarding intake.
    if (isSelfHelpSelected()) { startNewGuide(); return; }
    openIntake({ fresh: true });
  });
  els.lockBtn.addEventListener('click', () => { lockApp(); toast('Locked'); });
  if (els.usagePill) { /* non-interactive */ }

  // Self-Help tab
  if (els.selfhelpMatter) els.selfhelpMatter.addEventListener('change', onSelfHelpMatterChange);
  if (els.selfhelpCity) els.selfhelpCity.addEventListener('input', () => { state.selfhelp.city = (els.selfhelpCity.value || '').trim(); });
  if (els.selfhelpCity) els.selfhelpCity.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); loadSelfHelpMap(); } });
  if (els.selfhelpPackCards) els.selfhelpPackCards.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sh-pack]');
    if (btn) selectSelfHelpPack(btn.dataset.shPack);
  });
  if (els.selfhelpOutput) {
    els.selfhelpOutput.addEventListener('input', (e) => {
      const el = e.target.closest('[data-sh-field]');
      if (!el || !state.selfhelp.saved) return;
      state.selfhelp.saved.fields[el.dataset.shField] = el.value;
      updateSelfHelpDocPreviews();
      scheduleSelfHelpSave();
    });
    els.selfhelpOutput.addEventListener('change', (e) => {
      const saved = state.selfhelp.saved;
      if (!saved) return;
      const req = e.target.closest('[data-sh-req]');
      if (req) {
        const key = 'req-' + req.dataset.shReq;
        if (req.checked) saved.checks[key] = 'yes'; else delete saved.checks[key];
        renderSelfHelpReadiness();
        scheduleSelfHelpSave();
        return;
      }
      const docChk = e.target.closest('[data-sh-doc-check]');
      if (docChk) {
        saved.docs[docChk.dataset.shDocCheck] = docChk.checked ? 'yes' : 'no';
        renderSelfHelpReadiness();
        scheduleSelfHelpSave();
      }
    });
    els.selfhelpOutput.addEventListener('click', (e) => {
      const pathBtn = e.target.closest('[data-sh-path]');
      if (pathBtn) { selectSelfHelpPath(pathBtn.dataset.shPath); return; }
      const act = e.target.closest('[data-sh-action]');
      if (!act) return;
      const a = act.dataset.shAction;
      if (a === 'sign') openSignModal();
      else if (a === 'export') exportSelfHelpPack();
      else if (a === 'handover') exportLawyerHandover();
      else if (a === 'referral') openReferralModal();
      else if (a === 'lawyer' || a === 'help') openHelpModal();
      else if (a === 'map') loadSelfHelpMap();
    });
  }
  if (els.selfhelpFindHelp) els.selfhelpFindHelp.addEventListener('click', openHelpModal);
  const shAskPrep = $('#selfhelp-ask-prep');
  if (shAskPrep) shAskPrep.addEventListener('click', () => { enterGuide(''); });
  const shTools = $('#selfhelp-tools');
  if (shTools) {
    shTools.addEventListener('click', (e) => { if (e.target.closest('.sh-tools-item')) shTools.open = false; });
    document.addEventListener('click', (e) => { if (shTools.open && !shTools.contains(e.target)) shTools.open = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && shTools.open) shTools.open = false; });
  }
  if (els.selfhelpWhy) els.selfhelpWhy.addEventListener('click', openWhyModal);
  if (els.selfhelpPricing) els.selfhelpPricing.addEventListener('click', openPricingModal);
  if (els.welcomeWhy) els.welcomeWhy.addEventListener('click', openWhyModal);
  if (els.welcomePricing) els.welcomePricing.addEventListener('click', openPricingModal);
  if (els.whyClose) els.whyClose.addEventListener('click', closeWhyModal);
  if (els.whyDone) els.whyDone.addEventListener('click', closeWhyModal);
  if (els.whyModal) els.whyModal.addEventListener('click', (e) => { if (e.target === els.whyModal) closeWhyModal(); });
  if (els.whyPricing) els.whyPricing.addEventListener('click', () => { closeWhyModal(); openPricingModal(); });
  if (els.pricingClose) els.pricingClose.addEventListener('click', closePricingModal);
  if (els.pricingDone) els.pricingDone.addEventListener('click', () => { closePricingModal(); closeWhyModal(); });
  if (els.pricingModal) els.pricingModal.addEventListener('click', (e) => { if (e.target === els.pricingModal) closePricingModal(); });
  if (els.pricingWhy) els.pricingWhy.addEventListener('click', () => { closePricingModal(); openWhyModal(); });
  if (els.referralClose) els.referralClose.addEventListener('click', closeReferralModal);
  if (els.referralCancel) els.referralCancel.addEventListener('click', closeReferralModal);
  if (els.referralModal) els.referralModal.addEventListener('click', (e) => { if (e.target === els.referralModal) closeReferralModal(); });
  if (els.referralConsent) els.referralConsent.addEventListener('change', updateReferralSend);
  if (els.referralSend) els.referralSend.addEventListener('click', sendReferralRequest);
  // Chronology & deadlines + Contract shield tools
  if (els.selfhelpDates) els.selfhelpDates.addEventListener('click', openDatesModal);
  if (els.selfhelpShield) els.selfhelpShield.addEventListener('click', openShieldModal);
  if (els.datesClose) els.datesClose.addEventListener('click', closeDatesModal);
  if (els.datesDone) els.datesDone.addEventListener('click', closeDatesModal);
  if (els.datesModal) els.datesModal.addEventListener('click', (e) => { if (e.target === els.datesModal) closeDatesModal(); });
  if (els.dlCalc) els.dlCalc.addEventListener('click', calcDeadline);
  if (els.dlType) els.dlType.addEventListener('change', () => { if (els.dlResult && !els.dlResult.hidden) calcDeadline(); });
  if (els.chronoBuild) els.chronoBuild.addEventListener('click', buildChronologyFromInput);
  if (els.chronoFile) els.chronoFile.addEventListener('change', (e) => { loadChronologyFile(e.target.files && e.target.files[0]); });
  if (els.chronoDownload) els.chronoDownload.addEventListener('click', downloadChronologyDoc);
  if (els.chronoClear) els.chronoClear.addEventListener('click', () => {
    if (els.chronoInput) els.chronoInput.value = '';
    if (state.selfhelp.saved && (state.selfhelp.saved.chronology || []).length) {
      state.selfhelp.saved.chronology = [];
      renderChronologyResult();
      scheduleSelfHelpSave();
      toast('Chronology cleared.');
    } else if (els.chronoResult) { els.chronoResult.hidden = true; }
  });
  if (els.shieldClose) els.shieldClose.addEventListener('click', closeShieldModal);
  if (els.shieldDone) els.shieldDone.addEventListener('click', closeShieldModal);
  if (els.shieldModal) els.shieldModal.addEventListener('click', (e) => { if (e.target === els.shieldModal) closeShieldModal(); });
  if (els.shieldRun) els.shieldRun.addEventListener('click', runShieldCheck);
  if (els.helpClose) els.helpClose.addEventListener('click', closeHelpModal);
  if (els.helpDone) els.helpDone.addEventListener('click', closeHelpModal);
  if (els.helpModal) els.helpModal.addEventListener('click', (e) => { if (e.target === els.helpModal) closeHelpModal(); });
  if (els.signClose) els.signClose.addEventListener('click', closeSignModal);
  if (els.signCancel) els.signCancel.addEventListener('click', closeSignModal);
  if (els.signClear) els.signClear.addEventListener('click', clearSignPad);
  if (els.signApply) els.signApply.addEventListener('click', applySelfHelpSignature);
  if (els.signModal) els.signModal.addEventListener('click', (e) => { if (e.target === els.signModal) closeSignModal(); });

  // Chat: attach additional shared documents to the matter (paperclip or drag-and-drop onto the composer)
  els.attachBtn.addEventListener('click', () => els.chatAttach.click());
  els.chatAttach.addEventListener('change', (e) => { handleChatAttachment(e.target.files); });
  if (els.composerWrap) {
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    els.composerWrap.addEventListener('dragover', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      els.composerWrap.classList.add('is-dragover');
    });
    els.composerWrap.addEventListener('dragleave', (e) => {
      if (e.relatedTarget && els.composerWrap.contains(e.relatedTarget)) return;
      els.composerWrap.classList.remove('is-dragover');
    });
    els.composerWrap.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      els.composerWrap.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files) handleChatAttachment(e.dataTransfer.files);
    });
  }

  // The Vault tab
  if (els.vaultClient) els.vaultClient.addEventListener('change', () => {
    const id = els.vaultClient.value;
    if (!id || id === state.vault.clientId) return;
    state.vault.folderFilter = '';
    state.vault.datasetFilter = '';
    state.vault.search = '';
    if (els.vaultSearch) els.vaultSearch.value = '';
    loadVault(id);
  });
  if (els.vaultDataset) els.vaultDataset.addEventListener('change', () => { state.vault.datasetFilter = els.vaultDataset.value || ''; renderVault(); });
  if (els.vaultSearch) els.vaultSearch.addEventListener('input', () => { state.vault.search = els.vaultSearch.value || ''; renderVault(); });
  if (els.vaultNewFolder) els.vaultNewFolder.addEventListener('click', vaultCreateFolder);
  if (els.vaultFolders) els.vaultFolders.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-folder]');
    if (!chip) return;
    state.vault.folderFilter = chip.dataset.folder || '';
    renderVault();
  });
  if (els.vaultFiles) els.vaultFiles.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-vault-action]');
    if (!btn) return;
    vaultFileAction(btn.dataset.vaultAction, btn.dataset.id);
  });
  if (els.vaultUploadOpen) els.vaultUploadOpen.addEventListener('click', () => { openVaultUploadModal(); });
  if (els.vaultUploadClose) els.vaultUploadClose.addEventListener('click', closeVaultUploadModal);
  if (els.vaultUploadCancel) els.vaultUploadCancel.addEventListener('click', closeVaultUploadModal);
  if (els.vaultUploadModal) els.vaultUploadModal.addEventListener('click', (e) => { if (e.target === els.vaultUploadModal) closeVaultUploadModal(); });
  if (els.vaultUploadConfirm) els.vaultUploadConfirm.addEventListener('click', submitVaultUpload);
  if (els.vaultUploadFolder) els.vaultUploadFolder.addEventListener('change', () => {
    els.vaultNewFolderField.hidden = els.vaultUploadFolder.value !== '__new__';
    if (!els.vaultNewFolderField.hidden) els.vaultNewFolderName.focus();
  });
  if (els.vaultUploadDataset) els.vaultUploadDataset.addEventListener('change', () => {
    els.vaultNewDatasetField.hidden = els.vaultUploadDataset.value !== '__new__';
    if (!els.vaultNewDatasetField.hidden) els.vaultNewDatasetName.focus();
  });
  if (els.vaultUploadFiles) els.vaultUploadFiles.addEventListener('change', (e) => { handleVaultUploadFiles(e.target.files); });
  if (els.vaultUploadDrop) {
    els.vaultUploadDrop.addEventListener('click', () => els.vaultUploadFiles.click());
    els.vaultUploadDrop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.vaultUploadFiles.click(); } });
    els.vaultUploadDrop.addEventListener('dragover', (e) => { e.preventDefault(); els.vaultUploadDrop.classList.add('is-dragover'); });
    els.vaultUploadDrop.addEventListener('dragleave', () => els.vaultUploadDrop.classList.remove('is-dragover'));
    els.vaultUploadDrop.addEventListener('drop', (e) => {
      e.preventDefault();
      els.vaultUploadDrop.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files) handleVaultUploadFiles(e.dataTransfer.files);
    });
  }
  if (els.vaultUploadAddPaste) els.vaultUploadAddPaste.addEventListener('click', () => {
    const text = (els.vaultUploadPaste.value || '').trim();
    if (text.length < 20) { toast('Paste at least a sentence to save it in the Vault.'); els.vaultUploadPaste.focus(); return; }
    try {
      addVaultUploadDoc('Pasted notes ' + (state.vault.uploadDocs.length + 1), text);
      els.vaultUploadPaste.value = '';
      els.vaultUploadError.hidden = true;
      renderVaultUploadDocs();
    } catch (err) { showVaultUploadError(err.message || 'Could not add that text.'); }
  });

  // Filing guide
  els.filingMatter.addEventListener('change', () => { state.filing.matterId = els.filingMatter.value; state.filing.forum = ''; syncFilingForumFromMatter(true); renderFilingOutput(); });
  els.filingForum.addEventListener('change', () => { renderFilingOutput(); });
  els.filingBuild.addEventListener('click', () => { state.filing.city = (els.filingCity.value || '').trim(); renderFilingOutput(); });
  els.filingCity.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); state.filing.city = (els.filingCity.value || '').trim(); renderFilingOutput(); }
  });

  // Chat empty actions
  $('#empty-new-client').addEventListener('click', () => openIntake({ fresh: true }));
  $('#empty-view-clients').addEventListener('click', () => switchTab('clients'));

  // Clients list (delegation)
  els.clientsList.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;
    if (action === 'open-matter') { openMatter(id); }
    else if (action === 'open-selfhelp') {
      // Jump straight to this person's Self-Help path (pack remembered on the matter).
      state.selfhelp.matterId = id;
      state.selfhelp.packId = '';
      state.selfhelp.saved = null;
      state.selfhelp.matterData = null;
      state.selfhelp.autoMatches = {};
      state.ws.activeMatterId = id;
      goWorkspace('selfhelp');
    }
    else if (action === 'delete-matter') {
      const title = btn.dataset.title || 'this matter';
      if (!confirm('Delete "' + title + '" and its documents, brief and messages? This cannot be undone.')) return;
      try {
        await api('/matter/delete', { method: 'POST', body: { matterId: id } });
        if (state.ws.activeMatterId === id) clearChatState();
        state.ws.clientsLoaded = false;
        await ensureClients(true);
        renderClients();
        toast('Matter deleted.');
      } catch (err) { handleApiError(err); }
    }
  });
  const clientsNewBtn = $('#clients-new-btn');
  if (clientsNewBtn) clientsNewBtn.addEventListener('click', () => openIntake({ fresh: true }));

  // Drafting studio
  els.draftMatter.addEventListener('change', () => { state.draft.matterId = els.draftMatter.value; state.draft.current = null; loadDraftsForSelectedMatter().catch(handleApiError); });
  els.draftTemplate.addEventListener('change', updateDraftTemplateDesc);
  els.draftGenerate.addEventListener('click', generateDraft);
  els.draftHistory.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-draft-id]');
    if (!btn) return;
    const d = (state.draft.drafts || []).find((x) => x.id === btn.dataset.draftId);
    if (d) { state.draft.current = d; state.draft.warn = null; renderDraftHistory(); renderDraftCurrent(); closeSource(); }
  });
  els.draftExportBtn.addEventListener('click', openDraftExportModal);
  [els.dsign1, els.dsign2, els.dsign3].forEach((c) => c.addEventListener('change', updateDraftExportConfirm));
  els.draftExportClose.addEventListener('click', hideDraftExportModal);
  els.draftExportCancel.addEventListener('click', hideDraftExportModal);
  els.draftExportConfirm.addEventListener('click', exportDraftDoc);
  els.draftExportModal.addEventListener('click', (e) => { if (e.target === els.draftExportModal) hideDraftExportModal(); });

  // Matter bar + brief card
  els.matterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-matter-action="prepare-brief"]');
    if (btn) prepareBriefForMatter();
  });
  els.briefCard.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-brief-action="prepare"]');
    if (btn) prepareBriefForMatter();
  });

  // Chat starters
  els.starters.addEventListener('click', (e) => {
    const btn = e.target.closest('.starter');
    if (btn && btn.dataset.prompt) sendMessage(btn.dataset.prompt);
  });

  // Composer
  els.chatInput.addEventListener('input', () => { autoGrowChat(); syncSendState(); });
  els.chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!els.sendBtn.disabled) sendMessage(els.chatInput.value);
    }
  });
  els.composer.addEventListener('submit', (e) => { e.preventDefault(); sendMessage(els.chatInput.value); });
  els.stopBtn.addEventListener('click', () => { if (state.ws.controller) state.ws.controller.abort(); });

  // Brief Checker
  els.auditRun.addEventListener('click', runAudit);
  els.auditClear.addEventListener('click', () => {
    els.auditText.value = '';
    els.auditResults.hidden = true;
    els.auditResults.innerHTML = '';
    els.auditFileNote.textContent = '';
    state.audit.data = null;
    state.audit.fileName = '';
    setAuditStatus('');
    els.auditText.focus();
  });
  els.auditFile.addEventListener('change', (e) => { handleAuditFile(e.target.files && e.target.files[0]); });

  // Export modal
  [els.signoff1, els.signoff2, els.signoff3].forEach((c) => c.addEventListener('change', updateExportConfirm));
  els.exportClose.addEventListener('click', hideExportModal);
  els.exportCancel.addEventListener('click', hideExportModal);
  els.exportConfirm.addEventListener('click', exportAuditRecord);
  els.exportModal.addEventListener('click', (e) => { if (e.target === els.exportModal) hideExportModal(); });

  // Global keys
  document.addEventListener('keydown', (e) => {
    if (state.view === 'onboarding' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (!/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) {
        e.preventDefault();
        showSlide(state.carousel.slide + (e.key === 'ArrowRight' ? 1 : -1));
        return;
      }
    }
    if (e.key === 'Escape') {
      if (els.signModal && !els.signModal.hidden) closeSignModal();
      else if (els.datesModal && !els.datesModal.hidden) closeDatesModal();
      else if (els.shieldModal && !els.shieldModal.hidden) closeShieldModal();
      else if (els.referralModal && !els.referralModal.hidden) closeReferralModal();
      else if (els.whyModal && !els.whyModal.hidden) closeWhyModal();
      else if (els.pricingModal && !els.pricingModal.hidden) closePricingModal();
      else if (els.helpModal && !els.helpModal.hidden) closeHelpModal();
      else if (els.vaultUploadModal && !els.vaultUploadModal.hidden) closeVaultUploadModal();
      else if (els.draftExportModal && !els.draftExportModal.hidden) hideDraftExportModal();
      else if (!els.exportModal.hidden) hideExportModal();
      else if (state.source) closeSource();
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (state.ws.streaming || state.intake.busy) { e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('resize', () => { if (state.ws.tab === 'chat') scrollChat(); });
}

/* --------------------------------------------------------------------------
   THE VAULT — per-client encrypted storage (front end)
   Documents are encrypted on the Worker (AES-256-GCM, per-client key) before
   they reach Firebase Firestore. Only metadata (name, folder, dataset, size)
   is ever listed here; plaintext is fetched on demand for the preview pane.
   -------------------------------------------------------------------------- */
function vaultClientList() { return state.ws.clients || []; }

function vaultActiveClient() {
  const id = state.vault.clientId;
  return vaultClientList().find((c) => c.id === id) || null;
}

function fillSelect(sel, options, selected) {
  if (!sel) return;
  sel.textContent = '';
  options.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = o.value;
    opt.textContent = o.label;
    sel.appendChild(opt);
  });
  if (selected !== undefined && options.some((o) => o.value === selected)) sel.value = selected;
}

function populateVaultClientSelect() {
  const list = vaultClientList();
  const sel = els.vaultClient;
  if (!sel) return '';
  const prev = state.vault.clientId || sel.value;
  sel.textContent = '';
  list.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.id;
    const n = (c.matters || []).length;
    opt.textContent = (c.name || 'Client') + (c.firm ? ' \u2014 ' + c.firm : '') + ' \u00b7 ' + n + ' matter' + (n === 1 ? '' : 's');
    sel.appendChild(opt);
  });
  let next = '';
  if (prev && list.some((c) => c.id === prev)) next = prev;
  if (!next) {
    const activeClientId = state.ws.matter && state.ws.matter.clientId;
    if (activeClientId && list.some((c) => c.id === activeClientId)) next = activeClientId;
  }
  if (!next && list.length) next = list[0].id;
  if (next) sel.value = next;
  return next;
}

async function initVaultTab() {
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  try {
    const clients = await ensureClients(true);
    if (!clients.length) {
      state.vault.clientId = '';
      state.vault.data = null;
      populateVaultClientSelect();
      renderVault();
      return;
    }
    const next = populateVaultClientSelect();
    if (next && (next !== state.vault.clientId || !state.vault.data)) {
      state.vault.folderFilter = '';
      state.vault.datasetFilter = '';
      state.vault.search = '';
      if (els.vaultSearch) els.vaultSearch.value = '';
      await loadVault(next);
    } else {
      renderVault();
    }
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    handleApiError(err);
  }
}

async function loadVault(clientId) {
  state.vault.clientId = clientId;
  closeSource();
  els.vaultFiles.textContent = '';
  els.vaultEmpty.hidden = true;
  const loading = document.createElement('div');
  loading.className = 'vault-pane-loading';
  const sp = document.createElement('span');
  sp.className = 'spinner';
  loading.appendChild(sp);
  loading.appendChild(document.createTextNode('Opening the encrypted Vault…'));
  els.vaultFiles.appendChild(loading);
  try {
    const data = await api('/vault?clientId=' + encodeURIComponent(clientId));
    if (state.vault.clientId !== clientId) return;
    state.vault.data = data;
    renderVault();
  } catch (err) {
    if (state.vault.clientId !== clientId) return;
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    state.vault.data = null;
    renderVault();
    els.vaultEmpty.hidden = false;
    els.vaultEmpty.textContent = (err && err.message) || 'Could not open the Vault right now. Please try again.';
  }
}

function vaultFilteredFiles() {
  const d = state.vault.data;
  if (!d) return [];
  const q = (state.vault.search || '').trim().toLowerCase();
  return (d.files || []).filter((f) => {
    if (state.vault.folderFilter && (f.folder || 'General') !== state.vault.folderFilter) return false;
    if (state.vault.datasetFilter && (f.dataset || 'General') !== state.vault.datasetFilter) return false;
    if (q) {
      const hay = ((f.name || '') + ' ' + (f.folder || '') + ' ' + (f.dataset || '')).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function vaultFolderChip(name, label, count) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'vault-folder-chip' + (state.vault.folderFilter === name ? ' is-active' : '');
  btn.dataset.folder = name;
  const ic = svgIcon(name ? 'i-folder' : 'i-vault');
  btn.appendChild(ic);
  const txt = document.createElement('span');
  txt.textContent = label;
  btn.appendChild(txt);
  const c = document.createElement('span');
  c.className = 'count';
  c.textContent = String(count);
  btn.appendChild(c);
  return btn;
}

function renderVault() {
  const d = state.vault.data;
  const client = vaultActiveClient();
  const allFiles = d ? (d.files || []) : [];
  const stats = (d && d.stats) || { files: 0, folders: 0, datasets: 0, totalChars: 0 };

  // Summary chips
  els.vaultStats.textContent = '';
  if (!client) {
    renderVaultEmpty('No clients yet. Onboard a new client to give them a private encrypted Vault.');
    els.vaultFolders.textContent = '';
    els.vaultFiles.textContent = '';
    els.vaultDataset.textContent = '';
    els.vaultUploadOpen.disabled = true;
    return;
  }
  els.vaultUploadOpen.disabled = false;
  [
    stats.files + ' encrypted document' + (stats.files === 1 ? '' : 's'),
    stats.folders + ' folder' + (stats.folders === 1 ? '' : 's'),
    stats.datasets + ' dataset' + (stats.datasets === 1 ? '' : 's'),
    fmtNum(stats.totalChars) + ' characters stored',
    'AES-256-GCM at rest',
  ].forEach((t) => {
    const chip = document.createElement('span');
    chip.className = 'tag';
    chip.textContent = t;
    els.vaultStats.appendChild(chip);
  });

  // Folder chips
  els.vaultFolders.textContent = '';
  const folders = (d && d.folders) || [];
  const folderCounts = new Map();
  allFiles.forEach((f) => { const k = f.folder || 'General'; folderCounts.set(k, (folderCounts.get(k) || 0) + 1); });
  const knownFolders = new Set(folders.map((f) => f.name));
  folderCounts.forEach((_, k) => { if (!knownFolders.has(k)) knownFolders.add(k); });
  if (state.vault.folderFilter && !knownFolders.has(state.vault.folderFilter)) state.vault.folderFilter = '';
  if (state.vault.datasetFilter && !(d && (d.datasets || []).includes(state.vault.datasetFilter))) state.vault.datasetFilter = '';
  els.vaultFolders.appendChild(vaultFolderChip('', 'All folders', allFiles.length));
  Array.from(knownFolders).sort((a, b) => a.localeCompare(b)).forEach((name) => {
    els.vaultFolders.appendChild(vaultFolderChip(name, name, folderCounts.get(name) || 0));
  });

  // Dataset filter
  els.vaultDataset.textContent = '';
  const allOpt = document.createElement('option');
  allOpt.value = '';
  allOpt.textContent = 'All datasets';
  els.vaultDataset.appendChild(allOpt);
  ((d && d.datasets) || []).forEach((name) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    els.vaultDataset.appendChild(opt);
  });
  els.vaultDataset.value = state.vault.datasetFilter || '';

  // Files
  els.vaultFiles.textContent = '';
  const visible = vaultFilteredFiles();
  if (!allFiles.length) {
    renderVaultEmpty('No documents in ' + (client.name || 'this client') + '\u2019s Vault yet. Use Upload to Vault, or attach files in chat \u2014 new documents are encrypted and filed here automatically.');
    return;
  }
  if (!visible.length) {
    renderVaultEmpty('No Vault documents match these filters. Clear the search or choose another folder or dataset.');
    return;
  }
  els.vaultEmpty.hidden = true;
  const matters = client.matters || [];
  visible.forEach((f) => {
    const card = document.createElement('div');
    card.className = 'vault-file';

    const main = document.createElement('div');
    main.className = 'vault-file-main';
    const ic = document.createElement('div');
    ic.className = 'vault-file-icon';
    ic.appendChild(svgIcon('i-file-text'));
    main.appendChild(ic);

    const info = document.createElement('div');
    const nm = document.createElement('div');
    nm.className = 'vault-file-name';
    nm.textContent = f.name || 'Document';
    info.appendChild(nm);
    const meta = document.createElement('div');
    meta.className = 'vault-file-meta';
    const linked = f.matterId ? matters.find((m) => m.id === f.matterId) : null;
    const parts = [
      f.folder || 'General',
      'Dataset: ' + (f.dataset || 'General'),
      fmtNum(f.chars || 0) + ' chars',
      f.createdAt ? fmtDate(f.createdAt) : '',
      f.matterId ? 'Linked to ' + (linked ? linked.title : 'a matter') : 'Vault only',
    ].filter(Boolean);
    parts.forEach((p) => {
      const s = document.createElement('span');
      s.textContent = p;
      meta.appendChild(s);
    });
    info.appendChild(meta);
    main.appendChild(info);
    card.appendChild(main);

    const actions = document.createElement('div');
    actions.className = 'vault-file-actions';
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'pill-btn pill-btn--sm';
    openBtn.dataset.vaultAction = 'open';
    openBtn.dataset.id = f.id;
    openBtn.appendChild(svgIcon('i-eye'));
    openBtn.appendChild(document.createTextNode('Open'));
    actions.appendChild(openBtn);

    const moveBtn = document.createElement('button');
    moveBtn.type = 'button';
    moveBtn.className = 'pill-btn pill-btn--sm';
    moveBtn.dataset.vaultAction = 'move';
    moveBtn.dataset.id = f.id;
    moveBtn.appendChild(svgIcon('i-folder'));
    moveBtn.appendChild(document.createTextNode('Move'));
    actions.appendChild(moveBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn';
    delBtn.dataset.vaultAction = 'delete';
    delBtn.dataset.id = f.id;
    delBtn.setAttribute('aria-label', 'Delete ' + (f.name || 'document') + ' from the Vault');
    delBtn.title = 'Delete from the Vault';
    delBtn.appendChild(svgIcon('i-trash'));
    actions.appendChild(delBtn);
    card.appendChild(actions);

    els.vaultFiles.appendChild(card);
  });
}

function renderVaultEmpty(message) {
  els.vaultFiles.textContent = '';
  els.vaultEmpty.hidden = false;
  els.vaultEmpty.textContent = message;
}

function applyVaultPayload(data) {
  const prev = state.vault.data || {};
  state.vault.data = {
    ...prev,
    files: data.files || [],
    folders: data.folders || [],
    datasets: data.datasets || [],
    stats: data.stats || prev.stats,
  };
  renderVault();
  syncChatDocsAfterVaultChange(state.vault.data.files);
}

/** Keep the in-chat document links in step after a Vault file is moved or deleted. */
function syncChatDocsAfterVaultChange(files) {
  if (!state.ws.activeMatterId || !state.ws.matter) return;
  if (state.ws.matter.clientId !== state.vault.clientId) return;
  const wasOpenVaultFile = state.source && state.source.kind === 'document' && state.source.clientId === state.vault.clientId;
  state.ws.documents = (files || []).filter((f) => f.matterId === state.ws.activeMatterId);
  state.ws.matter.documentCount = state.ws.documents.length;
  if (wasOpenVaultFile) {
    const stillThere = state.ws.documents.some((f) => f.id === state.source.fileId);
    if (!stillThere) closeSource();
  }
  renderChatDocs();
  renderMatterBar();
}

async function vaultCreateFolder() {
  const clientId = state.vault.clientId;
  if (!clientId) return;
  const name = prompt('New Vault folder for ' + ((vaultActiveClient() || {}).name || 'this client') + ':\ne.g. KYC or Matters/Acme lease');
  if (name === null) return;
  const clean = name.trim();
  if (clean.length < 2) { toast('Enter a folder name of at least 2 characters.'); return; }
  try {
    const data = await api('/vault/folder', { method: 'POST', body: { clientId, name: clean } });
    if (state.vault.data) {
      state.vault.data.folders = data.folders || state.vault.data.folders;
      state.vault.data.stats = data.stats || state.vault.data.stats;
    }
    renderVault();
    toast('Folder \u201c' + ((data.folder && data.folder.name) || clean) + '\u201d ready.');
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    toast((err && err.message) || 'Could not create the folder.');
  }
}

async function vaultFileAction(action, id) {
  const d = state.vault.data;
  if (!d) return;
  const file = (d.files || []).find((f) => f.id === id);
  if (!file) return;
  const clientId = state.vault.clientId;
  if (action === 'open') {
    closeSource();
    openDocPane({ fileId: file.id, clientId, name: file.name, folder: file.folder, dataset: file.dataset, matterId: file.matterId || '' }, els.vaultSource);
    return;
  }
  if (action === 'move') {
    const folder = prompt('Folder for \u201c' + file.name + '\u201d:', file.folder || 'General');
    if (folder === null) return;
    const dataset = prompt('Dataset for \u201c' + file.name + '\u201d:', file.dataset || 'General');
    if (dataset === null) return;
    if (!folder.trim() || !dataset.trim()) { toast('Folder and dataset names cannot be empty.'); return; }
    try {
      const data = await api('/vault/move', { method: 'POST', body: { clientId, fileId: id, folder: folder.trim(), dataset: dataset.trim() } });
      applyVaultPayload(data);
      toast('Moved to ' + folder.trim() + ' \u00b7 ' + dataset.trim() + '.');
    } catch (err) {
      if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
      toast((err && err.message) || 'Could not move the document.');
    }
    return;
  }
  if (action === 'delete') {
    if (!confirm('Delete \u201c' + file.name + '\u201d from the encrypted Vault? This cannot be undone.')) return;
    try {
      const data = await api('/vault/delete', { method: 'POST', body: { clientId, fileId: id } });
      applyVaultPayload(data);
      toast('Document deleted from the Vault.');
    } catch (err) {
      if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
      toast((err && err.message) || 'Could not delete the document.');
    }
  }
}

/* ---------- Vault upload modal ---------- */
function showVaultUploadError(message) {
  els.vaultUploadError.textContent = message;
  els.vaultUploadError.hidden = false;
}

async function openVaultUploadModal() {
  const client = vaultActiveClient();
  if (!client) { toast('Onboard a client first \u2014 every Vault belongs to one person.'); return; }
  if (!state.vault.data || state.vault.clientId !== client.id) await loadVault(client.id);
  if (!state.vault.data) { toast('Could not open the Vault yet. Please try again.'); return; }
  state.vault.uploadDocs = [];
  state.vault.uploadBusy = false;
  els.vaultUploadError.hidden = true;
  els.vaultUploadError.textContent = '';
  els.vaultUploadClient.value = client.name || 'Client';
  els.vaultUploadPaste.value = '';
  els.vaultNewFolderName.value = '';
  els.vaultNewDatasetName.value = '';
  els.vaultNewFolderField.hidden = true;
  els.vaultNewDatasetField.hidden = true;

  const folderNames = Array.from(new Set(['General', ...(state.vault.data.folders || []).map((f) => f.name)]));
  fillSelect(
    els.vaultUploadFolder,
    folderNames.map((n) => ({ value: n, label: n })).concat([{ value: '__new__', label: 'New folder\u2026' }]),
    state.vault.folderFilter || 'General'
  );
  const datasetNames = Array.from(new Set(['General', 'Matter documents', 'Chat uploads', ...(state.vault.data.datasets || [])]));
  fillSelect(
    els.vaultUploadDataset,
    datasetNames.map((n) => ({ value: n, label: n })).concat([{ value: '__new__', label: 'New dataset\u2026' }]),
    state.vault.datasetFilter || 'General'
  );
  fillSelect(
    els.vaultUploadMatter,
    [{ value: '', label: 'No matter \u2014 keep it in the Vault only' }].concat((client.matters || []).map((m) => ({ value: m.id, label: m.title || 'Untitled matter' }))),
    ''
  );
  renderVaultUploadDocs();
  els.vaultUploadModal.hidden = false;
  setTimeout(() => { try { els.vaultUploadFolder.focus(); } catch { /* ignore */ } }, 30);
}

function closeVaultUploadModal() {
  els.vaultUploadModal.hidden = true;
  els.vaultUploadError.hidden = true;
  state.vault.uploadDocs = [];
  state.vault.uploadBusy = false;
  if (els.vaultUploadConfirm) els.vaultUploadConfirm.disabled = true;
}

function addVaultUploadDoc(name, text) {
  let clean = String(text || '').replace(/\u0000/g, '').trim();
  if (!clean) throw new Error('No readable text was found.');
  if (state.vault.uploadDocs.length >= 6) throw new Error('Up to 6 documents can be added per upload.');
  if (clean.length > CONFIG.MAX_DOC_CHARS) {
    clean = clean.slice(0, CONFIG.MAX_DOC_CHARS);
    toast('\u201c' + name + '\u201d was trimmed to ' + fmtNum(CONFIG.MAX_DOC_CHARS) + ' characters.');
  }
  state.vault.uploadDocs.push({ name: String(name || 'Document').slice(0, 140), text: clean });
}

function renderVaultUploadDocs() {
  const docs = state.vault.uploadDocs || [];
  els.vaultUploadDocList.textContent = '';
  docs.forEach((d, index) => {
    const li = document.createElement('li');
    li.className = 'doc-item';
    li.appendChild(svgIcon('i-file-text'));
    const nm = document.createElement('span');
    nm.className = 'doc-name';
    nm.textContent = d.name;
    li.appendChild(nm);
    const meta = document.createElement('span');
    meta.className = 'doc-meta';
    meta.textContent = fmtNum(d.text.length) + ' chars';
    li.appendChild(meta);
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'doc-remove';
    rm.setAttribute('aria-label', 'Remove ' + d.name);
    rm.appendChild(svgIcon('i-x'));
    rm.addEventListener('click', () => { state.vault.uploadDocs.splice(index, 1); renderVaultUploadDocs(); });
    li.appendChild(rm);
    els.vaultUploadDocList.appendChild(li);
  });
  els.vaultUploadStatus.textContent = docs.length
    ? docs.length + ' of 6 documents ready \u00b7 ' + fmtNum(docs.reduce((sum, d) => sum + d.text.length, 0)) + ' characters \u2014 encrypted before upload'
    : 'No documents added yet.';
  els.vaultUploadConfirm.disabled = state.vault.uploadBusy || docs.length === 0;
}

async function handleVaultUploadFiles(fileList) {
  const files = Array.from(fileList || []);
  for (const file of files) {
    if (state.vault.uploadDocs.length >= 6) { toast('Up to 6 documents can be added per upload.'); break; }
    els.vaultUploadStatus.textContent = 'Reading ' + file.name + '\u2026';
    try {
      const text = await extractFileText(file);
      addVaultUploadDoc(file.name, text);
    } catch (err) {
      toast(file.name + ': ' + (err && err.message ? err.message : 'could not be read.'));
    }
    renderVaultUploadDocs();
  }
  els.vaultUploadFiles.value = '';
}

async function submitVaultUpload() {
  if (state.vault.uploadBusy) return;
  const docs = state.vault.uploadDocs || [];
  if (!docs.length) return;
  const clientId = state.vault.clientId;
  let folder = els.vaultUploadFolder.value;
  if (folder === '__new__') folder = els.vaultNewFolderName.value.trim();
  if (!folder) { showVaultUploadError('Enter a name for the new folder.'); els.vaultNewFolderName.focus(); return; }
  let dataset = els.vaultUploadDataset.value;
  if (dataset === '__new__') dataset = els.vaultNewDatasetName.value.trim();
  if (!dataset) { showVaultUploadError('Enter a name for the new dataset.'); els.vaultNewDatasetName.focus(); return; }
  const matterId = els.vaultUploadMatter.value || '';

  els.vaultUploadError.hidden = true;
  state.vault.uploadBusy = true;
  els.vaultUploadConfirm.disabled = true;
  try {
    const data = await api('/vault/upload', { method: 'POST', body: { clientId, folder, dataset, matterId, documents: docs } });
    state.vault.folderFilter = '';
    state.vault.datasetFilter = '';
    state.vault.search = '';
    if (els.vaultSearch) els.vaultSearch.value = '';
    state.vault.uploadBusy = false;
    closeVaultUploadModal();
    applyVaultPayload(data);
    const added = Array.isArray(data.added) ? data.added : [];
    toast(added.length + ' document' + (added.length === 1 ? '' : 's') + ' encrypted and saved in ' + folder + ' \u00b7 ' + dataset + '.');
  } catch (err) {
    state.vault.uploadBusy = false;
    renderVaultUploadDocs();
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    showVaultUploadError((err && err.message) || 'Could not save the document(s) to the Vault.');
  }
}

/* --------------------------------------------------------------------------
   SELF-HELP — step-by-step legal paths, readiness check, document packs
   Content is static (public/assets/js/selfhelp.js). Per-matter state (ticks,
   documents on hand, filled-in details, canvas signature) is saved via /pack.
   -------------------------------------------------------------------------- */
function selfHelpMatterList() {
  const out = [];
  (state.ws.clients || []).forEach((c) => (c.matters || []).forEach((m) => out.push({
    id: m.id, title: m.title || 'Untitled matter', clientName: c.name || '', clientId: c.id,
    track: m.track || 'practice', packId: m.packId || '', matterType: m.matterType || '', forum: m.forum || '',
  })));
  return out.sort((a, b) => (a.track === 'selfhelp' ? 0 : 1) - (b.track === 'selfhelp' ? 0 : 1));
}

function shPack() { return getSelfHelpPack(state.selfhelp.packId); }
function shCurrentMatter() { return selfHelpMatterList().find((m) => m.id === state.selfhelp.matterId) || null; }
function shCurrentPath(pack) {
  const p = pack || shPack();
  if (!p) return null;
  const saved = state.selfhelp.saved || {};
  return (p.paths || []).find((x) => x.id === saved.pathId) || (p.paths || [])[0] || null;
}

/* ---------- Pack chooser ---------- */
function renderSelfHelpPackCards() {
  const host = els.selfhelpPackCards;
  if (!host) return;
  host.textContent = '';
  const hasMatter = Boolean(state.selfhelp.matterId);
  SELFHELP_PACKS.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sh-pack' + (state.selfhelp.packId === p.id ? ' is-active' : '');
    btn.dataset.shPack = p.id;
    btn.title = p.short + (hasMatter ? '' : ' — start this situation');
    btn.setAttribute('aria-pressed', state.selfhelp.packId === p.id ? 'true' : 'false');
    const ic = document.createElement('span');
    ic.className = 'sh-pack-icon';
    ic.appendChild(svgIcon(p.icon || 'i-compass'));
    btn.appendChild(ic);
    const t = document.createElement('span');
    t.className = 'sh-pack-title';
    t.textContent = p.title;
    btn.appendChild(t);
    host.appendChild(btn);
  });
}

function renderSelfHelpEmpty(message) {
  els.selfhelpOutput.hidden = true;
  els.selfhelpOutput.innerHTML = '';
  els.selfhelpEmpty.hidden = false;
  els.selfhelpEmpty.textContent = message;
}

async function selectSelfHelpPack(packId) {
  const pack = getSelfHelpPack(packId);
  if (!pack) return;
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  // No matter open yet: every chip must lead somewhere — start a matter for this situation.
  if (!state.selfhelp.matterId) { await startSelfHelpPack(pack); return; }
  if (state.selfhelp.packId === packId && state.selfhelp.saved) return;
  if (state.selfhelp.saveTimer) await saveSelfHelpNow();
  state.selfhelp.packId = packId;
  state.selfhelp.saved = null;
  state.selfhelp.matterData = null;
  state.selfhelp.autoMatches = {};
  renderSelfHelpPackCards();
  await loadSelfHelpPack();
  // Remember the pack on the matter so reopening the tab resumes it.
  scheduleSelfHelpSave();
}

/** Chosen a situation before any matter exists: create a self-help matter for it and open the pack. */
async function startSelfHelpPack(pack) {
  if (state.selfhelp.starting) return;
  state.selfhelp.starting = true;
  const firstPath = (pack.paths || [])[0];
  toast('Opening ' + pack.title + '…');
  try {
    const data = await api('/matter/start', { method: 'POST', body: {
      client: { name: 'You', language: 'en' },
      matter: { title: pack.title, packId: pack.id, pathId: firstPath ? firstPath.id : '', facts: '' },
    } });
    const m = data.matter;
    state.ws.activeMatterId = m.id;
    state.ws.matter = m;
    state.ws.loadedMatterId = null;
    state.ws.loadingMatterId = null;
    state.ws.documents = [];
    state.ws.messages = [];
    state.ws.clientsLoaded = false;
    state.selfhelp.matterId = m.id;
    state.selfhelp.packId = pack.id;
    state.selfhelp.pendingPathId = data.pathId || (firstPath ? firstPath.id : '');
    state.selfhelp.saved = null;
    state.selfhelp.matterData = null;
    state.selfhelp.autoMatches = {};
    state.selfhelp.vaultClientId = '';
    state.selfhelp.vaultFiles = null;
    await initSelfHelpTab();
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    toast((err && err.message) || 'Could not open this situation.');
  } finally {
    state.selfhelp.starting = false;
  }
}

/* ---------- Tab init / pack loading ---------- */
async function initSelfHelpTab() {
  if (!isAuthed()) { lockApp('Enter your PIN to continue.'); return; }
  try {
    if (state.selfhelp.saveTimer) await saveSelfHelpNow();
    await ensureClients(true);
    const list = selfHelpMatterList();
    const sel = els.selfhelpMatter;
    if (!sel) return;
    const prevMatter = state.selfhelp.matterId;
    sel.textContent = '';
    if (!list.length) {
      const o = document.createElement('option');
      o.value = '';
      o.textContent = 'No matters yet — onboard first';
      sel.appendChild(o);
      state.selfhelp.matterId = '';
      state.selfhelp.packId = '';
      state.selfhelp.saved = null;
      state.selfhelp.matterData = null;
      renderSelfHelpPackCards();
      renderSelfHelpEmpty('Pick a situation above to open it straight away — or choose "New matter" and let Prep work out the right path.');
      return;
    }
    list.forEach((m) => {
      const o = document.createElement('option');
      o.value = m.id;
      o.textContent = (m.track === 'selfhelp' ? 'Self-help · ' : '') + (m.clientName ? m.clientName + ' — ' : '') + m.title;
      sel.appendChild(o);
    });
    const wanted = [state.selfhelp.matterId, state.ws.activeMatterId].find((id) => id && list.some((m) => m.id === id)) || list[0].id;
    sel.value = wanted;
    if (wanted !== prevMatter) {
      state.selfhelp.matterId = wanted;
      state.selfhelp.packId = '';
      state.selfhelp.saved = null;
    }
    const m = list.find((x) => x.id === wanted);
    if (!state.selfhelp.packId) state.selfhelp.packId = (m && m.packId && getSelfHelpPack(m.packId)) ? m.packId : '';
    if (els.selfhelpCity) els.selfhelpCity.value = state.selfhelp.city || '';
    state.selfhelp.vaultClientId = '';
    state.selfhelp.vaultFiles = null;
    renderSelfHelpPackCards();
    if (state.selfhelp.packId && getSelfHelpPack(state.selfhelp.packId)) {
      await loadSelfHelpPack();
    } else {
      state.selfhelp.saved = null;
      renderSelfHelpEmpty('Choose your situation above — or tell Prep in Chat — to see the steps, the requirements checklist, the documents you need and your document pack.');
    }
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    handleApiError(err);
  }
}

async function onSelfHelpMatterChange() {
  if (state.selfhelp.saveTimer) await saveSelfHelpNow();
  state.selfhelp.matterId = els.selfhelpMatter.value || '';
  state.selfhelp.packId = '';
  state.selfhelp.saved = null;
  state.selfhelp.matterData = null;
  state.selfhelp.autoMatches = {};
  await initSelfHelpTab();
}

function normalizePackState(saved, pack, matterData, preferredPath = '') {
  const s = saved || {};
  const m = (matterData && matterData.matter) || {};
  const fields = {};
  for (const [k, v] of Object.entries(s.fields || {})) if (typeof v === 'string') fields[k] = v;
  for (const f of pack.fields || []) {
    if ((fields[f.id] || '').trim()) continue;
    let auto = '';
    if (f.autofill === 'clientName') auto = m.clientName || '';
    else if (f.autofill === 'facts' || f.autofill === 'combined') auto = m.facts || '';
    if (auto.trim()) fields[f.id] = auto;
  }
  const paths = pack.paths || [];
  // Saved choice wins; otherwise the path chosen by the AI guide; otherwise the first path.
  const pathId = paths.some((p) => p.id === s.pathId) ? s.pathId
    : (preferredPath && paths.some((p) => p.id === preferredPath) ? preferredPath : (paths[0] ? paths[0].id : ''));
  const docs = {};
  for (const [k, v] of Object.entries(s.docs || {})) if (v === 'yes' || v === 'no' || v === 'auto') docs[k] = v;
  const checks = {};
  for (const [k, v] of Object.entries(s.checks || {})) if (v === 'yes' || v === true) checks[k] = 'yes';
  const chronology = Array.isArray(s.chronology)
    ? s.chronology.filter((ev) => ev && /^\d{4}-\d{2}-\d{2}$/.test(String(ev.date || '')) && String(ev.text || '').trim())
      .slice(0, 80).map((ev) => ({ date: String(ev.date).slice(0, 10), text: String(ev.text).replace(/\s+/g, ' ').trim().slice(0, 500) }))
    : [];
  return { pathId, fields, docs, checks, chronology, signature: (s.signature && s.signature.dataUrl) ? s.signature : null };
}

async function loadSelfHelpVaultFiles() {
  const m = shCurrentMatter();
  const clientId = m && m.clientId;
  if (!clientId) { state.selfhelp.vaultFiles = []; return; }
  if (state.selfhelp.vaultClientId === clientId && Array.isArray(state.selfhelp.vaultFiles)) return;
  try {
    const data = await api('/vault?clientId=' + encodeURIComponent(clientId));
    state.selfhelp.vaultFiles = Array.isArray(data.files) ? data.files : [];
    state.selfhelp.vaultClientId = clientId;
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    state.selfhelp.vaultFiles = [];
  }
}

function docMatchesFile(doc, file) {
  const hay = ((file.name || '') + ' ' + (file.dataset || '')).toLowerCase();
  for (const kw of doc.keywords || []) {
    const k = String(kw).toLowerCase();
    if (!k) continue;
    if (k.length <= 3) {
      const re = new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])');
      if (re.test(hay)) return true;
    } else if (hay.includes(k)) return true;
  }
  return false;
}

/** Mark required documents as "found" when a matching file is already in the person's Vault. */
function autoDetectVaultDocs() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved) return;
  const files = state.selfhelp.vaultFiles || [];
  const docs = packDocumentsFor(pack, saved.pathId);
  state.selfhelp.autoMatches = {};
  for (const d of docs) {
    if (saved.docs[d.id] !== 'auto') continue;
    const hit = files.find((f) => docMatchesFile(d, f));
    if (hit) state.selfhelp.autoMatches[d.id] = hit.name || 'Vault document';
    else delete saved.docs[d.id];
  }
  if (!files.length) return;
  for (const d of docs) {
    if (saved.docs[d.id]) continue;
    const hit = files.find((f) => docMatchesFile(d, f));
    if (hit) { saved.docs[d.id] = 'auto'; state.selfhelp.autoMatches[d.id] = hit.name || 'Vault document'; }
  }
}

async function loadSelfHelpPack() {
  const pack = shPack();
  const matterId = state.selfhelp.matterId;
  if (!pack || !matterId) return;
  const token = ++state.selfhelp.loadToken;
  state.selfhelp.autoMatches = {};
  let saved = null;
  let matterData = null;
  try {
    const [packRes, matterRes] = await Promise.all([
      api('/pack?matterId=' + encodeURIComponent(matterId) + '&packId=' + encodeURIComponent(pack.id)),
      api('/matter?id=' + encodeURIComponent(matterId)),
    ]);
    saved = packRes.pack || null;
    matterData = matterRes || null;
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    toast((err && err.message) || 'Could not open this self-help path.');
    return;
  }
  if (token !== state.selfhelp.loadToken) return;
  const current = shPack();
  if (!current || current.id !== pack.id) return;
  state.selfhelp.matterData = matterData;
  await loadSelfHelpVaultFiles();
  if (token !== state.selfhelp.loadToken) return;
  const preferredPath = state.selfhelp.pendingPathId || '';
  state.selfhelp.pendingPathId = '';
  state.selfhelp.saved = normalizePackState(saved, current, matterData, preferredPath);
  const usedPreferred = Boolean(preferredPath && state.selfhelp.saved.pathId === preferredPath && !(saved && saved.pathId));
  autoDetectVaultDocs();
  setSelfHelpSaveState(saved ? 'saved' : '');
  renderSelfHelpOutput();
  // The AI guide chose this path and created the matter: save the choice straight away.
  if (usedPreferred || (!saved && preferredPath)) scheduleSelfHelpSave();
  if (state.selfhelp.mapShown && state.selfhelp.city) loadSelfHelpMap();
}

/* ---------- Saving (debounced) ---------- */
function setSelfHelpSaveState(kind) {
  state.selfhelp.saveState = kind || '';
  const pill = $('#sh-save-pill');
  if (!pill) return;
  pill.classList.remove('is-saving', 'is-error');
  if (kind === 'saving') { pill.classList.add('is-saving'); pill.textContent = 'Saving…'; }
  else if (kind === 'error') { pill.classList.add('is-error'); pill.textContent = 'Not saved — will retry on next change'; }
  else if (kind === 'saved') { pill.textContent = 'Saved in this matter ✓'; }
  else { pill.textContent = 'Not saved yet'; }
}

function selfHelpPayload() {
  const s = state.selfhelp.saved || {};
  const docs = {};
  for (const [k, v] of Object.entries(s.docs || {})) if (v === 'yes' || v === 'no' || v === 'auto') docs[k] = v;
  const checks = {};
  for (const [k, v] of Object.entries(s.checks || {})) if (v === 'yes' || v === true) checks[k] = 'yes';
  const fields = {};
  for (const [k, v] of Object.entries(s.fields || {})) if (typeof v === 'string' && v.trim()) fields[k] = v;
  return {
    matterId: state.selfhelp.matterId,
    packId: state.selfhelp.packId,
    pathId: s.pathId || '',
    fields,
    docs,
    checks,
    chronology: Array.isArray(s.chronology) ? s.chronology.slice(0, 80) : [],
    signature: s.signature || null,
  };
}

function scheduleSelfHelpSave() {
  if (!state.selfhelp.matterId || !state.selfhelp.packId || !state.selfhelp.saved) return;
  setSelfHelpSaveState('saving');
  clearTimeout(state.selfhelp.saveTimer);
  state.selfhelp.saveTimer = setTimeout(() => { saveSelfHelpNow(); }, 650);
}

async function saveSelfHelpNow() {
  clearTimeout(state.selfhelp.saveTimer);
  state.selfhelp.saveTimer = null;
  const matterId = state.selfhelp.matterId;
  const packId = state.selfhelp.packId;
  if (!matterId || !packId || !state.selfhelp.saved) return;
  const payload = selfHelpPayload();
  try {
    await api('/pack', { method: 'POST', body: payload });
    if (state.selfhelp.matterId === matterId && state.selfhelp.packId === packId) setSelfHelpSaveState('saved');
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    if (state.selfhelp.matterId === matterId && state.selfhelp.packId === packId) setSelfHelpSaveState('error');
  }
}

/* ---------- Readiness (legal requirements + documents) ---------- */
function selfHelpChecklist(pack, saved) {
  const tasks = pack.requirements || [];
  const docs = packDocumentsFor(pack, saved.pathId);
  const total = tasks.length + docs.filter((d) => d.required).length;
  let done = 0;
  const missingLabels = [];
  tasks.forEach((t, i) => { if (saved.checks['req-' + i] === 'yes') done++; });
  docs.forEach((d) => {
    const have = saved.docs[d.id] === 'yes' || saved.docs[d.id] === 'auto';
    if (have) { if (d.required) done++; }
    else if (d.required) missingLabels.push(d.label);
  });
  return { tasks, docs, total, done, requiredMissing: Math.max(0, total - done), missingLabels };
}

function renderSelfHelpReadiness() {
  const host = $('#sh-readiness');
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!host || !pack || !saved) return;
  const c = selfHelpChecklist(pack, saved);
  const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
  const ready = c.total > 0 && c.done >= c.total;
  const tasksHtml = c.tasks.map((t, i) => {
    const on = saved.checks['req-' + i] === 'yes';
    return '<label class="sh-check' + (on ? ' is-done' : '') + '"><input type="checkbox" data-sh-req="' + i + '"' + (on ? ' checked' : '') + '><span class="sh-check-body"><span class="sh-check-label">' + escapeHtml(t) + '</span></span></label>';
  }).join('');
  const docsHtml = c.docs.map((d) => {
    const st = saved.docs[d.id];
    const have = st === 'yes' || st === 'auto';
    const found = st === 'auto' ? (state.selfhelp.autoMatches[d.id] || 'your Vault') : '';
    const tags = [];
    if (d.required) tags.push('<span class="sh-mini sh-mini--req">Required before you proceed</span>');
    else tags.push('<span class="sh-mini">If you have it</span>');
    if (have && found) tags.push('<span class="sh-mini sh-mini--found">Found in your Vault: ' + escapeHtml(found) + '</span>');
    if (have && !found) tags.push('<span class="sh-mini sh-mini--found">On hand</span>');
    if (!have && d.required) tags.push('<span class="sh-mini">Missing — attach it in Chat or upload it in the Vault</span>');
    return '<label class="sh-check' + (have ? ' is-done' : '') + '"><input type="checkbox" data-sh-doc-check="' + escapeAttr(d.id) + '"' + (have ? ' checked' : '') + '><span class="sh-check-body"><span class="sh-check-label">' + escapeHtml(d.label) + '</span>' + (d.tip ? '<span class="sh-check-tip">' + escapeHtml(d.tip) + '</span>' : '') + '<span class="sh-check-tags">' + tags.join('') + '</span></span></label>';
  }).join('');
  host.innerHTML = `
    <div class="sh-progress-head">
      <span class="sh-progress-num">${c.done} / ${c.total} ready</span>
      <span class="sh-bar"><span class="sh-bar-fill" id="sh-bar-fill"></span></span>
      <span class="tag">${pct}%</span>
    </div>
    <p class="sh-progress-text${ready ? ' is-ready' : ''}">${ready
      ? 'Every required item is ticked. You can proceed with your pack — still read the deadline and confirm the current forms, fees and offices before you file or serve anything.'
      : 'Still to do: <strong>' + c.requiredMissing + '</strong> required item' + (c.requiredMissing === 1 ? '' : 's') + '. Tick what you have done or already hold. Missing documents are listed so you know what to collect first — you can attach them in Chat (paperclip) or upload them in the Vault, and Prep will match them here.'}</p>
    <div class="sh-check-group">
      <div class="sh-check-group-title">Legal requirements to tick off first</div>
      ${tasksHtml || '<p class="sh-progress-text">No separate tasks for this path.</p>'}
    </div>
    <div class="sh-check-group">
      <div class="sh-check-group-title">Documents you need before you proceed</div>
      ${docsHtml}
    </div>`;
  const bar = $('#sh-bar-fill');
  if (bar) bar.style.setProperty('width', pct + '%');
  updateSelfHelpExportNote();
}

function updateSelfHelpExportNote() {
  const note = $('#sh-export-note');
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!note || !pack || !saved) return;
  const c = selfHelpChecklist(pack, saved);
  const parts = [];
  if (c.requiredMissing > 0) parts.push(c.requiredMissing + ' required item' + (c.requiredMissing === 1 ? '' : 's') + ' still unticked — the pack cover will list them.');
  else parts.push('All required items ticked.');
  parts.push(saved.signature ? 'Signed on canvas by ' + saved.signature.name + '.' : 'Not signed yet — documents marked “Needs signature” will have blank signature lines until you sign on the canvas.');
  note.textContent = parts.join(' ');
  note.classList.toggle('is-ok', c.requiredMissing === 0 && Boolean(saved.signature));
}

/* ---------- Document pack rendering ---------- */
function shTokenValues(fields) {
  const vals = { ...(fields || {}) };
  vals.today = fmtDate(new Date().toISOString());
  return vals;
}

function shReplaceTokens(text, vals, labels, mode) {
  const escaped = escapeHtml(String(text === undefined || text === null ? '' : text));
  return escaped.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (m, key) => {
    const v = vals[key];
    if (v !== undefined && String(v).trim() !== '') return escapeHtml(String(v).trim()).replace(/\r?\n/g, '<br>');
    const label = labels[key] || key;
    return mode === 'export' ? '[INSERT: ' + escapeHtml(label) + ']' : '<span class="sh-insert">[INSERT: ' + escapeHtml(label) + ']</span>';
  });
}

function renderPackDocBlocks(doc, pack, fields, signature, mode) {
  const vals = shTokenValues(fields);
  const labels = {};
  (pack.fields || []).forEach((f) => { labels[f.id] = String(f.label || f.id).replace(/\s*\*$/, ''); });
  const rep = (t) => shReplaceTokens(t, vals, labels, mode);
  let html = '';
  for (const b of doc.blocks || []) {
    if (b.h) html += '<h4>' + rep(b.h) + '</h4>';
    else if (b.p) html += '<p>' + rep(b.p) + '</p>';
    else if (b.ul) html += '<ul>' + b.ul.map((x) => '<li>' + rep(x) + '</li>').join('') + '</ul>';
    else if (b.ol) html += '<ol>' + b.ol.map((x) => '<li>' + rep(x) + '</li>').join('') + '</ol>';
    else if (b.note) html += mode === 'export' ? '<p class="dnote">' + rep(b.note) + '</p>' : '<div class="sh-note">' + rep(b.note) + '</div>';
  }
  if (doc.sign) {
    if (mode === 'export') {
      if (signature && signature.dataUrl) {
        html += '<div class="sigblock"><img src="' + escapeAttr(signature.dataUrl) + '" alt="Signature of ' + escapeAttr(signature.name) + '"><p><strong>' + escapeHtml(signature.name) + '</strong><br>Signed on canvas on ' + escapeHtml(signature.signedAt) + '<br>SHA-256: ' + escapeHtml(signature.hash) + '</p></div>';
      } else {
        html += '<div class="sigblock"><p>Signature: ________________________________ &nbsp;&nbsp; Date: ________________</p><p class="dnote">Not signed yet — open the Self-Help tab and sign on the canvas, or print the pack and sign by hand.</p></div>';
      }
    } else if (signature && signature.dataUrl) {
      html += '<div class="sh-doc-sign"><img src="' + escapeAttr(signature.dataUrl) + '" alt="Signature"><div>Signed on canvas by ' + escapeHtml(signature.name) + ' · ' + escapeHtml(fmtDateTime(signature.signedAt)) + '</div></div>';
    } else {
      html += '<div class="sh-doc-sign sh-doc-sign--empty">Signature: ______________________________ &nbsp; Date: ______________ <span class="sh-mini sh-mini--req">Sign on canvas</span></div>';
    }
  }
  return html;
}

function renderSelfHelpSignBox() {
  const host = $('#sh-sign-box');
  if (!host) return;
  const saved = state.selfhelp.saved || {};
  const sig = saved.signature;
  host.textContent = '';
  const box = document.createElement('div');
  box.className = 'sh-sign-box';
  if (sig && sig.dataUrl) {
    const prev = document.createElement('div');
    prev.className = 'sh-sign-preview';
    const img = document.createElement('img');
    img.src = sig.dataUrl;
    img.alt = 'Signature of ' + (sig.name || 'signatory');
    prev.appendChild(img);
    box.appendChild(prev);
    const meta = document.createElement('div');
    meta.className = 'sh-sign-meta';
    const strong = document.createElement('strong');
    strong.textContent = sig.name || 'Signatory';
    meta.appendChild(strong);
    meta.appendChild(document.createTextNode('Signed on canvas · ' + fmtDateTime(sig.signedAt)));
    const br = document.createElement('br');
    meta.appendChild(br);
    const code = document.createElement('code');
    code.textContent = 'SHA-256 ' + String(sig.hash || '').slice(0, 24) + '…';
    meta.appendChild(code);
    box.appendChild(meta);
  } else {
    const meta = document.createElement('div');
    meta.className = 'sh-sign-meta';
    const strong = document.createElement('strong');
    strong.textContent = 'Not signed yet';
    meta.appendChild(strong);
    meta.appendChild(document.createTextNode('Sign on the canvas to add your signature to the documents marked “Needs signature” and to the pack’s signature record.'));
    box.appendChild(meta);
  }
  host.appendChild(box);
}

function updateSelfHelpDocPreviews() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved) return;
  (pack.packDocs || []).forEach((d) => {
    const hosts = $$('[data-sh-doc-preview="' + d.id + '"]');
    hosts.forEach((h) => { h.innerHTML = renderPackDocBlocks(d, pack, saved.fields, saved.signature, 'html'); });
  });
  updateSelfHelpExportNote();
}

function renderSelfHelpOutput() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved) return;
  const path = shCurrentPath(pack);
  if (!path) return;
  const steps = path.steps || [];
  const fields = pack.fields || [];
  const docs = pack.packDocs || [];
  const pathsHtml = (pack.paths || []).length > 1
    ? '<div class="sh-paths" role="group" aria-label="Choose your case type">' + pack.paths.map((p) => `<button class="sh-path${p.id === path.id ? ' is-active' : ''}" type="button" data-sh-path="${escapeAttr(p.id)}" aria-pressed="${p.id === path.id ? 'true' : 'false'}"><span class="sh-path-label">${escapeHtml(p.label)}</span><span class="sh-path-desc">${escapeHtml(p.desc || '')}</span></button>`).join('') + '</div>'
    : '';
  const fieldsHtml = fields.map((f) => {
    const val = saved.fields[f.id] || '';
    const wide = f.wide || f.type === 'textarea';
    const control = f.type === 'textarea'
      ? `<textarea rows="3" maxlength="4000" data-sh-field="${escapeAttr(f.id)}" placeholder="${escapeAttr(f.placeholder || '')}">${escapeHtml(val)}</textarea>`
      : `<input type="text" maxlength="300" data-sh-field="${escapeAttr(f.id)}" placeholder="${escapeAttr(f.placeholder || '')}" value="${escapeAttr(val)}">`;
    return `<label class="field${wide ? ' field--wide' : ''}"><span class="field-label">${escapeHtml(f.label)}</span>${control}</label>`;
  }).join('');
  const docsHtml = docs.map((d, i) => `
    <details class="sh-doc" data-sh-doc="${escapeAttr(d.id)}"${i === 0 ? ' open' : ''}>
      <summary>
        <svg class="icon sh-doc-chevron"><use href="#i-chevron-right"></use></svg>
        <span class="sh-doc-summary-main">
          <span class="sh-doc-title">${escapeHtml(d.title)} <span class="sh-mini">${escapeHtml(d.kind || 'Document')}</span>${d.sign ? '<span class="sh-mini sh-mini--req">Needs signature</span>' : ''}</span>
          <span class="sh-doc-summary-text">${escapeHtml(d.summary || '')}</span>
        </span>
      </summary>
      <div class="sh-doc-body">
        ${d.official ? `<div class="sh-doc-official">${escapeHtml(d.official)}</div>` : ''}
        <div class="sh-doc-render" data-sh-doc-preview="${escapeAttr(d.id)}"></div>
      </div>
    </details>`).join('');
  els.selfhelpOutput.innerHTML = `
    <section class="sh-hero">
      <div class="sh-hero-top">
        <div class="sh-hero-icon"><svg class="icon"><use href="#${escapeAttr(pack.icon || 'i-compass')}"></use></svg></div>
        <div class="sh-hero-main">
          <h2>${escapeHtml(pack.title)}</h2>
          <p class="sh-hero-sub">${escapeHtml(pack.intro)}</p>
        </div>
        <span class="sh-save-pill" id="sh-save-pill">Not saved yet</span>
      </div>
      <div class="sh-hero-tags">
        <span class="tag tag--accent"><svg class="icon"><use href="#i-scale"></use></svg> ${escapeHtml(pack.court)}</span>
        <span class="tag"><svg class="icon"><use href="#i-coins"></use></svg> ${escapeHtml(pack.cost)}</span>
        <span class="tag">${escapeHtml(pack.badge || 'Self-Help')}</span>
      </div>
      <p class="sh-law"><strong>Main law:</strong> ${escapeHtml((pack.law || []).join(' · '))}</p>
      ${pathsHtml}
      <div class="sh-deadline"><svg class="icon"><use href="#i-clock"></use></svg><div><strong>${escapeHtml(path.deadline.label)}</strong>${escapeHtml(path.deadline.text)}</div></div>
    </section>
    <div class="sh-grid">
      <div class="sh-col">
        <div class="sh-card" id="sh-readiness"></div>
        <div class="sh-card">
          <div class="sh-card-head"><h3>Exact path · step by step</h3><span class="tag">${escapeHtml(pack.forum)}</span></div>
          <ol class="sh-steps">${steps.map((s, i) => `<li class="sh-step"><span class="sh-step-num">${i + 1}</span><div><div class="sh-step-title">${escapeHtml(s.title)}</div><div class="sh-step-detail">${escapeHtml(s.detail)}</div></div></li>`).join('')}</ol>
        </div>
        <div class="sh-card">
          <div class="sh-card-head"><h3>Where to go &amp; how to submit</h3><button class="pill-btn pill-btn--sm" type="button" data-sh-action="map"><svg class="icon"><use href="#i-map"></use></svg> Show map</button></div>
          <ul class="sh-where">${(pack.where || []).map((w) => `<li><div class="sh-where-label">${escapeHtml(w.label)}${w.url ? ` <a class="link-btn" href="${escapeAttr(safeUrl(w.url))}" target="_blank" rel="noopener noreferrer">Official website ↗</a>` : ''}</div><div class="sh-where-detail">${escapeHtml(w.detail)}</div></li>`).join('')}</ul>
          <div id="sh-map-area" class="sh-map-area"></div>
          <p class="sh-map-note">Type your town or city in the box above and select <strong>Show map</strong> for an indicative map. Maps are indicative only — confirm the exact office, street address, room and operating hours with the institution before you travel. The map lookup sends only the town/venue text.</p>
        </div>
        <div class="sh-card">
          <div class="sh-card-head"><h3>Tips before you start</h3></div>
          <ul class="sh-tips">${(pack.tips || []).map((t) => `<li><svg class="icon"><use href="#i-check"></use></svg><span>${escapeHtml(t)}</span></li>`).join('')}</ul>
          <div class="sh-links">${(pack.links || []).map((l) => `<a class="pill-btn pill-btn--sm" href="${escapeAttr(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} <svg class="icon"><use href="#i-external"></use></svg></a>`).join('')}<button class="pill-btn pill-btn--sm" type="button" data-sh-action="help"><svg class="icon"><use href="#i-phone"></use></svg> Free help &amp; Legal Aid</button></div>
        </div>
      </div>
      <div class="sh-col">
        <div class="sh-card">
          <div class="sh-card-head"><h3>Your details · fills in your pack</h3><span class="tag">Auto-saved</span></div>
          <p class="sh-progress-text">Type here and every document in your pack updates automatically. Leave a field blank to keep a highlighted [INSERT: …] placeholder so you can complete it by hand.</p>
          <div class="sh-field-grid" id="sh-fields">${fieldsHtml}</div>
        </div>
        <div class="sh-card">
          <div class="sh-card-head"><h3>Your document pack · ${docs.length} documents</h3><span class="tag">${escapeHtml(path.label)}</span></div>
          <div id="sh-sign-box"></div>
          <div class="sh-pack-docs" id="sh-pack-docs">${docsHtml}</div>
          <div class="sh-actions-row">
            <button class="pill-btn pill-btn--primary" type="button" data-sh-action="export"><svg class="icon"><use href="#i-download"></use></svg> Download pack (.doc)</button>
            <button class="pill-btn" type="button" data-sh-action="sign"><svg class="icon"><use href="#i-pen"></use></svg> ${saved.signature ? 'Re-sign on canvas' : 'Sign on canvas'}</button>
          </div>
          <p class="sh-incomplete" id="sh-export-note"></p>
          <div class="sh-handover">
            <div class="sh-handover-head"><svg class="icon"><use href="#i-scale"></use></svg> Need a lawyer for this?</div>
            <p>Prep does not replace a lawyer — we work with them. If your matter needs representation, download a ready handover summary to give to an attorney or Legal Aid SA, and keep going yourself in the meantime.</p>
            <div class="sh-actions-row">
              <button class="pill-btn pill-btn--primary pill-btn--sm" type="button" data-sh-action="referral"><svg class="icon"><use href="#i-paperclip"></use></svg> Ask an attorney to contact me</button>
              <button class="pill-btn pill-btn--sm" type="button" data-sh-action="handover"><svg class="icon"><use href="#i-download"></use></svg> Attorney handover (.doc)</button>
              <button class="pill-btn pill-btn--sm" type="button" data-sh-action="lawyer"><svg class="icon"><use href="#i-phone"></use></svg> Find a lawyer</button>
            </div>
          </div>
        </div>
        <div class="sh-card">
          <div class="sh-card-head"><h3>Important</h3></div>
          <div class="sh-disclaimer">${escapeHtml(SELFHELP_DISCLAIMER)}</div>
          <p class="sh-map-note">Official forms: you must use the current official forms (for example the CCMA referral form or the court\'s summons / application forms). The drafts in this pack are preparation documents — check them against the official forms, the rules and your own facts before you file, serve or send anything.</p>
        </div>
      </div>
    </div>`;
  els.selfhelpOutput.hidden = false;
  els.selfhelpEmpty.hidden = true;
  setSelfHelpSaveState(state.selfhelp.saveState || '');
  renderSelfHelpReadiness();
  renderSelfHelpSignBox();
  updateSelfHelpDocPreviews();
}

/* ---------- Path + map ---------- */
function selectSelfHelpPath(id) {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved || !(pack.paths || []).some((p) => p.id === id)) return;
  saved.pathId = id;
  state.selfhelp.autoMatches = {};
  autoDetectVaultDocs();
  renderSelfHelpOutput();
  scheduleSelfHelpSave();
}

async function loadSelfHelpMap() {
  const pack = shPack();
  const area = $('#sh-map-area');
  if (!pack || !area) return;
  const city = (els.selfhelpCity.value || '').trim();
  state.selfhelp.city = city;
  const token = ++state.selfhelp.mapToken;
  if (!city) {
    area.innerHTML = '<div class="filing-map-frame"><div class="filing-map-placeholder">Enter a town or city above (for example Johannesburg) and select "Show map".</div></div>';
    return;
  }
  state.selfhelp.mapShown = true;
  const venueQuery = pack.mapQuery.replace('{city}', city);
  area.innerHTML = '<div class="filing-map-frame"><div class="filing-map-placeholder"><span class="spinner"></span>&nbsp; Looking up ' + escapeHtml(city) + '…</div></div>';
  let geo = null;
  let fallback = false;
  let usedQuery = venueQuery;
  try { geo = await api('/geo?q=' + encodeURIComponent(venueQuery)); } catch (err) { if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; } }
  if ((!geo || !geo.ok) && token === state.selfhelp.mapToken) {
    fallback = true;
    usedQuery = city + ', South Africa';
    try { geo = await api('/geo?q=' + encodeURIComponent(usedQuery)); } catch (err) { if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; } }
  }
  if (token !== state.selfhelp.mapToken) return;
  const el = $('#sh-map-area');
  if (!el) return;
  const lat = geo && geo.ok ? Number(geo.lat) : NaN;
  const lon = geo && geo.ok ? Number(geo.lon) : NaN;
  let mapHtml = '';
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    const dLon = 0.02;
    const dLat = 0.014;
    const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map((n) => n.toFixed(5)).join('%2C');
    const src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + bbox + '&layer=mapnik&marker=' + lat.toFixed(5) + '%2C' + lon.toFixed(5);
    const note = fallback
      ? 'Indicative map centred on ' + city + ' — a specific ' + pack.mapLabel + ' could not be pinpointed automatically. '
      : 'Indicative map for "' + (geo.query || usedQuery) + '"' + (geo.display ? ' — ' + geo.display : '') + '. ';
    mapHtml = '<div class="filing-map-frame"><iframe title="Map for ' + escapeAttr(venueQuery) + '" src="' + escapeAttr(src) + '" referrerpolicy="no-referrer"></iframe></div>'
      + '<p class="filing-map-note">' + escapeHtml(note) + 'Confirm the exact office, street address, room and operating hours with the institution before you travel.</p>';
  } else {
    mapHtml = '<div class="filing-map-frame"><div class="filing-map-placeholder">No map location could be found for "' + escapeHtml(city) + '". Use the Google Maps search link below or check the official office list.</div></div>';
  }
  const googleUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(venueQuery);
  const osmUrl = 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(fallback ? city + ', South Africa' : usedQuery);
  el.innerHTML = mapHtml
    + '<div class="filing-map-actions"><a class="pill-btn pill-btn--primary pill-btn--sm" href="' + escapeAttr(googleUrl) + '" target="_blank" rel="noopener noreferrer">Search "' + escapeHtml(venueQuery) + '" on Google Maps <svg class="icon"><use href="#i-external"></use></svg></a>'
    + '<a class="pill-btn pill-btn--sm" href="' + escapeAttr(osmUrl) + '" target="_blank" rel="noopener noreferrer">Open in OpenStreetMap</a></div>';
}

/* ---------- Export the whole pack as a Word-compatible .doc ---------- */
async function exportSelfHelpPack() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved) return;
  const path = shCurrentPath(pack);
  const c = selfHelpChecklist(pack, saved);
  if (!saved.signature) {
    if (!confirm('You have not signed on the canvas yet. Documents marked "Needs signature" will have blank signature lines. Download the pack anyway?')) return;
  } else if (c.requiredMissing > 0) {
    if (!confirm(c.requiredMissing + ' required item(s) are still unticked in your readiness check. They will be listed on the cover sheet. Download the pack anyway?')) return;
  }
  const stamp = new Date().toISOString();
  const m = (state.selfhelp.matterData && state.selfhelp.matterData.matter) || {};
  const person = (saved.signature && saved.signature.name) || saved.fields.fullName || m.clientName || '';
  const docs = packDocumentsFor(pack, saved.pathId);
  const esc = escapeHtml;
  let body = '';
  body += '<h1>Prep Self-Help — ' + esc(pack.title) + '</h1>';
  body += '<p><strong>Document pack for preparation — not legal advice.</strong> Complete every [INSERT: …] placeholder, check the current official forms, fees and time limits, and read the disclaimer at the end.</p>';
  body += '<table class="meta">'
    + '<tr><th>Prepared for</th><td>' + esc(person || 'Not stated') + '</td><th>Matter</th><td>' + esc(m.title || '') + '</td></tr>'
    + '<tr><th>Generated</th><td>' + esc(stamp) + '</td><th>Case type</th><td>' + esc(path.label) + '</td></tr>'
    + '<tr><th>Forum / court</th><td>' + esc(pack.court) + '</td><th>Deadline</th><td>' + esc(path.deadline.label) + '</td></tr>'
    + '<tr><th>Cost</th><td colspan="3">' + esc(pack.cost) + '</td></tr>'
    + '<tr><th>Main law</th><td colspan="3">' + esc((pack.law || []).join('; ')) + '</td></tr></table>';
  body += '<h2>1. Readiness check — before you start</h2>';
  body += '<p>' + c.done + ' of ' + c.total + ' required items ticked. ' + (c.requiredMissing ? '<strong>Still outstanding: ' + esc(c.missingLabels.join('; ')) + '</strong>' : '<strong>All required items ticked.</strong>') + '</p>';
  body += '<h3>Legal requirements</h3><ul class="check">' + (pack.requirements || []).map((r, i) => '<li>' + (saved.checks['req-' + i] === 'yes' ? '&#9745;' : '&#9744;') + ' ' + esc(r) + '</li>').join('') + '</ul>';
  body += '<h3>Documents needed before you proceed</h3><ul class="check">' + docs.map((d) => {
    const st = saved.docs[d.id];
    const have = st === 'yes' || st === 'auto';
    const status = have ? (st === 'auto' ? '[FOUND IN VAULT: ' + (state.selfhelp.autoMatches[d.id] || 'match') + ']' : '[ON HAND]') : (d.required ? '[MISSING]' : '[OPTIONAL — if you have it]');
    return '<li>' + (have ? '&#9745;' : '&#9744;') + ' <strong>' + esc(status) + '</strong> ' + esc(d.label) + (d.tip ? '<br><span class="small">' + esc(d.tip) + '</span>' : '') + '</li>';
  }).join('') + '</ul>';
  body += '<h2>2. Deadline — ' + esc(path.deadline.label) + '</h2><p>' + esc(path.deadline.text) + '</p>';
  body += '<h2>3. Exact path — step by step</h2><ol class="steps">' + (path.steps || []).map((s) => '<li><strong>' + esc(s.title) + '</strong><br>' + esc(s.detail) + '</li>').join('') + '</ol>';
  body += '<h2>4. Where to go &amp; how to submit</h2><ul>' + (pack.where || []).map((w) => '<li><strong>' + esc(w.label) + '</strong> — ' + esc(w.detail) + (w.url ? ' <span class="url">' + esc(w.url) + '</span>' : '') + '</li>').join('') + '</ul>';
  body += '<h2>5. Tips</h2><ul>' + (pack.tips || []).map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>';
  body += '<h2>6. Document pack</h2>';
  for (const d of pack.packDocs || []) {
    body += '<div class="doc"><h3>' + esc(d.title) + ' <span class="badge">' + esc(d.kind || 'Document') + '</span></h3>';
    if (d.official) body += '<p class="official">' + esc(d.official) + '</p>';
    body += renderPackDocBlocks(d, pack, saved.fields, saved.signature, 'export');
    body += '</div>';
  }
  body += '<h2>7. Signature record</h2>';
  if (saved.signature) {
    body += '<div class="sigrecord"><img src="' + escapeAttr(saved.signature.dataUrl) + '" alt="Signature"><p><strong>' + esc(saved.signature.name) + '</strong> signed this document pack on a canvas in Prep on ' + esc(saved.signature.signedAt) + ' (method: drawn electronic signature).<br><strong>SHA-256 of signature:</strong> ' + esc(saved.signature.hash) + '<br>The signatory confirmed that this is their signature and that it does not replace a commissioner of oaths, a witness or any other legal formality.</p></div>';
  } else {
    body += '<p><strong>Not signed yet.</strong> Sign on the canvas in the Self-Help tab to add the signature to the documents marked "Needs signature".</p>';
  }
  body += '<h2>8. Official links</h2><ul>' + (pack.links || []).map((l) => '<li>' + esc(l.label) + ' — ' + esc(l.url) + '</li>').join('') + '</ul>';
  body += '<div class="disc"><strong>Disclaimer.</strong> ' + esc(SELFHELP_DISCLAIMER) + '</div>';
  const doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Prep Self-Help — ' + esc(pack.title) + '</title>'
    + '<style>body{font-family:Calibri,Arial,sans-serif;color:#141824;font-size:11.5pt;line-height:1.55} h1{font-size:18pt;margin:0 0 6pt} h2{font-size:13pt;margin:18pt 0 6pt;border-bottom:1px solid #c8ccd8;padding-bottom:3pt} h3{font-size:12pt;margin:12pt 0 4pt} h4{font-size:10.5pt;text-transform:uppercase;letter-spacing:.5pt;margin:10pt 0 3pt} p{margin:0 0 6pt} table{border-collapse:collapse;width:100%} th,td{border:1px solid #c8ccd8;padding:5pt;text-align:left;vertical-align:top} th{background:#f3f4f8;font-size:9.5pt} ul,ol{margin:0 0 8pt;padding-left:18pt} li{margin-bottom:3pt} .lead{font-size:11pt} .meta{margin:10pt 0 4pt} .small{font-size:9.5pt;color:#596175} .url{color:#3d30c4} .official{background:#fff4dc;color:#9a6200;padding:6pt;font-size:10pt} .dnote{font-size:9.5pt;color:#596175;font-style:italic} .doc{border:1px solid #c8ccd8;border-radius:6pt;padding:8pt 12pt;margin:10pt 0;page-break-inside:avoid} .badge{border:1px solid #c8ccd8;border-radius:8pt;padding:1pt 6pt;font-size:8.5pt;font-weight:normal;text-transform:uppercase} .sigblock{margin-top:14pt;border-top:1px solid #c8ccd8;padding-top:8pt} .sigblock img{max-height:70pt;max-width:200pt} .sigrecord{border:1px solid #c8ccd8;border-radius:6pt;padding:8pt 12pt} .sigrecord img{max-height:80pt;max-width:220pt;display:block;margin-bottom:6pt} .disc{margin-top:16pt;border-top:1px solid #c8ccd8;padding-top:8pt;font-size:9.5pt;color:#596175}</style></head><body>'
    + body + '</body></html>';
  const blob = new Blob(['\ufeff', doc], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stampName = stamp.replace(/[:T]/g, '-').slice(0, 16);
  a.href = url;
  a.download = 'prep-selfhelp-' + pack.id + '-pack-' + stampName + '.doc';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Document pack downloaded as a Word-compatible .doc');
}

/* ---------- Free help & Legal Aid modal ---------- */
function renderHelpContacts() {
  const host = els.helpContacts;
  if (!host) return;
  host.textContent = '';
  SELFHELP_CONTACTS.forEach((c) => {
    const card = document.createElement('div');
    card.className = 'help-contact';
    const label = document.createElement('div');
    label.className = 'help-contact-label';
    const strong = document.createElement('strong');
    strong.textContent = c.label;
    label.appendChild(strong);
    card.appendChild(label);
    const detail = document.createElement('div');
    detail.className = 'help-contact-detail';
    detail.textContent = c.detail || '';
    card.appendChild(detail);
    const url = safeUrl(c.url);
    if (url) {
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = url;
      card.appendChild(a);
    }
    host.appendChild(card);
  });
}

function openHelpModal() {
  renderHelpContacts();
  if (els.helpModal) els.helpModal.hidden = false;
}
function closeHelpModal() { if (els.helpModal) els.helpModal.hidden = true; }

/* ---------- Canvas signature ---------- */
function clearSignPad() {
  const canvas = els.signCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#101828';
  state.signPad = { hasInk: false, drawing: false, last: null };
  if (els.signHint) els.signHint.textContent = 'Sign inside the box above with your mouse, finger or stylus.';
}

function initSignPad() {
  const canvas = els.signCanvas;
  if (!canvas) return;
  state.signPadReset = clearSignPad;
  clearSignPad();
  const ctx = canvas.getContext('2d');
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / Math.max(1, r.width)), y: (e.clientY - r.top) * (canvas.height / Math.max(1, r.height)) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    const p = pos(e);
    state.signPad = { hasInk: true, drawing: true, last: p, mid: p };
    ctx.fillStyle = '#101828';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
    ctx.fill();
    if (els.signHint) els.signHint.textContent = 'Looks good — add your name and tick the confirmation below.';
    if (els.signError) els.signError.hidden = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.signPad || !state.signPad.drawing) return;
    e.preventDefault();
    const p = pos(e);
    const last = state.signPad.last || p;
    const start = state.signPad.mid || last;
    const mid = { x: (last.x + p.x) / 2, y: (last.y + p.y) / 2 };
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.quadraticCurveTo(last.x, last.y, mid.x, mid.y);
    ctx.stroke();
    state.signPad.mid = mid;
    state.signPad.last = p;
  });
  const end = (e) => {
    if (!state.signPad || !state.signPad.drawing) return;
    state.signPad.drawing = false;
    try { if (e && e.pointerId !== undefined) canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

function openSignModal() {
  if (!shPack() || !state.selfhelp.saved) return;
  if (!els.signModal) return;
  clearSignPad();
  const saved = state.selfhelp.saved;
  const m = (state.selfhelp.matterData && state.selfhelp.matterData.matter) || {};
  els.signName.value = (saved.signature && saved.signature.name) || saved.fields.fullName || m.clientName || '';
  els.signConsent.checked = false;
  els.signError.hidden = true;
  els.signError.textContent = '';
  els.signModal.hidden = false;
  setTimeout(() => { try { els.signCanvas.focus({ preventScroll: true }); } catch { /* ignore */ } }, 40);
}

function closeSignModal() { if (els.signModal) els.signModal.hidden = true; }

async function applySelfHelpSignature() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved) return;
  const fail = (message) => { els.signError.textContent = message; els.signError.hidden = false; };
  if (!state.signPad || !state.signPad.hasInk) { fail('Draw your signature in the box first.'); return; }
  const name = (els.signName.value || '').trim().replace(/\s+/g, ' ');
  if (name.length < 2) { fail('Enter your full name as it appears on your ID.'); els.signName.focus(); return; }
  if (!els.signConsent.checked) { fail('Tick the confirmation box to apply your signature.'); return; }
  const dataUrl = els.signCanvas.toDataURL('image/png');
  if (!/^data:image\/png;base64,/.test(dataUrl) || dataUrl.length > 88_000) {
    fail('The signature image is too large. Select "Clear & redraw" and draw a simpler signature.');
    return;
  }
  const signedAt = new Date().toISOString();
  const hash = await sha256HexClient(dataUrl + '|' + name + '|' + signedAt);
  saved.signature = { dataUrl, name, signedAt, hash, method: 'canvas', confirmed: true };
  closeSignModal();
  renderSelfHelpSignBox();
  updateSelfHelpDocPreviews();
  setSelfHelpSaveState('saving');
  await saveSelfHelpNow();
  toast('Signature applied — it is embedded in the documents marked "Needs signature".');
}

/* --------------------------------------------------------------------------
   "Why Prep is different" and "Plans & pricing" modals
   (Public-first direction from the founding team's voice notes, Dec 2026.)
   -------------------------------------------------------------------------- */
const WHY_ICONS = ['i-shield', 'i-compass', 'i-vault', 'i-scale', 'i-users', 'i-lock'];

function renderWhyContent() {
  const host = els.whyContent;
  if (!host) return;
  host.textContent = '';
  SELFHELP_DIFFERENT.forEach((item, i) => {
    const row = document.createElement('div');
    row.className = 'why-item';
    const ic = document.createElement('span');
    ic.className = 'why-icon';
    ic.appendChild(svgIcon(WHY_ICONS[i % WHY_ICONS.length]));
    row.appendChild(ic);
    const body = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = item.title;
    body.appendChild(strong);
    const p = document.createElement('p');
    p.textContent = item.text;
    body.appendChild(p);
    row.appendChild(body);
    host.appendChild(row);
  });
}
function openWhyModal() { renderWhyContent(); if (els.whyModal) els.whyModal.hidden = false; }
function closeWhyModal() { if (els.whyModal) els.whyModal.hidden = true; }

function renderPricingContent() {
  if (els.pricingNote) els.pricingNote.textContent = PRICING_NOTE;
  const host = els.pricingContent;
  if (!host) return;
  host.textContent = '';

  // Public plans: what you get, what it costs (proposed; free during pilot).
  const grid = document.createElement('div');
  grid.className = 'pricing-grid';
  SELFHELP_PLANS.forEach((plan) => {
    const card = document.createElement('div');
    card.className = 'price-card' + (plan.featured ? ' is-featured' : '');
    const name = document.createElement('div');
    name.className = 'price-name';
    name.textContent = plan.name;
    card.appendChild(name);
    const amount = document.createElement('div');
    amount.className = 'price-amount';
    const strong = document.createElement('strong');
    strong.textContent = plan.price;
    amount.appendChild(strong);
    const per = document.createElement('span');
    per.textContent = plan.per;
    amount.appendChild(per);
    card.appendChild(amount);
    const tag = document.createElement('p');
    tag.className = 'price-tagline';
    tag.textContent = plan.tagline;
    card.appendChild(tag);
    const ul = document.createElement('ul');
    ul.className = 'price-features';
    (plan.features || []).forEach((f) => {
      const li = document.createElement('li');
      li.appendChild(svgIcon('i-check'));
      const s = document.createElement('span');
      s.textContent = f;
      li.appendChild(s);
      ul.appendChild(li);
    });
    card.appendChild(ul);
    const cta = document.createElement('span');
    cta.className = 'price-cta';
    cta.textContent = plan.cta;
    card.appendChild(cta);
    grid.appendChild(card);
  });
  host.appendChild(grid);

  // Attorney referral network (B2C2B): LPC-compliant flat software/directory fees — never a share of legal fees.
  const pwrap = document.createElement('div');
  pwrap.className = 'pricing-practice';
  const h3 = document.createElement('h3');
  h3.textContent = ATTORNEY_PANEL.title;
  pwrap.appendChild(h3);
  const pnote = document.createElement('p');
  pnote.textContent = ATTORNEY_PANEL.note;
  pwrap.appendChild(pnote);
  const list = document.createElement('div');
  list.className = 'practice-plans';
  ATTORNEY_PANEL.tiers.forEach((tier) => {
    const card = document.createElement('div');
    card.className = 'practice-plan';
    const title = document.createElement('div');
    const n = document.createElement('strong');
    n.textContent = tier.name + ' · ';
    const price = document.createElement('span');
    price.className = 'pp-price';
    price.textContent = tier.price + ' ' + tier.per;
    title.appendChild(n);
    title.appendChild(price);
    card.appendChild(title);
    list.appendChild(card);
  });
  pwrap.appendChild(list);
  const pilot = document.createElement('p');
  pilot.className = 'sh-map-note';
  pilot.textContent = ATTORNEY_PANEL.pilot;
  pwrap.appendChild(pilot);
  host.appendChild(pwrap);
}
function openPricingModal() { renderPricingContent(); if (els.pricingModal) els.pricingModal.hidden = false; }
function closePricingModal() { if (els.pricingModal) els.pricingModal.hidden = true; }

/* ---------- Attorney referral request (B2C2B: we send organised work to attorneys, never a fee share) ---------- */
function openReferralModal() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved || !state.selfhelp.matterId) return;
  if (!els.referralModal) return;
  const path = shCurrentPath(pack);
  const c = selfHelpChecklist(pack, saved);
  const m = (state.selfhelp.matterData && state.selfhelp.matterData.matter) || {};
  const client = (state.ws.clients || []).find((cl) => cl.id === m.clientId) || null;
  const host = els.referralSummary;
  host.textContent = '';
  const strong = document.createElement('strong');
  strong.textContent = (m.title || pack.title) + ' — ' + pack.title + (path ? ' / ' + path.label : '');
  host.appendChild(strong);
  const line1 = document.createElement('span');
  line1.textContent = 'Summary shared: your facts, the guided path and readiness (' + c.done + ' of ' + c.total + ' required items ticked) and your Vault document names. Your Vault document contents stay encrypted until you choose to give them to the attorney.';
  host.appendChild(line1);
  els.referralName.value = (client && client.name && client.name !== 'You' ? client.name : '') || '';
  els.referralEmail.value = (client && client.email) || '';
  els.referralPhone.value = (client && client.phone) || '';
  els.referralContact.value = 'email';
  els.referralNote.value = '';
  els.referralConsent.checked = false;
  els.referralError.hidden = true;
  els.referralError.textContent = '';
  els.referralResult.hidden = true;
  els.referralResult.textContent = '';
  els.referralSend.hidden = false;
  els.referralSend.disabled = true;
  els.referralCancel.textContent = 'Cancel';
  els.referralModal.hidden = false;
  setTimeout(() => { try { els.referralName.focus({ preventScroll: true }); } catch { /* ignore */ } }, 40);
}
function closeReferralModal() { if (els.referralModal) els.referralModal.hidden = true; }
function updateReferralSend() { if (els.referralSend && !els.referralResult.textContent) els.referralSend.disabled = !els.referralConsent.checked; }

async function sendReferralRequest() {
  if (!els.referralConsent.checked) return;
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved || !state.selfhelp.matterId) return;
  const name = (els.referralName.value || '').trim();
  const email = (els.referralEmail.value || '').trim();
  const phone = (els.referralPhone.value || '').trim();
  const fail = (msg) => { els.referralError.textContent = msg; els.referralError.hidden = false; };
  if (name.length < 2) { fail('Add your name so the attorney knows who to ask for.'); els.referralName.focus(); return; }
  if (!email && !phone) { fail('Add an email address or phone number so an attorney can contact you.'); els.referralEmail.focus(); return; }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fail('That email address does not look valid.'); els.referralEmail.focus(); return; }
  els.referralError.hidden = true;
  els.referralSend.disabled = true;
  try {
    const data = await api('/referral', { method: 'POST', body: {
      matterId: state.selfhelp.matterId, packId: pack.id, consent: true,
      preferredContact: els.referralContact.value || 'email',
      note: (els.referralNote.value || '').trim(),
      contact: { name, email, phone },
    } });
    els.referralResult.hidden = false;
    els.referralResult.textContent = 'Referral request received — reference ' + (data.referralId || '') + '. Prep will pass your summary to a panel attorney or legal clinic, who will contact you using your preferred method. Keep going with your guided path in the meantime, and download your attorney handover dossier to take along.';
    els.referralSend.hidden = true;
    els.referralCancel.textContent = 'Done';
    // Keep local data in step with the contact details just saved.
    if (state.selfhelp.matterData && state.selfhelp.matterData.matter) state.selfhelp.matterData.matter.clientName = name;
    state.ws.clientsLoaded = false;
    ensureClients(true).then(renderClients).catch(() => {});
    toast('Attorney referral request sent.');
  } catch (err) {
    if (err && err.locked) { lockApp('Your session expired. Enter your PIN to continue.'); return; }
    fail((err && err.message) || 'Could not send the referral request. Please try again.');
    els.referralSend.disabled = false;
  }
}

/* ---------- Lawyer handover: what the person takes to a lawyer or Legal Aid SA ---------- */
async function exportLawyerHandover() {
  const pack = shPack();
  const saved = state.selfhelp.saved;
  if (!pack || !saved) return;
  const path = shCurrentPath(pack);
  const c = selfHelpChecklist(pack, saved);
  const md = state.selfhelp.matterData || {};
  const m = md.matter || {};
  const client = (state.ws.clients || []).find((cl) => cl.id === m.clientId) || null;
  if (!Array.isArray(state.selfhelp.vaultFiles)) await loadSelfHelpVaultFiles();
  const files = state.selfhelp.vaultFiles || [];
  const esc = escapeHtml;
  const stamp = new Date().toISOString();
  const person = saved.signature ? saved.signature.name : (saved.fields.fullName || m.clientName || (client && client.name) || '');
  let body = '';
  body += '<h1>Lawyer handover summary</h1>';
  body += '<p class="lead"><strong>Prepared by the person with Prep for a lawyer or Legal Aid SA.</strong> This is a summary of the person\'s own instructions — not legal advice and not a legal document. Verify everything with the client and the original documents.</p>';
  body += '<table class="meta">'
    + '<tr><th>Person</th><td>' + esc(person || 'Not stated') + '</td><th>Matter</th><td>' + esc(m.title || '') + '</td></tr>'
    + '<tr><th>Contact</th><td>' + esc([client && client.email, client && client.phone].filter(Boolean).join(' · ') || 'Not stated') + '</td><th>Type / forum</th><td>' + esc([m.matterType, m.forum].filter(Boolean).join(' · ') || 'Not stated') + '</td></tr>'
    + '<tr><th>Generated</th><td>' + esc(stamp) + '</td><th>Language</th><td>' + esc(m.language === 'af' ? 'Afrikaans' : 'English') + '</td></tr></table>';
  body += '<h2>1. What the person says happened</h2><p>' + esc(String(m.facts || 'No narrative was supplied.').slice(0, 3500)).replace(/\r?\n/g, '<br>') + '</p>';
  if (Array.isArray(saved.chronology) && saved.chronology.length) {
    body += '<h3>Chronology supplied by the person (from their own messages / notes)</h3><ul>' + saved.chronology.slice(0, 40).map((ev) => '<li><strong>' + esc(ev.date) + '</strong> — ' + esc(String(ev.text || '').slice(0, 300)) + '</li>').join('') + '</ul>';
  }
  const filled = (pack.fields || []).map((f) => ({ label: String(f.label || f.id).replace(/\s*\*$/, ''), value: String(saved.fields[f.id] || '').trim() })).filter((x) => x.value);
  if (filled.length) {
    body += '<h2>2. Details supplied by the person</h2><table class="kv">' + filled.map((x) => '<tr><th>' + esc(x.label) + '</th><td>' + esc(x.value.slice(0, 1200)).replace(/\r?\n/g, '<br>') + '</td></tr>').join('') + '</table>';
  }
  body += '<h2>3. Self-Help path chosen so far</h2>';
  body += '<p><strong>' + esc(pack.title) + '</strong> — ' + esc(path.label) + '<br>' + esc(pack.court) + '</p>';
  body += '<p><strong>Deadline:</strong> ' + esc(path.deadline.label) + ' — ' + esc(path.deadline.text) + '</p>';
  body += '<p><strong>Readiness:</strong> ' + c.done + ' of ' + c.total + ' required items ticked.' + (c.requiredMissing ? ' Still outstanding: ' + esc(c.missingLabels.join('; ')) + '.' : ' All required items ticked.') + '</p>';
  body += '<h3>Legal requirements ticked</h3><ul class="check">' + c.tasks.map((t, i) => '<li>' + (saved.checks['req-' + i] === 'yes' ? '&#9745;' : '&#9744;') + ' ' + esc(t) + '</li>').join('') + '</ul>';
  body += '<h3>Documents on hand / still needed</h3><ul class="check">' + c.docs.map((d) => {
    const st = saved.docs[d.id];
    const have = st === 'yes' || st === 'auto';
    const status = have ? (st === 'auto' ? '[FOUND IN VAULT]' : '[ON HAND]') : (d.required ? '[MISSING]' : '[OPTIONAL]');
    return '<li>' + (have ? '&#9745;' : '&#9744;') + ' <strong>' + esc(status) + '</strong> ' + esc(d.label) + '</li>';
  }).join('') + '</ul>';
  body += '<h2>4. Documents in the person\'s encrypted Vault</h2>';
  body += files.length
    ? '<ul>' + files.map((f) => '<li>' + esc(f.name || 'Document') + ' <span class="small">(' + esc(f.folder || 'General') + ' · ' + esc(f.dataset || 'General') + ' · ' + fmtNum(f.chars || 0) + ' characters' + (f.matterId && f.matterId === state.selfhelp.matterId ? ' · linked to this matter' : '') + ')</span></li>').join('') + '</ul><p class="small">Only extracted text is stored (encrypted, AES-256-GCM, Firestore Johannesburg). The original files remain with the person — ask for the originals.</p>'
    : '<p>No documents have been uploaded to the Vault yet.</p>';
  body += '<h2>5. Signature</h2>';
  body += saved.signature
    ? '<p>The person signed the Self-Help pack on the canvas on ' + esc(saved.signature.signedAt) + ' (simple electronic signature; SHA-256 ' + esc(saved.signature.hash) + '). An affidavit must still be sworn or affirmed before a commissioner of oaths.</p>'
    : '<p>The Self-Help pack has not been signed yet.</p>';
  body += '<h2>6. Questions to ask the lawyer before paying</h2><ol>' + HANDOVER_QUESTIONS.map((q) => '<li>' + esc(q) + '</li>').join('') + '</ol>';
  body += '<h2>7. How to find a lawyer</h2><ul>'
    + '<li><strong>Legal Aid SA</strong> — Advice Line 0800 110 110 (weekdays) · legal-aid.co.za. Free advice, and free representation if you qualify after a means test.</li>'
    + '<li><strong>Legal Practice Council</strong> — lpc.org.za (list of legal practitioners and firms; +27 (0)10 001 8500) to check that an attorney or advocate is admitted.</li>'
    + '<li><strong>Law Society of South Africa</strong> — lssa.org.za — getting legal assistance, pro bono and “Find a Legal Practitioner”.</li>'
    + '<li><strong>University law clinics &amp; advice offices</strong> — free or low-cost help with forms and advice.</li>'
    + '</ul><p class="small">Ask about the first consultation fee in advance. Take your ID, this summary, the documents listed above and any court papers.</p>';
  body += '<div class="disc"><strong>Important.</strong> ' + esc(SELFHELP_DISCLAIMER) + ' This handover was prepared by the person with Prep and has not been checked by a lawyer.</div>';
  const doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Lawyer handover — ' + esc(m.title || pack.title) + '</title>'
    + '<style>body{font-family:Calibri,Arial,sans-serif;color:#141824;font-size:11.5pt;line-height:1.55} h1{font-size:18pt;margin:0 0 6pt} h2{font-size:13pt;margin:16pt 0 6pt;border-bottom:1px solid #c8ccd8;padding-bottom:3pt} h3{font-size:11.5pt;margin:10pt 0 4pt} p{margin:0 0 6pt} table{border-collapse:collapse;width:100%} th,td{border:1px solid #c8ccd8;padding:5pt;text-align:left;vertical-align:top} th{background:#f3f4f8;font-size:9.5pt} .kv th{width:28%} ul,ol{margin:0 0 8pt;padding-left:18pt} li{margin-bottom:3pt} .lead{font-size:11pt} .meta{margin:10pt 0 4pt} .small{font-size:9.5pt;color:#596175} .disc{margin-top:16pt;border-top:1px solid #c8ccd8;padding-top:8pt;font-size:9.5pt;color:#596175}</style></head><body>'
    + body + '</body></html>';
  const blob = new Blob(['\ufeff', doc], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'prep-lawyer-handover-' + pack.id + '-' + stamp.replace(/[:T]/g, '-').slice(0, 16) + '.doc';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Lawyer handover summary downloaded — give it to an attorney or Legal Aid SA.');
}

/* --------------------------------------------------------------------------
   Chronology & deadlines + Contract shield (deterministic, browser-side)
   -------------------------------------------------------------------------- */
const CHRONO_MONTHS = {
  january: 1, jan: 1, januarie: 1, february: 2, feb: 2, februarie: 2, march: 3, mar: 3, maart: 3, april: 4, apr: 4,
  may: 5, mei: 5, june: 6, jun: 6, junie: 6, july: 7, jul: 7, julie: 7, august: 8, aug: 8, augustus: 8,
  september: 9, sep: 9, sept: 9, october: 10, oct: 10, oktober: 10, november: 11, nov: 11, december: 12, dec: 12, desember: 12,
};

function pad2(n) { return String(n).padStart(2, '0'); }
function isoFromYmd(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return '';
  return y + '-' + pad2(m) + '-' + pad2(d);
}

function findDateInLine(line) {
  let m = line.match(/\b(20\d{2})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/);
  if (m) { const iso = isoFromYmd(Number(m[1]), Number(m[2]), Number(m[3])); if (iso) return { iso, token: m[0] }; }
  m = line.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);
  if (m) {
    let y = Number(m[3]);
    if (y < 100) y += 2000;
    const iso = isoFromYmd(y, Number(m[2]), Number(m[1]));
    if (iso) return { iso, token: m[0] };
  }
  m = line.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-zÀ-ÿ]+)\.?,?\s+(20\d{2})\b/);
  if (m) { const mo = CHRONO_MONTHS[m[2].toLowerCase()]; if (mo) { const iso = isoFromYmd(Number(m[3]), mo, Number(m[1])); if (iso) return { iso, token: m[0] }; } }
  m = line.match(/\b([A-Za-zÀ-ÿ]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/);
  if (m) { const mo = CHRONO_MONTHS[m[1].toLowerCase()]; if (mo) { const iso = isoFromYmd(Number(m[3]), mo, Number(m[2])); if (iso) return { iso, token: m[0] }; } }
  return null;
}

/** Pull dated events out of WhatsApp exports, emails or notes (English & Afrikaans dates). */
function buildChronologyEvents(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const events = [];
  let current = null;
  let attached = 0;
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const hit = findDateInLine(line);
    if (hit) {
      let eventText = line.replace(hit.token, ' ')
        .replace(/^\[?\s*[\d:.,\/\- ]+\s*\]?\s*[-–—]?\s*/, '')
        .replace(/^[-–—:]\s*/, '').replace(/\s+/g, ' ').trim();
      if (!eventText) eventText = line;
      current = { date: hit.iso, text: eventText.slice(0, 420) };
      attached = 0;
      events.push(current);
    } else if (current && attached < 2 && line.length > 2) {
      current.text = (current.text + ' ' + line.slice(0, 140)).slice(0, 480);
      attached++;
    }
  }
  events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const out = [];
  const seen = new Set();
  for (const ev of events) {
    const key = ev.date + '|' + ev.text.slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ date: ev.date, text: ev.text.slice(0, 500) });
    if (out.length >= 80) break;
  }
  return out;
}

/* ---------- Chronology & deadlines modal ---------- */
function initDeadlineTypes() {
  if (!els.dlType || els.dlType.options.length) return;
  SELFHELP_DEADLINES.forEach((r) => {
    const o = document.createElement('option');
    o.value = r.id;
    o.textContent = r.label;
    els.dlType.appendChild(o);
  });
}

function calcDeadline() {
  const rule = SELFHELP_DEADLINES.find((r) => r.id === (els.dlType && els.dlType.value || ''));
  const host = els.dlResult;
  if (!rule || !host) return;
  host.hidden = false;
  host.textContent = '';
  const card = document.createElement('div');
  card.className = 'tool-result-card';
  const strong = document.createElement('strong');
  const p = document.createElement('div');
  const sub = document.createElement('span');
  sub.className = 'tool-sub';
  if (!rule.days && !rule.weeks && !rule.months && !rule.years) {
    strong.textContent = 'No fixed deadline';
    p.textContent = rule.note;
    sub.textContent = 'General information — confirm with the CCMA, the court or your lawyer.';
  } else {
    const val = (els.dlDate && els.dlDate.value) || '';
    const base = val ? new Date(val + 'T12:00:00') : null;
    if (!base || Number.isNaN(base.getTime())) {
      card.classList.add('is-warn');
      strong.textContent = 'Choose the date of the event first.';
      card.appendChild(strong);
      host.appendChild(card);
      return;
    }
    const end = new Date(base.getTime());
    if (rule.days) end.setDate(end.getDate() + rule.days);
    if (rule.weeks) end.setDate(end.getDate() + rule.weeks * 7);
    if (rule.months) end.setMonth(end.getMonth() + rule.months);
    if (rule.years) end.setFullYear(end.getFullYear() + rule.years);
    const period = rule.days ? rule.days + ' calendar days' : rule.weeks ? rule.weeks + ' weeks' : rule.months ? rule.months + ' months' : rule.years + ' years';
    strong.textContent = 'On or before ' + fmtDate(end.toISOString()) + ' (' + period + ' from ' + fmtDate(base.toISOString()) + ')';
    p.textContent = rule.note;
    sub.textContent = 'Calculator only — count the days yourself and confirm the rule with the CCMA, the court, the Master\'s Office or your lawyer.';
  }
  card.appendChild(strong);
  card.appendChild(p);
  card.appendChild(sub);
  host.appendChild(card);
}

function renderChronologyResult() {
  const host = els.chronoResult;
  if (!host) return;
  const saved = state.selfhelp.saved;
  const events = saved && Array.isArray(saved.chronology) ? saved.chronology : [];
  if (els.chronoDownload) els.chronoDownload.hidden = events.length === 0;
  host.hidden = false;
  host.textContent = '';
  const card = document.createElement('div');
  card.className = 'tool-result-card' + (events.length ? '' : ' is-warn');
  const strong = document.createElement('strong');
  if (!events.length) {
    strong.textContent = 'No dated events yet';
    card.appendChild(strong);
    const p = document.createElement('div');
    p.textContent = saved
      ? 'Paste a WhatsApp export or notes above and choose “Build chronology”. Lines with a date become timeline entries; the two lines after a date are added as context.'
      : 'Open a guided path first — the chronology is saved to your matter and included in your attorney handover.';
    card.appendChild(p);
    host.appendChild(card);
    return;
  }
  strong.textContent = events.length + ' dated event' + (events.length === 1 ? '' : 's') + ' found (saved to your matter)';
  card.appendChild(strong);
  const list = document.createElement('ol');
  list.className = 'tool-list';
  events.forEach((ev) => {
    const li = document.createElement('li');
    li.className = 'tool-item';
    const head = document.createElement('div');
    head.className = 'tool-item-head';
    const date = document.createElement('span');
    date.className = 'tool-item-date';
    date.textContent = ev.date + ' · ' + fmtDate(ev.date + 'T12:00:00');
    head.appendChild(date);
    li.appendChild(head);
    const txt = document.createElement('div');
    txt.className = 'tool-item-text';
    txt.textContent = ev.text;
    li.appendChild(txt);
    list.appendChild(li);
  });
  card.appendChild(list);
  const sub = document.createElement('span');
  sub.className = 'tool-sub';
  const files = state.selfhelp.vaultFiles || [];
  sub.textContent = (files.length ? files.length + ' document' + (files.length === 1 ? '' : 's') + ' in your Vault will be listed as evidence. ' : '') + 'Each entry comes from your own messages — verify the dates against the originals.';
  card.appendChild(sub);
  host.appendChild(card);
}

function openDatesModal() {
  if (!els.datesModal) return;
  initDeadlineTypes();
  if (!els.dlDate.value) els.dlDate.value = new Date().toISOString().slice(0, 10);
  if (els.dlResult) els.dlResult.hidden = true;
  if (els.chronoResult) els.chronoResult.hidden = true;
  if (els.chronoDownload) els.chronoDownload.hidden = !(state.selfhelp.saved && (state.selfhelp.saved.chronology || []).length);
  renderChronologyResult();
  els.datesModal.hidden = false;
}
function closeDatesModal() { if (els.datesModal) els.datesModal.hidden = true; }

function buildChronologyFromInput() {
  const saved = state.selfhelp.saved;
  if (!saved || !state.selfhelp.matterId) { toast('Open a guided path first — the chronology is saved to your matter.'); return; }
  const text = (els.chronoInput && els.chronoInput.value) || '';
  if (text.trim().length < 8) { toast('Paste some text with dates first.'); els.chronoInput.focus(); return; }
  const events = buildChronologyEvents(text);
  saved.chronology = events;
  renderChronologyResult();
  scheduleSelfHelpSave();
  if (!events.length) toast('No dates were recognised. Try lines like 12/11/2026 or 12 November 2026.');
  else toast(events.length + ' dated event' + (events.length === 1 ? '' : 's') + ' saved to your chronology.');
}

async function loadChronologyFile(file) {
  if (!file) return;
  try {
    const text = await extractFileText(file);
    els.chronoInput.value = String(text || '').slice(0, 60000);
    toast(file.name + ' loaded — choose “Build chronology”.');
  } catch (err) { toast(file.name + ': ' + (err && err.message ? err.message : 'could not be read.')); }
  finally { if (els.chronoFile) els.chronoFile.value = ''; }
}

function downloadChronologyDoc() {
  const saved = state.selfhelp.saved;
  const pack = shPack();
  if (!saved || !pack) return;
  const events = Array.isArray(saved.chronology) ? saved.chronology : [];
  if (!events.length) { toast('Build a chronology first.'); return; }
  const m = (state.selfhelp.matterData && state.selfhelp.matterData.matter) || {};
  const files = state.selfhelp.vaultFiles || [];
  const esc = escapeHtml;
  const stamp = new Date().toISOString();
  let body = '<h1>Chronology &amp; evidence summary</h1>';
  body += '<p class="lead">Prepared by the person with Prep from their own messages, notes and documents — not legal advice. Verify every date against the original document or message before relying on it.</p>';
  body += '<table class="meta"><tr><th>Matter</th><td>' + esc(m.title || pack.title) + '</td><th>Guided path</th><td>' + esc(pack.title) + '</td></tr><tr><th>Generated</th><td>' + esc(stamp) + '</td><th>Events</th><td>' + events.length + '</td></tr></table>';
  body += '<h2>Chronology</h2><table><thead><tr><th style="width:22%">Date</th><th>Event (from the person\'s own messages / notes)</th></tr></thead><tbody>';
  events.forEach((ev) => { body += '<tr><td>' + esc(ev.date) + '<br><span class="small">' + esc(fmtDate(ev.date + 'T12:00:00')) + '</span></td><td>' + esc(ev.text).replace(/\r?\n/g, '<br>') + '</td></tr>'; });
  body += '</tbody></table>';
  body += '<h2>Documents in the encrypted Vault (evidence list)</h2>';
  body += files.length
    ? '<ul>' + files.map((f) => '<li>' + esc(f.name || 'Document') + ' <span class="small">(' + esc(f.folder || 'General') + ' · ' + esc(f.dataset || 'General') + ' · ' + fmtNum(f.chars || 0) + ' characters)</span></li>').join('') + '</ul><p class="small">The originals remain with the person — attach them to the bundle separately.</p>'
    : '<p>No documents in the Vault yet.</p>';
  body += '<div class="disc"><strong>Important.</strong> ' + esc(SELFHELP_DISCLAIMER) + '</div>';
  const doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Chronology — ' + esc(m.title || pack.title) + '</title>'
    + '<style>body{font-family:Calibri,Arial,sans-serif;color:#141824;font-size:11.5pt;line-height:1.55} h1{font-size:18pt;margin:0 0 6pt} h2{font-size:13pt;margin:16pt 0 6pt;border-bottom:1px solid #c8ccd8;padding-bottom:3pt} p{margin:0 0 6pt} table{border-collapse:collapse;width:100%} th,td{border:1px solid #c8ccd8;padding:5pt;text-align:left;vertical-align:top} th{background:#f3f4f8;font-size:9.5pt} ul{margin:0 0 8pt;padding-left:18pt} li{margin-bottom:3pt} .lead{font-size:11pt} .meta{margin:10pt 0 4pt} .small{font-size:9.5pt;color:#596175} .disc{margin-top:16pt;border-top:1px solid #c8ccd8;padding-top:8pt;font-size:9.5pt;color:#596175}</style></head><body>'
    + body + '</body></html>';
  const blob = new Blob(['\ufeff', doc], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'prep-chronology-' + pack.id + '-' + stamp.replace(/[:T]/g, '-').slice(0, 16) + '.doc';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Chronology downloaded as a Word-compatible .doc');
}

/* ---------- Contract & lease shield check modal ---------- */
function openShieldModal() {
  if (!els.shieldModal) return;
  if (els.shieldResult) els.shieldResult.hidden = true;
  if (els.shieldNote) els.shieldNote.textContent = 'Scanned in your browser — nothing is sent to the AI.';
  els.shieldModal.hidden = false;
  setTimeout(() => { try { els.shieldInput.focus({ preventScroll: true }); } catch { /* ignore */ } }, 40);
}
function closeShieldModal() { if (els.shieldModal) els.shieldModal.hidden = true; }

function runShieldCheck() {
  const host = els.shieldResult;
  if (!host) return;
  const text = String((els.shieldInput && els.shieldInput.value) || '').trim();
  host.hidden = false;
  host.textContent = '';
  if (text.length < 40) {
    const warn = document.createElement('div');
    warn.className = 'tool-result-card is-warn';
    const s = document.createElement('strong');
    s.textContent = 'Paste the contract text first (at least a few sentences).';
    warn.appendChild(s);
    host.appendChild(warn);
    if (els.shieldInput) els.shieldInput.focus();
    return;
  }
  const words = text.split(/\s+/).filter(Boolean).length;
  const found = [];
  SHIELD_RULES.forEach((rule) => {
    const m = text.match(rule.pattern);
    if (m) found.push({ rule, excerpt: m[0].replace(/\s+/g, ' ').slice(0, 120) });
  });
  const order = { high: 0, check: 1, info: 2 };
  found.sort((a, b) => order[a.rule.level] - order[b.rule.level]);
  const card = document.createElement('div');
  card.className = 'tool-result-card' + (found.length && found.some((f) => f.rule.level === 'high') ? ' is-warn' : (found.length ? '' : ' is-ok'));
  const strong = document.createElement('strong');
  strong.textContent = found.length
    ? found.length + ' clause' + (found.length === 1 ? '' : 's') + ' to look at before you sign'
    : 'No common red-flag clauses found';
  card.appendChild(strong);
  const p = document.createElement('div');
  p.textContent = found.length
    ? 'Read each clause in the full contract. Red items are serious red flags; amber and purple items are clauses to check carefully. General information only — get advice before signing.'
    : 'Prep did not find the common warning clauses it looks for. Still read every clause — especially about money, deposits, notice, cancellation and liability — and get advice before you sign.';
  card.appendChild(p);
  const sub = document.createElement('span');
  sub.className = 'tool-sub';
  sub.textContent = words + ' words scanned in your browser — nothing was sent to the AI. This is a checklist, not a legal opinion.';
  card.appendChild(sub);
  if (found.length) {
    const list = document.createElement('ul');
    list.className = 'tool-list';
    found.forEach((f) => {
      const li = document.createElement('li');
      li.className = 'tool-item tool-item--' + f.rule.level;
      const label = document.createElement('span');
      label.className = 'tool-item-label';
      label.textContent = (f.rule.level === 'high' ? 'Red flag: ' : f.rule.level === 'check' ? 'Check: ' : 'Note: ') + f.rule.label;
      li.appendChild(label);
      const expl = document.createElement('p');
      expl.textContent = f.rule.text;
      li.appendChild(expl);
      const quote = document.createElement('span');
      quote.className = 'tool-item-quote';
      quote.textContent = '“' + f.excerpt + '…”';
      li.appendChild(quote);
      list.appendChild(li);
    });
    card.appendChild(list);
  }
  host.appendChild(card);
  if (els.shieldNote) els.shieldNote.textContent = found.length + ' clause' + (found.length === 1 ? '' : 's') + ' flagged · ' + words + ' words scanned in your browser.';
}

/* --------------------------------------------------------------------------
   Pointer spotlight + 3D tilt (IONITY-style): cards glow where the pointer is,
   and option cards / tabs tilt toward the person. Disabled for touch/reduced motion.
   -------------------------------------------------------------------------- */
function initSpotlight() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(pointer: fine)').matches) return;
  // Spotlight follows the pointer on every interactive block; tabs, cards and display
  // headlines tilt in 3D towards it (subtle, never on touch or reduced-motion devices).
  const spotSel = '.option-card, .tab, .track-card, .card, .sh-hero, .sh-card, .sh-path, .sh-pack, .client-card, .audit-card, .draft-history-item, .summary-tile, .review-card, .brief-card, .filing-card, .filing-summary, .guide-card, .tool-block, .price-card, .matter-bar, .starter, .draft-output, .pin-card, .composer, .pill-btn';
  const tiltSel = '.option-card, .track-card, .tab, .card, .sh-hero, .sh-card, .client-card, .brief-card, .filing-card, .filing-summary, .review-card, .audit-card, .guide-card, .draft-output, .tool-block, .price-card';
  const textSel = '.gate-title, .page-head h1, .chat-empty h2, .guide-home h2, .practice-home h2';
  const allSel = spotSel + ', ' + textSel;
  const maxTilt = (el) => {
    if (el.matches('.option-card')) return 7;
    if (el.matches('.track-card, .tab')) return 5;
    if (el.matches(textSel)) return 3;
    if (el.matches('.card, .sh-hero, .sh-card, .guide-card, .tool-block, .price-card, .filing-card, .filing-summary')) return 2.2;
    return 2;
  };
  const reset = (el, text) => {
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
    if (text) { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); }
  };
  let raf = 0;
  let last = null;

  const apply = () => {
    raf = 0;
    const e = last;
    if (!e || !e.target || !e.target.closest) return;
    const el = e.target.closest(allSel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    if (el.matches(tiltSel) || el.matches(textSel)) {
      const max = maxTilt(el);
      el.style.setProperty('--ry', ((px - 0.5) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((0.5 - py) * 2 * max).toFixed(2) + 'deg');
    }
  };

  document.addEventListener('pointermove', (e) => {
    last = e;
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });

  document.addEventListener('pointerout', (e) => {
    const t = e.target;
    const el = t && t.closest ? t.closest(allSel) : null;
    if (el && (!e.relatedTarget || !el.contains(e.relatedTarget))) {
      reset(el, el.matches(textSel));
    }
  }, { passive: true });

  window.addEventListener('blur', () => {
    $$(allSel).forEach((el) => reset(el, el.matches(textSel)));
  });
}

/* --------------------------------------------------------------------------
   Init
   -------------------------------------------------------------------------- */
function init() {
  initTheme();
  const stored = loadStoredAuth();
  if (stored) setAuth(stored); else setAuth(null);

  // Default carousel options — the public (self-help) path is the default; legal practices switch on step 1.
  selectOption('clientType', 'Self-help (no lawyer)');
  selectOption('needs', 'Both');
  selectOption('selfhelpPack', 'notsure');
  state.carousel.touched = false;
  syncCarouselTrack();

  bindEvents();
  initSignPad();
  initOnboardingField();
  initSpotlight();
  initCarousel();
  renderAuthUI();
  renderSelectionTags();
  renderIntakeDocs();
  showView('onboarding');
  syncSendState();
  autoGrowChat();
}

init();
