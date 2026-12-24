import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'nancai', name: '南财号',
  url: 'https://mp.sfccn.com/user/publish.html#add',
  match: /mp\.sfccn\.com\/user\/publish/,
  ready: /mp\.sfccn\.com\/user\/publish/,
  editor: 'iframe.ke-edit-iframe', editorKind: 'iframe',
  async fillTitle(page, title, h) { await h.typeIntoField(page, 'input.form-control.title', title); await sleep(500); },
  async postActions(page, title, h, extra = {}) {
    const summary=(extra&&extra.summary)||'';
    if(summary){
      const empty=await page.evaluate(()=>!((document.querySelector('textarea[placeholder="请输入摘要"]')?.value)||'').trim());
      if(empty) await h.typeIntoField(page, 'textarea[placeholder="请输入摘要"]', summary);
    }
  },
  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '提交审核', { regex: false });
    if(!ok) throw new Error('未找到南财号「提交审核」按钮');
    await sleep(2800);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|提交审核)$/.source, { regex: true }).catch(()=>false);
    await sleep(2000);
  },
};
