import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import manifest from '../component/component.json' with {type:'json'}
import page from '../component/views/tasks.json' with {type:'json'}
import widget from '../component/widgets/due.json' with {type:'json'}
import samples from './fixtures/contracts-chat.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}

const [list, empty, completed] = samples
const [summary] = page.chat
const table = page.layout.find(node => node.type === 'table')

test('Only the Tasks list contributes rows, using four localized columns', () => {
  assert.deepEqual(page.chat, [{
    mode:'summary', connector:list.connector, operation:list.operation, layout:'list',
    fields:['items.title', 'items.due', 'items.priority', 'items.status'], action:'edit'
  }])
  assert.equal(widget.chat, undefined)
  assert.equal(table.columns.due.format, 'date')
  assert.deepEqual(empty.output.items, [])
  for (const locale of [en, zh]) {
    const label = key => locale[key.slice('@l10n:'.length)]
    assert.ok(label(page.title) && label(page.emptyState) && label(page.errorState))
    for (const field of summary.fields) assert.ok(label(table.columns[field.split('.')[1]].label))
  }
})

test('The edit action preserves the selected record even when titles match', () => {
  const action = page.actions.find(a => a.id === summary.action)
  assert.equal(action.operation, completed.operation)
  assert.ok(table.children.some(node => node.action === action.id && node.type === 'button'))
  const source = page.dataSources.find(s => s.id === table.source)
  assert.equal(source.operation, summary.operation)
  const row = list.output.items[1]
  const fields = table.children.filter(node => node.initialField)
  const values = new Map([
    ['$data.' + source.id + '.revision', list.output.revision],
    ['$row.id', row.id], ['$row.version', row.version],
    ...fields.map(node => ['$state.' + node.id, row[node.initialField]])
  ])
  const status = fields.find(node => node.initialField === 'status')
  assert.deepEqual(status.options, ['open','done'])
  assert.equal(values.get('$state.' + status.id), 'open')
  values.set('$state.' + status.id, 'done')
  assert.equal(action.input.records.length, 1)
  const record = Object.fromEntries(Object.entries(action.input.records[0]).map(([key,ref]) => [key,values.get(ref)]))
  assert.deepEqual(record, {...row, status:'done'})
  assert.deepEqual({revision:values.get(action.input.revision), records:[record]}, completed.input)
})

test('CLI recognizes the summary and rejects invalid Tasks packages', t => {
  const cli = process.env.AIDES_COMPONENT_CLI || '.aides-tools/cli/index.mts'
  const base = mkdtempSync(join(tmpdir(), 'tasks-contract-'))
  t.after(() => rmSync(base, {recursive:true, force:true}))
  const root = join(base, 'component')
  cpSync(new URL('../component', import.meta.url), root, {recursive:true})
  function inspect(ok) {
    const result = spawnSync(process.execPath, [cli, 'inspect', root, '--json'], {encoding:'utf8'})
    assert.equal(result.status, ok ? 0 : 1, result.stderr)
    return JSON.parse(ok ? result.stdout : result.stderr)
  }
  const result = inspect(true)
  assert.deepEqual(result.chatPages, ['views/tasks.json'])
  assert.equal(result.hostRequirements.chatSummary, 1)
  for (const [change,code] of [
    [{fields:['items.unexpected']}, 'chat'],
    [{action:'missing'}, 'dependency'],
    [{operation:'missing'}, 'dependency'],
    [{mode:'temporary'}, 'chat'],
    [{autoRun:true}, 'unknownField']
  ]) {
    writeFileSync(join(root, manifest.views[0].entry), JSON.stringify({...page, chat:[{...summary,...change}]}))
    const error = inspect(false)
    assert.match(error.field, /views\/tasks\.json.*chat/)
    assert.equal(error.code, code)
  }
  writeFileSync(join(root, manifest.views[0].entry), JSON.stringify(page))
  writeFileSync(join(root, 'component.json'), JSON.stringify({...manifest,minAidesVersion:'0.8.2'}))
  assert.equal(inspect(false).code, 'version')
})
