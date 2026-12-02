package com.yearrow.beaverui;

import com.intellij.openapi.fileTypes.LanguageFileType;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

import javax.swing.*;

public class BeaverFileType extends LanguageFileType {
    public static final BeaverFileType INSTANCE = new BeaverFileType();

    private BeaverFileType() {
        super(BeaverLanguage.INSTANCE);
    }

    @NotNull
    @Override
    public String getName() {
        return "Shen file";
    }

    @NotNull
    @Override
    public String getDescription() {
        return "Shen language file";
    }

    @NotNull
    @Override
    public String getDefaultExtension() {
        return "element";
    }

    @Nullable
    @Override
    public Icon getIcon() {
        return BeaverIcons.FILE;
    }
}
