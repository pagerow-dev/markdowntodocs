import {
  computeDocStats,
  computeSmartPageBreakPositions,
  countMarkdownArtifacts,
  extractHeadings,
  renderMarkdownToHtml,
  SAMPLE_AI_DOC,
  SAMPLE_PRESETS,
  type BlockSpan,
  type SamplePresetId,
} from './markdown-engine';
import {
  cleanAiArtifacts,
  cleanAiArtifactsWithStats,
  hasAiArtifacts,
  htmlTableToMarkdown,
  isExportedHtmlPayload,
  type CleanAiStats,
} from './ai-cleaner';
import { CWS_EXTENSION_URL, STORE_TARGET } from './config/extension';
import {
  formatPageSettingsLabel,
  formatPdfButtonCaption,
  getCopyShortcutCaption,
} from './lib/uiLabels';
import {
  copyPngBytesToClipboard,
  downloadDataUrl,
  downloadSvgMarkup,
  extractMermaidBlocks,
  prepareDocumentMediaForExport,
  rasterizeSvgToRetinaPng,
  renderMermaidToSvg,
  renderMermaidToSvgWithMeta,
  sanitizeMermaidSvg,
} from './lib/mediaExport';
import {
  downloadTableAsCsv,
  extractTableMatrix,
  matrixToTsv,
} from './lib/tableExport';
import { computeSmartColumnWidths } from './lib/tableLayout';
import {
  DEMO_MERGE_CHAPTERS,
  mergeMarkdownFiles,
  type MergeFileItem,
} from './merge';
import {
  buildPrintDocumentHtml,
  computeSinglePageHeightMm,
} from './print-document';
import {
  clearLicenseKey,
  EARLY_ACCESS_POLICY_COPY,
  getLicenseState,
  getPlanBadgeText,
  isProFeatureUnlocked,
  saveLicenseKey,
  shouldShowEarlyAccessCard,
} from './licensing';
import { buildShareLinks, getShareUrl } from './share';
import {
  dismissRatingWidget,
  getRatingWidgetCopy,
  RATING_SHOW_DELAY_MS,
  recordRatingLinkClick,
  recordSuccessfulAction,
  type RatingActionGroup,
} from './rating';
import {
  createDraftBackup,
  isKnownLegacySample,
  LEGACY_BRAND_MARKER,
  resolveDemoBoot,
  resolveInitialDraft,
  sanitizeDownloadFilename,
  shouldProtectCurrentDraft,
  stripDemoQueryParam,
  stripUtf8Bom,
  UPDATED_BRAND_MARKER,
  type DraftBackup,
  type DraftBackupReason,
  type DraftSnapshot,
} from './lib/draftUtils';
import {
  consumeViewerHandoff,
  deleteDraftAndBackup,
  detectDefaultPageSize,
  DOC_ACCENTS,
  getEffectivePageMm,
  getMarginBoxMm,
  getStorageValues,
  OFFICE_FONTS,
  PAGE_MARGINS,
  PAGE_SIZES,
  persistStorageValues,
  QUICK_STYLES,
  readAtomicWebDraft,
  resolveEffectiveTheme,
  saveAtomicDraft,
  saveAtomicDraftSync,
  setStorageValue,
  setStorageValues,
  type AtomicWebDraft,
  type DocAccent,
  type DocFont,
  type FontSizePt,
  type LineSpacingOption,
  type PageMargin,
  type PageOrientation,
  type PageSizeOption,
  type PaginationMode,
  type QuickStyleId,
  type ThemePreference,
  type ViewMode,
} from './storage';

const el = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
};

const optEl = <T extends HTMLElement>(id: string): T | null =>
  document.getElementById(id) as T | null;

const isWebHub =
  typeof document !== 'undefined' && document.documentElement.hasAttribute('data-web-hub');

const appBrandTitle = el<HTMLSpanElement>('app-brand-title');
const workspaceEl = el<HTMLElement>('workspace');
const textarea = el<HTMLTextAreaElement>('markdown-input');
const previewScroll = el<HTMLDivElement>('preview-scroll');
const sheetStage = el<HTMLDivElement>('sheet-stage');
const previewBody = el<HTMLDivElement>('preview-body');
const docSheet = el<HTMLElement>('doc-sheet');
const docStatsEl = el<HTMLSpanElement>('doc-stats');
const docSettingsSummaryEl = el<HTMLButtonElement>('doc-settings-summary');
const filenameEl = el<HTMLSpanElement>('filename-indicator');
const dropOverlay = el<HTMLDivElement>('drop-overlay');
const fileUrlHint = el<HTMLDivElement>('file-url-hint');
const copyNoticeBar = el<HTMLDivElement>('copy-notice-bar');
const copyNoticeText = el<HTMLSpanElement>('copy-notice-text');
const copyAgainBtn = optEl<HTMLButtonElement>('btn-copy-again');
const copyLandscapeHint = el<HTMLSpanElement>('copy-landscape-hint');
const quickGuideCard = el<HTMLElement>('quick-guide-card');
const planBadgeLabel = optEl<HTMLSpanElement>('plan-badge-label');
const copyRichBtn = el<HTMLButtonElement>('btn-copy-rich');
const syncScrollBtn = el<HTMLButtonElement>('btn-sync-scroll');
const viewModeBtn = el<HTMLButtonElement>('btn-view-mode');
const viewModeIcon = el<HTMLSpanElement>('view-mode-icon');
const viewModeLabel = el<HTMLSpanElement>('view-mode-label');
const themeCycleBtn = el<HTMLButtonElement>('btn-theme-cycle');
const themeCycleIcon = el<HTMLSpanElement>('theme-cycle-icon');
const themeCycleLabel = el<HTMLSpanElement>('theme-cycle-label');
const printFrame = el<HTMLIFrameElement>('print-frame');
const toastEl = el<HTMLDivElement>('toast');
const toastMessageEl = el<HTMLSpanElement>('toast-message');
const eaToastEl = el<HTMLDivElement>('early-access-toast');
const fileAccessStatusBtn = optEl<HTMLButtonElement>('btn-file-access-status');
const localSetupModal = el<HTMLDivElement>('local-setup-modal');

const btnFormatMenu = optEl<HTMLButtonElement>('btn-format-menu');
const formatMenuPopover = optEl<HTMLDivElement>('format-menu-popover');
const btnToolsMenu = optEl<HTMLButtonElement>('btn-tools-menu');
const toolsMenuPopover = optEl<HTMLDivElement>('tools-menu-popover');
const btnEditorMore = optEl<HTMLButtonElement>('btn-editor-more');
const editorMorePopover = optEl<HTMLDivElement>('editor-more-popover');
const btnFontPicker = optEl<HTMLButtonElement>('btn-font-picker');
const fontPickerLabel = optEl<HTMLSpanElement>('font-picker-label');
const fontPickerPopover = optEl<HTMLDivElement>('font-picker-popover');
const btnSizePicker = optEl<HTMLButtonElement>('btn-size-picker');
const sizePickerLabel = optEl<HTMLSpanElement>('size-picker-label');
const sizePickerPopover = optEl<HTMLDivElement>('size-picker-popover');
const pageSetupLiveLabel = optEl<HTMLSpanElement>('page-setup-live-label');
const pdfBtnSub = optEl<HTMLSpanElement>('pdf-btn-sub');
const btnSampleMenu = el<HTMLButtonElement>('btn-sample');
const sampleMenuPopover = optEl<HTMLDivElement>('sample-menu-popover');
const chkStripSourceLinks = optEl<HTMLInputElement>('chk-strip-source-links');
const cleanupStatusSummaryEl = optEl<HTMLSpanElement>('cleanup-status-summary');
const btnMoreMenu = el<HTMLButtonElement>('btn-more-menu');
const moreMenuPopover = el<HTMLDivElement>('more-menu-popover');
const popoverMobileBackdrop = optEl<HTMLDivElement>('popover-mobile-backdrop');
const selectDocFont = el<HTMLSelectElement>('select-doc-font');
const selectFontSize = el<HTMLSelectElement>('select-font-size');
const selectPageSize = el<HTMLSelectElement>('select-page-size');
const selectOrientation = el<HTMLSelectElement>('select-orientation');
const selectPagination = el<HTMLSelectElement>('select-pagination');
const selectMargin = el<HTMLSelectElement>('select-margin');
const selectLineSpacing = el<HTMLSelectElement>('select-line-spacing');
const btnQuickStyles = el<HTMLButtonElement>('btn-quick-styles');
const quickStylesPopover = el<HTMLDivElement>('quick-styles-popover');
const btnPageSetup = el<HTMLButtonElement>('btn-page-setup');
const pageSetupPopover = el<HTMLDivElement>('page-setup-popover');
const chkHeaderTitle = el<HTMLInputElement>('chk-header-title');
const chkPageNumbers = el<HTMLInputElement>('chk-page-numbers');
const btnHfInfo = optEl<HTMLButtonElement>('btn-hf-info');
const hfInfoWrap = btnHfInfo?.closest<HTMLElement>('.hf-info-wrap') ?? null;

function closeHfInfoTooltip(dismissWhileHovered = false): void {
  if (!hfInfoWrap) return;
  hfInfoWrap.classList.remove('is-open');
  btnHfInfo?.setAttribute('aria-expanded', 'false');
  if (dismissWhileHovered) {
    hfInfoWrap.classList.add('is-dismissed');
  }
  if (document.activeElement === btnHfInfo) {
    btnHfInfo?.blur();
  }
}

const pageBreakGuides = el<HTMLDivElement>('page-break-guides');
const findBar = el<HTMLDivElement>('find-bar');
const findInput = el<HTMLInputElement>('find-input');
const findCount = el<HTMLSpanElement>('find-count');
const btnOutlineMenu = optEl<HTMLButtonElement>('btn-outline-menu');
const outlineMenuPopover = optEl<HTMLDivElement>('outline-menu-popover');
const outlineListEl = el<HTMLElement>('outline-list');
const zoomOutBtn = el<HTMLButtonElement>('btn-zoom-out');
const zoomAutoBtn = el<HTMLButtonElement>('btn-zoom-auto');
const zoomInBtn = el<HTMLButtonElement>('btn-zoom-in');
const mermaidZoomModal = el<HTMLDivElement>('mermaid-zoom-modal');
const mermaidZoomViewport = el<HTMLDivElement>('mermaid-zoom-viewport');
const mermaidZoomCanvas = el<HTMLDivElement>('mermaid-zoom-canvas');
const mmdZoomPctEl = el<HTMLSpanElement>('mmd-zoom-pct');

const licenseModal = el<HTMLDivElement>('license-modal');
const licenseKeyInput = el<HTMLInputElement>('license-key-input');
const licenseFeedback = el<HTMLParagraphElement>('license-feedback');

const mergeModal = el<HTMLDivElement>('merge-modal');
const mergeFileListEl = el<HTMLDivElement>('merge-file-list');
const mergeAddCurrentBtn = el<HTMLButtonElement>('btn-merge-add-current');
const mergeDocTitle = el<HTMLInputElement>('merge-doc-title');
const mergeHeaderText = el<HTMLInputElement>('merge-header-text');
const mergeFooterText = el<HTMLInputElement>('merge-footer-text');
const mergeIncludeHeadings = el<HTMLInputElement>('merge-include-headings');
const mergeInsertDivider = el<HTMLInputElement>('merge-insert-divider');
const mergePageBreak = el<HTMLInputElement>('merge-page-break');

const ratingWidget = optEl<HTMLElement>('rating-widget');

let currentThemePref: ThemePreference = 'system';
let currentDocFont: DocFont = 'arial';
let currentFontSizePt: FontSizePt = 11;
let currentPageSize: PageSizeOption = 'a4';
let currentOrientation: PageOrientation = 'portrait';
let currentPaginationMode: PaginationMode = 'multi-page';
let currentPageMargin: PageMargin = 'normal';
let currentLineSpacing: LineSpacingOption = '1.15';
let currentQuickStyle: QuickStyleId = 'clean-sans';
let currentDocAccent: DocAccent = 'slate';
let currentViewMode: ViewMode = 'split';
let showDocTitleHeader = false;
let showPageNumbers = false;
const compactTables = false;
let previewZoom: 'auto' | number = 'auto';
let activeOutlineId = '';
let findMatches: number[] = [];
let findCursor = -1;
let syncScrollEnabled = true;
let syncSource: 'editor' | 'preview' | null = null;
let mmdZoomScale = 1;
let mmdPanX = 0;
let mmdPanY = 0;
let mmdActiveSvg = '';
let mmdActiveName = 'diagram';
let currentFilename = 'q4-business-report.md';
let currentStripSourceLinks = false;
let draftIsMerged = false;
let isEphemeralDemoActive = false;
let isDemoSessionActive = false;
let isUserDocument = false;
let loadedTemplateSnapshot: string | null = null;
let ratingShowTimer: number | undefined;
let ephemeralSavedDraft: DraftSnapshot | null = null;
let lastDraftBackup: DraftBackup | null = null;
const draftSafetyBar = optEl<HTMLElement>('draft-safety-bar');
let toastActionBtn: HTMLButtonElement | null = null;
let toastActionHandler: (() => void) | null = null;
let activeHeaderText = '';
let activeFooterText = '';
let activeDocTitle = '';
let mergeFiles: MergeFileItem[] = [];
let copyBtnTimer: number | undefined;
let draftTimer: number | undefined;
let currentDraftRev = 0;
let previewRenderTimer: number | null = null;
let mermaidPreviewGen = 0;
let initialMermaidHydrationDone = false;
let pendingInitialMermaid = false;
let pendingMermaidObserver: IntersectionObserver | null = null;
let pendingMermaidIdleId: number | null = null;
let pendingMermaidTimerId: number | null = null;
let currentSheetScale = 1;

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined') {
      window.setTimeout(resolve, 0);
    } else {
      resolve();
    }
  });
}

function clearPendingMermaidSchedule(): void {
  if (pendingMermaidObserver) {
    pendingMermaidObserver.disconnect();
    pendingMermaidObserver = null;
  }
  if (pendingMermaidIdleId !== null) {
    const win = window as unknown as { cancelIdleCallback?: (id: number) => void };
    if (typeof win.cancelIdleCallback === 'function') {
      win.cancelIdleCallback(pendingMermaidIdleId);
    }
    pendingMermaidIdleId = null;
  }
  if (pendingMermaidTimerId !== null) {
    window.clearTimeout(pendingMermaidTimerId);
    pendingMermaidTimerId = null;
  }
}

function flushPendingMermaidHydration(): void {
  if (!pendingInitialMermaid) return;
  pendingInitialMermaid = false;
  clearPendingMermaidSchedule();
  void hydrateMermaidPreview(textarea.value);
}

function scheduleInitialMermaidHydration(md: string): void {
  const firstBlock = previewBody.querySelector<HTMLElement>('.mermaid-block');
  if (!firstBlock) {
    initialMermaidHydrationDone = true;
    return;
  }
  pendingInitialMermaid = true;
  initialMermaidHydrationDone = true;

  const scheduleIdle = () => {
    if (!pendingInitialMermaid) return;
    const run = () => {
      if (!pendingInitialMermaid) return;
      pendingInitialMermaid = false;
      clearPendingMermaidSchedule();
      void hydrateMermaidPreview(textarea.value || md);
    };
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      pendingMermaidIdleId = win.requestIdleCallback(run, { timeout: 2500 });
    } else {
      pendingMermaidTimerId = window.setTimeout(run, 300);
    }
  };

  // Hidden pane (e.g., mobile Editor-only tab) — skip Mermaid until user opens Preview/Split
  if (firstBlock.offsetParent === null) {
    return;
  }

  // Defer past first paint & LCP via requestIdleCallback without stalling inside overflow:auto panes
  scheduleIdle();
}
let currentExportScale: 2 | 3 = 2;

const ZOOM_STEPS = [50, 65, 75, 85, 90, 100, 110, 125, 140, 150, 175, 200];

const FULL_OFFICIAL_NAME =
  'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF';

interface ToastController {
  show: (durationMs?: number) => void;
  dismiss: () => void;
}

function createAutoDismissToast(container: HTMLElement, closeBtnId: string): ToastController {
  let hideTimer: number | undefined;
  let fadeTimer: number | undefined;
  let remainingMs = 6000;
  let startedAt = 0;
  let paused = false;
  let isOpen = false;

  const clearTimers = () => {
    if (hideTimer) window.clearTimeout(hideTimer);
    if (fadeTimer) window.clearTimeout(fadeTimer);
    hideTimer = undefined;
    fadeTimer = undefined;
  };

  const dismiss = () => {
    clearTimers();
    isOpen = false;
    paused = false;
    container.classList.add('hidden');
    container.classList.remove('toast-fading');
  };

  const arm = (delay: number) => {
    clearTimers();
    startedAt = Date.now();
    hideTimer = window.setTimeout(() => {
      container.classList.add('toast-fading');
      fadeTimer = window.setTimeout(dismiss, 220);
    }, delay);
  };

  const show = (durationMs = 6000) => {
    remainingMs = durationMs;
    paused = false;
    isOpen = true;
    container.classList.remove('toast-fading');
    container.classList.remove('hidden');
    arm(remainingMs);
  };

  container.addEventListener('mouseenter', () => {
    if (!isOpen || paused) return;
    clearTimers();
    container.classList.remove('toast-fading');
    remainingMs = Math.max(400, remainingMs - (Date.now() - startedAt));
    paused = true;
  });

  container.addEventListener('mouseleave', () => {
    if (!isOpen || !paused) return;
    paused = false;
    arm(remainingMs);
  });

  el<HTMLButtonElement>(closeBtnId).addEventListener('click', dismiss);

  return { show, dismiss };
}

const mainToastCtrl = createAutoDismissToast(toastEl, 'btn-toast-close');
const eaToastCtrl = createAutoDismissToast(eaToastEl, 'btn-ea-toast-close');

function showToast(
  message: string,
  durationMs = 6000,
  action?: { label: string; onClick: () => void },
  variant: 'default' | 'warning' = 'default'
): void {
  toastMessageEl.textContent = message;
  toastEl.classList.toggle('toast-warning', variant === 'warning');
  const iconEl = toastEl.querySelector<HTMLElement>('.toast-check');
  if (iconEl) {
    iconEl.textContent = variant === 'warning' ? '⚠' : '✓';
  }
  if (action) {
    if (!toastActionBtn) {
      toastActionBtn = document.createElement('button');
      toastActionBtn.type = 'button';
      toastActionBtn.className = 'toast-action-btn';
      toastActionBtn.addEventListener('click', () => {
        const handler = toastActionHandler;
        toastActionHandler = null;
        if (toastActionBtn) toastActionBtn.classList.add('hidden');
        mainToastCtrl.dismiss();
        handler?.();
      });
      const closeBtn = optEl<HTMLButtonElement>('btn-toast-close');
      if (closeBtn) {
        toastEl.insertBefore(toastActionBtn, closeBtn);
      } else {
        toastEl.appendChild(toastActionBtn);
      }
    }
    toastActionHandler = action.onClick;
    toastActionBtn.textContent = action.label;
    toastActionBtn.classList.remove('hidden');
  } else {
    toastActionHandler = null;
    if (toastActionBtn) toastActionBtn.classList.add('hidden');
  }
  mainToastCtrl.show(durationMs);
}

function showEarlyAccessCard(durationMs = 6000): void {
  eaToastCtrl.show(durationMs);
}

function applyFileSchemeAccessState(allowed: boolean): void {
  if (!fileAccessStatusBtn) return;
  const fullLabel = allowed
    ? 'Local .md Auto-Open: Active'
    : 'Local .md Auto-Open: Off — click for 2-step setup';
  fileAccessStatusBtn.textContent = '';
  const dot = document.createElement('span');
  dot.className = 'file-access-dot';
  dot.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'file-access-label';
  label.textContent = allowed ? 'Auto-Open' : 'Auto-Open: Off';
  fileAccessStatusBtn.append(dot, label);
  fileAccessStatusBtn.title = fullLabel;
  fileAccessStatusBtn.setAttribute('aria-label', fullLabel);
  fileAccessStatusBtn.classList.toggle('file-access-active', allowed);
  fileAccessStatusBtn.classList.toggle('file-access-setup', !allowed);
}

function refreshFileSchemeAccessStatus(): void {
  if (!fileAccessStatusBtn) return;
  if (
    typeof chrome !== 'undefined' &&
    chrome.extension &&
    typeof chrome.extension.isAllowedFileSchemeAccess === 'function'
  ) {
    chrome.extension.isAllowedFileSchemeAccess((allowed) => {
      applyFileSchemeAccessState(Boolean(allowed));
    });
  } else {
    applyFileSchemeAccessState(false);
  }
}

function openLocalSetupModal(): void {
  eaToastCtrl.dismiss();
  localSetupModal.classList.remove('hidden');
}

function closeLocalSetupModal(): void {
  localSetupModal.classList.add('hidden');
}

function applyLocalizedTitle(): void {
  if (isWebHub || appBrandTitle.hasAttribute('data-preserve-title')) {
    return;
  }
  const localizedName =
    typeof chrome !== 'undefined' && chrome.i18n?.getMessage
      ? chrome.i18n.getMessage('extName')
      : '';
  const fullName = localizedName || FULL_OFFICIAL_NAME;
  appBrandTitle.textContent = fullName;
  document.title = fullName;
}

const THEME_ICONS: Record<ThemePreference, string> = {
  system:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
  light:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>',
  dark:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>',
};

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Auto',
  light: 'Light',
  dark: 'Dark',
};

const WEB_THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

