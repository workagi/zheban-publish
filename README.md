# zheban-publish · 这班让 AI 上

把一篇长文章填进多个平台的编辑页。你检查配图、封面和声明，确认要发到哪几家，AI 再按名单逐个提交。

**[下载读者版 ZIP](https://github.com/workagi/zheban-publish/releases/latest/download/zheban-publish.zip)**　[使用说明](使用说明.md)　[34 个目标平台](平台清单.md)

## 先试一家

准备好 Mac、Node.js 22 或以上版本、[ego lite](https://lite.ego.app/) 和能使用本地 Skill 及命令行的 AI 助手，例如 Codex。解压后把整个 `zheban-publish` 文件夹交给助手。

> 请读取 zheban-publish 里的 SKILL.md，先检查运行环境和平台模块，不打开后台，不发稿。

在 ego lite 里自己登录，打开一篇已保存的 36 氪后台原稿。确认目标平台没有未保存的内容，再告诉助手：

> 用 zheban-publish 试填到今日头条，看看图片有没有少、封面选了哪张。填完就停，先不要发布。

试填会上传稿件，目标网站可能自动保存草稿。请只使用自己有权分发的文章。不要向助手发送密码或验证码。核对目标账号和稿件后再决定是否提交。没有明确回执时请先查后台，避免重复发布。

## 换个取稿后台

默认从 36 氪取稿。其他来源需要先适配 [scripts/source.mjs](scripts/source.mjs)。[使用说明](使用说明.md)里有可以直接交给助手的提示词。目标平台的操作分别放在 [platforms](platforms) 目录，网站改版时可以单独修改。

## 验证范围

在项目根目录执行 `node scripts/check.mjs`，无需登录或访问网络。读者版包含 34 个目标模块，经过离线加载检查与模拟流程测试。各平台未逐一在线验证，实际效果取决于账号权限、网站版本与稿件内容。

[MIT License](LICENSE)
