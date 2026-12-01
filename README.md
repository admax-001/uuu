# 橘子社区（Cloudflare Pages + Functions + D1）

移动优先的资源社区 UI 原型，包含双列内容流、热榜、专区/标签页、论坛区块、搜索弹窗、抽屉导航、签到/积分展示和帖子会员权限墙。前端含演示数据，Worker API 提供 D1 的文章摘要、专区和标签读取。

## 本地运行

1. 安装 Node.js，然后运行 `npm install`。
2. 创建 Cloudflare D1 数据库：`npx wrangler d1 create bb-community`。
3. 将创建结果中的 database ID 填入 `wrangler.toml`。
4. 应用数据模型：`npx wrangler d1 execute bb-community --local --file=./schema.sql`。
5. 启动：`npm run dev`。

本地 D1 需要初始化 schema 后才可读取；如果 API 未能读取数据，首页会回退到内置演示内容。

## 部署

应用远程 schema：`npx wrangler d1 execute bb-community --remote --file=./schema.sql`，然后运行 `npm run deploy`，或在 Cloudflare Pages 项目中连接此仓库并使用 `public` 作为构建输出目录。

## 安全与范围说明

当前是产品骨架，不包含账户注册、登录、支付、点赞/评论/签到写入或实际会员鉴权。帖子详情 API 只公开摘要，不返回 `content_md`。若启用付费正文，必须先增加可靠的会话/JWT 校验并在服务端验证会员角色；不要把秘密或凭证放在前端。内容操作端点也应实施身份校验、输入校验和滥用防护。
