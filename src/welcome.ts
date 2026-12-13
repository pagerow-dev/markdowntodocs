import { getStorageValue, resolveEffectiveTheme, setStorageValue, type ThemeMode } from './storage';

function syncThemeBtn(btn: HTMLElement | null, theme: ThemeMode): void {
  if (!btn) return;
  btn.textContent = theme === 'dark' ? '☀' : '☾';
}

async function init(): Promise<void> {
  const pref = await getStorageValue('theme');
  let theme: ThemeMode = resolveEffectiveTheme(pref);
  document.documentElement.setAttribute('data-theme', theme);

  const toggleBtn = document.getElementById('btn-welcome-theme');
  syncThemeBtn(toggleBtn, theme);
  toggleBtn?.addEventListener('click', () => {
    theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    syncThemeBtn(toggleBtn, theme);
    void setStorageValue('theme', theme);
  });

  const openStudioBtn = document.getElementById('btn-open-studio');
  openStudioBtn?.addEventListener('click', () => {
    const url =
      typeof chrome !== 'undefined' && chrome.runtime?.getURL
        ? chrome.runtime.getURL('studio.html')
        : './studio.html';
    window.location.href = url;
  });
}

void init();
