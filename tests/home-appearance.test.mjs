import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server, HomeStage, HomeAppearanceSettings, normalizeAssistant, breathingStyle
const image = 'data:image/png;base64,character'
const background = 'data:image/png;base64,wallpaper'
const preferences = { homeBackground: 'custom', backgroundImage: background }

before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  HomeStage = (await server.ssrLoadModule('/src/HomeStage.jsx')).default
  HomeAppearanceSettings = (await server.ssrLoadModule('/src/HomeAppearanceSettings.jsx')).default
  normalizeAssistant = (await server.ssrLoadModule('/src/assistantConfig.js')).normalizeAssistant
  breathingStyle = (await server.ssrLoadModule('/src/breathing.js')).breathingStyle
})

after(async () => { await server?.close() })

function renderStage(assistant, preview = false) {
  return renderToStaticMarkup(React.createElement(HomeStage, {
    assistant, preferences, projects: [], syncStatus: '', preview,
  }))
}

test('existing assistant keeps image, name, dialogue and defaults to visible', () => {
  const saved = { image, name: '光光', customLines: ['原台詞'], activeProjectId: 'project-1' }
  const assistant = normalizeAssistant(saved)
  assert.equal(assistant.characterVisible, true)
  for (const [key, value] of Object.entries(saved)) assert.deepEqual(assistant[key], value)
  assert.equal(assistant.breathingAmplitude, 7.5)
  assert.equal(assistant.breathingDuration, 5)
})

test('home and preview render independent background and animated character', () => {
  const assistant = normalizeAssistant({ image })
  for (const preview of [false, true]) {
    const html = renderStage(assistant, preview)
    assert.ok(html.includes(background))
    assert.ok(html.includes(image))
    assert.match(html, /--breath-y:1.075/)
    assert.match(html, /--breath-duration:5s/)
  }
})

test('hiding character does not remove image, background, dialogue or navigation', () => {
  const assistant = normalizeAssistant({ image, characterVisible: false, customLines: ['保留台詞'] })
  assert.equal(assistant.image, image)
  for (const preview of [false, true]) {
    const html = renderStage(assistant, preview)
    assert.ok(html.includes(background))
    assert.ok(!html.includes('hero-image'))
    assert.ok(!html.includes('hero-placeholder'))
    assert.ok(html.includes('保留台詞'))
    if (!preview) assert.ok(html.includes('edge-handle'))
  }
  assert.ok(renderStage(normalizeAssistant({ ...assistant, characterVisible: true })).includes(image))
})

test('breathing settings retain custom values, stop animation and respect defaults', () => {
  const assistant = normalizeAssistant({ image, breathingEnabled: false, breathingAmplitude: 4, breathingDuration: 6 })
  assert.equal(assistant.breathingAmplitude, 4)
  assert.equal(assistant.breathingDuration, 6)
  assert.equal(breathingStyle(assistant)['--breath-play'], 'paused')
  assert.equal(breathingStyle(assistant)['--breath-y'], 1)
})

test('appearance panel includes all controls and composite preview', () => {
  const html = renderToStaticMarkup(React.createElement(HomeAppearanceSettings, {
    assistant: normalizeAssistant({ image }), preferences, projects: [],
  }))
  for (const label of ['首頁合成預覽', '背景圖片', '人物圖片', '顯示人物', '呼吸幅度', '呼吸週期', '儲存呼吸設定']) {
    assert.ok(html.includes(label), label)
  }
  assert.match(html, /role="switch" aria-checked="true" aria-label="顯示人物"/)
  assert.ok(html.includes('appearance-preview'))
})

