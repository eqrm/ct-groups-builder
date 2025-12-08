/**
 * Vitest test setup file
 * Run before all tests
 */

// Setup window.location mock
const locationMock = {
    origin: 'https://test.church.tools',
};

Object.defineProperty(window, 'location', {
    value: locationMock,
    writable: true,
});
