import { sleep } from '../scripts/lib.mjs';

async function pickCover(page) {
  const pos = await page.evaluate(() => {
    const box = document.querySelector('.cover-empty');
    if (!box) return null;
    box.scrollIntoView({ block: 'center' });
    const b = box.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  if (!pos) return false; // 封面已设置
  await page.mouse.click(pos.x, pos.y);
  await sleep(1500);

  let picked = false;
  for (let i = 0; i < 15 && !picked; i++) {
    await sleep(300);
    picked = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('*')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 400 && r.height > 250 && /请从正文图片中选择一张作为封面图/.test(e.innerText || ''); })
        .sort((a, b) => a.innerText.length - b.innerText.length)[0];
      if (!dlg) return false;
      const img = [...dlg.querySelectorAll('img')]
        .filter((i) => { const b = i.getBoundingClientRect(); return b.width > 70 && b.height > 45; })
        .sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x)[0];
      if (!img) return false;
      const b = img.getBoundingClientRect();
      img.setAttribute('data-ego-cover-pick', String(b.x + b.width / 2) + ',' + String(b.y + b.height / 2));
      return true;
    });
  }
  if (!picked) throw new Error('微博封面图选择弹窗未加载图片');

  const imgPos = await page.evaluate(() => {
    const m = document.querySelector('[data-ego-cover-pick]');
    if (!m) return null;
    const [x, y] = m.getAttribute('data-ego-cover-pick').split(',').map(Number);
    m.removeAttribute('data-ego-cover-pick');
    return { x, y };
  });
  if (imgPos) await page.mouse.click(imgPos.x, imgPos.y);
  await sleep(700);

  const nextPos = await page.evaluate(() => {
    const els = [...document.querySelectorAll('span,button,div')].filter((e) => e.children.length === 0 && (e.innerText || '').trim() === '下一步' && e.getBoundingClientRect().width > 0);
    if (!els.length) return null;
    const b = els[els.length - 1].getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  if (!nextPos) throw new Error('微博封面弹窗未找到「下一步」');
  await page.mouse.click(nextPos.x, nextPos.y);
  await sleep(1600);

  const okPos = await page.evaluate(() => {
    const els = [...document.querySelectorAll('span,button')].filter((e) => (e.innerText || '').trim() === '确定' && e.getBoundingClientRect().width > 0);
    if (!els.length) return null;
    const b = els[els.length - 1].getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  if (!okPos) throw new Error('微博图片裁剪弹窗未找到「确定」');
  await page.mouse.click(okPos.x, okPos.y);
  await sleep(1800);
  return true;
}

export default {
  key: 'weibo',
  name: '微博（头条文章）',
  url: 'https://card.weibo.com/article/v5/editor',
  match: /card\.weibo\.com\/article\/v5\/editor/,
  ready: /card\.weibo\.com\/article\/v5\/editor/,
  editor: '.tiptap.ProseMirror',
  editorKind: 'top',

  async beforeFill(page) {

    await page.evaluate(() => {
      const tab = [...document.querySelectorAll('*')].find((e) => e.children.length === 0 && /^草稿箱/.test((e.innerText || '').trim()) && e.getBoundingClientRect().width > 0);
      if (tab) tab.click();
    });
    await sleep(1200);
    const ok = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => (b.innerText || '').replace(/\s+/g, ' ').trim() === '写文章' && b.getBoundingClientRect().width > 0);
      if (!btn) return false;
      btn.click();
      return true;
    });
    await sleep(1800);
  },

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h, extra = {}) { await pickCover(page); },
  async publish(page, title, h, extra = {}) {
    const clickNext = async () => page.evaluate(() => {
      const bs = [...document.querySelectorAll('button')].filter((b) => (b.innerText || '').replace(/\s+/g, ' ').trim() === '下一步' && b.getBoundingClientRect().width > 0);
      if (!bs.length) return false;
      bs[bs.length - 1].click();
      return true;
    });
    await clickNext();
    await sleep(2000);
    const hasShareBox = () => page.evaluate(() => [...document.querySelectorAll('textarea')].some((t) => /发布了头条文章/.test(t.value || '') && t.getBoundingClientRect().width > 0));
    if (!(await hasShareBox())) {
      await clickNext();
      await sleep(2000);
    }
    if (!(await hasShareBox())) throw new Error('微博下一步未弹出分享内容框');

    const shareText = extra.weiboShareText || title;
    const pos = await page.evaluate(() => {
      const t = [...document.querySelectorAll('textarea')].find((x) => /发布了头条文章/.test(x.value || '') && x.getBoundingClientRect().width > 0);
      if (!t) return null;
      const b = t.getBoundingClientRect();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    });
    if (!pos) throw new Error('未找到微博分享内容框');
    await page.mouse.click(pos.x, pos.y);
    await page.keyboard.press('Meta+a');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText(shareText);
    await sleep(700);

    const pubPos = await page.evaluate(() => {
      const bs = [...document.querySelectorAll('button')].filter((b) => (b.innerText || '').replace(/\s+/g, ' ').trim() === '发布' && b.getBoundingClientRect().width > 0);
      if (!bs.length) return null;
      const b = bs[bs.length - 1].getBoundingClientRect();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    });
    if (!pubPos) throw new Error('微博确认弹窗未出现「发布」按钮');
    await page.mouse.click(pubPos.x, pubPos.y);
    await sleep(4000);
  },

};
