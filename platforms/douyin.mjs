import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';

export default {
  key: 'douyin', name: '抖音',
  url: 'https://creator.douyin.com/creator-micro/content/post/article?default-tab=5&enter_from=publish_page&media_type=article&type=new',
  match: /creator\.douyin\.com\/creator-micro\/content\/(post\/article|manage)/,
  ready: /creator\.douyin\.com\/creator-micro\/content\/post\/article/,
  editor: '.tiptap.ProseMirror', editorKind: 'top',

  async beforeFill(page, title, h) {

    await page.evaluate(() => {
      const eds = [...document.querySelectorAll('.tiptap.ProseMirror')].sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return rb.width * rb.height - ra.width * ra.height;
      });
      if (eds[0]) eds[0].id = 'ego-douyin-body';
    });
    await sleep(300);
  },

  async pastePage(page, source, h) {
    await h.bringToFront(page);
    const pos = await page.evaluate(() => {
      const ed = document.querySelector('#ego-douyin-body') || document.querySelector('.tiptap.ProseMirror');
      if (!ed) return null;
      ed.scrollIntoView({ block: 'center' });
      const r = ed.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + Math.min(r.height / 2, 100)) };
    });
    if (!pos) throw new Error('抖音未找到正文编辑器');
    await page.mouse.click(pos.x, pos.y);
    await sleep(300);
    await page.keyboard.press('Meta+v');
    await sleep(3000);
  },

  async fillTitle(page, title, h) {

    await page.evaluate((title) => {
      const el = document.querySelector('input[placeholder^="请输入文章标题"]');
      if (!el) return;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, title);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) {
    const summary = ((extra && extra.summary) || '').slice(0, 30);
    if (summary) {
      const empty = await page.evaluate(() => !((document.querySelector('input[placeholder^="添加内容摘要"]')?.value) || '').trim());
      if (empty) {
        await page.evaluate((summary) => {
          const el = document.querySelector('input[placeholder^="添加内容摘要"]');
          if (!el) return;
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          setter.call(el, summary);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, summary);
        await sleep(400);
      }
    }
    const urls = (extra.images || []).map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
    if (!urls.length) return;
    try {
      const { files } = await downloadImagesToTemp([urls[0]], 'sync-douyin-cover');

      const headPos = await page.evaluate(() => {
        const el = [...document.querySelectorAll('span')].find((e) => e.children.length === 0 && /^(点击上传图片|点击替换图片)$/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 0);
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      });
      if (headPos) {
        const chooserP = page.waitForFileChooser({ timeout: 5000 }).catch(() => null);
        await page.mouse.click(headPos.x, headPos.y);
        const chooser = await chooserP;
        if (chooser) { await chooser.setFiles([files[0]]); await sleep(2800); }
        const ok = await page.evaluate(() => {
          const btns = [...document.querySelectorAll('button,span,div')].filter((e) => e.children.length === 0 && (e.innerText || '').trim() === '确定' && e.getBoundingClientRect().width > 0);
          if (!btns.length) return false;
          btns[btns.length - 1].click();
          return true;
        });
        if (ok) await sleep(1800);
      }

      const syncPos = await page.evaluate(() => {
        const el = [...document.querySelectorAll('span')].find((e) => (e.innerText || '').trim() === '同步头图为封面' && e.getBoundingClientRect().width > 0);
        if (!el) return null;
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
      });
      if (syncPos) { await page.mouse.click(syncPos.x, syncPos.y); await sleep(1800); }
    } catch (e) {}
  },

  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '发布' && x.getBoundingClientRect().width > 0);
      if (!b) return false;
      b.click();
      return true;
    });
    if (!ok) throw new Error('未找到抖音「发布」按钮');
    await sleep(4000);
  },
};
