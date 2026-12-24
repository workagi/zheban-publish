import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';
export default {
  key: 'laohucaijing', name: '老虎财经',
  url: 'https://sux.laohucaijing.com/#/publish',
  match: /sux\.laohucaijing\.com\/(#\/)?(publish|Home)/,
  ready: /sux\.laohucaijing\.com\/#\/publish/,
  editor: '.ql-editor', editorKind: 'top',
  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder="请输入标题"]', title);
    await sleep(500);
  },
  async postActions(page, title, h, extra = {}) {
    const summary = (extra && extra.summary) || '';
    if (summary) {
      const empty = await page.evaluate(() => !((document.querySelector('textarea[placeholder^="请输入导语"]')?.value) || '').trim());
      if (empty) await h.typeIntoField(page, 'textarea[placeholder^="请输入导语"]', summary);
    }

    for (const tag of (extra.keywords || []).slice(0, 3)) {
      try {
        const sel = await page.evaluate(() => {
          const inp = document.querySelector('.el-select input.el-select__input') || document.querySelector('.el-select');
          if (!inp) return null;
          inp.scrollIntoView({ block: 'center' });
          const r = inp.getBoundingClientRect();
          return { x: Math.round(r.x + Math.min(r.width / 2, 40)), y: Math.round(r.y + r.height / 2) };
        });
        if (sel) { await page.mouse.click(sel.x, sel.y); await sleep(400); }
        await page.keyboard.insertText(tag);
        await sleep(700);
        const clicked = await page.evaluate((tag) => {
          const items = [...document.querySelectorAll('.el-select-dropdown__item')].filter((e) => e.offsetWidth > 0 && (e.innerText || '').replace(/\s+/g, '').includes(tag));
          if (!items.length) return false;
          items[items.length - 1].click();
          return true;
        }, tag);
        if (!clicked) await page.keyboard.press('Enter');
        await sleep(500);
      } catch (e) {}
    }

    const urls = (extra.images || []).map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
    if (urls.length) {
      try {
        const { files } = await downloadImagesToTemp([urls[0]], 'sync-lhcj');
        const marked = await page.evaluate(() => {
          const box = [...document.querySelectorAll('.el-upload')].find((e) => /封面图上传/.test(e.innerText || ''));
          if (!box) return false;
          const inp = box.querySelector('input[type=file]');
          if (!inp) return false;
          inp.id = 'ego-lhcj-cover';
          return true;
        });
        if (marked) {
          await page.setInputFiles('css=#ego-lhcj-cover', files[0]);
          await sleep(2800);
        }
      } catch (e) {}
    }
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const els = [...document.querySelectorAll('span,button,div,a')].filter((e) => e.children.length === 0 && (e.innerText || '').replace(/\s+/g, ' ').trim() === '提交审核' && e.getBoundingClientRect().width > 0);
      if (!els.length) return false;
      els[els.length - 1].click();
      return true;
    });
    if (!ok) throw new Error('未找到老虎财经「提交审核」按钮');
    await sleep(3000);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|提交审核)$/.source, { regex: true }).catch(() => false);
    await sleep(2000);
  },
};
