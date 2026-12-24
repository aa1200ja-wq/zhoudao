import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filteredProjects, groupProjects, catalogPatch, isProjectArchived, safeProjectUrl, projectLinks } from '../src/projectCatalog.js'
const items = [
  { id: 'a', name: '遊戲', category: '遊戲開發', status: '籌備中', manager: 'GPT', current: '草案' },
  { id: 'b', name: '網站', status: '進行中', current: '測試' },
  { id: 'c', name: '封存', category: '遊戲開發', archived: true },
  { id: 'd', name: '其他', category: '自訂群組', status: '暫停' },
]
test('catalog groups custom categories and preserves old uncategorized project', () => {
  assert.deepEqual(groupProjects(filteredProjects(items)).map(([name]) => name), ['遊戲開發','自訂群組','未分類'])
  assert.deepEqual(filteredProjects(items,'未封存','gpt').map(p => p.id), ['a'])
  assert.deepEqual(filteredProjects(items,'已完成').map(p => p.id), ['c'])
  assert.equal(isProjectArchived({status:'未完成'}), false)
})
test('catalog edits preserve previous payload, archived data and validated links', () => {
  const next = catalogPatch({ ...items[0], progress: 45, draft: '保留', links: [{ label:'GitHub',url:'https://github.com/test/test' }] })
  assert.equal(next.draft,'保留')
  assert.equal(next.progress,45)
  assert.equal(next.links[0].label,'GitHub')
  assert.equal(catalogPatch({id:'c',status:'進行中',archived:true}).archived,true)
  assert.equal(catalogPatch({id:'c',status:'進行中',archived:false}).archived,false)
  assert.throws(() => catalogPatch({links:[{label:'x',url:'javascript:alert(1)'}]}))
  assert.equal(safeProjectUrl('https://user:secret@example.com'),null)
  assert.deepEqual(projectLinks({links:[{url:'not a link'}]}),[])
})
