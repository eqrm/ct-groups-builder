/**
 * Naming Scheme Editor Component
 * Manages prefix and suffix for group naming with live preview
 */

export interface NamingScheme {
    prefix: string;
    suffix: string;
}

interface NamingSchemeEditorOptions {
    scheme: NamingScheme;
    onChange: (scheme: NamingScheme) => void;
}

/**
 * Component for editing group naming scheme with real-time preview
 */
export class NamingSchemeEditor {
    private container: HTMLElement;
    private options: NamingSchemeEditorOptions;
    private prefixInput?: HTMLInputElement;
    private suffixInput?: HTMLInputElement;
    private previewEl?: HTMLElement;

    constructor(container: HTMLElement, options: NamingSchemeEditorOptions) {
        this.container = container;
        this.options = options;
    }

    init(): void {
        this.render();
    }

    /**
     * Get current naming scheme
     */
    getScheme(): NamingScheme {
        return {
            prefix: this.prefixInput?.value || '',
            suffix: this.suffixInput?.value || '',
        };
    }

    /**
     * Set naming scheme programmatically
     */
    setScheme(scheme: NamingScheme): void {
        if (this.prefixInput) this.prefixInput.value = scheme.prefix;
        if (this.suffixInput) this.suffixInput.value = scheme.suffix;
        this.updatePreview();
    }

    private render(): void {
        this.container.innerHTML = '';
        this.container.className = 'naming-scheme-editor';

        // Header
        const header = document.createElement('h3');
        header.textContent = 'Namensschema';
        this.container.appendChild(header);

        // Helper text
        const helperText = document.createElement('p');
        helperText.className = 'text-helper mb-md';
        helperText.textContent = 'Definieren Sie ein Präfix und/oder Suffix für Gruppennamen. Der tatsächliche Gruppenname wird bei der Erstellung eingegeben.';
        this.container.appendChild(helperText);

        // Prefix input
        const prefixGroup = document.createElement('div');
        prefixGroup.className = 'form-group';
        
        const prefixLabel = document.createElement('label');
        prefixLabel.htmlFor = 'naming-prefix';
        prefixLabel.textContent = 'Präfix (z.B. "YG-")';
        
        this.prefixInput = document.createElement('input');
        this.prefixInput.type = 'text';
        this.prefixInput.id = 'naming-prefix';
        this.prefixInput.name = 'prefix';
        this.prefixInput.value = this.options.scheme.prefix;
        this.prefixInput.placeholder = 'Optional';
        this.prefixInput.addEventListener('input', () => this.handleChange());
        
        prefixGroup.appendChild(prefixLabel);
        prefixGroup.appendChild(this.prefixInput);
        this.container.appendChild(prefixGroup);

        // Suffix input
        const suffixGroup = document.createElement('div');
        suffixGroup.className = 'form-group';
        
        const suffixLabel = document.createElement('label');
        suffixLabel.htmlFor = 'naming-suffix';
        suffixLabel.textContent = 'Suffix (z.B. "-2025")';
        
        this.suffixInput = document.createElement('input');
        this.suffixInput.type = 'text';
        this.suffixInput.id = 'naming-suffix';
        this.suffixInput.name = 'suffix';
        this.suffixInput.value = this.options.scheme.suffix;
        this.suffixInput.placeholder = 'Optional';
        this.suffixInput.addEventListener('input', () => this.handleChange());
        
        suffixGroup.appendChild(suffixLabel);
        suffixGroup.appendChild(this.suffixInput);
        this.container.appendChild(suffixGroup);

        // Available variables info
        const variablesInfo = document.createElement('div');
        variablesInfo.className = 'naming-variables-info';
        variablesInfo.innerHTML = `
            <p class="text-small text-secondary mb-sm"><strong>Verfügbare Variablen:</strong></p>
            <ul class="naming-variables-list">
                <li><code>[Gruppenname]</code> - Der Hauptgruppenname (wird bei Erstellung eingegeben)</li>
            </ul>
        `;
        this.container.appendChild(variablesInfo);

        // Preview
        const previewContainer = document.createElement('div');
        previewContainer.className = 'template-preview';
        
        const previewLabel = document.createElement('strong');
        previewLabel.textContent = 'Vorschau: ';
        
        this.previewEl = document.createElement('span');
        this.previewEl.id = 'naming-preview';
        
        previewContainer.appendChild(previewLabel);
        previewContainer.appendChild(this.previewEl);
        this.container.appendChild(previewContainer);

        // Initial preview
        this.updatePreview();
    }

    private handleChange(): void {
        this.updatePreview();
        this.options.onChange(this.getScheme());
    }

    private updatePreview(): void {
        if (!this.previewEl) return;
        
        const prefix = this.prefixInput?.value || '';
        const suffix = this.suffixInput?.value || '';
        
        this.previewEl.textContent = `${prefix}[Gruppenname]${suffix}`;
    }
}
