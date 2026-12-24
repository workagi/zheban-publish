import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'guancha', name: '观察网',
  url: 'https://user.guancha.cn/post/publish.html',
  match: /user\.guancha\.cn\/post\/publish/,
  ready: /user\.guancha\.cn\/post\/publish/,
  editor: '.edui-body-container', editorKind: 'top',
  async fillTitle(page, title, h) { await h.typeIntoField(page, 'input.hw_title', title); await sleep(500); },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const as=[...document.querySelectorAll('a,button')].filter(a=>(a.innerText||'').trim()==='发布' && a.getBoundingClientRect().width>0);
      if(!as.length) return false; as[as.length-1].click(); return true;
    });
    if(!ok) throw new Error('未找到观察网「发布」按钮');
    await sleep(2800);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true }).catch(()=>false);
    await sleep(2000);
  },
};
