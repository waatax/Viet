import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import React from 'react';
import renderer from 'react-test-renderer';
import {MODULE_IDS,SPECIAL_TABS} from '../src/config/navigation.js';
import {toneOf, removeTones} from '../src/services/flashcardScheduler.js';

const bank=JSON.parse(readFileSync('src/data/recallBank.json'));
assert.deepEqual(Object.keys(bank).sort(),[...MODULE_IDS,...SPECIAL_TABS].sort());
const unique=new Set();
for(const row of Object.values(bank).flat()){
  assert.ok(row.zh.trim() && row.why.trim());
  assert.match(row.word.normalize('NFD'),/[aeiouy]/i);
  assert.equal(toneOf(removeTones(row.word)),'ngang');
  const line=row.left+row.word+row.right;
  assert.ok(!unique.has(line));
  unique.add(line);
}
await build({entryPoints:['src/components/RecallLab.jsx'],outfile:'scripts/cache/recall-test.mjs',
  platform:'node',format:'esm',bundle:true,packages:'external',loader:{'.css':'empty'},
  plugins:[{name:'silent',setup(b){
    b.onResolve({filter:/services\/audioEngine$/},()=>({path:'audio',namespace:'mock'}));
    b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export const audioEngine={speak(){}}'}));
  }}]});
const {default:Lab,explain}=await import('./cache/recall-test.mjs');
assert.match(explain('ma','má',true),/銳聲/);
assert.match(explain('tu','tư',true),/字母/);
const {act,create}=renderer;
const tree=create(React.createElement(Lab,{unit:'alphabet'}));
const find=t=>tree.root.findByType(t);
await act(async()=>{find('details').props.onToggle({currentTarget:{open:true}});await new Promise(r=>setImmediate(r));});
const click=label=>act(()=>{tree.root.findAllByType('button').find(b=>b.children.join('').includes(label)).props.onClick();});
click('平聲');
assert.match(JSON.stringify(tree.toJSON()),/問聲/);
click('再試一次');
act(()=>find('select').props.onChange({target:{value:'spell'}}));
act(()=>find('input').props.onChange({target:{value:'THỬ'.normalize('NFD')}}));
act(()=>find('form').props.onSubmit({preventDefault(){}}));
click('看成果');
assert.match(JSON.stringify(tree.toJSON()),/剛才卡住/);
tree.unmount();
console.log('PASS',unique.size,'distinct prompts, navigation coverage, explanations, retry and Unicode spelling');
