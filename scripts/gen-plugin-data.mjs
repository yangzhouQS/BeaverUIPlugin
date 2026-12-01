// beaver-ui 数据集 → IDEA 插件三件套数据（ElementTagConstant / DocumentConstant / live templates）
// 用法：node scripts/gen-plugin-data.mjs
// 数据源：data/beaver-ui@1.0.1.json（beaver-ui-mcp `npm run dataset:build` 从文档站提取）
//        + beaver-ui/src/component.ts（B* 注册表 → b-* 标签的权威来源）
// 产物：src/main/java/.../xml/ElementTagConstant.java（属性候选 + 插槽 + 全局指令）
//       src/main/java/.../document/DocumentConstant.java（Ctrl+Q 速查 HTML）
//       src/main/resources/beaver.xml（Live Templates：template + tsx 双形态）
import fs from 'node:fs'
import path from 'node:path'
import url from 'node:url'
import { buildLiveTemplates, slotName } from './live-templates.mjs'

const HERE = path.dirname(url.fileURLToPath(import.meta.url))
const OUT_DIR = path.resolve(HERE, '..', 'src', 'main')

// ============ 配置 ============
const sourceConfig = JSON.parse(fs.readFileSync(path.resolve(HERE, '..', 'data', 'source.json'), 'utf-8'))
const datasetPath = path.resolve(HERE, '..', sourceConfig.dataset)
const componentTsPath = path.resolve(HERE, '..', sourceConfig.componentTs)
const SITE = sourceConfig.docsSite ?? 'https://beaver-ui.yearrow.com'
const SNAPSHOT = 'beaver-ui 1.0.1'

const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf-8'))
const componentTs = fs.readFileSync(componentTsPath, 'utf-8')

// ============ 标签注册表 ============
// component.ts 中的 B* 标识符 → b-* 标签。注意 BAlert 这类「单驼峰」直接跑通用
// camelToKebab 会得到 balert（B 前无小写边界），必须先剥掉首字母 B。
const ids = [...new Set(componentTs.match(/\bB[A-Z][A-Za-z0-9]*\b/g) ?? [])]
const camelToKebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
const registryOrder = []
for (const id of ids) {
  const tag = 'b-' + camelToKebab(id.replace(/^B/, ''))
  if (!registryOrder.includes(tag)) registryOrder.push(tag)
}
const registry = new Set(registryOrder)

// 套件页：页面主标签不在注册表（文档的是一组壳组件），通用子表复制到全部壳标签
const KIT_SPECIAL = {
  'table-kit': ['b-table-only', 'b-table-async', 'b-table-report', 'b-tree-table', 'b-table-edit'],
  'list-kit': ['b-list-only', 'b-list-async', 'b-list-report'],
}
// 指令文档页：不产出标签数据，属性并入全局指令候选
const DIRECTIVE_PAGES = ['loading', 'auto-tip', 'highlight-query']

const norm = (s) =>
  s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase()

const escHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const cleanDescribe = (s) => (s ?? '').replace(/\^new\b/gi, '').replace(/\^\s*$/, '').trim()

/** 成员属性名归一：model-value / v-model → v-model */
function memberName(name, isEvent) {
  let n = (name ?? '').trim()
  if (n.includes('/')) {
    const parts = n.split('/').map((p) => p.trim())
    n = parts.includes('v-model') ? 'v-model' : parts[0]
  }
  return isEvent ? '@' + n : n
}

/** 属性候选值：类型串按 | 拆分取 'x' 引号项；boolean → true/false；函数类型无候选 */
function candidatesOf(member) {
  const type = (member.type ?? '').trim()
  if (!type) return []
  if (/=>|function/i.test(type)) return []
  if (/^boolean\b/.test(type)) return ['true', 'false']
  const values = type
    .split('|')
    .map((part) => {
      const m = part.trim().match(/^'([^']*)'$/)
      return m ? m[1] : null
    })
    .filter((v) => v !== null && v !== '' && v !== 'deprecated' && !/^\(.+\)$/.test(v) && v.length <= 24)
  return [...new Set(values)].slice(0, 12)
}

