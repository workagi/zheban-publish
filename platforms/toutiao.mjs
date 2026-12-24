import { sleep } from '../scripts/lib.mjs';

async function clickButton(page, regexSource, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await page.evaluate((re) => {
      const rx = new RegExp(re);
      const buttons = [...document.querySelectorAll('button')].filter((e) => rx.test((e.innerText || '').replace(/\s+/g, ' ').trim()));
      if (!buttons.length) return false;
      buttons[0].scrollIntoView({ block: 'center' });
      buttons[0].click();
      return true;
    }, regexSource);
    if (ok) return true;
    await sleep(300);
  }
  return false;
}

export default {
  key: 'toutiao',
  name: '今日头条',
  url: 'https://mp.toutiao.com/profile_v4/graphic/publish',
  match: /mp\.toutiao\.com\/profile_v4\/(graphic\/publish|graphic\/articles)/,
  ready: /mp\.toutiao\.com\/profile_v4\/graphic\/publish/,
  editor: 'div.ProseMirror',

  async fillTitle(page, title) {
    await page.click('css=textarea[placeholder*="请输入文章标题"]', { timeout: 5000 });
    await page.fill('css=textarea[placeholder*="请输入文章标题"]', title);
    await sleep(500);
  },

  async postActions(page) {

  },

  async publish(page) {
    if (!(await clickButton(page, '预览并发布'))) throw new Error('未找到「预览并发布」按钮');
    await sleep(2200);
    if (!(await clickButton(page, '确认发布'))) throw new Error('未找到「确认发布」按钮');
    await sleep(3200);
  },

};
