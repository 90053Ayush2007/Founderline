import { matchCandidateFounder, MATCH_WEIGHTS, normalizeText } from './matching.mjs';
import { generateDraft, getPersonalizationSignals } from './drafts.mjs';
import { getBrowserStorage, loadWorkspace, saveWorkspace } from './storage.mjs';
import { validateStartupDataset } from './data-validation.mjs';
import { createSelfTestMailto, isValidEmailAddress } from './mailto.mjs';
import { buildWorkspaceExport } from './export.mjs';

const initialProfile = {
  isDemo: true,
  name: 'Aarav Demo',
  role: 'Early-career software engineer',
  city: 'Bengaluru',
  education: '',
  experience: '',
  skills: 'TypeScript, React, Python, product building',
  interests: 'Developer tools, Applied AI',
  project: '',
  target: 'Founding engineering, full-stack product work',
  testEmail: ''
};

const sampleState = () => ({
  page: 'overview',
  profile: { ...initialProfile },
  pipeline: [],
  drafts: {},
  selected: null,
  matchFilter: 'All',
  toast: '',
  recoveryRecords: []
});

let startups = [];
let dataError = '';
let dataWarnings = [];
const root = document.querySelector('#app');
let returnFocusAfterDrawerClose = false;
let drawerReturnTarget = null;
try {
  const response = await fetch(new URL('../data/startups.json', import.meta.url), { cache: 'no-store' });
  if (!response.ok) throw new Error(`Startup data could not be loaded (${response.status}).`);
  startups = await response.json();
  const validation = validateStartupDataset(startups);
  if (validation.errors.length) throw new Error(validation.errors.join(' '));
  dataWarnings = validation.warnings;
} catch (error) {
  dataError = error instanceof Error ? error.message : 'Startup data could not be loaded.';
  startups = [];
}

const storage = getBrowserStorage();
const loadedWorkspace = loadWorkspace(storage, sampleState(), startups);
let state = loadedWorkspace.state;
dataWarnings = [...dataWarnings, ...loadedWorkspace.warnings.filter((warning) => !warning.startsWith('Workspace schema'))];
const storageStatus = {
  available: loadedWorkspace.storageAvailable,
  warning: loadedWorkspace.warnings.filter((warning) => !warning.startsWith('Workspace schema')).join(' '),
  recoveryRaw: loadedWorkspace.recoveryRaw,
  recoveryBackupKey: null,
  sourceKey: loadedWorkspace.sourceKey
};
const founderCount = startups.reduce((count, company) => count + company.founders.length, 0);
const sourcedFounderCount = startups.reduce((count, company) => count + company.founders.filter((founder) => founder.background && founder.backgroundSourceUrl).length, 0);

const navItems = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'matches', label: 'Find founders', icon: 'compass' },
  { id: 'profile', label: 'Your profile', icon: 'user' },
  { id: 'pipeline', label: 'Outreach log', icon: 'inbox' },
  { id: 'methodology', label: 'Methodology', icon: 'book' }
];
const stageOptions = ['Saved', 'Draft', 'Ready for review', 'Test sent', 'Contacted', 'Replied', 'Follow-up required', 'Closed', 'Meeting', 'Paused'];
const stageClass = {
  'Saved': 'stage-saved',
  'Draft': 'stage-draft',
  'Ready for review': 'stage-review',
  'Test sent': 'stage-test',
  'Contacted': 'stage-contacted',
  'Replied': 'stage-replied',
  'Follow-up required': 'stage-follow-up',
  'Closed': 'stage-closed',
  'Meeting': 'stage-meeting',
  'Paused': 'stage-paused'
};
const iconPaths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1Z"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.6-3.3 3.2-5 7-5s6.4 1.7 7 5"/>',
  inbox: '<path d="M4 4h16v16H4z"/><path d="M4 13h4l1.5 2h5L16 13h4"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v4h16v-4"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>'
};