// ============ 解析数据集 → 标签数据 ============
const pages = dataset.components
const pageNames = new Set(pages.map((p) => p.name))
const tagData = new Map() // tag → { page, attrs[], events[], slots[], exposes[] }

function emitTag(tag, pageEntry, sub) {
  tagData.set(tag, {
    page: pageEntry.name,
    attrs: dedupeRaw([
      ...(sub.attributes ?? []),
      ...((sub.attributes ?? []).length ? [] : []),
    ]),
    events: dedupeRaw(sub.events ?? []),
    slots: dedupeRaw(sub.slots ?? []),
    exposes: dedupeRaw(sub.exposes ?? []),
  })
}

function dedupeRaw(list) {
  const map = new Map()
  for (const item of list) map.set(item.name, item)
  return [...map.values()]
}

// --- pass 1：每个页面先认领自己的主标签（b-<page>）---
const mainAssign = new Map() // 页面 → { tag, subName }
for (const pageEntry of pages) {
  if (!['component', 'config'].includes(pageEntry.kind)) continue
  if (KIT_SPECIAL[pageEntry.name]) continue
  const mainTag = `b-${pageEntry.name}`
  if (!registry.has(mainTag)) continue
  const subs = pageEntry.subComponents ?? []
  const mainSub = subs.find((s) => norm(s.name) === pageEntry.name) ?? subs[0]
  if (!mainSub) continue
  if (tagData.has(mainTag)) continue
  emitTag(mainTag, pageEntry, mainSub)
  mainAssign.set(pageEntry.name, { tag: mainTag, subName: mainSub.name })
}

// --- pass 2：子组件标签 ---
for (const pageEntry of pages) {
  if (!['component', 'config'].includes(pageEntry.kind)) continue
  const page = pageEntry.name
  if (page === 'config-provider') continue // 其余子表为跨组件配置残留
  if (KIT_SPECIAL[page]) continue
  const main = mainAssign.get(page)
  for (const sub of pageEntry.subComponents ?? []) {
    const sk = norm(sub.name)
    if (main && sk === norm(main.subName)) continue
    if (pageNames.has(sk)) continue // 该子名是另一个文档页，标签归那个页面
    const candidates = [`b-${sk}`, `b-${page}-${sk}`]
    const tag = candidates.find((t) => registry.has(t) && !tagData.has(t))
    if (!tag) continue
    emitTag(tag, pageEntry, sub)
  }
}

// --- pass 3：套件页复制（通用子表为底，特定子表覆盖）---
for (const [page, tags] of Object.entries(KIT_SPECIAL)) {
  const pageEntry = pages.find((p) => p.name === page)
  if (!pageEntry) continue
  const generic = (pageEntry.subComponents ?? [])[0]
  if (!generic) continue
  const extraSubs = (pageEntry.subComponents ?? []).slice(1)
  for (const tag of tags) {
    if (!registry.has(tag)) continue
    const specific = extraSubs.find((sub) => norm(sub.name) && tag.endsWith(`-${norm(sub.name)}`))
    emitTag(tag, pageEntry, {
      name: tag,
      attributes: dedupeRaw([...(generic.attributes ?? []), ...(specific?.attributes ?? [])]),
      events: dedupeRaw([...(generic.events ?? []), ...(specific?.events ?? [])]),
      slots: dedupeRaw([...(generic.slots ?? []), ...(specific?.slots ?? [])]),
      exposes: dedupeRaw([...(generic.exposes ?? []), ...(specific?.exposes ?? [])]),
    })
  }
}

// ============ 全局指令候选 ============
const directives = []
for (const name of DIRECTIVE_PAGES) {
  const pageEntry = pages.find((p) => p.name === name)
  for (const member of pageEntry?.subComponents?.[0]?.attributes ?? []) {
    directives.push({ name: memberName(member.name, false), candidates: candidatesOf(member) })
  }
}
// v-infinite-scroll：beaver-ui 保留的 EP 同源指令（无文档页）
directives.push(
  { name: 'v-infinite-scroll', candidates: [] },
  { name: 'infinite-scroll-disabled', candidates: ['true', 'false'] },
  { name: 'infinite-scroll-delay', candidates: [] },
  { name: 'infinite-scroll-distance', candidates: [] },
  { name: 'infinite-scroll-immediate', candidates: ['true', 'false'] },
)

