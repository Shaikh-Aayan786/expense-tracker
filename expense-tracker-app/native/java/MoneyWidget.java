package com.shaikhaayan.expensetracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class MoneyWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, MoneyWidget.class));
        if (ids.length == 0) return;
        SharedPreferences saved = context.getSharedPreferences("widget", Context.MODE_PRIVATE);
        String amount = saved.getString("amount", "");
        String detail = saved.getString("detail", "");
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.money_widget);
        views.setTextViewText(R.id.widget_amount, amount.isEmpty() ? "\u20B9 \u2014" : amount);
        views.setTextViewText(R.id.widget_detail, detail.isEmpty() ? "Open the app to see your money" : detail);
        PendingIntent open = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, open);
        manager.updateAppWidget(ids, views);
    }
}
