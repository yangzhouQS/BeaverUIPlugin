package com.yearrow.beaverui.completion;

import com.intellij.codeInsight.completion.CompletionContributor;
import com.intellij.codeInsight.completion.CompletionParameters;
import com.intellij.codeInsight.completion.CompletionResultSet;
import com.intellij.codeInsight.lookup.LookupElementBuilder;
import com.intellij.openapi.editor.Document;
import com.intellij.openapi.project.DumbAware;
import org.jetbrains.annotations.NotNull;

import java.util.ArrayList;
import java.util.List;

/**
 * CSS 变量补全：在 .css / .scss / .vue style 中输入
 * --b- 前缀时弹出 beaver-ui 全局 CSS 变量候选。
 * <p>
 * 注册于 CSS 语言（SCSS 为其方言，经 base 语言继承自动覆盖）。
 * 变量清单与 VSCode 插件 css-variables.ts 同源（scripts/generate-css-vars.mjs
 * 从 beaver-ui@1.0.1 数据集 tokens.global + 组件 token 聚合生成，76 项）。
 */
public class BeaverCssVariableCompletionContributor extends CompletionContributor implements DumbAware {

    /** CSS 变量条目：名 / 值 / 分组 */
    private record CssVar(String name, String value, String group) { }

    private static final List<CssVar> CSS_VARIABLES = new ArrayList<>();

    private static void put(String name, String value, String group) {
        CSS_VARIABLES.add(new CssVar(name, value, group));
    }

    static {
        put("--b-color-primary", "#165dff", "color");
        put("--b-color-primary-light-1", "#2d6dff", "color");
        put("--b-color-primary-light-2", "#457dff", "color");
        put("--b-color-primary-light-3", "#5d8cff", "color");
        put("--b-color-primary-light-4", "#799fff", "color");
        put("--b-color-primary-light-5", "#94bfff", "color");
        put("--b-color-primary-light-6", "#a8c8ff", "color");
        put("--b-color-primary-light-7", "#bbd3ff", "color");
        put("--b-color-primary-light-8", "#cfdeff", "color");
        put("--b-color-primary-light-9", "#ecf3ff", "color");
        put("--b-color-primary-dark-2", "#134ac0", "color");
        put("--b-color-success", "#00b42a", "color");
        put("--b-color-warning", "#ff7d00", "color");
        put("--b-color-danger", "#f53f3f", "color");
        put("--b-color-error", "#f76560", "color");
        put("--b-color-info", "#86909c", "color");
        put("--b-text-color-primary", "var(--b-color-text-1)", "text-color");
        put("--b-text-color-regular", "var(--b-color-text-2)", "text-color");
        put("--b-text-color-secondary", "var(--b-color-text-3)", "text-color");
        put("--b-text-color-placeholder", "var(--b-color-text-4)", "text-color");
        put("--b-text-color-disabled", "var(--b-color-text-4)", "text-color");
        put("--b-border-color", "var(--b-color-border-2)", "border-color");
        put("--b-border-color-light", "var(--b-color-border-2)", "border-color");
        put("--b-border-color-lighter", "var(--b-color-border-1)", "border-color");
        put("--b-border-color-extra-light", "var(--b-color-fill-2)", "border-color");
        put("--b-border-color-dark", "var(--b-color-border-3)", "border-color");
        put("--b-border-color-darker", "var(--b-color-border-4)", "border-color");
        put("--b-fill-color", "var(--b-color-fill-3)", "fill-color");
        put("--b-fill-color-light", "var(--b-color-fill-2)", "fill-color");
        put("--b-fill-color-lighter", "var(--b-color-fill-1)", "fill-color");
        put("--b-fill-color-extra-light", "var(--b-color-fill-1)", "fill-color");
        put("--b-fill-color-dark", "var(--b-color-fill-3)", "fill-color");
        put("--b-fill-color-darker", "var(--b-color-fill-4)", "fill-color");
        put("--b-fill-color-blank", "var(--b-bg-color)", "fill-color");
        put("--b-bg-color", "#ffffff", "bg-color");
        put("--b-bg-color-page", "#f2f3f5", "bg-color");
        put("--b-bg-color-overlay", "#ffffff", "bg-color");
        put("--b-border-radius-base", "4px", "border-radius");
        put("--b-border-radius-small", "2px", "border-radius");
        put("--b-border-radius-round", "20px", "border-radius");
        put("--b-border-radius-circle", "100%", "border-radius");
        put("--b-font-size-extra-large", "20px", "font-size");
        put("--b-font-size-large", "18px", "font-size");
        put("--b-font-size-medium", "16px", "font-size");
        put("--b-font-size-base", "14px", "font-size");
        put("--b-font-size-small", "13px", "font-size");
        put("--b-font-size-extra-small", "12px", "font-size");
        put("--b-z-index-normal", "1", "z-index");
        put("--b-z-index-top", "1000", "z-index");
        put("--b-z-index-popper", "2000", "z-index");
        put("--b-disabled-bg-color", "var(--b-color-fill-2)", "disabled");
        put("--b-disabled-text-color", "var(--b-color-text-4)", "disabled");
        put("--b-disabled-border-color", "var(--b-color-border-lighter)", "disabled");
        put("--b-component-size-large", "40px", "component-size");
        put("--b-component-size-default", "32px", "component-size");
        put("--b-component-size-small", "24px", "component-size");
        put("--b-overlay-color", "rgba(0, 0, 0, 0.8)", "overlay-color");
        put("--b-overlay-color-light", "rgba(0, 0, 0, 0.3)", "overlay-color");
        put("--b-overlay-color-lighter", "rgba(0, 0, 0, 0.1)", "overlay-color");
        put("--b-mask-color", "rgba(255, 255, 255, 0.9)", "mask-color");
        put("--b-mask-color-extra-light", "rgba(255, 255, 255, 0.3)", "mask-color");
        put("--b-breakpoints-xs", "(max-width: 767px)", "breakpoints");
        put("--b-breakpoints-sm", "(min-width: 768px)", "breakpoints");
        put("--b-breakpoints-md", "(min-width: 992px)", "breakpoints");
        put("--b-breakpoints-lg", "(min-width: 1200px)", "breakpoints");
        put("--b-breakpoints-xl", "(min-width: 1920px)", "breakpoints");
        put("--b-button-font-weight", "var(--b-font-weight-primary)", "button");
        put("--b-button-border-color", "var(--b-border-color)", "button");
        put("--b-input-text-color", "var(--b-text-color-regular)", "input");
        put("--b-input-border", "var(--b-border)", "input");
        put("--b-table-border-color", "var(--b-border-color-lighter)", "table");
        put("--b-table-header-bg-color", "var(--b-fill-color-light)", "table");
        put("--b-dialog-width", "50%", "dialog");
        put("--b-dialog-margin-top", "15vh", "dialog");
        put("--b-message-bg-color", "var(--b-color-info-light-9)", "message");
        put("--b-message-border-color", "var(--b-border-color-lighter)", "message");
    }

