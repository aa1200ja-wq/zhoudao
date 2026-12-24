import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const read = name => readFile(new URL('../src/' + name, import.meta.url), 'utf8')
const rule = (css, selector) => css.slice(css.indexOf(selector + ' {')).split('}')[0]

test('bottom navigation is a separate opaque row below independently scrolling content', async () => {
  const css = await read('styles/33-fixed-bottom-nav.css')
  const shell = rule(css, '.app-shell.inner-app')
  const page = rule(css, '.inner-app > .page')
  const nav = rule(css, '.inner-app > .inner-nav')
  assert.match(shell, /grid-template-rows: auto minmax\(0, 1fr\) auto/)
  assert.match(shell, /height: 100dvh/)
  assert.match(shell, /overflow: hidden/)
  assert.match(page, /grid-row: 2/)
  assert.match(page, /overflow-y: auto/)
  assert.match(page, /min-height: 0/)
  assert.match(nav, /grid-row: 3/)
  assert.match(nav, /position: relative/)
  assert.match(nav, /width: 100%/)
  assert.match(nav, /background: var\(--surface\)/)
  assert.match(nav, /safe-area-inset-bottom/)
  assert.match(nav, /border-radius: 0/)
  assert.match(nav, /box-shadow: none/)
  assert.match(nav, /backdrop-filter: none/)
})

test('old floating navigation container rules are removed and desktop preview uses same layout', async () => {
  for (const file of ['03-shared-pages', '05-responsive-nav', '18-mobile-typography', '23-project-nav-redesign', '24-project-type-nav-refine', '26-premium-inner-foundation']) {
    assert.doesNotMatch(await read('styles/' + file + '.css'), /\.inner-nav(?:\s+button[^{}]*)?\s*\{/)
  }
  const css = await read('styles/33-fixed-bottom-nav.css')
  assert.match(css, /\.app-shell\.preview-mobile\.inner-app\s*\{\s*height: 844px/)
  const app = await read('App.jsx')
  assert.ok(app.indexOf('<section className="page">') < app.indexOf('<InnerNav page='))
})

test('compact controls keep the gesture inset without additional bottom padding or a large active tile', async () => {
  const css = await read('styles/33-fixed-bottom-nav.css')
  const nav = rule(css, '.inner-app > .inner-nav')
  const button = rule(css, '.inner-app > .inner-nav button')
  const active = rule(css, '.inner-app > .inner-nav button.active')
  assert.match(nav, /padding: 1px 6px env\(safe-area-inset-bottom, 0px\)/)
  assert.match(button, /min-height: 44px/)
  assert.match(button, /background: transparent/)
  assert.doesNotMatch(active, /background:/)
  assert.match(active, /color: var\(--accent\)/)
})

test('five tabs render shared icons, user order and current-page indication', async () => {
  const server = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  try {
    const { default: InnerNav } = await server.ssrLoadModule('/src/InnerNav.jsx')
    const html = renderToStaticMarkup(React.createElement(InnerNav, {
      page: '下一步', items: ['專案', '下一步', '每日紀錄', '營運', '全域搜尋'],
    }))
    assert.equal((html.match(/<button /g) || []).length, 5)
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1)
    assert.deepEqual([...html.matchAll(/data-setting-icon="([^"]+)"/g)].map(m => m[1]),
      ['project', 'todo', 'journal', 'operations', 'search'])
    assert.deepEqual([...html.matchAll(/class="inner-nav-label">([^<]+)</g)].map(m => m[1]),
      ['專案', '下一步', '紀錄', '營運', '搜尋'])
  } finally {
    await server.close()
  }
})
