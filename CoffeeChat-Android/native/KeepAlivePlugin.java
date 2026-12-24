package local.coffeechat;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "KeepAlive")
public class KeepAlivePlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        try {
            Context c = getContext();
            ContextCompat.startForegroundService(c, new Intent(c, KeepAliveService.class));
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context c = getContext();
        c.stopService(new Intent(c, KeepAliveService.class));
        call.resolve();
    }

    @PluginMethod
    public void batterySettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void batteryState(PluginCall call) {
        Context c = getContext();
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        JSObject o = new JSObject();
        o.put("ignoring", Build.VERSION.SDK_INT >= 23 && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        call.resolve(o);
    }

    @PluginMethod
    public void batteryRequest(PluginCall call) {
        try {
            Context c = getContext();
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            i.setData(Uri.parse("package:" + c.getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    /** Уведомление звонка из приложения (пока оно свёрнуто). */
    @PluginMethod
    public void showCall(PluginCall call) {
        try {
            MqttWatch.handledAt = System.currentTimeMillis();
            CcNotify.call(getContext(), call.getString("name", "Coffee Chat"));
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void endCall(PluginCall call) {
        CcNotify.cancelCall(getContext());
        call.resolve();
    }

    @PluginMethod
    public void handled(PluginCall call) {
        MqttWatch.handledAt = System.currentTimeMillis();
        call.resolve();
    }

    /** Свой ID и имена контактов — чтобы служба знала, что слушать и как подписать звонок. */
    @PluginMethod
    public void configure(PluginCall call) {
        Context c = getContext();
        String id = call.getString("id", "");
        String old = MqttWatch.prefs(c).getString("id", "");
        MqttWatch.prefs(c).edit().putString("id", id).putString("names", call.getString("names", "{}")).apply();
        if (!id.equals(old) && Boolean.TRUE.equals(call.getBoolean("run", false))) {
            try {
                ContextCompat.startForegroundService(c, new Intent(c, KeepAliveService.class));
            } catch (Exception ignored) {
            }
        }
        call.resolve();
    }

    /** Открывает настройки канала «Работа в фоне», где постоянную плашку можно выключить. */
    @PluginMethod
    public void hideBadge(PluginCall call) {
        try {
            Context c = getContext();
            Intent i = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
            i.putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
            i.putExtra(Settings.EXTRA_CHANNEL_ID, KeepAliveService.CHANNEL);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    private void deliver(Intent intent) {
        String action = intent == null ? null : intent.getStringExtra("ccCall");
        if (action == null) {
            return;
        }
        intent.removeExtra("ccCall");
        if (!action.equals("open")) {
            CcNotify.cancelCall(getContext());
            JSObject o = new JSObject();
            o.put("action", action);
            notifyListeners("callAction", o, true);
        }
    }

    @Override
    public void load() {
        super.load();
        if (getActivity() != null) {
            deliver(getActivity().getIntent());
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        deliver(intent);
    }
}