// ============ 生成 1) ElementTagConstant.java ============
const javaEsc = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
const candArr = (list) => `new String[]{${list.map((v) => `"${javaEsc(v)}"`).join(', ')}}`

function genTagConstant() {
  const tagBlocks = []
  const slotBlocks = []
  for (const [tag, data] of tagData) {
    const attrEntries = []
    for (const member of data.attrs) {
      const name = memberName(member.name, false)
      if (!name || name === 'null') continue
      attrEntries.push(`      m.put("${javaEsc(name)}", ${candArr(candidatesOf(member))});`)
    }
    if (attrEntries.length === 0) continue
    tagBlocks.push(`    // ${tag}（${data.page}）
    {
      LinkedHashMap<String, String[]> m = new LinkedHashMap<>();
${attrEntries.join('\n')}
      TAG_CONSTANT.put("${tag}", m);
    }`)
    // 插槽名归一后再写入：文档行里混有「[已废弃] (deprecated 起)」「(2.13.0 起)」等标注和跳转链接
    const slots = [...new Set(data.slots.map((s) => slotName(s.name)).filter(Boolean))]
    if (slots.length) {
      slotBlocks.push(
        `    TAG_SLOTS.put("${tag}", new String[]{${slots
          .slice(0, 12)
          .map((n) => `"${javaEsc(n)}"`)
          .join(', ')}});`,
      )
    }
  }
  const directiveEntries = directives.map((d) => `    TAG_DIRECTIVES.put("${javaEsc(d.name)}", ${candArr(d.candidates)});`)
  return `package com.yearrow.beaverui.xml;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * b-* 标签属性候选 + 插槽名 + 全局指令（自动生成：scripts/gen-plugin-data.mjs ← beaver-ui 数据集）
 * 数据快照：${SNAPSHOT}（${tagData.size} 个标签 / ${directives.length} 条全局指令）
 *
 * TAG_CONSTANT：标签 → 全部属性（候选值为空数组时仅参与属性名补全，不参与值补全）
 * TAG_SLOTS：标签 → 插槽名（#xxx 伪属性与 v-slot 补全用）
 * TAG_DIRECTIVES：全局指令及配套属性（任意标签可用）
 */
public final class ElementTagConstant {
    public static final Map<String, Map<String, String[]>> TAG_CONSTANT = new LinkedHashMap<>();
    /** 标签 → 插槽名列表（<template #xxx> 补全用） */
    public static final Map<String, String[]> TAG_SLOTS = new LinkedHashMap<>();
    /** 全局指令及配套属性（任意标签可用） */
    public static final Map<String, String[]> TAG_DIRECTIVES = new LinkedHashMap<>();

    static {
${tagBlocks.join('\n\n')}
${slotBlocks.join('\n')}

${directiveEntries.join('\n')}
    }

    private ElementTagConstant() {}
}
`
}

