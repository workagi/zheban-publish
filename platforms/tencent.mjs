import { sleep, tencentPickFirstCover } from '../scripts/lib.mjs';

export default {
  key: 'tencent',
  name: '腾讯新闻创作服务平台',
  url: 'https://shizi.qq.com/creation/article',
  match: /shizi\.qq\.com\/(creation\/article|content\/article-manage)/,
  ready: /shizi\.qq\.com\/creation\/article/,
  editor: 'div.ProseMirror.ExEditor-basic',

  async fillTitle(page, title) {
    await page.click('css=.article-title_inputInner__CEPvj', { timeout: 5000 });
    await sleep(200);
    await page.keyboard.insertText(title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) { await tencentPickFirstCover(page); },
  async publish(page) {
    const clickPreview = await page.evaluate(() => {
      const el = [...document.querySelectorAll('button, span, div')].find((e) => e.children.length === 0 && /预览并发布/.test((e.textContent || '').trim()));
      if (!el) return false;
      el.scrollIntoView({ block: 'center' });
      el.click();
      return true;
    });
    if (!clickPreview) throw new Error('未找到腾讯「预览并发布」');
    await sleep(2500);
    const clickPublish = await page.evaluate(() => {
      const els = [...document.querySelectorAll('button, span, div')].filter((e) => e.children.length === 0 && /^发\s*布$/.test((e.textContent || '').replace(/\s+/g, ' ').trim()));
      if (!els.length) return false;
      els[0].scrollIntoView({ block: 'center' });
      els[0].click();
      return true;
    });
    if (!clickPublish) throw new Error('未找到腾讯「发布」');
    await sleep(3200);
  },

};