function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name] || iconPaths.spark}</svg>`;
}

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function persist() {
  const result = saveWorkspace(storage, state, { recoveryRaw: storageStatus.recoveryRaw, oldSourceKey: storageStatus.sourceKey });
  if (result.recoveryKey) {
    storageStatus.recoveryBackupKey = result.recoveryKey;
    storageStatus.recoveryRaw = '';
  }
  if (result.ok) {
    storageStatus.available = true;
    storageStatus.warning = '';
    storageStatus.recoveryRaw = '';
    storageStatus.sourceKey = null;
  } else {
    storageStatus.warning = result.reason === 'quota'
      ? 'Browser storage is full. Your recent changes remain on this page, but refresh could lose them; export a workspace backup before clearing old data.'
      : result.reason === 'unavailable'
        ? 'Browser storage is unavailable. Your changes remain in memory until this page closes; export a workspace backup.'
        : 'Workspace changes could not be saved. Your recent edits remain on this page; export a workspace backup before refreshing.';
  }
  syncPersistenceUI();
  return result.ok;
}

function syncPersistenceUI() {
  const indicator = document.querySelector('.local-indicator');
  if (indicator) {
    indicator.classList.toggle('local-warning', Boolean(storageStatus.warning));
    indicator.lastChild.textContent = storageStatus.warning ? ' Not saved' : ' Saved locally';
  }
  let notice = document.querySelector('.storage-notice');
  if (!storageStatus.warning) { notice?.remove(); return; }
  if (!notice) {
    notice = document.createElement('div');
    notice.className = 'storage-notice';
    notice.setAttribute('role', 'alert');
    const pageWrap = document.querySelector('.page-wrap');
    pageWrap?.prepend(notice);
  }
  notice.replaceChildren();
  const message = document.createElement('span');
  const title = document.createElement('strong');
  title.textContent = 'Workspace not fully saved';
  const detail = document.createElement('small');
  detail.textContent = `${storageStatus.warning}${storageStatus.recoveryRaw || storageStatus.recoveryBackupKey ? ' Original saved text is included in a recovery export.' : ''}`;
  message.append(title, detail);
  const exportButton = document.createElement('button');
  exportButton.className = 'button button-small button-secondary';
  exportButton.dataset.action = 'export-data';
  exportButton.textContent = 'Export workspace';
  notice.append(message, exportButton);
}

function notify(message) {
  state.toast = message;
  render();
  window.clearTimeout(notify.timeout);
  notify.timeout = window.setTimeout(() => {
    state.toast = '';
    render();
  }, 2600);
}

function matchFor(startup, founder) { return matchCandidateFounder(state.profile, startup, founder); }
function overlapsFor(startup, founder = startup.founders[0]) {
  return matchFor(startup, founder).signals.flatMap((signal) => signal.matches).slice(0, 5);
}
function scoreFor(startup, founder = startup.founders[0]) { return matchFor(startup, founder).score; }

function sortedStartups() {
  return [...startups].sort((a, b) => scoreFor(b) - scoreFor(a) || a.company.localeCompare(b.company));
}

function rankedPeople() {
  return startups.flatMap((startup) => startup.founders.map((founder) => ({ startup, founder })))
    .sort((a, b) => scoreFor(b.startup, b.founder) - scoreFor(a.startup, a.founder) || a.startup.company.localeCompare(b.startup.company) || a.founder.name.localeCompare(b.founder.name));
}

function findStartup(id) {
  return startups.find((startup) => startup.id === id);
}

function findFounder(startupId, founderIdOrName) {
  return findStartup(startupId)?.founders.find((person) => person.id === founderIdOrName || person.name === founderIdOrName);
}

function contactExists(startupId, founderIdOrName) {
  const founder = findFounder(startupId, founderIdOrName);
  if (!founder) return false;
  return state.pipeline.some((contact) => contact.candidateId === startupId && (contact.founderId === founder?.id || contact.founderName === founder?.name));
}

function getContact(startupId, founderIdOrName) {
  const founder = findFounder(startupId, founderIdOrName);
  if (!founder) return undefined;
  return state.pipeline.find((contact) => contact.candidateId === startupId && (contact.founderId === founder?.id || contact.founderName === founder?.name));
}

function getDraftKey(startupId, founderId) {
  return `${startupId}::${founderId}`;
}

function htmlAttr(value) {
  return esc(value).replace(/\n/g, '&#10;');
}

function appShell() {
  const active = navItems.find((item) => item.id === state.page) || (state.page === 'compose' ? { label: 'Review a draft' } : navItems[0]);
  const pipelineCount = state.pipeline.filter((contact) => contact.stage !== 'Paused').length;
  const persistenceWarning = storageStatus.warning ? `<div class="storage-notice" role="alert"><span><strong>Workspace not fully saved</strong><small>${esc(storageStatus.warning)}${storageStatus.recoveryRaw ? ' The original saved text is included in a recovery export.' : ''}</small></span><button class="button button-small button-secondary" data-action="export-data">Export workspace</button></div>` : '';
  const demoBanner = state.profile.isDemo ? `
    <div class="demo-banner" role="note">
      <span class="demo-banner-mark">${icon('spark', 16)}</span>
      <span><strong>Sample workspace</strong><span class="demo-banner-copy">Edit the example profile to make these matches yours. Startup facts are sourced; example profile details are not.</span></span>
      <button class="text-button demo-edit" data-page="profile">Edit profile ${icon('arrow', 15)}</button>
    </div>` : '';
  return `
    <div class="app-frame">
      <aside class="sidebar">
        <a class="brand" href="#overview" data-page="overview" aria-label="Founderline overview">
          <span class="brand-mark"><span></span></span>
          <span class="brand-name">founderline<span class="brand-period">.</span><small>THOUGHTFUL FIRST OUTREACH</small></span>
        </a>
        <div class="workspace-chip"><span class="workspace-avatar">${esc((state.profile.name || 'Y').slice(0, 1).toUpperCase())}</span><span><strong>${esc(state.profile.isDemo ? 'Sample workspace' : (state.profile.name || 'My workspace'))}</strong><small>Personal workspace</small></span><span class="workspace-dots">•••</span></div>
        <div class="nav-label">WORKSPACE</div>
        <nav class="main-nav" aria-label="Main navigation">
          ${navItems.map((item) => `<button class="nav-item ${state.page === item.id ? 'active' : ''}" data-page="${item.id}" aria-label="${esc(item.label)}" aria-current="${state.page === item.id ? 'page' : 'false'}">${icon(item.icon)}<span>${item.label}</span>${item.id === 'pipeline' && pipelineCount ? `<span class="nav-count">${pipelineCount}</span>` : ''}</button>`).join('')}
        </nav>
        <div class="sidebar-footer">
          <div class="privacy-note"><span class="privacy-dot"></span><span><strong>Private by default</strong><small>Your profile stays in this browser.</small></span></div>
          <button class="sidebar-help" data-page="methodology">About this project ${icon('arrow', 15)}</button>
          <div class="sidebar-version">FOUNDERLINE <span>·</span> LOCAL EDITION</div>
        </div>
      </aside>
      <main class="main-area">
        <header class="topbar">
          <div class="breadcrumbs"><span>Workspace</span>${icon('chevron', 14)}<strong>${active.label}</strong></div>
          <div class="topbar-actions"><span class="local-indicator ${storageStatus.warning ? 'local-warning' : ''}"><span></span> ${storageStatus.warning ? 'Not saved' : 'Saved locally'}</span><button class="avatar-button" data-page="profile" aria-label="Open profile">${esc((state.profile.name || 'Y').slice(0, 1).toUpperCase())}</button></div>
        </header>
        <div class="page-wrap">${persistenceWarning}${dataWarnings.length ? `<div class="data-notice" role="status">${esc(dataWarnings.join(' '))}</div>` : ''}${demoBanner}<div id="page-content">${renderPage()}</div></div>
      </main>
      <nav class="mobile-nav" aria-label="Mobile navigation">${navItems.filter((item) => ['overview', 'matches', 'pipeline', 'profile'].includes(item.id)).map((item) => `<button class="mobile-nav-item ${state.page === item.id ? 'active' : ''}" data-page="${item.id}" aria-label="${esc(item.label)}" aria-current="${state.page === item.id ? 'page' : 'false'}">${icon(item.icon, 19)}<span>${item.id === 'matches' ? 'Founders' : item.id === 'pipeline' ? 'Log' : item.label}</span></button>`).join('')}</nav>
      <div id="overlay-root"></div>
      ${state.toast ? `<div class="toast" role="status">${icon('check', 17)} ${esc(state.toast)}</div>` : ''}
    </div>`;
}

function pageTitle(eyebrow, title, description, action = '') {
  return `<div class="page-title-row"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p class="page-description">${description}</p></div>${action ? `<div class="title-actions">${action}</div>` : ''}</div>`;
}

function button(label, action, tone = 'primary', extra = '') {
  return `<button class="button button-${tone}" data-action="${action}" ${extra}>${label}</button>`;
}

function renderPage() {
  if (state.page === 'matches') return renderMatches();
  if (state.page === 'profile') return renderProfile();
  if (state.page === 'pipeline') return renderPipeline();
  if (state.page === 'methodology') return renderMethodology();
  if (state.page === 'compose') return renderCompose();
  return renderOverview();
}

function renderOverview() {
  const ranked = sortedStartups();
  const tracked = state.pipeline.length;
  const draftCount = Object.keys(state.drafts).length;
  const draftCountInLog = state.pipeline.filter((contact) => ['Draft', 'Ready for review'].includes(contact.stage)).length;
  const testHandoffs = state.pipeline.filter((contact) => contact.testHandoffAt || contact.testOpenedAt).length;
  const first = ranked[0];
  const firstPerson = first.founders[0];
  const firstOverlap = overlapsFor(first);
  const greeting = state.profile.isDemo ? 'A better first note starts with a real reason.' : `Good to have you here${state.profile.name ? `, ${esc(state.profile.name.split(' ')[0])}` : ''}.`;
  return `
    <section class="welcome-row">
      <div>${pageTitle('YOUR COLD-OUTREACH WORKSPACE', greeting, 'Build a short list of people you genuinely want to learn from. Start with a clear reason, write in your own voice, and keep every next step in one place.')}</div>
      <div class="welcome-actions">${button(`${icon('compass', 17)} Find founders`, 'go-matches', 'primary')}${button(`${icon('user', 17)} Edit profile`, 'go-profile', 'secondary')}</div>
    </section>
    <section class="hero-card">
      <div class="hero-copy"><div class="hero-kicker"><span class="hero-sun">${icon('spark', 16)}</span> A thoughtful first conversation</div><h2>Start with what<br />you <em>share.</em></h2><p>Founderline connects your own background to public, source-linked signals about Indian product startups. You choose who to contact and what to say.</p><div class="hero-footer"><span class="hero-step"><b>01</b> Explore</span><span class="hero-step-divider"></span><span class="hero-step"><b>02</b> Personalize</span><span class="hero-step-divider"></span><span class="hero-step"><b>03</b> Follow through</span></div></div>
      <div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit orbit-three"></div><div class="orbit-core"><span>you</span><i></i></div><div class="orbit-node node-one"><span class="node-initial">${esc(firstPerson.firstName.slice(0, 1))}</span><b>${esc(firstPerson.firstName)}</b><small>${esc(first.company)}</small></div><div class="orbit-node node-two"><span class="node-initial node-coral">P</span><b>Public signal</b><small>${esc(first.sector)}</small></div><div class="orbit-node node-three"><span class="node-initial node-gold">01</span><b>Shared ground</b><small>${firstOverlap.length ? esc(firstOverlap[0]) : 'Your interests'}</small></div><div class="art-caption">A good email begins with something true.</div></div>
    </section>
    <section class="stat-grid" aria-label="Workspace summary">
      <div class="stat-card"><div class="stat-icon stat-sage">${icon('compass')}</div><div class="stat-label">SOURCED FOUNDERS</div><div class="stat-value">${founderCount}<span>people</span></div><div class="stat-foot">Across ${startups.length} inspectable companies</div></div>
      <div class="stat-card"><div class="stat-icon stat-peach">${icon('mail')}</div><div class="stat-label">DRAFTS CREATED</div><div class="stat-value">${draftCount}<span>saved</span></div><div class="stat-foot">${draftCountInLog} in your outreach log</div></div>
      <div class="stat-card"><div class="stat-icon stat-blue">${icon('inbox')}</div><div class="stat-label">TEST HAND-OFFS</div><div class="stat-value">${testHandoffs}<span>opened</span></div><div class="stat-foot">Email app opened; send is unconfirmed</div></div>
      <div class="stat-card"><div class="stat-icon stat-sage">${icon('check')}</div><div class="stat-label">PEOPLE SAVED</div><div class="stat-value">${tracked}<span>tracked</span></div><div class="stat-foot">Statuses and notes are manual</div></div>
    </section>
    <section class="section-heading"><div><div class="eyebrow">A GOOD PLACE TO BEGIN</div><h2>Signals worth exploring</h2><p>Ranked on direct overlaps with facts in your profile.</p></div><button class="text-button" data-page="matches">See all ${startups.length} startups ${icon('arrow', 16)}</button></section>
    <section class="preview-grid">${ranked.slice(0, 3).map((startup, index) => previewCard(startup, index)).join('')}</section>
    <section class="bottom-callout"><div class="callout-symbol">${icon('check', 18)}</div><div><strong>Keep the first step small.</strong><p>Take one source, one genuine point of overlap, and one specific question into every conversation.</p></div><button class="text-button" data-page="methodology">See how matches work ${icon('arrow', 15)}</button></section>`;
}

function previewCard(startup, index) {
  const founder = startup.founders[0];
  const match = matchFor(startup, founder);
  const overlap = match.signals.flatMap((signal) => signal.matches);
  return `<article class="preview-card"><div class="preview-top"><span class="rank-number">0${index + 1}</span><span class="fit-pill">${match.score}% signal</span></div><div class="company-name-row"><span class="company-mark mark-${index % 5}">${esc(startup.company.slice(0, 1))}</span><span><strong>${esc(startup.company)}</strong><small>${esc(startup.sector)}</small></span></div><div class="preview-person"><span class="person-avatar avatar-${index % 5}">${esc(founder.firstName.slice(0, 1))}</span><span><strong>${esc(founder.name)}</strong><small>${esc(founder.role)}</small></span><button class="icon-button" data-action="details" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}" aria-label="View ${esc(founder.name)}">${icon('arrow', 16)}</button></div><div class="overlap-row">${overlap.length ? `<span class="overlap-dot"></span><span>${esc(overlap[0])} overlaps</span>` : `<span class="overlap-dot muted"></span><span>No direct overlap found yet</span>`}</div></article>`;
}