// ============ 生成 2) DocumentConstant.java ============
function genDocConstant() {
  const fields = []
  for (const [tag, data] of tagData) {
    const url = `${SITE}/component/${data.page}`
    const parts = []
    const section = (title, rows, kind) => {
      if (!rows.length) return
      const head =
        kind === 'events'
          ? '<tr><th>事件名</th><th>说明</th><th>回调参数</th></tr>'
          : kind === 'slots'
            ? '<tr><th>插槽名</th><th>说明</th></tr>'
            : kind === 'exposes'
              ? '<tr><th>方法/属性</th><th>说明</th><th>类型</th></tr>'
              : '<tr><th>参数</th><th>说明</th><th>类型</th><th>可选值</th><th>默认值</th></tr>'
      const body = rows
        .map((r) => {
          const nm = memberName(r.name, kind === 'events').replace(/^@/, '')
          const dep = r.deprecated ? ' <b style="color:#f56c6c">[已废弃]</b>' : ''
          const since = r.since ? ` <i>(${r.since} 起)</i>` : ''
          const escName = escHtml(nm) + dep + since
          if (kind === 'events') return `<tr><td>${escName}</td><td>${escHtml(cleanDescribe(r.description))}</td><td>${escHtml(r.type ?? '')}</td></tr>`
          if (kind === 'slots') return `<tr><td>${escName}</td><td>${escHtml(cleanDescribe(r.description))}</td></tr>`
          if (kind === 'exposes') return `<tr><td>${escName}</td><td>${escHtml(cleanDescribe(r.description))}</td><td>${escHtml(r.type ?? '')}</td></tr>`
          const cands = candidatesOf(r).filter((v) => v !== 'true' && v !== 'false')
          return `<tr><td>${escName}</td><td>${escHtml(cleanDescribe(r.description))}</td><td>${escHtml(r.type ?? '')}</td><td>${escHtml(cands.join(' / ') || '—')}</td><td>${escHtml(r.default ?? '—')}</td></tr>`
        })
        .join('')
      parts.push(`<h4>${title}</h4><table><thead>${head}</thead><tbody>${body}</tbody></table>`)
    }
    const title = `b-${data.page}` === tag ? tag : tag
    section('Attributes 属性', data.attrs, 'attrs')
    section('Events 事件', data.events, 'events')
    section('Slots 插槽', data.slots, 'slots')
    section('Exposes 暴露', data.exposes, 'exposes')
    if (parts.length === 0) continue
    const docLink = `<a href='${url}'>查看 ${tag} 在线文档</a>`
    const fieldName = tag.replace(/-/g, '')
    fields.push(
      `    /** ${tag} */\n    public static String ${fieldName} = ${JSON.stringify(docLink)} + "<br>" +\n        ${parts.map((p) => JSON.stringify(p)).join(' +\n        ')};`,
    )
  }
  return `package com.yearrow.beaverui.document;

/**
 * 组件快速文档 HTML（自动生成：scripts/gen-plugin-data.mjs ← beaver-ui 数据集）
 * 数据快照：${SNAPSHOT}
 */
public final class DocumentConstant {
${fields.join('\n\n')}
}
`
}

// ============ 生成 3) beaver.xml live templates ============
// 每个标签产出「标记形态 + TSX 形态」两份模板；源码、打印与校验见 live-templates.mjs
const { xml: templatesXml, stats: templateStats } = buildLiveTemplates({
  tagData,
  directives,
  memberName,
  snapshot: SNAPSHOT,
  // component.ts 位于 <仓库>/packages/beaver-ui/src，借仓库根 node_modules 里的 Vue / TypeScript 编译器
  resolveRoot: path.resolve(componentTsPath, '..', '..', '..', '..'),
})

// ============ 写出 ============
fs.mkdirSync(path.join(OUT_DIR, 'java', 'com', 'yearrow', 'beaverui', 'xml'), { recursive: true })
fs.mkdirSync(path.join(OUT_DIR, 'java', 'com', 'yearrow', 'beaverui', 'document'), { recursive: true })
fs.writeFileSync(path.join(OUT_DIR, 'java', 'com', 'yearrow', 'beaverui', 'xml', 'ElementTagConstant.java'), genTagConstant(), 'utf-8')
fs.writeFileSync(path.join(OUT_DIR, 'java', 'com', 'yearrow', 'beaverui', 'document', 'DocumentConstant.java'), genDocConstant(), 'utf-8')
fs.writeFileSync(path.join(OUT_DIR, 'resources', 'beaver.xml'), templatesXml, 'utf-8')

const totalAttrs = [...tagData.values()].reduce((n, d) => n + d.attrs.length, 0)
const totalSlots = [...tagData.values()].reduce((n, d) => n + d.slots.length, 0)
console.log(`generated: ElementTagConstant.java / DocumentConstant.java / beaver.xml`)
console.log(`标签 ${tagData.size}｜属性 ${totalAttrs}｜插槽 ${totalSlots}｜全局指令 ${directives.length}`)
console.log(
  `Live Templates ${templateStats.total} 条：标记形态 ${templateStats.markup} / TSX 形态 ${templateStats.tsx} / 脚本 ${templateStats.script}` +
    `（手工骨架 ${templateStats.curated}，自动骨架 ${templateStats.skeleton}）`,
)
