import assert from 'node:assert/strict';
import {adapters} from '../platforms/index.mjs';
import {prepare,publishPrepared,platforms} from './sync.mjs';
const keys=Object.keys(platforms);
assert.equal(keys.length,34);
for(const k of keys){
  const a=adapters[k];
  assert.equal(k,a.key);
  assert.equal(new URL(a.url).protocol,'https:');
  assert(a.editor && a.ready.test(a.url) && a.name);
  for(const method of ['fillTitle','publish']) assert.equal(typeof a[method],'function');
}
await assert.rejects(prepare({platforms:[]}),/请选择|请明确/);
await assert.rejects(prepare({platforms:['bad-key']}),/请明确/);
await assert.rejects(publishPrepared({platforms:['toutiao'],confirmed:true,title:'示例'}),/确认/);
console.log('通过。34 个目标模块可加载，空名单、未知平台和无试填记录的提交已拦截。未连接网站。');
