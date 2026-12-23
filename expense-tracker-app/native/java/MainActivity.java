package com.shaikhaayan.expensetracker;

import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridge.class);
        super.onCreate(savedInstanceState);
        hideInRecents(getSharedPreferences("widget", MODE_PRIVATE).getBoolean("secure", false));
    }

    // Keeps the app's picture out of the recent apps list. Screenshots stay allowed. Needs Android 13 or newer.
    void hideInRecents(boolean on) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) setRecentsScreenshotEnabled(!on);
    }
}
