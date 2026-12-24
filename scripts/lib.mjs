export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function bringToFront(page) {
  try { await page.cdp('Page.bringToFront'); } catch {}
}

export async function readSourceTitle(sourcePage) {
  await bringToFront(sourcePage);
  for (let i = 0; i < 20; i++) {
    const value = await sourcePage.evaluate(() => {
      const el = document.querySelector('input.post-title');
      return el ? (el.value || '') : '';
    }).catch(() => '');
    if (value) return value;
    await sleep(400);
  }
  return '';
}

export async function copyBodyFromSource(sourcePage) {
  await bringToFront(sourcePage);
  await sleep(300);
  await sourcePage.click('css=div.ck-editor__editable_inline', { timeout: 5000 });
  await sleep(250);
  await sourcePage.keyboard.press('Meta+a');
  await sleep(150);
  await sourcePage.keyboard.press('Meta+c');
  await sleep(500);
}

export async function pasteIntoEditor(page, editorSelector, waitMs = 2200) {
  await bringToFront(page);
  await page.click(`css=${editorSelector}`, { timeout: 6000 });
  await sleep(250);
  await page.keyboard.press('Meta+v');
  await sleep(waitMs);
}

export async function waitForSelectorSoft(page, selector, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await page.evaluate((sel) => !!document.querySelector(sel), selector).catch(() => false);
    if (ok) return true;
    await sleep(400);
  }
  return false;
}

export async function clickByText(page, selector, regexSource, { all = false } = {}) {
  return await page.evaluate(({ selector, regexSource, all }) => {
    const rx = new RegExp(regexSource);
    const els = [...document.querySelectorAll(selector)].filter((e) => rx.test((e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim()));
    if (!els.length) return false;
    const target = all ? els[els.length - 1] : els[0];
    target.scrollIntoView({ block: 'center' });
    target.click();
    return true;
  }, { selector, regexSource, all });
}

export async function sohuPickFirstCover(page) {

  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape').catch(() => {});
    await sleep(150);
  }
  const need = await page.evaluate(() => {
    const btn = document.querySelector('.cover-button');
    return !!(btn && /上传图片/.test(btn.innerText || ''));
  });
  if (!need) return false;
  const btnPos = await page.evaluate(() => {
    const b = document.querySelector('.cover-button');
    if (!b) return null;
    b.scrollIntoView({ block: 'center' });
    const r = b.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  });
  if (!btnPos) return false;
  await page.mouse.click(btnPos.x, btnPos.y);
  await sleep(1000);

  let pos = null;
  for (let attempt = 0; attempt < 12 && !pos; attempt++) {
    pos = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog__wrapper')].find((e) => e.getBoundingClientRect().width > 0 && /正文图片/.test(e.innerText || ''));
      if (!dlg) return null;
      const imgs = [...dlg.querySelectorAll('img')]
        .filter((i) => { const b = i.getBoundingClientRect(); return b.width > 100 && b.height > 50; })
        .sort((a, b) => a.getBoundingClientRect().y - b.getBoundingClientRect().y || a.getBoundingClientRect().x - b.getBoundingClientRect().x);
      if (!imgs.length) return null;
      const b = imgs[0].getBoundingClientRect();
      return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
    });
    if (!pos) await sleep(400);
  }
  if (!pos) throw new Error('搜狐封面对话框里没有可用图片');
  await page.mouse.click(pos.x, pos.y);
  await sleep(600);

  let okPos = null;
  for (let attempt = 0; attempt < 6 && !okPos; attempt++) {
    okPos = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog__wrapper')].find((e) => e.getBoundingClientRect().width > 0 && /正文图片/.test(e.innerText || ''));
      if (!dlg) return null;
      const btn = [...dlg.querySelectorAll('p.positive-button,button,.el-button')].find((b) => /确\s*定/.test(b.innerText || '') && b.getBoundingClientRect().width > 0);
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    });
    if (!okPos) await sleep(300);
  }
  if (!okPos) throw new Error('搜狐封面对话框未找到确定按钮');
  await page.mouse.click(okPos.x, okPos.y);
  await sleep(1200);
  return true;
}

