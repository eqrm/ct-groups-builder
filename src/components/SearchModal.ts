import type { SearchResult } from '../services/SearchService';
import { setupFocusTrap, type FocusTrapInstance } from '../utils/focus-trap';
import { EmptyState } from './EmptyState';

interface SearchModalOptions {
    title: string;
    placeholder?: string;
    fetchResults: (query: string) => Promise<SearchResult[]>;
    onSelect: (result: SearchResult) => void;
    baseUrl?: string;
}

/**
 * Lightweight search modal with keyboard navigation and scrollable results.
 */
export class SearchModal {
    private options: SearchModalOptions;
    private overlay?: HTMLElement;
    private modal?: HTMLElement;
    private inputEl?: HTMLInputElement;
    private resultsEl?: HTMLElement;
    private results: SearchResult[] = [];
    private highlightedIndex = -1;
    private currentQuery = '';
    private debounceId?: number;
    private documentKeyListener?: (e: KeyboardEvent) => void;
    private focusTrap?: FocusTrapInstance;

    constructor(options: SearchModalOptions) {
        this.options = options;
    }

    open(): void {
        this.overlay = document.createElement('div');
        this.overlay.className = 'search-modal-overlay';

        this.modal = document.createElement('div');
        this.modal.className = 'search-modal';
        this.modal.innerHTML = `
            <div class="search-modal-header">
                <h3 id="search-modal-title">${this.options.title}</h3>
                <button type="button" class="search-modal-close" aria-label="Schließen">×</button>
            </div>
            <div class="search-modal-body">
                <input 
                    type="text" 
                    class="search-modal-input" 
                    placeholder="${this.options.placeholder || 'Tippe, um zu suchen'}" 
                    autocomplete="off"
                    aria-label="${this.options.title}"
                    aria-controls="search-results"
                    aria-autocomplete="list"
                    role="combobox"
                    aria-expanded="true"
                />
                <div class="search-modal-results" id="search-results" role="listbox" aria-labelledby="search-modal-title"></div>
            </div>
        `;

        this.overlay.appendChild(this.modal);
        document.body.appendChild(this.overlay);

        this.inputEl = this.modal.querySelector('.search-modal-input') as HTMLInputElement;
        this.resultsEl = this.modal.querySelector('.search-modal-results') as HTMLElement;
        const closeBtn = this.modal.querySelector('.search-modal-close') as HTMLButtonElement;

        closeBtn?.addEventListener('click', () => this.close());
        this.overlay.addEventListener('click', (e) => {
            if (e.target === this.overlay) {
                this.close();
            }
        });

        this.inputEl?.addEventListener('input', (e) => {
            const value = (e.target as HTMLInputElement).value.trim();
            this.currentQuery = value;
            if (this.debounceId) window.clearTimeout(this.debounceId);
            this.debounceId = window.setTimeout(() => this.performSearch(value), 180);
        });

        this.inputEl?.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.modal.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.overlay.addEventListener('keydown', (e) => this.handleKeyDown(e));

        document.addEventListener('keydown', this.escapeListener, { once: true });

        // capture keyboard everywhere while modal is open
        this.documentKeyListener = (e: KeyboardEvent) => this.handleKeyDown(e);
        document.addEventListener('keydown', this.documentKeyListener, true);

        // Setup focus trap
        this.focusTrap = setupFocusTrap(this.modal);
        this.focusTrap.activate();

        // initial focus
        setTimeout(() => this.inputEl?.focus(), 0);
    }

    close(): void {
        // Deactivate focus trap
        if (this.focusTrap) {
            this.focusTrap.deactivate();
            this.focusTrap = undefined;
        }

        if (this.documentKeyListener) {
            document.removeEventListener('keydown', this.documentKeyListener, true);
            this.documentKeyListener = undefined;
        }
        if (this.overlay?.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
        }
        this.overlay = undefined;
        this.modal = undefined;
        this.inputEl = undefined;
        this.resultsEl = undefined;
        this.results = [];
        this.highlightedIndex = -1;
    }

    private escapeListener = (e: KeyboardEvent): void => {
        if (e.key === 'Escape') {
            this.close();
        }
    };

    private async performSearch(query: string): Promise<void> {
        if (!query || query.length < 2) {
            this.results = [];
            this.highlightedIndex = -1;
            this.renderResults();
            return;
        }

        const fetched = await this.options.fetchResults(query);
        // Guard against stale responses
        if (query !== this.currentQuery) return;

        this.results = fetched;
        this.highlightedIndex = fetched.length ? 0 : -1;
        this.renderResults();
    }

