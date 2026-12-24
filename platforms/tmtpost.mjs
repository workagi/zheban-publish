import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'tmtpost',
  name: '钛媒体',
  url: 'https://www.tmtpost.com/post/new',
  match: /tmtpost\.com\/post\/new/,
  ready: /tmtpost\.com\/post\/new/,
  editor: 'iframe#editor-main_ifr',
  editorKind: 'iframe',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input.title', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h, extra = {}) {
    const ok = await h.clickByTextExact(page, '提交审核', { regex: false });
    if (!ok) throw new Error('未找到钛媒体「提交审核」');

    let ready = false;
    for (let i = 0; i < 25 && !ready; i++) {
      await sleep(300);
      ready = await page.evaluate(() => {
        const el = document.querySelector('#confrim-post');
        return !!(el && el.offsetWidth > 0);
      });
    }
    if (!ready) throw new Error('钛媒体提交审核弹窗未出现');
    const summary = (extra && extra.summary) ? extra.summary : title;
    await page.click('css=#confrim-post input[name="summary"]', { timeout: 4000 });
    await page.keyboard.press('Meta+a');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText(summary);
    await sleep(400);
    await page.click('css=#confrim-btn', { timeout: 4000 }).catch(async () => {
      await page.evaluate(() => document.querySelector('#confrim-btn')?.click());
    });
    await sleep(3500);
  },
};
