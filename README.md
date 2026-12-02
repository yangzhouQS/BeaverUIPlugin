# BeaverUIPlugin

Beaver UI 组件库的 JetBrains IDE（IDEA / WebStorm）开发辅助插件。

## 功能

| 能力 | 入口 | 生效文件 |
| --- | --- | --- |
| **标签补全**——输入 `<b-` 弹出全部 105 个组件标签 | 输入时自动 / Ctrl+Space | .vue 模板段 / .html / .xml |
| **属性名补全**——标签内空格 + Ctrl+Space 弹出该组件**全部属性**（去重后 1648 条） | Ctrl+Space | 同上 |
| **属性值候选**——`type=""` 引号内弹出枚举值（如 primary/success/…），布尔属性给出 true/false | Ctrl+Space | 同上 |
| **插槽补全**——`<b-panel #` 弹出插槽伪属性（#default / #tool / …） | Ctrl+Space | .vue 模板段 / .html |
| **TSX 补全**——标签名 / 属性名 / 属性值，`{{ }}` 插槽对象内弹出 `slotName: () => ` 候选 | Ctrl+Space | .tsx / .jsx / .vue script |
| **全局指令**——任意标签可提示 v-loading / v-auto-tip / v-highlight-query / v-infinite-scroll 及配套属性 | Ctrl+Space | 同上 |
| **组件速查文档**——标签名上弹出完整 API 表（属性/事件/插槽/暴露），插槽属性上弹出插槽写法对照 | Ctrl+Q | .vue / .html / **.tsx** |
| **属性候选弹窗**——任意属性位置弹出全部候选值，选中直接写入引号内 | **Ctrl+Alt+Q** | .vue / .tsx（含空引号） |
| **代码模板**——每个标签都有「标记形态 + TSX 形态」骨架（213 条），展开即为格式化代码 | 缩写 + Tab | 标记形态：.vue 模板段 / .html；TSX 形态：.tsx / .jsx / .vue `<script lang="tsx">` |
| **在线文档跳转**——文档弹窗与候选弹窗均可跳转组件官网 | 点击链接 / 选末项 | beaver-ui.yearrow.com |

## 代码模板（Live Templates）

每个 `b-*` 标签都有两份骨架（含 Option、TabPane、FormItem 这类子组件），由同一份源码生成，展开即为格式化好的代码：

| 形态 | 缩写 | 展开结果 | 生效位置 |
| --- | --- | --- | --- |
| 标记形态 | `b<组件名>`，如 `bTableAsync` | Vue 模板语法 | .vue `<template>`、.html、.xml |
| TSX 形态 | `b<组件名>Tsx`，如 `bTableAsyncTsx` | Vue JSX 语法（插槽写成 `{{ name: () => ... }}`） | .tsx、.vue `<script lang="tsx">`（`.jsx` 见下方说明） |

缩写由标签名机械得出（`b-table-async` → `bTableAsync` / `bTableAsyncTsx`），共 106 × 2 条；另有脚本语句模板 `bMessage`（展开为 `BMessage.success('$X$')`）。

- `$X$` 是展开后的输入点；没有输入点的简单组件把光标留在标签内，可直接 Ctrl+Space 补全属性
- TSX 形态由标记源码自动转换：`:a="b"` → `a={b}`、`@query-change` → `onQueryChange`、`<template #footer>` → `{{ footer: () => ... }}`、`v-for` → `.map()`；带参数的插槽补类型标注（`#item="{ row }"` → `item: ({ row }: any) => ...`），与项目里的 TSX 写法一致，也避免严格模式下的隐式 any
- 表格套件（TableOnly / TableAsync / TableReport / TableEdit / TreeTable）的骨架内联了列配置和插槽，展开即是可渲染的基础结构
- 生成时会用 Vue / TypeScript 编译器校验两种形态的语法，并逐个核对属性、事件、插槽名是否存在于组件数据，写错即生成失败

骨架源码在 `scripts/live-templates.mjs` 的 `CURATED`，只写 Vue 模板语法一份；没有手工骨架的新标签会按数据自动生成最小骨架。

## 模板生效范围（context）

