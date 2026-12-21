package local.coffeechat;

import android.content.Context;
import android.media.AudioManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Управление звуком звонка: разговорный динамик (у уха) или громкая связь. */
@CapacitorPlugin(name = "CallAudio")
public class CallAudioPlugin extends Plugin {

    private AudioManager am() {
        return (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
    }

    @PluginMethod
    public void start(PluginCall call) {
        AudioManager a = am();
        a.setMode(AudioManager.MODE_IN_COMMUNICATION);
        a.setSpeakerphoneOn(Boolean.TRUE.equals(call.getBoolean("speaker", false)));
        call.resolve();
    }

    @PluginMethod
    public void setSpeaker(PluginCall call) {
        AudioManager a = am();
        a.setMode(AudioManager.MODE_IN_COMMUNICATION);
        a.setSpeakerphoneOn(Boolean.TRUE.equals(call.getBoolean("on", false)));
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        AudioManager a = am();
        a.setSpeakerphoneOn(false);
        a.setMode(AudioManager.MODE_NORMAL);
        call.resolve();
    }
}
