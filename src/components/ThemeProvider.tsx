'use client';

import { useOrgStore } from '@/store/orgStore';
import { hexToRGB, rgbToHex, tint, getContrastYIQ } from '@/components/nodes/utils';

export function ThemeProvider() {
  const brandColors = useOrgStore(state => state.theme.brandColors) || ['#4f46e5'];
  const brandColor = brandColors[0];
  const colorMode = useOrgStore(state => state.theme.colorMode) || 'light';

  const onPrimary = getContrastYIQ(brandColor);

  let css = '';

  if (colorMode === 'light') {
    css = `
      :root {
        --color-primary: ${brandColor};
        --color-surface: #ffffff;
        --color-surface-container-lowest: #ffffff;
        --color-surface-container-low: #f8fafc;
        --color-surface-container: #f1f5f9;
        --color-surface-container-high: #e2e8f0;
        --color-surface-container-highest: #cbd5e1;
        --color-on-surface: #0f172a;
        --color-on-surface-variant: #475569;
        --color-outline: #94a3b8;
        --color-outline-variant: #e2e8f0;
        --color-primary-container: ${tint('#ffffff', brandColor, 0.1)};
        --color-on-primary-container: ${tint('#000000', brandColor, 0.8)};
        --color-on-primary: ${onPrimary};
      }
    `;
  } else if (colorMode === 'dark') {
    css = `
      :root {
        --color-primary: ${brandColor};
        --color-surface: #0f172a;
        --color-surface-container-lowest: #020617;
        --color-surface-container-low: #0f172a;
        --color-surface-container: #1e293b;
        --color-surface-container-high: #334155;
        --color-surface-container-highest: #475569;
        --color-on-surface: #f8fafc;
        --color-on-surface-variant: #cbd5e1;
        --color-outline: #64748b;
        --color-outline-variant: #334155;
        --color-primary-container: ${tint('#000000', brandColor, 0.3)};
        --color-on-primary-container: ${tint('#ffffff', brandColor, 0.8)};
        --color-on-primary: ${onPrimary};
      }
    `;
  } else if (colorMode === 'dynamic') {
    // Dynamic tints surfaces heavily with the brand color
    css = `
      :root {
        --color-primary: ${brandColor};
        --color-surface: ${tint('#0f172a', brandColor, 0.08)};
        --color-surface-container-lowest: ${tint('#020617', brandColor, 0.08)};
        --color-surface-container-low: ${tint('#0f172a', brandColor, 0.08)};
        --color-surface-container: ${tint('#1e293b', brandColor, 0.15)};
        --color-surface-container-high: ${tint('#334155', brandColor, 0.20)};
        --color-surface-container-highest: ${tint('#475569', brandColor, 0.25)};
        --color-on-surface: ${tint('#f8fafc', brandColor, 0.1)};
        --color-on-surface-variant: ${tint('#cbd5e1', brandColor, 0.15)};
        --color-outline: ${tint('#64748b', brandColor, 0.2)};
        --color-outline-variant: ${tint('#334155', brandColor, 0.15)};
        --color-primary-container: ${tint('#000000', brandColor, 0.4)};
        --color-on-primary-container: ${tint('#ffffff', brandColor, 0.9)};
        --color-on-primary: ${onPrimary};
      }
    `;
  }

  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}
