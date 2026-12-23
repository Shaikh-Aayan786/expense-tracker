package com.shaikhaayan.expensetracker;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Lets the page hand the figures to the home screen widget
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridge extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        getContext().getSharedPreferences("widget", Context.MODE_PRIVATE).edit()
            .putString("amount", call.getString("amount", ""))
            .putString("detail", call.getString("detail", ""))
            .apply();
        MoneyWidget.refresh(getContext());
        call.resolve();
    }
}