function formatActionSummary(
  action: 'paste' | 'copy',
  rawMd: string,
  cleanedMd: string
): string {
  const s = countMarkdownArtifacts(rawMd, cleanedMd);
  const parts: string[] = [];
  if (s.equations > 0) parts.push(`${s.equations} math equation${s.equations === 1 ? '' : 's'}`);
  if (s.diagrams > 0) parts.push(`${s.diagrams} diagram${s.diagrams === 1 ? '' : 's'}`);
  if (s.tables > 0) parts.push(`${s.tables} table${s.tables === 1 ? '' : 's'}`);
  if (s.images > 0) parts.push(`${s.images} image${s.images === 1 ? '' : 's'}`);
  if (s.cleanedAiArtifacts) parts.push('AI citations cleaned');

  const prefix = action === 'copy' ? 'Copied for Google Docs' : 'Pasted AI response';
  if (parts.length === 0) {
    return action === 'copy'
      ? 'Copied for Google Docs & Word — ready to paste (Cmd+V / Ctrl+V)'
      : 'Pasted Markdown into editor';
  }
  if (parts.length === 1) {
    return `${prefix} — ${parts[0]}`;
  }
  const head = parts.slice(0, -1).join(', ');
  const tail = parts[parts.length - 1];
  return `${prefix} — ${head} & ${tail}`;
}

function setCleanupStatusSummary(message: { full: string; short: string } | string | null): void {
  if (!cleanupStatusSummaryEl) return;
  if (!message) {
    cleanupStatusSummaryEl.textContent = '';
    cleanupStatusSummaryEl.classList.add('hidden');
    cleanupStatusSummaryEl.removeAttribute('title');
    cleanupStatusSummaryEl.removeAttribute('aria-label');
    return;
  }
  const full = typeof message === 'string' ? message : message.full;
  const short = typeof message === 'string' ? message : message.short;
  cleanupStatusSummaryEl.textContent = '';
  const fullSpan = document.createElement('span');
  fullSpan.className = 'cleanup-full';
  fullSpan.textContent = full;
  const shortSpan = document.createElement('span');
  shortSpan.className = 'cleanup-short';
  shortSpan.textContent = short;
  cleanupStatusSummaryEl.append(fullSpan, shortSpan);
  cleanupStatusSummaryEl.title = full;
  cleanupStatusSummaryEl.setAttribute('aria-label', full);
  cleanupStatusSummaryEl.classList.remove('hidden');
}

function formatStatusCleanupSummary(
  verb: 'Formatted' | 'Loaded',
  rawMd: string,
  cleanedMd: string,
  stats?: CleanAiStats
): { full: string; short: string } {
  const counts = countMarkdownArtifacts(rawMd, cleanedMd);
  const fullParts: string[] = [];
  const shortParts: string[] = [];
  if (counts.tables > 0) {
    fullParts.push(`${counts.tables} table${counts.tables === 1 ? '' : 's'}`);
    shortParts.push(`${counts.tables} tbl`);
  }
  if (counts.equations > 0) {
    fullParts.push(`${counts.equations} equation${counts.equations === 1 ? '' : 's'}`);
    shortParts.push(`${counts.equations} eq`);
  }
  if (counts.diagrams > 0) {
    fullParts.push(`${counts.diagrams} diagram${counts.diagrams === 1 ? '' : 's'}`);
    shortParts.push(`${counts.diagrams} diag`);
  }
  const markersCount = stats?.markersRemoved ?? (rawMd !== cleanedMd ? 1 : 0);
  if (markersCount > 0) {
    fullParts.push(`${markersCount} AI marker${markersCount === 1 ? '' : 's'} cleaned`);
    shortParts.push(`${markersCount} AI`);
  }
  if (stats && stats.linksStripped > 0) {
    fullParts.push(`${stats.linksStripped} link${stats.linksStripped === 1 ? '' : 's'} stripped`);
    shortParts.push(`${stats.linksStripped} link`);
  }
  if (fullParts.length === 0) {
    return { full: `✓ ${verb}: ready`, short: '✓ Ready' };
  }
  return {
    full: `✓ ${verb}: ${fullParts.join(' · ')}`,
    short: `✓ ${shortParts.join(' · ')}`,
  };
}

function applyThemePreference(pref: ThemePreference): void {
  currentThemePref = pref;
  const resolved = resolveEffectiveTheme(pref);
  document.documentElement.setAttribute('data-theme', resolved);
  const label = isWebHub ? WEB_THEME_LABELS[pref] : THEME_LABELS[pref];
  const titleText = isWebHub
    ? `Theme: ${label} (click to cycle System -> Light -> Dark)`
    : `Theme: ${THEME_LABELS[pref]} (click to cycle Auto -> Light -> Dark)`;
  themeCycleIcon.innerHTML = THEME_ICONS[pref];
  themeCycleLabel.textContent = label;
  themeCycleBtn.setAttribute('title', titleText);
  themeCycleBtn.setAttribute('aria-label', titleText);

  const footerThemeBtn = optEl<HTMLButtonElement>('btn-footer-theme-cycle');
  const footerThemeIcon = optEl<HTMLElement>('footer-theme-icon');
  const footerThemeLabel = optEl<HTMLElement>('footer-theme-label');
  if (footerThemeIcon) footerThemeIcon.innerHTML = THEME_ICONS[pref];
  if (footerThemeLabel) footerThemeLabel.textContent = label;
  if (footerThemeBtn) {
    footerThemeBtn.setAttribute('title', titleText);
    footerThemeBtn.setAttribute('aria-label', titleText);
  }

  try {
    window.localStorage.setItem('markdowntodocs_web_theme_v1', pref);
  } catch {
    // Ignore storage errors
  }
}

function getNextThemePreference(pref: ThemePreference): ThemePreference {
  if (pref === 'system') return 'light';
  if (pref === 'light') return 'dark';
  return 'system';
}

const VIEW_MODE_ICONS: Record<ViewMode, string> = {
  split:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="12" y1="4" x2="12" y2="20"></line></svg>',
  preview:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="8" y1="9" x2="16" y2="9"></line><line x1="8" y1="13" x2="16" y2="13"></line></svg>',
  editor:
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"></rect><polyline points="8 10 11 12 8 14"></polyline><line x1="13" y1="14" x2="16" y2="14"></line></svg>',
};

const VIEW_MODE_LABELS: Record<ViewMode, string> = {
  split: 'Split',
  preview: 'Preview',
  editor: 'Editor',
};

function getNextViewMode(mode: ViewMode): ViewMode {
  if (mode === 'split') return 'preview';
  if (mode === 'preview') return 'editor';
  return 'split';
}

function applyViewMode(mode: ViewMode): void {
  currentViewMode = mode;
  workspaceEl.setAttribute('data-view-mode', mode);
  viewModeIcon.innerHTML = VIEW_MODE_ICONS[mode];
  viewModeLabel.textContent = VIEW_MODE_LABELS[mode];
  const viewModeTitle =
    mode === 'split'
      ? 'Side by side (click to switch layout)'
      : mode === 'preview'
        ? 'Preview only (click to switch layout)'
        : 'Editor only (click to switch layout)';
  viewModeBtn.setAttribute('title', viewModeTitle);
  viewModeBtn.setAttribute('aria-label', mode === 'split' ? 'Side by side' : viewModeTitle);
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      applySheetAutoFit();
      renderPageBreakGuides();
      if (mode === 'split' || mode === 'preview') {
        flushPendingMermaidHydration();
      }
    });
  }
}

function applyDocAccent(accent: DocAccent): void {
  currentDocAccent = accent;
  docSheet.setAttribute('data-doc-accent', accent);
  document.querySelectorAll<HTMLButtonElement>('.accent-swatch').forEach((btn) => {
    const active = btn.getAttribute('data-doc-accent') === accent;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applySyncScrollToggle(enabled: boolean): void {
  syncScrollEnabled = enabled;
  syncScrollBtn.classList.toggle('btn-toggle-active', enabled);
  syncScrollBtn.setAttribute('aria-pressed', String(enabled));
  syncScrollBtn.setAttribute('title', 'Sync scrolling');
  syncScrollBtn.setAttribute('aria-label', 'Sync scrolling');
}

function resolveDocumentTitle(): string {
  if (activeDocTitle.trim()) return activeDocTitle.trim();
  const headingMatch = textarea.value.match(/^\s{0,3}#{1,3}\s+(.+)$/m);
  if (headingMatch?.[1]) {
    return headingMatch[1].replace(/[*_`~]/g, '').trim();
  }
  const stripped = currentFilename.replace(/\.(md|markdown|mdown|mkd|txt)$/i, '').trim();
  return stripped || 'Document';
}

function updateSettingsSummary(): void {
  const meta = PAGE_SIZES[currentPageSize] ?? PAGE_SIZES.a4;
  const eff = getEffectivePageMm(currentPageSize, currentOrientation);
  const fontLabel = OFFICE_FONTS[currentDocFont]?.label || 'Arial';

  const makeSpan = (className: string, text: string): HTMLSpanElement => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  };

  docSettingsSummaryEl.textContent = '';

  if (currentPaginationMode === 'single-page') {
    const fullText = `${eff.widthMm} mm × Auto Height · Single-Page · Continuous · ${currentFontSizePt} pt · ${fontLabel}`;
    docSettingsSummaryEl.append(
      makeSpan('summary-paper', `${eff.widthMm} mm × Auto`),
      makeSpan('summary-dim', ' Height'),
      makeSpan('summary-secondary', ' · Single-Page · Continuous'),
      makeSpan('summary-sep', ' · '),
      makeSpan('summary-typo', `${currentFontSizePt} pt · ${fontLabel}`)
    );
    docSettingsSummaryEl.title = fullText;
    docSettingsSummaryEl.setAttribute('aria-label', fullText);
    return;
  }

  const dimOnly =
    currentPageSize === 'letter'
      ? currentOrientation === 'landscape'
        ? '11 × 8.5 in'
        : '8.5 × 11 in'
      : currentPageSize === 'legal'
        ? currentOrientation === 'landscape'
          ? '14 × 8.5 in'
          : '8.5 × 14 in'
        : `${eff.widthMm} × ${eff.heightMm} mm`;

  const orientationLabel = currentOrientation === 'landscape' ? 'Landscape' : 'Portrait';
  const marginLabel = PAGE_MARGINS[currentPageMargin]?.shortLabel || 'Normal Margins';
  const fullText = `${meta.shortLabel} (${dimOnly}) · ${orientationLabel} · Multi-Page · ${marginLabel} · ${currentFontSizePt} pt · ${fontLabel}`;

  const paperSpan = makeSpan('summary-paper', meta.shortLabel);
  paperSpan.append(makeSpan('summary-dim', ` (${dimOnly})`));

  docSettingsSummaryEl.append(
    paperSpan,
    makeSpan('summary-sep', ' · '),
    makeSpan('summary-orient', orientationLabel),
    makeSpan('summary-secondary', ` · Multi-Page · ${marginLabel}`),
    makeSpan('summary-sep', ' · '),
    makeSpan('summary-typo', `${currentFontSizePt} pt · ${fontLabel}`)
  );
  docSettingsSummaryEl.title = fullText;
  docSettingsSummaryEl.setAttribute('aria-label', fullText);
}

function renderPageBreakGuides(): void {
  pageBreakGuides.innerHTML = '';
  if (currentPaginationMode !== 'multi-page') return;

  const eff = getEffectivePageMm(currentPageSize, currentOrientation);
  const m = getMarginBoxMm(currentPageMargin);
  const printableMm = Math.max(60, eff.heightMm - m.top - m.bottom);
  const pageHeightPx = (printableMm * 96) / 25.4;
  const contentHeight = previewBody.scrollHeight;
  if (contentHeight <= pageHeightPx + 40) return;

  const sheetRect = docSheet.getBoundingClientRect();
  const bodyRect = previewBody.getBoundingClientRect();
  const scale = docSheet.offsetWidth > 0 && sheetRect.width > 0 ? sheetRect.width / docSheet.offsetWidth : 1;
  const padTop = Number.parseFloat(window.getComputedStyle(docSheet).paddingTop) || 0;

  const spans: BlockSpan[] = [];
  const indivisible = previewBody.querySelectorAll<HTMLElement>(
    'h2, h3, .mermaid-block, .mermaid-card, table, blockquote, pre, .katex-display, .md-math-block'
  );
  indivisible.forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.height <= 0) return;
    const top = (rect.top - bodyRect.top) / scale;
    const bottom = (rect.bottom - bodyRect.top) / scale;
    if (bottom > top) {
      spans.push({ top, bottom });
    }
  });

  const positions = computeSmartPageBreakPositions(contentHeight, pageHeightPx, spans);
  positions.forEach((y, idx) => {
    const page = idx + 2;
    const line = document.createElement('div');
    line.className = 'page-break-line';
    line.style.top = `${Math.round(padTop + y)}px`;
    const badge = document.createElement('span');
    badge.textContent = `Page Break · Page ${page}`;
    line.appendChild(badge);
    pageBreakGuides.appendChild(line);
  });
}

/** Scales the sheet inside .sheet-stage so centered layout matches scaled pixel dimensions without left-edge clipping. */
function applySheetAutoFit(): void {
  const eff = getEffectivePageMm(currentPageSize, currentOrientation);
  const sheetWidthPx = Math.round((eff.widthMm * 96) / 25.4);
  docSheet.style.width = `${sheetWidthPx}px`;
  (docSheet.style as CSSStyleDeclaration & { zoom: string }).zoom = '';

  let scale = 1;
  if (typeof previewZoom === 'number' && Number.isFinite(previewZoom)) {
    const clamped = Math.min(200, Math.max(50, Math.round(previewZoom)));
    previewZoom = clamped;
    scale = clamped / 100;
    zoomAutoBtn.textContent = `${clamped}%`;
  } else {
    zoomAutoBtn.textContent = 'Auto';
    const cs = getComputedStyle(previewScroll);
    const padX = (parseFloat(cs.paddingLeft) || 20) + (parseFloat(cs.paddingRight) || 20);
    const avail = Math.max(0, previewScroll.clientWidth - padX - 2);
    scale = avail > 0 ? Math.min(1, Math.max(0.2, avail / sheetWidthPx)) : 1;
    if (previewScroll.scrollLeft !== 0) {
      previewScroll.scrollLeft = 0;
    }
  }

  currentSheetScale = scale;
  docSheet.style.transform = scale === 1 ? 'none' : `scale(${scale})`;

  const naturalHeight = Math.max(docSheet.scrollHeight, docSheet.offsetHeight, 640);
  const nextStageW = `${Math.floor(sheetWidthPx * scale)}px`;
  const nextStageH = `${Math.ceil(naturalHeight * scale)}px`;
  if (sheetStage.style.width !== nextStageW) {
    sheetStage.style.width = nextStageW;
  }
  if (sheetStage.style.height !== nextStageH) {
    sheetStage.style.height = nextStageH;
  }
}

function resetPreviewToAutoFit(persist = true): void {
  previewZoom = 'auto';
  previewScroll.scrollLeft = 0;
  applySheetAutoFit();
  if (persist) {
    void setStorageValue('previewZoom', 'auto');
  }
}

function getCurrentEffectiveZoomPct(): number {
  if (typeof previewZoom === 'number') return previewZoom;
  return Number.isFinite(currentSheetScale) && currentSheetScale > 0
    ? Math.round(currentSheetScale * 100)
    : 100;
}

function stepPreviewZoom(direction: 1 | -1): void {
  const current = getCurrentEffectiveZoomPct();
  let next = current;
  if (direction > 0) {
    next = ZOOM_STEPS.find((s) => s > current + 2) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  } else {
    const rev = [...ZOOM_STEPS].reverse();
    next = rev.find((s) => s < current - 2) ?? ZOOM_STEPS[0];
  }
  previewZoom = next;
  previewScroll.scrollLeft = 0;
  applySheetAutoFit();
  void setStorageValue('previewZoom', previewZoom);
}

function scrollEditorToHeading(occurrenceIndex: number): void {
  const lines = textarea.value.split('\n');
  let seen = 0;
  let charOffset = 0;
  let inFence = false;
  for (const line of lines) {
    if (/^[ \t]*(```|~~~)/.test(line.trim())) {
      inFence = !inFence;
    } else if (!inFence && /^\s{0,3}#{1,6}\s+/.test(line)) {
      if (seen === occurrenceIndex) {
        textarea.focus();
        textarea.setSelectionRange(charOffset, charOffset + line.length);
        const ratio = charOffset / Math.max(1, textarea.value.length);
        textarea.scrollTop = Math.max(0, ratio * (textarea.scrollHeight - textarea.clientHeight));
        return;
      }
      seen++;
    }
    charOffset += line.length + 1;
  }
}

function renderOutline(md: string): void {
  const headings = extractHeadings(md);
  outlineListEl.innerHTML = '';
  if (headings.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'outline-empty';
    empty.textContent = 'Add headings (#, ##, ###) to navigate.';
    outlineListEl.appendChild(empty);
    return;
  }

  headings.forEach((h, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `outline-item outline-level-${Math.min(4, Math.max(1, h.level))}`;
    if (activeOutlineId === h.id) {
      btn.classList.add('active');
    }
    btn.textContent = h.text;
    btn.title = h.text;
    btn.addEventListener('click', () => {
      activeOutlineId = h.id;
      outlineListEl.querySelectorAll('.outline-item').forEach((n) => n.classList.remove('active'));
      btn.classList.add('active');
      const target = document.getElementById(h.id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      scrollEditorToHeading(idx);
      closeAllToolbarPopovers();
    });
    outlineListEl.appendChild(btn);
  });
}

if (typeof ResizeObserver !== 'undefined') {
  const sheetObserver = new ResizeObserver(() => {
    window.requestAnimationFrame(() => {
      applySheetAutoFit();
    });
  });
  sheetObserver.observe(previewScroll);
  sheetObserver.observe(docSheet);
}

function applyPreviewSettings(): void {
  const eff = getEffectivePageMm(currentPageSize, currentOrientation);
  const sheetWidthPx = Math.round((eff.widthMm * 96) / 25.4);

  docSheet.setAttribute('data-doc-font', currentDocFont);
  docSheet.setAttribute('data-quick-style', currentQuickStyle);
  docSheet.setAttribute('data-doc-accent', currentDocAccent);
  docSheet.setAttribute('data-page-size', currentPageSize);
  docSheet.setAttribute('data-orientation', currentOrientation);
  docSheet.setAttribute('data-margin', currentPageMargin);
  docSheet.style.setProperty('--sheet-max-width', `${sheetWidthPx}px`);
  docSheet.classList.toggle('compact-tables', compactTables);
  applySheetAutoFit();
  docSheet.style.setProperty('--preview-font-size', `${currentFontSizePt}pt`);
  docSheet.style.setProperty('--preview-line-height', currentLineSpacing);

  selectDocFont.value = currentDocFont;
  selectFontSize.value = String(currentFontSizePt);
  syncFontAndSizeCapsuleUi();
  selectPageSize.value = currentPageSize;
  selectOrientation.value = currentOrientation;
  selectPagination.value = currentPaginationMode;
  syncPaginationButtons();
  selectMargin.value = currentPageMargin;
  selectLineSpacing.value = currentLineSpacing;
  syncCustomPageSelects();
  chkHeaderTitle.checked = showDocTitleHeader;
  chkPageNumbers.checked = showPageNumbers;

  updateSettingsSummary();
  if (pageSetupLiveLabel) {
    pageSetupLiveLabel.textContent = formatPageSettingsLabel(
      currentPageSize,
      currentDocFont,
      currentFontSizePt
    );
  }
  if (pdfBtnSub) {
    pdfBtnSub.textContent = formatPdfButtonCaption(currentPageSize);
  }
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      applySheetAutoFit();
      renderPageBreakGuides();
    });
  }
}

async function waitForFramePaint(doc: Document): Promise<void> {
  try {
    const docWithFonts = doc as Document & { fonts?: { ready?: Promise<unknown> } };
    if (docWithFonts.fonts?.ready) {
      await docWithFonts.fonts.ready;
    }
  } catch {
    // ignore fonts API failure in fallback contexts
  }
  await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
}

async function buildLightRenderedHtmlForPrint(markdown: string): Promise<string> {
  const html = renderMarkdownToHtml(markdown);
  const blocks = extractMermaidBlocks(markdown);
  if (blocks.length === 0) return html;

  const container = document.createElement('div');
  container.innerHTML = html;
  const nodes = container.querySelectorAll('.mermaid-block');
  for (let i = 0; i < nodes.length; i++) {
    const blockEl = nodes[i];
    const idxAttr = blockEl.getAttribute('data-mermaid-index');
    const idx = idxAttr !== null ? Number(idxAttr) : i;
    const code = blocks[idx] ?? '';
    if (!code) continue;
    const svg = await renderMermaidToSvg(code);
    if (svg) {
      const wrap = document.createElement('div');
      wrap.className = 'mermaid-block mermaid-ready';
      const inner = document.createElement('div');
      inner.className = 'mermaid';
      inner.innerHTML = sanitizeMermaidSvg(svg);
      wrap.appendChild(inner);
      blockEl.replaceWith(wrap);
    }
  }
  return container.innerHTML;
}

async function printCleanDocument(): Promise<void> {
  const renderedHtml = await buildLightRenderedHtmlForPrint(textarea.value);
  const eff = getEffectivePageMm(currentPageSize, currentOrientation);
  const frameWin = printFrame.contentWindow;
  const frameDoc = printFrame.contentDocument || frameWin?.document;
  if (!frameWin || !frameDoc) {
    window.print();
    return;
  }

  const baseOptions = {
    renderedHtml,
    docFont: currentDocFont,
    fontSizePt: currentFontSizePt,
    pageSize: currentPageSize,
    orientation: currentOrientation,
    paginationMode: currentPaginationMode,
    pageMargin: currentPageMargin,
    lineSpacing: currentLineSpacing,
    docAccent: currentDocAccent,
    title: resolveDocumentTitle(),
    showDocTitleHeader,
    showPageNumbers,
    compactTables,
  };

  if (currentPaginationMode === 'single-page') {
    const m = getMarginBoxMm(currentPageMargin);
    const contentWidthMm = Math.max(70, eff.widthMm - m.left - m.right);
    printFrame.style.width = `${contentWidthMm}mm`;
    printFrame.style.height = '10000px';

    const probeHtml = buildPrintDocumentHtml({
      ...baseOptions,
      singlePageHeightMm: 10000,
    });
    frameDoc.open();
    frameDoc.write(probeHtml);
    frameDoc.close();
    await waitForFramePaint(frameDoc);

    const sheet = frameDoc.querySelector('.print-sheet') || frameDoc.querySelector('.document-sheet');
    const measuredPx = sheet ? sheet.scrollHeight : 1100;
    const exactHeightMm = computeSinglePageHeightMm(
      measuredPx,
      currentPageMargin,
      eff.heightMm
    );

    printFrame.style.width = `${eff.widthMm}mm`;
    printFrame.style.height = `${exactHeightMm}mm`;
    const finalHtml = buildPrintDocumentHtml({
      ...baseOptions,
      singlePageHeightMm: exactHeightMm,
    });
    frameDoc.open();
    frameDoc.write(finalHtml);
    frameDoc.close();
    await waitForFramePaint(frameDoc);

    frameWin.focus();
    frameWin.print();
    void trackExportSuccess('pdf');
    return;
  }

  printFrame.style.width = `${eff.widthMm}mm`;
  printFrame.style.height = `${eff.heightMm}mm`;
  const printHtml = buildPrintDocumentHtml(baseOptions);
  frameDoc.open();
  frameDoc.write(printHtml);
  frameDoc.close();
  await waitForFramePaint(frameDoc);

  frameWin.focus();
  frameWin.print();
  void trackExportSuccess('pdf');
}

function applyMermaidZoomTransform(): void {
  mermaidZoomCanvas.style.transform = `translate(${mmdPanX}px, ${mmdPanY}px) scale(${mmdZoomScale})`;
  mmdZoomPctEl.textContent = `${Math.round(mmdZoomScale * 100)}%`;
}

function openMermaidZoomModal(svgMarkup: string, name: string): void {
  eaToastCtrl.dismiss();
  mmdActiveSvg = svgMarkup;
  mmdActiveName = name;
  mmdZoomScale = 1;
  mmdPanX = 0;
  mmdPanY = 0;
  mermaidZoomCanvas.innerHTML = sanitizeMermaidSvg(svgMarkup);
  applyMermaidZoomTransform();
  mermaidZoomModal.classList.remove('hidden');
}

function closeMermaidZoomModal(): void {
  mermaidZoomModal.classList.add('hidden');
}

async function hydrateMermaidPreview(markdown: string): Promise<void> {
  const blocks = extractMermaidBlocks(markdown);
  if (blocks.length === 0) return;

  const gen = ++mermaidPreviewGen;
  const nodes = previewBody.querySelectorAll('.mermaid-block');

  for (let i = 0; i < nodes.length; i++) {
    if (gen !== mermaidPreviewGen) return;
    const blockEl = nodes[i] as HTMLElement;
    const idxAttr = blockEl.getAttribute('data-mermaid-index');
    const idx = idxAttr !== null ? Number(idxAttr) : i;
    const code = blocks[idx] ?? '';
    if (!code) continue;

    const result = await renderMermaidToSvgWithMeta(code);
    if (gen !== mermaidPreviewGen) return;

    if (result.svg) {
      let renderSlot = blockEl.querySelector('.mermaid') as HTMLDivElement | null;
      if (!renderSlot) {
        renderSlot = document.createElement('div');
        renderSlot.className = 'mermaid';
        blockEl.prepend(renderSlot);
      }
      renderSlot.innerHTML = sanitizeMermaidSvg(result.svg);
      blockEl.classList.remove('mermaid-error');
      blockEl.classList.add('mermaid-ready');

      blockEl.querySelector('.mermaid-hover-toolbar')?.remove();
      const toolbar = document.createElement('div');
      toolbar.className = 'preview-float-toolbar mermaid-hover-toolbar';
      toolbar.setAttribute('aria-label', 'Mermaid diagram export');

      if (result.repaired) {
        const badge = document.createElement('span');
        badge.className = 'mermaid-repaired-badge';
        badge.textContent = 'Auto-repaired';
        toolbar.appendChild(badge);
      }

      const svgMarkup = result.svg;
      const baseSlug = currentFilename.replace(/\.(md|markdown|mdown|mkd|txt)$/i, '') || 'diagram';
      let bgMode: 'white' | 'transparent' = 'white';

      const copyPngBtn = document.createElement('button');
      copyPngBtn.type = 'button';
      copyPngBtn.className = 'preview-float-btn hover-export-btn';
      copyPngBtn.textContent = 'Copy PNG';
      copyPngBtn.title = 'Copy PNG diagram to clipboard';
      copyPngBtn.addEventListener('click', async () => {
        try {
          const png = await rasterizeSvgToRetinaPng(svgMarkup, `Mermaid Diagram ${idx + 1}`, currentExportScale, bgMode);
          if (!png) {
            showToast('Failed to rasterize diagram');
            return;
          }
          await copyPngBytesToClipboard(png.pngBytes);
          const scaleLabel = currentExportScale === 3 ? 'High-res (3x)' : 'Standard (2x)';
          showToast(`Copied ${scaleLabel} PNG diagram (${bgMode})`);
          void trackExportSuccess('mermaid');
        } catch {
          showToast('Image clipboard unavailable in this browser context');
        }
      });

      const pngBtn = document.createElement('button');
      pngBtn.type = 'button';
      pngBtn.className = 'preview-float-btn hover-export-btn';
      pngBtn.textContent = 'PNG';
      pngBtn.title = 'Download PNG diagram';
      pngBtn.addEventListener('click', async () => {
        const png = await rasterizeSvgToRetinaPng(svgMarkup, `Mermaid Diagram ${idx + 1}`, currentExportScale, bgMode);
        if (!png) {
          showToast('Failed to rasterize diagram');
          return;
        }
        downloadDataUrl(png.dataUrl, `${baseSlug}-diagram-${idx + 1}.png`);
        const scaleLabel = currentExportScale === 3 ? 'High-res (3x)' : 'Standard (2x)';
        showToast(`Downloaded ${scaleLabel} PNG diagram (${bgMode})`);
        void trackExportSuccess('mermaid');
      });

      const svgBtn = document.createElement('button');
      svgBtn.type = 'button';
      svgBtn.className = 'preview-float-btn hover-export-btn';
      svgBtn.textContent = 'SVG';
      svgBtn.title = 'Download vector SVG';
      svgBtn.addEventListener('click', () => {
        downloadSvgMarkup(svgMarkup, `${baseSlug}-diagram-${idx + 1}.svg`);
        showToast('Downloaded vector SVG diagram');
        void trackExportSuccess('mermaid');
      });

      const zoomBtn = document.createElement('button');
      zoomBtn.type = 'button';
      zoomBtn.className = 'preview-float-btn hover-export-btn';
      zoomBtn.textContent = 'Zoom';
      zoomBtn.title = 'Open diagram in fullscreen Pan & Zoom viewer';
      zoomBtn.addEventListener('click', () => {
        openMermaidZoomModal(svgMarkup, `${baseSlug}-diagram-${idx + 1}`);
      });

      const bgBtn = document.createElement('button');
      bgBtn.type = 'button';
      bgBtn.className = 'preview-float-btn hover-export-btn mermaid-bg-toggle';
      bgBtn.textContent = 'White';
      bgBtn.title = 'Toggle PNG background: White / Transparent';
      bgBtn.addEventListener('click', () => {
        bgMode = bgMode === 'white' ? 'transparent' : 'white';
        bgBtn.textContent = bgMode === 'white' ? 'White' : 'Transparent';
      });

      toolbar.append(copyPngBtn, pngBtn, svgBtn, zoomBtn, bgBtn);
      blockEl.appendChild(toolbar);
    } else {
      blockEl.classList.remove('mermaid-ready');
      blockEl.classList.add('mermaid-error');
    }
  }
  if (gen === mermaidPreviewGen) {
    applySheetAutoFit();
    renderPageBreakGuides();
  }
}

function applySmartColgroupToPreviewTables(): void {
  previewBody.querySelectorAll('table').forEach((tbl) => {
    const pcts = computeSmartColumnWidths(tbl as HTMLTableElement);
    tbl.querySelectorAll('colgroup').forEach((cg) => cg.remove());
    const colgroup = document.createElement('colgroup');
    for (const pct of pcts) {
      const col = document.createElement('col');
      col.style.width = `${pct}%`;
      colgroup.appendChild(col);
    }
    tbl.prepend(colgroup);
    tbl.style.width = '100%';
  });
}

function attachTableExportToolbars(): void {
  const baseSlug = currentFilename.replace(/\.(md|markdown|mdown|mkd|txt)$/i, '') || 'table';
  previewBody.querySelectorAll<HTMLElement>('.table-scroll-wrap').forEach((wrap, idx) => {
    const table = wrap.querySelector('table');
    if (!table) return;
    wrap.querySelector('.table-hover-toolbar')?.remove();

    const toolbar = document.createElement('div');
    toolbar.className = 'preview-float-toolbar table-hover-toolbar';
    toolbar.setAttribute('aria-label', 'Table export');

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'preview-float-btn hover-export-btn';
    copyBtn.textContent = 'Copy for Sheets / Excel';
    copyBtn.title = 'Copy table for Google Sheets or Excel';
    copyBtn.addEventListener('click', async () => {
      const matrix = extractTableMatrix(table);
      const tsv = matrixToTsv(matrix);
      try {
        if (typeof navigator.clipboard.write === 'function' && typeof ClipboardItem !== 'undefined') {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([table.outerHTML], { type: 'text/html' }),
              'text/plain': new Blob([tsv], { type: 'text/plain' }),
            }),
          ]);
        } else {
          await navigator.clipboard.writeText(tsv);
        }
        showToast('Copied table for Google Sheets / Excel');
        void trackExportSuccess('table_copy');
      } catch {
        try {
          await navigator.clipboard.writeText(tsv);
          showToast('Copied TSV table for Sheets / Excel');
          void trackExportSuccess('table_copy');
        } catch {
          showToast('Clipboard unavailable');
        }
      }
    });

    const csvBtn = document.createElement('button');
    csvBtn.type = 'button';
    csvBtn.className = 'preview-float-btn hover-export-btn';
    csvBtn.textContent = 'CSV';
    csvBtn.title = 'Download table as UTF-8 CSV';
    csvBtn.addEventListener('click', () => {
      downloadTableAsCsv(table, `${baseSlug}-table-${idx + 1}.csv`);
      showToast('Downloaded CSV table');
      void trackExportSuccess('csv');
    });

    toolbar.append(copyBtn, csvBtn);
    wrap.prepend(toolbar);
  });
}

