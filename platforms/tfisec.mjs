import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'tfisec',
  name: '天风国际证券',
  url: 'https://tfi.tfisec.cn/communityPC/newPost',
  match: /tfi\.tfisec\.cn\/communityPC\/newPost/,
  ready: /tfi\.tfisec\.cn\/communityPC\/newPost/,
  editor: '.ql-editor',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder^="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发布', { regex: false });
    if (!ok) throw new Error('未找到天风国际证券「发布」按钮');
    await sleep(2500);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定)$/.source, { regex: true });
    if (confirm) await sleep(2500);
  },
};
