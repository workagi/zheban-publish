import { sleep } from '../scripts/lib.mjs';

async function pickCover(page) {
  const need = await page.evaluate(() => {
    const root = document.querySelector('#bjhNewsCover');
    return !!(root && /选择封面/.test(root.innerText || ''));
  });
  if (!need) return false;
  const pos = await page.evaluate(() => {
    const leaf = [...document.querySelectorAll('#bjhNewsCover *')].find((e) => e.children.length === 0 && (e.innerText || '').trim() === '选择封面');
    if (!leaf) return null;
    let n = leaf;
    for (let i = 0; i < 6 && n.parentElement; i++) {
      n = n.parentElement;
      const b = n.getBoundingClientRect();
      if (b.width >= 150 && b.width <= 260 && b.height >= 100 && b.height <= 200) break;
    }
    n.scrollIntoView({ block: 'center' });
    const b = n.getBoundingClientRect();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  });
  if (!pos) throw new Error('百家号封面入口未找到');
  await page.mouse.click(pos.x, pos.y);
  await sleep(1200);

  let imgPos = null;
  for (let i = 0; i < 20 && !imgPos; i++) {
    await sleep(300);
    imgPos = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.cheetah-modal')].find((e) => e.offsetWidth > 100 && /正文\/本地上传/.test(e.innerText || ''));
      if (!dlg) return null;
      const imgs = [...dlg.querySelectorAll('img')]
        .filter((i) => { const b = i.getBoundingClientRect(); return b.width > 40 && b.height > 30; })
        .sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
      if (!imgs.length) return null;
      const b = imgs[0].getBoundingClientRect();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    });
  }
  if (!imgPos) throw new Error('百家号封面弹窗未加载图片');
  await page.mouse.click(imgPos.x, imgPos.y);
  await sleep(700);

  const btn = await page.evaluate(() => {
    const dlg = [...document.querySelectorAll('.cheetah-modal')].find((e) => e.offsetWidth > 100 && /正文\/本地上传/.test(e.innerText || ''));
    if (!dlg) return null;
    const b = [...dlg.querySelectorAll('button')].find((x) => /确\s*定/.test(x.innerText || ''));
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  if (!btn) throw new Error('百家号封面确定按钮未找到');
  await page.mouse.click(btn.x, btn.y);
  await sleep(1600);
  return true;
}

export default {
  key: 'baijiahao',
  name: '百家号',
  url: 'https://baijiahao.baidu.com/builder/rc/edit?type=news',
  match: /baijiahao\.baidu\.com\/builder\//,
  ready: /baijiahao\.baidu\.com\/builder\/rc\/edit/,
  editor: 'iframe#ueditor_0',
  editorKind: 'iframe',

  async fillTitle(page, title) {
    await page.click('css=[data-lexical-editor="true"]', { timeout: 6000 });
    await sleep(250);
    await page.keyboard.insertText(title);
    await sleep(600);
  },

  async postActions(page, title, h) {

    await pickCover(page);
  },

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发布', { regex: false });
    if (!ok) throw new Error('未找到百家号「发布」按钮');
    await sleep(2800);
    const clicked = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true });
    if (clicked) await sleep(3000);
  },

};
