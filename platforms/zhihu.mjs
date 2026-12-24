import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'zhihu',
  name: '知乎',
  url: 'https://zhuanlan.zhihu.com/write',
  match: /zhuanlan\.zhihu\.com\/(write|p)/,
  ready: /zhuanlan\.zhihu\.com\/(write|p\/)/,
  editor: '.public-DraftEditor-content',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder^="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {

  },

  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const btns = [...document.querySelectorAll('button')].filter((b) => (b.innerText || '').replace(/\s+/g, ' ').trim() === '发布' && b.getBoundingClientRect().width > 0);
      if (!btns.length) return false;
      btns[0].scrollIntoView({ block: 'center' });
      btns[0].click();
      return true;
    });
    if (!ok) throw new Error('未找到知乎「发布」按钮');
    await sleep(2800);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
