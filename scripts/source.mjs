import * as h from './lib.mjs';

// 替换取稿平台时保留 openSource 返回的接口。
export async function openSource(task) {
  const matches = (await task.tabs()).filter(t => t.page && /^https:\/\/misopen\.36kr\.com\/post\//.test(t.url));
  if (matches.length !== 1) throw Error('请只打开一篇已保存的 36 氪后台稿件，其他来源请先适配');
  const page = matches[0].page;
  const title = (await h.readSourceTitle(page)).trim();
  const plain = await h.readSourcePlainText(page);
  const summary = await h.readSourceSummary(page);
  const images = await h.readSourceImages(page);
  if (!title || !plain) throw Error('原稿标题或正文为空');
  return {page,title,summary,images,plain,copy: async () => {
    if (await page.url() !== matches[0].url || (await h.readSourceTitle(page)).trim() !== title ||
        await h.readSourcePlainText(page) !== plain) throw Error('原稿已切换或修改');
    await h.copyBodyFromSource(page);
  }};
}
