import { defineConfig } from 'wxt';

// Haunted Tabs — Kiroween 2026, Costume Contest.
// Minimum permissions only. No <all_urls>. Content script is opt-in.
export default defineConfig({
  manifest: {
    name: 'Haunted Tabs',
    description:
      'Neglected tabs come back as ghosts. AI summarises them, you resurrect, exorcise or archive them.',
    version: '0.1.0',
    permissions: ['tabs', 'storage', 'alarms', 'sidePanel'],
    host_permissions: [],
    action: {
      default_title: 'Haunted Tabs',
      default_popup: 'popup.html',
    },
    side_panel: {
      default_path: 'sidepanel.html',
    },
    icons: {
      16: 'icon/icon16.png',
      32: 'icon/icon32.png',
      48: 'icon/icon48.png',
      128: 'icon/icon128.png',
    },
    web_accessible_resources: [
      {
        resources: ['icon/*.png'],
        matches: [],
      },
    ],
  },
});
