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

    // Hides the picture in the recent apps list while App lock is on
    @PluginMethod
    public void secure(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getContext().getSharedPreferences("widget", Context.MODE_PRIVATE).edit().putBoolean("secure", on).apply();
        getActivity().runOnUiThread(() -> ((MainActivity) getActivity()).hideInRecents(on));
        call.resolve();
    }
}
