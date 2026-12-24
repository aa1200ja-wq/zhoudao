import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
const views = {}
before(async () => {
  server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  for (const name of ['Todo', 'Projects', 'ProjectModal', 'PromptLibrary', 'GlobalSearch', 'Portfolio', 'GalleryViewer']) {
    const module = await server.ssrLoadModule('/src/' + name + '.jsx')
    views[name] = module.default || module[name]
  }
})
after(async () => { await server?.close() })
const render = (name, props) => renderToStaticMarkup(React.createElement(views[name], props))
const date = new Date()
const today = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
const project = { id: 'p', name: '原專案', current: '現況資料', next: '下一步資料', progress: 45, draft: '原草稿', status: '進行中' }
const gallery = { id: 'g', title: '原圖庫', folder: '真人', image: 'data:image/png;base64,test', content: '原提示詞', tags: ['人物'], verified: true }

test('todo status cards use actual daily counts and preserve task text and actions', () => {
  const html = render('Todo', { items: [
    { id: '1', text: '原待辦', pinned: true },
    { id: '2', text: '另一待辦' },
    { id: '3', text: '完成項目', completedDate: today },
    { id: '4', text: '略過項目', skippedDate: today },
  ] })
  assert.deepEqual([...html.matchAll(/visual-tab-top">.*?<strong>(\d+)<\/strong>/g)].map(m => m[1]), ['2','1','1'])
  assert.ok(html.includes('原待辦'))
  assert.ok(html.includes('置頂'))
  assert.ok(html.includes('標記今天完成'))
  assert.ok(html.includes('更多操作'))
  assert.ok(!html.includes('完成項目'))
})

test('projects show grouped compact catalog with status and current', () => {
  const html = render('Projects', { projects: [project, { ...project, id: 'a', archived: true }] })
  for (const value of ['原專案', '現況資料', '專案目錄', '未分類', '新增專案', '進行中', '已完成']) assert.ok(html.includes(value), value)
  assert.ok(!html.includes('下一步資料'))
  assert.equal((html.match(/catalog-project-row/g) || []).length, 1)
})

test('project detail keeps the original content accessible in color-coded accordions', () => {
  const html = render('ProjectModal', { project: { ...project, flowText: '原流程', architectureText: '原架構', changelogText: '原紀錄' } })
  for (const value of ['原專案', '現況資料', '下一步資料', '原草稿', '原流程', '原架構', '原紀錄', '編輯專案資料', '標記完成並封存']) assert.ok(html.includes(value), value)
  assert.match(html, /<progress[^>]*value="45"/);
  for (const name of ['project','today','next','draft','flow','details']) assert.ok(html.includes('data-setting-icon="' + name + '"'))
})

test('gallery shows filters separately, existing thumbnail and detail content', () => {
  const html = render('PromptLibrary', { items: [gallery], folders: ['真人','自訂'] })
  for (const value of ['圖庫篩選', '資料夾', '自訂', '原圖庫', '已驗證', gallery.image, '#人物']) assert.ok(html.includes(value), value)
  const detail = render('GalleryViewer', { item: gallery, folders: ['真人'] })
  for (const value of ['原提示詞', '複製 Prompt', '編輯', '收藏', gallery.image]) assert.ok(detail.includes(value), value)
})

test('search starts with real category counts and no forced keyboard focus', () => {
  const html = render('GlobalSearch', { projects: [project], inbox: [{text: '原待辦'}], library: [gallery,gallery] })
  for (const icon of ['project','todo','prompt']) assert.ok(html.includes('data-setting-icon="' + icon + '"'))
  assert.ok(html.includes('2 筆'))
  assert.ok(!html.includes('autoFocus'))
})

test('portfolio preserves thumbnail, title, URL and edit/delete actions', () => {
  const html = render('Portfolio', { items: [{ id: 'o', title: '原作品', url: 'https://example.com/demo', image: gallery.image }] })
  for (const value of ['原作品', 'https://example.com/demo', 'example.com', '編輯', '刪除', gallery.image, '1 件作品']) assert.ok(html.includes(value), value)
})

test('operations detail displays public observations, dates and follower change, not legacy insights', async () => {
  const { AccountDetail } = await server.ssrLoadModule('/src/Operations.jsx')
  const { accountStatus, publicTracking } = await server.ssrLoadModule('/src/operationsModel.js')
  const account = { id: 'ops', name: '公開帳號', platform: 'Instagram', handle: 'demo', startDate: '2026-12-23' }
  const records = [
    { key: 'ops-day:ops:2026-12-24', accountId: 'ops', date: '2026-12-24', status: 'published', views: 987654, publicSnapshot: { posts: 6, reels: 2, followers: 120, comments: 7, reelViews: 24, todayPosts: 1, todayReels: 0, latestPostDate: '2026-12-24', contentScope: '公開內容', commentsScope: '最近 3 則', viewsScope: '最近 2 則 Reels' } },
    { key: 'ops-day:ops:2026-12-23', accountId: 'ops', date: '2026-12-23', status: 'published', publicSnapshot: { followers: 115 } },
  ]
  const status = accountStatus(account, records, '2026-12-24')
  const html = renderToStaticMarkup(React.createElement(AccountDetail, { account, status, tracking: publicTracking(status.history, '2026-12-24'), today: '2026-12-24' }))
  for (const value of ['公開帳號', '公開貼文', '公開 Reels', '粉絲增減', '+5', '公開留言數', '最近 3 則', '最近公開發布：2026-12-24', 'https://www.instagram.com/demo', 'Reels 累計觀看']) assert.ok(html.includes(value), value)
  assert.ok(!html.includes('987654'))
})