function renderPreview(): void {
  if (previewRenderTimer !== null) {
    window.clearTimeout(previewRenderTimer);
    previewRenderTimer = null;
  }
  const md = textarea.value;
  previewBody.innerHTML = renderMarkdownToHtml(md);
  const stats = computeDocStats(md);
  docStatsEl.textContent = '';
  const wordsSpan = document.createElement('span');
  wordsSpan.className = 'stat-words';
  wordsSpan.textContent = `${stats.words} words`;
  const readSpan = document.createElement('span');
  readSpan.className = 'stat-read-time';
  readSpan.textContent = ` · ${stats.readingMinutes} min read`;
  docStatsEl.append(wordsSpan, readSpan);
  docStatsEl.title = `${stats.words} words · ${stats.readingMinutes} min read`;
  filenameEl.textContent = currentFilename;
  filenameEl.title = currentFilename;

  const finishLayout = () => {
    applySmartColgroupToPreviewTables();
    attachTableExportToolbars();
    renderOutline(md);
    applySheetAutoFit();
    renderPageBreakGuides();
  };

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(finishLayout);
  } else {
    finishLayout();
  }

  if (!initialMermaidHydrationDone) {
    if (isWebHub) {
      scheduleInitialMermaidHydration(md);
    } else {
      initialMermaidHydrationDone = true;
      if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            void hydrateMermaidPreview(textarea.value || md);
          }, 0);
        });
      } else {
        void hydrateMermaidPreview(md);
      }
    }
  } else {
    clearPendingMermaidSchedule();
    pendingInitialMermaid = false;
    void hydrateMermaidPreview(md);
  }
}

function scheduleRenderPreview(delayMs = 150): void {
  if (previewRenderTimer !== null) {
    window.clearTimeout(previewRenderTimer);
  }
  previewRenderTimer = window.setTimeout(() => {
    previewRenderTimer = null;
    renderPreview();
  }, delayMs);
}

function allBuiltInTemplates(): string[] {
  return [
    ...SAMPLE_PRESETS.map((p) => p.markdown),
    ...Object.values(WEB_DEMO_TEMPLATES).map((t) => t.markdown),
  ];
}

function isBuiltInTemplateText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return allBuiltInTemplates().some((tpl) => tpl.trim() === trimmed);
}

function downloadCurrentMarkdownFallback(): void {
  downloadBlobText(
    textarea.value,
    sanitizeDownloadFilename(currentFilename),
    'text/markdown;charset=utf-8'
  );
}

let activeDraftSafetyKind: 'clear' | 'backup' | 'demo' | 'error' | 'conflict' | null = null;

function hideDraftSafetyBar(): void {
  activeDraftSafetyKind = null;
  if (!draftSafetyBar) return;
  draftSafetyBar.classList.add('hidden');
  draftSafetyBar.classList.remove('is-error');
  draftSafetyBar.innerHTML = '';
}

function hideClearSafetyBar(): void {
  if (activeDraftSafetyKind === 'clear') {
    hideDraftSafetyBar();
  }
}

function showDraftSafetyBar(
  message: string,
  primaryLabel: string,
  onPrimary: () => void,
  isError = false,
  secondary?: { label: string; onClick: () => void },
  kind: 'clear' | 'backup' | 'demo' | 'error' | 'conflict' | null = 'backup'
): void {
  if (!draftSafetyBar) return;
  activeDraftSafetyKind = kind;
  draftSafetyBar.innerHTML = '';
  draftSafetyBar.classList.toggle('is-error', isError);

  const textSpan = document.createElement('span');
  textSpan.className = 'draft-safety-text';
  textSpan.textContent = message;

  const actions = document.createElement('div');
  actions.className = 'draft-safety-actions';

  const primaryBtn = document.createElement('button');
  primaryBtn.type = 'button';
  primaryBtn.className = 'draft-safety-btn draft-safety-btn-primary';
  primaryBtn.textContent = primaryLabel;
  primaryBtn.addEventListener('click', () => {
    onPrimary();
  });

  actions.append(primaryBtn);

  if (secondary) {
    const secBtn = document.createElement('button');
    secBtn.type = 'button';
    secBtn.className = 'draft-safety-btn';
    secBtn.textContent = secondary.label;
    secBtn.addEventListener('click', () => {
      secondary.onClick();
    });
    actions.append(secBtn);
  }

  const dismissBtn = document.createElement('button');
  dismissBtn.type = 'button';
  dismissBtn.className = 'draft-safety-btn draft-safety-btn-dismiss';
  dismissBtn.textContent = 'Dismiss';
  dismissBtn.setAttribute('aria-label', 'Dismiss notice');
  dismissBtn.addEventListener('click', () => {
    hideDraftSafetyBar();
  });

  actions.append(dismissBtn);
  draftSafetyBar.append(textSpan, actions);
  draftSafetyBar.classList.remove('hidden');
}

function showEphemeralDemoBar(savedDraft: DraftSnapshot): void {
  showDraftSafetyBar(
    'Viewing demo preview — your saved draft is safe.',
    'Restore my draft',
    () => {
      restoreDraftSnapshot(savedDraft);
    },
    false,
    undefined,
    'demo'
  );
}

function showDraftBackedUpBar(backup: DraftBackup): void {
  showDraftSafetyBar(
    'Previous text saved locally.',
    'Restore',
    () => {
      restoreDraftSnapshot(backup);
    },
    false,
    undefined,
    'backup'
  );
}

function showStorageSaveErrorBar(): void {
  showDraftSafetyBar(
    'Could not save draft locally in browser storage.',
    'Save .md',
    () => {
      downloadCurrentMarkdownFallback();
    },
    true,
    undefined,
    'error'
  );
}

function restoreDraftSnapshot(snapshot?: DraftSnapshot | null): void {
  const target = snapshot ?? lastDraftBackup;
  if (!target) return;
  isEphemeralDemoActive = false;
  isDemoSessionActive = false;
  isUserDocument = false;
  loadedTemplateSnapshot = null;
  ephemeralSavedDraft = null;
  lastDraftBackup = null;
  textarea.value = target.markdown;
  currentFilename = target.filename;
  draftIsMerged = Boolean(target.isMerged);
  activeHeaderText = '';
  activeFooterText = '';
  activeDocTitle = '';
  const matchedPreset = SAMPLE_PRESETS.find((p) => p.markdown.trim() === textarea.value.trim());
  syncActiveSamplePresetUi(matchedPreset?.id ?? null);
  renderPreview();
  resetDocumentScrollToTop();
  hideDraftSafetyBar();
  void saveDraftNow();
  showToast(`Restored ${target.filename}`, 3500);
}

async function backupSnapshot(
  snapshot: DraftSnapshot,
  reason: DraftBackupReason
): Promise<DraftBackup> {
  const backup = createDraftBackup(snapshot, reason);
  lastDraftBackup = backup;
  showDraftBackedUpBar(backup);
  const res = await persistStorageValues({ draftBackup: backup });
  if (!res.ok) {
    showStorageSaveErrorBar();
  }
  return backup;
}

function backupCurrentDraftBeforeReplace(reason: DraftBackupReason): DraftBackup | null {
  if (isEphemeralDemoActive && ephemeralSavedDraft) {
    const saved = ephemeralSavedDraft;
    isEphemeralDemoActive = false;
    ephemeralSavedDraft = null;
    const backup = createDraftBackup(saved, reason);
    lastDraftBackup = backup;
    showDraftBackedUpBar(backup);
    void persistStorageValues({ draftBackup: backup }).then((res) => {
      if (!res.ok) showStorageSaveErrorBar();
    });
    return backup;
  }

  if (shouldProtectCurrentDraft(textarea.value, allBuiltInTemplates())) {
    const backup = createDraftBackup(
      {
        markdown: textarea.value,
        filename: currentFilename,
        isMerged: draftIsMerged,
      },
      reason
    );
    lastDraftBackup = backup;
    showDraftBackedUpBar(backup);
    void persistStorageValues({ draftBackup: backup }).then((res) => {
      if (!res.ok) showStorageSaveErrorBar();
    });
    return backup;
  }
  return null;
}

function promoteEphemeralDemoBeforeWrite(): void {
  isDemoSessionActive = false;
  if (!isEphemeralDemoActive) return;
  const saved = ephemeralSavedDraft;
  isEphemeralDemoActive = false;
  isDemoSessionActive = false;
  isUserDocument = false;
  loadedTemplateSnapshot = null;
  ephemeralSavedDraft = null;
  if (saved) {
    void backupSnapshot(saved, 'demo-edit');
  }
}

function showDraftConflictBar(remote: AtomicWebDraft): void {
  showDraftSafetyBar(
    `This draft was updated in another tab (${remote.fileName || 'untitled.md'}). Save paused to avoid overwriting.`,
    'Load newer version',
    () => {
      textarea.value = remote.text;
      currentFilename = remote.fileName || 'untitled.md';
      draftIsMerged = Boolean(remote.isMerged);
      currentDraftRev = remote.rev;
      syncActiveSamplePresetUi(null);
      renderPreview();
      hideDraftSafetyBar();
      showToast('Loaded newer draft from other tab', 3500);
    },
    true,
    {
      label: 'Keep this tab',
      onClick: () => {
        void saveDraftNow({ force: true }).then((ok) => {
          if (ok) {
            hideDraftSafetyBar();
            showToast('Saved this tab version', 3000);
          }
        });
      },
    }
  );
}

async function handleDeleteDraftAndBackup(): Promise<void> {
  closeAllToolbarPopovers();
  if (draftTimer) {
    window.clearTimeout(draftTimer);
    draftTimer = undefined;
  }
  isEphemeralDemoActive = false;
  isDemoSessionActive = false;
  isUserDocument = false;
  loadedTemplateSnapshot = null;
  ephemeralSavedDraft = null;
  lastDraftBackup = null;
  const res = await deleteDraftAndBackup();
  if (!res.ok) {
    showStorageSaveErrorBar();
    return;
  }
  currentDraftRev = res.rev ?? 0;
  textarea.value = '';
  currentFilename = 'untitled.md';
  draftIsMerged = false;
  activeHeaderText = '';
  activeFooterText = '';
  activeDocTitle = '';
  syncActiveSamplePresetUi(null);
  setCleanupStatusSummary(null);
  hideDraftSafetyBar();
  renderPreview();
  showToast('Draft and local backup deleted (theme & formatting kept)', 5000);
}

