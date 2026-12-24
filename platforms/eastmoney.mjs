import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'eastmoney',
  name: '东方财富',
  url: 'https://mp.eastmoney.com/collect/pc_article/index.html#/',
  match: /mp\.eastmoney\.com\/collect\/pc_article|mycaifuhao\.eastmoney\.com\/public\/publish/,
  ready: /mp\.eastmoney\.com\/collect\/pc_article/,
  editor: '.ProseMirror.cfh_editor_area',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder^="标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发布', { regex: false });
    if (!ok) throw new Error('未找到东方财富「发布」按钮');
    await sleep(3500);

    await h.clickByTextExact(page, '确定', { regex: false }).catch(() => false);
    await sleep(1500);
  },
};
