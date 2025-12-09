/**
 * Tests for FormStateTracker utility
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { FormStateTracker } from '../FormStateTracker';

describe('FormStateTracker', () => {
    let tracker: FormStateTracker;
    let form: HTMLFormElement;
    let container: HTMLElement;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);

        form = document.createElement('form');
        form.innerHTML = `
            <input type="text" name="name" value="Initial Name" />
            <input type="email" name="email" value="test@example.com" />
            <textarea name="description">Initial description</textarea>
            <input type="checkbox" name="active" checked />
            <select name="status">
                <option value="draft">Draft</option>
                <option value="active" selected>Active</option>
            </select>
        `;
        container.appendChild(form);

        tracker = new FormStateTracker();
    });

    afterEach(() => {
        tracker.untrack();
        document.body.removeChild(container);
    });

    describe('initialization', () => {
        it('should start with clean state', () => {
            tracker.track(form);
            expect(tracker.isDirty()).toBe(false);
        });

        it('should capture initial form values', () => {
            tracker.track(form);
            expect(tracker.hasChanges()).toBe(false);
        });
    });

    describe('dirty state tracking', () => {
        it('should detect when text input changes', () => {
            tracker.track(form);

            const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
            nameInput.value = 'Changed Name';
            nameInput.dispatchEvent(new Event('input', { bubbles: true }));

            expect(tracker.isDirty()).toBe(true);
        });

        it('should detect when checkbox changes', () => {
            tracker.track(form);

            const checkbox = form.querySelector('input[name="active"]') as HTMLInputElement;
            checkbox.checked = false;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));

            expect(tracker.isDirty()).toBe(true);
        });

        it('should detect when select changes', () => {
            tracker.track(form);

            const select = form.querySelector('select[name="status"]') as HTMLSelectElement;
            select.value = 'draft';
            select.dispatchEvent(new Event('change', { bubbles: true }));

            expect(tracker.isDirty()).toBe(true);
        });

        it('should detect when textarea changes', () => {
            tracker.track(form);

            const textarea = form.querySelector('textarea[name="description"]') as HTMLTextAreaElement;
            textarea.value = 'New description';
            textarea.dispatchEvent(new Event('input', { bubbles: true }));

            expect(tracker.isDirty()).toBe(true);
        });
    });

    describe('markClean', () => {
        it('should reset dirty state', () => {
            tracker.track(form);

            // Make a change
            const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
            nameInput.value = 'Changed Name';
            nameInput.dispatchEvent(new Event('input', { bubbles: true }));

            expect(tracker.isDirty()).toBe(true);

            // Mark as clean
            tracker.markClean();
            expect(tracker.isDirty()).toBe(false);
        });

        it('should recapture current values as initial', () => {
            tracker.track(form);

            const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
            nameInput.value = 'Changed Name';
            nameInput.dispatchEvent(new Event('input', { bubbles: true }));

            tracker.markClean();

            // No changes should be detected since we recaptured
            expect(tracker.hasChanges()).toBe(false);
        });

        it('should call onDirtyChange callback', () => {
            const onDirtyChange = vi.fn();
            tracker = new FormStateTracker({ onDirtyChange });
            tracker.track(form);

            tracker.markDirty();
            expect(onDirtyChange).toHaveBeenCalledWith(true);

            tracker.markClean();
            expect(onDirtyChange).toHaveBeenCalledWith(false);
        });
    });

    describe('markDirty', () => {
        it('should set dirty state', () => {
            tracker.track(form);
            tracker.markDirty();
            expect(tracker.isDirty()).toBe(true);
        });

        it('should only call callback once when called multiple times', () => {
            const onDirtyChange = vi.fn();
            tracker = new FormStateTracker({ onDirtyChange });
            tracker.track(form);

            tracker.markDirty();
            tracker.markDirty();
            tracker.markDirty();

            // Should only be called once
            expect(onDirtyChange).toHaveBeenCalledTimes(1);
        });
    });

    describe('hasChanges', () => {
        it('should return false when no changes made', () => {
            tracker.track(form);
            expect(tracker.hasChanges()).toBe(false);
        });

        it('should return true when text field changed', () => {
            tracker.track(form);

            const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
            nameInput.value = 'Different Name';

            expect(tracker.hasChanges()).toBe(true);
        });

        it('should return true when checkbox unchecked', () => {
            tracker.track(form);

            const checkbox = form.querySelector('input[name="active"]') as HTMLInputElement;
            checkbox.checked = false;

            expect(tracker.hasChanges()).toBe(true);
        });

        it('should return false after resetting to original value', () => {
            tracker.track(form);

            const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
            const originalValue = nameInput.value;
            
            nameInput.value = 'Different Name';
            expect(tracker.hasChanges()).toBe(true);

            nameInput.value = originalValue;
            expect(tracker.hasChanges()).toBe(false);
        });
    });

    describe('confirmLeave', () => {
        it('should return true when not dirty', () => {
            tracker.track(form);
            expect(tracker.confirmLeave()).toBe(true);
        });

        it('should show confirm dialog when dirty', () => {
            tracker.track(form);
            tracker.markDirty();

            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
            
            expect(tracker.confirmLeave()).toBe(true);
            expect(confirmSpy).toHaveBeenCalled();

            confirmSpy.mockRestore();
        });

        it('should use custom message when provided', () => {
            tracker.track(form);
            tracker.markDirty();

            const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
            
            tracker.confirmLeave('Custom message');
            expect(confirmSpy).toHaveBeenCalledWith('Custom message');

            confirmSpy.mockRestore();
        });
    });

    describe('untrack', () => {
        it('should clean up and reset state', () => {
            tracker.track(form);
            tracker.markDirty();

            tracker.untrack();

            expect(tracker.isDirty()).toBe(false);
        });

        it('should stop listening to form events', () => {
            tracker.track(form);
            tracker.untrack();

            const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement;
            nameInput.value = 'Changed';
            nameInput.dispatchEvent(new Event('input', { bubbles: true }));

            // Should not be dirty since we untracked
            expect(tracker.isDirty()).toBe(false);
        });
    });

    describe('beforeunload warning', () => {
        it('should not prevent unload when clean', () => {
            tracker.track(form);

            const event = new Event('beforeunload') as BeforeUnloadEvent;
            const preventDefaultSpy = vi.spyOn(event, 'preventDefault');
            
            window.dispatchEvent(event);
            
            expect(preventDefaultSpy).not.toHaveBeenCalled();
        });

        it('should prevent unload when dirty', () => {
            tracker.track(form);
            tracker.markDirty();

            const event = new Event('beforeunload') as BeforeUnloadEvent;
            const preventDefaultSpy = vi.spyOn(event, 'preventDefault');
            
            window.dispatchEvent(event);
            
            expect(preventDefaultSpy).toHaveBeenCalled();
        });
    });
});