async function saveDraftNow(options?: { force?: boolean }): Promise<boolean> {
  const res = await saveAtomicDraft({
    text: textarea.value,
    fileName: currentFilename,
    isMerged: draftIsMerged,
    expectedRev: options?.force ? undefined : currentDraftRev,
    force: options?.force,
  });
  if (res.conflict && res.currentDraft) {
    showDraftConflictBar(res.currentDraft);
    return false;
  }
  if (!res.ok) {
    showStorageSaveErrorBar();
    return false;
  }
  if (typeof res.rev === 'number') {
    currentDraftRev = res.rev;
  }
  return true;
}

function flushPendingDraftSave(): void {
  if (draftTimer === undefined) return;
  window.clearTimeout(draftTimer);
  draftTimer = undefined;
  if (isEphemeralDemoActive) return;
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    void saveDraftNow();
    return;
  }
  const res = saveAtomicDraftSync({
    text: textarea.value,
    fileName: currentFilename,
    isMerged: draftIsMerged,
    expectedRev: currentDraftRev,
  });
  if (res.ok && typeof res.rev === 'number') {
    currentDraftRev = res.rev;
  }
}

function scheduleSaveDraft(): void {
  if (draftTimer) window.clearTimeout(draftTimer);
  draftTimer = window.setTimeout(() => {
    draftTimer = undefined;
    void saveDraftNow();
  }, 250);
}

async function trackExportSuccess(actionGroup: RatingActionGroup): Promise<void> {
  // Never track or write exportSuccessCount on the web hub (no #rating-widget)
  if (isWebHub || !ratingWidget) return;
  if (isEphemeralDemoActive || isDemoSessionActive || !isUserDocument || !textarea.value.trim()) {
    return;
  }
  const { shouldShowWidget } = await recordSuccessfulAction({
    actionGroup,
    docText: textarea.value,
  });
  if (shouldShowWidget) {
    if (ratingShowTimer !== undefined) {
      window.clearTimeout(ratingShowTimer);
    }
    ratingShowTimer = window.setTimeout(() => {
      ratingShowTimer = undefined;
      ratingWidget.classList.remove('hidden');
    }, RATING_SHOW_DELAY_MS);
  }
}

async function refreshPlanBadge(): Promise<void> {
  if (planBadgeLabel) {
    planBadgeLabel.textContent = await getPlanBadgeText();
  }
}

function markCopyNoticeStale(): void {
  if (copyNoticeBar.classList.contains('hidden')) return;
  if (copyNoticeHideTimer !== null) {
    window.clearTimeout(copyNoticeHideTimer);
    copyNoticeHideTimer = null;
  }
  copyNoticeText.textContent = 'Document changed — copy again';
  copyAgainBtn?.classList.remove('hidden');
  scheduleCopyNoticeAutoHide(10000);
}

function scheduleAutoRefreshClipboard(): void {
  // Never overwrite the user's clipboard in the background after manual Copy.
  markCopyNoticeStale();
}

function openLicenseModal(): void {
  eaToastCtrl.dismiss();
  licenseFeedback.classList.add('hidden');
  void getLicenseState().then((st) => {
    licenseKeyInput.value = st.key ?? '';
  });
  el<HTMLParagraphElement>('early-access-copy').textContent = EARLY_ACCESS_POLICY_COPY;
  licenseModal.classList.remove('hidden');
}

function closeLicenseModal(): void {
  licenseModal.classList.add('hidden');
}

function syncAddCurrentDraftButton(): void {
  const alreadyIncluded = mergeFiles.some((f) => f.id === 'current-draft');
  mergeAddCurrentBtn.disabled = alreadyIncluded;
  mergeAddCurrentBtn.textContent = alreadyIncluded
    ? '✓ Current Draft Added'
    : '+ Include Current Draft';
}

function renderMergeFileList(): void {
  mergeFileListEl.innerHTML = '';
  syncAddCurrentDraftButton();

  if (mergeFiles.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'form-msg';
    empty.textContent =
      'No files added yet. Click "+ Add .md Files", "+ Include Current Draft", or "Load 2 Demos".';
    mergeFileListEl.appendChild(empty);
    return;
  }

  mergeFiles.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'merge-item';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'merge-item-name';
    nameSpan.textContent = `${index + 1}. ${item.name}`;

    const controls = document.createElement('div');
    controls.className = 'pane-controls';

    const upBtn = document.createElement('button');
    upBtn.className = 'btn btn-xs';
    upBtn.type = 'button';
    upBtn.textContent = '↑';
    upBtn.disabled = index === 0;
    upBtn.addEventListener('click', () => {
      const prev = mergeFiles[index - 1];
      mergeFiles[index - 1] = item;
      mergeFiles[index] = prev;
      renderMergeFileList();
    });

    const downBtn = document.createElement('button');
    downBtn.className = 'btn btn-xs';
    downBtn.type = 'button';
    downBtn.textContent = '↓';
    downBtn.disabled = index === mergeFiles.length - 1;
    downBtn.addEventListener('click', () => {
      const next = mergeFiles[index + 1];
      mergeFiles[index + 1] = item;
      mergeFiles[index] = next;
      renderMergeFileList();
    });

    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn btn-xs';
    removeBtn.type = 'button';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => {
      mergeFiles.splice(index, 1);
      renderMergeFileList();
    });

    controls.append(upBtn, downBtn, removeBtn);
    row.append(nameSpan, controls);
    mergeFileListEl.appendChild(row);
  });
}

function openMergeModal(): void {
  eaToastCtrl.dismiss();
  renderMergeFileList();
  mergeModal.classList.remove('hidden');
}

function closeMergeModal(): void {
  mergeModal.classList.add('hidden');
}

async function readFilesFromList(fileList: FileList | File[]): Promise<MergeFileItem[]> {
  const files = Array.from(fileList);
  const items: MergeFileItem[] = [];
  for (const file of files) {
    const content = stripUtf8Bom(await file.text());
    items.push({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      content,
    });
  }
  return items;
}

async function handleIncomingFiles(files: FileList | File[], openMergeOnSingle = false): Promise<void> {
  const loaded = await readFilesFromList(files);
  if (loaded.length === 0) return;

  const dismissed = (await getStorageValues(['dismissedFileUrlHint'])).dismissedFileUrlHint;
  if (!dismissed) {
    fileUrlHint.classList.remove('hidden');
  }

  if (loaded.length === 1 && !openMergeOnSingle) {
    isDemoSessionActive = false;
    hideClearSafetyBar();
    const backup = backupCurrentDraftBeforeReplace('open-file');

    currentFilename = loaded[0].name;
    draftIsMerged = false;
    textarea.value = loaded[0].content;
    isUserDocument = Boolean(loaded[0].content.trim());
    loadedTemplateSnapshot = null;
    syncActiveSamplePresetUi(null);
    renderPreview();
    resetDocumentScrollToTop();
    scheduleSaveDraft();
    setCleanupStatusSummary(formatStatusCleanupSummary('Loaded', loaded[0].content, loaded[0].content));

    if (backup) {
      showToast(`Loaded ${loaded[0].name}`, 9000, {
        label: 'Undo',
        onClick: () => {
          restoreDraftSnapshot(backup);
        },
      });
    } else {
      showToast(`Loaded ${loaded[0].name}`);
    }
    return;
  }

  mergeFiles.push(...loaded);
  openMergeModal();
  showToast(`Added ${loaded.length} file(s) to Merge queue`);
}

function applyMarkdownFormat(fmt: string): void {
  const start = textarea.selectionStart ?? 0;
  const end = textarea.selectionEnd ?? 0;
  const value = textarea.value;
  const selected = value.slice(start, end);

  let insertText = '';
  let cursorOffset = 0;

  switch (fmt) {
    case 'h1':
      insertText = `# ${selected || 'Heading 1'}`;
      cursorOffset = insertText.length;
      break;
    case 'h2':
      insertText = `## ${selected || 'Heading 2'}`;
      cursorOffset = insertText.length;
      break;
    case 'bold':
      insertText = `**${selected || 'bold text'}**`;
      cursorOffset = selected ? insertText.length : 2;
      break;
    case 'italic':
      insertText = `*${selected || 'italic text'}*`;
      cursorOffset = selected ? insertText.length : 1;
      break;
    case 'list':
      insertText = selected
        ? selected.split('\n').map((l) => `- ${l}`).join('\n')
        : '- List item';
      cursorOffset = insertText.length;
      break;
    case 'checklist':
      insertText = selected
        ? selected.split('\n').map((l) => `- [ ] ${l}`).join('\n')
        : '- [ ] Task item';
      cursorOffset = insertText.length;
      break;
    case 'table':
      insertText = `\n| Column 1 | Column 2 |\n|---|---|\n| Value A | Value B |\n`;
      cursorOffset = insertText.length;
      break;
    case 'code':
      insertText = `\n\`\`\`typescript\n${selected || 'console.log("Hello");'}\n\`\`\`\n`;
      cursorOffset = insertText.length;
      break;
    case 'math':
      insertText = `$${selected || 'x^2 + y^2 = r^2'}$`;
      cursorOffset = insertText.length;
      break;
    case 'quote':
      insertText = selected
        ? selected.split('\n').map((l) => `> ${l}`).join('\n')
        : '> Blockquote';
      cursorOffset = insertText.length;
      break;
    default:
      return;
  }

  promoteEphemeralDemoBeforeWrite();
  textarea.value = value.slice(0, start) + insertText + value.slice(end);
  textarea.focus();
  const nextPos = start + cursorOffset;
  textarea.setSelectionRange(nextPos, nextPos);
  renderPreview();
  scheduleSaveDraft();
}

function downloadBlobText(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let copyNoticeHideTimer: number | null = null;

function positionCopyNoticeCard(): void {
  if (copyNoticeBar.classList.contains('hidden')) return;
  if (isMobilePopoverViewport()) {
    copyNoticeBar.style.top = '';
    copyNoticeBar.style.left = '';
    copyNoticeBar.style.right = '';
    copyNoticeBar.style.bottom = '';
    return;
  }
  const rect = copyRichBtn.getBoundingClientRect();
  copyNoticeBar.style.visibility = 'hidden';
  copyNoticeBar.style.top = '0px';
  copyNoticeBar.style.left = '0px';
  copyNoticeBar.style.right = 'auto';
  copyNoticeBar.style.bottom = 'auto';
  const cardRect = copyNoticeBar.getBoundingClientRect();
  const margin = 12;
  const top = Math.min(window.innerHeight - cardRect.height - margin, rect.bottom + 8);
  const left = Math.max(margin, Math.min(rect.left, window.innerWidth - cardRect.width - margin));
  copyNoticeBar.style.top = `${Math.round(Math.max(margin, top))}px`;
  copyNoticeBar.style.left = `${Math.round(left)}px`;
  copyNoticeBar.style.visibility = '';
}

function scheduleCopyNoticeAutoHide(delayMs = 7000): void {
  if (copyNoticeHideTimer !== null) {
    window.clearTimeout(copyNoticeHideTimer);
  }
  copyNoticeHideTimer = window.setTimeout(() => {
    hideCopyNoticeCard();
  }, delayMs);
}

function showCopyNoticeCard(): void {
  copyNoticeBar.classList.remove('hidden');
  positionCopyNoticeCard();
  scheduleCopyNoticeAutoHide(7000);
}

function hideCopyNoticeCard(): void {
  if (copyNoticeHideTimer !== null) {
    window.clearTimeout(copyNoticeHideTimer);
    copyNoticeHideTimer = null;
  }
  copyNoticeBar.classList.add('hidden');
  copyNoticeBar.style.top = '';
  copyNoticeBar.style.left = '';
  copyNoticeBar.style.right = '';
  copyNoticeBar.style.bottom = '';
  copyNoticeBar.style.visibility = '';
}

copyNoticeBar.addEventListener('mouseenter', () => {
  if (copyNoticeHideTimer !== null) {
    window.clearTimeout(copyNoticeHideTimer);
    copyNoticeHideTimer = null;
  }
});
copyNoticeBar.addEventListener('mouseleave', () => {
  if (!copyNoticeBar.classList.contains('hidden')) {
    scheduleCopyNoticeAutoHide(4000);
  }
});

function prepareMarkdownForRichCopy(raw: string, stripSourceLinks: boolean): string {
  return cleanAiArtifacts(raw, { stripSourceLinks });
}

async function performRichCopy(): Promise<void> {
  try {
    const cleaned = prepareMarkdownForRichCopy(textarea.value, currentStripSourceLinks);
    const [preRenderedMedia, { copyRichTextToClipboard }] = await Promise.all([
      prepareDocumentMediaForExport(cleaned),
      import('./clipboard-html'),
    ]);
    const result = await copyRichTextToClipboard(cleaned, {
      docFont: currentDocFont,
      fontSizePt: currentFontSizePt,
      lineSpacing: currentLineSpacing,
      docAccent: currentDocAccent,
      stripSourceLinks: currentStripSourceLinks,
      preRenderedMedia,
    });

    if (result.mode === 'plain') {
      copyBtnTimer && window.clearTimeout(copyBtnTimer);
      copyRichBtn.classList.remove('btn-copied');
      hideCopyNoticeCard();
      showToast(
        'Copied as plain text — your browser blocked formatted paste. Check clipboard permissions or download Word (.docx) / PDF.',
        8500,
        undefined,
        'warning'
      );
      return;
    }

    if (result.mode === 'failed') {
      copyBtnTimer && window.clearTimeout(copyBtnTimer);
      copyRichBtn.classList.remove('btn-copied');
      hideCopyNoticeCard();
      showToast(
        `Copy failed: ${result.error || 'Clipboard unavailable'}`,
        7000,
        undefined,
        'warning'
      );
      return;
    }

    const copyLabelEl = copyRichBtn.querySelector<HTMLElement>('.btn-primary-main') || copyRichBtn;
    copyBtnTimer && window.clearTimeout(copyBtnTimer);
    copyRichBtn.classList.add('btn-copied');
    copyLabelEl.textContent = '✓ Copied! Ready to Paste';
    copyBtnTimer = window.setTimeout(() => {
      copyRichBtn.classList.remove('btn-copied');
      copyLabelEl.textContent = 'Copy for Google Docs';
    }, 4000);

    copyNoticeText.textContent = `Copied! ${getCopyShortcutCaption()}`;
    copyAgainBtn?.classList.add('hidden');
    copyLandscapeHint.classList.toggle('hidden', currentOrientation !== 'landscape');
    showCopyNoticeCard();
    if (!isMobilePopoverViewport()) {
      showToast('Copied formatted text — paste into Google Docs, Word, or Notion', 5000);
    }
    await trackExportSuccess('gdocs');
  } catch (err) {
    showToast(`Copy failed: ${err instanceof Error ? err.message : 'Clipboard unavailable'}`, 7000, undefined, 'warning');
  }
}

async function init(): Promise<void> {
  applyLocalizedTitle();
  const copySubEl = optEl<HTMLElement>('copy-btn-sub');
  if (copySubEl) {
    copySubEl.textContent = getCopyShortcutCaption();
  }

  const stored = await getStorageValues([
    'theme',
    'docFont',
    'fontSizePt',
    'pageSize',
    'pageSizeManual',
    'orientation',
    'paginationMode',
    'pageMargin',
    'lineSpacing',
    'quickStyle',
    'docAccent',
    'previewZoom',
    'viewMode',
    'showDocTitleHeader',
    'showPageNumbers',
    'syncScroll',
    'stripSourceLinks',
    'draftMarkdown',
    'draftFilename',
    'draftIsMerged',
    'draftRev',
    'dismissedFileUrlHint',
    'quickGuideDismissed',
  ]);
  currentDraftRev =
    (typeof chrome !== 'undefined' && chrome.storage?.local
      ? stored.draftRev
      : readAtomicWebDraft()?.rev ?? stored.draftRev) ?? 0;

  currentDocFont = stored.docFont;
  currentFontSizePt = stored.fontSizePt;
  currentPageSize =
    stored.pageSizeManual && stored.pageSize in PAGE_SIZES
      ? stored.pageSize
      : detectDefaultPageSize();
  currentOrientation = stored.orientation;
  currentPaginationMode = stored.paginationMode;
  currentPageMargin =
    stored.pageMargin in PAGE_MARGINS ? stored.pageMargin : 'normal';
  currentLineSpacing = stored.lineSpacing;
  currentQuickStyle =
    stored.quickStyle in QUICK_STYLES ? stored.quickStyle : 'clean-sans';
  currentDocAccent = stored.docAccent in DOC_ACCENTS ? stored.docAccent : 'slate';
  previewZoom = typeof stored.previewZoom === 'number' ? stored.previewZoom : 'auto';
  currentViewMode =
    stored.viewMode === 'editor' || stored.viewMode === 'preview' ? stored.viewMode : 'split';
  showDocTitleHeader = stored.showDocTitleHeader;
  showPageNumbers = stored.showPageNumbers;
  currentStripSourceLinks = Boolean(stored.stripSourceLinks);
  if (chkStripSourceLinks) {
    chkStripSourceLinks.checked = currentStripSourceLinks;
  }

  let initialThemePref: ThemePreference = stored.theme;
  if (isWebHub) {
    try {
      const hasStudioTheme = window.localStorage.getItem('md_studio_theme') !== null;
      const webTheme = window.localStorage.getItem('markdowntodocs_web_theme_v1');
      if (!hasStudioTheme) {
        initialThemePref =
          webTheme === 'system' || webTheme === 'light' || webTheme === 'dark'
            ? webTheme
            : 'system';
      }
    } catch {
      // Ignore storage access errors
    }
  }
  applyThemePreference(initialThemePref);
  applyDocAccent(currentDocAccent);
  applyViewMode(currentViewMode);
  applyPreviewSettings();
  applySyncScrollToggle(stored.syncScroll);
  await refreshPlanBadge();
  refreshFileSchemeAccessStatus();

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refreshFileSchemeAccessStatus);
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (currentThemePref === 'system') {
        applyThemePreference('system');
      }
    });
  }

  if (!isWebHub && !stored.quickGuideDismissed) {
    quickGuideCard.classList.remove('hidden');
  }

  const params = new URLSearchParams(window.location.search);
  const demoKey = params.get('demo') || '';

  if (isWebHub && demoKey && demoKey in WEB_DEMO_TEMPLATES) {
    try {
      const cleanedUrl = stripDemoQueryParam(window.location.href);
      window.history.replaceState(null, '', cleanedUrl);
    } catch {
      // Ignore history API errors in restricted contexts
    }

    const demoBoot = resolveDemoBoot(
      {
        draftMarkdown: stored.draftMarkdown,
        draftFilename: stored.draftFilename,
        draftIsMerged: stored.draftIsMerged,
      },
      WEB_DEMO_TEMPLATES[demoKey]
    );
    if (demoBoot.mode === 'ephemeral') {
      isEphemeralDemoActive = true;
      isDemoSessionActive = true;
      isUserDocument = false;
      ephemeralSavedDraft = demoBoot.savedDraft;
      loadWebDemoTemplate(demoKey, false, { ephemeral: true });
      loadedTemplateSnapshot = textarea.value;
      showEphemeralDemoBar(demoBoot.savedDraft);
    } else {
      isEphemeralDemoActive = false;
      isDemoSessionActive = true;
      isUserDocument = false;
      ephemeralSavedDraft = null;
      loadWebDemoTemplate(demoKey, false, { ephemeral: true });
      loadedTemplateSnapshot = textarea.value;
    }
    window.setTimeout(() => {
      document.getElementById('live-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  } else if (params.get('source') === 'viewer') {
    const handoff = await consumeViewerHandoff(params.get('handoff'));
    if (handoff) {
      textarea.value = stripUtf8Bom(handoff.markdown);
      currentFilename = handoff.filename || 'document.md';
      draftIsMerged = false;
      isUserDocument = Boolean(textarea.value.trim());
      loadedTemplateSnapshot = null;
      if (handoff.isFileUrl && !stored.dismissedFileUrlHint) {
        fileUrlHint.classList.remove('hidden');
      }
    }
  } else {
    const resolved = resolveInitialDraft(
      {
        draftMarkdown: stored.draftMarkdown,
        draftFilename: stored.draftFilename,
        draftIsMerged: stored.draftIsMerged,
      },
      SAMPLE_AI_DOC
    );

    if (!resolved.usedFallback) {
      let restoredMarkdown = resolved.markdown;
      let restoredFilename = resolved.filename;
      if (isKnownLegacySample(restoredMarkdown, restoredFilename, resolved.isMerged)) {
        await backupSnapshot(
          {
            markdown: restoredMarkdown,
            filename: restoredFilename,
            isMerged: resolved.isMerged,
          },
          'legacy-migration'
        );
        if (restoredMarkdown.includes(LEGACY_BRAND_MARKER)) {
          restoredMarkdown = restoredMarkdown.replace(LEGACY_BRAND_MARKER, UPDATED_BRAND_MARKER);
        } else {
          restoredMarkdown = SAMPLE_AI_DOC;
          restoredFilename = 'q4-business-report.md';
        }
      }
      textarea.value = restoredMarkdown;
      currentFilename = restoredFilename;
      draftIsMerged = resolved.isMerged;
      const isTemplateDraft = isBuiltInTemplateText(restoredMarkdown);
      isUserDocument = Boolean(restoredMarkdown.trim()) && !isTemplateDraft;
      loadedTemplateSnapshot = isTemplateDraft ? restoredMarkdown : null;
      if (restoredMarkdown !== stored.draftMarkdown || restoredFilename !== stored.draftFilename) {
        const saveRes = await saveAtomicDraft({
          text: restoredMarkdown,
          fileName: restoredFilename,
          isMerged: resolved.isMerged,
          force: true,
        });
        if (saveRes.ok && typeof saveRes.rev === 'number') {
          currentDraftRev = saveRes.rev;
        } else if (!saveRes.ok) {
          showStorageSaveErrorBar();
        }
      }
    } else {
      textarea.value = SAMPLE_AI_DOC;
      currentFilename = 'q4-business-report.md';
      draftIsMerged = false;
      isUserDocument = false;
      loadedTemplateSnapshot = SAMPLE_AI_DOC;
      const saveRes = await saveAtomicDraft({
        text: SAMPLE_AI_DOC,
        fileName: 'q4-business-report.md',
        isMerged: false,
        force: true,
      });
      if (saveRes.ok && typeof saveRes.rev === 'number') {
        currentDraftRev = saveRes.rev;
      } else if (!saveRes.ok) {
        showStorageSaveErrorBar();
      }
    }
  }

  initWebsiteCwsButtons();
  const matchedPreset = SAMPLE_PRESETS.find((p) => p.markdown.trim() === textarea.value.trim());
  syncActiveSamplePresetUi(matchedPreset?.id ?? null);
  await yieldToMain();
  renderPreview();
  resetDocumentScrollToTop();
}

function initWebsiteCwsButtons(): void {
  if (!isWebHub || typeof document === 'undefined') return;
  const buttons = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-cws-cta]'));
  for (const btn of buttons) {
    if (CWS_EXTENSION_URL) {
      const existingHref = btn.getAttribute('href') ?? '';
      if (!existingHref.startsWith(CWS_EXTENSION_URL)) {
        btn.href = CWS_EXTENSION_URL;
      }
      btn.setAttribute('target', '_blank');
      btn.setAttribute('rel', 'noopener noreferrer');
      btn.setAttribute('title', 'Install from Chrome Web Store');
      btn.classList.remove('hidden');
      if (!btn.classList.contains('btn-chrome-soon')) {
        btn.classList.add('btn-chrome');
      }
    }
  }
}

interface WebDemoTemplate {
  filename: string;
  label: string;
  orientation?: PageOrientation;
  paginationMode?: PaginationMode;
  toastMessage?: string;
  markdown: string;
}

const WEB_DEMO_TEMPLATES: Record<string, WebDemoTemplate> = {
  'google-docs': {
    label: 'AI Chat → Google Docs',
    filename: 'q4-business-report.md',
    orientation: 'portrait',
    markdown: `# Q4 Business & Revenue Report

> [!TIP]
> Processed locally in your browser — formatted for **Google Docs**, **Word (.docx)**, and **PDF**.

## Executive Revenue Summary

Strong enterprise renewals pushed Q4 recurring revenue to **$2.93M**, up **24.6%** year-over-year while keeping net retention at **118%**.

| Region | Q4 Revenue | Q4 Target | YoY Growth |
|:---|---:|---:|---:|
| **North America** | $1,420,000 | $1,300,000 | +26.4% |
| **Europe** | $890,000 | $840,000 | +19.2% |
| **Asia-Pacific** | $620,000 | $560,000 | +28.9% |

## Margin & Growth Model

Operating margin expanded across all three cohorts:

$$
\\text{Net Growth} = \\frac{R_{Q4} - R_{Q3}}{R_{Q3}} \\times 100\\% = +14.8\\%
$$

\`\`\`mermaid
flowchart LR
  A["AI Chat Output"] --> B["Clean & Format Locally"]
  B --> C["Google Docs"]
  B --> D["Word (.docx)"]
  B --> E["Clean PDF"]
\`\`\``,
  },
  word: {
    label: 'Markdown → Word (.docx)',
    filename: 'technical-report.md',
    orientation: 'portrait',
    markdown: `# Quarterly Analysis & Editable Word Export

Click **Word (.docx)** to download a clean Word document with formulas you can edit directly inside Word and tables that fit the page.

## Inline & Display Equations

Given step size \\(\\Delta t > 0\\) and stability factor \\(\\lambda = 0.85\\), the error bound satisfies:

\\[
E(N) \\le C \\cdot \\frac{\\sqrt{\\Delta t}}{1 - \\lambda} + \\int_{0}^{T} \\alpha(s)\\, ds
\\]

## Export Checklist

| Markdown Feature | Word (.docx) Output | Editable in Word |
|---|---|---|
| \`$$...$$\` & \`\\[...\\]\` | Real Word equation | Yes |
| \`$...$\` & \`\\(...\\)\` | Inline Word equation | Yes |
| Markdown Tables | Clean columns that fit the page | Yes |`,
  },
  'word-benchmark': {
    label: 'Word Benchmark (London / Berlin / München)',
    filename: 'word-benchmark.md',
    orientation: 'portrait',
    markdown: `## Q4 Performance Summary

| City | Code | Sales |
|:---|---:|---:|
| London | 007 | €500K |
| Berlin | 019 | €630K |
| München | 042 | €890K |

**Total:** €2,020K

$$G = \\frac{Q4 - Q3}{Q3}$$

$$\\sigma = \\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i - \\mu)^2}$$

$$\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$$`,
  },
  mermaid: {
    label: 'Mermaid → 2x PNG & SVG',
    filename: 'architecture-diagram.md',
    orientation: 'portrait',
    markdown: `# Team Workflow Diagram (PNG & SVG)

Hover over the diagram below to **Copy PNG**, download **PNG** (White or Transparent), save **SVG**, or inspect with **Zoom**.

\`\`\`mermaid
flowchart LR
  A["AI Chat (ChatGPT / Mistral / Claude)"] --> B["Auto-Clean & Fix Labels"]
  B --> C["Google Docs (Crisp Images)"]
  B --> D["Word (.docx) Editable Math"]
  B --> E["Clean PDF / SVG"]
\`\`\``,
  },
  'mermaid-svg': {
    label: 'Mermaid → Vector SVG',
    filename: 'sequence-diagram.md',
    orientation: 'portrait',
    markdown: `# Sequence Flow & Vector SVG Export

Hover the diagram to download a sharp vector **SVG** or open the interactive **Pan & Zoom** viewer.

\`\`\`mermaid
sequenceDiagram
  participant User as Browser Tab
  participant Studio as Live Studio (Local)
  participant Clip as Clipboard / File
  User->>Studio: Paste AI or Open .md
  Studio->>Studio: Clean + Format Locally
  Studio->>Clip: Export to Docs / Word / SVG / PDF
\`\`\``,
  },
  tables: {
    label: 'Tables → Excel / CSV',
    filename: 'sales-summary-table.md',
    orientation: 'landscape',
    markdown: `# Regional Sales Table (Excel, Sheets & CSV)

Hover over the table below and click **Copy for Sheets / Excel** or **CSV** (keeps Cyrillic & accents), or copy the full document to Google Docs in **Landscape**.

| Region | City | Q3 Sales | Q4 Sales | Target | Growth | Manager | Status |
|---|---|---|---|---|---|---|---|
| Central Europe | München | €120,000 | €148,000 | €135,000 | +23.3% | Anna | On Track |
| Western Europe | London | €84,000 | €96,500 | €90,000 | +14.9% | Claire | On Track |
| North America | Toronto | €210,000 | €245,000 | €230,000 | +16.7% | Maya | Exceeded |
| Eastern Europe | Київ | €72,000 | €88,000 | €80,000 | +22.2% | Olena | Exceeded |`,
  },
  pdf: {
    label: 'Long Single-Page PDF Report',
    filename: 'q4-single-page-report.md',
    orientation: 'portrait',
    paginationMode: 'single-page',
    toastMessage:
      'Loaded Long Report in Single-Page Continuous PDF mode (no page breaks) — click PDF to test!',
    markdown: `# Q4 2026 Business & Operations Report

> [!TIP]
> **Single-Page Continuous PDF mode is active** — click **PDF** (or **Cmd/Ctrl+P**) to save this entire report as one continuous tall page with **no page breaks** and no website URLs in the corners.

## 1. Executive Summary

During Q4 2026, revenue grew across every region while **your text stays in your browser and is never uploaded**.

- **Private by default:** Every edit and export runs locally in your browser.
- **No broken charts:** Continuous Single-Page PDF keeps tall diagrams and tables intact without splitting them across pages.
- **Consistent layout:** Choose your font, size, margins, and paper format once for clean PDF and Word exports.

## 2. Document Workflow

\`\`\`mermaid
flowchart LR
  A["AI Chat / Local .md"] --> B["Clean Citations"]
  B --> C["Preview & Page Style"]
  C --> D["Single-Page PDF"]
  C --> E["Word (.docx) Editable Math"]
\`\`\`

## 3. Growth Model

Quarterly revenue growth combines renewal expansion with new customer bookings:

$$
\\text{Net Growth} = \\frac{R_{Q4} - R_{Q3}}{R_{Q3}} \\times 100\\% = +14.8\\%
$$

## 4. Regional Performance Summary

| Region | Office | Q3 Revenue | Q4 Revenue | Target | Retention | Status |
|:---|:---|---:|---:|---:|---:|:---|
| Central Europe | München | €840k | €980k | €920k | 114% | On Track |
| Western Europe | London | €310k | €365k | €340k | 112% | On Track |
| North America | New York | €1.22M | €1.42M | €1.30M | 118% | Exceeded |
| Asia-Pacific | Tokyo | €510k | €620k | €560k | 115% | Exceeded |

## 5. Final Review Checklist

- [x] Verify **Single-Page Continuous** PDF keeps tables and charts together
- [x] Confirm documents stay inside your browser and are never uploaded
- [x] Check that wide tables fit comfortably without awkward word breaks
- [ ] Click **PDF** or adjust **Page ▾** above the preview

> [!NOTE]
> Switch between **Multi-Page** and **Single-Page Continuous** anytime inside **Page ▾** above the preview.`,
  },
  'rich-text': {
    label: 'Markdown → Formatted Text',
    filename: 'gmail-notion-update.md',
    orientation: 'portrait',
    markdown: `# Weekly Team Update

Copy with **Copy for Google Docs** and paste cleanly into **Gmail**, **Notion**, **Confluence**, or **Slack** with no dark chat backgrounds.

## Highlights

1. **Private processing:** Your notes stay inside your browser.
2. **Clean lists & quotes:** Nested bullets and blockquotes stay intact.
3. **Clear formatting:** Bold, *italics*, \`code\`, and links look neat everywhere.`,
  },
  html: {
    label: 'Markdown → Clean HTML',
    filename: 'semantic-article.md',
    orientation: 'portrait',
    markdown: `# Clean HTML Article

Preview clean HTML headings, readable tables, and code blocks ready for documentation sites or blogs.

## Release Checklist

| Step | Owner | Verification |
|---|---|---|
| Clean HTML | Browser | Ready to publish |
| Readable Tables | Layout | Fits page cleanly |
| Sharp Diagrams | SVG Export | Scales to any screen |`,
  },
};

function resetDocumentScrollToTop(): void {
  textarea.scrollTop = 0;
  if (document.activeElement === textarea) {
    try {
      textarea.setSelectionRange(0, 0);
    } catch {
      /* ignore selection errors on hidden mobile textarea */
    }
  }
  previewScroll.scrollTop = 0;
  previewScroll.scrollLeft = 0;
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      textarea.scrollTop = 0;
      previewScroll.scrollTop = 0;
      previewScroll.scrollLeft = 0;
    });
  }
}

