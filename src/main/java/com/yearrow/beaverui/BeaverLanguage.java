package com.yearrow.beaverui;

import com.intellij.lang.Language;

public class BeaverLanguage extends Language {
    public static final BeaverLanguage INSTANCE = new BeaverLanguage();
    private BeaverLanguage() {
        super("Shen");
    }
}