function renderMatches() {
  const allSectors = ['All', ...new Set(startups.map((startup) => startup.sector))];
  const ranked = rankedPeople();
  const filters = allSectors.map((sector) => `<button class="filter-chip ${state.matchFilter === sector ? 'active' : ''}" data-action="filter" data-filter="${esc(sector)}">${esc(sector)}</button>`).join('');
  return `
    ${pageTitle('THE FOUNDER INDEX', 'Find the right first conversation', 'Each score comes from direct overlap between your profile and published evidence. It describes relevance signals, not hiring odds.')}
    <section class="index-summary"><div class="index-summary-main"><span class="index-summary-icon">${icon('compass', 22)}</span><span><b>${startups.length} companies · ${founderCount} founders</b><small>People, backgrounds and company facts have their own source links.</small></span></div><span class="source-status"><span></span> ${sourcedFounderCount}/${founderCount} founder profiles sourced</span></section>
    <div class="matches-toolbar"><div class="search-field">${icon('search', 17)}<input id="match-search" type="search" placeholder="Search founders, companies, or background" aria-label="Search founders, companies, or background" /></div><span class="sort-note">${icon('spark', 16)} Ranked by stated interests, not hiring likelihood</span></div>
    <div class="filter-scroller"><div class="filter-list">${filters}</div></div>
    <section id="matches-list" class="matches-list">${ranked.map(({ startup, founder }, index) => matchCard(startup, founder, index)).join('')}<p class="matches-empty" id="matches-empty" hidden>No founders match this search and filter. Try another term or choose All.</p></section>
    <section class="index-footnote"><span>${icon('check', 17)}</span><div><strong>Good data beats a big list.</strong> These eight companies were chosen for clear India roots and distinct product or engineering problems. None of the sample founder emails are guessed.</div><a href="/METHODOLOGY.md" target="_blank" rel="noreferrer">Read the sourcing note ${icon('external', 14)}</a></section>`;
}

function matchCard(startup, founder, index) {
  const match = matchFor(startup, founder);
  const overlap = match.signals.flatMap((signal) => signal.matches);
  const tracked = contactExists(startup.id, founder.id);
  const description = match.hasDirectOverlap
    ? match.signals.map((signal) => `${esc(signal.label)}: ${signal.matches.map(esc).join(', ')}`).join(' · ')
    : 'No exact overlap in the profile and published evidence reviewed.';
  return `<article class="match-card" data-match-card data-sector="${esc(startup.sector)}" data-search="${esc(normalizeText(`${startup.company} ${startup.sector} ${startup.focus} ${founder.name} ${founder.role} ${founder.background}`))}">
      <div class="match-rank"><span class="rank-number">${String(index + 1).padStart(2, '0')}</span><span>RANK</span></div>
      <div class="match-company"><div class="company-name-row"><span class="company-mark mark-${index % 5}">${esc(startup.company.slice(0, 1))}</span><span><strong>${esc(startup.company)}</strong><small>${esc(startup.sector)}</small></span></div><p>${esc(startup.focus)}</p><div class="match-meta"><span>${icon('compass', 14)} India roots: ${esc(startup.city)}</span><a href="${esc(startup.sourceUrl)}" target="_blank" rel="noreferrer">${icon('external', 13)} Source</a></div></div>
      <div class="match-person"><span class="person-avatar avatar-${index % 5}">${esc(founder.firstName.slice(0, 1))}</span><span><strong>${esc(founder.name)}</strong><small>${esc(founder.role)}</small><small class="email-state">${icon('clock', 12)} Email not sourced</small></span></div>
      <div class="match-reason"><span class="fit-pill">${match.score}% relevance signal</span><p>${description}</p><small>${overlap.length ? `${overlap.length} direct overlap${overlap.length === 1 ? '' : 's'} · ${match.signals.reduce((sum, signal) => sum + signal.points, 0)}/100 weighted points` : 'Score is zero until a direct signal is found'}</small></div>
      <div class="match-actions"><button class="icon-button" data-action="details" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}" aria-label="Open ${esc(founder.name)} profile">${icon('external', 16)}</button><button class="button button-small button-secondary" data-action="${tracked ? 'compose' : 'add-contact'}" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}">${tracked ? 'Write a note' : `${icon('plus', 15)} Add to log`}</button></div>
    </article>`;
}

