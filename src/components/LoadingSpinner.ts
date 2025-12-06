/**
 * Loading Component
 */

export class LoadingSpinner {
    private message: string;

    constructor(message: string = 'Gruppe wird erstellt...') {
        this.message = message;
    }

    render(): HTMLElement {
        const container = document.createElement('div');
        container.className = 'loading';

        container.innerHTML = `
            <div class="spinner"></div>
            <p class="loading-text">${this.message}</p>
        `;

        return container;
    }
}
