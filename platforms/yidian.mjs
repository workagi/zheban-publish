import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';

async function ensureYidianImages(page, extra, h) {
  const imgs = (extra && extra.images) || [];
  const urls = imgs.map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
  if (!urls.length) return;
  const count = await page.evaluate(() => document.querySelectorAll('.editor-content img').length);
  if (count >= urls.length) return;
  const missing = urls.slice(count);
  const { files } = await downloadImagesToTemp(missing, 'sync-yidian-extra');
  for (let i = 0; i < files.length; i++) {
    const pos = await page.evaluate(() => {
      const els = [...document.querySelectorAll('i.icon')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.y < 420; });
      const el = els[0];
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (!pos) throw new Error('一点资讯补图：未找到工具栏图片按钮');
    await page.mouse.click(pos.x, pos.y);
    await sleep(1000);
    const marked = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('div')].filter((e) => e.offsetWidth > 200 && /正文图片/.test(e.innerText || '') && /点击选择图片/.test(e.innerText || '')).sort((a, b) => a.innerText.length - b.innerText.length)[0];
      if (!dlg) return false;
      const inp = dlg.querySelector('input[type=file]');
      if (!inp) return false;
      inp.id = 'ego-yd-extra';
      return true;
    });
    if (!marked) throw new Error('一点资讯补图：未找到正文图片弹窗');
    const spec = imgs[count + i] || {};
    await page.evaluate((anchor) => { window.__egoYidianAnchor = anchor || ''; }, spec.anchor || '');
    await page.setInputFiles('css=#ego-yd-extra', files[i]);
    await sleep(2500);
    const clicked = await page.evaluate(() => {
      const els = [...document.querySelectorAll('button,span,div,a')].filter((e) => e.children.length === 0 && (e.innerText || '').trim() === '插入正文' && e.getBoundingClientRect().width > 0);
      if (!els.length) return false;
      els[els.length - 1].click();
      return true;
    });
    if (!clicked) throw new Error('一点资讯补图：未找到「插入正文」');
    await sleep(2200);
    await page.evaluate(() => {
      const ed = document.querySelector('.editor-content');
      if (!ed) return;
      const imgs = [...ed.querySelectorAll('img')];
      const img = imgs[imgs.length - 1];
      const block = img && (img.closest('p') || img.parentElement);
      const anchorText = (window.__egoYidianAnchor || '').slice(0, 12);
      let anchor = anchorText
        ? [...ed.querySelectorAll('p')].find((e) => (e.innerText || '').includes(anchorText))
        : null;
      if (!anchor) {
        const ps = [...ed.querySelectorAll('p')].filter((e) => (e.innerText || '').trim());
        anchor = ps[ps.length - 1];
      }
      if (anchor && block && block !== anchor) anchor.after(block);
    });
    await sleep(700);
  }
}

export default {
  key: 'yidian', name: '一点资讯',
  url: 'https://mp.yidianzixun.com/#/Writing/articleEditor',
  match: /mp\.yidianzixun\.com/,
  ready: /mp\.yidianzixun\.com\/#\/Writing\/articleEditor/,
  editor: '.editor-content', editorKind: 'top',
  async fillTitle(page, title, h) { await h.typeIntoField(page, 'input.post-title', title); await sleep(500); },
  async postActions(page, title, h, extra = {}) { await ensureYidianImages(page, extra, h); },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const bs=[...document.querySelectorAll('button')].filter(b=>(b.innerText||'').trim()==='发布' && b.getBoundingClientRect().width>0);
      if(!bs.length) return false; bs[bs.length-1].click(); return true;
    });
    if(!ok) throw new Error('未找到一点资讯「发布」按钮');
    await sleep(2800);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定)$/.source, { regex: true }).catch(()=>false);
    await sleep(2000);
  },
};
