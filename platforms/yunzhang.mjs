import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'yunzhang', name: '云掌财经',
  url: 'https://mp.123.com.cn/article/',
  match: /mp\.123\.com\.cn\/article/,
  ready: /mp\.123\.com\.cn\/article/,
  editor: 'iframe#ueditor_0', editorKind: 'iframe',
  async fillTitle(page, title, h) { await h.typeIntoField(page, 'input[placeholder="请在这里输入标题"]', title); await sleep(500); },
  async postActions(page, title, h, extra = {}) {
    const summary=(extra&&extra.summary)||'';
    if(summary){
      const empty=await page.evaluate(()=>!((document.querySelector('textarea[placeholder^="选填"]')?.value)||'').trim());
      if(empty) await h.typeIntoField(page, 'textarea[placeholder^="选填"]', summary);
    }
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const bs=[...document.querySelectorAll('button')].filter(b=>(b.innerText||'').trim()==='发布' && b.getBoundingClientRect().width>0);
      if(!bs.length) return false; bs[bs.length-1].click(); return true;
    });
    if(!ok) throw new Error('未找到云掌财经「发布」按钮');
    await sleep(2800);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true }).catch(()=>false);
    await sleep(2000);
  },
};