function syncActiveSamplePresetUi(activeId: SamplePresetId | null): void {
  document.querySelectorAll<HTMLButtonElement>('.sample-preset-item[data-sample-preset]').forEach((item) => {
    const isMatch = activeId !== null && item.getAttribute('data-sample-preset') === activeId;
    item.classList.toggle('is-active', isMatch);
    item.setAttribute('aria-checked', String(isMatch));
  });
}

function loadWebDemoTemplate(
  demoKey: string,
  scrollToStudio = true,
  options?: { ephemeral?: boolean }
): void {
  const tpl = WEB_DEMO_TEMPLATES[demoKey];
  if (!tpl) return;
  const isEphemeral = Boolean(options?.ephemeral);
  if (!isEphemeral) {
    backupCurrentDraftBeforeReplace('sample');
  }
  textarea.value = tpl.markdown;
  currentFilename = tpl.filename;
  draftIsMerged = false;
  isUserDocument = false;
  loadedTemplateSnapshot = tpl.markdown;
  activeHeaderText = '';
  activeFooterText = '';
  activeDocTitle = '';
  if (tpl.orientation && tpl.orientation !== currentOrientation) {
    currentOrientation = tpl.orientation;
    if (!isEphemeral) {
      void setStorageValue('orientation', currentOrientation);
    }
  }
  if (tpl.paginationMode && tpl.paginationMode !== currentPaginationMode) {
    currentPaginationMode = tpl.paginationMode;
    if (!isEphemeral) {
      void setStorageValue('paginationMode', currentPaginationMode);
    }
  }
  previewZoom = 'auto';
  previewScroll.scrollLeft = 0;
  syncActiveSamplePresetUi(null);
  applyPreviewSettings();
  if (!isEphemeral) {
    void setStorageValue('previewZoom', 'auto');
  }
  renderPreview();
  resetDocumentScrollToTop();
  if (!isEphemeral) {
    scheduleSaveDraft();
  }
  if (scrollToStudio) {
    document.getElementById('live-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setMobilePane('preview');
  }
  showToast(tpl.toastMessage || `Loaded "${tpl.label}" in Live Studio`, tpl.toastMessage ? 6500 : 4000);
}

const DEMO_KEY_TO_PRESET: Record<
  string,
  { presetId: SamplePresetId; paginationMode?: PaginationMode; toastMessage?: string }
> = {
  'google-docs': { presetId: 'business-report' },
  word: { presetId: 'math-homework' },
  pdf: {
    presetId: 'university-paper',
    paginationMode: 'single-page',
    toastMessage: 'Loaded "University Paper" in Single-Page Continuous PDF mode',
  },
  mermaid: { presetId: 'technical-spec' },
  tables: { presetId: 'meeting-notes' },
};

document.querySelectorAll<HTMLElement>('[data-load-demo]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.getAttribute('data-load-demo') || '';
    const mapped = DEMO_KEY_TO_PRESET[key];
    if (mapped) {
      loadSamplePreset(mapped.presetId, {
        scrollToStudio: true,
        paginationMode: mapped.paginationMode,
        toastMessage: mapped.toastMessage,
      });
      return;
    }
    loadWebDemoTemplate(key, true);
  });
});

// Editor & Formatting bar listeners
textarea.addEventListener('input', () => {
  promoteEphemeralDemoBeforeWrite();
  if (textarea.value.trim().length > 0) {
    hideClearSafetyBar();
  }
  if (
    textarea.value.trim().length > 0 &&
    (loadedTemplateSnapshot === null || textarea.value !== loadedTemplateSnapshot)
  ) {
    isUserDocument = true;
    loadedTemplateSnapshot = null;
  }
  syncActiveSamplePresetUi(null);
  scheduleRenderPreview(150);
  scheduleSaveDraft();
  scheduleAutoRefreshClipboard();
});

textarea.addEventListener('paste', (e) => {
  const clipText = e.clipboardData?.getData('text/plain') || '';
  if (!clipText) return;
  if (isExportedHtmlPayload(clipText)) {
    e.preventDefault();
    showToast('Clipboard has exported HTML — Markdown editor left unchanged', 5000);
    return;
  }
  const cleanOptions = { stripSourceLinks: currentStripSourceLinks };
  if (hasAiArtifacts(clipText, cleanOptions)) {
    e.preventDefault();
    promoteEphemeralDemoBeforeWrite();
    const { cleaned, stats } = cleanAiArtifactsWithStats(clipText, cleanOptions);
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? start;
    if (typeof textarea.setRangeText === 'function') {
      textarea.setRangeText(cleaned, start, end, 'end');
    } else {
      textarea.value = textarea.value.slice(0, start) + cleaned + textarea.value.slice(end);
    }
    if (cleaned.trim()) {
      hideClearSafetyBar();
      isUserDocument = true;
      loadedTemplateSnapshot = null;
    }
    renderPreview();
    scheduleSaveDraft();
    scheduleAutoRefreshClipboard();
    setCleanupStatusSummary(formatStatusCleanupSummary('Formatted', clipText, cleaned, stats));
    return;
  }
  window.setTimeout(() => {
    if (clipText.trim() && textarea.value.trim()) {
      hideClearSafetyBar();
      isUserDocument = true;
      loadedTemplateSnapshot = null;
    }
    setCleanupStatusSummary(formatStatusCleanupSummary('Formatted', clipText, clipText));
  }, 0);
});

// Sync Scroll between editor and preview
textarea.addEventListener('scroll', () => {
  if (!syncScrollEnabled || syncSource === 'preview') return;
  const maxSrc = textarea.scrollHeight - textarea.clientHeight;
  const maxDst = previewScroll.scrollHeight - previewScroll.clientHeight;
  if (maxSrc <= 0 || maxDst <= 0) return;
  syncSource = 'editor';
  previewScroll.scrollTop = (textarea.scrollTop / maxSrc) * maxDst;
  requestAnimationFrame(() => {
    syncSource = null;
  });
});

previewScroll.addEventListener('scroll', () => {
  if (!syncScrollEnabled || syncSource === 'editor') return;
  const maxSrc = previewScroll.scrollHeight - previewScroll.clientHeight;
  const maxDst = textarea.scrollHeight - textarea.clientHeight;
  if (maxSrc <= 0 || maxDst <= 0) return;
  syncSource = 'preview';
  textarea.scrollTop = (previewScroll.scrollTop / maxSrc) * maxDst;
  requestAnimationFrame(() => {
    syncSource = null;
  });
});

syncScrollBtn.addEventListener('click', () => {
  const next = !syncScrollEnabled;
  applySyncScrollToggle(next);
  void setStorageValue('syncScroll', next);
});

// Paste AI button (1-click clipboard read)
el<HTMLButtonElement>('btn-paste-ai').addEventListener('click', async () => {
  try {
    let clip = await navigator.clipboard.readText();
    if (isExportedHtmlPayload(clip)) {
      showToast('Clipboard has exported HTML — Markdown editor left unchanged', 5000);
      return;
    }
    if (typeof navigator.clipboard.read === 'function') {
      try {
        for (const item of await navigator.clipboard.read()) {
          if (item.types.includes('text/html')) {
            const html = await (await item.getType('text/html')).text();
            if (!isExportedHtmlPayload(html)) {
              const table = htmlTableToMarkdown(html);
              if (table) clip = table;
            }
          }
        }
      } catch {
        /* fall back to plain text */
      }
    }
    if (!clip || !clip.trim()) {
      showToast('Clipboard is empty');
      return;
    }
    if (isExportedHtmlPayload(clip)) {
      showToast('Clipboard has exported HTML — Markdown editor left unchanged', 5000);
      return;
    }
    const { cleaned, stats } = cleanAiArtifactsWithStats(clip, {
      stripSourceLinks: currentStripSourceLinks,
    });
    isDemoSessionActive = false;
    hideClearSafetyBar();
    backupCurrentDraftBeforeReplace('paste-ai');
    textarea.value = cleaned;
    currentFilename = 'ai-response.md';
    draftIsMerged = false;
    isUserDocument = Boolean(cleaned.trim());
    loadedTemplateSnapshot = null;
    activeHeaderText = '';
    activeFooterText = '';
    activeDocTitle = '';
    syncActiveSamplePresetUi(null);
    renderPreview();
    resetDocumentScrollToTop();
    scheduleSaveDraft();
    setCleanupStatusSummary(formatStatusCleanupSummary('Formatted', clip, cleaned, stats));
    showToast(formatActionSummary('paste', clip, cleaned), 6000);
  } catch {
    textarea.focus();
    showToast('Press Cmd+V / Ctrl+V inside the editor to paste');
  }
});

function loadSamplePreset(
  presetId: SamplePresetId,
  options?: {
    scrollToStudio?: boolean;
    paginationMode?: PaginationMode;
    orientation?: PageOrientation;
    toastMessage?: string;
  }
): void {
  const preset = SAMPLE_PRESETS.find((p) => p.id === presetId) ?? SAMPLE_PRESETS[0];
  hideClearSafetyBar();
  backupCurrentDraftBeforeReplace('sample');
  textarea.value = preset.markdown;
  currentFilename = preset.filename;
  draftIsMerged = false;
  isUserDocument = false;
  loadedTemplateSnapshot = preset.markdown;
  mergeFiles = [];
  activeHeaderText = '';
  activeFooterText = '';
  activeDocTitle = '';

  const targetOrientation = options?.orientation ?? 'portrait';
  if (targetOrientation !== currentOrientation) {
    currentOrientation = targetOrientation;
    void setStorageValue('orientation', currentOrientation);
  }
  if (options?.paginationMode && options.paginationMode !== currentPaginationMode) {
    currentPaginationMode = options.paginationMode;
    void setStorageValue('paginationMode', currentPaginationMode);
  }
  applyPreviewSettings();
  renderPreview();
  resetPreviewToAutoFit(true);
  resetDocumentScrollToTop();
  syncActiveSamplePresetUi(preset.id);
  void saveDraftNow();
  setCleanupStatusSummary(formatStatusCleanupSummary('Loaded', preset.markdown, preset.markdown));
  if (options?.scrollToStudio) {
    document.getElementById('live-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setMobilePane('preview');
  }
  showToast(options?.toastMessage || `Loaded "${preset.title}" sample`);
}

  if (sampleMenuPopover) {
    btnSampleMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = sampleMenuPopover.classList.contains('hidden');
      closeAllToolbarPopovers();
      sampleMenuPopover.classList.toggle('hidden', !willOpen);
      if (willOpen) {
        const editorBounds = document.querySelector<HTMLElement>('.editor-pane');
        mountPopoverForViewport(sampleMenuPopover, btnSampleMenu, 'right', editorBounds);
      }
      btnSampleMenu.setAttribute('aria-expanded', String(willOpen));
      syncMobilePopoverBackdrop();
    });
  sampleMenuPopover.addEventListener('click', (e) => e.stopPropagation());
  document.querySelectorAll<HTMLButtonElement>('.sample-preset-item').forEach((item) => {
    item.addEventListener('click', () => {
      const presetId = (item.getAttribute('data-sample-preset') || 'business-report') as SamplePresetId;
      loadSamplePreset(presetId);
      closeAllToolbarPopovers();
    });
  });
} else {
  btnSampleMenu.addEventListener('click', () => {
    loadSamplePreset('business-report');
  });
}

