import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'jiemian',
  name: '界面新闻',
  url: 'https://a.jiemian.com/index.php?m=writer&a=submission',
  match: /a\.jiemian\.com\/.*m=writer/,
  ready: /a\.jiemian\.com\/.*m=writer/,
  editor: 'iframe.cke_wysiwyg_frame',
  editorKind: 'iframe',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder="添加标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发送稿件', { regex: false });
    if (!ok) throw new Error('未找到界面新闻「发送稿件」');
    await sleep(2500);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发送)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