function renderProfile() {
  const profile = state.profile;
  return `
    ${pageTitle('YOUR STARTING POINT', 'Tell Founderline about you', 'Add only details you are comfortable using in a draft. A name, project, and education are optional; incomplete profiles still work.', button(`${icon('download', 16)} Export my data`, 'export-data', 'secondary'))}
    ${profile.isDemo ? `<div class="inline-notice notice-warm">${icon('spark', 17)} <span><strong>Example profile is active.</strong> The name, background and interests below are fictional placeholders. Replace them before using a draft.</span></div>` : ''}
    <form id="profile-form" class="profile-layout">
      <div class="profile-form-card"><div class="form-section-head"><span class="step-badge">01</span><div><h2>Your background</h2><p>A few specific facts give your note a point of view.</p></div></div>
        <div class="form-grid"><label class="field"><span>Your name <small>Optional</small></span><input name="name" maxlength="100" value="${htmlAttr(profile.name)}" placeholder="e.g. Aditi Shah" /></label><label class="field"><span>What do you do? <small>Optional</small></span><input name="role" maxlength="120" value="${htmlAttr(profile.role)}" placeholder="e.g. Final-year CS student" /></label><label class="field"><span>City or time zone <small>Optional</small></span><input name="city" maxlength="80" value="${htmlAttr(profile.city)}" placeholder="e.g. Bengaluru, India" /></label><label class="field"><span>Education (optional)</span><input name="education" maxlength="140" value="${htmlAttr(profile.education)}" placeholder="School and course, if relevant" /></label><label class="field field-full"><span>Skills <small>Separate with commas</small></span><input name="skills" maxlength="260" value="${htmlAttr(profile.skills)}" placeholder="e.g. React, Python, product design" /></label><label class="field field-full"><span>What are you curious about? <small>Separate with commas</small></span><input name="interests" maxlength="260" value="${htmlAttr(profile.interests)}" placeholder="e.g. developer tools, climate tech, fintech" /></label><label class="field field-full"><span>One project or experience you can discuss <small>Only include something true</small></span><textarea name="project" rows="4" maxlength="600" placeholder="What did you build, learn, or take ownership of?">${esc(profile.project)}</textarea></label><label class="field field-full"><span>What kind of role are you exploring? <small>Separate with commas</small></span><input name="target" maxlength="180" value="${htmlAttr(profile.target)}" placeholder="e.g. founding engineer, product engineering" /></label></div>
        <div class="form-grid experience-grid"><label class="field field-full"><span>Past company or relevant experience <small>Optional, include only what is useful</small></span><input name="experience" maxlength="200" value="${htmlAttr(profile.experience)}" placeholder="e.g. Internship at Acme, or a relevant role" /></label></div>
        <div class="form-actions"><button type="submit" class="button button-primary">Save profile ${icon('arrow', 16)}</button><span>Saved in this browser when local storage is available.</span></div>
      </div>
      <aside class="profile-side"><div class="profile-side-card"><div class="eyebrow">YOUR DETAILS, YOUR CALL</div><h3>Write like a person, not a pitch deck.</h3><p>Share enough to make a short note specific. Leave out anything you would not want in an email.</p><div class="profile-guideline"><span>01</span><p><strong>Be concrete.</strong><br />“Built a class scheduling app” says more than “passionate builder.”</p></div><div class="profile-guideline"><span>02</span><p><strong>Keep it yours.</strong><br />Drafts are starting points. Rewrite anything that does not sound like you.</p></div><div class="profile-guideline"><span>03</span><p><strong>Test safely.</strong><br />A test message can only be addressed to an inbox you enter for yourself.</p></div></div><div class="profile-test-card"><div class="profile-test-icon">${icon('mail', 18)}</div><div><strong>Your test inbox</strong><p>Used only when you ask to open a test draft in your email app.</p></div><input name="testEmail" form="profile-form" type="email" value="${htmlAttr(profile.testEmail)}" placeholder="you@example.com" /></div>
        <button type="button" class="text-button reset-sample" data-action="reset-profile">${state.profile.isDemo ? 'Restore sample profile' : 'Start over with the example profile'}</button></aside>
    </form>`;
}

function renderCompose() {
  const startup = findStartup(state.selected?.candidateId);
  if (!startup) {
    state.page = 'matches';
    return renderMatches();
  }
  const founder = findFounder(startup.id, state.selected?.founderId) || startup.founders[0];
  const key = getDraftKey(startup.id, founder.id);
  const draft = state.drafts[key] || generateDraft(state.profile, startup, founder);
  const match = matchFor(startup, founder);
  const personalization = getPersonalizationSignals(state.profile, startup, founder, match);
  const personalizationRows = personalization.map((signal) => `<li><span><b>${esc(signal.label)}</b><small>${esc(signal.evidence)}</small></span><p>${esc(signal.value)}</p></li>`).join('');
  const sourceEntries = [
    { url: startup.focusSourceUrl || startup.sourceUrl, name: startup.focusSourceName || startup.sourceName },
    { url: startup.sourceUrl, name: startup.sourceName },
    { url: founder.backgroundSourceUrl, name: founder.backgroundSourceName || 'Founder source' }
  ].filter((source) => source.url);
  const uniqueSources = [...new Map(sourceEntries.map((source) => [source.url, source])).values()];
  const signalLinks = uniqueSources.map((source) => `<a class="source-link" href="${esc(source.url)}" target="_blank" rel="noreferrer">${icon('external', 14)} ${esc(source.name || 'Public source')}</a>`).join('');
  const safeTest = state.profile.testEmail.trim();
  return `
    <div class="compose-back"><button class="text-button" data-action="back-matches">${icon('arrow', 15)} Back to founders</button><span class="compose-stage">DRAFT · FOR YOUR REVIEW</span></div>
    ${pageTitle('A NOTE THAT SOUNDS LIKE YOU', `Write to ${esc(founder.firstName)}`, `A draft for ${esc(founder.role)} at ${esc(startup.company)}. Check each detail, make it yours, and use the test flow to see it in your own inbox.`)}
    <div class="compose-layout">
      <form id="draft-form" class="compose-editor">
        <div class="compose-to-row"><div class="compose-recipient"><span class="person-avatar avatar-1">${esc(founder.firstName.slice(0, 1))}</span><span><small>TO</small><strong>${esc(founder.name)}</strong></span></div><div class="no-email-badge">${icon('clock', 14)} No verified email in sample</div></div>
        <label class="compose-field"><span>Subject</span><input name="subject" maxlength="150" value="${htmlAttr(draft.subject)}" required /></label>
        <label class="compose-field"><span>Message</span><textarea name="body" rows="16" maxlength="4000" required>${esc(draft.body)}</textarea></label>
        <div class="compose-editor-footer"><span>Plain text · ${draft.body.split(/\s+/).filter(Boolean).length} words</span><button type="button" class="text-button" data-action="copy-draft">${icon('download', 14)} Copy text</button></div>
        <div class="compose-actions"><button class="button button-primary" type="submit">Save draft ${icon('check', 16)}</button><button class="button button-secondary" type="button" data-action="send-test">${icon('mail', 16)} Open test email to me</button></div>
        <p class="no-send-note">Test hand-off only. This opens your email app addressed to the test inbox above; Founderline cannot confirm whether you send it. Founder addresses are never used.</p>
      </form>
      <aside class="compose-aside"><div class="evidence-card"><div class="eyebrow">WHY THIS IS PERSONAL</div><h3>${match.score}% relevance signal</h3><p class="evidence-caption">Deterministic overlap score · not a hiring likelihood</p>${match.signals.length ? `<ul class="personalization-list">${personalizationRows}</ul>` : `<p class="shared-fact neutral">No direct profile overlap yet. Add specific interests, skills, project details, or education to improve the match.</p><ul class="personalization-list">${personalizationRows}</ul>`}<div class="evidence-divider"></div><h4 class="evidence-subhead">Check the published evidence</h4>${signalLinks}</div>
        <div class="test-card"><div class="test-card-head"><div class="profile-test-icon">${icon('mail', 17)}</div><div><strong>Test to yourself</strong><p>Opens your email app with a [TEST] subject.</p></div></div><label class="field"><span>Saved test inbox</span><input id="test-email" type="email" value="${htmlAttr(safeTest)}" readonly aria-readonly="true" /></label>${safeTest ? '<small>The test action uses only this saved profile address.</small>' : '<small>Add your own email on Your profile before requesting a test hand-off.</small>'}<button type="button" class="text-button" data-page="profile">Update your test inbox ${icon('arrow', 14)}</button></div>
        <div class="truth-card">${icon('check', 18)}<span><strong>Source-led, human-edited.</strong><small>Company and founder evidence is linked. No opening or personal relationship is assumed.</small></span></div></aside>
    </div>`;
}

