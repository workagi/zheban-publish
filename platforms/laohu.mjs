import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'laohu',
  name: '老虎社区',
  url: 'https://www.laohu8.com/post/write?source=NavigationBar',
  match: /laohu8\.com\/post\/write/,
  ready: /laohu8\.com\/post\/write/,
  editor: '.ProseMirror',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder^="标题长度建议"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发布', { regex: false });
    if (!ok) throw new Error('未找到老虎社区「发布」按钮');
    await sleep(2500);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