export async function tencentPickFirstCover(page) {
  const hasAdd = await page.evaluate(() => {
    const b = document.querySelector('.add-button_panel__tFcTy');
    return !!(b && b.offsetWidth > 0);
  });
  if (!hasAdd) return false;
  await page.evaluate(() => { const b = document.querySelector('.add-button_panel__tFcTy'); b && b.scrollIntoView({ block: 'center' }); b && b.click(); });
  await sleep(1100);
  const picked = await page.evaluate(() => {
    const modal = [...document.querySelectorAll('.ant-modal-wrap')].find((e) => e.offsetWidth > 0);
    if (!modal) return false;
    const img = [...modal.querySelectorAll('img')].find((i) => i.offsetWidth > 100);
    if (!img) return false;
    img.click();
    return true;
  });
  if (!picked) throw new Error('腾讯封面弹窗未找到正文图片');
  await sleep(600);
  await page.evaluate(() => {
    const modal = [...document.querySelectorAll('.ant-modal-wrap')].find((e) => e.offsetWidth > 0);
    if (!modal) return;
    const btn = [...modal.querySelectorAll('button')].find((b) => /确\s*认/.test(b.innerText || ''));
    btn && btn.click();
  });
  await sleep(1300);
  return true;
}

export async function typeIntoField(page, selector, text) {
  await page.click(`css=${selector}`, { timeout: 6000 });
  await page.keyboard.press('Meta+a');
  await page.keyboard.press('Backspace');
  await page.keyboard.insertText(text);
  await sleep(350);
}

export async function pasteIntoIframeEditor(page, iframeSelector, waitMs = 2500) {
  await bringToFront(page);

  for (let i = 0; i < 25; i++) {
    const ok = await page.evaluate((sel) => {
      const f = document.querySelector(sel);
      try { return !!(f && f.contentDocument && f.contentDocument.body); } catch { return false; }
    }, iframeSelector).catch(() => false);
    if (ok) break;
    await sleep(300);
  }
  const pos = await page.evaluate((sel) => {
    const f = document.querySelector(sel);
    if (!f) return null;
    f.scrollIntoView({ block: 'center' });
    const b = f.getBoundingClientRect();
    return { x: b.x + Math.min(b.width / 2, 260), y: Math.max(40, Math.min(b.y + 60, innerHeight - 60)) };
  }, iframeSelector);
  if (!pos) throw new Error('iframe 编辑器未找到: ' + iframeSelector);
  await page.mouse.click(pos.x, pos.y);
  await sleep(350);
  await page.keyboard.press('Meta+v');
  await sleep(waitMs);
}

export async function frameEditorTextLen(page, iframeSelector) {
  return await page.evaluate((sel) => {
    const f = document.querySelector(sel);
    try { return (f.contentDocument.body.innerText || '').trim().length; } catch { return -1; }
  }, iframeSelector).catch(() => -1);
}

export async function topEditorTextLen(page, editorSelector) {
  return await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return el ? (el.innerText || '').trim().length : -1;
  }, editorSelector).catch(() => -1);
}

export async function clickByTextExact(page, text, { regex = false, scope = null, index = 0 } = {}) {
  return await page.evaluate(({ text, regex, scope, index }) => {
    const root = scope ? document.querySelector(scope) : document;
    if (!root) return false;
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const rx = regex ? new RegExp(text) : null;
    const els = [...root.querySelectorAll('button,a,span,div,p,li,label,input[type=submit]')].filter((e) => {
      const b = e.getBoundingClientRect();
      if (!(b.width > 0 && b.height > 0)) return false;
      const t = norm(e.innerText || e.value || '');
      if (rx ? !rx.test(t) : t !== text) return false;
      return true;
    });
    const leaves = els.filter((e) => ![...e.children].some((c) => {
      const t = norm(c.innerText || '');
      return rx ? rx.test(t) : t === text;
    }));
    const target = (leaves.length ? leaves : els)[index];
    if (!target) return false;
    target.scrollIntoView({ block: 'center' });
    target.click();
    return true;
  }, { text, regex, scope, index });
}

