package com.redfox.arabictalkingclock;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.media.AudioManager;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "RingerMode")
public class RingerModePlugin extends Plugin {
    private BroadcastReceiver ringerReceiver;
    private boolean receiverRegistered = false;

    private JSObject buildStatus() {
        AudioManager audioManager = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        int mode = audioManager != null ? audioManager.getRingerMode() : AudioManager.RINGER_MODE_NORMAL;

        String modeName = "normal";
        if (mode == AudioManager.RINGER_MODE_SILENT) {
            modeName = "silent";
        } else if (mode == AudioManager.RINGER_MODE_VIBRATE) {
            modeName = "vibrate";
        }

        JSObject ret = new JSObject();
        ret.put("mode", modeName);
        ret.put("isNormal", mode == AudioManager.RINGER_MODE_NORMAL);
        return ret;
    }

    @Override
    public void load() {
        super.load();
        ringerReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                notifyListeners("ringerModeChange", buildStatus(), true);
            }
        };

        IntentFilter filter = new IntentFilter(AudioManager.RINGER_MODE_CHANGED_ACTION);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().registerReceiver(ringerReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                getContext().registerReceiver(ringerReceiver, filter);
            }
            receiverRegistered = true;
        } catch (Exception ignored) {
            receiverRegistered = false;
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        notifyListeners("ringerModeChange", buildStatus(), true);
    }

    @Override
    protected void handleOnDestroy() {
        if (receiverRegistered && ringerReceiver != null) {
            try {
                getContext().unregisterReceiver(ringerReceiver);
            } catch (Exception ignored) {
                // Ignore if already unregistered
            }
            receiverRegistered = false;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(buildStatus());
    }
}
