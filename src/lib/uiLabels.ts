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
 * Formats the live PDF button micro-caption, e.g. "Clean A4 · No URL".
 */
export function formatPdfButtonCaption(pageSize: PageSizeOption): string {
  const paper = PAGE_SIZES[pageSize]?.shortLabel ?? pageSize.toUpperCase();
  return `Clean ${paper} · No URL`;
}
