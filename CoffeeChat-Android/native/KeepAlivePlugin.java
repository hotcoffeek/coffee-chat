package local.coffeechat;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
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

    private static final String CALLS = "cc_calls";
    private static final int CALL_ID = 9001;

    private PendingIntent callIntent(Context c, String action, int code) {
        Intent i = new Intent(c, MainActivity.class);
        i.setAction("local.coffeechat." + action);
        i.putExtra("ccCall", action);
        i.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** Всплывающая панель входящего звонка с кнопками «Ответить» и «Отклонить». */
    @PluginMethod
    public void showCall(PluginCall call) {
        try {
            Context c = getContext();
            String name = call.getString("name", "Coffee Chat");
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel ch = new NotificationChannel(CALLS, "Входящие звонки", NotificationManager.IMPORTANCE_HIGH);
                ch.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
                        new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build());
                ch.enableVibration(true);
                ch.setVibrationPattern(new long[]{0, 800, 600, 800});
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
            Person person = new Person.Builder().setName(name).setImportant(true).build();
            PendingIntent answer = callIntent(c, "answer", 11);
            PendingIntent decline = callIntent(c, "decline", 12);
            PendingIntent open = callIntent(c, "open", 13);
            Notification n = new NotificationCompat.Builder(c, CALLS)
                    .setSmallIcon(android.R.drawable.stat_sys_phone_call)
                    .setContentTitle(name)
                    .setContentText("Входящий звонок")
                    .setStyle(NotificationCompat.CallStyle.forIncomingCall(person, decline, answer))
                    .addPerson(person)
                    .setCategory(NotificationCompat.CATEGORY_CALL)
                    .setPriority(NotificationCompat.PRIORITY_MAX)
                    .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                    .setContentIntent(open)
                    .setFullScreenIntent(open, true)
                    .setOngoing(true)
                    .setTimeoutAfter(45000)
                    .build();
            n.flags |= Notification.FLAG_INSISTENT;
            nm.notify(CALL_ID, n);
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void endCall(PluginCall call) {
        cancelCall();
        call.resolve();
    }

    private void cancelCall() {
        NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
        nm.cancel(CALL_ID);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        String action = intent == null ? null : intent.getStringExtra("ccCall");
        if (action != null) {
            cancelCall();
            JSObject o = new JSObject();
            o.put("action", action);
            notifyListeners("callAction", o, true);
        }
    }
}
