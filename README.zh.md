# dsh-model-badge

在 DeepSeek Harness 输入区的模型选择器里，为模型名称添加可配置的版本徽标。

[English](README.md) | 中文

---

## 它做什么

插件启用期间，输入区模型名上的徽标由它独占：它无条件占用模型标签座位，为每条匹配的规则画一个小
胶囊 —— 形状和色调取自 Harness 自带的标签组件 —— 除此之外不画任何东西。

这是有意的立场，不是遗漏：插件不跟随 Harness 的默认徽标策略，而是替换它。目录角标与你自己配置的
胶囊是两种不同的声明，输入区绝不能把它们混为一谈。

三条行为约定：

- **启用即接管徽标**：即使规则为空，插件也占用标签座位 —— 这正是压制选择器自带渲染（目录名 + 目录
  声明的角标）的手段。规则为空时，所有模型都不显示任何胶囊；没有规则命中的模型显示裸目录名。
- **只显示配置出来的胶囊**：目录的 `model.badge` 被压制而不是照搬，模型只有在命中规则时才出现胶囊。
  想恢复官方角标，停用本插件。
- **一个模型可以有多个徽标**：每条匹配的规则渲染一个胶囊，按配置顺序排在名称之后。官方目录每个模型
  只带一个可选角标，多个是本插件的扩展。

## 安装

```sh
dsh plugin --profile <名字> add dsh-model-badge
```

安装后打开该 bundle 的详情页（侧栏 **插件** → **已安装** → **dsh-model-badge**）配置：添加规则、
从下拉里选 provider 和模型、填写胶囊文字、挑选色调，右侧实时预览。改完点保存即时
生效，无需重启。配置页是独立的客户端产物，第一次打开时才加载。

也可以直接写 profile 的 `cordis.patch.yml`：

```yaml
- id: model-badge
  config:
    labels:
      - provider: deepseek-official
        model: deepseek-flash
        badge: '1017'
      - provider: deepseek-account
        model: deepseek-v4-pro
        badge: Pro
        color: success
```

两种方式改的是同一份配置，界面保存后会出现在这个文件里。

## 规则字段

| 字段 | 必填 | 说明 |
|---|---|---|
| `provider` | 是 | provider id，即 profile 里 `providers` 的键 |
| `model` | 否 | 精确 model id；省略表示该 provider 下全部模型 |
| `name` | 否 | 精确目录显示名，用来区分同名模型 |
| `badge` | 是 | 胶囊文字。`'1017'` 要带引号，否则 YAML 会解析成数字 |
| `color` | 否 | 见下，默认 `info` |

`color` 三种写法：

| 写法 | 例子 | 效果 |
|---|---|---|
| 色调名 | `info` `success` `warning` `danger` `neutral` | Harness 标签色调：彩色文字 + 同色 10–12% 底色；`neutral` 用平台底色 |
| 主题变量 | `--dsw-alias-state-success-primary` | 该变量作文字色，配 `info` 底色 |
| CSS 颜色 | `#c026d3` | 该颜色作文字色，配 `info` 底色 |

五个色调都对齐 Harness 标签组件自身的色调 —— `neutral` 用平台底色填充而不是半透明着色，
与产品的 neutral 标签一致 —— 因此这里画出的胶囊与选择器自己画的外观无法区分。色调与主题
变量都会随深/浅色主题自动切换。

匹配是按模型逐条求值的，不是「一条规则命中就停」：凡是 `provider` 相同、且 `model` /
`name` 未填或相等的规则，各渲染一个胶囊。因此只写 `provider` 的规则会给该 provider 下
的每个模型都加徽标。

## 工作原理

```
cordis.patch.yml 的 labels
  → Host Config（labels 标记 .volatile()）
    → settings.describe 投影（只投影 volatile 字段）
      → 浏览器 configForms 镜像
        → ctx.configForms.get('model-badge')
          → 胶囊与配置页的预览共同订阅；改动即时重渲染，无需重启
```

