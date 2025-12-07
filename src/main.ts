import { churchtoolsClient } from '@churchtools/churchtools-client';
import { GroupsBuilderApp } from './components/GroupsBuilderApp';
import { getToastInstance } from './components/ToastNotification';
import './styles/groups-builder.css';

// only import reset.css in development mode to keep the production bundle small and to simulate CT environment
if (import.meta.env.MODE === 'development') {
    import('./utils/reset.css');
}

declare const window: Window &
    typeof globalThis & {
        settings: {
            base_url?: string;
        };
    };

const baseUrl = window.settings?.base_url ?? import.meta.env.VITE_BASE_URL;
churchtoolsClient.setBaseUrl(baseUrl);

const username = import.meta.env.VITE_USERNAME;
const password = import.meta.env.VITE_PASSWORD;
if (import.meta.env.MODE === 'development' && username && password) {
    await churchtoolsClient.post('/login', { username, password });
}

const KEY = import.meta.env.VITE_KEY;
export { KEY };

// Initialize toast notification system
const toast = getToastInstance();
export { toast };

// Initialize the Groups Builder application
const appContainer = document.querySelector<HTMLDivElement>('#app')!;
const app = new GroupsBuilderApp(appContainer, baseUrl);
app.init();
