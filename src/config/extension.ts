export type StoreTarget = 'chrome' | 'edge' | 'firefox';

export const STORE_TARGET: StoreTarget =
  typeof __STORE_TARGET__ !== 'undefined' ? __STORE_TARGET__ : 'chrome';

export const CWS_EXTENSION_URL =
  STORE_TARGET === 'chrome'
    ? 'https://chromewebstore.google.com/detail/markdown-viewer-editor-co/fiabfcimmdnngmdhbgkokbhljffkcffk'
    : '';
