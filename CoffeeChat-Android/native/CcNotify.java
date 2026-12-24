package local.coffeechat;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;

/** Уведомления: панель входящего звонка и новое сообщение. */
final class CcNotify {
    static final String CALLS = "cc_calls";
    static final String MESSAGES = "msg_v2";
    static final int CALL_ID = 9001;
    static final int MESSAGE_ID = 9002;

    static PendingIntent open(Context c, String action, int code) {
        Intent i = new Intent(c, MainActivity.class);
        i.setAction("local.coffeechat." + action);
        i.putExtra("ccCall", action);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static NotificationManager manager(Context c) {
        return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    static void call(Context c, String name) {
        NotificationManager nm = manager(c);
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
        PendingIntent open = open(c, "open", 13);
        Notification n = new NotificationCompat.Builder(c, CALLS)
                .setSmallIcon(android.R.drawable.stat_sys_phone_call)
                .setContentTitle(name)
                .setContentText("Входящий звонок")
                .setStyle(NotificationCompat.CallStyle.forIncomingCall(person, open(c, "decline", 12), open(c, "answer", 11)))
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
    }

    static void cancelCall(Context c) {
        manager(c).cancel(CALL_ID);
    }

    static void message(Context c, String text) {
        NotificationManager nm = manager(c);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(MESSAGES, "Новые сообщения", NotificationManager.IMPORTANCE_HIGH));
        }
        Notification n = new NotificationCompat.Builder(c, MESSAGES)
                .setSmallIcon(android.R.drawable.stat_notify_chat)
                .setContentTitle("Coffee Chat")
                .setContentText(text)
                .setAutoCancel(true)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setContentIntent(open(c, "open", 14))
                .build();
        nm.notify(MESSAGE_ID, n);
    }
}
