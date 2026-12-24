import {adapters} from '../platforms/index.mjs';
import {openSource} from './source.mjs';
import * as h from './lib.mjs';

export const platforms = Object.fromEntries(Object.entries(adapters).map(([key,a])=>[key,a.name]));
const pending = new Map();
let busy = false;
function check(keys) {
  if (!Array.isArray(keys) || !keys.length || new Set(keys).size!==keys.length ||
      keys.some(k=>typeof k!=='string'||!Object.hasOwn(adapters,k))) throw Error('请明确选择平台，不能重复');
  if (busy) throw Error('请等待当前操作结束');
}
async function inspect(page,a) {
  const url = await page.url();
  if (new URL(url).origin!==new URL(a.url).origin || !a.ready.test(url)) throw Error('页面不匹配');
  return page.evaluate(({selector,frame})=>{
    const el=document.querySelector(selector);
    const root=frame?el?.contentDocument?.body:el;
    if (!root) throw Error('编辑器未加载');
    const text=(root.innerText||'').replace(/[\s\u200b]/g,'');
    const images=root.querySelectorAll('img').length;
    const titles=[...document.querySelectorAll('input[placeholder*="标题"],textarea[placeholder*="标题"],input.post-title')].map(e=>e.value.trim()).filter(Boolean);
    return {text,images,titles};
  },{selector:a.key==='douyin'?'#ego-douyin-body':a.editor,frame:a.editorKind==='iframe'});
}
export async function prepare({task,platforms:keys}) {
  check(keys);
  if(keys.some(k=>pending.has(k))) throw Error('已有待核对页面，请勿重复填稿');
  busy=true;
  try {
    const source=await openSource(task);
    const {title,images,plain,summary}=source;
    const keywords=h.extractKeywords(title,plain,3);
    const results=[];
    for(const key of keys){
      const a=adapters[key];
      let stage='打开新编辑页';
      try {
        const page=await task.newPage();
        await page.goto(a.url);
        await h.bringToFront(page);
        await h.sleep(1300);
        if(new URL(await page.url()).origin!==new URL(a.url).origin) throw Error();
        if(a.beforeFill) await a.beforeFill(page,title,h);
        if(!await h.waitForSelectorSoft(page,a.editor)) throw Error();
        stage='检查空白页与登录状态';
        const initial=await inspect(page,a);
        if(initial.text||initial.images||initial.titles.length) {
          results.push({key,status:'已有内容，跳过'});continue;
        }
        stage='复制原稿';
        await source.copy();
        const again=await inspect(page,a);
        if(again.text||again.images||again.titles.length) throw Error();
        stage='粘贴正文';
        if(a.pastePage) await a.pastePage(page,source.page,h);
        else if(a.editorKind==='iframe') await h.pasteIntoIframeEditor(page,a.editor);
        else await h.pasteIntoEditor(page,a.editor);
        const prefix=plain.replace(/[\s\u200b]/g,'').slice(0,16);
        if(!prefix || !(await inspect(page,a)).text.includes(prefix)) throw Error();
        stage='填写标题和配图';
        await a.fillTitle(page,title,h);
        if(a.postActions) await a.postActions(page,title,h,{summary,images,keywords});
        await h.sleep(800);
        const state=await inspect(page,a);
        if(!state.text.includes(prefix)||state.images!==images.length){
          results.push({key,status:'图文需人工检查，未加入提交队列',images:state.images});continue;
        }
        pending.set(key,{page,title,summary,url:await page.url(),snapshot:JSON.stringify(state)});
        results.push({key,status:'待核对',images:state.images,characters:state.text.length});
      } catch {results.push({key,status:stage+'未完成，请查看页面'});}
      finally {await h.cleanup();}
    }
    return results;
  } finally {busy=false;}
}
export async function publishPrepared({platforms:keys,confirmed=false,title,weiboShareText}){
  check(keys);
  if(confirmed!==true||!title||keys.some(k=>pending.get(k)?.title!==title)) throw Error('需要确认本批次、完整原题和待核对平台');
  busy=true;
  const results=[];
  try {
    for(const key of keys){
      const {page,url,snapshot,summary}=pending.get(key);
      const a=adapters[key];
      pending.delete(key);
      let status='页面或内容有变动，未提交';
      try{
        await h.bringToFront(page);
        if(await page.url()===url && JSON.stringify(await inspect(page,a))===snapshot){
          status='结果待核实，请勿重复提交';
          await a.publish(page,title,h,{summary,weiboShareText});
          status='已执行提交操作，请核对平台回执';
        }
      }catch{}
      results.push({key,status});
    }
    return results;
  } finally {busy=false;}
}
