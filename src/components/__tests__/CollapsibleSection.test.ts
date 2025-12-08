/**
 * Unit tests for CollapsibleSection component
 * 
 * Tests the collapsible section functionality including toggle behavior,
 * keyboard navigation, and accessibility features.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CollapsibleSection } from '../CollapsibleSection';

describe('CollapsibleSection', () => {
    let container: HTMLElement;
    let section: CollapsibleSection;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(() => {
        document.body.removeChild(container);
    });

    describe('Initialization', () => {
        it('should create a collapsible section with title', () => {
            const child = document.createElement('div');
            child.textContent = 'Content';

            section = new CollapsibleSection({
                title: 'Test Section',
                children: [child],
            });

            const element = section.render();
            container.appendChild(element);

            const titleElement = container.querySelector('.collapsible-title');
            expect(titleElement?.textContent).toBe('Test Section');
        });

        it('should default to closed state', () => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
            });

            const element = section.render();
            container.appendChild(element);

            expect((element as HTMLDetailsElement).open).toBe(false);
            expect(section.isOpen()).toBe(false);
        });

        it('should respect defaultOpen option', () => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
                defaultOpen: true,
            });

            const element = section.render();
            container.appendChild(element);

            expect((element as HTMLDetailsElement).open).toBe(true);
            expect(section.isOpen()).toBe(true);
        });

        it('should render children content', () => {
            const child1 = document.createElement('div');
            child1.textContent = 'Child 1';
            
            const child2 = document.createElement('div');
            child2.textContent = 'Child 2';

            section = new CollapsibleSection({
                title: 'Test Section',
                children: [child1, child2],
            });

            const element = section.render();
            container.appendChild(element);

            const content = element.querySelector('.collapsible-content');
            expect(content?.children.length).toBe(2);
            expect(content?.children[0].textContent).toBe('Child 1');
            expect(content?.children[1].textContent).toBe('Child 2');
        });
    });

    describe('Toggle Behavior', () => {
        beforeEach(() => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [document.createElement('div')],
            });

            const element = section.render();
            container.appendChild(element);
        });

        it('should toggle when toggle() called', () => {
            expect(section.isOpen()).toBe(false);

            section.toggle();
            expect(section.isOpen()).toBe(true);

            section.toggle();
            expect(section.isOpen()).toBe(false);
        });

        it('should open when open() called', () => {
            expect(section.isOpen()).toBe(false);

            section.open();
            expect(section.isOpen()).toBe(true);

            section.open();
            expect(section.isOpen()).toBe(true);
        });

        it('should close when close() called', () => {
            section.open();
            expect(section.isOpen()).toBe(true);

            section.close();
            expect(section.isOpen()).toBe(false);

            section.close();
            expect(section.isOpen()).toBe(false);
        });

        it('should set state with setOpen()', () => {
            section.setOpen(true);
            expect(section.isOpen()).toBe(true);

            section.setOpen(false);
            expect(section.isOpen()).toBe(false);
        });

        it('should update icon when toggled', async () => {
            const icon = container.querySelector('.toggle-icon');
            
            expect(icon?.textContent).toBe('▶');

            // Click summary to toggle (simulates user interaction)
            const summary = container.querySelector('summary');
            summary?.click();
            
            // Wait for toggle event
            await new Promise(resolve => setTimeout(resolve, 10));
            
            expect(icon?.textContent).toBe('▼');
        });

        it('should update aria-expanded when toggled', async () => {
            const summary = container.querySelector('summary');

            expect(summary?.getAttribute('aria-expanded')).toBe('false');

            // Click to toggle
            summary?.click();
            await new Promise(resolve => setTimeout(resolve, 10));
            
            expect(summary?.getAttribute('aria-expanded')).toBe('true');
        });
    });

    describe('Callback Events', () => {
        it('should call onToggle callback when toggled', async () => {
            const onToggleMock = vi.fn();

            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
                onToggle: onToggleMock,
            });

            const element = section.render();
            container.appendChild(element);

            // Click to toggle
            const summary = container.querySelector('summary');
            summary?.click();
            
            await new Promise(resolve => setTimeout(resolve, 10));
            expect(onToggleMock).toHaveBeenCalledWith(true);
        });

        it('should call onToggle when user clicks summary', () => {
            const onToggleMock = vi.fn();

            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
                onToggle: onToggleMock,
            });

            const element = section.render();
            container.appendChild(element);

            const summary = container.querySelector('summary');
            summary?.click();

            // Wait for event to propagate
            setTimeout(() => {
                expect(onToggleMock).toHaveBeenCalled();
            }, 10);
        });
    });

    describe('Keyboard Navigation', () => {
        beforeEach(() => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
            });

            const element = section.render();
            container.appendChild(element);
        });

        it('should toggle on Enter key', () => {
            const summary = container.querySelector('summary');
            const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });

            expect(section.isOpen()).toBe(false);

            summary?.dispatchEvent(enterEvent);
            expect(section.isOpen()).toBe(true);

            summary?.dispatchEvent(enterEvent);
            expect(section.isOpen()).toBe(false);
        });

        it('should toggle on Space key', () => {
            const summary = container.querySelector('summary');
            const spaceEvent = new KeyboardEvent('keydown', { key: ' ' });

            expect(section.isOpen()).toBe(false);

            summary?.dispatchEvent(spaceEvent);
            expect(section.isOpen()).toBe(true);

            summary?.dispatchEvent(spaceEvent);
            expect(section.isOpen()).toBe(false);
        });

        it('should not toggle on other keys', () => {
            const summary = container.querySelector('summary');
            const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' });

            expect(section.isOpen()).toBe(false);

            summary?.dispatchEvent(tabEvent);
            expect(section.isOpen()).toBe(false);
        });
    });

    describe('Accessibility', () => {
        beforeEach(() => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
            });

            const element = section.render();
            container.appendChild(element);
        });

        it('should have role="button" on summary', () => {
            const summary = container.querySelector('summary');
            expect(summary?.getAttribute('role')).toBe('button');
        });

        it('should have role="region" on content', () => {
            const content = container.querySelector('.collapsible-content');
            expect(content?.getAttribute('role')).toBe('region');
        });

        it('should have aria-hidden on icon', () => {
            const icon = container.querySelector('.toggle-icon');
            expect(icon?.getAttribute('aria-hidden')).toBe('true');
        });

        it('should maintain aria-expanded state', async () => {
            const summary = container.querySelector('summary');

            expect(summary?.getAttribute('aria-expanded')).toBe('false');

            // Click to toggle
            summary?.click();
            await new Promise(resolve => setTimeout(resolve, 10));
            
            expect(summary?.getAttribute('aria-expanded')).toBe('true');
        });
    });

    describe('Content Updates', () => {
        beforeEach(() => {
            const child = document.createElement('div');
            child.textContent = 'Original';

            section = new CollapsibleSection({
                title: 'Test Section',
                children: [child],
            });

            const element = section.render();
            container.appendChild(element);
        });

        it('should update children', () => {
            const newChild1 = document.createElement('div');
            newChild1.textContent = 'New 1';
            
            const newChild2 = document.createElement('div');
            newChild2.textContent = 'New 2';

            section.updateChildren([newChild1, newChild2]);

            const content = container.querySelector('.collapsible-content');
            expect(content?.children.length).toBe(2);
            expect(content?.children[0].textContent).toBe('New 1');
            expect(content?.children[1].textContent).toBe('New 2');
        });

        it('should clear children when empty array passed', () => {
            section.updateChildren([]);

            const content = container.querySelector('.collapsible-content');
            expect(content?.children.length).toBe(0);
        });

        it('should update title', () => {
            section.updateTitle('New Title');

            const titleElement = container.querySelector('.collapsible-title');
            expect(titleElement?.textContent).toBe('New Title');
        });
    });

    describe('Element Retrieval', () => {
        it('should return details element', () => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
            });

            const element = section.render();
            const retrieved = section.getElement();

            expect(retrieved).toBe(element);
            expect(retrieved?.tagName).toBe('DETAILS');
        });

        it('should return undefined before render', () => {
            section = new CollapsibleSection({
                title: 'Test Section',
                children: [],
            });

            const element = section.getElement();
            expect(element).toBeUndefined();
        });
    });

    describe('Multiple Sections', () => {
        it('should handle multiple independent sections', () => {
            const section1 = new CollapsibleSection({
                title: 'Section 1',
                children: [],
            });

            const section2 = new CollapsibleSection({
                title: 'Section 2',
                children: [],
                defaultOpen: true,
            });

            const element1 = section1.render();
            const element2 = section2.render();

            container.appendChild(element1);
            container.appendChild(element2);

            expect(section1.isOpen()).toBe(false);
            expect(section2.isOpen()).toBe(true);

            section1.toggle();
            expect(section1.isOpen()).toBe(true);
            expect(section2.isOpen()).toBe(true);

            section2.toggle();
            expect(section1.isOpen()).toBe(true);
            expect(section2.isOpen()).toBe(false);
        });
    });

    describe('Edge Cases', () => {
        it('should handle empty children array', () => {
            section = new CollapsibleSection({
                title: 'Empty Section',
                children: [],
            });

            const element = section.render();
            container.appendChild(element);

            const content = element.querySelector('.collapsible-content');
            expect(content?.children.length).toBe(0);
        });

        it('should handle operations before render', () => {
            section = new CollapsibleSection({
                title: 'Test',
                children: [],
            });

            // Should not throw errors
            expect(() => section.toggle()).not.toThrow();
            expect(() => section.open()).not.toThrow();
            expect(() => section.close()).not.toThrow();
            expect(() => section.setOpen(true)).not.toThrow();
            expect(() => section.updateChildren([])).not.toThrow();
            expect(() => section.updateTitle('New')).not.toThrow();

            expect(section.isOpen()).toBe(false);
        });

        it('should handle complex HTML children', () => {
            const complexChild = document.createElement('div');
            complexChild.innerHTML = '<h3>Title</h3><p>Content</p><button>Action</button>';

            section = new CollapsibleSection({
                title: 'Complex Section',
                children: [complexChild],
            });

            const element = section.render();
            container.appendChild(element);

            const content = element.querySelector('.collapsible-content');
            const h3 = content?.querySelector('h3');
            const p = content?.querySelector('p');
            const button = content?.querySelector('button');

            expect(h3?.textContent).toBe('Title');
            expect(p?.textContent).toBe('Content');
            expect(button?.textContent).toBe('Action');
        });
    });
});