el<HTMLButtonElement>('btn-clear').addEventListener('click', () => {
  closeAllToolbarPopovers();
  isDemoSessionActive = false;
  isUserDocument = false;
  loadedTemplateSnapshot = null;
  const backup = backupCurrentDraftBeforeReplace('clear');
  textarea.value = '';
  currentFilename = 'untitled.md';
  draftIsMerged = false;
  activeHeaderText = '';
  activeFooterText = '';
  activeDocTitle = '';
  syncActiveSamplePresetUi(null);
  setCleanupStatusSummary(null);
  renderPreview();
  scheduleSaveDraft();
  if (backup) {
    showDraftSafetyBar(
      'Editor cleared — a temporary copy is saved locally for Undo.',
      'Undo',
      () => {
        restoreDraftSnapshot(backup);
      },
      false,
      {
        label: 'Delete copy',
        onClick: () => {
          void handleDeleteDraftAndBackup();
        },
      },
      'clear'
    );
    showToast('Cleared editor (temporary copy saved for Undo)', 7000, {
      label: 'Undo',
      onClick: () => {
        restoreDraftSnapshot(backup);
      },
    });
  }
});

optEl<HTMLButtonElement>('btn-delete-draft-backup')?.addEventListener('click', () => {
  void handleDeleteDraftAndBackup();
});

const fileInput = el<HTMLInputElement>('file-input');
el<HTMLButtonElement>('btn-upload').addEventListener('click', () => {
  fileInput.value = '';
  fileInput.click();
});
fileInput.addEventListener('change', () => {
  if (fileInput.files && fileInput.files.length > 0) {
    void handleIncomingFiles(fileInput.files);
  }
});

// Drag and drop on editor
const dropzone = el<HTMLDivElement>('editor-dropzone');
dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropOverlay.classList.remove('hidden');
});
dropzone.addEventListener('dragleave', () => {
  dropOverlay.classList.add('hidden');
});
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropOverlay.classList.add('hidden');
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    void handleIncomingFiles(e.dataTransfer.files);
  }
});

// Preview Document Controls & Quick Styles
selectDocFont.addEventListener('change', () => {
  currentDocFont = selectDocFont.value as DocFont;
  applyPreviewSettings();
  void setStorageValue('docFont', currentDocFont);
  scheduleAutoRefreshClipboard();
});
selectFontSize.addEventListener('change', () => {
  currentFontSizePt = Number(selectFontSize.value) as FontSizePt;
  applyPreviewSettings();
  void setStorageValue('fontSizePt', currentFontSizePt);
  scheduleAutoRefreshClipboard();
});
selectLineSpacing.addEventListener('change', () => {
  currentLineSpacing = selectLineSpacing.value as LineSpacingOption;
  applyPreviewSettings();
  void setStorageValue('lineSpacing', currentLineSpacing);
  scheduleAutoRefreshClipboard();
});
selectPageSize.addEventListener('change', () => {
  currentPageSize = selectPageSize.value as PageSizeOption;
  previewZoom = 'auto';
  previewScroll.scrollLeft = 0;
  applyPreviewSettings();
  void setStorageValues({ pageSize: currentPageSize, pageSizeManual: true, previewZoom: 'auto' });
});
selectOrientation.addEventListener('change', () => {
  currentOrientation = selectOrientation.value as PageOrientation;
  previewZoom = 'auto';
  previewScroll.scrollLeft = 0;
  applyPreviewSettings();
  void setStorageValues({ orientation: currentOrientation, previewZoom: 'auto' });
});
function syncPaginationButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-pagination-mode]').forEach((btn) => {
    const active = btn.getAttribute('data-pagination-mode') === currentPaginationMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function syncExportScaleButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-export-scale]').forEach((btn) => {
    const active = Number(btn.getAttribute('data-export-scale')) === currentExportScale;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

selectPagination.addEventListener('change', () => {
  currentPaginationMode = selectPagination.value as PaginationMode;
  applyPreviewSettings();
  void setStorageValue('paginationMode', currentPaginationMode);
});
document.querySelectorAll<HTMLButtonElement>('[data-pagination-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.getAttribute('data-pagination-mode') as PaginationMode | null;
    if (!mode) return;
    currentPaginationMode = mode;
    selectPagination.value = mode;
    applyPreviewSettings();
    void setStorageValue('paginationMode', currentPaginationMode);
  });
});
document.querySelectorAll<HTMLButtonElement>('[data-export-scale]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = Number(btn.getAttribute('data-export-scale'));
    currentExportScale = val === 3 ? 3 : 2;
    syncExportScaleButtons();
    showToast(
      currentExportScale === 3
        ? 'Export scale set to High-res (3x) (PRO)'
        : 'Export scale set to Standard (2x)'
    );
  });
});
selectMargin.addEventListener('change', () => {
  currentPageMargin = selectMargin.value as PageMargin;
  applyPreviewSettings();
  void setStorageValue('pageMargin', currentPageMargin);
  scheduleAutoRefreshClipboard();
});
chkHeaderTitle.addEventListener('change', () => {
  showDocTitleHeader = chkHeaderTitle.checked;
  void setStorageValue('showDocTitleHeader', showDocTitleHeader);
});
chkPageNumbers.addEventListener('change', () => {
  showPageNumbers = chkPageNumbers.checked;
  void setStorageValue('showPageNumbers', showPageNumbers);
});

document.querySelectorAll<HTMLButtonElement>('.fmt-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const fmt = btn.getAttribute('data-fmt') || '';
    applyMarkdownFormat(fmt);
    closeAllToolbarPopovers();
  });
});

chkStripSourceLinks?.addEventListener('change', () => {
  currentStripSourceLinks = chkStripSourceLinks.checked;
  void setStorageValue('stripSourceLinks', currentStripSourceLinks);
  showToast(
    currentStripSourceLinks
      ? 'Strip source links enabled for Paste AI'
      : 'Source links preserved for Paste AI'
  );
});

// Workspace View Mode Cycle Button (Split -> Preview -> Editor)
viewModeBtn.addEventListener('click', () => {
  const next = getNextViewMode(currentViewMode);
  applyViewMode(next);
  void setStorageValue('viewMode', next);
});

// Document Accent Color Swatches
document.querySelectorAll<HTMLButtonElement>('.accent-swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    const accent = (btn.getAttribute('data-doc-accent') || 'slate') as DocAccent;
    applyDocAccent(accent);
    void setStorageValue('docAccent', accent);
    scheduleAutoRefreshClipboard();
  });
});

const TOOLBAR_POPOVERS: HTMLElement[] = [
  ...(toolsMenuPopover ? [toolsMenuPopover] : []),
  ...(formatMenuPopover ? [formatMenuPopover] : []),
  ...(editorMorePopover ? [editorMorePopover] : []),
  ...(outlineMenuPopover ? [outlineMenuPopover] : []),
  quickStylesPopover,
  ...(fontPickerPopover ? [fontPickerPopover] : []),
  ...(sizePickerPopover ? [sizePickerPopover] : []),
  pageSetupPopover,
  moreMenuPopover,
  ...(sampleMenuPopover ? [sampleMenuPopover] : []),
];

const popoverHomeMap = new Map<HTMLElement, { parent: Node; nextSibling: Node | null }>();
for (const popover of TOOLBAR_POPOVERS) {
  if (popover.parentNode) {
    popoverHomeMap.set(popover, {
      parent: popover.parentNode,
      nextSibling: popover.nextSibling,
    });
  }
}

let activePopoverEl: HTMLElement | null = null;
let activePopoverTrigger: HTMLElement | null = null;
let activePopoverAlign: 'left' | 'right' = 'left';
let activePopoverBounds: HTMLElement | null = null;

function isMobilePopoverViewport(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 767px)').matches
  );
}

const MOBILE_SHEET_TITLES: Record<string, string> = {
  'tools-menu-popover': 'Tools',
  'format-menu-popover': 'Format',
  'editor-more-popover': 'Editor tools',
  'quick-styles-popover': 'Styles',
  'font-picker-popover': 'Document font',
  'size-picker-popover': 'Font size',
  'page-setup-popover': 'Page settings',
  'sample-menu-popover': 'Samples',
  'outline-menu-popover': 'Outline',
  'more-menu-popover': 'More',
};

function syncFontAndSizeCapsuleUi(): void {
  const fontMeta = OFFICE_FONTS[currentDocFont] ?? OFFICE_FONTS.arial;
  if (fontPickerLabel) {
    fontPickerLabel.textContent = fontMeta.label;
    fontPickerLabel.style.fontFamily = fontMeta.cssStack;
  }
  if (sizePickerLabel) {
    sizePickerLabel.textContent = `${currentFontSizePt} pt`;
  }
  document.querySelectorAll<HTMLButtonElement>('.font-option-item').forEach((item) => {
    const active = item.getAttribute('data-font-value') === currentDocFont;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll<HTMLButtonElement>('.size-option-item').forEach((item) => {
    const active = Number(item.getAttribute('data-size-value')) === currentFontSizePt;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll<HTMLButtonElement>('.quick-style-item').forEach((item) => {
    const active = item.getAttribute('data-quick-style') === currentQuickStyle;
    item.classList.toggle('is-active', active);
  });
}

function positionPopoverFixed(
  popover: HTMLElement,
  triggerEl: HTMLElement,
  align: 'left' | 'right' = 'left',
  boundsEl?: HTMLElement | null
): void {
  if (popover.parentNode !== document.body) {
    document.body.appendChild(popover);
  }
  popover.classList.add('is-floating-popover');
  popover.style.top = '0px';
  popover.style.left = '0px';
  popover.style.right = 'auto';
  popover.style.bottom = 'auto';
  popover.style.maxHeight = '';
  popover.style.visibility = 'hidden';

  const triggerRect = triggerEl.getBoundingClientRect();
  const popRect = popover.getBoundingClientRect();
  const margin = 12;
  const gap = 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let left = align === 'right' ? triggerRect.right - popRect.width : triggerRect.left;
  let minLeft = margin;
  let maxLeft = vw - popRect.width - margin;

  if (boundsEl) {
    const boundsRect = boundsEl.getBoundingClientRect();
    const edgePad = 8;
    minLeft = Math.max(margin, boundsRect.left + edgePad);
    maxLeft = Math.min(vw - popRect.width - margin, boundsRect.right - popRect.width - edgePad);
  }

  left = maxLeft >= minLeft ? Math.max(minLeft, Math.min(left, maxLeft)) : minLeft;

  const spaceBelow = vh - triggerRect.bottom - gap - margin;
  const spaceAbove = triggerRect.top - gap - margin;
  let top = triggerRect.bottom + gap;
  let maxHeight: number | null = null;

  if (popRect.height > spaceBelow && spaceAbove > spaceBelow) {
    const fitHeight = Math.min(popRect.height, Math.max(180, spaceAbove));
    top = Math.max(margin, triggerRect.top - gap - fitHeight);
    if (popRect.height > spaceAbove) {
      maxHeight = Math.max(180, spaceAbove);
    }
  } else if (popRect.height > spaceBelow) {
    maxHeight = Math.max(180, spaceBelow);
  }

  popover.style.left = `${Math.round(left)}px`;
  popover.style.top = `${Math.round(top)}px`;
  if (maxHeight !== null) {
    popover.style.maxHeight = `${Math.round(maxHeight)}px`;
  }
  popover.style.visibility = '';
}

function ensureMobileSheetHeader(popover: HTMLElement): void {
  let header = popover.querySelector<HTMLElement>(':scope > .mobile-sheet-header');
  if (header) return;

  const titleText = MOBILE_SHEET_TITLES[popover.id] || popover.getAttribute('aria-label') || 'Options';
  header = document.createElement('div');
  header.className = 'mobile-sheet-header';

  const titleSpan = document.createElement('span');
  titleSpan.className = 'mobile-sheet-title';
  titleSpan.textContent = titleText;

  let closeBtn = popover.querySelector<HTMLButtonElement>(':scope > .popover-mobile-close');
  if (!closeBtn) {
    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'popover-mobile-close';
    closeBtn.setAttribute('aria-label', `Close ${titleText}`);
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllToolbarPopovers();
    });
  }

  header.append(titleSpan, closeBtn);
  popover.insertBefore(header, popover.firstChild);
}

function mountPopoverForViewport(
  popover: HTMLElement,
  triggerEl?: HTMLElement | null,
  align: 'left' | 'right' = 'left',
  boundsEl?: HTMLElement | null
): void {
  activePopoverEl = popover;
  activePopoverTrigger = triggerEl ?? null;
  activePopoverAlign = align;
  activePopoverBounds = boundsEl ?? null;
  if (isMobilePopoverViewport()) {
    ensureMobileSheetHeader(popover);
    if (popover.parentNode !== document.body) {
      document.body.appendChild(popover);
    }
    popover.classList.add('is-mobile-sheet');
    popover.classList.remove('is-floating-popover');
    return;
  }
  if (triggerEl) {
    positionPopoverFixed(popover, triggerEl, align, boundsEl);
  }
}

function restorePopoverHome(popover: HTMLElement): void {
  popover.classList.remove('is-mobile-sheet');
  popover.classList.remove('is-floating-popover');
  popover.style.top = '';
  popover.style.left = '';
  popover.style.right = '';
  popover.style.bottom = '';
  popover.style.maxHeight = '';
  popover.style.visibility = '';
  const home = popoverHomeMap.get(popover);
  if (home && popover.parentNode === document.body) {
    home.parent.insertBefore(popover, home.nextSibling);
  }
}

function syncMobilePopoverBackdrop(): void {
  if (!popoverMobileBackdrop) return;
  const anyOpen = TOOLBAR_POPOVERS.some((p) => !p.classList.contains('hidden'));
  popoverMobileBackdrop.classList.toggle('hidden', !anyOpen);
}

function closeAllToolbarPopovers(returnFocus = false): void {
  closeHfInfoTooltip(false);
  closeCustomSelectListbox(false);
  const triggerToFocus = returnFocus ? activePopoverTrigger : null;
  activePopoverEl = null;
  activePopoverTrigger = null;
  activePopoverBounds = null;
  for (const popover of TOOLBAR_POPOVERS) {
    popover.classList.add('hidden');
    restorePopoverHome(popover);
  }
  btnToolsMenu?.setAttribute('aria-expanded', 'false');
  btnFormatMenu?.setAttribute('aria-expanded', 'false');
  btnEditorMore?.setAttribute('aria-expanded', 'false');
  btnSampleMenu.setAttribute('aria-expanded', 'false');
  btnOutlineMenu?.setAttribute('aria-expanded', 'false');
  btnQuickStyles.setAttribute('aria-expanded', 'false');
  btnFontPicker?.setAttribute('aria-expanded', 'false');
  btnSizePicker?.setAttribute('aria-expanded', 'false');
  btnPageSetup.setAttribute('aria-expanded', 'false');
  btnMoreMenu.setAttribute('aria-expanded', 'false');
  syncMobilePopoverBackdrop();
  if (triggerToFocus && typeof triggerToFocus.focus === 'function') {
    triggerToFocus.focus();
  }
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  const mobileMq = window.matchMedia('(max-width: 767px)');
  mobileMq.addEventListener?.('change', () => {
    closeAllToolbarPopovers();
  });
}

popoverMobileBackdrop?.addEventListener('click', () => {
  closeAllToolbarPopovers();
});

document.querySelectorAll<HTMLButtonElement>('.popover-mobile-close').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllToolbarPopovers();
  });
});

// Populate & wire Share links inside More ▾ Popover
function initSharePopoverLinks(): void {
  const tg = optEl<HTMLAnchorElement>('share-telegram');
  const wa = optEl<HTMLAnchorElement>('share-whatsapp');
  const x = optEl<HTMLAnchorElement>('share-x');
  const li = optEl<HTMLAnchorElement>('share-linkedin');
  const rd = optEl<HTMLAnchorElement>('share-reddit');
  if (!tg && !wa && !x && !li && !rd) return;
  const shareUrl = isWebHub ? 'https://markdowntodocs.com/' : getShareUrl();
  const links = buildShareLinks(shareUrl);
  if (tg) tg.href = links.telegram;
  if (wa) wa.href = links.whatsapp;
  if (x) x.href = links.x;
  if (li) li.href = links.linkedin;
  if (rd) rd.href = links.reddit;
}
initSharePopoverLinks();

function toggleMorePopover(e: Event, forceOpen = false): void {
  e.stopPropagation();
  const willOpen = forceOpen ? true : moreMenuPopover.classList.contains('hidden');
  closeAllToolbarPopovers();
  moreMenuPopover.classList.toggle('hidden', !willOpen);
  if (willOpen) {
    mountPopoverForViewport(moreMenuPopover, btnMoreMenu, 'right');
  }
  btnMoreMenu.setAttribute('aria-expanded', String(willOpen));
  syncMobilePopoverBackdrop();
}

btnMoreMenu.addEventListener('click', (e) => toggleMorePopover(e));
optEl<HTMLButtonElement>('btn-guide-share')?.addEventListener('click', (e) => toggleMorePopover(e, true));
moreMenuPopover.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (target?.closest('a[href^="#"]')) {
    closeAllToolbarPopovers();
    return;
  }
  e.stopPropagation();
});

document.querySelectorAll<HTMLButtonElement>('[data-more-action]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const action = btn.getAttribute('data-more-action');
    closeAllToolbarPopovers();
    if (action === 'merge') {
      optEl<HTMLButtonElement>('btn-merge-files')?.click();
    } else if (action === 'styles') {
      syncFontAndSizeCapsuleUi();
      quickStylesPopover.classList.remove('hidden');
      mountPopoverForViewport(quickStylesPopover, btnQuickStyles, 'left');
      btnQuickStyles.setAttribute('aria-expanded', 'true');
      syncMobilePopoverBackdrop();
    }
  });
});

function initShareCopyButton(): void {
  const copyBtn = optEl<HTMLButtonElement>('btn-copy-share-link');
  if (!copyBtn) return;
  const hasCws = Boolean((CWS_EXTENSION_URL as string).trim());
  const useCws = STORE_TARGET === 'chrome' && hasCws && !isWebHub;
  const label = useCws ? 'Copy Chrome Web Store Link' : 'Copy Website Link';
  copyBtn.dataset.defaultLabel = label;
  copyBtn.textContent = label;
  copyBtn.classList.toggle('btn-primary', useCws);
  copyBtn.classList.toggle('btn-share-neutral', !useCws);
}
initShareCopyButton();

optEl<HTMLButtonElement>('btn-copy-share-link')?.addEventListener('click', async () => {
  const copyBtn = optEl<HTMLButtonElement>('btn-copy-share-link');
  if (!copyBtn) return;
  const hasCws = Boolean((CWS_EXTENSION_URL as string).trim());
  const useCws = STORE_TARGET === 'chrome' && hasCws && !isWebHub;
  const shareUrl = useCws ? getShareUrl() : 'https://markdowntodocs.com/';
  const defaultLabel =
    copyBtn.dataset.defaultLabel ||
    (useCws ? 'Copy Chrome Web Store Link' : 'Copy Website Link');
  try {
    await navigator.clipboard.writeText(shareUrl);
    copyBtn.textContent = useCws ? '✓ Link Copied!' : '✓ Copied!';
    showToast(useCws ? 'Copied Chrome Web Store link' : 'Copied https://markdowntodocs.com/');
    window.setTimeout(() => {
      copyBtn.textContent = defaultLabel;
    }, 2200);
  } catch {
    showToast(shareUrl);
  }
});

// Unified Tools ▾ Popover (legacy fallback if present)
if (btnToolsMenu && toolsMenuPopover) {
  btnToolsMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = toolsMenuPopover.classList.contains('hidden');
    closeAllToolbarPopovers();
    toolsMenuPopover.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      renderOutline(textarea.value);
      mountPopoverForViewport(toolsMenuPopover, btnToolsMenu, 'right');
    }
    btnToolsMenu.setAttribute('aria-expanded', String(willOpen));
    syncMobilePopoverBackdrop();
  });
  toolsMenuPopover.addEventListener('click', (e) => e.stopPropagation());
}

// Editor tools ⋯ Popover (Find + Outline)
if (btnEditorMore && editorMorePopover) {
  btnEditorMore.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = editorMorePopover.classList.contains('hidden');
    closeAllToolbarPopovers();
    editorMorePopover.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      renderOutline(textarea.value);
      const editorBounds = document.querySelector<HTMLElement>('.editor-pane');
      mountPopoverForViewport(editorMorePopover, btnEditorMore, 'right', editorBounds);
    }
    btnEditorMore.setAttribute('aria-expanded', String(willOpen));
    syncMobilePopoverBackdrop();
  });
  editorMorePopover.addEventListener('click', (e) => e.stopPropagation());
}

