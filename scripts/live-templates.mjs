// Live Templates 生成：单一来源 → 双形态产物
//
// 每个组件只维护一份 Vue 模板语法的源码（下方 CURATED），由同一套打印器输出：
//   - 标记形态 b<Name>      .vue template / .html 中展开
//   - TSX 形态 b<Name>Tsx   .tsx / .jsx / .vue <script lang="tsx"> 中展开
// TSX 形态由标记源码机械转换得到（属性绑定 / 事件名 / 插槽对象 / v-for → map），
// 「所有组件都支持 TSX」由结构保证，而不是靠手工维护第二份。
//
// 写入 XML 的约定（与 IDE 内置 live template 一致）：
//   - 换行写成 &#10;：XML 规范要求解析器把属性值中的换行归一为空格，
//     直接写真实换行会让 IDE 读到压成一行的模板
//   - toReformat="true"：展开后由 IDE 按用户的代码风格重新缩进
import { createRequire } from 'node:module'
import path from 'node:path'

/** 单行宽度上限（CJK 按 2 列计），超出即一属性一行 */
const MAX_WIDTH = 80
const INDENT = '  '
const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
])

const CTX_MARKUP = ['HTML', 'XML', 'VUE_TEMPLATE']
const CTX_TSX = ['TSX_HTML', 'JSX_HTML', 'VUE_SCRIPT']
const CTX_SCRIPT = [
  'VUE_SCRIPT',
  'TS_STATEMENT', 'TS_TOP_LEVEL_STATEMENT',
  'JS_STATEMENT', 'JS_TOP_LEVEL_STATEMENT',
]

// 任意标签都可用的属性（透传 / 结构指令）
const UNIVERSAL_ATTRS = ['class', 'style', 'ref', 'key', 'id', 'v-show', 'v-if', 'v-else', 'v-else-if']
// 组件文档未列出、但会经 attrs 透传到根元素的原生事件
const NATIVE_EVENTS = [
  'click', 'dblclick', 'change', 'input', 'focus', 'blur', 'submit', 'scroll',
  'keydown', 'keyup', 'keypress', 'mouseenter', 'mouseleave', 'mousedown', 'mouseup',
]
// 文档表格不完整的标签：以组件源码 / README 的 props、emits 为准补充校验白名单
const SOURCE_SUPPLEMENT = {
  // search-tree-panel.ts：lazyTreePanelProps / searchTreePanelEmits（文档属性表只有 3 项）
  'b-search-tree-panel': {
    attrs: ['v-model', 'data', 'props', 'page-size', 'searchable', 'reloadable', 'pageable', 'clearable', 'auto-expand',
      'default-expanded-keys', 'placeholder', 'search-placeholder', 'dropdown-width', 'dropdown-height',
      'show-line', 'expand-icon', 'lazy', 'hide-leaf-icon'],
    events: ['load', 'load-search', 'select-change', 'clear', 'reload', 'update:modelValue'],
  },
  // list-async.tsx：emits: ['reload', 'query-change']
  'b-list-async': { events: ['query-change'] },
  // grid 列的标题属性（column-model 以 title 为列标题）
  'b-grid-column': { attrs: ['title'] },
  // grid/props.ts：border?: boolean | 'full' | 'outer' | 'inner' | 'none'
  'b-grid': { attrs: ['border'] },
  // 五个表格壳都声明了 tableData（table-only.tsx / table-edit.tsx / tree-table.tsx），文档通用属性表只列了 data
  'b-table-only': { attrs: ['table-data'] },
  'b-table-edit': { attrs: ['table-data'] },
  'b-tree-table': { attrs: ['table-data'] },
}
// 约定式动态插槽名：由分区配置声明，文档插槽表无法穷举
const DYNAMIC_SLOTS = {
  'b-flex-box': /^item-\d+$/, // item-config[].tag
}

