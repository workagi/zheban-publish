import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'futu',
  name: '富途牛牛',
  url: 'https://q.futunn.com/nnq/article?lang=zh-cn',
  match: /q\.futunn\.com\/nnq\/article/,
  ready: /q\.futunn\.com\/nnq\/article/,
  editor: '.ProseMirror.Real-ProseMirror',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'textarea.title-input', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const next = await h.clickByTextExact(page, '下一步', { regex: false });
    if (!next) throw new Error('未找到富途牛牛「下一步」');
    await sleep(2200);

    const pub = await h.clickByTextExact(page, '发表', { regex: false }) || await h.clickByTextExact(page, '发布', { regex: false });
    if (!pub) throw new Error('未找到富途牛牛「发表」按钮');
    await sleep(4500);
  },
};
