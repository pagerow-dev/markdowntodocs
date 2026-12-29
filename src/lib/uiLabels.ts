import { STORE_TARGET } from '../config/extension';
import {
  OFFICE_FONTS,
  PAGE_SIZES,
  type DocFont,
  type FontSizePt,
  type PageSizeOption,
} from '../storage';

/**
 * Formats the live Page settings button label, e.g. "A4 · Arial 11 pt".
 */
export function formatPageSettingsLabel(
  pageSize: PageSizeOption,
  docFont: DocFont,
  fontSizePt: FontSizePt
): string {
  const paper = PAGE_SIZES[pageSize]?.shortLabel ?? pageSize.toUpperCase();
  const font = OFFICE_FONTS[docFont]?.label ?? docFont;
  return `${paper} · ${font} ${fontSizePt} pt`;
}

/**
 * Formats the live PDF button micro-caption.
 */
export function formatPdfButtonCaption(pageSize: PageSizeOption): string {
  const paper = PAGE_SIZES[pageSize]?.shortLabel ?? pageSize.toUpperCase();
  if (STORE_TARGET === 'firefox') {
    if (pageSize === 'a4' || pageSize === 'letter') {
      return 'A4 / Letter · Print PDF';
    }
    return `${paper} · Print PDF`;
  }
  return `Clean ${paper} · No URL`;
}

/**
 * Formats the platform-aware paste hint caption under the Copy for Google Docs button.
 */
export function getCopyShortcutCaption(platformOrUa?: string): string {
  const hint =
    platformOrUa ??
    (typeof navigator !== 'undefined'
      ? `${navigator.platform || ''} ${navigator.userAgent || ''}`
      : '');
  return /mac|iphone|ipad|ipod/i.test(hint) ? 'Then ⌘V in your doc' : 'Then Ctrl+V in your doc';
}