context ID 以 IDE 2024.2 发行版内置 liveTemplates 实测校准（`TSX` / `JSX` 是平台从未注册的无效 ID，写了不会生效）：

| 形态 | 生效 context |
| --- | --- |
| 标记形态 | `HTML`、`XML`、`VUE_TEMPLATE`（.vue 模板段） |
| TSX 形态 | `TSX_HTML`、`JSX_HTML`（.tsx / .jsx 的 JSX 区）、`VUE_SCRIPT`（.vue `<script lang="tsx">` 段） |
| 脚本语句（bMessage） | `VUE_SCRIPT`、`TS_STATEMENT` / `JS_STATEMENT` 及 TOP_LEVEL 变体 |

标记形态不再挂到 TSX / JSX 上下文：每个标签都有对应的 TSX 形态，避免在 .tsx 里展开出 `<template #slot>` 这类 JSX 不认的语法。

TSX 形态按 TypeScript 写法生成，插槽参数带 `: any` 标注。`.jsx` 是纯 JavaScript，在其中展开带插槽参数的模板（如表格套件、列表、弹窗）会多出类型标注，需要手动删掉。

写入 XML 时换行编码为 `&#10;`，并开启「按代码风格重新格式化」——XML 解析器会把属性值里的真实换行归一成空格，直接写会让多行模板在 IDE 里被压成一行。

## 安装

1. 下载 [Releases](https://github.com/yangzhouQS/BeaverUIPlugin/releases) 中的 `BeaverUIPlugin-x.y.z.zip`
2. IDE → Settings → Plugins → ⚙ → **Install Plugin from Disk…** → 选择 zip → 重启

依赖：IDE 内置 Vue 插件（WebStorm 自带；IDEA 需装 Vue.js 插件）。

## 版本

- **1.1.0**：Live Templates context 修复（TSX/JSX 无效 ID → TSX_HTML/JSX_HTML/TS_STATEMENT 实测校准，.tsx 中可正常展开；bMessage 改脚本语句形态）。数据全量对齐 beaver-ui 1.0.1——**105 个标签 / 1648 条属性 / 221 个插槽名 / 34 条指令**（旧版仅 44 组件且只收录带枚举值的属性）。
  - **属性名补全全覆盖**：所有属性（含无枚举值的）均参与模板属性名补全；TSX 属性名/属性值补全同步扩容
  - **插槽补全（新增）**：模板内 `<b-panel #` + Ctrl+Space 弹出插槽伪属性；TSX 在标签的 `{{ }}` 插槽对象内弹出 `slotName: () => ` 候选
  - **全局指令补全（新增）**：任意标签可提示 `v-loading` / `v-auto-tip` / `v-highlight-query` / `v-infinite-scroll` 及配套属性
  - **速查文档扩容**：Ctrl+Q 覆盖全部 106 标签（含 Exposes 暴露表），插槽属性上可查看插槽写法对照
  - **Live Templates 重做**：全部 106 个标签各有标记形态与 TSX 形态（213 条，此前 44 条且仅 10 条 TSX）；多行模板换行改用 `&#10;` 编码（此前在 IDE 里被压成一行）并按代码风格重新格式化；TSX 形态由标记源码自动转换，生成时校验语法与属性 / 事件 / 插槽名；修正 TableReport / TreeTable 的属性名、ListAsync 的 `item-key`、FlexBox 内嵌 `<script setup>`、AvatarGroup 的属性；插槽补全去掉混入的标注文字；缩写 `bDateRange` 改为 `bDateRangePicker`
  - **数据流水线**：改由 beaver-ui 数据集（`data/beaver-ui@1.0.1.json`）+ `component.ts` 注册表驱动，组件库升级后 `node scripts/gen-plugin-data.mjs` 一键重新对齐
- **1.0.0**：数据快照对应 beaver-ui 1.0.0（44 组件）；兼容 IDEA/WebStorm 2023.1+

## 致谢

基于 [ElementPlugin](https://github.com/jiaolong1021/ElementPlugin)（element-ui 插件，已停止维护）二次开发重构，感谢原作者 shenjiaolong1021。
