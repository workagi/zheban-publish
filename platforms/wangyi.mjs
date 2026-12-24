import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'wangyi',
  name: '网易新闻（网易号）',
  url: 'https://mp.163.com/subscribe_v4/index.html#/article-publish',
  match: /mp\.163\.com\//,
  ready: /mp\.163\.com\/subscribe_v4/,
  editor: '.public-DraftEditor-content',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder*="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {

    await page.evaluate(() => {
      const root = document.querySelector('.cover-pic__cover');
      if (!root) return;
      const auto = root.querySelector('input[value="auto"]');
      if (auto && auto.checked) return;
      const lab = [...root.querySelectorAll('label')].find((l) => (l.innerText || '').replace(/\s+/g, ' ').trim() === '自动');
      if (lab) lab.click();
    });
    await sleep(800);
  },

  async publish(page, title, h) {
    for (let i = 0; i < 4; i++) {
      const clicked = await h.clickByTextExact(page, '发布', { regex: false });
      if (!clicked) break;
      await sleep(3500);
      const state = await page.evaluate(() => ({
        url: location.href,
        done: /#\/content-manage/.test(location.href) || /文章发布成功|提交成功/.test(document.body.innerText || ''),
      }));
      if (state.done) break;
    }
    await sleep(1200);
  },

};
