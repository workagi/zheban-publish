import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';

async function pickTonghuashunCover(page) {
  const need = await page.evaluate(() => [...document.querySelectorAll('*')].some((e) => e.children.length === 0 && (e.innerText || '').trim() === '点击上传' && e.getBoundingClientRect().width > 0));
  if (!need) return false;
  const pos = await page.evaluate(() => {
    const el = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && (e.innerText || '').trim() === '点击上传' && e.getBoundingClientRect().width > 0);
    if (!el) return null;
    const box = el.closest('[class*="CoverUpload"]') || el.parentElement;
    box.scrollIntoView({ block: 'center' });
    const b = el.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  if (!pos) return false;
  await page.mouse.click(pos.x, pos.y);
  await sleep(1200);
  const imgPos = await page.evaluate(() => {
    const dlg = [...document.querySelectorAll('div')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 400 && r.height > 300 && /正文图片/.test(e.innerText || '') && /封面图尺寸建议/.test(e.innerText || ''); }).sort((a, b) => a.innerText.length - b.innerText.length)[0];
    if (!dlg) return null;
    const img = [...dlg.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().width > 50 && i.getBoundingClientRect().height > 40).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x)[0];
    if (!img) return null;
    const b = img.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  if (!imgPos) throw new Error('同花顺封面弹窗未找到正文图片');
  await page.mouse.click(imgPos.x, imgPos.y);
  await sleep(600);
  await page.evaluate(() => {
    const dlg = [...document.querySelectorAll('div')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 400 && r.height > 300 && /正文图片/.test(e.innerText || '') && /封面图尺寸建议/.test(e.innerText || ''); }).sort((a, b) => a.innerText.length - b.innerText.length)[0];
    if (!dlg) return;
    const b = [...dlg.querySelectorAll('span,button,div')].find((e) => e.children.length === 0 && (e.innerText || '').trim() === '确定' && e.getBoundingClientRect().width > 0);
    if (b) b.click();
  });
  await sleep(1600);
  return true;
}

