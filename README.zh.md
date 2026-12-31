# dsh-model-badge

在 DeepSeek Harness 输入区的模型选择器里，为模型名称添加可配置的徽标。

面向 DeepSeek Harness `0.4.0-rc.2`。

[English](README.md) | 中文

---

## 它做什么

插件启用期间，输入区模型名上的徽标由它独占。它占用 `conversation.input.model.label` 槽位并渲染整个标签：目录名，后接每个匹配的模型组按配置顺序绘制的全部胶囊，形状和色调与 Harness 自带的标签组件一致。官方目录每个模型只带一个可选角标，多个是本插件的扩展。占用槽位使选择器自带的渲染（目录名及其 `model.badge`）不会出现在标签上。

一个模型只需要配置一次：同一个 provider + model 的多个胶囊放在同一个模型组里。插件替换 Harness 的默认徽标策略：没有配置模型组，或模型没有命中任何组时，标签就是裸目录名。停用插件即可恢复目录角标。

## 安装

```sh
dsh plugin --profile <名字> add dsh-model-badge
```

安装后打开该 bundle 的详情页（侧栏「插件」→「已安装」→「dsh-model-badge」）进行配置：添加模型组，从下拉列表中选择 provider 和模型（模型可以选「全部模型」），在同一组里添加多个胶囊并分别填写文字、挑选色调，组底部实时预览整个标签。修改并保存后即时生效；配置页是独立的客户端产物，第一次打开时才加载。

也可以直接写 profile 的 `cordis.patch.yml`：

```yaml
- id: model-badge
  config:
    labels:
      - provider: deepseek-official
        model: deepseek-flash
        pills:
          - badge: '1017'
          - badge: beta
            color: warning
      - provider: deepseek-account
        pills:
          - badge: Pro
            color: success
```

两种方式改的是同一份配置，界面保存后会出现在这个文件里。

## 模型组与胶囊

`labels` 是一个模型组数组。每个模型组选一次 provider 和模型，并列出该模型的全部胶囊。

模型组字段：

| 字段 | 必填 | 说明 |
|---|---|---|
| `provider` | 是 | provider id，即 profile 里 `providers` 的键 |
| `model` | 否 | 精确 model id；省略表示不按 `model` 过滤，即命中该 provider 下的全部模型 |
| `name` | 否 | 精确目录显示名，用来区分同名模型；配置页不单独编辑它，改动 provider 或 model 时会清除 |
| `pills` | 是 | 该模型要显示的胶囊列表，至少一个 |

胶囊字段：

| 字段 | 必填 | 说明 |
|---|---|---|
| `badge` | 是 | 胶囊文字。`'1017'` 要带引号，否则 YAML 会解析成数字 |
| `color` | 否 | 见下，默认 `info` |

`color` 三种写法：

| 写法 | 例子 | 效果 |
|---|---|---|
| 色调名 | `info` `success` `warning` `danger` `neutral` | Harness 标签色调：彩色文字 + 同色 10–12% 底色；`neutral` 用平台底色 |
| 主题变量 | `--dsw-alias-state-success-primary` | 该变量作文字色，配 `info` 底色 |
| CSS 颜色 | `#c026d3` | 该颜色作文字色，配 `info` 底色 |

五个色调与主题变量都会随深/浅色主题自动切换。

匹配按模型逐组求值：凡是 `provider` 相同、且 `model` / `name` 未填或相等的模型组，都会贡献它包含的全部胶囊。模型组按数组顺序渲染，同一组内的胶囊按 `pills` 顺序渲染。因此只写 `provider` 的模型组会给该 provider 下的每个模型都加徽标；某个模型同时命中「全部模型」组和自己的模型组时，两组都会生效。一个模型如果命中多个模型组，其胶囊顺序就是这些组在 `labels` 中的顺序。

### 旧版扁平规则

1.3.0 之前，`labels` 的每一项是一条规则（`provider` / `model` / `name` / `badge` / `color`），同一模型有多个胶囊就要写多条。旧格式仍会被读取：Host 在加载配置时把同一目标的规则折叠成一个模型组，保存后写成新的分组结构，不需要手动迁移。折叠后，同一目标的胶囊一起位于该目标首次出现的位置，因此如果旧配置把一条「全部模型」规则夹在同一模型的规则之间，这些胶囊在组内会相邻，不再与它交错。

## 工作原理

徽标配置从 profile 补丁传到浏览器：

1. `cordis.patch.yml` 设置 `labels` 字段（模型组数组，或旧版扁平规则）。
2. Host `Config` 校验配置，并用 schema transform 把旧版扁平规则折叠成模型组；`labels` 标记为 volatile。
3. `settings.describe` 只投影 volatile 字段。
4. 浏览器的 `configForms` 服务镜像这份投影。
5. 标签与配置页读取 `ctx.configForms.get('model-badge')` 并订阅其快照，因此保存后两者都即时重渲染。