test('settings categories and appearance controls carry recognizable icons', async () => {
  const iconPattern = name => new RegExp('data-setting-icon="' + name + '" aria-hidden="true"')
  const home = renderToStaticMarkup(React.createElement(HomeAppearanceSettings, {
    assistant: normalizeAssistant({ image }), preferences, projects: [],
  }))
  for (const name of ['appearance', 'preview', 'background', 'character', 'visible', 'animation', 'breathing', 'amplitude', 'duration', 'cream', 'paper', 'night', 'clean', 'save']) {
    assert.match(home, iconPattern(name))
  }
  const AssistantSettings = (await server.ssrLoadModule('/src/AssistantSettings.jsx')).default
  const assistant = renderToStaticMarkup(React.createElement(AssistantSettings, {
    assistant: normalizeAssistant({ image }), projects: [],
  }))
  for (const name of ['assistant', 'name', 'project', 'dialogue', 'lines', 'save']) {
    assert.match(assistant, iconPattern(name))
  }
  const { readFile } = await import('node:fs/promises')
  for (const [file, icons] of [
    ['Settings.jsx', ['display', 'dark', 'phone', 'navigation', 'shortcuts']],
    ['CloudSettings.jsx', ['cloud', 'mail', 'password']],
    ['PwaInstall.jsx', ['pwa', 'version', 'online', 'storage']],
    ['ActivityLogSettings.jsx', ['logs']],
  ]) {
    const source = await readFile(new URL('../src/' + file, import.meta.url), 'utf8')
    for (const icon of icons) assert.ok(source.includes('icon="' + icon + '"'), file + ':' + icon)
  }
})

test('home shortcut rails share the settings icons and keep all navigation choices', async () => {
  const { default: Rail, HomeRailHandle } = await server.ssrLoadModule('/src/HomeShortcutRail.jsx')
  const { SHORTCUT_OPTIONS, RIGHT_ACTIONS } = await server.ssrLoadModule('/src/navigation.js')
  for (const [items, side] of [[SHORTCUT_OPTIONS, 'left'], [RIGHT_ACTIONS, 'right']]) {
    const html = renderToStaticMarkup(React.createElement(Rail, { items, side, onOpenPage() {} }))
    assert.equal((html.match(/setting-icon-rail/g) || []).length, items.length)
    for (const item of items) {
      assert.ok(html.includes('data-setting-icon="' + item.id + '"'))
      assert.ok(html.includes(item.label))
    }
    assert.ok(!html.includes('class="rail-icon"'))
  }
  for (const side of ['left', 'right']) {
    for (const open of [true, false]) {
      const html = renderToStaticMarkup(React.createElement(HomeRailHandle, { side, open }))
      assert.ok(html.includes('aria-expanded="' + open + '"'))
      assert.ok(html.includes(open ? '收合' : '展開'))
      assert.ok(html.includes('lucide-chevron-' + ((side === 'left') === open ? 'left' : 'right')))
    }
  }
  const preview = renderStage(normalizeAssistant({ image }), true)
  assert.ok(!preview.includes('edge-handle'))
})

test('settings accordions all start collapsed, including on re-entry', async () => {
  const { readFile } = await import('node:fs/promises')
  let count = 0
  for (const file of ['Settings.jsx', 'HomeAppearanceSettings.jsx', 'AssistantSettings.jsx', 'PwaInstall.jsx', 'CloudSettings.jsx', 'ActivityLogSettings.jsx']) {
    const source = await readFile(new URL('../src/' + file, import.meta.url), 'utf8')
    for (const tag of source.match(/<details\b[^>]*>/g) || []) {
      assert.doesNotMatch(tag, /\sopen(?:\s|=|>)/, file)
      count++
    }
  }
  assert.equal(count, 8)
  const render = () => renderToStaticMarkup(React.createElement(HomeAppearanceSettings, {
    assistant: normalizeAssistant({ image }), preferences, projects: [],
  }))
  for (const html of [render(), render()]) {
    assert.match(html, /<details class="settings-card setting-accordion">/)
    assert.doesNotMatch(html, /<details\b[^>]*\sopen(?:\s|=|>)/)
    assert.ok(html.includes('首頁合成預覽'))
  }
})
