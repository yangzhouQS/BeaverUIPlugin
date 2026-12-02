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
 * 函数式 API 补全：在 .ts / .tsx / .js / .jsx / .vue script 中输入
 * BMessage. / BNotification. / BMessageBox. 时弹出方法候选。
 * <p>
 * 方法签名与 VSCode 插件 functional-api.ts 同源
 * （beaver-ui 源码 message/method.ts / notification/notify.ts / message-box/messageBox.ts）。
 * 文本启发式实现（同 BeaverJsxCompletionContributor），DumbAware。
 */
public class BeaverFunctionalApiCompletionContributor extends CompletionContributor implements DumbAware {

    /** 函数式方法条目：名 / 签名 / 说明 */
    private record ApiMethod(String name, String signature, String description) { }

    private static final List<ApiMethod> MESSAGE_METHODS = new ArrayList<>();
    private static final List<ApiMethod> NOTIFICATION_METHODS = new ArrayList<>();
    private static final List<ApiMethod> MESSAGE_BOX_METHODS = new ArrayList<>();

    static {
        MESSAGE_METHODS.add(new ApiMethod("success", "(message: string | MessageOptions) => MessageHandler", "显示成功消息"));
        MESSAGE_METHODS.add(new ApiMethod("warning", "(message: string | MessageOptions) => MessageHandler", "显示警告消息"));
        MESSAGE_METHODS.add(new ApiMethod("info", "(message: string | MessageOptions) => MessageHandler", "显示信息消息"));
        MESSAGE_METHODS.add(new ApiMethod("error", "(message: string | MessageOptions) => MessageHandler", "显示错误消息"));

        NOTIFICATION_METHODS.add(new ApiMethod("success", "(options: NotifyOptions) => NotificationHandle", "显示成功通知"));
        NOTIFICATION_METHODS.add(new ApiMethod("warning", "(options: NotifyOptions) => NotificationHandle", "显示警告通知"));
        NOTIFICATION_METHODS.add(new ApiMethod("info", "(options: NotifyOptions) => NotificationHandle", "显示信息通知"));
        NOTIFICATION_METHODS.add(new ApiMethod("error", "(options: NotifyOptions) => NotificationHandle", "显示错误通知"));

        MESSAGE_BOX_METHODS.add(new ApiMethod("alert", "(message: string, options?: MessageBoxOptions) => Promise<MessageBoxData>", "消息弹窗（仅确定按钮）"));
        MESSAGE_BOX_METHODS.add(new ApiMethod("confirm", "(message: string, options?: MessageBoxOptions) => Promise<MessageBoxData>", "确认弹窗（确定 + 取消按钮）"));
        MESSAGE_BOX_METHODS.add(new ApiMethod("prompt", "(message: string, options?: MessageBoxOptions) => Promise<MessageBoxData>", "输入弹窗（含输入框）"));
        MESSAGE_BOX_METHODS.add(new ApiMethod("close", "() => void", "关闭当前弹窗"));
    }

    public BeaverFunctionalApiCompletionContributor() {
        // 文本启发式统一在 fillCompletionVariants 处理
    }

    @Override
    public void fillCompletionVariants(@NotNull CompletionParameters parameters, @NotNull CompletionResultSet result) {
        try {
            Document document = parameters.getEditor().getDocument();
            int offset = parameters.getOffset();
            CharSequence text = document.getCharsSequence();

            // 检测光标前最近的函数式 API 对象引用
            String objectName = findFunctionalApiObject(text, offset);
            if (objectName == null) return;

            List<ApiMethod> methods;
            String desc;
            switch (objectName) {
                case "BMessage": methods = MESSAGE_METHODS; desc = "全局消息提示"; break;
                case "BNotification": methods = NOTIFICATION_METHODS; desc = "全局通知提醒"; break;
                case "BMessageBox": methods = MESSAGE_BOX_METHODS; desc = "全局消息弹窗"; break;
                default: return;
            }

            for (ApiMethod m : methods) {
                result.addElement(
                    LookupElementBuilder.create(m.name())
                        .withTypeText(desc)
                        .withTailText(" " + m.signature() + " — " + m.description(), true)
                );
            }
        } catch (Exception ignored) {
            // 补全异常不影响编辑
        }
    }

    /** 对象引用模式：对象名前不能是标识符字符或点（排除长链中间误触发），点后允许已敲部分方法名 */
    private static final java.util.regex.Pattern API_REF =
            java.util.regex.Pattern.compile("(?:^|[^A-Za-z0-9_$.])(BMessageBox|BNotification|BMessage)\\.[\\w]*$");

    /** 检测光标前是否存在 BMessage. / BNotification. / BMessageBox. 引用（最近 200 字符内） */
    private static String findFunctionalApiObject(CharSequence text, int offset) {
        int start = Math.max(0, offset - 200);
        String prefix = text.subSequence(start, offset).toString();
        java.util.regex.Matcher m = API_REF.matcher(prefix);
        return m.find() ? m.group(1) : null;
    }
}