async function insertTonghuashunImages(page, images) {
  if (!images || !images.length) return { skipped: true };
  const count = await page.evaluate(() => document.querySelectorAll('[class*="SlateEditor__EditableStyled"] img').length);
  if (count > 0) return { skipped: true, count };
  const urls = images.map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
  if (!urls.length) return { skipped: true };
  const { files } = await downloadImagesToTemp(urls, 'sync-tonghuashun');
  const edSelector = '[class*="SlateEditor__EditableStyled"]';

  for (let i = 0; i < files.length; i++) {
    const spec = images[i] || {};
    const before = await page.evaluate((sel) => document.querySelectorAll(sel + ' img').length, edSelector);
    const prep = await page.evaluate(({ edSelector, anchor, beforeAll }) => {
      const ed = document.querySelector(edSelector);
      if (!ed) return { err: 'no editor' };
      const ps = [...ed.querySelectorAll('p')];
      let para = null;
      if (beforeAll) para = ps[0];
      else para = ps.find((p) => (p.innerText || '').replace(/\s+/g, ' ').includes(anchor || ''));
      if (!para) return { err: 'anchor not found: ' + (anchor || '') };
      const walker = document.createTreeWalker(para, NodeFilter.SHOW_TEXT);
      let first = null, last = null;
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (n.textContent.trim()) { if (!first) first = n; last = n; }
      }
      if (!last) return { err: 'anchor has no text' };
      const rng = document.createRange();
      if (beforeAll) rng.setStart(first, 0); else rng.setStart(last, last.textContent.length);
      rng.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(rng);
      document.dispatchEvent(new Event('selectionchange'));
      try { ed.focus(); } catch (e) {}
      return { ok: true };
    }, { edSelector, anchor: spec.anchor || '', beforeAll: !!spec.beforeAll });
    if (!prep.ok) throw new Error('同花顺补图定位失败：' + JSON.stringify(prep));
    await sleep(350);
    await page.keyboard.press('Enter');
    await sleep(700);

    const slotOk = await page.evaluate(({ edSelector, anchor, beforeAll }) => {
      const ed = document.querySelector(edSelector);
      if (!ed) return false;
      const ps = [...ed.querySelectorAll('p')];
      let slot = null;
      if (beforeAll) slot = ps.find((p) => !(p.innerText || '').trim() && !p.querySelector('img'));
      else {
        const a = ps.find((p) => (p.innerText || '').replace(/\s+/g, ' ').includes(anchor || ''));
        slot = a && a.nextElementSibling;
      }
      if (!slot) return false;
      const rng = document.createRange(); rng.setStart(slot, 0); rng.collapse(true);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rng);
      document.dispatchEvent(new Event('selectionchange'));
      try { ed.focus(); } catch (e) {}
      return true;
    }, { edSelector, anchor: spec.anchor || '', beforeAll: !!spec.beforeAll });
    if (!slotOk) throw new Error('同花顺未找到新建的空段落：第 ' + (i + 1) + ' 张');
    await sleep(450);

    const tb = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button[class*="ToolbarButton"]')][15];
      if (!b) return null;
      const r = b.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (!tb) throw new Error('同花顺图片工具栏按钮未找到');
    await page.mouse.click(tb.x, tb.y);
    await sleep(900);

    let modal = false;
    for (let t = 0; t < 12 && !modal; t++) {
      await sleep(300);
      modal = await page.evaluate(() => [...document.querySelectorAll('div')].some((e) => e.offsetWidth > 100 && /插入图片/.test(e.innerText || '') && /取消/.test(e.innerText || '')));
    }
    if (!modal) throw new Error('同花顺图片弹窗未打开');
    await page.setInputFiles('css=input[type=file]', files[i]);

    let ready = false;
    for (let t = 0; t < 30 && !ready; t++) {
      await sleep(500);
      ready = await page.evaluate(() => [...document.querySelectorAll('div')].some((e) => e.offsetWidth > 100 && /插入图片/.test(e.innerText || '') && /已上传\d+张图片/.test(e.innerText || '')));
    }
    if (!ready) throw new Error('同花顺图片上传超时：第 ' + (i + 1) + ' 张');

    const clicked = await page.evaluate(() => {
      const list = [...document.querySelectorAll('.button-content')].filter((e) => (e.innerText || '').trim() === '插入' && e.getBoundingClientRect().width > 0);
      if (!list.length) return false;
      list[list.length - 1].click();
      return true;
    });
    if (!clicked) throw new Error('同花顺图片弹窗插入按钮未找到');

    let after = before;
    for (let t = 0; t < 40 && after <= before; t++) {
      await sleep(500);
      if (t === 12 && after <= before) {

        await page.evaluate(() => {
          const list = [...document.querySelectorAll('.button-content')].filter((e) => (e.innerText || '').trim() === '插入' && e.getBoundingClientRect().width > 0);
          if (list.length) list[list.length - 1].click();
        });
      }
      after = await page.evaluate((sel) => document.querySelectorAll(sel + ' img').length, edSelector);
    }
    if (after <= before) throw new Error('同花顺图片插入未生效：第 ' + (i + 1) + ' 张');
  }
  return { inserted: urls.length };
}

export default {
  key: 'tonghuashun',
  name: '同花顺',
  url: 'https://mp.10jqka.com.cn/creation-editor/editor/',
  match: /mp\.10jqka\.com\.cn\/creation-editor\//,
  ready: /mp\.10jqka\.com\.cn\/creation-editor\//,
  editor: '[class*="SlateEditor__EditableStyled"]',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder^="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) {

    const summary = (extra && extra.summary) || '';
    if (summary) {
      const empty = await page.evaluate(() => !((document.querySelector('textarea[placeholder="输入摘要"]')?.value) || '').trim());
      if (empty) await h.typeIntoField(page, 'textarea[placeholder="输入摘要"]', summary);
    }

    await insertTonghuashunImages(page, extra && extra.images);

    await pickTonghuashunCover(page);
  },

  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const b=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='发布' && x.getBoundingClientRect().width>0);
      if(!b) return false; b.click(); return true;
    });
    if (!ok) throw new Error('未找到同花顺「发布」按钮');
    await sleep(2800);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
