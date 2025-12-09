/**
 * Step Navigation Component
 * Provides back/next navigation buttons for wizard flows
 */

export interface StepNavigationOptions {
    currentStep: number;
    totalSteps: number;
    canGoBack: boolean;
    canGoNext: boolean;
    onBack: () => void;
    onNext: () => void;
    nextLabel?: string;  // Custom label for next button (e.g., "Submit", "Create")
    backLabel?: string;  // Custom label for back button
    isLoading?: boolean; // Show loading state on next button
}

export class StepNavigation {
    private options: StepNavigationOptions;
    private container: HTMLElement | null = null;

    constructor(options: StepNavigationOptions) {
        this.options = options;
    }

    /**
     * Update navigation options and re-render
     */
    update(options: Partial<StepNavigationOptions>): void {
        this.options = { ...this.options, ...options };
        if (this.container && this.container.parentNode) {
            const parent = this.container.parentNode;
            const oldContainer = this.container;
            const newElement = this.render();
            parent.replaceChild(newElement, oldContainer);
        }
    }

    /**
     * Set loading state
     */
    setLoading(isLoading: boolean): void {
        this.update({ isLoading });
    }

    /**
     * Enable/disable next button
     */
    setCanGoNext(canGoNext: boolean): void {
        this.update({ canGoNext });
    }

    /**
     * Enable/disable back button
     */
    setCanGoBack(canGoBack: boolean): void {
        this.update({ canGoBack });
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'step-navigation';
        container.setAttribute('role', 'navigation');
        container.setAttribute('aria-label', 'Wizard navigation');
        this.container = container;

        // Back button
        const backButton = document.createElement('button');
        backButton.type = 'button';
        backButton.className = 'btn btn-secondary step-nav-back';
        backButton.disabled = !this.options.canGoBack || this.options.isLoading === true;
        backButton.innerHTML = `
            <span class="btn-icon">←</span>
            <span class="btn-text">${this.options.backLabel || 'Zurück'}</span>
        `;
        backButton.setAttribute('aria-label', this.options.backLabel || 'Zurück');
        
        if (this.options.canGoBack && !this.options.isLoading) {
            backButton.addEventListener('click', () => {
                this.options.onBack();
            });
        }
        container.appendChild(backButton);

        // Step indicator text
        const stepIndicator = document.createElement('span');
        stepIndicator.className = 'step-nav-indicator';
        stepIndicator.textContent = `Schritt ${this.options.currentStep} von ${this.options.totalSteps}`;
        stepIndicator.setAttribute('aria-live', 'polite');
        container.appendChild(stepIndicator);

        // Next button
        const nextButton = document.createElement('button');
        nextButton.type = 'button';
        nextButton.className = 'btn btn-primary step-nav-next';
        nextButton.disabled = !this.options.canGoNext || this.options.isLoading === true;
        
        if (this.options.isLoading) {
            nextButton.innerHTML = `
                <span class="btn-spinner"></span>
                <span class="btn-text">Lädt...</span>
            `;
        } else {
            nextButton.innerHTML = `
                <span class="btn-text">${this.options.nextLabel || 'Weiter'}</span>
                <span class="btn-icon">→</span>
            `;
        }
        nextButton.setAttribute('aria-label', this.options.nextLabel || 'Weiter');
        
        if (this.options.canGoNext && !this.options.isLoading) {
            nextButton.addEventListener('click', () => {
                this.options.onNext();
            });
        }
        container.appendChild(nextButton);

        // Setup keyboard shortcuts
        this.setupKeyboardShortcuts(container);

        return container;
    }

    /**
     * Setup keyboard shortcuts for navigation
     * Alt+Left for back, Alt+Right for next
     */
    private setupKeyboardShortcuts(container: HTMLElement): void {
        const handleKeydown = (e: KeyboardEvent): void => {
            // Alt+Left Arrow for back
            if (e.altKey && e.key === 'ArrowLeft' && this.options.canGoBack && !this.options.isLoading) {
                e.preventDefault();
                this.options.onBack();
            }
            // Alt+Right Arrow for next
            if (e.altKey && e.key === 'ArrowRight' && this.options.canGoNext && !this.options.isLoading) {
                e.preventDefault();
                this.options.onNext();
            }
        };

        // Add listener to document when container is in DOM
        const observer = new MutationObserver((_mutations, obs) => {
            if (document.body.contains(container)) {
                document.addEventListener('keydown', handleKeydown);
                obs.disconnect();
                
                // Clean up when container is removed
                const removalObserver = new MutationObserver(() => {
                    if (!document.body.contains(container)) {
                        document.removeEventListener('keydown', handleKeydown);
                        removalObserver.disconnect();
                    }
                });
                removalObserver.observe(document.body, { childList: true, subtree: true });
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    /**
     * Clean up resources
     */
    cleanup(): void {
        this.container = null;
    }
}
