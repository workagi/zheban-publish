import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'xueqiu',
  name: '雪球',
  url: 'https://mp.xueqiu.com/writeV2/',
  match: /mp\.xueqiu\.com\//,
  ready: /mp\.xueqiu\.com\/writeV2\//,
  editor: 'div.ProseMirror',

  async fillTitle(page, title) {
    await page.click('css=textarea[placeholder="请输入标题"]', { timeout: 5000 });
    await page.fill('css=textarea[placeholder="请输入标题"]', title);
    await sleep(500);
  },

  async publish(page) {
    const ok = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => (b.innerText || '').trim() === '发布');
      if (!btn) return false;
      btn.scrollIntoView({ block: 'center' });
      btn.click();
      return true;
    });
    if (!ok) throw new Error('未找到雪球「发布」');
    await sleep(3000);
  },

};
