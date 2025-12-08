/**
 * Singleton toast notification instance
 * Separated from main.ts to avoid circular dependencies
 */

import { getToastInstance } from '../components/ToastNotification';

export const toast = getToastInstance();
