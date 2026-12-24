import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'iresearch',
  name: '艾瑞网',
  url: 'https://center.iresearch.cn/blogmdy/',
  match: /center\.iresearch\.cn\/blogmdy/,
  ready: /center\.iresearch\.cn\/blogmdy/,
  editor: 'iframe#ueditor_0',
  editorKind: 'iframe',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, '#Title', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button,a,input[type=submit],span')].find((b) => (b.innerText || b.value || '').replace(/\s+/g, ' ').trim() === '发布' && b.getBoundingClientRect().width > 0);
      if (!btn) return false;
      btn.scrollIntoView({ block: 'center' });
      btn.click();
      return true;
    });
    if (!ok) throw new Error('未找到艾瑞网「发布」按钮');
    await sleep(1600);

    await h.clickByTextExact(page, /确\s*定(关闭)?/.source, { regex: true });
    await sleep(1200);
  },

};
