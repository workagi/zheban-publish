import { sleep } from '../scripts/lib.mjs';
export default {
  key: 'a5', name: 'A5创业网',
  url: 'https://apping.admin5.com/?app=space&controller=panel&action=contribute',
  match: /apping\.admin5\.com\/.*action=contribute/,
  ready: /apping\.admin5\.com\/.*action=contribute/,
  editor: 'iframe#content_ifr', editorKind: 'iframe',
  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input.title-txt', title);
    await sleep(500);
  },
  async publish(page, title, h) {
    let ok = false;
    try {
      ok = await page.evaluate(() => {
        const el = document.querySelector('input.btn-common[type="submit"]') || [...document.querySelectorAll('input[type=submit]')].find((e) => /投稿/.test(e.value || ''));
        if (!el) return false;
        el.click();
        return true;
      });
    } catch (e) {

      if (/alert dialog/i.test(String(e))) ok = true;
      else throw e;
    }
    if (!ok) throw new Error('未找到 A5「投稿」按钮');
    await sleep(3000);

    try { await page.acceptDialog(); } catch (e) {}
    await sleep(2000);
  },
};