/** 属性值里声明的插槽名（如列配置的 scopedSlot / headerSlot / editSlot: 'name'），同样视为该元素的合法插槽 */
const declaredSlots = (el) => {
  const names = new Set()
  for (const p of el.props) {
    for (const m of (p.value ?? '').matchAll(/\b(?:scopedSlot|headerSlot|editSlot)\s*:\s*['"]([\w-]+)['"]/g)) {
      names.add(m[1])
    }
  }
  return names
}

// ============ 手工维护的组件骨架（Vue 模板语法） ============
// 约定：$X$ 为唯一可编辑变量；$END$ 为结束后光标位置（置于标签内便于直接补全属性）。
// 多行属性值的续行缩进按「相对属性行」保留。
const CURATED = {
  // ---- 基础 ----
  'b-button': `<b-button type="primary">$X$</b-button>`,
  'b-button-group': `
<b-button-group>
  <b-button>上一步</b-button>
  <b-button type="primary">$X$</b-button>
  <b-button>下一步</b-button>
</b-button-group>`,
  'b-link': `<b-link type="primary" :underline="false">$X$</b-link>`,
  'b-icon': `
<b-icon :size="16">
  <Search />
</b-icon>`,
  'b-text': `<b-text tag="p">$X$</b-text>`,
  'b-tag': `<b-tag type="success" effect="light">$X$</b-tag>`,
  'b-check-tag': `<b-check-tag :checked="checked" @change="handleChange">$X$</b-check-tag>`,
  'b-alert': `<b-alert :title="$X$" type="success" show-icon />`,

  // ---- 表单控件 ----
  'b-input': `<b-input v-model="form.$X$" placeholder="请输入" clearable />`,
  'b-input-number': `<b-input-number v-model="form.$X$" :min="0" controls-position="right" />`,
  'b-input-tag': `<b-input-tag v-model="form.$X$" placeholder="请输入后回车" />`,
  'b-select': `
<b-select v-model="form.$X$" placeholder="请选择" clearable>
  <b-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
</b-select>`,
  'b-select-v2': `<b-select-v2 v-model="form.$X$" :options="options" placeholder="请选择" filterable clearable />`,
  'b-option': `<b-option value="1" label="$X$" />`,
  'b-option-group': `
<b-option-group label="$X$">
  <b-option value="1" label="选项一" />
  <b-option value="2" label="选项二" />
</b-option-group>`,
  'b-cascader': `<b-cascader v-model="form.$X$" :options="options" :props="{ checkStrictly: true }" clearable />`,
  'b-cascader-panel': `<b-cascader-panel v-model="form.$X$" :options="options" :props="{ expandTrigger: 'hover' }" />`,
  'b-tree-select': `<b-tree-select v-model="form.$X$" :data="treeData" :props="{ label: 'name' }" clearable />`,
  'b-checkbox': `<b-checkbox v-model="form.$X$">记住我</b-checkbox>`,
  'b-checkbox-button': `<b-checkbox-button value="1">$X$</b-checkbox-button>`,
  'b-checkbox-group': `
<b-checkbox-group v-model="form.$X$">
  <b-checkbox value="1">选项一</b-checkbox>
  <b-checkbox value="2">选项二</b-checkbox>
</b-checkbox-group>`,
  'b-radio': `<b-radio v-model="form.$X$" value="1">选项一</b-radio>`,
  'b-radio-button': `<b-radio-button value="1">$X$</b-radio-button>`,
  'b-radio-group': `
<b-radio-group v-model="form.$X$">
  <b-radio value="1">选项一</b-radio>
  <b-radio value="2">选项二</b-radio>
</b-radio-group>`,
  'b-switch': `<b-switch v-model="form.$X$" active-text="开启" inactive-text="关闭" />`,
  'b-slider': `<b-slider v-model="form.$X$" :min="0" :max="100" show-input />`,
  'b-form': `
<b-form ref="formRef" :model="form" :rules="rules" label-width="100px">
  <b-form-item label="$X$" prop="name">
    <b-input v-model="form.name" placeholder="请输入" clearable />
  </b-form-item>
  <b-form-item>
    <b-button type="primary" @click="handleSubmit">提交</b-button>
    <b-button @click="handleReset">重置</b-button>
  </b-form-item>
</b-form>`,
  'b-form-item': `
<b-form-item label="$X$" prop="name">
  <b-input v-model="form.name" placeholder="请输入" clearable />
</b-form-item>`,
  'b-date-picker': `
<b-date-picker
  v-model="form.$X$"
  type="daterange"
  start-placeholder="开始时间"
  end-placeholder="结束时间"
/>`,
  'b-date-picker-panel': `<b-date-picker-panel v-model="date" type="date" $END$ />`,
  'b-calendar': `<b-calendar v-model="date" $END$ />`,
  'b-date-range-picker': `
<b-date-range-picker
  v-model="range"
  :shortcuts="['month', 'quarter', 'year']"
  default-shortcut="month"
/>`,
  'b-time-picker': `<b-time-picker v-model="form.$X$" placeholder="选择时间" $END$ />`,
  'b-time-select': `
<b-time-select
  v-model="form.$X$"
  start="08:00"
  step="00:30"
  end="18:00"
  placeholder="选择时间"
/>`,
  'b-color-picker': `<b-color-picker v-model="form.$X$" show-alpha $END$ />`,
  'b-color-picker-panel': `<b-color-picker-panel v-model="form.$X$" $END$ />`,
  'b-transfer': `<b-transfer v-model="form.$X$" :data="transferData" :titles="['待选', '已选']" filterable />`,
  'b-upload': `
<b-upload
  action="/api/upload"
  :headers="uploadHeaders"
  :on-success="handleUploadSuccess"
  :on-error="handleUploadError"
  drag
>
  <b-button type="primary">点击上传</b-button>
  <template #tip>
    <div class="upload-tip">支持 jpg / png，单个文件不超过 10MB</div>
  </template>
</b-upload>`,

  // ---- 布局 / 容器 ----
  'b-box': `
<b-box padding-size="default" border>
  $X$
</b-box>`,
  'b-panel': `
<b-panel title="$X$" border>
  <template #tool>
    <b-button type="primary" link>更多</b-button>
  </template>
  <p>面板内容</p>
</b-panel>`,
  'b-tool-bar': `
<b-tool-bar :filter-gutter="8" divider>
  <template #filter>
    <b-col :span="8">
      <b-filter-item label="$X$" label-width="80px">
        <template #default="{ id }">
          <b-input :id="id" v-model="form.keyword" placeholder="请输入" clearable />
        </template>
      </b-filter-item>
    </b-col>
  </template>
  <template #tool>
    <b-button type="primary" @click="onSearch">查询</b-button>
    <b-button @click="onReset">重置</b-button>
  </template>
</b-tool-bar>`,
  'b-filter-item': `
<b-filter-item label="$X$" label-width="80px">
  <template #default="{ id }">
    <b-input :id="id" v-model="form.keyword" placeholder="请输入" clearable />
  </template>
</b-filter-item>`,
  'b-flex-box': `
<b-flex-box
  :item-num="2"
  :item-config="[
    { tag: 'item-1', isFixed: false, paddingSize: 'default' },
    { tag: 'item-2', isFixed: true, size: '200px', paddingSize: 'default' },
  ]"
  height="280px"
>
  <template #item-1>
    <div class="pane pane-fluid">流体区（flex: 1）</div>
  </template>
  <template #item-2>
    <div class="pane pane-fixed">固定区 200px</div>
  </template>
</b-flex-box>`,
  'b-flex-line': `
<b-flex-line left-width="50%">
  <span>左区内容</span>
  <template #right>
    <b-button type="primary" link>$X$</b-button>
  </template>
</b-flex-line>`,
  'b-divider': `
<b-divider v-model="folded" foldable title="折叠区">
  $X$
</b-divider>`,
  'b-row': `
<b-row :gutter="12">
  <b-col :span="12">
    <div class="pane">$X$</div>
  </b-col>
  <b-col :span="12">
    <div class="pane">右栏</div>
  </b-col>
</b-row>`,
  'b-col': `
<b-col :span="12">
  $X$
</b-col>`,
  'b-space': `
<b-space wrap :size="12">
  <b-button type="primary">新增</b-button>
  <b-button>导出</b-button>
</b-space>`,
  'b-scrollbar': `
<b-scrollbar max-height="240px">
  $X$
</b-scrollbar>`,
  'b-skeleton': `
<b-skeleton :rows="3" animated>
  <template #template>
    <b-skeleton-item variant="image" style="width: 100%; height: 120px" />
    <b-skeleton-item variant="text" style="width: 60%; margin-top: 12px" />
  </template>
</b-skeleton>`,
  'b-skeleton-item': `<b-skeleton-item variant="text" style="width: 60%" $END$ />`,
  'b-navigation': `<b-navigation :routers="routers" $END$ />`,
  'b-config-provider': `
<b-config-provider :locale="zhCn" size="default" :z-index="3000">
  $X$
</b-config-provider>`,
  'b-watermark': `<b-watermark content="Beaver UI" :rotate="-22" :gap="[100, 100]" $END$ />`,
  'b-backtop': `<b-backtop :right="40" :bottom="40" :visibility-height="200" $END$ />`,

  // ---- 数据展示 ----
  'b-avatar': `<b-avatar :size="40" :src="avatarUrl" $END$ />`,
  'b-avatar-group': `
<b-avatar-group collapse-avatars :max-collapse-avatars="3">
  <b-avatar v-for="item in users" :key="item.id" :src="item.avatar" :size="40" />
</b-avatar-group>`,
  'b-badge': `
<b-badge :value="count" :max="99">
  <b-button>消息</b-button>
</b-badge>`,
  'b-progress': `<b-progress :percentage="percent" :stroke-width="8" $END$ />`,
  'b-empty': `<b-empty description="$X$" :image-size="80" />`,
  'b-image': `
<b-image :src="imageUrl" fit="cover" style="width: 120px; height: 120px">
  <template #placeholder>
    <div class="image-slot">加载中…</div>
  </template>
</b-image>`,
  'b-image-viewer': `
<b-image-viewer
  :url-list="urls"
  teleported
  hide-on-click-modal
  @close="onClose"
/>`,
  'b-carousel': `
<b-carousel height="200px" indicator-position="outside">
  <b-carousel-item v-for="item in banners" :key="item.id">
    <img :src="item.url" style="width: 100%; height: 100%; object-fit: cover" />
  </b-carousel-item>
</b-carousel>`,
  'b-carousel-item': `
<b-carousel-item>
  $X$
</b-carousel-item>`,
  'b-timeline': `
<b-timeline>
  <b-timeline-item timestamp="2026-01-01" placement="top">
    $X$
  </b-timeline-item>
  <b-timeline-item timestamp="2026-01-02" type="success" placement="top">
    审核通过
  </b-timeline-item>
</b-timeline>`,
  'b-timeline-item': `
<b-timeline-item timestamp="2026-01-01" placement="top">
  $X$
</b-timeline-item>`,
  'b-steps': `
<b-steps :active="activeStep" finish-status="success">
  <b-step title="步骤一" description="基本信息" />
  <b-step title="$X$" />
</b-steps>`,
  'b-step': `<b-step title="$X$" description="描述信息" $END$ />`,

  // ---- 导航 ----
  'b-breadcrumb': `
<b-breadcrumb separator="/">
  <b-breadcrumb-item to="/">首页</b-breadcrumb-item>
  <b-breadcrumb-item to="/list">$X$</b-breadcrumb-item>
  <b-breadcrumb-item>详情</b-breadcrumb-item>
</b-breadcrumb>`,
  'b-breadcrumb-item': `<b-breadcrumb-item to="/list">$X$</b-breadcrumb-item>`,
  'b-tabs': `
<b-tabs v-model="activeTab" type="border-card">
  <b-tab-pane label="$X$" name="first">内容一</b-tab-pane>
  <b-tab-pane label="配置管理" name="second">内容二</b-tab-pane>
</b-tabs>`,
  'b-tab-pane': `
<b-tab-pane label="$X$" name="first">
  内容
</b-tab-pane>`,
  'b-dropdown': `
<b-dropdown trigger="click" @command="handleCommand">
  <b-button type="primary">更多操作</b-button>
  <template #dropdown>
    <b-dropdown-menu>
      <b-dropdown-item command="edit">编辑</b-dropdown-item>
      <b-dropdown-item command="delete" divided>删除</b-dropdown-item>
    </b-dropdown-menu>
  </template>
</b-dropdown>`,
  'b-dropdown-menu': `
<b-dropdown-menu>
  <b-dropdown-item command="edit">$X$</b-dropdown-item>
</b-dropdown-menu>`,
  'b-dropdown-item': `<b-dropdown-item command="edit">$X$</b-dropdown-item>`,
  'b-menu': `
<b-menu mode="horizontal" :default-active="activeIndex" @select="handleSelect">
  <b-menu-item index="1">$X$</b-menu-item>
  <b-sub-menu index="2">
    <template #title>子菜单</template>
    <b-menu-item index="2-1">选项一</b-menu-item>
    <b-menu-item index="2-2">选项二</b-menu-item>
  </b-sub-menu>
</b-menu>`,
  'b-menu-item': `<b-menu-item index="1">$X$</b-menu-item>`,
  'b-sub-menu': `
<b-sub-menu index="1">
  <template #title>$X$</template>
  <b-menu-item index="1-1">选项一</b-menu-item>
</b-sub-menu>`,
  'b-menu-item-group': `
<b-menu-item-group title="$X$">
  <b-menu-item index="1">选项一</b-menu-item>
</b-menu-item-group>`,
  'b-anchor': `
<b-anchor :offset="80">
  <b-anchor-link href="#basic" title="$X$" />
  <b-anchor-link href="#advanced" title="进阶">
    <b-anchor-link href="#api" title="API" />
  </b-anchor-link>
</b-anchor>`,
  'b-anchor-link': `<b-anchor-link href="#basic" title="$X$" />`,
  'b-pagination': `
<b-pagination
  :current-page="query.page"
  :page-size="query.pageSize"
  :total="total"
  :page-sizes="[10, 20, 50, 100]"
  layout="total, sizes, prev, pager, next, jumper"
  @size-change="handleSizeChange"
  @current-change="handleCurrentChange"
/>`,

  // ---- 反馈 ----
  'b-dialog': `
<b-dialog v-model="dialogVisible" title="$X$" width="600px">
  <p>对话框内容</p>
  <template #footer>
    <b-button @click="dialogVisible = false">取消</b-button>
    <b-button type="primary" @click="onConfirm">确定</b-button>
  </template>
</b-dialog>`,
  'b-drawer': `
<b-drawer v-model="drawerVisible" title="$X$" size="480px" direction="rtl">
  <p>抽屉内容</p>
  <template #footer>
    <b-button @click="drawerVisible = false">取消</b-button>
    <b-button type="primary" @click="onConfirm">确定</b-button>
  </template>
</b-drawer>`,
  'b-popover': `
<b-popover placement="top-start" title="$X$" :width="240" trigger="hover">
  <template #reference>
    <b-button>悬浮查看</b-button>
  </template>
  内容
</b-popover>`,
  'b-tooltip': `
<b-tooltip placement="top" content="$X$">
  <b-button>悬浮提示</b-button>
</b-tooltip>`,
  'b-popconfirm': `
<b-popconfirm
  title="确认删除？"
  confirm-button-text="确定"
  cancel-button-text="取消"
  @confirm="handleConfirm"
  @cancel="handleCancel"
>
  <template #reference>
    <b-button type="danger" plain>删除</b-button>
  </template>
</b-popconfirm>`,

  // ---- 搜索系列 ----
  'b-search-select': `
<b-search-select
  v-model="value"
  @load="({ skip, take, keyword }, resolve) =>
    searchApi({ keyword, skip, take }).then((result) => resolve(result.result))"
/>`,
  'b-search-tree-select': `
<b-search-tree-select
  v-model="value"
  :data="roots"
  :page-size="20"
  searchable
  :props="{ label: 'name', value: 'id' }"
  style="width: 320px"
  @load="onLoad"
  @load-search="onSearch"
/>`,
  'b-search-tree-panel': `
<b-search-tree-panel
  v-model="value"
  :data="roots"
  :page-size="20"
  searchable
  clearable
  auto-expand="none"
  :props="{ label: 'name', value: 'id' }"
  @load="onLoad"
  @load-search="onSearch"
/>`,

  // ---- 树 ----
  'b-tree': `
<b-tree
  :data="treeData"
  :props="{ label: 'name', children: 'children' }"
  node-key="id"
  default-expand-all
  show-checkbox
  @node-click="handleNodeClick"
/>`,
  'b-tree-v2': `
<b-tree-v2
  :data="treeData"
  :props="{ label: 'name', children: 'children' }"
  :height="240"
/>`,

  // ---- 表格 / 列表套件 ----
  'b-grid': `
<b-grid :data="rows" :columns="columns" height="360" border>
  <template #empty>
    <span>暂无记录</span>
  </template>
</b-grid>`,
  'b-grid-column': `<b-grid-column type="text" field="name" title="$X$" width="160" $END$ />`,
  'b-table-only': `
<b-table-only
  :table-data="rows"
  :column-configs="[
    { attr: { type: 'index', label: '序号', width: 60 } },
    { attr: { prop: 'name', label: '名称', minWidth: 160 } },
    { attr: { prop: 'status', label: '状态', width: 100, scopedSlot: 'status' } },
    { attr: { label: '操作', width: 100, scopedSlot: 'action' } },
  ]"
  :table-loading="loading"
  height="320"
>
  <template #status="{ row }">
    <b-tag :type="row.status === 1 ? 'success' : 'info'">
      {{ row.status === 1 ? '启用' : '停用' }}
    </b-tag>
  </template>
  <template #action="{ row }">
    <b-button link type="primary" @click="handleEdit(row)">$X$</b-button>
  </template>
</b-table-only>`,
  'b-table-async': `
<b-table-async
  ref="tableRef"
  :table-data="tableData"
  :column-configs="[
    { attr: { type: 'index', label: '序号', width: 60 } },
    { attr: { prop: 'name', label: '名称', minWidth: 160 } },
    { attr: { prop: 'status', label: '状态', width: 100, scopedSlot: 'status' } },
    { attr: { label: '操作', width: 100, scopedSlot: 'action' } },
  ]"
  :input="{ take: 20, draw: 1 }"
  auto-load
  @query-change="handleQueryChange"
>
  <template #status="{ row }">
    <b-tag :type="row.status === 1 ? 'success' : 'info'">
      {{ row.status === 1 ? '启用' : '停用' }}
    </b-tag>
  </template>
  <template #action="{ row }">
    <b-button link type="primary" @click="handleEdit(row)">$X$</b-button>
  </template>
</b-table-async>`,
  'b-table-report': `
<b-table-report
  :table-data="rows"
  :column-configs="[
    { attr: { type: 'index', label: '序号', width: 60 } },
    { attr: { prop: 'name', label: '名称', minWidth: 160 } },
    { attr: { prop: 'status', label: '状态', width: 100, scopedSlot: 'status' } },
    { attr: { label: '操作', width: 100, scopedSlot: 'action' } },
  ]"
  :pagination="{ currentSize: 20, pageSizes: [20, 50, 100] }"
  @page-change="handlePageChange"
>
  <template #status="{ row }">
    <b-tag :type="row.status === 1 ? 'success' : 'info'">
      {{ row.status === 1 ? '启用' : '停用' }}
    </b-tag>
  </template>
  <template #action="{ row }">
    <b-button link type="primary" @click="handleEdit(row)">$X$</b-button>
  </template>
</b-table-report>`,
  'b-tree-table': `
<b-tree-table
  :table-data="treeData"
  :column-configs="[
    { attr: { prop: 'name', label: '名称', minWidth: 200, treeNode: true } },
    { attr: { prop: 'status', label: '状态', width: 100, scopedSlot: 'status' } },
    { attr: { label: '操作', width: 100, scopedSlot: 'action' } },
  ]"
  row-key="id"
  :tree-config="{ children: 'children' }"
  height="360"
>
  <template #status="{ row }">
    <b-tag :type="row.status === 1 ? 'success' : 'info'">
      {{ row.status === 1 ? '启用' : '停用' }}
    </b-tag>
  </template>
  <template #action="{ row }">
    <b-button link type="primary" @click="handleEdit(row)">$X$</b-button>
  </template>
</b-tree-table>`,
  'b-table-edit': `
<b-table-edit
  ref="tableRef"
  :table-data="rows"
  :column-configs="[
    { attr: { type: 'index', label: '序号', width: 60 } },
    { attr: { prop: 'name', label: '名称', minWidth: 160, editSlot: 'editName' } },
    { attr: { prop: 'remark', label: '备注', editRender: {} } },
    { attr: { prop: 'status', label: '状态', width: 100, scopedSlot: 'status' } },
  ]"
  :keyboard-config="{ enabled: true }"
  height="320"
>
  <template #editName="{ row }">
    <b-input v-model="row.name" size="small" />
  </template>
  <template #status="{ row }">
    <b-tag :type="row.status === 1 ? 'success' : 'info'">
      {{ row.status === 1 ? '启用' : '停用' }}
    </b-tag>
  </template>
</b-table-edit>`,
  'b-list': `
<b-list
  :data="items"
  item-key="id"
  mode="async"
  :pager-config="{ pageSize: 20, pageSizes: [10, 20, 50] }"
  :loading="loading"
  @query-change="fetchPage"
>
  <template #item="{ row, index }">
    <div>#{{ index }} {{ row.name }}</div>
  </template>
</b-list>`,
  'b-list-only': `
<b-list-only :list-data="rows" height="240" fill wrap>
  <template #item="{ row }">
    <b-box>{{ row.$X$ }}</b-box>
  </template>
</b-list-only>`,
  'b-list-async': `
<b-list-async
  :list-data="listData"
  :input="{ take: 20, draw: 1 }"
  :loading="loading"
  height="240"
  @query-change="handleQueryChange"
>
  <template #item="{ row }">
    <b-box>{{ row.$X$ }}</b-box>
  </template>
</b-list-async>`,
  'b-list-report': `
<b-list-report :list-data="rows" height="240">
  <template #item="{ row }">
    <b-box>{{ row.$X$ }}</b-box>
  </template>
</b-list-report>`,

  // ---- 其他 ----
  'b-label-extend': `<b-label-extend :content="text" placement="top" $END$ />`,
  'b-collapse': `
<b-collapse v-model="activeNames">
  <b-collapse-item title="$X$" name="1">
    内容
  </b-collapse-item>
</b-collapse>`,
  'b-collapse-item': `
<b-collapse-item title="$X$" name="1">
  内容
</b-collapse-item>`,
}

// 仅脚本语句形态（无对应标记 / TSX 形态）
const SCRIPT_TEMPLATES = [
  ['bMessage', `BMessage.success('$X$')`],
]

// ============ 工具 ============
const charWidth = (ch) =>
  /[\u1100-\u115f\u2e80-\ua4cf\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/.test(ch) ? 2 : 1
const displayWidth = (s) => [...s].reduce((w, ch) => w + charWidth(ch), 0)
const collapseWs = (s) => s.replace(/[\t\r\n\f ]+/g, ' ')
const unquote = (s) => s.replace(/^(['"])([\s\S]*)\1$/, '$2')
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const pad = (n) => INDENT.repeat(n)
const isWsOnly = (n) => n.kind === 'text' && !n.value.trim()

/** 标签 → 缩写：b-table-async → bTableAsync */
export const abbrOf = (tag) => 'b' + tag.slice(2).split('-').map(cap).join('')

/**
 * 插槽名归一：去掉文档里的版本 / 废弃标注与 Markdown 链接；
 * 非合法插槽名（跳转链接文字、说明性文字）返回空串表示丢弃。
 */
export function slotName(raw) {
  let n = (raw ?? '').trim()
  if (/^\[[^\]]+\]\([^)]*\)$/.test(n)) return ''
  n = n
    .replace(/\s*[(（][^)）]*[)）]\s*$/g, '')
    .replace(/\s*\[[^\]]*\]\s*$/g, '')
    // 「item-N / 自定义 tag」这类多选一写法取第一项
    .split(/\s+\/\s+/)[0]
    .trim()
  if (n === '默认') return 'default' // 文档以中文名列出默认插槽
  return /^[A-Za-z_$][\w$.-]*$/.test(n) ? n : ''
}

/** 事件名 → JSX 处理器属性名：query-change → onQueryChange */
const handlerName = (evt) => 'on' + evt.split('-').map(cap).join('')

// 处理器表达式：函数引用 / 箭头函数原样；其余（内联语句）包一层箭头
const isHandlerRef = (expr) => /^[A-Za-z_$][\w$]*$/.test(expr) || /=>/.test(expr)

/** v-for 表达式 → { params, list } */
function parseFor(expr) {
  const m = expr.trim().match(/^(?:\(([^)]*)\)|([A-Za-z_$][\w$]*))\s+(?:in|of)\s+([\s\S]+)$/)
  if (!m) throw new Error(`无法解析 v-for="${expr}"`)
  return { params: (m[1] ?? m[2]).trim(), list: m[3].trim() }
}

// ============ 解析：Vue 模板语法 → 中间结构 ============
function toNode(n, src) {
  if (n.type === 1) {
    return {
      kind: 'element',
      tag: n.tag,
      props: n.props.map((p) => toProp(p, src)),
      children: n.children.map((c) => toNode(c, src)),
    }
  }
  if (n.type === 2) return { kind: 'text', value: n.loc.source }
  if (n.type === 5) return { kind: 'interp', value: n.content.content.trim() }
  throw new Error(`模板中有不支持的节点（类型 ${n.type}），请移除`)
}

function toProp(p, src) {
  const srcOffset = p.loc.start.offset
  if (p.type === 6) {
    // $END$：模板结束后的光标位置，不是真属性
    if (p.name === '$END$') return { kind: 'end' }
    return { kind: 'static', name: p.name, value: p.value ? unquote(p.value.loc.source) : null, raw: p.loc.source, srcOffset }
  }
  const base = {
    arg: p.arg ? p.arg.loc.source : undefined,
    value: p.exp ? unquote(p.exp.loc.source) : undefined,
    raw: p.loc.source,
    srcOffset,
  }
  switch (p.name) {
    case 'bind': return { kind: 'bind', modifiers: p.modifiers ?? [], ...base }
    case 'model': return { kind: 'model', modifiers: p.modifiers ?? [], ...base }
    case 'on': return { kind: 'on', modifiers: p.modifiers ?? [], ...base }
    case 'for': return { kind: 'for', ...base }
    case 'slot': return { kind: 'slot', ...base }
    default: return { kind: 'raw', ...base }
  }
}

// ============ 属性 → 文本 ============
/** 标记形态：保留源码原文 */
const markupAttr = (p) => p.raw

/** TSX 形态：属性绑定 / 事件名 / ref 机械转换；无法转换的语法直接报错 */
function tsxAttr(p) {
  switch (p.kind) {
    case 'static':
      if (p.name === 'ref' && p.value !== null) return `ref={${p.value}}`
      return p.value === null ? p.name : `${p.name}="${p.value}"`
    case 'bind':
      if (p.modifiers.length) throw new Error(`TSX 形态不支持 bind 修饰符：${p.raw}`)
      if (p.arg.startsWith('[')) throw new Error(`TSX 形态不支持动态参数：${p.raw}`)
      return `${p.arg}={${p.value}}`
    case 'model':
      if (p.arg || p.modifiers.length) throw new Error(`TSX 形态不支持 v-model 参数 / 修饰符：${p.raw}`)
      return `v-model={${p.value}}`
    case 'on': {
      if (p.modifiers.length) throw new Error(`TSX 形态不支持事件修饰符：${p.raw}`)
      // 内联语句包一层箭头：调用表达式直接写 `() => handleEdit(row)`，其余（赋值等）加括号
      const call = /^[\w$.]+\([\s\S]*\)$/.test(p.value)
      const handler = isHandlerRef(p.value) ? p.value : call ? `() => ${p.value}` : `() => (${p.value})`
      return `${handlerName(p.arg)}={${handler}}`
    }
    default:
      throw new Error(`TSX 形态不支持 ${p.raw}（v-if 请用三元、其他指令请手写）`)
  }
}

/** 多行属性值：续行按「相对属性行」的源码缩进重排 */
function attrLines(p, text, attrIndent, src) {
  if (!text.includes('\n')) return [attrIndent + text]
  const lineStart = src.lastIndexOf('\n', Math.max(0, p.srcOffset - 1)) + 1
  const base = (src.slice(lineStart, p.srcOffset).match(/^[ \t]*/) ?? [''])[0].length
  return text.split('\n').map((line, i) => {
    if (i === 0) return attrIndent + line
    const ws = (line.match(/^[ \t]*/) ?? [''])[0].length
    return attrIndent + ' '.repeat(Math.max(0, ws - base)) + line.trim()
  })
}

const attrsOf = (el, mode) =>
  el.props
    .filter((p) => p.kind !== 'slot' && p.kind !== 'end')
    .map((p) => ({ p, text: mode === 'tsx' ? tsxAttr(p) : markupAttr(p) }))

// ============ 打印 ============
const childText = (c, mode) =>
  c.kind === 'text' ? collapseWs(c.value) : mode === 'tsx' ? `{${c.value}}` : `{{ ${c.value} }}`

/** 连续的文本 / 插值拼成一段（首尾空白裁掉） */
function joinInline(nodes, mode) {
  return nodes
    .map((c, i) => {
      let t = childText(c, mode)
      if (i === 0) t = t.trimStart()
      if (i === nodes.length - 1) t = t.trimEnd()
      return t
    })
    .join('')
}

const isSelfClosable = (tag) => VOID_TAGS.has(tag) || tag.includes('-') || /^[A-Z]/.test(tag)

function isSlotTemplate(n) {
  return n.kind === 'element' && n.tag === 'template' && n.props.some((p) => p.kind === 'slot')
}

/** 起始标签的单行文本；任一属性值含换行则返回 null（需改为一属性一行）。
 *  $END$ 紧贴上一个属性输出：展开后在此输入属性不会多出空格 */
function openTagSingle(el, selfClose, mode) {
  const attrs = attrsOf(el, mode)
  if (attrs.some((a) => a.text.includes('\n'))) return null
  const open =
    `<${el.tag}` +
    attrs.map((a) => ' ' + a.text).join('') +
    (el.props.some((p) => p.kind === 'end') ? '$END$' : '')
  return open + (selfClose ? ' />' : '>')
}

/** 元素能否压成一行：子节点只有文本 / 插值，且起始标签可单行。返回单行文本或 null */
function inlineElementText(el, mode) {
  if (!el.children.every((c) => c.kind === 'text' || c.kind === 'interp')) return null
  const open = openTagSingle(el, false, mode)
  if (!open) return null
  const inner = joinInline(el.children, mode)
  if (!inner.trim()) return null
  return `${open}${inner}</${el.tag}>`
}

function renderOpen(el, indent, mode, src) {
  const selfClose = el.children.length === 0 && isSelfClosable(el.tag)
  const single = openTagSingle(el, selfClose, mode)
  if (single && displayWidth(pad(indent) + single) <= MAX_WIDTH) return [pad(indent) + single]
  const lines = [pad(indent) + `<${el.tag}${el.props.some((p) => p.kind === 'end') ? ' $END$' : ''}`]
  for (const { p, text } of attrsOf(el, mode)) lines.push(...attrLines(p, text, pad(indent + 1), src))
  lines.push(pad(indent) + (selfClose ? '/>' : '>'))
  return lines
}

function renderChildren(nodes, indent, mode, src) {
  const lines = []
  let buf = []
  const flush = () => {
    if (!buf.length) return
    const s = joinInline(buf, mode).trim()
    if (s) lines.push(pad(indent) + s)
    buf = []
  }
  for (const c of nodes) {
    if (c.kind === 'text' || c.kind === 'interp') buf.push(c)
    else {
      flush()
      lines.push(...renderElement(c, indent, mode, src))
    }
  }
  flush()
  return lines
}

/** TSX 插槽参数补类型标注：`{ row }` → `{ row }: any`。
 *  与项目里的 TSX 写法一致；严格模式下不带标注的解构参数会报隐式 any（已带标注的原样保留） */
const typedParams = (params) => {
  const p = params.trim()
  return p && !p.includes(':') ? `${p}: any` : p
}

/** TSX 插槽条目：`name: (params) => 内容` */
function renderTsxSlot(name, slot, indent, src) {
  const key = /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name)
  const params = slot.value ? typedParams(slot.value) : ''
  const head = `${pad(indent)}${key}: ${params ? `(${params})` : '()'} => `
  const body = slot.children.filter((c) => !isWsOnly(c))
  const fits = (text) => displayWidth(head + text + ',') <= MAX_WIDTH
  // 纯文本内容 → 字符串字面量
  if (body.length && body.every((c) => c.kind === 'text')) {
    const text = joinInline(body, 'tsx')
      .trim()
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
    const literal = `'${text}'`
    if (fits(literal)) return [head + literal + ',']
  }
  // 单个子元素 → 尽量单行，否则括号包裹
  if (body.length === 1 && body[0].kind === 'element' && !body[0].props.some((p) => p.kind === 'for')) {
    const text = inlineElementText(body[0], 'tsx')
    if (text && fits(text)) return [head + text + ',']
    return [head + '(', ...renderElement(body[0], indent + 1, 'tsx', src), `${pad(indent)}),`]
  }
  // 其余（多个节点 / 文本与表达式混排 / 含 v-for）：相邻 JSX 节点只能作为父节点的子节点，
  // 在括号里直接并排不合法，必须用片段包裹
  return [
    head + '(',
    pad(indent + 1) + '<>',
    ...renderChildren(slot.children, indent + 2, 'tsx', src),
    pad(indent + 1) + '</>',
    `${pad(indent)}),`,
  ]
}

