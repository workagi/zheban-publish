import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';
export default {
  key: 'shizhi', name: '市值风云',
  url: 'https://www.wogoo.com/czzx/create',
  match: /wogoo\.com\/czzx\/create/,
  ready: /wogoo\.com\/czzx\/create/,
  editor: 'iframe#textarea_ifr', editorKind: 'iframe',
  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder="请输入文章标题"]', title);
    await sleep(500);
  },
  async postActions(page, title, h, extra = {}) {
    const summary = (extra && extra.summary) || '';
    if (summary) {
      const empty = await page.evaluate(() => !((document.querySelector('textarea[placeholder="请输入文章摘要"]')?.value) || '').trim());
      if (empty) await h.typeIntoField(page, 'textarea[placeholder="请输入文章摘要"]', summary);
    }

    const urls = (extra.images || []).map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
    if (urls.length) {
      try {
        const { files } = await downloadImagesToTemp([urls[0]], 'sync-shizhi-cover');
        const pos = await page.evaluate(() => {
          const el = document.querySelector('.uploader-outer');
          if (!el) return null;
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
        });
        if (pos) {
          await page.mouse.click(pos.x, pos.y);
          await sleep(800);
          const marked = await page.evaluate(() => {
            const inps = [...document.querySelectorAll('input[type=file][accept*="image"]')];
            if (!inps.length) return false;
            inps[0].id = 'ego-sz-cover';
            return true;
          });
          if (marked) {
            await page.setInputFiles('css=#ego-sz-cover', files[0]);
            await sleep(2500);
            const save = await page.evaluate(() => {
              const btns = [...document.querySelectorAll('button,span,div,a')].filter((e) => e.children.length === 0 && (e.innerText || '').trim() === '保存' && e.getBoundingClientRect().width > 0);
              if (!btns.length) return null;
              const el = btns[btns.length - 1]; const r = el.getBoundingClientRect();
              return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
            });
            if (save) { await page.mouse.click(save.x, save.y); await sleep(1500); }
          }
        }
      } catch (e) {}
    }
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const els = [...document.querySelectorAll('div,button,span')].filter((e) => (e.innerText || '').replace(/\s+/g, ' ').trim() === '发布' && e.getBoundingClientRect().width > 0);
      if (!els.length) return false;
      els[els.length - 1].click();
      return true;
    });
    if (!ok) throw new Error('未找到市值风云「发布」按钮');
    await sleep(3000);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true }).catch(() => false);
    await sleep(2000);
  },
};