// Custom Styled Font & Size Capsule (synced with hidden #select-doc-font / #select-font-size)
function wireListboxKeyboard(
  triggerBtn: HTMLButtonElement,
  popoverEl: HTMLElement,
  optionSelector: string
): void {
  const getOptions = () => Array.from(popoverEl.querySelectorAll<HTMLButtonElement>(optionSelector));
  const openAndFocusActive = () => {
    if (popoverEl.classList.contains('hidden')) {
      triggerBtn.click();
    }
    window.requestAnimationFrame(() => {
      const options = getOptions();
      const target = options.find((o) => o.classList.contains('is-active')) || options[0];
      target?.focus();
    });
  };
  triggerBtn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      openAndFocusActive();
    }
  });
  popoverEl.addEventListener('keydown', (e) => {
    const options = getOptions();
    if (options.length === 0) return;
    const idx = options.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      options[(idx + 1 + options.length) % options.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      options[(idx - 1 + options.length) % options.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      options[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      options[options.length - 1].focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeAllToolbarPopovers(true);
    }
  });
}

if (btnFontPicker && fontPickerPopover) {
  btnFontPicker.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = fontPickerPopover.classList.contains('hidden');
    closeAllToolbarPopovers();
    fontPickerPopover.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      syncFontAndSizeCapsuleUi();
      mountPopoverForViewport(fontPickerPopover, btnFontPicker, 'left');
      const activeOpt = fontPickerPopover.querySelector<HTMLButtonElement>('.font-option-item.is-active');
      activeOpt?.scrollIntoView({ block: 'nearest' });
    }
    btnFontPicker.setAttribute('aria-expanded', String(willOpen));
    syncMobilePopoverBackdrop();
  });
  fontPickerPopover.addEventListener('click', (e) => e.stopPropagation());
  fontPickerPopover.querySelectorAll<HTMLButtonElement>('.font-option-item').forEach((item) => {
    item.addEventListener('click', () => {
      const val = item.getAttribute('data-font-value') as DocFont | null;
      if (!val || !OFFICE_FONTS[val]) return;
      selectDocFont.value = val;
      currentDocFont = val;
      applyPreviewSettings();
      void setStorageValue('docFont', currentDocFont);
      scheduleAutoRefreshClipboard();
      closeAllToolbarPopovers(true);
    });
  });
  wireListboxKeyboard(btnFontPicker, fontPickerPopover, '.font-option-item');
}

if (btnSizePicker && sizePickerPopover) {
  btnSizePicker.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = sizePickerPopover.classList.contains('hidden');
    closeAllToolbarPopovers();
    sizePickerPopover.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      syncFontAndSizeCapsuleUi();
      mountPopoverForViewport(sizePickerPopover, btnSizePicker, 'right');
      const activeOpt = sizePickerPopover.querySelector<HTMLButtonElement>('.size-option-item.is-active');
      activeOpt?.scrollIntoView({ block: 'nearest' });
    }
    btnSizePicker.setAttribute('aria-expanded', String(willOpen));
    syncMobilePopoverBackdrop();
  });
  sizePickerPopover.addEventListener('click', (e) => e.stopPropagation());
  sizePickerPopover.querySelectorAll<HTMLButtonElement>('.size-option-item').forEach((item) => {
    item.addEventListener('click', () => {
      const num = Number(item.getAttribute('data-size-value'));
      if (!Number.isFinite(num) || num <= 0) return;
      selectFontSize.value = String(num);
      currentFontSizePt = num as FontSizePt;
      applyPreviewSettings();
      void setStorageValue('fontSizePt', currentFontSizePt);
      scheduleAutoRefreshClipboard();
      closeAllToolbarPopovers(true);
    });
  });
  wireListboxKeyboard(btnSizePicker, sizePickerPopover, '.size-option-item');
}

// Reset Formatting button inside More ▾
optEl<HTMLButtonElement>('btn-reset-formatting')?.addEventListener('click', () => {
  currentQuickStyle = 'clean-sans';
  currentDocFont = 'arial';
  currentFontSizePt = 11;
  currentLineSpacing = '1.15';
  currentOrientation = 'portrait';
  currentPaginationMode = 'multi-page';
  currentPageMargin = 'normal';
  currentPageSize = detectDefaultPageSize();
  currentDocAccent = 'slate';
  showDocTitleHeader = false;
  showPageNumbers = false;
  previewZoom = 'auto';
  previewScroll.scrollLeft = 0;
  applyDocAccent(currentDocAccent);
  applyPreviewSettings();
  void setStorageValues({
    quickStyle: currentQuickStyle,
    docFont: currentDocFont,
    fontSizePt: currentFontSizePt,
    lineSpacing: currentLineSpacing,
    orientation: currentOrientation,
    paginationMode: currentPaginationMode,
    pageMargin: currentPageMargin,
    pageSize: currentPageSize,
    pageSizeManual: false,
    docAccent: currentDocAccent,
    showDocTitleHeader: false,
    showPageNumbers: false,
    previewZoom: 'auto',
  });
  closeAllToolbarPopovers();
  showToast('Reset page style to default');
});

// Sticky mobile bottom action bar delegation
document.querySelectorAll<HTMLButtonElement>('[data-mobile-action]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const action = btn.getAttribute('data-mobile-action');
    if (action === 'copy') copyRichBtn.click();
    else if (action === 'word') optEl<HTMLButtonElement>('btn-download-docx')?.click();
    else if (action === 'pdf') optEl<HTMLButtonElement>('btn-download-pdf')?.click();
    else if (action === 'merge') optEl<HTMLButtonElement>('btn-merge-files')?.click();
    else if (action === 'more') toggleMorePopover(e);
  });
});

// Outline ▾ Popover in Markdown Input toolbar
if (btnOutlineMenu && outlineMenuPopover) {
  btnOutlineMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = outlineMenuPopover.classList.contains('hidden');
    closeAllToolbarPopovers();
    outlineMenuPopover.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      renderOutline(textarea.value);
      const editorBounds = document.querySelector<HTMLElement>('.editor-pane');
      mountPopoverForViewport(outlineMenuPopover, btnOutlineMenu, 'right', editorBounds);
    }
    btnOutlineMenu.setAttribute('aria-expanded', String(willOpen));
    syncMobilePopoverBackdrop();
  });
  outlineMenuPopover.addEventListener('click', (e) => e.stopPropagation());
}

// Format ▾ Popover
if (btnFormatMenu && formatMenuPopover) {
  btnFormatMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const willOpen = formatMenuPopover.classList.contains('hidden');
    closeAllToolbarPopovers();
    formatMenuPopover.classList.toggle('hidden', !willOpen);
    if (willOpen) {
      const editorBounds = document.querySelector<HTMLElement>('.editor-pane');
      mountPopoverForViewport(formatMenuPopover, btnFormatMenu, 'right', editorBounds);
    }
    btnFormatMenu.setAttribute('aria-expanded', String(willOpen));
    syncMobilePopoverBackdrop();
  });
  formatMenuPopover.addEventListener('click', (e) => e.stopPropagation());
}

// Quick Styles ▾ Popover
btnQuickStyles.addEventListener('click', (e) => {
  e.stopPropagation();
  const willOpen = quickStylesPopover.classList.contains('hidden');
  closeAllToolbarPopovers();
  quickStylesPopover.classList.toggle('hidden', !willOpen);
  if (willOpen) {
    syncFontAndSizeCapsuleUi();
    mountPopoverForViewport(quickStylesPopover, btnQuickStyles, 'left');
  }
  btnQuickStyles.setAttribute('aria-expanded', String(willOpen));
  syncMobilePopoverBackdrop();
});
quickStylesPopover.addEventListener('click', (e) => e.stopPropagation());
document.querySelectorAll<HTMLButtonElement>('.quick-style-item').forEach((item) => {
  item.addEventListener('click', () => {
    const styleId = item.getAttribute('data-quick-style') as QuickStyleId;
    const preset = QUICK_STYLES[styleId];
    if (!preset) return;
    currentQuickStyle = styleId;
    currentDocFont = preset.docFont;
    currentFontSizePt = preset.fontSizePt;
    currentLineSpacing = preset.lineSpacing;
    currentOrientation = preset.orientation;
    currentPaginationMode = preset.paginationMode;
    currentPageMargin = preset.pageMargin;
    previewZoom = 'auto';
    previewScroll.scrollLeft = 0;
    applyPreviewSettings();
    void setStorageValues({
      quickStyle: currentQuickStyle,
      docFont: currentDocFont,
      fontSizePt: currentFontSizePt,
      lineSpacing: currentLineSpacing,
      orientation: currentOrientation,
      paginationMode: currentPaginationMode,
      pageMargin: currentPageMargin,
      previewZoom: 'auto',
    });
    closeAllToolbarPopovers();
    scheduleAutoRefreshClipboard();
    showToast(`Applied ${preset.title}`);
  });
});

// Page & PDF ▾ Popover (button + clickable right footer summary)
function togglePageSetupPopover(e: Event): void {
  e.stopPropagation();
  const willOpen = pageSetupPopover.classList.contains('hidden');
  closeAllToolbarPopovers();
  pageSetupPopover.classList.toggle('hidden', !willOpen);
  if (willOpen) {
    const anchor = e.currentTarget instanceof HTMLElement ? e.currentTarget : btnPageSetup;
    mountPopoverForViewport(pageSetupPopover, anchor, 'right');
  }
  btnPageSetup.setAttribute('aria-expanded', String(willOpen));
  syncMobilePopoverBackdrop();
}

btnPageSetup.addEventListener('click', togglePageSetupPopover);
docSettingsSummaryEl.addEventListener('click', togglePageSetupPopover);
if (btnHfInfo && hfInfoWrap) {
  btnHfInfo.addEventListener('click', (e) => {
    e.stopPropagation();
    hfInfoWrap.classList.remove('is-dismissed');
    const willOpen = !hfInfoWrap.classList.contains('is-open');
    hfInfoWrap.classList.toggle('is-open', willOpen);
    btnHfInfo.setAttribute('aria-expanded', String(willOpen));
  });
  hfInfoWrap.addEventListener('mouseleave', () => {
    hfInfoWrap.classList.remove('is-dismissed');
  });
}
pageSetupPopover.addEventListener('click', (e) => {
  e.stopPropagation();
  if (hfInfoWrap && e.target instanceof Node && !hfInfoWrap.contains(e.target)) {
    closeHfInfoTooltip(false);
  }
});
document.addEventListener('click', () => {
  closeAllToolbarPopovers();
});

// Preview - Auto + Zoom Controls
zoomOutBtn.addEventListener('click', () => stepPreviewZoom(-1));
zoomInBtn.addEventListener('click', () => stepPreviewZoom(1));
zoomAutoBtn.addEventListener('click', () => {
  resetPreviewToAutoFit(true);
});

// Mermaid Pan & Zoom Modal listeners
el<HTMLButtonElement>('btn-close-mermaid-zoom').addEventListener('click', closeMermaidZoomModal);
mermaidZoomModal.addEventListener('click', (e) => {
  if (e.target === mermaidZoomModal) closeMermaidZoomModal();
});
el<HTMLButtonElement>('btn-mmd-zoom-in').addEventListener('click', () => {
  mmdZoomScale = Math.min(4, Math.round((mmdZoomScale + 0.25) * 100) / 100);
  applyMermaidZoomTransform();
});
el<HTMLButtonElement>('btn-mmd-zoom-out').addEventListener('click', () => {
  mmdZoomScale = Math.max(0.3, Math.round((mmdZoomScale - 0.25) * 100) / 100);
  applyMermaidZoomTransform();
});
el<HTMLButtonElement>('btn-mmd-zoom-reset').addEventListener('click', () => {
  mmdZoomScale = 1;
  mmdPanX = 0;
  mmdPanY = 0;
  applyMermaidZoomTransform();
});
el<HTMLButtonElement>('btn-mmd-zoom-copy').addEventListener('click', async () => {
  if (!mmdActiveSvg) return;
  try {
    const png = await rasterizeSvgToRetinaPng(mmdActiveSvg, mmdActiveName, currentExportScale, 'white');
    if (!png) return;
    await copyPngBytesToClipboard(png.pngBytes);
    showToast(`Copied ${currentExportScale}x PNG diagram`);
  } catch {
    showToast('Image clipboard unavailable');
  }
});
el<HTMLButtonElement>('btn-mmd-zoom-png').addEventListener('click', async () => {
  if (!mmdActiveSvg) return;
  const png = await rasterizeSvgToRetinaPng(mmdActiveSvg, mmdActiveName, currentExportScale, 'white');
  if (png) {
    downloadDataUrl(png.dataUrl, `${mmdActiveName}.png`);
    showToast(`Downloaded ${currentExportScale}x PNG diagram`);
  }
});
el<HTMLButtonElement>('btn-mmd-zoom-svg').addEventListener('click', () => {
  if (!mmdActiveSvg) return;
  downloadSvgMarkup(mmdActiveSvg, `${mmdActiveName}.svg`);
  showToast('Downloaded SVG diagram');
});

let mmdDragging = false;
let mmdDragStartX = 0;
let mmdDragStartY = 0;
let mmdDragOriginX = 0;
let mmdDragOriginY = 0;

mermaidZoomViewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.12 : -0.12;
  mmdZoomScale = Math.min(4, Math.max(0.3, Math.round((mmdZoomScale + delta) * 100) / 100));
  applyMermaidZoomTransform();
}, { passive: false });

mermaidZoomViewport.addEventListener('pointerdown', (e) => {
  mmdDragging = true;
  mmdDragStartX = e.clientX;
  mmdDragStartY = e.clientY;
  mmdDragOriginX = mmdPanX;
  mmdDragOriginY = mmdPanY;
  mermaidZoomViewport.classList.add('is-panning');
});
window.addEventListener('pointermove', (e) => {
  if (!mmdDragging) return;
  mmdPanX = mmdDragOriginX + (e.clientX - mmdDragStartX);
  mmdPanY = mmdDragOriginY + (e.clientY - mmdDragStartY);
  applyMermaidZoomTransform();
});
window.addEventListener('pointerup', () => {
  if (!mmdDragging) return;
  mmdDragging = false;
  mermaidZoomViewport.classList.remove('is-panning');
});

// Editor Find Bar
function updateFindResults(jump = false): void {
  const query = findInput.value.trim().toLowerCase();
  findMatches = [];
  findCursor = -1;
  if (!query) {
    findCount.textContent = '0 matches';
    return;
  }
  const haystack = textarea.value.toLowerCase();
  let pos = 0;
  while ((pos = haystack.indexOf(query, pos)) !== -1) {
    findMatches.push(pos);
    pos += query.length;
  }
  if (findMatches.length === 0) {
    findCount.textContent = '0 matches';
    return;
  }
  findCursor = 0;
  findCount.textContent = `1 / ${findMatches.length}`;
  if (jump) jumpToFindMatch(0);
}

function jumpToFindMatch(index: number): void {
  if (findMatches.length === 0) return;
  findCursor = ((index % findMatches.length) + findMatches.length) % findMatches.length;
  const start = findMatches[findCursor];
  const len = findInput.value.trim().length;
  findCount.textContent = `${findCursor + 1} / ${findMatches.length}`;
  textarea.focus();
  textarea.setSelectionRange(start, start + len);
}

el<HTMLButtonElement>('btn-find').addEventListener('click', () => {
  closeAllToolbarPopovers();
  const willOpen = findBar.classList.contains('hidden');
  findBar.classList.toggle('hidden', !willOpen);
  if (willOpen) {
    findInput.focus();
    findInput.select();
    updateFindResults(false);
  }
});
el<HTMLButtonElement>('btn-find-close').addEventListener('click', () => {
  findBar.classList.add('hidden');
  textarea.focus();
});
findInput.addEventListener('input', () => updateFindResults(false));
findInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    jumpToFindMatch(e.shiftKey ? findCursor - 1 : findCursor + 1);
  }
});
el<HTMLButtonElement>('btn-find-next').addEventListener('click', () => jumpToFindMatch(findCursor + 1));
el<HTMLButtonElement>('btn-find-prev').addEventListener('click', () => jumpToFindMatch(findCursor - 1));

// Left Footer Save .md
el<HTMLButtonElement>('btn-save-md').addEventListener('click', () => {
  const baseName = currentFilename.replace(/\.(md|markdown|txt)$/i, '') || 'document';
  downloadBlobText(textarea.value, `${baseName}.md`, 'text/markdown;charset=utf-8');
  showToast(`Saved ${baseName}.md`);
});

// 1-button Cycling Theme Switch (System -> Light -> Dark on web hub; Auto -> Light -> Dark in extension)
function cycleThemePreference(): void {
  const next = getNextThemePreference(currentThemePref);
  applyThemePreference(next);
  void setStorageValue('theme', next);
}

themeCycleBtn.addEventListener('click', cycleThemePreference);
optEl<HTMLButtonElement>('btn-footer-theme-cycle')?.addEventListener('click', cycleThemePreference);

// Mobile Pane Switcher (< 1024px on web hub)
const mobileEditorTab = optEl<HTMLButtonElement>('btn-mobile-editor');
const mobilePreviewTab = optEl<HTMLButtonElement>('btn-mobile-preview');
function setMobilePane(pane: 'editor' | 'preview'): void {
  const prevPane = workspaceEl.getAttribute('data-mobile-pane');
  let scrollRatio: number | null = null;
  if (prevPane && prevPane !== pane) {
    if (prevPane === 'editor') {
      const maxEd = textarea.scrollHeight - textarea.clientHeight;
      scrollRatio = maxEd > 0 ? textarea.scrollTop / maxEd : 0;
    } else if (prevPane === 'preview') {
      const maxPr = previewScroll.scrollHeight - previewScroll.clientHeight;
      scrollRatio = maxPr > 0 ? previewScroll.scrollTop / maxPr : 0;
    }
  }
  workspaceEl.setAttribute('data-mobile-pane', pane);
  if (mobileEditorTab) {
    const active = pane === 'editor';
    mobileEditorTab.classList.toggle('is-active', active);
    mobileEditorTab.setAttribute('aria-selected', String(active));
  }
  if (mobilePreviewTab) {
    const active = pane === 'preview';
    mobilePreviewTab.classList.toggle('is-active', active);
    mobilePreviewTab.setAttribute('aria-selected', String(active));
  }
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      if (pane === 'preview') {
        applySheetAutoFit();
        renderPageBreakGuides();
        flushPendingMermaidHydration();
        if (scrollRatio !== null) {
          const maxPr = Math.max(0, previewScroll.scrollHeight - previewScroll.clientHeight);
          previewScroll.scrollTop = Math.round(scrollRatio * maxPr);
        }
      } else if (scrollRatio !== null) {
        const maxEd = Math.max(0, textarea.scrollHeight - textarea.clientHeight);
        textarea.scrollTop = Math.round(scrollRatio * maxEd);
      }
    });
  }
}
if (mobileEditorTab && mobilePreviewTab) {
  setMobilePane('editor');
  mobileEditorTab.addEventListener('click', () => setMobilePane('editor'));
  mobilePreviewTab.addEventListener('click', () => setMobilePane('preview'));
}

// Header Actions
copyRichBtn.addEventListener('click', () => {
  void performRichCopy();
});
copyAgainBtn?.addEventListener('click', () => {
  void performRichCopy();
});
el<HTMLButtonElement>('btn-dismiss-copy-notice').addEventListener('click', () => {
  hideCopyNoticeCard();
});

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPendingDraftSave);
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPendingDraftSave();
    }
  });
}

el<HTMLButtonElement>('btn-download-pdf').addEventListener('click', async () => {
  await printCleanDocument();
  showToast("Print dialog opened — choose 'Save as PDF' to save.", 6000);
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p') {
    e.preventDefault();
    void printCleanDocument().then(() => {
      showToast("Print dialog opened — choose 'Save as PDF' to save.", 6000);
    });
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f' && document.activeElement === textarea) {
    e.preventDefault();
    findBar.classList.remove('hidden');
    findInput.focus();
    findInput.select();
    updateFindResults(false);
  }
});

el<HTMLButtonElement>('btn-download-docx').addEventListener('click', async () => {
  const unlocked = await isProFeatureUnlocked();
  if (!unlocked) {
    openLicenseModal();
    return;
  }
  const [{ downloadDocxWithMedia }, { detectUnsupportedWordEquations }] = await Promise.all([
    import('./docx-export'),
    import('./omml'),
  ]);
  const unsupported = detectUnsupportedWordEquations(textarea.value);
  await downloadDocxWithMedia(textarea.value, {
    filename: currentFilename,
    title: activeDocTitle || undefined,
    headerText: showDocTitleHeader ? activeHeaderText || resolveDocumentTitle() : undefined,
    footerText: showPageNumbers ? activeFooterText || undefined : undefined,
    showDocTitleHeader,
    showPageNumbers,
    docFont: currentDocFont,
    fontSizePt: currentFontSizePt,
    pageSize: currentPageSize,
    orientation: currentOrientation,
    pageMargin: currentPageMargin,
    lineSpacing: currentLineSpacing,
    docAccent: currentDocAccent,
    compactTables,
  });
  if (unsupported.count > 0) {
    showToast(
      `Word file downloaded. ${unsupported.count} complex formula(s) (e.g., matrix/cases) were kept as source text — supported fractions, roots, sums & integrals are editable. For complex matrices, use PDF or Google Docs.`,
      9500,
      undefined,
      'warning'
    );
  } else if (await shouldShowEarlyAccessCard()) {
    showEarlyAccessCard(6000);
  } else {
    showToast('Downloaded Word (.docx) with editable supported equations', 6000);
  }
  await trackExportSuccess('docx');
});

