import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'weike', name: '维科网',
  url: 'https://mp.ofweek.com/article/publish.html',
  match: /mp\.ofweek\.com\/article\/publish/,
  ready: /mp\.ofweek\.com\/article\/publish/,
  editor: 'iframe#tinyEditor_ifr', editorKind: 'iframe',
  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder="5-50个字"]', title);
    await sleep(500);
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const els = [...document.querySelectorAll('button,span,a,div')].filter((e) => e.children.length === 0 && (e.innerText || '').replace(/\s+/g, ' ').trim() === '发布' && e.getBoundingClientRect().width > 0);
      if (!els.length) return false;
      els[els.length - 1].click();
      return true;
    });
    if (!ok) throw new Error('未找到维科网「发布」按钮');
    await sleep(1800);

    const modal = await page.evaluate(() => {
      const m = [...document.querySelectorAll('div')].filter((e) => e.offsetWidth > 200 && /无图封面生成/.test(e.innerText || '') && /封面样式选择/.test(e.innerText || '')).sort((a, b) => a.innerText.length - b.innerText.length)[0];
      if (!m) return false;
      const btns = [...m.querySelectorAll('button,span,div,a')].filter((e) => e.children.length === 0 && (e.innerText || '').trim() === '发布' && e.getBoundingClientRect().width > 0);
      if (!btns.length) return false;
      btns[btns.length - 1].click();
      return true;
    });
    if (modal) await sleep(3000);
    else await sleep(1500);
  },
};
