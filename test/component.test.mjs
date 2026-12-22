import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import manifest from '../component/component.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import sample from './preview.json' with {type:'json'}

const load = path => readFileSync(new URL('../component/'+path,import.meta.url),'utf8')
const connector = JSON.parse(load(manifest.connectors[0].entry))
const view = JSON.parse(load(manifest.views[0].entry))
const mutation = name => view.actions.find(op=>op.id===name).input

test('Both locales cover the native page and its controls',()=>{
  assert.equal(view.presentationVersion,4)
  assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
  for (const [,key] of JSON.stringify(view).matchAll(/@l10n:([.a-zA-Z0-9_-]+)/g)) assert.ok(en[key] && zh[key])
})
test('Only user actions change records and preserve observed versions',()=>{
  assert.equal(mutation('edit').revision,'$data.rows.revision')
  assert.equal(mutation('edit').records[0].version,'$row.version')
  assert.equal(mutation('delete').version,'$row.version')
  for (const ref of view.dataSources) assert.deepEqual(connector.operations.find(op=>op.id===ref.operation).effects,['read'])
})
const script = name => Function(load('connector/scripts/'+name+'.js')+';return main')()
test('Due queue takes its day from the host and fails on a denied read',()=>{
  const main=script('due')
  const context={today:'2028-02-29'}
  const result=main({},{context,operations:{read(op,input){
    assert.equal(op,'list')
    assert.equal(input.where[0].value,context.today)
    assert.equal(input.where[0].op,'lte')
    assert.equal(input.limit,25)
    return sample.rows
  }}})
  assert.equal(result.items.length,1)
  assert.throws(()=>main({},{context,operations:{read(){throw Error('Denied')}}}),/Denied/)
})
test('Completion is reversible and done tasks leave the queue',()=>{
  const control=view.layout.at(-1).children.find(n=>n.initialField==='status')
  assert.deepEqual(control.options,['open','done'])
  script('due')({},{context:{today:'2028-02-29'},operations:{read:(_,args)=>assert.deepEqual(args.filter,{status:'open'})}})
})