function renderPipeline() {
  const sorted = [...state.pipeline].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const testHandoffs = sorted.filter((contact) => contact.testHandoffAt || contact.testOpenedAt).length;
  const replied = sorted.filter((contact) => ['Replied', 'Meeting'].includes(contact.stage)).length;
  return `
    ${pageTitle('YOUR RELATIONSHIP LOG', 'Make follow-through feel easy', 'Update a stage yourself after an action outside Founderline. No delivery, reply, or meeting status is detected automatically.', button(`${icon('download', 16)} Export outreach log`, 'export-data', 'secondary'))}
    <div class="pipeline-notice">${icon('check', 17)} <span><strong>Manual by design.</strong> Founderline never sends to a founder or reads your inbox. “Test sent” is a status you set yourself only after you send the test from your email app.</span></div>
    <section class="pipeline-stats"><div><span>FOUNDERS SAVED</span><strong>${state.pipeline.length}</strong></div><div><span>DRAFTS CREATED</span><strong>${Object.keys(state.drafts).length}</strong></div><div><span>TEST HAND-OFFS OPENED</span><strong>${testHandoffs}</strong></div><div><span>REPLIES MARKED</span><strong>${replied}</strong></div></section>
    ${sorted.length ? `<section class="pipeline-table-wrap"><div class="pipeline-table-head"><strong>People</strong><span>Showing ${sorted.length} contact${sorted.length === 1 ? '' : 's'}</span></div><div class="pipeline-table"><div class="pipeline-row pipeline-header"><span>PERSON & COMPANY</span><span>STAGE</span><span>LAST UPDATED</span><span>NOTE</span><span></span></div>${sorted.map((contact, index) => pipelineRow(contact, index)).join('')}</div></section>` : `<section class="empty-state"><div class="empty-illustration"><span></span><span></span><span></span><i>${icon('inbox', 25)}</i></div><div class="eyebrow">A QUIET INBOX IS A GOOD START</div><h2>Your outreach log is empty.</h2><p>When someone feels like a genuinely good fit, add them here. Save a draft, make a careful note, and decide on your own timing.</p><button class="button button-primary" data-action="go-matches">Find a founder ${icon('arrow', 16)}</button></section>`}
    <div class="pipeline-footnote">${icon('clock', 15)} “Contacted” means you updated the stage after sending a message outside Founderline. A test email is labelled separately.</div>`;
}

function pipelineRow(contact, index) {
  const startup = findStartup(contact.candidateId);
  if (!startup) return '';
  const founder = findFounder(startup.id, contact.founderId) || findFounder(startup.id, contact.founderName) || startup.founders[0];
  const draftKey = getDraftKey(startup.id, founder.id);
  const date = new Date(contact.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  return `<div class="pipeline-row" data-contact-id="${esc(contact.id)}"><div class="pipeline-person"><span class="person-avatar avatar-${index % 5}">${esc(founder.firstName.slice(0, 1))}</span><span><strong>${esc(founder.name)}</strong><small>${esc(startup.company)} · ${esc(founder.role)}</small><small class="email-state">Email not sourced</small></span></div><div><select class="stage-select ${stageClass[contact.stage] || ''}" data-action="update-stage" data-id="${esc(contact.id)}" aria-label="Update stage for ${esc(founder.name)}">${stageOptions.map((stage) => `<option ${stage === contact.stage ? 'selected' : ''} value="${esc(stage)}">${esc(stage)}</option>`).join('')}</select></div><span class="pipeline-date">${date}${contact.testHandoffAt || contact.testOpenedAt ? '<small>Test hand-off requested · send unconfirmed</small>' : ''}</span><div><input class="note-input" data-action="update-note" data-id="${esc(contact.id)}" maxlength="1000" value="${htmlAttr(contact.note || '')}" placeholder="Add a reminder or note" aria-label="Note for ${esc(founder.name)}" /></div><div class="pipeline-row-actions">${state.drafts[draftKey] ? `<button class="icon-button" data-action="compose" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}" aria-label="Edit draft for ${esc(founder.name)}">${icon('mail', 16)}</button>` : `<button class="icon-button" data-action="compose" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}" aria-label="Create draft for ${esc(founder.name)}">${icon('plus', 16)}</button>`}<button class="icon-button danger" data-action="remove-contact" data-id="${esc(contact.id)}" aria-label="Remove ${esc(founder.name)} from log">${icon('close', 16)}</button></div></div>`;
}

