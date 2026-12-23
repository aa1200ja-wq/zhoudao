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