胶囊的几何与色调抄自 Harness 自带的标签样式表（`border-radius:999px`、`padding:1px 8px`、
`font-size:11px`、`line-height:17px`、`color-mix(... 10%, transparent)`），所以外观与官方
标签无法区分。占用座位会整体替换选择器自己的渲染：标签就是目录名后跟配置的胶囊，选择器自带的目录
角标完全不画。插件不 import 任何 Harness Client 包 —— 胶囊由插件自己绘制，样式只用
`--dsw-alias-*` 主题变量。`dsh.client.inject` 只决定插件激活顺序，不是运行时依赖。

## 已知限制

- **本插件无条件接管模型标签座位。** `conversation.input.model.label` 是 `single` slot，选择器
  只在该座位无人占用时才渲染自己的兜底内容。插件启用期间始终以 `priority: -1` 占用它 —— 有规则与否
  都一样 —— 因为正是这次占用压制了目录角标。若将来又有官方占用者以默认优先级出现，它保有座位；
  占用被拒会写日志，输入区保留官方标签，而不是整个消失。

- **插件启用期间官方角标不可见。** 目录的 `model.badge`（例如 DeepSeek 列表下发的版本标记）是
  有意不画的，即使该模型没有匹配的规则：插件是徽标的唯一来源，"什么都不显示"必须与"宿主的标记"
  区分得开。想恢复官方角标就停用本插件；想显示等价胶囊就给对应模型加一条规则。

- **胶囊是文字，不是操作。** 该座位只承载内联内容；点击、焦点与选择仍归模型选择器。

- **胶囊由插件自绘，不用宿主的 `Tag` 组件。** 几何与每个色调都复制自 Harness 标签样式表，外观
  完全一致 —— 但插件不 import 任何 Harness Client 包。这是有意的解耦：多徽标列表本身已是官方
  单角标模型的扩展，而运行时 import 会把一个纯外观细节绑到 Harness 的模块表与版本上，版本不匹配
  时是整条标签变空，而不只是颜色变了。

- **规则在配置文件，不在自动生成的设置表单里。** `labels` 是 volatile 字段，改动即时生效。
  本插件自带配置页（`plugins.bundle.config`），位于侧栏「插件」页面里该 bundle 的
  详情页。`index.js` 为本条目关掉自动生成的表单（`settings.configure({ auto: false })`），
  避免同一个字段被两套界面编辑。

- **配置页文案跟随界面语言。** 配置页从插件自己的 `model-badge` 语言命名空间、经
  `ctx.locale.bind()` 读取，因此切换 Harness 界面语言时，标签、占位符和保存状态一起切换。
  provider 与模型名不翻译，按 Host 目录里的原样显示。

- **样式分两处持有。** 胶囊样式与页面样式都是常量：`apply` 在 `ctx.effect` 里安装胶囊
  样式表、插件卸载时移除；页面只在自己挂载期间安装自己的样式表。模块仅仅是加载、未生效时
  不会向文档写入任何东西。

- **每个浏览器 bundle 都以自身的注册语句开头。** Harness 只把客户端代码当作
  `window.__ModuleLoader__.load({ id, factory })` 注册来加载，因此两个 bundle 都以这条语句开头，
  模块说明写进注册内部；任一 bundle 的开头注册发生变化时 `npm test` 会失败。

已在 `@deepseek-ai/dsh-desktop-runtime` **0.2.2-rc.5** 上验证。

## 文件结构

| 文件 | 角色 |
|---|---|
| `index.js` | Host 侧：声明 `Config`，关闭自动生成的通用表单 |
| `client.js` | 浏览器侧：启用即占用座位、读配置、绘制配置的胶囊，注册配置页入口，并提供两侧共用的文案 |
| `client.settings.js` | 配置页，包内 client chunk，经 `require.async` 按需加载 |
| `test/bundle-shape.test.js` | 检查每个 bundle 开头的注册语句、其 id 与 factory，以及两个 bundle 拼成同一个 batch 时都能送达注册（`npm test`） |
| `cordis.patch.yml` | 挂载插件用的 bundle patch |
| `locale/*.json` | 显示名称与描述 |
| `icon.svg` | 插件图标 |

## 许可证

MIT。