function renderElement(el, indent, mode, src) {
  if (el.tag === 'template') throw new Error('<template> 只能作为组件插槽（#插槽名）使用')
  if (el.props.some((p) => p.kind === 'slot')) throw new Error('#插槽名 只能写在 <template> 上')

  // TSX：v-for → list.map((item) => (…))
  const forProp = mode === 'tsx' ? el.props.find((p) => p.kind === 'for') : undefined
  const target = forProp ? { ...el, props: el.props.filter((p) => p !== forProp) } : el
  const one = inlineElementText(target, mode)
  if (forProp) {
    const { params, list } = parseFor(forProp.value)
    const inner =
      one && displayWidth(pad(indent + 1) + one) <= MAX_WIDTH
        ? [pad(indent + 1) + one]
        : renderElement(target, indent + 1, mode, src)
    return [pad(indent) + `{${list}.map((${params}) => (`, ...inner, `${pad(indent)}))}`]
  }
  if (one && displayWidth(pad(indent) + one) <= MAX_WIDTH) return [pad(indent) + one]

  const slots = new Map()
  const rest = []
  for (const c of el.children) {
    if (isSlotTemplate(c)) {
      const p = c.props.find((x) => x.kind === 'slot')
      const name = p.arg || 'default'
      if (slots.has(name)) throw new Error(`插槽 #${name} 重复`)
      slots.set(name, { value: p.value, children: c.children })
    } else rest.push(c)
  }

  const lines = renderOpen(el, indent, mode, src)
  if (!rest.length && !slots.size) return lines // 空元素：起始标签已按自闭合 / 空标签形态输出

  if (mode === 'tsx' && slots.size) {
    lines.push(pad(indent + 1) + '{{')
    const entries = []
    if (rest.some((c) => !isWsOnly(c))) entries.push(['default', { value: '', children: rest }])
    for (const [name, slot] of slots) entries.push([name, slot])
    for (const [name, slot] of entries) lines.push(...renderTsxSlot(name, slot, indent + 2, src))
    lines.push(pad(indent + 1) + '}}')
  } else {
    if (rest.length) lines.push(...renderChildren(rest, indent + 1, mode, src))
    for (const [name, slot] of slots) {
      lines.push(pad(indent + 1) + `<template #${name}${slot.value ? `="${slot.value}"` : ''}>`)
      lines.push(...renderChildren(slot.children, indent + 2, mode, src))
      lines.push(pad(indent + 1) + '</template>')
    }
  }
  lines.push(pad(indent) + `</${el.tag}>`)
  return lines
}

