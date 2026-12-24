package local.coffeechat;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/**
 * Маленький MQTT-клиент службы: слушает «почтовый ящик» и сигнал звонка на тех же брокерах, что и приложение.
 * Работает без страницы приложения, поэтому уведомления приходят, даже когда оно закрыто.
 * Содержимое сообщений зашифровано и здесь не читается.
 */
final class MqttWatch {
    static volatile long handledAt = 0;

    private static final String[] HOSTS = {"broker.emqx.io", "broker-cn.emqx.io", "broker.hivemq.com"};

    private final Context ctx;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final List<Socket> sockets = new ArrayList<>();
    private final List<Thread> threads = new ArrayList<>();
    private volatile int generation = 0;
    private long lastWake = 0;

    MqttWatch(Context c) {
        ctx = c.getApplicationContext();
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("cc_watch", Context.MODE_PRIVATE);
    }

    synchronized void start() {
        stop();
        final String id = prefs(ctx).getString("id", "");
        if (id.length() == 0) {
            return;
        }
        final int gen = generation;
        for (final String host : HOSTS) {
            Thread t = new Thread(new Runnable() {
                @Override
                public void run() {
                    loop(host, id, gen);
                }
            }, "cc-mqtt");
            t.setDaemon(true);
            threads.add(t);
            t.start();
        }
    }

    synchronized void stop() {
        generation++;
        synchronized (sockets) {
            for (final Socket s : sockets) {
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        close(s);
                    }
                }).start();
            }
            sockets.clear();
        }
        for (Thread t : threads) {
            t.interrupt();
        }
        threads.clear();
    }

    private static void close(Socket s) {
        try {
            s.close();
        } catch (Exception ignored) {
        }
    }

    private void loop(String host, String id, int gen) {
        int wait = 3000;
        while (gen == generation) {
            SSLSocket s = null;
            try {
                s = (SSLSocket) SSLSocketFactory.getDefault().createSocket();
                synchronized (sockets) {
                    sockets.add(s);
                }
                s.connect(new InetSocketAddress(host, 8883), 15000);
                SSLParameters p = s.getSSLParameters();
                p.setEndpointIdentificationAlgorithm("HTTPS");
                s.setSSLParameters(p);
                s.setSoTimeout(30000);
                s.startHandshake();
                OutputStream out = s.getOutputStream();
                DataInputStream in = new DataInputStream(new BufferedInputStream(s.getInputStream()));
                connect(out, "ccw" + UUID.randomUUID().toString().replace("-", "").substring(0, 18));
                subscribe(out, 1, "lc1m/" + id + "/+");
                subscribe(out, 2, "lc1w/" + id);
                wait = 3000;
                long last = System.currentTimeMillis();
                long ping = last;
                while (gen == generation) {
                    int head;
                    try {
                        head = in.readUnsignedByte();
                    } catch (SocketTimeoutException e) {
                        head = -1;
                    }
                    long now = System.currentTimeMillis();
                    if (head >= 0) {
                        int len = length(in);
                        if (len > 8000000) {
                            break;
                        }
                        byte[] body = new byte[len];
                        in.readFully(body);
                        last = now;
                        if ((head >> 4) == 3) {
                            publish(head, body);
                        }
                    }
                    if (now - ping >= 30000) {
                        out.write(new byte[]{(byte) 0xC0, 0});
                        out.flush();
                        ping = now;
                    }
                    if (now - last > 100000) {
                        break;
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (s != null) {
                    synchronized (sockets) {
                        sockets.remove(s);
                    }
                    close(s);
                }
            }
            if (gen != generation) {
                return;
            }
            try {
                Thread.sleep(wait);
            } catch (InterruptedException e) {
                return;
            }
            wait = Math.min(wait * 2, 60000);
        }
    }

    private static int length(DataInputStream in) throws IOException {
        int value = 0;
        int shift = 0;
        int b;
        do {
            b = in.readUnsignedByte();
            value |= (b & 127) << shift;
            shift += 7;
        } while ((b & 128) != 0 && shift < 28);
        return value;
    }

    private static void string(ByteArrayOutputStream o, String s) throws IOException {
        byte[] b = s.getBytes(StandardCharsets.UTF_8);
        o.write(b.length >> 8);
        o.write(b.length & 255);
        o.write(b);
    }

    private static void packet(OutputStream out, int head, byte[] body) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        o.write(head);
        int n = body.length;
        do {
            int b = n % 128;
            n /= 128;
            o.write(n > 0 ? (b | 128) : b);
        } while (n > 0);
        o.write(body);
        out.write(o.toByteArray());
        out.flush();
    }

    private static void connect(OutputStream out, String clientId) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        string(o, "MQTT");
        o.write(4);
        o.write(2);
        o.write(0);
        o.write(60);
        string(o, clientId);
        packet(out, 0x10, o.toByteArray());
    }

    private static void subscribe(OutputStream out, int packetId, String topic) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        o.write(0);
        o.write(packetId);
        string(o, topic);
        o.write(0);
        packet(out, 0x82, o.toByteArray());
    }

    private void publish(int head, byte[] body) {
        try {
            int qos = (head >> 1) & 3;
            int tl = ((body[0] & 255) << 8) | (body[1] & 255);
            String topic = new String(body, 2, tl, StandardCharsets.UTF_8);
            int off = 2 + tl + (qos > 0 ? 2 : 0);
            if (off >= body.length) {
                return;
            }
            if (topic.startsWith("lc1m/")) {
                if (fresh(topic.substring(topic.lastIndexOf('/') + 1))) {
                    later(false, null);
                }
            } else if (topic.startsWith("lc1w/")) {
                JSONObject j = new JSONObject(new String(body, off, body.length - off, StandardCharsets.UTF_8));
                String from = j.optString("f");
                synchronized (this) {
                    long now = System.currentTimeMillis();
                    if (now - lastWake < 45000) {
                        return;
                    }
                    lastWake = now;
                }
                JSONObject names = new JSONObject(prefs(ctx).getString("names", "{}"));
                later(true, names.optString(from, "Coffee Chat"));
            }
        } catch (Exception ignored) {
        }
    }

    /** true, если об этом сообщении ещё не уведомляли (оно приходит с трёх брокеров и хранится на них). */
    private synchronized boolean fresh(String key) {
        String seen = prefs(ctx).getString("seen", "");
        if (seen.contains("," + key + ",")) {
            return false;
        }
        String next = seen + "," + key + ",";
        if (next.length() > 6000) {
            next = next.substring(next.length() - 4000);
        }
        prefs(ctx).edit().putString("seen", next).apply();
        return true;
    }

    private void later(final boolean isCall, final String name) {
        if (MainActivity.visible) {
            return;
        }
        final long since = System.currentTimeMillis();
        main.postDelayed(new Runnable() {
            @Override
            public void run() {
                // если приложение само уже показало уведомление, повторять не нужно
                if (MainActivity.visible || handledAt >= since - 3000) {
                    return;
                }
                if (isCall) {
                    CcNotify.call(ctx, name);
                } else {
                    CcNotify.message(ctx, "Новое сообщение — нажмите, чтобы прочитать");
                }
            }
        }, isCall ? 3500 : 6000);
    }
}
