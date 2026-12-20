import { isTauri } from '@tauri-apps/api/core';

const RELEASES_REPO = 'eleutor/mybitacora';

function cleanVersion(version: string): string {
  return version.trim().replace(/^v/i, '');
}

/**
 * Direct download URL of the NSIS per-user installer published by the release workflow.
 * The asset name follows tauri-action's `Mi Bitácora_<version>_x64-setup.exe` pattern
 * (GitHub replaces spaces in the product name with dots).
 */
export function manualInstallerUrl(version: string): string {
  const clean = cleanVersion(version);
  const encoded = encodeURIComponent(clean);
  return `https://github.com/${RELEASES_REPO}/releases/download/v${encoded}/Mi.Bitacora_${encoded}_x64-setup.exe`;
}

export function releasePageUrl(version: string): string {
  return `https://github.com/${RELEASES_REPO}/releases/tag/v${encodeURIComponent(cleanVersion(version))}`;
}

/**
 * Opens external links in the default browser. In the desktop app this uses the scoped
 * opener plugin (only GitHub release URLs are allowed in the capability); in the web
 * version it opens a new tab.
 */
export async function openExternalUrl(url: string): Promise<boolean> {
  try {
    if (isTauri()) {
      const { openUrl } = await import('@tauri-apps/plugin-opener');
      await openUrl(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    return true;
  } catch (err) {
    console.warn('No se pudo abrir el enlace externo:', err);
    return false;
  }
}
