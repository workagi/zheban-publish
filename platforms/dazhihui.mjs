import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'dazhihui', name: '大智慧',
  url: 'https://f.gw.com.cn/msg/publisharticle',
  match: /f\.gw\.com\.cn\/(msg\/publisharticle|circle)/,
  ready: /f\.gw\.com\.cn\/msg\/publisharticle/,
  editor: 'iframe.ke-edit-iframe', editorKind: 'iframe',
  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder="请输入标题"]', title);
    await sleep(500);
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const els = [...document.querySelectorAll('a,button,span')].filter((e) => (e.innerText || '').replace(/\s+/g, ' ').trim() === '发布' && e.getBoundingClientRect().width > 0);
      if (!els.length) return false;
      els[els.length - 1].click();
      return true;
    });
    if (!ok) throw new Error('未找到大智慧「发布」按钮');

    for (let t = 0; t < 8; t++) {
      await sleep(800);
      const cont = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button,a,span,div')].find((e) => (e.innerText || '').trim() === '继续发布' && e.getBoundingClientRect().width > 0);
        if (!b) return false;
        b.click();
        return true;
      });
      if (cont) { await sleep(2200); break; }
    }

    await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true }).catch(() => false);
    await sleep(2000);
  },
};