const KEYWORD_STOP = new Set(['我们','他们','她们','它们','这个','那个','一个','这些','那些','可以','已经','以及','通过','进行','自己','因为','所以','如果','但是','然后','还是','就是','不是','不会','不能','不要','可能','需要','今天','其中','同时','目前','对于','如何','什么','为什么','时间','之后','之前','以来','这种','那种','一些','一直','不断','更加','非常','相关','主要','成为','作为','还有','或者','并且','因此','于是','不过','虽然','尽管','为了','根据','表示','认为','指出','看到','发现','出现','开始','继续','正在','将会','能够','应该','必须','没有','不是','大家','市场','行业','企业','公司','发展','问题','情况','方面','时候','现在','未来','已经','进行','一个','这个']);

export function extractKeywords(title, text = '', limit = 3) {
  const body = String(text || '');
  const titleCjk = String(title || '').replace(/[^\u4e00-\u9fff]/g, '');
  const scored = [];
  const seen = new Set();
  for (let n = 4; n >= 2; n--) {
    for (let i = 0; i + n <= titleCjk.length; i++) {
      const w = titleCjk.slice(i, i + n);
      if (seen.has(w) || KEYWORD_STOP.has(w)) continue;
      if (/^[的了在是和与及或而把从对为以就也都很更最让使将其这那等中上下后前]/.test(w)) continue;
      seen.add(w);
      const count = body.split(w).length - 1;
      scored.push({ w, count, len: n });
    }
  }
  scored.sort((a, b) => b.count - a.count || b.len - a.len);
  const out = [];
  for (const item of scored) {
    if (item.count < 1 && out.length) continue;
    if (out.some((x) => x.includes(item.w) || item.w.includes(x))) continue;
    out.push(item.w);
    if (out.length >= limit) break;
  }
  return out;
}

export async function readSourcePlainText(sourcePage) {
  return await sourcePage.evaluate(() => {
    const ed = document.querySelector('.ck-editor__editable_inline');
    return (ed?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 8000);
  }).catch(() => '');
}

export async function readSourceSummary(sourcePage) {
  return await sourcePage.evaluate(() => {
    const t = [...document.querySelectorAll('textarea')].find((e) => /600字以内/.test(e.placeholder || ''));
    return t ? (t.value || '').trim() : '';
  }).catch(() => '');
}

export async function readSourceImages(sourcePage) {
  return await sourcePage.evaluate(() => {
    const root = document.querySelector('.ck-editor__editable_inline');
    if (!root) return [];
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const out = [];
    let prevText = '';
    for (const el of root.children) {
      const img = el.querySelector && el.querySelector('img');
      if (img || el.tagName === 'FIGURE') {
        const src = img ? (img.currentSrc || img.src) : '';
        if (src) out.push({ src, beforeAll: !prevText, anchor: prevText.slice(0, 18) });
      } else {
        const t = norm(el.innerText);
        if (t) prevText = t;
      }
    }
    return out;
  });
}

export async function downloadImagesToTemp(urls, prefix = 'sync-img') {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const path = await import('node:path');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'zheban-publish-'));
  pending.add(dir);
  const files = [];
  for (let i = 0; i < urls.length; i++) {
    const url = new URL(urls[i]);
    if (url.protocol !== 'https:' || url.username || url.password) throw Error('图片地址不支持');
    const res = await fetch(url, {redirect:'error',signal:AbortSignal.timeout(15000)});
    if (!/^image\/(png|jpeg|webp|gif)/i.test(res.headers.get('content-type') || '')) throw Error('图片类型不支持');
    if (!res.ok) throw new Error(`图片下载失败 ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const f = path.join(dir, `${i + 1}.jpg`);
    await fs.writeFile(f, buf);
    files.push(f);
  }
  return { dir, files };
}

const pending = new Set();
export async function cleanup(){
  const fs = await import('node:fs/promises');
  for (const dir of pending) {
    await fs.rm(dir,{recursive:true,force:true});
    pending.delete(dir);
  }
}