function renderMethodology() {
  const sourced = startups.length;
  const unsourcedEmailCount = startups.reduce((count, company) => count + company.founders.filter((founder) => founder.email?.status === 'Not sourced').length, 0);
  return `
    ${pageTitle('HOW THE PRODUCT THINKS', 'A small database, with its work shown', 'This is the working note behind Founderline: what the sample includes, how a match is made, and what would need to be true before sending at scale.', button(`${icon('external', 15)} Open full methodology`, 'open-methodology', 'secondary'))}
    <div class="method-hero"><div class="method-number">${String(sourced).padStart(2, '0')}<span>source-linked<br />companies</span></div><div><div class="eyebrow">THE SAMPLE DATABASE · REVIEWED 06 DEC 2026</div><h2>Specific enough to trust.<br /><em>Small enough to inspect.</em></h2><p>${sourced} India-founded or India-built product companies, ${founderCount} publicly named founders, ${unsourcedEmailCount} founder email fields left blank because no address was verified for this sample.</p></div></div>
    <div class="method-grid">
      <section class="method-section"><span class="method-index">01</span><div><div class="eyebrow">APPROACH</div><h2>Help a person make a better first move.</h2><p>The brief describes a candidate-side product: understand a person's background, find relevant people, explain the connection, draft a note, and keep track of what happens. Founderline narrows that journey to founders at Indian product startups and makes evidence visible in each step.</p><p>The core UX borrows familiar outreach patterns—ranked people, an editable plain-text draft, explicit approval and a follow-up log—while using its own name, layout, copy, and visual system. Nothing is sent to a real founder from this prototype.</p></div></section>
      <section class="method-section"><span class="method-index">02</span><div><div class="eyebrow">DATA SOURCING</div><h2>${sourced} companies selected for useful contrast.</h2><p>Each company has a primary source and, where it is different, a second link for its product focus. Every founder has a stable ID and an official company-owned background source. The set spans applied AI, commerce, developer tools, fintech, aerospace, SaaS, clean mobility and investing; it is not a complete market map.</p><div class="source-chip-row">${startups.map((company) => `<a class="source-chip" href="${esc(company.sourceUrl)}" target="_blank" rel="noreferrer"><span>${esc(company.company)}</span>${icon('external', 12)}</a>`).join('')}</div><p class="method-small">Names, roles, backgrounds and product signals were reviewed against the linked sources on 6 December 2026. The UI exposes the source beside the fact. Missing professional profile links remain blank; founder emails are individually marked “Not sourced.”</p></div></section>
      <section class="method-section"><span class="method-index">03</span><div><div class="eyebrow">EMAIL-FINDING METHOD</div><h2>Find once. Verify independently. Discard doubt.</h2><p>Start at the company's own contact page and domain. Use a reputable business-email finder only where its terms permit the intended one-to-one career outreach. Verify each result with an email verifier; do not treat an address pattern or a catch-all result as proof. Record source, check date, result and confidence. Re-check stale records immediately before use. Leave unknown, risky and unverified addresses out.</p><p>A current Hunter Data Platform example lists 1,000 search credits at $50 plus 1,000 verification credits at $11 on its 12-month plan example: <strong>$61 for the two 1,000-credit quotas</strong>. This is a planning estimate, not an all-in guarantee per 1,000 founders: returned results, billing terms, currency, taxes and the chosen provider affect the actual cost. The sample here spent $0 and includes no founder emails. <a href="https://help.hunter.io/en/articles/9920427-data-platform-plans-for-api-users" target="_blank" rel="noreferrer">See Hunter's pricing explanation ${icon('external', 12)}</a></p><div class="method-callout">The product has a hard boundary: draft and test-to-self flows only. It does not send messages to founders.</div></div></section>
      <section class="method-section"><span class="method-index">04</span><div><div class="eyebrow">MATCHING & PERSONALISATION</div><h2>Show the ingredients behind every score.</h2><p>Founderline checks exact word-boundary overlap between candidate-entered interests, skills, project and experience terms, education, target role, and city against source-linked startup focus and the selected founder's public background or role. The default weights are: interests ${MATCH_WEIGHTS.interests}, skills ${MATCH_WEIGHTS.skills}, experience/projects ${MATCH_WEIGHTS.experienceAndProjects}, education ${MATCH_WEIGHTS.education}, target role ${MATCH_WEIGHTS.targetRole}, location ${MATCH_WEIGHTS.location} points. One or two matching terms fill a category's weight; no evidence means zero points. The result is deterministic and is not a hiring probability.</p><p>The draft uses the founder's sourced first name and role, a company fact linked to its source, and only a direct candidate signal when one exists. The side panel lists each personalization input and its evidence. No job opening, relationship, achievement, or commonality is inferred. A person reviews and edits before any mail-client hand-off.</p></div></section>
      <section class="method-section"><span class="method-index">05</span><div><div class="eyebrow">TOOLS & AI USED</div><h2>No API key, model call or hidden enrichment.</h2><p>Codex was used as the coding assistant. The shipped matching and drafting logic is deterministic JavaScript, so the results are inspectable and work without an API key. Official public pages were reviewed manually and stored as clickable source links. No bulk scraping, email discovery, AI API, purchased database, or real-person email was used to assemble the sample.</p></div></section>
      <section class="method-section"><span class="method-index">06</span><div><div class="eyebrow">TECH STACK & ARCHITECTURE</div><h2>Small surface area; local by default.</h2><p>Node.js serves plain HTML, CSS, modern JavaScript modules and a versioned JSON seed file. The browser ranks and drafts locally; profile, drafts and the outreach log use versioned local storage with guarded migration and recovery export. There is no authentication, backend database, tracking pixel, external font, model API or mail-sending service. The test action can only construct a mailto addressed to the entered self-test address, and it records the hand-off as unconfirmed.</p><p>For a real multi-user service, I would add an authenticated API, PostgreSQL with tenant-scoped access, encrypted contact data, scoped mailbox OAuth only after consent, audit events, scheduled verification rechecks, and a durable deletion/export path.</p></div></section>
      <section class="method-section"><span class="method-index">07</span><div><div class="eyebrow">COSTS</div><h2>$0 to run this sample on your machine.</h2><p>There are no package installs or paid runtime dependencies. Local use costs $0. A static prototype can be hosted on a free personal-project plan; for example, Vercel currently lists its Hobby plan at $0/month. At 1,000 attempted founder lookups, budget about $61 for the published Hunter search-plus-verification quota example above. Domain purchase, a sending mailbox and production storage are separate costs and are intentionally outside this prototype.</p><a href="https://vercel.com/pricing" target="_blank" rel="noreferrer">Vercel plan details ${icon('external', 12)}</a></div></section>
      <section class="method-section"><span class="method-index">08</span><div><div class="eyebrow">LIMITATIONS & TRADE-OFFS</div><h2>Honest limits, visible in the interface.</h2><p>The eight-company sample is curated, not comprehensive; company pages can change; public-source recency does not establish current hiring or willingness to receive outreach; no founder email is verified; and local storage does not sync across devices. Exact lexical overlap cannot understand context or rank work quality. Opening a mailto link is only a hand-off request, not proof that the email app opened, sent, or delivered a message. Replies and follow-ups are never detected automatically.</p></div></section>
      <section class="method-section"><span class="method-index">09</span><div><div class="eyebrow">BEYOND THE PRODUCT</div><h2>Grow the evidence before growing the list.</h2><p>Next I would test whether founders are the right first contact for early-career candidates, and let a candidate choose between founders, engineering leads, and alumni. Then I would expand the source set through licensed datasets and company-submitted corrections, retain a source and last-checked date for every claim, and add opt-out/removal tools. Matching should learn from candidate feedback without inferring sensitive attributes. Drafts should be grounded in evidence and approval should stay with the sender.</p><p>To scale, I would separate the company-source graph, user profiles, people records and outreach events; add a job and role signal only when it has a source and timestamp; use queues for enrichment and email checks; and place rate limits, consent, bounce suppression and retention controls ahead of bulk-sending features. A small, fresh and explainable network is a better starting point than a large opaque contact dump.</p></div></section>
    </div>
    <section class="data-table-section"><div class="section-heading"><div><div class="eyebrow">THE RESEARCH SAMPLE</div><h2>Every company, every source.</h2></div><span class="table-caption">Sources checked 06 Dec 2026</span></div><div class="source-table">${startups.map((startup) => { const sources = [...new Map(startup.founders.map((person) => [person.backgroundSourceUrl, person.backgroundSourceName]).filter(([url]) => url)).entries()]; return `<div class="source-table-row"><div><strong>${esc(startup.company)}</strong><small>${esc(startup.sector)} · ${esc(startup.city)}</small></div><div><strong>${startup.founders.length} public founder${startup.founders.length === 1 ? '' : 's'}</strong><small>${startup.founders.map((person) => esc(person.name)).join(', ')}</small></div><div class="source-links"><a href="${esc(startup.sourceUrl)}" target="_blank" rel="noreferrer">Company / founders: ${esc(startup.sourceName)} ${icon('external', 13)}</a>${startup.focusSourceUrl ? `<a href="${esc(startup.focusSourceUrl)}" target="_blank" rel="noreferrer">Product focus: ${esc(startup.focusSourceName)} ${icon('external', 13)}</a>` : ''}${sources.map(([url, name]) => `<a href="${esc(url)}" target="_blank" rel="noreferrer">Founder background: ${esc(name)} ${icon('external', 13)}</a>`).join('')}</div><span class="unknown-pill">Emails not sourced</span></div>`; }).join('')}</div></section>
    <div class="bottom-callout">${icon('check', 17)}<div><strong>Built for review, not automation for automation's sake.</strong><p>Open the matching and sourcing notes as a separate editable document from the project root.</p></div><button class="text-button" data-action="open-methodology">Open full note ${icon('arrow', 15)}</button></div>`;
}

