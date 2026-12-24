import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'cyzone', name: '创业邦',
  url: 'https://www.cyzone.cn/contribute',
  match: /cyzone\.cn\/(contribute|member\/dashboard\/author)/,
  ready: /cyzone\.cn\/contribute/,
  editor: 'iframe#ueditor_0', editorKind: 'iframe',

  async beforeFill(page, title, h) {

    try {
      for (let i = 0; i < 20; i++) {
        const has = await page.evaluate(() => !!document.querySelector('.edui-for-pasteplain')).catch(() => false);
        if (has) break;
        await sleep(300);
      }
      await sleep(1200);
      const pos = await page.evaluate(() => {
        const el = document.querySelector('.edui-for-pasteplain');
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      });
      if (pos) {
        await page.mouse.click(pos.x, pos.y);
        await sleep(500);
      }
    } catch (e) {}
  },

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder="请输入"]', title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) {

    try {
      await page.evaluate(() => {
        const f = document.querySelector('iframe#ueditor_0');
        const b = f && f.contentDocument && f.contentDocument.body;
        if (!b) return;
        [...b.querySelectorAll('img')].forEach((img) => {
          const src = img.getAttribute('src') || '';
          if (/^\/upload\//.test(src)) img.setAttribute('src', 'https://image.cyzone.cn' + src);
        });
      });
    } catch (e) {}
    await sleep(600);
  },

  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const bs = [...document.querySelectorAll('button')].filter((b) => /^上传$/.test((b.innerText || '').trim()) && b.getBoundingClientRect().width > 0);
      if (!bs.length) return false;
      bs[bs.length - 1].click();
      return true;
    });
    if (!ok) throw new Error('未找到创业邦「上传」提交按钮');
    await sleep(3500);

  },
};