const render = (nodes, mode, src) =>
  nodes.map((n) => (n.kind === 'element' ? renderElement(n, 0, mode, src) : [joinInline([n], mode).trim()])).flat().join('\n')

// ============ 入口 ============
/**
 * @param {object}   options
 * @param {Map}      options.tagData     标签 → { attrs, events, slots }（gen-plugin-data.mjs 解析数据集所得）
 * @param {Array}    options.directives  全局指令及配套属性 [{ name }]
 * @param {Function} options.memberName  数据集成员名归一（model-value → v-model，事件加 @ 前缀）
 * @param {string}   options.snapshot    数据快照说明，写入 XML 注释
 * @param {string}   options.resolveRoot beaver-ui 仓库根目录（借用其 node_modules 中的 Vue / TypeScript 编译器）
 */
export function buildLiveTemplates({ tagData, directives, memberName, snapshot, resolveRoot }) {
  const require = createRequire(path.join(resolveRoot, 'package.json'))
  const { parse } = require('@vue/compiler-dom')
  const ts = require('typescript')

  // ---- 每个标签的合法属性 / 事件 / 插槽集合 ----
  const knownCache = new Map()
  const knownFor = (tag) => {
    if (knownCache.has(tag)) return knownCache.get(tag)
    const known = { attrs: new Set(UNIVERSAL_ATTRS), events: new Set(NATIVE_EVENTS), slots: new Set(['default']) }
    const add = (data) => {
      if (!data) return
      for (const m of data.attrs) known.attrs.add(memberName(m.name, false))
      for (const m of data.events) known.events.add(memberName(m.name, true).replace(/^@/, ''))
      for (const s of data.slots) {
        const n = slotName(s.name)
        if (n) known.slots.add(n)
      }
    }
    add(tagData.get(tag))
    // 分组表头：属性名本身是另一个标签（如 b-tree-select 的 tree / select）→ 并入该标签的属性
    for (const name of [...known.attrs]) {
      if (name !== tag && tagData.has(`b-${name}`)) add(tagData.get(`b-${name}`))
    }
    for (const d of directives ?? []) known.attrs.add(d.name)
    const extra = SOURCE_SUPPLEMENT[tag]
    if (extra) {
      for (const a of extra.attrs ?? []) known.attrs.add(a)
      for (const e of extra.events ?? []) known.events.add(e)
    }
    knownCache.set(tag, known)
    return known
  }

  // ---- 校验 ----
  const validate = (nodes, tag, label) => {
    for (const n of nodes) {
      if (n.kind !== 'element') continue
      if (n.tag.startsWith('b-')) {
        const known = knownFor(n.tag)
        const declared = declaredSlots(n)
        for (const p of n.props) {
          let name
          let ok = true
          switch (p.kind) {
            case 'static': name = p.name; ok = known.attrs.has(name); break
            case 'bind': name = p.arg; ok = known.attrs.has(name); break
            case 'model': name = 'v-model'; ok = known.attrs.has(name); break
            case 'on': name = `@${p.arg}`; ok = known.events.has(p.arg); break
            case 'end':
            case 'for': break
            default: name = p.raw.split('=')[0]; ok = known.attrs.has(name)
          }
          if (!ok) {
            throw new Error(`${label}：<${n.tag}> 的属性 ${name} 不在组件数据中（源码：${p.raw}）`)
          }
        }
        for (const c of n.children) {
          if (!isSlotTemplate(c)) continue
          const p = c.props.find((x) => x.kind === 'slot')
          const name = p.arg || 'default'
          const dynamic = DYNAMIC_SLOTS[n.tag]
          if (!known.slots.has(name) && !declared.has(name) && !(dynamic && dynamic.test(name))) {
            throw new Error(
              `${label}：<${n.tag}> 的插槽 #${name} 既不在组件数据中，也未在该标签的属性值里声明（如列配置 scopedSlot: '${name}'）`,
            )
          }
        }
      }
      validate(n.children, tag, label)
    }
  }

  const checkVariables = (text, label) => {
    const count = (v) => text.split(v).length - 1
    if (count('$X$') > 1 || count('$END$') > 1) throw new Error(`${label}：$X$ / $END$ 只能出现一次`)
    if (text.includes('$END$') && text.indexOf('$END$') < text.indexOf('$X$')) {
      throw new Error(`${label}：$END$ 必须位于 $X$ 之后`)
    }
  }

  /** TSX 语法校验：交给 TypeScript 编译器 */
  const checkTsx = (code, label) => {
    const out = ts.transpileModule(`const __snippet = () => (\n${code}\n);\n`, {
      fileName: 'snippet.tsx',
      reportDiagnostics: true,
      compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext },
    })
    const errors = (out.diagnostics ?? []).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
    if (errors.length) throw new Error(`${label} 的 TSX 形态语法错误：\n${errors.join('\n')}\n\n${code}`)
  }

  const renderPair = (source, tag) => {
    const src = source.trim()
    const label = `模板 ${tag}`
    const nodes = parse(src).children.map((n) => toNode(n, src))
    validate(nodes, tag, label)
    const markup = render(nodes, 'markup', src)
    const tsx = render(nodes, 'tsx', src)
    parse(markup) // 输出必须仍是合法模板
    checkTsx(tsx, `${label}（TSX）`)
    checkVariables(markup, `${label}（标记）`)
    checkVariables(tsx, `${label}（TSX）`)
    return { markup, tsx }
  }

  // 未手工维护的标签：按数据生成最小骨架（v-model / 默认插槽有无）
  const skeleton = (tag) => {
    const known = knownFor(tag)
    const hasModel = known.attrs.has('v-model')
    const hasDefault = known.slots.has('default')
    if (hasModel && hasDefault) return `<${tag} v-model="form.$X$">$END$</${tag}>`
    if (hasModel) return `<${tag} v-model="form.$X$" />`
    if (hasDefault) return `<${tag}>$X$</${tag}>`
    return `<${tag} $END$ />`
  }

  const problems = []
  for (const tag of Object.keys(CURATED)) {
    if (!tagData.has(tag)) problems.push(`CURATED 中的 ${tag} 不在标签数据中（组件已移除或改名？）`)
  }

  // ---- 组装 ----
  const esc = (s) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '&#10;')
      .replace(/\t/g, '&#9;')

  const used = new Set()
  const templates = []
  const add = (name, value, description, contexts, form, tag) => {
    if (used.has(name)) throw new Error(`模板缩写重复：${name}`)
    used.add(name)
    templates.push({ name, value, description, contexts, form, tag })
  }

  // 校验问题逐标签收集，最后一次性报出（组件库升级后重新生成时能一次看全）
  let curated = 0
  for (const [tag] of tagData) {
    const source = CURATED[tag]
    if (source) curated++
    try {
      const { markup, tsx } = renderPair(source ?? skeleton(tag), tag)
      add(abbrOf(tag), markup, `${tag} 组件骨架`, CTX_MARKUP, 'markup', tag)
      add(`${abbrOf(tag)}Tsx`, tsx, `${tag} 组件骨架（TSX）`, CTX_TSX, 'tsx', tag)
    } catch (e) {
      problems.push(e.message)
    }
  }
  for (const [name, value] of SCRIPT_TEMPLATES) {
    add(name, value, 'BMessage 消息调用', CTX_SCRIPT, 'script')
  }
  if (problems.length) {
    throw new Error(`Live Templates 校验失败（${problems.length} 处）：\n  - ${problems.join('\n  - ')}`)
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<templateSet group="BeaverUI">
<!-- 自动生成：scripts/live-templates.mjs（经 gen-plugin-data.mjs 调用）；数据快照 ${snapshot}
     组名从 beaver-ui 改为 BeaverUI：规避 IDE 模板缓存（删除组后记入
     deletedKeys，重装同名组不再加载，改组名即重新注册）
     换行必须写成 &#10;：XML 解析器会把属性值中的真实换行归一为空格 -->
${templates
  .map(({ name, value, description, contexts }) => {
    const variable = value.includes('$X$')
      ? '\n    <variable name="X" expression="" defaultValue="" alwaysStopAt="true"/>'
      : ''
    const options = contexts.map((c) => `\n      <option name="${c}" value="true"/>`).join('')
    return `  <template name="${name}" value="${esc(value)}" description="${esc(description)}" toReformat="true" toShortenFQNames="true">${variable}
    <context>${options}
    </context>
  </template>`
  })
  .join('\n')}
</templateSet>
`

  const stats = {
    total: templates.length,
    markup: templates.filter((t) => t.form === 'markup').length,
    tsx: templates.filter((t) => t.form === 'tsx').length,
    script: templates.filter((t) => t.form === 'script').length,
    curated,
    skeleton: tagData.size - curated,
  }
  return { xml, stats, templates }
}
