import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'pengpai',
  name: '澎湃新闻（澎湃号）',
  url: 'https://pph.thepaper.cn/create/1',
  match: /pph\.thepaper\.cn\/(create\/1|article)/,
  ready: /pph\.thepaper\.cn\/create\/1/,
  editor: 'iframe[id$="_ifr"]',
  editorKind: 'iframe',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder^="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {

    const need = await page.evaluate(() => [...document.querySelectorAll('*')].some((e) => e.children.length === 0 && (e.innerText || '').trim() === '上传稿件封面'));
    if (need) {
    await page.evaluate(() => {
      const el = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && (e.innerText || '').trim() === '上传稿件封面');
      if (el) el.parentElement.click();
    });
    await sleep(1200);
    const picked = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((e) => e.offsetWidth > 0 && /编辑封面/.test(e.innerText || ''));
      if (!dlg) return false;
      const img = [...dlg.querySelectorAll('img')].find((i) => i.getBoundingClientRect().width > 50);
      if (!img) return false;
      img.parentElement.click();
      return true;
    });
    if (!picked) throw new Error('澎湃封面弹窗里没有可用图片');
    await sleep(500);
    await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((e) => e.offsetWidth > 0 && /编辑封面/.test(e.innerText || ''));
      if (!dlg) return;
      const b = [...dlg.querySelectorAll('button')].find((x) => /确\s*定/.test(x.innerText || ''));
      if (b) b.click();
    });
    await sleep(1300);
    await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((e) => e.offsetWidth > 0 && /封面预览|封面裁剪/.test(e.innerText || ''));
      if (!dlg) return;
      const b = [...dlg.querySelectorAll('button')].find((x) => /确\s*定/.test(x.innerText || ''));
      if (b) b.click();
    });
    await sleep(1500);
    }

    for (const tag of (extra.keywords || []).slice(0, 4)) {
      try {
        const pos = await page.evaluate(() => {
          const el = [...document.querySelectorAll('input')].find((i) => /标签/.test(i.placeholder || '') && i.getBoundingClientRect().width > 0);
          if (!el) return null;
          el.scrollIntoView({ block: 'center' });
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x + 12), y: Math.round(r.y + r.height / 2) };
        });
        if (!pos) break;
        await page.mouse.click(pos.x, pos.y);
        await sleep(200);
        await page.keyboard.insertText(tag);
        await sleep(700);
        const clicked = await page.evaluate((tag) => {
          const items = [...document.querySelectorAll('.el-select-dropdown__item, .el-autocomplete-suggestion li, li')].filter((e) => e.offsetWidth > 0 && (e.innerText || '').replace(/\s+/g, '').includes(tag));
          if (!items.length) return false;
          items[0].click();
          return true;
        }, tag);
        if (!clicked) await page.keyboard.press('Enter');
        await sleep(500);
      } catch (e) {}
    }
  },

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '提交', { regex: false });
    if (!ok) throw new Error('未找到澎湃「提交」');
    await sleep(2500);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|提交)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
