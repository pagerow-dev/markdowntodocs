export interface StudioToolItem {
  name: string;
  description: string;
  url: string;
}

export const SHARE_TEXT =
  'Convert ChatGPT, Claude, DeepSeek, Kimi & Gemini Markdown into Google Docs, Word (.docx) & PDF 100% locally in Chrome — zero uploads:';

export const STUDIO_TOOLS: StudioToolItem[] = [
  {
    name: 'JSON Formatter, Viewer & CSV Table',
    description: 'Inspect nested JSON, filter keys & export clean CSV tables offline.',
    url: 'https://webutilitystudio.github.io/?utm_source=extension_share&tool=json-formatter',
  },
  {
    name: 'Barcode Label Maker',
    description: 'Generate print-ready Code 128, EAN-13 & QR labels locally in Chrome.',
    url: 'https://webutilitystudio.github.io/?utm_source=extension_share&tool=barcode-label-maker',
  },
  {
    name: 'SRT Subtitle Translator',
    description: 'Clean, time-shift & translate .srt / .vtt subtitle files privately.',
    url: 'https://webutilitystudio.github.io/?utm_source=extension_share&tool=srt-subtitle-translator',
  },
];

export function getShareUrl(): string {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
    return `https://chromewebstore.google.com/detail/${chrome.runtime.id}?utm_source=extension_share`;
  }
  return 'https://webutilitystudio.github.io/markdown-docs-pdf-studio-privacy/?utm_source=extension_share';
}

export interface ShareLinks {
  telegram: string;
  whatsapp: string;
  x: string;
  linkedin: string;
  reddit: string;
}

export function buildShareLinks(shareUrl: string): ShareLinks {
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(SHARE_TEXT);
  const combinedTextUrl = encodeURIComponent(`${SHARE_TEXT} ${shareUrl}`);
  const titleEncoded = encodeURIComponent(
    'Markdown Viewer, Editor & Converter to Google Docs, Word & PDF'
  );

  return {
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    whatsapp: `https://wa.me/?text=${combinedTextUrl}`,
    x: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    reddit: `https://www.reddit.com/submit?url=${encodedUrl}&title=${titleEncoded}`,
  };
}
