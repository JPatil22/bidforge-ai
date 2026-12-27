// Runs after the build: puts the landing page's HTML into dist/index.html, so search engines
// and slow connections get the text without waiting for JavaScript.
import fs from 'node:fs';
import { render } from '../dist-ssr/prerender.js';

const PAGE = new URL('../dist/index.html', import.meta.url);
const EMPTY_ROOT = '<div id="root"></div>';

const page = fs.readFileSync(PAGE, 'utf8');
if (!page.includes(EMPTY_ROOT)) throw new Error('dist/index.html has no empty #root to fill');

const html = render();
if (!html.includes('<h1')) throw new Error('The landing page rendered without its main heading');
// vercel.json's security policy would block these in the browser. Use a class instead.
if (html.includes(' style="')) throw new Error('The landing page has a style attribute, which the site blocks');

fs.writeFileSync(PAGE, page.replace(EMPTY_ROOT, () => `<div id="root">${html}</div>`));
console.log(`Landing page HTML added to dist/index.html (${Math.round(html.length / 1024)} KB)`);
