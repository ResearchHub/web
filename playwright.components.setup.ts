/**
 * Playwright's runner compiles JSX in test files, and in everything they
 * import, to its own placeholder objects, which only its component-testing
 * mount understands. These tests render with `react-dom/server` instead, so
 * the placeholders are pointed back at React's JSX runtime.
 */
import { createRequire } from 'node:module';
import * as reactJsx from 'react/jsx-runtime';

const require = createRequire(__filename);
const playwrightJsx = require('playwright/jsx-runtime');
Object.assign(playwrightJsx, {
  jsx: reactJsx.jsx,
  jsxs: reactJsx.jsxs,
  Fragment: reactJsx.Fragment,
});
