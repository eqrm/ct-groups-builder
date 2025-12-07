/**
 * FormValidator - Utility class for form validation
 * 
 * Provides a simple and flexible validation system for forms with helpful error messages.
 */

export type ValidationRule =
    | { type: 'required'; message?: string }
    | { type: 'minLength'; value: number; message?: string }
    | { type: 'maxLength'; value: number; message?: string }
    | { type: 'pattern'; value: RegExp; message?: string }
    | { type: 'custom'; validator: (value: any) => boolean; message?: string };

export interface ValidationResult {
    valid: boolean;
    error?: string;
}

export interface FieldValidation {
    name: string;
    rules: ValidationRule[];
    label?: string; // Used in error messages
}

export interface FormValidationResult {
    valid: boolean;
    errors: Record<string, string>;
}

export class FormValidator {
    /**
     * Validate a single value against rules
     */
    static validate(value: any, rules: ValidationRule[], fieldLabel?: string): ValidationResult {
        for (const rule of rules) {
            const result = this.validateRule(value, rule, fieldLabel);
            if (!result.valid) {
                return result;
            }
        }
        return { valid: true };
    }

    /**
     * Validate an entire form based on a schema
     */
    static validateForm(
        formData: Record<string, any>,
        schema: FieldValidation[]
    ): FormValidationResult {
        const errors: Record<string, string> = {};
        let isValid = true;

        for (const field of schema) {
            const value = formData[field.name];
            const result = this.validate(value, field.rules, field.label || field.name);

            if (!result.valid) {
                errors[field.name] = result.error!;
                isValid = false;
            }
        }

        return { valid: isValid, errors };
    }

    /**
     * Validate a single rule
     */
    private static validateRule(
        value: any,
        rule: ValidationRule,
        fieldLabel?: string
    ): ValidationResult {
        const label = fieldLabel || 'Dieses Feld';

        switch (rule.type) {
            case 'required':
                if (this.isEmpty(value)) {
                    return {
                        valid: false,
                        error: rule.message || `${label} ist erforderlich`
                    };
                }
                break;

            case 'minLength':
                if (typeof value === 'string' && value.length < rule.value) {
                    return {
                        valid: false,
                        error: rule.message || `${label} muss mindestens ${rule.value} Zeichen lang sein`
                    };
                }
                if (Array.isArray(value) && value.length < rule.value) {
                    return {
                        valid: false,
                        error: rule.message || `${label} muss mindestens ${rule.value} Einträge enthalten`
                    };
                }
                break;

            case 'maxLength':
                if (typeof value === 'string' && value.length > rule.value) {
                    return {
                        valid: false,
                        error: rule.message || `${label} darf maximal ${rule.value} Zeichen lang sein`
                    };
                }
                if (Array.isArray(value) && value.length > rule.value) {
                    return {
                        valid: false,
                        error: rule.message || `${label} darf maximal ${rule.value} Einträge enthalten`
                    };
                }
                break;

            case 'pattern':
                if (typeof value === 'string' && !rule.value.test(value)) {
                    return {
                        valid: false,
                        error: rule.message || `${label} hat ein ungültiges Format`
                    };
                }
                break;

            case 'custom':
                if (!rule.validator(value)) {
                    return {
                        valid: false,
                        error: rule.message || `${label} ist ungültig`
                    };
                }
                break;
        }

        return { valid: true };
    }

    /**
     * Check if a value is empty
     */
    private static isEmpty(value: any): boolean {
        if (value === null || value === undefined) {
            return true;
        }
        if (typeof value === 'string') {
            return value.trim() === '';
        }
        if (Array.isArray(value)) {
            return value.length === 0;
        }
        return false;
    }
}

/**
 * UI Helper for showing validation states
 */
export class ValidationUI {
    /**
     * Show error message for a field
     */
    static showError(field: HTMLElement, message: string): void {
        this.clearValidation(field);

        // Add error class to field
        field.classList.add('form-field-error');
        field.setAttribute('aria-invalid', 'true');

        // Create error message element
        const errorEl = document.createElement('span');
        errorEl.className = 'field-error';
        errorEl.setAttribute('role', 'alert');
        errorEl.textContent = message;

        // Insert after the field
        if (field.parentNode) {
            const errorId = `${field.id || 'field'}-error`;
            errorEl.id = errorId;
            field.setAttribute('aria-describedby', errorId);
            field.parentNode.insertBefore(errorEl, field.nextSibling);
        }
    }

    /**
     * Show success state for a field
     */
    static showSuccess(field: HTMLElement): void {
        this.clearValidation(field);
        field.classList.add('form-field-success');
        field.setAttribute('aria-invalid', 'false');
    }

    /**
     * Clear validation state for a field
     */
    static clearValidation(field: HTMLElement): void {
        field.classList.remove('form-field-error', 'form-field-success');
        field.removeAttribute('aria-invalid');
        field.removeAttribute('aria-describedby');

        // Remove error message if exists
        const nextEl = field.nextElementSibling;
        if (nextEl && nextEl.classList.contains('field-error')) {
            nextEl.remove();
        }
    }

    /**
     * Show errors for multiple fields
     */
    static showFormErrors(errors: Record<string, string>): void {
        for (const [fieldName, errorMessage] of Object.entries(errors)) {
            const field = document.querySelector<HTMLElement>(`[name="${fieldName}"]`);
            if (field) {
                this.showError(field, errorMessage);
            }
        }
    }

    /**
     * Clear all validation states in a form
     */
    static clearFormValidation(form: HTMLFormElement): void {
        const fields = form.querySelectorAll<HTMLElement>('.form-field-error, .form-field-success');
        fields.forEach(field => this.clearValidation(field));
    }
}
