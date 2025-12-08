/**
 * Collapsible Section Component
 * 
 * A reusable collapsible section with accessible keyboard navigation.
 * Uses native <details> element for built-in semantics and functionality.
 */

export interface CollapsibleSectionOptions {
    title: string;
    defaultOpen?: boolean;
    children: HTMLElement[];
    onToggle?: (isOpen: boolean) => void;
}

export class CollapsibleSection {
    private title: string;
    private defaultOpen: boolean;
    private children: HTMLElement[];
    private onToggle?: (isOpen: boolean) => void;
    private element?: HTMLDetailsElement;
    private summary?: HTMLElement;
    private content?: HTMLElement;

    constructor(options: CollapsibleSectionOptions) {
        this.title = options.title;
        this.defaultOpen = options.defaultOpen ?? false;
        this.children = options.children;
        this.onToggle = options.onToggle;
    }

    /**
     * Render the collapsible section
     */
    render(): HTMLElement {
        const details = document.createElement('details');
        details.className = 'collapsible-section';
        details.open = this.defaultOpen;

        const summary = document.createElement('summary');
        summary.className = 'collapsible-header';
        summary.setAttribute('role', 'button');
        summary.setAttribute('aria-expanded', String(this.defaultOpen));

        const icon = document.createElement('span');
        icon.className = 'toggle-icon';
        icon.textContent = this.defaultOpen ? '▼' : '▶';
        icon.setAttribute('aria-hidden', 'true');

        const titleText = document.createElement('span');
        titleText.className = 'collapsible-title';
        titleText.textContent = this.title;

        summary.appendChild(icon);
        summary.appendChild(titleText);

        const content = document.createElement('div');
        content.className = 'collapsible-content';
        content.setAttribute('role', 'region');

        this.children.forEach(child => {
            content.appendChild(child);
        });

        details.appendChild(summary);
        details.appendChild(content);

        // Store references
        this.element = details;
        this.summary = summary;
        this.content = content;

        // Add toggle listener
        details.addEventListener('toggle', () => this.handleToggle());

        // Add keyboard support
        summary.addEventListener('keydown', (e) => this.handleKeyDown(e));

        return details;
    }

    /**
     * Handle toggle event
     */
    private handleToggle(): void {
        if (!this.element || !this.summary) return;

        const isOpen = this.element.open;

        // Update icon
        const icon = this.summary.querySelector('.toggle-icon');
        if (icon) {
            icon.textContent = isOpen ? '▼' : '▶';
        }

        // Update ARIA
        this.summary.setAttribute('aria-expanded', String(isOpen));

        // Call callback
        if (this.onToggle) {
            this.onToggle(isOpen);
        }
    }

    /**
     * Handle keyboard navigation
     */
    private handleKeyDown(event: KeyboardEvent): void {
        // Space or Enter toggles
        if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            this.toggle();
        }
    }

    /**
     * Programmatically toggle the section
     */
    toggle(): void {
        if (!this.element) return;
        this.element.open = !this.element.open;
    }

    /**
     * Open the section
     */
    open(): void {
        if (!this.element) return;
        this.element.open = true;
    }

    /**
     * Close the section
     */
    close(): void {
        if (!this.element) return;
        this.element.open = false;
    }

    /**
     * Check if section is open
     */
    isOpen(): boolean {
        return this.element?.open ?? false;
    }

    /**
     * Set the section state
     */
    setOpen(open: boolean): void {
        if (!this.element) return;
        this.element.open = open;
    }

    /**
     * Get the details element
     */
    getElement(): HTMLDetailsElement | undefined {
        return this.element;
    }

    /**
     * Update children
     */
    updateChildren(children: HTMLElement[]): void {
        if (!this.content) return;

        this.children = children;
        this.content.innerHTML = '';
        
        children.forEach(child => {
            this.content!.appendChild(child);
        });
    }

    /**
     * Update title
     */
    updateTitle(title: string): void {
        this.title = title;
        
        if (this.summary) {
            const titleElement = this.summary.querySelector('.collapsible-title');
            if (titleElement) {
                titleElement.textContent = title;
            }
        }
    }
}
