import { sleep, downloadImagesToTemp } from '../scripts/lib.mjs';

async function pickCover(page, extra, h) {
  const need = await page.evaluate(() => {
    const box = document.querySelector('.cover.publish-cover');
    if (!box) return false;
    return /点击选择封面/.test(box.innerText || '');
  });
  if (!need) return { skipped: true, already: true };

  const pos = await page.evaluate(() => {
    const el = document.querySelector('.cover.publish-cover .preview__upload')
      || [...document.querySelectorAll('.cover.publish-cover *')].find((e) => e.children.length === 0 && /点击选择封面/.test(e.innerText || ''));
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  });
  if (!pos) throw new Error('快传号未找到「点击选择封面」入口');
  await page.mouse.click(pos.x, pos.y, { label: '打开快传号封面选择' });
  await sleep(1000);

  let picked = false;
  for (let t = 0; t < 24 && !picked; t++) {
    picked = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((d) => d.offsetWidth > 0 && d.getBoundingClientRect().width > 0 && /正文图片/.test(d.innerText || ''));
      if (!dlg) return false;
      const pane = dlg.querySelector('.el-tab-pane:not([style*="display: none"])') || dlg;
      const imgs = [...pane.querySelectorAll('img')].filter((i) => {
        const r = i.getBoundingClientRect();
        return r.width > 40 && r.height > 30;
      });
      if (!imgs.length) return false;
      imgs[0].click();
      return true;
    });
    if (!picked) await sleep(300);
  }

  if (!picked) {

    const urls = (extra.images || []).map((x) => (typeof x === 'string' ? x : x.src)).filter(Boolean);
    if (!urls.length) throw new Error('快传号封面：正文图片列表为空，也没有源图可上传');
    const { files } = await downloadImagesToTemp([urls[0]], 'sync-kuaichuan-cover');
    await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((d) => d.offsetWidth > 0 && d.getBoundingClientRect().width > 0 && /正文图片/.test(d.innerText || ''));
      if (!dlg) return;
      const tab = [...dlg.querySelectorAll('.el-tabs__item, .el-radio-button, .el-button, span')].find((e) => (e.innerText || '').trim() === '上传图片' && e.getBoundingClientRect().width > 0);
      if (tab) tab.click();
    });
    await sleep(600);
    const inputMarked = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((d) => d.offsetWidth > 0 && d.getBoundingClientRect().width > 0 && /正文图片|上传图片/.test(d.innerText || ''));
      if (!dlg) return false;
      const inp = dlg.querySelector('input[type=file]');
      if (!inp) return false;
      inp.id = 'ego-kuaichuan-cover-upload';
      return true;
    });
    if (!inputMarked) throw new Error('快传号封面上传框未找到');
    await page.setInputFiles('css=#ego-kuaichuan-cover-upload', files[0]);
    await sleep(1500);
    picked = await page.evaluate(() => {
      const dlg = [...document.querySelectorAll('.el-dialog')].find((d) => d.offsetWidth > 0 && d.getBoundingClientRect().width > 0 && /正文图片|上传图片/.test(d.innerText || ''));
      if (!dlg) return false;
      const imgs = [...dlg.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().width > 40);
      if (imgs.length) imgs[0].click();
      return true;
    });
  }

  await sleep(500);
  const confirmed = await page.evaluate(() => {
    const dlg = [...document.querySelectorAll('.el-dialog')].find((d) => d.offsetWidth > 0 && d.getBoundingClientRect().width > 0 && /正文图片|上传图片/.test(d.innerText || ''));
    if (!dlg) return false;
    const btn = [...dlg.querySelectorAll('button, .el-button, span')].find((e) => (e.innerText || '').trim() === '确定' && e.getBoundingClientRect().width > 0);
    if (!btn) return false;
    btn.click();
    return true;
  });
  if (!confirmed) throw new Error('快传号封面弹窗未找到「确定」');
  await sleep(1200);
  const done = await page.evaluate(() => {
    const box = document.querySelector('.cover.publish-cover');
    return !!box && !/点击选择封面/.test(box.innerText || '');
  });
  if (!done) throw new Error('快传号封面未生效（仍显示点击选择封面）');
  return { ok: true };
}

export default {
  key: 'kuaichuan', name: '快传号',
  url: 'https://kuaichuan.360kuai.com/#/console/publish/article',
  match: /kuaichuan\.360kuai\.com/,
  ready: /console\/publish\/article/,
  editor: '.note-editable', editorKind: 'top',
  async fillTitle(page, title, h) { await h.typeIntoField(page, 'textarea[placeholder="请输入标题"]', title); await sleep(500); },
  async postActions(page, title, h, extra = {}) {
    await pickCover(page, extra, h);
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const bs=[...document.querySelectorAll('button.el-button--primary')].filter(b=>b.getBoundingClientRect().width>0);
      if(!bs.length) return false; bs[bs.length-1].click(); return true;
    });
    if(!ok) throw new Error('未找到快传号「发表」按钮');
    await sleep(2000);

    const conf = await page.evaluate(() => {
      const dlg=[...document.querySelectorAll('.el-message-box,.el-dialog')].filter(e=>e.offsetWidth>0 && /是否确认发表文章/.test(e.innerText||'')).sort((a,b)=>a.innerText.length-b.innerText.length)[0];
      if(!dlg) return false;
      const b=[...dlg.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='确认');
      if(!b) return false; b.click(); return true;
    });
    if(!conf) {
      await h.clickByTextExact(page, /^(确\s*认|确\s*定)$/.source, { regex: true }).catch(()=>false);
    }
    await sleep(3500);
  },
};
