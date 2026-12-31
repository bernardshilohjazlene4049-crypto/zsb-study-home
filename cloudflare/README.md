# 七科自习室的 Cloudflare 发布

在仓库根目录执行以下命令。GitHub Pages 保留原始发布流程和旧域名。迁移版用 Pages 托管静态页，用同源 Worker 提供视频、图片、实机模板与同步接口。R2 存储按 SHA-256 去重的公开文件，D1 仅保存加密记录、版本信息与短时限流计数。预览使用独立数据库。两个网站的学习记录互相独立。

## 生成候选版本

需要 Node.js 22 或更高的兼容版本、npm、Git、Bash、curl 和 Google Chrome。先在干净提交上完成原站的测试与白名单构建。Windows 可在 Git Bash 里执行构建步骤。依赖由本目录锁文件固定。

```sh
npm ci --prefix cloudflare --ignore-scripts
bash .github/scripts/build-site.sh
node cloudflare/library.mjs
node cloudflare/prepare.mjs
node --test cloudflare/test.mjs
node cloudflare/local.mjs
```

首次运行 library.mjs 会从原有公开仓库获取已锁定的 334 份文件。可预填 _site-cloudflare/library，文件名用 sources.json 内的校验值。构建会重新校验文件大小与摘要。不要向发布目录放入课堂截图、二轮照片、备份或密钥。

默认项目名为 zsb-study-home。若实际 pages.dev 子域不同，在准备候选版本前将 CF_PAGES_NAME 设为实际子域名的第一段。Windows 本地运行时可把 PAGES_DEV_TMP 设为已有的英文临时目录。PORT 默认为 8788。第二个终端运行以下检查。

```sh
node cloudflare/verify.mjs http://127.0.0.1:8788/
node cloudflare/browser.mjs http://127.0.0.1:8788/
node cloudflare/deploy.mjs check
```

本地测试以临时数据验证旧站导入、同源播放、扫码链接、冲突、离线和错题记录。browser.mjs 拒绝正式站网址。构建清单、测试报告和上传进度保存在 _site-cloudflare/current 指定的目录。只发布其中的 public 子目录。

## 先预览再发布

使用官方 Wrangler 登录。确认账号、免费额度、R2 是否已开通和项目名，检查同名资源，避免接管已有站点。首次部署只新建本项目专用资源。以下命令以默认项目名为例。

```sh
npx --prefix cloudflare wrangler pages project create zsb-study-home --production-branch main
npx --prefix cloudflare wrangler r2 bucket create zsb-study-home-media --location apac
npx --prefix cloudflare wrangler d1 create zsb-study-home-preview-sync
npx --prefix cloudflare wrangler d1 create zsb-study-home-sync
npx --prefix cloudflare wrangler d1 execute zsb-study-home-preview-sync --remote --file cloudflare/schema.sql
npx --prefix cloudflare wrangler d1 execute zsb-study-home-sync --remote --file cloudflare/schema.sql
```

仅在当前终端设置 CLOUDFLARE_ACCOUNT_ID、QIKE_PREVIEW_D1_ID、QIKE_D1_ID。两个数据库 ID 必须不同。R2 保持私有，Worker 仅按发布清单读取。preview 按对象上传，失败可在同一候选目录和账号下重试。使用 Wrangler 返回的唯一预览域名替换下方示例。先核对预览使用独立 D1，再进行模拟配对。

```sh
node cloudflare/deploy.mjs preview
node cloudflare/verify.mjs https://PREVIEW.zsb-study-home.pages.dev/
node cloudflare/browser.mjs https://PREVIEW.zsb-study-home.pages.dev/
node cloudflare/deploy.mjs production
node cloudflare/verify.mjs https://zsb-study-home.pages.dev/
```

正式发布检查相同提交、页面文件摘要、预览地址、绑定配置和验收报告。生产站仅执行只读检查。发生错误时不要把旧网址重定向到新站。

## 记录迁移与回退

旧站先同步并导出学习记录，在新站打开「云同步 → 文件备份与导入」导入 JSON。核对错题、练习位置与模拟卷，同名冲突以已有记录为先。新站首次开启同步后重新配对手机。旧站的恢复密钥只对旧空间有效。保管好未加密的备份，不要提交到代码库。

保留 [原 GitHub Pages](https://bernardshilohjazlene4049-crypto.github.io/zsb-study-home/) 及 [迁移前源码](https://github.com/bernardshilohjazlene4049-crypto/zsb-study-home/tree/rollback/pre-cloudflare-5dbba9d)。回退时先导出新站新增记录，再回原站核对导入。已有成功生产部署时也可以在 Pages 控制台切回上一版。保留原 R2 对象和两个数据库，回退代码不会自动回退或合并数据。
