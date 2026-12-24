import { sleep, sohuPickFirstCover } from '../scripts/lib.mjs';

export default {
  key: 'sohu',
  name: '搜狐号',
  url: 'https://mp.sohu.com/mpfe/v4/contentManagement/news/addarticle?contentStatus=1',
  match: /mp\.sohu\.com\/mpfe\/v4\/contentManagement\/(news\/addarticle|first\/page)/,
  ready: /mp\.sohu\.com\/mpfe\/v4\/contentManagement\/news\/addarticle/,
  editor: '.ql-editor',

  async fillTitle(page, title) {
    await page.click('css=input[placeholder*="请输入标题"]', { timeout: 5000 });
    await page.fill('css=input[placeholder*="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) { await sohuPickFirstCover(page); },
  async publish(page) {
    const ok = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('li.publish-report-btn')].find((b) => (b.innerText || '').trim() === '发布');
      if (!btn) return false;
      btn.scrollIntoView({ block: 'center' });
      btn.click();
      return true;
    });
    if (!ok) throw new Error('未找到搜狐「发布」按钮');
    await sleep(3000);
  },

};
