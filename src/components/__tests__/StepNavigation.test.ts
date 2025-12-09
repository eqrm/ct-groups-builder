/**
 * Tests for StepNavigation component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StepNavigation } from '../StepNavigation';

describe('StepNavigation', () => {
    let container: HTMLElement;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(() => {
        document.body.removeChild(container);
    });

    describe('render', () => {
        it('should render navigation with back and next buttons', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            expect(element.className).toBe('step-navigation');
            expect(element.querySelector('.step-nav-back')).toBeTruthy();
            expect(element.querySelector('.step-nav-next')).toBeTruthy();
        });

        it('should display current step indicator', () => {
            const nav = new StepNavigation({
                currentStep: 2,
                totalSteps: 4,
                canGoBack: true,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            const indicator = element.querySelector('.step-nav-indicator');
            expect(indicator?.textContent).toBe('Schritt 2 von 4');
        });

        it('should disable back button when canGoBack is false', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            const backBtn = element.querySelector('.step-nav-back') as HTMLButtonElement;
            expect(backBtn.disabled).toBe(true);
        });

        it('should disable next button when canGoNext is false', () => {
            const nav = new StepNavigation({
                currentStep: 2,
                totalSteps: 3,
                canGoBack: true,
                canGoNext: false,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            const nextBtn = element.querySelector('.step-nav-next') as HTMLButtonElement;
            expect(nextBtn.disabled).toBe(true);
        });

        it('should use custom labels when provided', () => {
            const nav = new StepNavigation({
                currentStep: 2,
                totalSteps: 2,
                canGoBack: true,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
                backLabel: 'Cancel',
                nextLabel: 'Submit Request',
            });

            const element = nav.render();
            container.appendChild(element);

            const backBtn = element.querySelector('.step-nav-back');
            const nextBtn = element.querySelector('.step-nav-next');
            
            expect(backBtn?.textContent).toContain('Cancel');
            expect(nextBtn?.textContent).toContain('Submit Request');
        });

        it('should show loading state on next button', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 2,
                canGoBack: true,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
                isLoading: true,
            });

            const element = nav.render();
            container.appendChild(element);

            const nextBtn = element.querySelector('.step-nav-next') as HTMLButtonElement;
            expect(nextBtn.disabled).toBe(true);
            expect(nextBtn.querySelector('.btn-spinner')).toBeTruthy();
        });
    });

    describe('button interactions', () => {
        it('should call onBack when back button is clicked', () => {
            const onBack = vi.fn();
            const nav = new StepNavigation({
                currentStep: 2,
                totalSteps: 3,
                canGoBack: true,
                canGoNext: true,
                onBack,
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            const backBtn = element.querySelector('.step-nav-back') as HTMLButtonElement;
            backBtn.click();

            expect(onBack).toHaveBeenCalledTimes(1);
        });

        it('should call onNext when next button is clicked', () => {
            const onNext = vi.fn();
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext,
            });

            const element = nav.render();
            container.appendChild(element);

            const nextBtn = element.querySelector('.step-nav-next') as HTMLButtonElement;
            nextBtn.click();

            expect(onNext).toHaveBeenCalledTimes(1);
        });

        it('should not call onBack when button is disabled', () => {
            const onBack = vi.fn();
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack,
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            const backBtn = element.querySelector('.step-nav-back') as HTMLButtonElement;
            backBtn.click();

            expect(onBack).not.toHaveBeenCalled();
        });

        it('should not call onNext when loading', () => {
            const onNext = vi.fn();
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext,
                isLoading: true,
            });

            const element = nav.render();
            container.appendChild(element);

            const nextBtn = element.querySelector('.step-nav-next') as HTMLButtonElement;
            nextBtn.click();

            expect(onNext).not.toHaveBeenCalled();
        });
    });

    describe('update', () => {
        it('should update navigation state', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            nav.update({ currentStep: 2, canGoBack: true });

            // Query from container since element is replaced
            const indicator = container.querySelector('.step-nav-indicator');
            const backBtn = container.querySelector('.step-nav-back') as HTMLButtonElement;

            expect(indicator?.textContent).toBe('Schritt 2 von 3');
            expect(backBtn.disabled).toBe(false);
        });

        it('should update loading state via setLoading', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 2,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            nav.setLoading(true);

            // Query from container since element is replaced
            const nextBtn = container.querySelector('.step-nav-next') as HTMLButtonElement;
            expect(nextBtn.disabled).toBe(true);
            expect(nextBtn.querySelector('.btn-spinner')).toBeTruthy();
        });
    });

    describe('accessibility', () => {
        it('should have proper ARIA attributes', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            expect(element.getAttribute('role')).toBe('navigation');
            expect(element.getAttribute('aria-label')).toBe('Wizard navigation');

            const indicator = element.querySelector('.step-nav-indicator');
            expect(indicator?.getAttribute('aria-live')).toBe('polite');
        });

        it('should have aria-label on buttons', () => {
            const nav = new StepNavigation({
                currentStep: 1,
                totalSteps: 3,
                canGoBack: false,
                canGoNext: true,
                onBack: vi.fn(),
                onNext: vi.fn(),
            });

            const element = nav.render();
            container.appendChild(element);

            const backBtn = element.querySelector('.step-nav-back');
            const nextBtn = element.querySelector('.step-nav-next');

            expect(backBtn?.getAttribute('aria-label')).toBe('Zurück');
            expect(nextBtn?.getAttribute('aria-label')).toBe('Weiter');
        });
    });
});
