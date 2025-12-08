/**
 * DraftStore - Service for managing draft data in localStorage
 * Provides autosave functionality with automatic expiration
 */

export interface DraftData<T = any> {
    data: T;
    timestamp: number;
    key: string;
}

export class DraftStore {
    private static readonly DRAFT_PREFIX = 'ct-groups-builder-draft:';
    private static readonly EXPIRATION_DAYS = 7;

    /**
     * Save draft data to localStorage
     */
    saveDraft<T>(key: string, data: T): void {
        const draft: DraftData<T> = {
            data,
            timestamp: Date.now(),
            key,
        };

        try {
            const storageKey = this.getStorageKey(key);
            localStorage.setItem(storageKey, JSON.stringify(draft));
        } catch (error) {
            console.error('Failed to save draft:', error);
            // Handle quota exceeded error gracefully
            if (error instanceof Error && error.name === 'QuotaExceededError') {
                this.clearExpiredDrafts();
                // Try again after clearing
                try {
                    const storageKey = this.getStorageKey(key);
                    localStorage.setItem(storageKey, JSON.stringify(draft));
                } catch (retryError) {
                    console.error('Failed to save draft after cleanup:', retryError);
                }
            }
        }
    }

    /**
     * Load draft data from localStorage
     */
    loadDraft<T>(key: string): DraftData<T> | null {
        try {
            const storageKey = this.getStorageKey(key);
            const item = localStorage.getItem(storageKey);
            
            if (!item) {
                return null;
            }

            const draft: DraftData<T> = JSON.parse(item);

            // Check if draft is expired
            if (this.isDraftExpired(draft)) {
                this.deleteDraft(key);
                return null;
            }

            return draft;
        } catch (error) {
            console.error('Failed to load draft:', error);
            return null;
        }
    }

    /**
     * Check if a draft exists for the given key
     */
    hasDraft(key: string): boolean {
        const draft = this.loadDraft(key);
        return draft !== null;
    }

    /**
     * Delete a specific draft
     */
    deleteDraft(key: string): void {
        try {
            const storageKey = this.getStorageKey(key);
            localStorage.removeItem(storageKey);
        } catch (error) {
            console.error('Failed to delete draft:', error);
        }
    }

    /**
     * Get formatted timestamp for display (e.g., "Last saved 5 minutes ago")
     */
    getFormattedTimestamp(timestamp: number): string {
        const now = Date.now();
        const diff = now - timestamp;
        
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (seconds < 60) {
            return 'Last saved just now';
        } else if (minutes < 60) {
            return `Last saved ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
        } else if (hours < 24) {
            return `Last saved ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
        } else {
            return `Last saved ${days} ${days === 1 ? 'day' : 'days'} ago`;
        }
    }

    /**
     * Get all drafts (for debugging or management)
     */
    getAllDrafts(): DraftData[] {
        const drafts: DraftData[] = [];

        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(DraftStore.DRAFT_PREFIX)) {
                    const item = localStorage.getItem(key);
                    if (item) {
                        try {
                            const draft = JSON.parse(item);
                            drafts.push(draft);
                        } catch {
                            // Skip invalid drafts
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Failed to get all drafts:', error);
        }

        return drafts;
    }

    /**
     * Clear all expired drafts from localStorage
     */
    clearExpiredDrafts(): void {
        try {
            const keysToDelete: string[] = [];

            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(DraftStore.DRAFT_PREFIX)) {
                    const item = localStorage.getItem(key);
                    if (item) {
                        try {
                            const draft = JSON.parse(item);
                            if (this.isDraftExpired(draft)) {
                                keysToDelete.push(key);
                            }
                        } catch {
                            // Delete invalid drafts
                            keysToDelete.push(key);
                        }
                    }
                }
            }

            keysToDelete.forEach(key => localStorage.removeItem(key));
        } catch (error) {
            console.error('Failed to clear expired drafts:', error);
        }
    }

    /**
     * Check if draft is older than expiration period
     */
    private isDraftExpired(draft: DraftData): boolean {
        const expirationTime = DraftStore.EXPIRATION_DAYS * 24 * 60 * 60 * 1000;
        const age = Date.now() - draft.timestamp;
        return age > expirationTime;
    }

    /**
     * Get full storage key with prefix
     */
    private getStorageKey(key: string): string {
        return `${DraftStore.DRAFT_PREFIX}${key}`;
    }
}