配置页经 `plugins.bundle.config` 以包名注册，并从插件自己的 `model-badge` 语言命名空间经 `ctx.locale.bind()` 读取文案，因此切换 Harness 界面语言时，配置页的文案、占位符和保存状态一起切换；provider 与模型名按 Host 目录的原样显示。配置页的 provider/model 下拉通过 `remote.models.catalog()` 读取模型目录；客户端插件把这个 `models` 远程命名空间声明为 `remote:models`。目录请求失败时，下拉回退为文本框，配置页记录一条警告；保存仍可用。目录里已不存在的 provider 或 model 会保留为选项并标注「不在当前目录」，不会被清空。

`index.js` 关闭本条目自动生成的表单（`settings.configure({ auto: false }, ctx.fiber)`），让 `labels` 字段在插件界面中只经配置页编辑。

胶囊的几何与色调复制自 Harness 自带的标签样式表（`border-radius:999px`、`padding:1px 8px`、`font-size:11px`、`line-height:17px`、`color-mix(... 10%, transparent)`）；内置色调引用 `--dsw-alias-*` 主题变量，自定义 CSS 颜色按配置原样使用。因此胶囊与选择器自绘的角标外观一致。

胶囊样式与页面样式都是常量。`apply` 在 `ctx.effect` 里安装胶囊样式表、插件卸载时移除；页面只在自己挂载期间安装自己的样式表，因此仅加载模块（尚未 apply 或挂载）时不会向文档写入任何内容。

## 已知限制

- **标签槽位以 `priority: -1` 占用**：`conversation.input.model.label` 是 `single` 槽位，插件启用期间始终占用它，与是否配置模型组无关；`priority: -1` 的注册会遮蔽默认优先级的占用者。若注册被拒绝，失败会写入日志，选择器保留自己的回退渲染。
- **目录角标不会作为回退显示**：即使模型没有命中任何模型组也是如此；例如 DeepSeek 列表为某个模型下发的版本标记不会显示。
- **胶囊只读**：该槽位只承载内联内容；点击、焦点与选择仍归模型选择器。
- **本插件自绘胶囊，不使用宿主的 `Tag` 组件**：运行时 import 会把一个纯外观细节绑到 Harness 的模块表与版本上，版本不匹配时整条标签会变空。

## 文件结构

| 文件 | 角色 |
|---|---|
| `index.js` | Host 侧：声明 `Config`（含把旧扁平规则折叠为模型组的 schema transform），关闭自动生成的通用表单 |
| `labels.js` | 把旧版扁平规则和模型组统一折叠为模型组的纯函数，供 Host schema 与测试复用 |
| `client.js` | 浏览器侧：启用即占用模型标签槽位、读配置、按模型组绘制胶囊，注册配置页入口及其语言字典 |
| `client.settings.js` | 配置页，包内 client chunk，经 `require.async` 按需加载 |
| `test/bundle-shape.test.js` | 检查每个 bundle 开头的注册语句、其 id 与 factory，以及两个 bundle 在同一次加载中一起执行时都能成功注册（`npm test`） |
| `test/client-contract.test.js` | 检查客户端的 `remote:models` 声明与标签槽位上的分组胶囊、配置页经 `remote.models.catalog()` 读取模型目录、同一模型组添加多个胶囊并保存为分组结构，以及目录加载失败时的警告与文本框回退（`npm test`） |
| `test/labels.test.js` | 检查旧版扁平规则折叠为模型组、分组输入的幂等性与混合格式归一化（`npm test`） |
| `cordis.patch.yml` | 挂载插件用的 bundle patch |
| `locale/*.json` | 显示名称与描述 |
| `icon.svg` | 插件图标 |

两个浏览器 bundle 都以 `window.__ModuleLoader__.load({ id, factory })` 开头，这是 Harness 接收客户端代码的唯一注册形式；任一 bundle 的开头注册发生变化时 `npm test` 会失败。`dsh.client.inject` 只决定插件激活顺序；运行时依赖以 bundle 自身声明的 import 为准。

## 发布

发布走 `.github/workflows/release.yml`：推送 `v*` 标签，或在 Actions 里对已有标签手动触发 `Release` workflow。工作流会在 Node 24 上跑测试、校验标签与 `package.json` 的 version 一致，然后通过 npm Trusted Publishing（OIDC，不需要 `NPM_TOKEN`）执行 `npm publish`。

已有标签可手动触发：`gh workflow run release.yml -f tag=v1.3.0`。

发版时先更新 `package.json` 的 version 和 `CHANGELOG.md`，提交后打 `vX.Y.Z` 标签并推送。`CI` workflow 在 push 到 `main` 和 pull request 时运行测试。npm 包的 Trusted Publisher 设置里需要关联本仓库的 `release.yml`。

## 许可证

MIT。
