import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';

async function restoreGelonghuiImagesAndCover(page, extra = {}) {
  const urls = (extra.images || []).map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
  if (!urls.length) return { skipped: true, reason: 'no source images' };
  let files = null;
  const count = await page.evaluate(() => document.querySelectorAll('.simditor-body img').length);
  if (count === 0) {
    ({ files } = await downloadImagesToTemp(urls, 'sync-gelonghui'));
    await page.evaluate(() => {
      const ed = document.querySelector('.simditor-body');
      window.__egoGelSlots = [...ed.children].filter((e) => e.tagName === 'P' && !e.querySelector('img') && !(e.innerText || '').trim());
    });
    for (let i = 0; i < files.length; i++) {
      const before = await page.evaluate(() => document.querySelectorAll('.simditor-body img').length);
      await page.setInputFiles('css=.simditor-toolbar input[type="file"][accept="image/*"]', files[i]);
      let placed = false;
      for (let t = 0; t < 40 && !placed; t++) {
        await sleep(500);
        placed = await page.evaluate(({ i }) => {
          const ed = document.querySelector('.simditor-body');
          const imgs = [...ed.querySelectorAll('img')];
          const img = imgs.find((im) => !im.dataset.egoPlaced);
          if (!img) return false;
          if (!(img.complete && img.naturalWidth > 0)) return false;
          const slot = window.__egoGelSlots && window.__egoGelSlots[i];
          const block = img.closest('p') || img.parentElement;
          if (slot && slot.isConnected && slot !== block) {
            slot.appendChild(img);
            if (block && block !== slot && !block.querySelector('img') && !(block.innerText || '').trim() && block.parentElement) block.remove();
          }
          img.dataset.egoPlaced = '1';
          return true;
        }, { i });
      }
      if (!placed) throw new Error('格隆汇正文图片上传超时：第 ' + (i + 1) + ' 张');
    }
    await page.evaluate(() => {
      const ed = document.querySelector('.simditor-body');
      [...ed.children].forEach((el) => { if (el.tagName === 'P' && !el.querySelector('img') && !(el.innerText || '').trim()) el.remove(); });
      try { const e = window.jQuery('.simditor').data('simditor'); if (e && e.textarea) e.textarea.val(e.getValue()); } catch (err) {}
    });
  }

  const hasCover = await page.evaluate(() => {
    const b = document.querySelector('#cover-box');
    return !!(b && /url\(/.test(b.style.backgroundImage || ''));
  });
  if (!hasCover) {
    if (!files) ({ files } = await downloadImagesToTemp(urls, 'sync-gelonghui-cover'));
    await page.setInputFiles('css=#cover-file', files[0]);
    let ok = false;
    for (let t = 0; t < 30 && !ok; t++) {
      await sleep(500);
      ok = await page.evaluate(() => {
        const b = document.querySelector('#cover-box');
        return !!(b && /url\(/.test(b.style.backgroundImage || ''));
      });
    }
    if (!ok) throw new Error('格隆汇封面上传失败');
  }
  return { images: count === 0 ? urls.length : 0, cover: true };
}

export default {
  key: 'gelonghui',
  name: '格隆汇',
  url: 'https://www.gelonghui.com/articleCreate/norpub.html',
  match: /gelonghui\.com\/articleCreate/,
  ready: /gelonghui\.com\/articleCreate/,
  editor: '.simditor-body',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input.doc-title', title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) {
    const summary = (extra && extra.summary) || '';
    if (summary) {
      const empty = await page.evaluate(() => !((document.querySelector('textarea.doc-summary')?.value) || '').trim());
      if (empty) await h.typeIntoField(page, 'textarea.doc-summary', summary);
    }
    await restoreGelonghuiImagesAndCover(page, extra);
  },

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发表文章', { regex: false });
    if (!ok) throw new Error('未找到格隆汇「发表文章」');
    await sleep(2500);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发表|发表文章)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
