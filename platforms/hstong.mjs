import { sleep } from '../scripts/lib.mjs';

export default {
  key: 'hstong',
  name: '华盛通',
  url: 'https://www.hstong.com/sns/creator/creation/longText',
  match: /www\.hstong\.com\/sns\/creator\/creation\/longText/,
  ready: /www\.hstong\.com\/sns\/creator\/creation\/longText/,
  editor: '.ck-editor__editable',
  editorKind: 'top',

  async fillTitle(page, title, h) {
    await h.typeIntoField(page, 'input[placeholder="请输入标题"]', title);
    await sleep(500);
  },

  async postActions(page, title, h) {},

  async publish(page, title, h) {
    const ok = await h.clickByTextExact(page, '发布', { regex: false });
    if (!ok) throw new Error('未找到华盛通「发布」按钮');
    await sleep(2800);
    const confirm = await h.clickByTextExact(page, /^(确\s*认|确\s*定|发布)$/.source, { regex: true });
    if (confirm) await sleep(2800);
  },
};
