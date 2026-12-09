# 宝石商人 · 翡翠港商会

翡翠港的灯塔熄灭了。在原创单人战役《雾港失灯》里，你一边买卖珠宝，一边调查失踪的信标。港口大厅也提供《璀璨宝石：对决》基础规则的电脑、同屏与好友对战，以及 2–4 人的自定义商会玩法。

[在线游戏](https://gem-merchant-van-20261114.vanvency.chatgpt.site/) · [规则与数据来源](docs/duel-rules.md)

## 游戏内容

- 67 张固定珠宝卡：Ⅰ / Ⅱ / Ⅲ 级分别 30 / 24 / 13 张，市场展示 5 / 4 / 3 张。
- 剧情战役共三章。每章在船队与议事厅之间选择一份委托，实际交付筹码、达成章节目标；盟友支援、对手和回合期限影响之后的打法，三次选择决定港口的结局。进度保存在当前浏览器。
- 点击市场中的一张牌可查看费用、追踪目标、预选连续取法；预选后仍可调整，确认才消耗行动。
- 5×5 宝石棋盘，包含五色宝石、珍珠和黄金；支持连续横、竖、斜线拿取。
- 永久折扣、特权、预留、卡牌能力、王室奖励和三条胜利路线。
- 单机自动保存；同屏回合交接；好友房间准备、邀请、重连与再战。
- 服务端校验联机行动并隔离隐藏手牌，使用修订号防止并发重复操作。
- 桌面三栏牌桌；手机切换市场、棋盘和商会，筹码栏常驻。

## 技术栈

React 19、TypeScript、Vinext / Vite、Cloudflare Workers、D1 / Drizzle。游戏规则引擎是独立 TypeScript 模块；联机接口运行在 Worker 中。项目沿用 Next.js App Router 的文件约定，由 Vinext 构建和运行。

## 本地运行

需要 Node.js 22.13 或更高版本，推荐 Node.js 24；使用 npm 和仓库内的 `package-lock.json`。

```sh
git clone git@github.com:vave-stack/gem-merchant.git
cd gem-merchant
npm ci
npm run build
npm run db:init
npm run dev
```

默认开发地址为 `http://localhost:5173`，以终端实际输出为准。Windows PowerShell 如限制 npm 脚本执行，可使用 `npm.cmd`。

`db:init` **仅在首次创建本地数据库时执行**，将 `rooms` 表写入忽略提交的 `.wrangler/state`；已有数据库不要重复执行。首次构建会生成命令需要的 `dist/server/wrangler.json`。开发与构建预览共享这个本地数据库，无需配置 Cloudflare 生产账号。纯单机模式不依赖房间数据库。

构建后也可以使用 `npm start` 通过 Wrangler 预览 Worker。此命令仅运行本地服务，不会发布网站。

## 常用命令

| 命令                       | 用途                                 |
| -------------------------- | ------------------------------------ |
| `npm run dev`              | 开发服务器，支持热更新               |
| `npm run build`            | 构建客户端与 Worker                  |
| `npm start`                | 预览已构建的 Worker                  |
| `npm run typecheck`        | TypeScript 类型检查                  |
| `npm test`                 | 标准对决、旧版商会、棋盘与人物测试   |
| `npm run test:integration` | 对正在运行的本地服务测试两种房间 API |
| `npm run format`           | 格式化项目维护的业务代码与文档       |
| `npm run format:check`     | 检查代码格式                         |
| `npm run check`            | 格式、类型和单元测试检查             |
| `npm run db:generate`      | 根据 Drizzle schema 生成迁移         |

集成测试默认访问 `http://127.0.0.1:5173`，可用 `TEST_ORIGIN` 修改。测试会创建独立的测试房间，适合本地开发数据库。单元测试包含 200 个种子的标准对决完整模拟，逐步核验卡牌、筹码和特权数量守恒。

GitHub Actions 自动运行 `check` 和生产构建。

## 代码结构

```text
app/
  page.tsx                  港口首页与各玩法入口
  api/duel-room/route.ts     标准双人房间接口
  api/room/route.ts          旧版多人房间接口
  *.css                     牌桌、卡牌、棋盘与响应式样式
components/
  duel-game.tsx              标准对决界面
  harbor-story.tsx           战役委托、章节场景与结局
  legacy-game.tsx            旧版商会界面
  gem-board.tsx              旧版棋盘组件
  ui/                       脚手架 UI 组件
lib/
  duel.ts                   标准规则与动作状态机
  duel-cards.ts              固定基础牌表与王室数据
  duel-ai.ts                 电脑行动策略
  harbor-story.ts            原创战役状态、对手与结局
  trade-plan.ts              购牌缺口与合法直线取法建议
  game.ts                   旧版规则与电脑策略
  characters.ts             人物与对话
db/                         数据库 schema 与连接
drizzle/                    SQL 迁移及元数据
tests/                      规则测试与房间集成测试
public/art/                 人物、场景素材和生成提示词
worker/                     Worker 入口
scripts/                    本地运行、构建和 Sites 集成
docs/                       规则核对与运行环境说明
```

`?mode=story` 进入剧情战役；`?mode=bot`、`?mode=local`、`?mode=online` 分别进入电脑、同屏与好友对局设置。标准房间使用 `?duel=房间码`，旧版房间使用 `?room=房间码`；`?mode=legacy` 进入旧版大厅。两种引擎和 API 分开维护，避免规则或隐藏信息互相影响。

## 部署与维护

当前线上版本托管于 ChatGPT Sites，绑定信息位于 `.openai/hosting.json`。这份配置保留现有站点身份；将副本部署为新站点时，应使用新站点自己的绑定与项目标识。推送 GitHub **不会自动部署**到线上站点。

`dist/`、`node_modules/`、本地数据库、凭证、日志和发布归档均不提交。Sites 运行时、可选身份/连接器支持及本地迁移细节见 [运行环境文档](docs/sites-runtime.md)。格式化配置排除 vendored UI 和运行时集成文件，保留其上游格式与许可证。

卡牌事实数据及规则出处见 [规则核对](docs/duel-rules.md) 和牌表文件注释。人物、场景采用本项目生成的视觉素材；第三方代码的许可说明保留在 `vendor/` 及 `scripts/vite/`。
