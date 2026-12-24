import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'dayu', name: '大鱼号',
  url: 'https://mp.dayu.com/dashboard/article/write',
  match: /mp\.dayu\.com\/dashboard\/(article\/write|contents|draft)/,
  ready: /mp\.dayu\.com\/dashboard\/article\/write/,
  editor: 'iframe#ueditor_0', editorKind: 'iframe',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, '.article-write_box-title-input', title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) {

    try {
      await page.evaluate(() => {
        const d = document.querySelector('iframe#ueditor_0')?.contentDocument;
        if (d) {
          [...d.body.querySelectorAll('p')].forEach((p) => {
            if (!(p.innerText || '').replace(/\u200b/g, '').trim() && !p.querySelector('img')) p.remove();
          });
        }
        const close = document.querySelector('.edui-editor-toolbarmsg-close');
        if (close) close.click();
      });
    } catch (e) {}

    const cover = await page.evaluate(() => {
      const opts = [...document.querySelectorAll('.article-write-article-cover_normal-option')];
      const single = opts.find((e) => /单封面/.test(e.innerText || ''));
      if (!single) return { ok: false };
      if (single.querySelector('.w-radio_checked')) return { ok: true, already: true };
      single.scrollIntoView({ block: 'center' });
      const radio = single.querySelector('.w-radio') || single;
      const r = radio.getBoundingClientRect();
      return { ok: true, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (cover.ok && !cover.already) {
      await page.mouse.click(cover.x, cover.y);
      await sleep(800);
    }

    const setCover = await page.evaluate(() => {
      const el = document.querySelector('.article-write-article-cover_normal-item .article-write-article-cover-cover-item_set');
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (setCover) {
      await page.mouse.click(setCover.x, setCover.y);
      await sleep(1000);
      const imgPos = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll('img')].map((i) => ({ r: i.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 150 && r.width < 220 && r.height > 80 && r.height < 200 && r.y > 50 && r.y < 400 && r.x > 600 && r.x < 1000)
          .sort((a, b) => a.r.y - b.r.y || a.r.x - b.r.x);
        if (!imgs.length) return null;
        const r = imgs[0].r;
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      });
      if (imgPos) {
        await page.mouse.click(imgPos.x, imgPos.y);
        await sleep(500);
        const nextPos = await page.evaluate(() => {
          const b = [...document.querySelectorAll('button')].find((b) => (b.innerText || '').trim() === '下一步' && b.getBoundingClientRect().width > 0);
          if (!b) return null;
          const r = b.getBoundingClientRect();
          return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
        });
        if (nextPos) {
          await page.mouse.click(nextPos.x, nextPos.y);
          await sleep(1200);
          const savePos = await page.evaluate(() => {
            const bs = [...document.querySelectorAll('button')].filter((b) => (b.innerText || '').trim() === '保存' && b.getBoundingClientRect().width > 0)
              .map((b) => { const r = b.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; });
            return bs.find((s) => s.y < 700) || bs[0] || null;
          });
          if (savePos) {
            await page.mouse.click(savePos.x, savePos.y);
            await sleep(1600);
          }
        }
      }
    }

  },

  async publish(page, title, h) {
    const pos = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '发表' && x.getBoundingClientRect().width > 0);
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (!pos) throw new Error('未找到大鱼号「发表」按钮');
    await page.mouse.click(pos.x, pos.y);
    await sleep(1800);
    const confirmPos = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '确认发表' && x.getBoundingClientRect().width > 0);
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (confirmPos) {
      await page.mouse.click(confirmPos.x, confirmPos.y);
      await sleep(3500);
    }
  },
};