function renderDrawer() {
  const startup = findStartup(state.selected?.candidateId);
  if (!startup || state.selected?.type !== 'details') return '';
  const founder = findFounder(startup.id, state.selected?.founderId) || startup.founders[0];
  const match = matchFor(startup, founder);
  const matchRows = match.signals.length
    ? match.signals.map((signal) => `<li><b>${esc(signal.label)}</b><span>${esc(signal.matches.join(', '))}</span><small>${signal.points}/${signal.weight} points · ${esc(signal.sourceLabel)}</small></li>`).join('')
    : '<li><b>No direct overlap</b><span>There are not enough matching profile facts and sourced text for a relevance score.</span><small>Update your profile to improve the explanation.</small></li>';
  const focusSource = startup.focusSourceUrl
    ? `<a class="source-link" href="${esc(startup.focusSourceUrl)}" target="_blank" rel="noreferrer">Read ${esc(startup.focusSourceName || 'company focus source')} ${icon('external', 14)}</a>`
    : '';
  const founderSource = founder.backgroundSourceUrl
    ? `<a class="source-link" href="${esc(founder.backgroundSourceUrl)}" target="_blank" rel="noreferrer">Read ${esc(founder.backgroundSourceName || 'founder background source')} ${icon('external', 14)}</a>`
    : '<span class="unknown-pill">Background source unavailable</span>';
  const profileSource = founder.professionalProfileUrl
    ? `<a class="source-link" href="${esc(founder.professionalProfileUrl)}" target="_blank" rel="noreferrer">Open public LinkedIn profile ${icon('external', 14)}</a>`
    : '<p>No professional profile link was independently verified for this record.</p>';
  const tracked = contactExists(startup.id, founder.id);
  return `<div class="drawer-backdrop" data-action="close-drawer"><aside class="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" data-drawer-inner><div class="drawer-top"><span class="eyebrow">FOUNDER PROFILE · PUBLIC SOURCES</span><button class="icon-button" data-action="close-drawer" aria-label="Close profile">${icon('close')}</button></div><div class="drawer-company-mark">${esc(startup.company.slice(0, 1))}</div><h2 id="drawer-title">${esc(founder.name)}</h2><p class="drawer-role">${esc(founder.role)} at ${esc(startup.company)}</p><div class="drawer-tags"><span>${esc(startup.sector)}</span><span>${esc(startup.city)}, India</span></div><div class="drawer-rule"></div><section class="drawer-section"><div class="eyebrow">PUBLIC BACKGROUND</div><p>${esc(founder.background || 'No additional founder background is published in the sources reviewed.')}</p>${founderSource}</section><section class="drawer-section"><div class="eyebrow">PROFESSIONAL PROFILE</div>${profileSource}</section><section class="drawer-section"><div class="eyebrow">COMPANY & PRODUCT</div><p>${esc(startup.focus)}</p><div class="drawer-evidence">${icon('check', 16)} <span>${esc(startup.sourceNote)}</span></div><a class="source-link" href="${esc(startup.sourceUrl)}" target="_blank" rel="noreferrer">Read ${esc(startup.sourceName)} ${icon('external', 14)}</a>${focusSource}<a class="source-link" href="${esc(startup.site)}" target="_blank" rel="noreferrer">Visit ${esc(startup.company)} website ${icon('external', 14)}</a></section><section class="drawer-section"><div class="eyebrow">WHY THIS MATCHES</div><div class="score-spot"><strong>${match.score}<small>%</small></strong><span><b>Relevance signal</b><small>Not a probability of hiring.</small></span></div><ul class="match-signal-list">${matchRows}</ul><p>Scores use exact word overlaps and the weights described in Methodology.</p></section><section class="drawer-section"><div class="eyebrow">CONTACT DETAILS</div><div class="detail-email-row"><span>Email</span><strong>${esc(founder.email?.status || 'Not sourced')}</strong></div><p>No address is included or inferred. Find a business address only from an appropriate public source and verify it before use.</p></section><div class="drawer-actions"><button class="button button-primary" data-action="compose" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}">${icon('mail', 16)} Draft a note</button><button class="button button-secondary" data-action="add-contact" data-id="${esc(startup.id)}" data-founder-id="${esc(founder.id)}" ${tracked ? 'disabled' : ''}>${icon('plus', 16)} ${tracked ? 'In your log' : 'Add to log'}</button></div></aside></div>`;
}

function render() {
  if (dataError) {
    root.innerHTML = `<main class="data-error"><div class="eyebrow">FOUNDERLINE COULD NOT START</div><h1>Startup data needs attention.</h1><p>${esc(dataError)}</p><button class="button button-primary" type="button" data-action="reload-app">Reload data</button></main>`;
    return;
  }
  root.innerHTML = appShell();
  const overlay = document.querySelector('#overlay-root');
  overlay.innerHTML = renderDrawer();
  if (state.page === 'matches') applyMatchFilters();
  if (state.page === 'compose') updateWordCount();
  if (state.selected?.type === 'details') overlay.querySelector('button[data-action="close-drawer"]')?.focus();
  if (returnFocusAfterDrawerClose) {
    const returnButton = [...document.querySelectorAll('[data-action="details"]')]
      .find((element) => element.dataset.id === drawerReturnTarget?.candidateId && element.dataset.founderId === drawerReturnTarget?.founderId);
    (returnButton || document.querySelector('[data-action="details"]'))?.focus();
    returnFocusAfterDrawerClose = false;
  }
}

function applyMatchFilters() {
  const search = normalizeText(document.querySelector('#match-search')?.value || '');
  const cards = [...document.querySelectorAll('[data-match-card]')];
  cards.forEach((card) => {
    const sectorMatch = state.matchFilter === 'All' || card.dataset.sector === state.matchFilter;
    const textMatch = !search || card.dataset.search.includes(search);
    card.hidden = !(sectorMatch && textMatch);
  });
  const empty = document.querySelector('#matches-empty');
  if (empty) empty.hidden = cards.some((card) => !card.hidden);
}

function updateWordCount() {
  const body = document.querySelector('#draft-form textarea[name="body"]');
  const counter = document.querySelector('.compose-editor-footer > span');
  if (body && counter) counter.textContent = `Plain text · ${body.value.trim().split(/\s+/).filter(Boolean).length} words`;
}

function upsertContact(startupId, founderId, stage = 'Saved') {
  const founder = findFounder(startupId, founderId);
  if (!founder) return null;
  let contact = getContact(startupId, founder.id);
  const now = new Date().toISOString();
  if (!contact) {
    contact = { id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, candidateId: startupId, founderId: founder.id, founderName: founder.name, stage, createdAt: now, updatedAt: now, note: '' };
    state.pipeline.unshift(contact);
  } else {
    if (stage) contact.stage = stage;
    contact.updatedAt = now;
  }
  persist();
  return contact;
}

