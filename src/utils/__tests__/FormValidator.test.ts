/**
 * FormValidator Tests
 * 
 * T030: Form Validation Tests
 * 
 * Tests for the FormValidator utility class including:
 * - Required field validation
 * - Template-controlled requirements
 * - Communities optional validation
 * - Name template validation
 * - MinLength/MaxLength validation
 * - Custom validators
 * - Form-wide validation
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
    FormValidator,
    ValidationUI,
    type ValidationRule,
    type FieldValidation,
} from '../FormValidator';

describe('FormValidator', () => {
    describe('Required Field Validation', () => {
        it('should return error when required field is empty string', () => {
            const result = FormValidator.validate('', [{ type: 'required' }], 'Name');
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Name ist erforderlich');
        });

        it('should return error when required field is null', () => {
            const result = FormValidator.validate(null, [{ type: 'required' }], 'Campus');
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Campus ist erforderlich');
        });

        it('should return error when required field is undefined', () => {
            const result = FormValidator.validate(undefined, [{ type: 'required' }], 'Leader');
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Leader ist erforderlich');
        });

        it('should return error when required field is whitespace only', () => {
            const result = FormValidator.validate('   ', [{ type: 'required' }], 'Description');
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Description ist erforderlich');
        });

        it('should return error when required array field is empty', () => {
            const result = FormValidator.validate([], [{ type: 'required' }], 'Communities');
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Communities ist erforderlich');
        });

        it('should return valid when required field is filled', () => {
            const result = FormValidator.validate('Test Value', [{ type: 'required' }], 'Name');
            
            expect(result.valid).toBe(true);
            expect(result.error).toBeUndefined();
        });

        it('should return valid when required array field has items', () => {
            const result = FormValidator.validate([1, 2], [{ type: 'required' }], 'Communities');
            
            expect(result.valid).toBe(true);
        });

        it('should return valid when optional field is empty', () => {
            const result = FormValidator.validate('', [], 'Optional Field');
            
            expect(result.valid).toBe(true);
        });

        it('should return valid when optional field is filled', () => {
            const result = FormValidator.validate('Some value', [], 'Optional Field');
            
            expect(result.valid).toBe(true);
        });

        it('should use custom error message when provided', () => {
            const result = FormValidator.validate('', [
                { type: 'required', message: 'Bitte einen Namen eingeben' }
            ], 'Name');
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Bitte einen Namen eingeben');
        });

        it('should use default label when none provided', () => {
            const result = FormValidator.validate('', [{ type: 'required' }]);
            
            expect(result.valid).toBe(false);
            expect(result.error).toBe('Dieses Feld ist erforderlich');
        });
    });

    describe('Template-Controlled Requirements', () => {
        it('should enforce required when template marks campus as required', () => {
            const schema: FieldValidation[] = [
                { name: 'campusId', rules: [{ type: 'required' }], label: 'Campus' }
            ];
            const formData = { campusId: null };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(false);
            expect(result.errors.campusId).toBe('Campus ist erforderlich');
        });

        it('should allow empty when template marks campus as optional', () => {
            const schema: FieldValidation[] = [
                { name: 'campusId', rules: [], label: 'Campus' }
            ];
            const formData = { campusId: null };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(true);
            expect(result.errors).toEqual({});
        });

        it('should validate multiple required fields', () => {
            const schema: FieldValidation[] = [
                { name: 'name', rules: [{ type: 'required' }], label: 'Name' },
                { name: 'campusId', rules: [{ type: 'required' }], label: 'Campus' },
                { name: 'leaderId', rules: [{ type: 'required' }], label: 'Leiter' },
            ];
            const formData = { name: '', campusId: null, leaderId: null };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(false);
            expect(Object.keys(result.errors)).toHaveLength(3);
            expect(result.errors.name).toBe('Name ist erforderlich');
            expect(result.errors.campusId).toBe('Campus ist erforderlich');
            expect(result.errors.leaderId).toBe('Leiter ist erforderlich');
        });

        it('should pass when all required fields are filled', () => {
            const schema: FieldValidation[] = [
                { name: 'name', rules: [{ type: 'required' }], label: 'Name' },
                { name: 'campusId', rules: [{ type: 'required' }], label: 'Campus' },
            ];
            const formData = { name: 'Youth Group', campusId: 1 };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(true);
            expect(result.errors).toEqual({});
        });
    });

    describe('Communities Optional Validation', () => {
        it('should allow empty communities array when not required', () => {
            const schema: FieldValidation[] = [
                { name: 'communityIds', rules: [], label: 'Communities' }
            ];
            const formData = { communityIds: [] };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(true);
        });

        it('should reject empty communities array when required', () => {
            const schema: FieldValidation[] = [
                { name: 'communityIds', rules: [{ type: 'required' }], label: 'Communities' }
            ];
            const formData = { communityIds: [] };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(false);
            expect(result.errors.communityIds).toBe('Communities ist erforderlich');
        });

        it('should accept communities array with one or more items', () => {
            const schema: FieldValidation[] = [
                { name: 'communityIds', rules: [{ type: 'required' }], label: 'Communities' }
            ];
            const formData = { communityIds: [1] };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(true);
        });

        it('should enforce minimum communities when using minLength', () => {
            const schema: FieldValidation[] = [
                { name: 'communityIds', rules: [{ type: 'minLength', value: 2 }], label: 'Communities' }
            ];
            const formData = { communityIds: [1] };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(false);
            expect(result.errors.communityIds).toBe('Communities muss mindestens 2 Einträge enthalten');
        });
    });

    describe('MinLength Validation', () => {
        it('should reject string shorter than minimum', () => {
            const result = FormValidator.validate('ab', [{ type: 'minLength', value: 3 }], 'Name');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Name muss mindestens 3 Zeichen lang sein');
        });

        it('should accept string equal to minimum', () => {
            const result = FormValidator.validate('abc', [{ type: 'minLength', value: 3 }], 'Name');

            expect(result.valid).toBe(true);
        });

        it('should accept string longer than minimum', () => {
            const result = FormValidator.validate('abcdef', [{ type: 'minLength', value: 3 }], 'Name');

            expect(result.valid).toBe(true);
        });

        it('should reject array shorter than minimum', () => {
            const result = FormValidator.validate([1], [{ type: 'minLength', value: 2 }], 'Items');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Items muss mindestens 2 Einträge enthalten');
        });
    });

    describe('MaxLength Validation', () => {
        it('should reject string longer than maximum', () => {
            const result = FormValidator.validate('abcdef', [{ type: 'maxLength', value: 3 }], 'Name');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Name darf maximal 3 Zeichen lang sein');
        });

        it('should accept string equal to maximum', () => {
            const result = FormValidator.validate('abc', [{ type: 'maxLength', value: 3 }], 'Name');

            expect(result.valid).toBe(true);
        });

        it('should accept string shorter than maximum', () => {
            const result = FormValidator.validate('ab', [{ type: 'maxLength', value: 3 }], 'Name');

            expect(result.valid).toBe(true);
        });

        it('should reject array longer than maximum', () => {
            const result = FormValidator.validate([1, 2, 3, 4], [{ type: 'maxLength', value: 3 }], 'Items');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Items darf maximal 3 Einträge enthalten');
        });
    });

    describe('Pattern Validation', () => {
        it('should reject string not matching pattern', () => {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const result = FormValidator.validate('invalid-email', [
                { type: 'pattern', value: emailPattern, message: 'Ungültige E-Mail-Adresse' }
            ], 'Email');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Ungültige E-Mail-Adresse');
        });

        it('should accept string matching pattern', () => {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const result = FormValidator.validate('user@example.com', [
                { type: 'pattern', value: emailPattern }
            ], 'Email');

            expect(result.valid).toBe(true);
        });

        it('should use default message when pattern validation fails', () => {
            const result = FormValidator.validate('123', [
                { type: 'pattern', value: /^[a-z]+$/ }
            ], 'Code');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Code hat ein ungültiges Format');
        });
    });

    describe('Custom Validator', () => {
        it('should reject when custom validator returns false', () => {
            const isEven = (value: number) => value % 2 === 0;
            const result = FormValidator.validate(3, [
                { type: 'custom', validator: isEven, message: 'Wert muss gerade sein' }
            ], 'Number');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Wert muss gerade sein');
        });

        it('should accept when custom validator returns true', () => {
            const isEven = (value: number) => value % 2 === 0;
            const result = FormValidator.validate(4, [
                { type: 'custom', validator: isEven }
            ], 'Number');

            expect(result.valid).toBe(true);
        });

        it('should use default message when custom validation fails without message', () => {
            const result = FormValidator.validate('test', [
                { type: 'custom', validator: () => false }
            ], 'Field');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Field ist ungültig');
        });

        it('should support complex validators', () => {
            const hasUniqueItems = (arr: number[]) => new Set(arr).size === arr.length;
            
            const result = FormValidator.validate([1, 2, 2], [
                { type: 'custom', validator: hasUniqueItems, message: 'Duplikate nicht erlaubt' }
            ], 'IDs');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Duplikate nicht erlaubt');
        });
    });

    describe('Multiple Rules on Single Field', () => {
        it('should validate required before minLength', () => {
            const rules: ValidationRule[] = [
                { type: 'required' },
                { type: 'minLength', value: 5 }
            ];
            const result = FormValidator.validate('', rules, 'Name');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Name ist erforderlich');
        });

        it('should validate minLength after required passes', () => {
            const rules: ValidationRule[] = [
                { type: 'required' },
                { type: 'minLength', value: 5 }
            ];
            const result = FormValidator.validate('abc', rules, 'Name');

            expect(result.valid).toBe(false);
            expect(result.error).toBe('Name muss mindestens 5 Zeichen lang sein');
        });

        it('should pass when all rules pass', () => {
            const rules: ValidationRule[] = [
                { type: 'required' },
                { type: 'minLength', value: 3 },
                { type: 'maxLength', value: 10 }
            ];
            const result = FormValidator.validate('Valid', rules, 'Name');

            expect(result.valid).toBe(true);
        });

        it('should stop at first failing rule', () => {
            const rules: ValidationRule[] = [
                { type: 'minLength', value: 10 },
                { type: 'maxLength', value: 5 }
            ];
            const result = FormValidator.validate('short', rules, 'Text');

            expect(result.valid).toBe(false);
            // Should fail on minLength first, never reach maxLength
            expect(result.error).toBe('Text muss mindestens 10 Zeichen lang sein');
        });
    });

    describe('Form-Wide Validation', () => {
        it('should validate entire form and return all errors', () => {
            const schema: FieldValidation[] = [
                { name: 'name', rules: [{ type: 'required' }], label: 'Name' },
                { name: 'email', rules: [{ type: 'required' }, { type: 'pattern', value: /@/ }], label: 'Email' },
                { name: 'age', rules: [{ type: 'custom', validator: (v) => v >= 18 }], label: 'Alter' },
            ];
            const formData = { name: '', email: 'invalid', age: 16 };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(false);
            expect(result.errors.name).toBe('Name ist erforderlich');
            expect(result.errors.email).toBe('Email hat ein ungültiges Format');
            expect(result.errors.age).toBe('Alter ist ungültig');
        });

        it('should return empty errors object when form is valid', () => {
            const schema: FieldValidation[] = [
                { name: 'name', rules: [{ type: 'required' }], label: 'Name' },
                { name: 'description', rules: [], label: 'Description' },
            ];
            const formData = { name: 'Test', description: '' };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(true);
            expect(result.errors).toEqual({});
        });

        it('should handle missing fields in form data', () => {
            const schema: FieldValidation[] = [
                { name: 'name', rules: [{ type: 'required' }], label: 'Name' },
                { name: 'missing', rules: [{ type: 'required' }], label: 'Missing Field' },
            ];
            const formData = { name: 'Test' };

            const result = FormValidator.validateForm(formData, schema);

            expect(result.valid).toBe(false);
            expect(result.errors.missing).toBe('Missing Field ist erforderlich');
        });
    });

    describe('Name Template Validation (via custom validators)', () => {
        // Test validators that might be used for name template validation

        it('should validate variable syntax with custom validator', () => {
            const validVariableSyntax = (name: string) => {
                // Simple check: no unclosed braces
                const openBraces = (name.match(/{/g) || []).length;
                const closeBraces = (name.match(/}/g) || []).length;
                return openBraces === closeBraces;
            };

            const validResult = FormValidator.validate('YG-{first.name.role.9}', [
                { type: 'custom', validator: validVariableSyntax, message: 'Ungültige Variablensyntax' }
            ]);
            expect(validResult.valid).toBe(true);

            const invalidResult = FormValidator.validate('YG-{first.name', [
                { type: 'custom', validator: validVariableSyntax, message: 'Ungültige Variablensyntax' }
            ]);
            expect(invalidResult.valid).toBe(false);
            expect(invalidResult.error).toBe('Ungültige Variablensyntax');
        });

        it('should validate no empty variables with custom validator', () => {
            const noEmptyVariables = (name: string) => !/{}/g.test(name);

            const validResult = FormValidator.validate('YG-{leader}', [
                { type: 'custom', validator: noEmptyVariables }
            ]);
            expect(validResult.valid).toBe(true);

            const invalidResult = FormValidator.validate('YG-{}', [
                { type: 'custom', validator: noEmptyVariables, message: 'Leere Variablen nicht erlaubt' }
            ]);
            expect(invalidResult.valid).toBe(false);
        });
    });
});

describe('ValidationUI', () => {
    let container: HTMLDivElement;
    let field: HTMLInputElement;

    beforeEach(() => {
        container = document.createElement('div');
        field = document.createElement('input');
        field.type = 'text';
        field.name = 'testField';
        field.id = 'testField';
        container.appendChild(field);
        document.body.appendChild(container);
    });

    afterEach(() => {
        document.body.removeChild(container);
    });

    describe('showError', () => {
        it('should add error class to field', () => {
            ValidationUI.showError(field, 'Test error');

            expect(field.classList.contains('form-field-error')).toBe(true);
        });

        it('should set aria-invalid attribute', () => {
            ValidationUI.showError(field, 'Test error');

            expect(field.getAttribute('aria-invalid')).toBe('true');
        });

        it('should create error message element', () => {
            ValidationUI.showError(field, 'Test error');

            const errorEl = container.querySelector('.field-error');
            expect(errorEl).not.toBeNull();
            expect(errorEl?.textContent).toBe('Test error');
        });

        it('should set role=alert on error message', () => {
            ValidationUI.showError(field, 'Test error');

            const errorEl = container.querySelector('.field-error');
            expect(errorEl?.getAttribute('role')).toBe('alert');
        });

        it('should link field to error via aria-describedby', () => {
            ValidationUI.showError(field, 'Test error');

            const errorEl = container.querySelector('.field-error');
            expect(field.getAttribute('aria-describedby')).toBe(errorEl?.id);
        });

        it('should clear previous validation before showing error', () => {
            field.classList.add('form-field-success');
            
            ValidationUI.showError(field, 'Test error');

            expect(field.classList.contains('form-field-success')).toBe(false);
            expect(field.classList.contains('form-field-error')).toBe(true);
        });
    });

    describe('showSuccess', () => {
        it('should add success class to field', () => {
            ValidationUI.showSuccess(field);

            expect(field.classList.contains('form-field-success')).toBe(true);
        });

        it('should set aria-invalid to false', () => {
            ValidationUI.showSuccess(field);

            expect(field.getAttribute('aria-invalid')).toBe('false');
        });

        it('should clear previous error', () => {
            ValidationUI.showError(field, 'Previous error');
            ValidationUI.showSuccess(field);

            expect(field.classList.contains('form-field-error')).toBe(false);
            expect(container.querySelector('.field-error')).toBeNull();
        });
    });

    describe('clearValidation', () => {
        it('should remove error class', () => {
            field.classList.add('form-field-error');
            
            ValidationUI.clearValidation(field);

            expect(field.classList.contains('form-field-error')).toBe(false);
        });

        it('should remove success class', () => {
            field.classList.add('form-field-success');
            
            ValidationUI.clearValidation(field);

            expect(field.classList.contains('form-field-success')).toBe(false);
        });

        it('should remove aria-invalid attribute', () => {
            field.setAttribute('aria-invalid', 'true');
            
            ValidationUI.clearValidation(field);

            expect(field.hasAttribute('aria-invalid')).toBe(false);
        });

        it('should remove error message element', () => {
            ValidationUI.showError(field, 'Test error');
            
            ValidationUI.clearValidation(field);

            expect(container.querySelector('.field-error')).toBeNull();
        });
    });

    describe('showFormErrors', () => {
        it('should show errors for multiple fields', () => {
            const field2 = document.createElement('input');
            field2.name = 'field2';
            field2.id = 'field2';
            container.appendChild(field2);

            ValidationUI.showFormErrors({
                testField: 'Error 1',
                field2: 'Error 2'
            });

            expect(field.classList.contains('form-field-error')).toBe(true);
            expect(field2.classList.contains('form-field-error')).toBe(true);
        });

        it('should skip fields that do not exist in DOM', () => {
            // Should not throw
            expect(() => {
                ValidationUI.showFormErrors({
                    nonExistent: 'Error'
                });
            }).not.toThrow();
        });
    });

    describe('clearFormValidation', () => {
        it('should clear all validation states in form', () => {
            const form = document.createElement('form');
            const field1 = document.createElement('input');
            const field2 = document.createElement('input');
            field1.classList.add('form-field-error');
            field2.classList.add('form-field-success');
            form.appendChild(field1);
            form.appendChild(field2);
            container.appendChild(form);

            ValidationUI.clearFormValidation(form);

            expect(field1.classList.contains('form-field-error')).toBe(false);
            expect(field2.classList.contains('form-field-success')).toBe(false);
        });
    });
});