el<HTMLButtonElement>('btn-merge-files').addEventListener('click', async () => {
  const unlocked = await isProFeatureUnlocked();
  if (!unlocked) {
    openLicenseModal();
    return;
  }
  openMergeModal();
});

el<HTMLButtonElement>('btn-ea-toast-compare').addEventListener('click', () => {
  eaToastCtrl.dismiss();
  closeAllToolbarPopovers();
  closeMergeModal();
  openLicenseModal();
});

el<HTMLButtonElement>('btn-help').addEventListener('click', () => {
  closeAllToolbarPopovers();
  const willShow = quickGuideCard.classList.contains('hidden');
  if (willShow) {
    quickGuideCard.classList.remove('hidden');
    void setStorageValue('quickGuideDismissed', false);
  } else {
    quickGuideCard.classList.add('hidden');
    void setStorageValue('quickGuideDismissed', true);
  }
});

el<HTMLButtonElement>('btn-close-quick-guide').addEventListener('click', () => {
  quickGuideCard.classList.add('hidden');
  void setStorageValue('quickGuideDismissed', true);
});

optEl<HTMLButtonElement>('btn-open-welcome')?.addEventListener('click', () => {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create && chrome.runtime?.getURL) {
    void chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
    return;
  }
  if (isWebHub) {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  window.open('./welcome.html', '_blank');
});

el<HTMLButtonElement>('btn-dismiss-file-hint').addEventListener('click', () => {
  fileUrlHint.classList.add('hidden');
  void setStorageValue('dismissedFileUrlHint', true);
});

optEl<HTMLButtonElement>('btn-local-setup')?.addEventListener('click', () => {
  closeAllToolbarPopovers();
  openLocalSetupModal();
});

fileAccessStatusBtn?.addEventListener('click', () => {
  closeAllToolbarPopovers();
  openLocalSetupModal();
});

el<HTMLButtonElement>('btn-close-local-setup').addEventListener('click', closeLocalSetupModal);
localSetupModal.addEventListener('click', (e) => {
  if (e.target === localSetupModal) closeLocalSetupModal();
});

el<HTMLButtonElement>('btn-copy-extensions-url').addEventListener('click', async () => {
  const extUrl =
    STORE_TARGET === 'firefox'
      ? 'about:addons'
      : STORE_TARGET === 'edge'
        ? 'edge://extensions'
        : 'chrome://extensions';
  const copiedMsg =
    STORE_TARGET === 'firefox'
      ? 'Copied about:addons — open in a new tab to check extension Permissions'
      : STORE_TARGET === 'edge'
        ? 'Copied edge://extensions — open in a new tab & enable file URLs'
        : 'Copied chrome://extensions — open in a new tab & enable file URLs';
  const fallbackMsg =
    STORE_TARGET === 'firefox'
      ? 'Open about:addons in Firefox to manage extension Permissions'
      : STORE_TARGET === 'edge'
        ? 'Open edge://extensions in Edge and enable Allow access to file URLs'
        : 'Open chrome://extensions in Chrome and enable Allow access to file URLs';
  try {
    await navigator.clipboard.writeText(extUrl);
    showToast(copiedMsg, 6000);
  } catch {
    showToast(fallbackMsg, 6000);
  }
});

// License Modal
optEl<HTMLButtonElement>('btn-plan-badge')?.addEventListener('click', () => {
  closeAllToolbarPopovers();
  openLicenseModal();
});
el<HTMLButtonElement>('btn-close-license').addEventListener('click', closeLicenseModal);
licenseModal.addEventListener('click', (e) => {
  if (e.target === licenseModal) closeLicenseModal();
});

el<HTMLButtonElement>('btn-save-license').addEventListener('click', async () => {
  const res = await saveLicenseKey(licenseKeyInput.value);
  licenseFeedback.classList.remove('hidden', 'error');
  if (!res.ok) {
    licenseFeedback.classList.add('error');
    licenseFeedback.textContent = res.error ?? 'Invalid key';
    return;
  }
  licenseFeedback.textContent = 'License key saved locally.';
  await refreshPlanBadge();
  refreshFileSchemeAccessStatus();

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refreshFileSchemeAccessStatus);
  }
  showToast('PRO license activated locally');
});

el<HTMLButtonElement>('btn-clear-license').addEventListener('click', async () => {
  await clearLicenseKey();
  licenseKeyInput.value = '';
  licenseFeedback.classList.remove('hidden', 'error');
  licenseFeedback.textContent = 'License key removed.';
  await refreshPlanBadge();
  refreshFileSchemeAccessStatus();

  if (typeof window !== 'undefined') {
    window.addEventListener('focus', refreshFileSchemeAccessStatus);
  }
});

// Merge Modal
el<HTMLButtonElement>('btn-close-merge').addEventListener('click', closeMergeModal);
mergeModal.addEventListener('click', (e) => {
  if (e.target === mergeModal) closeMergeModal();
});

const mergeFileInput = el<HTMLInputElement>('merge-file-input');
el<HTMLButtonElement>('btn-merge-add-files').addEventListener('click', () => {
  mergeFileInput.value = '';
  mergeFileInput.click();
});
mergeFileInput.addEventListener('change', () => {
  if (mergeFileInput.files && mergeFileInput.files.length > 0) {
    void handleIncomingFiles(mergeFileInput.files, true);
  }
});

mergeAddCurrentBtn.addEventListener('click', () => {
  if (mergeFiles.some((f) => f.id === 'current-draft')) {
    syncAddCurrentDraftButton();
    return;
  }
  if (!textarea.value.trim()) {
    showToast('Current editor is empty');
    return;
  }
  mergeFiles.push({
    id: 'current-draft',
    name: currentFilename || 'current-draft.md',
    content: textarea.value,
  });
  renderMergeFileList();
});

el<HTMLButtonElement>('btn-merge-demo').addEventListener('click', () => {
  mergeFiles = DEMO_MERGE_CHAPTERS.map((ch) => ({ ...ch }));
  if (!mergeDocTitle.value.trim()) {
    mergeDocTitle.value = 'Combined Quarterly Report';
  }
  renderMergeFileList();
  showToast('Loaded 2 demo chapters');
});

el<HTMLButtonElement>('btn-apply-merge').addEventListener('click', async () => {
  if (mergeFiles.length === 0) {
    showToast('Add at least one file to merge');
    return;
  }
  const result = mergeMarkdownFiles(mergeFiles, {
    documentTitle: mergeDocTitle.value,
    headerText: mergeHeaderText.value,
    footerText: mergeFooterText.value,
    includeFileHeadings: mergeIncludeHeadings.checked,
    insertDivider: mergeInsertDivider.checked,
    pageBreakBetweenFiles: mergePageBreak.checked,
  });

  isDemoSessionActive = false;
  backupCurrentDraftBeforeReplace('merge');
  textarea.value = result.markdown;
  currentFilename = `${(result.title || 'merged-document').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
  draftIsMerged = true;
  isUserDocument = true;
  loadedTemplateSnapshot = null;
  activeDocTitle = result.title;
  activeHeaderText = result.headerText;
  activeFooterText = result.footerText;
  if (result.headerText && !showDocTitleHeader) {
    showDocTitleHeader = true;
    chkHeaderTitle.checked = true;
    void setStorageValue('showDocTitleHeader', true);
  }
  renderPreview();
  scheduleSaveDraft();
  closeMergeModal();
  showToast(`Merged ${result.fileCount} file(s)`);
  await trackExportSuccess('merge');
});

// Rating widget (neutral equal links — no review gating)
function cancelPendingRatingShow(): void {
  if (ratingShowTimer !== undefined) {
    window.clearTimeout(ratingShowTimer);
    ratingShowTimer = undefined;
  }
}

optEl<HTMLButtonElement>('btn-dismiss-rating')?.addEventListener('click', async () => {
  cancelPendingRatingShow();
  ratingWidget?.classList.add('hidden');
  await dismissRatingWidget();
});

const ratingWidgetTitle = optEl<HTMLElement>('rating-widget-title');
const ratingWidgetBody = optEl<HTMLElement>('rating-widget-body');
const rateCwsLink = optEl<HTMLAnchorElement>('btn-rate-cws');
const rateFeedbackLink = optEl<HTMLAnchorElement>('btn-rate-feedback');
const ratingCopy = getRatingWidgetCopy();

if (ratingWidgetTitle) {
  ratingWidgetTitle.textContent = ratingCopy.title;
}
if (ratingWidgetBody) {
  ratingWidgetBody.textContent = ratingCopy.body;
}

if (rateCwsLink) {
  if (ratingCopy.reviewUrl) {
    rateCwsLink.href = ratingCopy.reviewUrl;
    rateCwsLink.textContent = ratingCopy.reviewLabel;
    rateCwsLink.target = '_blank';
    rateCwsLink.rel = 'noopener noreferrer';
    rateCwsLink.classList.remove('hidden');
    rateCwsLink.addEventListener('click', () => {
      cancelPendingRatingShow();
      ratingWidget?.classList.add('hidden');
      void recordRatingLinkClick('cws');
    });
  } else {
    rateCwsLink.classList.add('hidden');
  }
}

if (rateFeedbackLink) {
  rateFeedbackLink.href = ratingCopy.feedbackUrl;
  rateFeedbackLink.textContent = ratingCopy.feedbackLabel;
  rateFeedbackLink.target = '_blank';
  rateFeedbackLink.rel = 'noopener noreferrer';
  rateFeedbackLink.addEventListener('click', () => {
    cancelPendingRatingShow();
    ratingWidget?.classList.add('hidden');
    void recordRatingLinkClick('feedback');
  });
}

// Web Hub clickable Live Studio title & calibrated smooth auto-scroll on desktop (>= 960px)
const liveStudioEl = isWebHub ? document.getElementById('live-studio') : null;
const btnStudioScrollTop = isWebHub ? optEl<HTMLButtonElement>('btn-studio-scroll-top') : null;
let hasAutoScrolledStudio = false;
let suppressPopoverScrollCloseUntil = 0;

function scrollLiveStudioToTop(): void {
  if (!liveStudioEl) return;
  suppressPopoverScrollCloseUntil = Date.now() + 900;
  window.requestAnimationFrame(() => {
    suppressPopoverScrollCloseUntil = Date.now() + 900;
    liveStudioEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function triggerStudioAutoScrollOnce(): void {
  if (hasAutoScrolledStudio || !liveStudioEl || window.innerWidth < 960) return;
  const top = liveStudioEl.getBoundingClientRect().top;
  if (top > 28) {
    hasAutoScrolledStudio = true;
    scrollLiveStudioToTop();
  }
}

function triggerStudioScrollIfOffscreen(): void {
  if (!liveStudioEl || window.innerWidth < 960) return;
  const top = liveStudioEl.getBoundingClientRect().top;
  if (top > 40 || top < -60) {
    hasAutoScrolledStudio = true;
    scrollLiveStudioToTop();
  }
}

if (liveStudioEl) {
  btnStudioScrollTop?.addEventListener('click', scrollLiveStudioToTop);
  textarea.addEventListener('pointerdown', triggerStudioAutoScrollOnce, { once: false });
  textarea.addEventListener('focus', triggerStudioAutoScrollOnce, { once: false });
  optEl<HTMLButtonElement>('btn-paste-ai')?.addEventListener('click', triggerStudioScrollIfOffscreen, { once: false });
  optEl<HTMLButtonElement>('btn-upload')?.addEventListener('click', triggerStudioScrollIfOffscreen, { once: false });
  btnSampleMenu.addEventListener('click', triggerStudioAutoScrollOnce, { once: false });
  btnFormatMenu?.addEventListener('click', triggerStudioAutoScrollOnce, { once: false });
  liveStudioEl.addEventListener('paste', triggerStudioAutoScrollOnce, { once: false });
}

// Custom Dark/Light Accessible Dropdown Controller for Page ▾ Selects
let customSelectListboxEl: HTMLDivElement | null = null;
let activeCustomSelectTrigger: HTMLButtonElement | null = null;
let activeCustomSelectBacking: HTMLSelectElement | null = null;

function ensureCustomSelectListbox(): HTMLDivElement {
  if (customSelectListboxEl) return customSelectListboxEl;
  const elBox = document.createElement('div');
  elBox.id = 'custom-select-listbox';
  elBox.className = 'custom-select-listbox hidden';
  elBox.setAttribute('role', 'listbox');
  elBox.addEventListener('click', (e) => e.stopPropagation());
  elBox.addEventListener('keydown', (e) => {
    const opts = Array.from(elBox.querySelectorAll<HTMLButtonElement>('[role="option"]'));
    if (opts.length === 0) return;
    const activeIdx = opts.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeCustomSelectListbox(true);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      opts[(activeIdx + 1) % opts.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      opts[(activeIdx - 1 + opts.length) % opts.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      opts[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      opts[opts.length - 1].focus();
    } else if (e.key === 'Tab') {
      closeCustomSelectListbox(false);
    }
  });
  document.body.appendChild(elBox);
  customSelectListboxEl = elBox;
  return elBox;
}

function closeCustomSelectListbox(returnFocus = false): void {
  if (!customSelectListboxEl || customSelectListboxEl.classList.contains('hidden')) return;
  const prevTrigger = activeCustomSelectTrigger;
  customSelectListboxEl.classList.add('hidden');
  customSelectListboxEl.innerHTML = '';
  if (prevTrigger) {
    prevTrigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) prevTrigger.focus();
  }
  activeCustomSelectTrigger = null;
  activeCustomSelectBacking = null;
}

function positionCustomSelectListbox(box: HTMLDivElement, trigger: HTMLButtonElement): void {
  const rect = trigger.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 4;
  const margin = 12;
  const maxWidth = Math.min(320, vw - margin * 2);
  box.style.width = 'max-content';
  box.style.minWidth = `${Math.round(Math.min(Math.max(rect.width, 235), maxWidth))}px`;
  box.style.maxWidth = `${Math.round(maxWidth)}px`;
  box.style.left = '0px';
  box.style.top = '0px';
  const measuredWidth = Math.ceil(box.getBoundingClientRect().width || box.scrollWidth || 235);
  const clampedWidth = Math.min(Math.max(measuredWidth, Math.min(Math.max(rect.width, 235), maxWidth)), maxWidth);
  box.style.width = `${Math.round(clampedWidth)}px`;
  const boxHeight = Math.min(box.scrollHeight || 220, Math.min(260, vh - 32));
  box.style.maxHeight = `${Math.round(Math.min(260, vh - 32))}px`;

  let left = rect.left;
  if (left + clampedWidth > vw - margin) {
    left = Math.max(margin, vw - clampedWidth - margin);
  }
  if (left < margin) left = margin;

  let top = rect.bottom + gap;
  if (top + boxHeight > vh - margin && rect.top - gap - boxHeight >= margin) {
    top = rect.top - gap - boxHeight;
  } else if (top + boxHeight > vh - margin) {
    top = Math.max(margin, vh - boxHeight - margin);
  }

  box.style.left = `${Math.round(left)}px`;
  box.style.top = `${Math.round(top)}px`;
}

function createCustomProBadge(): HTMLSpanElement {
  const badge = document.createElement('span');
  badge.className = 'pro-tag pro-tag-mini pro-badge';
  badge.title = 'Free during Early Access';
  badge.textContent = 'PRO';
  return badge;
}

function openCustomSelectListbox(trigger: HTMLButtonElement, selectEl: HTMLSelectElement): void {
  if (activeCustomSelectTrigger === trigger && customSelectListboxEl && !customSelectListboxEl.classList.contains('hidden')) {
    closeCustomSelectListbox(true);
    return;
  }
  closeCustomSelectListbox(false);
  const box = ensureCustomSelectListbox();
  box.setAttribute('aria-label', trigger.getAttribute('aria-label') || 'Options');
  box.innerHTML = '';

  activeCustomSelectTrigger = trigger;
  activeCustomSelectBacking = selectEl;

  let activeBtn: HTMLButtonElement | null = null;
  Array.from(selectEl.options).forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'custom-select-option';
    const isSelected = opt.value === selectEl.value;
    btn.classList.toggle('is-active', isSelected);
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(isSelected));
    btn.dataset.value = opt.value;

    const mainSpan = document.createElement('span');
    mainSpan.className = 'custom-select-option-main';

    const labelSpan = document.createElement('span');
    labelSpan.className = 'custom-select-option-label';
    labelSpan.textContent = opt.textContent || opt.value;
    mainSpan.appendChild(labelSpan);

    if (opt.dataset.pro === 'true') {
      mainSpan.appendChild(createCustomProBadge());
    }

    const checkSpan = document.createElement('span');
    checkSpan.className = 'custom-select-check';
    checkSpan.setAttribute('aria-hidden', 'true');
    checkSpan.textContent = isSelected ? '✓' : '';

    btn.append(mainSpan, checkSpan);
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (activeCustomSelectBacking) {
        activeCustomSelectBacking.value = opt.value;
        activeCustomSelectBacking.dispatchEvent(new Event('change', { bubbles: true }));
      }
      syncCustomPageSelects();
      closeCustomSelectListbox(true);
    });
    if (isSelected) activeBtn = btn;
    box.appendChild(btn);
  });

  box.classList.remove('hidden');
  trigger.setAttribute('aria-expanded', 'true');
  positionCustomSelectListbox(box, trigger);
  window.requestAnimationFrame(() => {
    (activeBtn || box.querySelector<HTMLButtonElement>('[role="option"]'))?.focus();
  });
}

function syncCustomPageSelects(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-custom-select-for]').forEach((trigger) => {
    const targetId = trigger.getAttribute('data-custom-select-for');
    if (!targetId) return;
    const selectEl = document.getElementById(targetId) as HTMLSelectElement | null;
    if (!selectEl) return;
    const valEl = trigger.querySelector<HTMLSpanElement>('.custom-select-value');
    const selectedOpt = selectEl.options[selectEl.selectedIndex];
    if (valEl && selectedOpt) {
      valEl.innerHTML = '';
      const textSpan = document.createElement('span');
      textSpan.className = 'custom-select-value-text';
      textSpan.textContent = selectedOpt.dataset.shortLabel || selectedOpt.textContent || selectedOpt.value;
      valEl.appendChild(textSpan);
      if (selectedOpt.dataset.pro === 'true') {
        valEl.appendChild(createCustomProBadge());
      }
    }
  });
}

function initCustomPageSelects(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-custom-select-for]').forEach((trigger) => {
    const targetId = trigger.getAttribute('data-custom-select-for');
    if (!targetId) return;
    const selectEl = document.getElementById(targetId) as HTMLSelectElement | null;
    if (!selectEl) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      openCustomSelectListbox(trigger, selectEl);
    });
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openCustomSelectListbox(trigger, selectEl);
      } else if (e.key === 'Escape') {
        if (activeCustomSelectTrigger === trigger) {
          e.preventDefault();
          e.stopPropagation();
          closeCustomSelectListbox(true);
        }
      }
    });
    selectEl.addEventListener('change', syncCustomPageSelects);
  });

  document.addEventListener('click', (e) => {
    if (!customSelectListboxEl || customSelectListboxEl.classList.contains('hidden')) return;
    const target = e.target as Node | null;
    if (target && (customSelectListboxEl.contains(target) || activeCustomSelectTrigger?.contains(target))) return;
    closeCustomSelectListbox(false);
  });

  syncCustomPageSelects();
}
initCustomPageSelects();

// Close modals, popovers & search on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (customSelectListboxEl && !customSelectListboxEl.classList.contains('hidden')) {
      closeCustomSelectListbox(true);
      return;
    }
    if (
      hfInfoWrap &&
      (hfInfoWrap.classList.contains('is-open') ||
        (!hfInfoWrap.classList.contains('is-dismissed') &&
          (hfInfoWrap.matches(':hover') || hfInfoWrap.matches(':focus-within'))))
    ) {
      closeHfInfoTooltip(true);
      return;
    }
    if (!mermaidZoomModal.classList.contains('hidden')) closeMermaidZoomModal();
    if (!licenseModal.classList.contains('hidden')) closeLicenseModal();
    if (!mergeModal.classList.contains('hidden')) closeMergeModal();
    if (!localSetupModal.classList.contains('hidden')) closeLocalSetupModal();
    closeAllToolbarPopovers(Boolean(activePopoverTrigger));
    if (!findBar.classList.contains('hidden')) {
      findBar.classList.add('hidden');
      textarea.focus();
    }
  }
});

window.addEventListener('resize', () => {
  closeCustomSelectListbox(false);
  if (activePopoverEl && !isMobilePopoverViewport()) {
    closeAllToolbarPopovers();
  }
  positionCopyNoticeCard();
  applySheetAutoFit();
  renderPageBreakGuides();
});

window.addEventListener(
  'scroll',
  (e) => {
    if (customSelectListboxEl && !customSelectListboxEl.classList.contains('hidden')) {
      if (e.target instanceof Node && customSelectListboxEl.contains(e.target)) return;
      closeCustomSelectListbox(false);
    }
    if (!activePopoverEl || isMobilePopoverViewport()) return;
    if (e.target instanceof Node && activePopoverEl.contains(e.target)) return;
    if (Date.now() < suppressPopoverScrollCloseUntil) {
      if (activePopoverTrigger) {
        positionPopoverFixed(
          activePopoverEl,
          activePopoverTrigger,
          activePopoverAlign,
          activePopoverBounds
        );
      }
      return;
    }
    closeAllToolbarPopovers();
  },
  true
);

void init();