function openCompose(startupId, founderId) {
  const startup = findStartup(startupId);
  const founder = findFounder(startupId, founderId) || startup?.founders[0];
  if (!startup || !founder) return;
  state.selected = { type: 'compose', candidateId: startupId, founderId: founder.id };
  state.page = 'compose';
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function exportData() {
  let recoveryRaw = storageStatus.recoveryRaw;
  if (!recoveryRaw && storageStatus.recoveryBackupKey && storage) {
    try { recoveryRaw = storage.getItem(storageStatus.recoveryBackupKey) || ''; } catch { /* The current workspace can still be exported. */ }
  }
  const backup = buildWorkspaceExport({
    profile: state.profile,
    pipeline: state.pipeline,
    drafts: state.drafts,
    startups,
    recoveryRecords: state.recoveryRecords || [],
    recoveryRaw
  });
  try {
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `founderline-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Workspace export downloaded. It includes your profile, drafts, outreach log, source records, and any recovery data.');
  } catch {
    notify('The export could not be created here. Try a different browser or free some device storage.');
  }
}

root.addEventListener('click', (event) => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) {
    event.preventDefault();
    state.page = pageButton.dataset.page;
    state.selected = null;
    persist();
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const { action, id, founder, founderId, filter } = actionButton.dataset;
  if (action === 'go-matches') { state.page = 'matches'; state.selected = null; persist(); render(); }
  if (action === 'go-profile') { state.page = 'profile'; state.selected = null; persist(); render(); }
  if (action === 'filter') { state.matchFilter = filter; render(); }
  if (action === 'details') {
    const targetFounderId = founderId || findStartup(id)?.founders[0]?.id;
    drawerReturnTarget = { candidateId: id, founderId: targetFounderId };
    state.selected = { type: 'details', candidateId: id, founderId: targetFounderId };
    render();
    return;
  }
  if (action === 'close-drawer') {
    const backdrop = document.querySelector('.drawer-backdrop');
    const closeButton = actionButton.matches('button[data-action="close-drawer"]');
    if (closeButton || (actionButton === backdrop && event.target === backdrop)) {
      state.selected = null;
      returnFocusAfterDrawerClose = true;
      render();
    }
    return;
  }
  if (action === 'reload-app') { window.location.reload(); return; }
  if (action === 'add-contact') {
    const person = findFounder(id, founderId);
    if (!person) { notify('That founder is no longer in the source list.'); return; }
    if (contactExists(id, person.id)) { notify('That person is already in your outreach log.'); return; }
    upsertContact(id, person.id, 'Saved');
    notify(`${person.name} added to your outreach log.`);
  }
  if (action === 'compose') openCompose(id, founderId);
  if (action === 'back-matches') { state.page = 'matches'; state.selected = null; persist(); render(); }
  if (action === 'export-data') exportData();
  if (action === 'open-methodology') window.open('/METHODOLOGY.md', '_blank', 'noopener,noreferrer');
  if (action === 'reset-profile') {
    if (!window.confirm('Replace your saved profile with the sample profile? Your outreach log and saved drafts will remain.')) return;
    state.profile = { ...initialProfile };
    persist();
    render();
    notify('The example profile is restored.');
  }
  if (action === 'remove-contact') {
    const contact = state.pipeline.find((record) => record.id === id);
    if (!window.confirm(`Remove ${contact?.founderName || 'this founder'} from your outreach log? Saved drafts will remain.`)) return;
    state.pipeline = state.pipeline.filter((contact) => contact.id !== id);
    persist(); render(); notify('Removed from your outreach log.');
  }
  if (action === 'copy-draft') {
    const subject = document.querySelector('#draft-form input[name="subject"]')?.value || '';
    const body = document.querySelector('#draft-form textarea[name="body"]')?.value || '';
    if (!navigator.clipboard?.writeText) {
      notify('Clipboard access was not available.');
      return;
    }
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`)
      .then(() => notify('Draft copied to clipboard.'))
      .catch(() => notify('Clipboard access was not available.'));
  }
  if (action === 'send-test') {
    const email = String(state.profile.testEmail || '').trim();
    if (!isValidEmailAddress(email)) { notify('Add a valid address you control on Your profile before requesting a test hand-off.'); return; }
    if (!window.confirm(`Open a [TEST] email addressed only to ${email}? Continue only if you control this inbox. Founderline cannot confirm sending.`)) return;
    const form = document.querySelector('#draft-form');
    const startup = findStartup(state.selected?.candidateId);
    if (!startup || !form) return;
    const person = findFounder(startup.id, state.selected?.founderId) || startup.founders[0];
    const subjectText = String(form.elements.subject.value || '').trim();
    const messageText = String(form.elements.body.value || '').trim();
    if (!subjectText || !messageText) { notify('Add a subject and message before opening a test email.'); return; }
    const key = getDraftKey(startup.id, person.id);
    const subject = `[TEST] ${subjectText}`;
    const body = `${messageText}\n\n— Test copy created in Founderline. Sending and delivery are unconfirmed.`;
    const now = new Date().toISOString();
    state.profile = { ...state.profile, testEmail: email };
    state.drafts[key] = { subject: subjectText, body: messageText, updatedAt: now, sourceUrl: startup.sourceUrl };
    const contact = getContact(startup.id, person.id);
    upsertContact(startup.id, person.id, contact?.stage || 'Ready for review');
    const savedContact = getContact(startup.id, person.id);
    if (savedContact) {
      savedContact.testHandoffAt = now;
      savedContact.note = [savedContact.note, `Test hand-off requested ${now.slice(0, 10)}; sending and delivery are unconfirmed.`].filter(Boolean).join('\n').slice(0, 1000);
    }
    persist();
    notify('Test hand-off requested to your entered address. Your email app controls whether it opens or sends.');
    try { window.location.href = createSelfTestMailto(email, subject, body); }
    catch { notify('The test address could not be handed to your email app. Check the address and try again.'); }
  }
});

document.addEventListener('keydown', (event) => {
  if (state.selected?.type !== 'details') return;
  const dialog = document.querySelector('[data-drawer-inner]');
  if (!dialog) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    state.selected = null;
    returnFocusAfterDrawerClose = true;
    render();
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = [...dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((element) => !element.hidden);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});

root.addEventListener('input', (event) => {
  if (event.target.id === 'match-search') applyMatchFilters();
  if (event.target.matches('#draft-form textarea[name="body"]')) updateWordCount();
  if (event.target.matches('.note-input')) {
    const contact = state.pipeline.find((item) => item.id === event.target.dataset.id);
    if (contact) contact.note = event.target.value;
    window.clearTimeout(root.noteTimeout);
    root.noteTimeout = window.setTimeout(() => { if (!persist()) notify('The note is on this page but could not be saved. Export the workspace before refreshing.'); }, 350);
  }
});

root.addEventListener('change', (event) => {
  if (event.target.matches('.note-input')) {
    const contact = state.pipeline.find((item) => item.id === event.target.dataset.id);
    if (contact) {
      window.clearTimeout(root.noteTimeout);
      contact.note = event.target.value.slice(0, 1000);
      contact.updatedAt = new Date().toISOString();
      if (!persist()) notify('The note is on this page but could not be saved. Export the workspace before refreshing.');
    }
  }
  if (event.target.matches('[data-action="update-stage"]')) {
    const contact = state.pipeline.find((item) => item.id === event.target.dataset.id);
    if (contact) {
      contact.stage = event.target.value;
      contact.updatedAt = new Date().toISOString();
      persist();
      render();
      notify(`Stage updated to ${contact.stage}.`);
    }
  }
});

root.addEventListener('submit', (event) => {
  if (event.target.id === 'profile-form') {
    event.preventDefault();
    const form = new FormData(event.target);
    state.profile = {
      isDemo: false,
      name: String(form.get('name') || '').trim(),
      role: String(form.get('role') || '').trim(),
      city: String(form.get('city') || '').trim(),
      education: String(form.get('education') || '').trim(),
      experience: String(form.get('experience') || '').trim(),
      skills: String(form.get('skills') || '').trim(),
      interests: String(form.get('interests') || '').trim(),
      project: String(form.get('project') || '').trim(),
      target: String(form.get('target') || '').trim(),
      testEmail: String(form.get('testEmail') || '').trim()
    };
    persist();
    render();
    notify('Your profile is saved in this browser.');
  }
  if (event.target.id === 'draft-form') {
    event.preventDefault();
    const startup = findStartup(state.selected?.candidateId);
    if (!startup) return;
    const founder = findFounder(startup.id, state.selected?.founderId) || startup.founders[0];
    const form = new FormData(event.target);
    const key = getDraftKey(startup.id, founder.id);
    state.drafts[key] = { subject: String(form.get('subject') || '').trim(), body: String(form.get('body') || '').trim(), updatedAt: new Date().toISOString(), sourceUrl: startup.sourceUrl };
    upsertContact(startup.id, founder.id, 'Draft');
    persist();
    render();
    notify('Draft saved. It has not been sent; set Ready for review when you are satisfied with it.');
  }
});

render();
if (loadedWorkspace.needsMigration && !dataError) persist();
