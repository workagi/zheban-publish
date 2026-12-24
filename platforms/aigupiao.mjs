import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'aigupiao', name: '爱股票',
  url: 'https://www.aigupiao.com/liver/liver_release_news.php?act=list&do=news&_type=express_free',
  match: /aigupiao\.com\/liver\/liver_release_news/,
  ready: /aigupiao\.com\/liver\/liver_release_news/,
  editor: '.ql-editor', editorKind: 'top',
  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea[placeholder^="请输入文章标题"]', title);
    await sleep(500);
  },
  async publish(page, title, h) {
    const ok = await page.evaluate(() => {
      const as = [...document.querySelectorAll('a,button')].filter((a) => (a.innerText || '').replace(/\s+/g, ' ').trim() === '发布' && a.getBoundingClientRect().width > 0);
      if (!as.length) return false;
      as[as.length - 1].click();
      return true;
    });
    if (!ok) throw new Error('未找到爱股票「发布」按钮');
    await sleep(3000);
    await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true }).catch(() => false);
    await sleep(2000);
  },
};
