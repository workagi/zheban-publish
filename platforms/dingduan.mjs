import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'dingduan', name: '顶端网',
  url: 'https://mp.topnews.cn/#/scriptWrite',
  match: /mp\.topnews\.cn/,
  ready: /mp\.topnews\.cn\/#\/scriptWrite/,
  editor: '.mce-content-body', editorKind: 'top',
  async fillTitle(page, title, h) { await h.typeIntoField(page, 'input[placeholder^="请输入标题"]', title); await sleep(500); },
  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '提交', { regex: false });
    if(!ok) throw new Error('未找到顶端网「提交」按钮');
    await sleep(2800);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|提交)$/.source, { regex: true }).catch(()=>false);
    await sleep(2000);
  },
};