    public BeaverCssVariableCompletionContributor() {
        // 文本启发式统一在 fillCompletionVariants 处理
    }

    @Override
    public void fillCompletionVariants(@NotNull CompletionParameters parameters, @NotNull CompletionResultSet result) {
        try {
            Document document = parameters.getEditor().getDocument();
            int offset = parameters.getOffset();
            CharSequence text = document.getCharsSequence();

            // 检测光标前是否正在敲 --b- 前缀变量（属性名位置或 var() 内）
            int start = Math.max(0, offset - 100);
            String prefix = text.subSequence(start, offset).toString();
            String tail = lastCustomPropertyPrefix(prefix);
            if (tail == null || !tail.toLowerCase().startsWith("--b")) return;

            for (CssVar v : CSS_VARIABLES) {
                result.addElement(
                    LookupElementBuilder.create(v.name())
                        .withTypeText(v.group())
                        .withTailText(" " + v.value(), true)
                );
            }
        } catch (Exception ignored) {
            // 补全异常不影响编辑
        }
    }

    /**
     * 从光标前文本中提取最后一段自定义属性名前缀（-- 开头的连续合法字符），
     * 非属性名位置（前面是普通标识符等）返回 null。
     */
    private static String lastCustomPropertyPrefix(String prefix) {
        int i = prefix.length() - 1;
        while (i >= 0) {
            char c = prefix.charAt(i);
            if (Character.isLetterOrDigit(c) || c == '-' || c == '_') i--;
            else break;
        }
        String seg = prefix.substring(i + 1);
        // 必须以 -- 开头（CSS 自定义属性），且前一个字符不能是字母数字（排除普通标识符中间）
        if (!seg.startsWith("--")) return null;
        if (i >= 0) {
            char before = prefix.charAt(i);
            if (Character.isLetterOrDigit(before)) return null;
        }
        return seg;
    }
}