    private handleKeyDown(e: KeyboardEvent): void {
        if (!this.modal) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            this.moveHighlight(1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation();
            this.moveHighlight(-1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            if (!this.results.length) return;
            const index = this.highlightedIndex >= 0 ? this.highlightedIndex : 0;
            const candidate = this.results[index];
            if (candidate) this.select(candidate);
        }
    }

    private moveHighlight(delta: number): void {
        const count = this.results.length;
        if (!count) return;

        const current = this.highlightedIndex >= 0 ? this.highlightedIndex : 0;
        this.highlightedIndex = (current + delta + count) % count;
        this.updateActiveItem();
    }

    private renderResults(): void {
        if (!this.resultsEl) return;

        this.resultsEl.innerHTML = '';

        if (!this.results.length) {
            let emptyState;
            if (this.currentQuery.length < 2) {
                emptyState = new EmptyState({
                    icon: '🔍',
                    title: 'Suchanfrage zu kurz',
                    description: 'Bitte mindestens 2 Zeichen eingeben',
                });
            } else {
                emptyState = new EmptyState({
                    icon: '😔',
                    title: 'Keine Ergebnisse',
                    description: 'Versuchen Sie einen anderen Suchbegriff',
                });
            }
            this.resultsEl.appendChild(emptyState.render());
            return;
        }

        const activeIndex = this.highlightedIndex >= 0 ? this.highlightedIndex : 0;
        this.results.forEach((result, index) => {
            const item = document.createElement('div');
            item.className = 'search-modal-item' + (index === activeIndex ? ' active' : '');
            item.setAttribute('tabindex', '-1');
            item.setAttribute('role', 'option');
            item.setAttribute('aria-selected', index === activeIndex ? 'true' : 'false');

            const imgUrl = this.getImageUrl(result);
            const avatar = document.createElement('div');
            avatar.className = 'search-modal-avatar';
            if (imgUrl) {
                const img = document.createElement('img');
                img.src = imgUrl;
                img.alt = 'icon';
                avatar.appendChild(img);
            } else {
                avatar.textContent = this.getInitials(result.name);
            }

            const text = document.createElement('div');
            text.className = 'search-modal-text';
            text.innerHTML = `<div class="search-modal-name">${result.name}</div><div class="search-modal-meta">ID ${result.id}${result.domainType ? ` · ${result.domainType}` : ''}</div>`;

            item.appendChild(avatar);
            item.appendChild(text);

            item.addEventListener('click', () => this.select(result));
            item.addEventListener('mouseenter', () => {
                this.highlightedIndex = index;
                this.updateActiveItem(false);
            });

            this.resultsEl!.appendChild(item);
        });

        this.updateActiveItem(false);
    }

    private updateActiveItem(scrollIntoView = true): void {
        if (!this.resultsEl) return;

        const items = Array.from(this.resultsEl.querySelectorAll<HTMLElement>('.search-modal-item'));
        if (!items.length) return;

        const activeIndex = this.highlightedIndex >= 0 ? this.highlightedIndex : 0;

        items.forEach((el, idx) => {
            const isActive = idx === activeIndex;
            el.classList.toggle('active', isActive);
            el.setAttribute('aria-selected', isActive ? 'true' : 'false');
            if (isActive && scrollIntoView) {
                el.scrollIntoView({ block: 'nearest' });
            }
        });
    }

    private getImageUrl(result: SearchResult): string | undefined {
        const candidate = (result.imageUrl || result.icon || '').trim();
        if (!candidate) return undefined;

        const looksLikeUrl =
            candidate.startsWith('http://') ||
            candidate.startsWith('https://') ||
            candidate.startsWith('/') ||
            candidate.startsWith('data:');

        // Ignore icon class names like "fa-user"
        if (!looksLikeUrl && !candidate.includes('.')) {
            return undefined;
        }

        if (candidate.startsWith('http://') || candidate.startsWith('https://') || candidate.startsWith('data:')) {
            return candidate;
        }

        if (this.options.baseUrl) {
            try {
                return new URL(candidate, this.options.baseUrl).toString();
            } catch (e) {
                return candidate;
            }
        }

        return candidate;
    }

    private getInitials(name: string): string {
        const parts = name.split(' ').filter(Boolean);
        const first = parts[0]?.[0] ?? '';
        const second = parts[1]?.[0] ?? '';
        return (first + second).toUpperCase() || '?';
    }

    private select(result: SearchResult): void {
        this.options.onSelect(result);
        this.close();
    }
}
