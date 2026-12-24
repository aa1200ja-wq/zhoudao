import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'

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
  for (const file of ['03-shared-pages', '05-responsive-nav', '23-project-nav-redesign', '24-project-type-nav-refine', '26-premium-inner-foundation']) {
    assert.doesNotMatch(await read('styles/' + file + '.css'), /\.inner-nav\s*\{/)
  }
  const css = await read('styles/33-fixed-bottom-nav.css')
  assert.match(css, /\.app-shell\.preview-mobile\.inner-app\s*\{\s*height: 844px/)
  const app = await read('App.jsx')
  assert.ok(app.indexOf('<section className="page">') < app.indexOf('<InnerNav page='))
})
