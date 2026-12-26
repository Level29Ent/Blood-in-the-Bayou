package com.level29.bloodinthebayou;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayGamesSdk;

@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {
    private boolean initialized = false;

    private String resourceString(String name) {
        int id = getContext().getResources().getIdentifier(name, "string", getContext().getPackageName());
        return id == 0 ? "" : getContext().getString(id);
    }

    private boolean isConfigured() {
        return resourceString("bayou_play_games_project_id").matches("[0-9]+");
    }

    private void ensureInitialized() {
        if (!initialized) {
            PlayGamesSdk.initialize(getActivity().getApplicationContext());
            initialized = true;
        }
    }

    private JSObject stateObj(boolean authenticated, String message) {
        JSObject obj = new JSObject();
        obj.put("available", isConfigured());
        obj.put("authenticated", authenticated);
        obj.put("platform", "android");
        obj.put("message", message);
        return obj;
    }

    private JSObject resultObj(boolean ok, String message) {
        JSObject obj = new JSObject();
        obj.put("ok", ok);
        obj.put("message", message);
        return obj;
    }

    @PluginMethod
    public void status(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!isConfigured() || !initialized) {
                call.resolve(stateObj(false, ""));
                return;
            }
            PlayGames.getGamesSignInClient(getActivity()).isAuthenticated()
                .addOnSuccessListener(res -> call.resolve(stateObj(res.isAuthenticated(), "")))
                .addOnFailureListener(err -> call.resolve(stateObj(false, "Google Play Games unavailable.")));
        });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!isConfigured()) {
                call.resolve(stateObj(false, "Google Play Games is not configured for this build. Progress is saved locally."));
                return;
            }
            ensureInitialized();
            PlayGames.getGamesSignInClient(getActivity()).signIn()
                .addOnSuccessListener(res -> call.resolve(stateObj(res.isAuthenticated(), "")))
                .addOnFailureListener(err -> call.resolve(stateObj(false, "Google Play Games sign-in failed. Continuing offline.")));
        });
    }

    @PluginMethod
    public void unlockAchievement(PluginCall call) {
        final String id = call.getString("id", "");
        getActivity().runOnUiThread(() -> {
            if (!isConfigured() || !initialized || id == null || id.isEmpty()) {
                call.resolve(resultObj(false, "Play Games not active or achievement ID missing."));
                return;
            }
            try {
                PlayGames.getAchievementsClient(getActivity()).unlock(id);
                call.resolve(resultObj(true, "Achievement unlocked."));
            } catch (Exception e) {
                call.resolve(resultObj(false, "Unable to unlock achievement."));
            }
        });
    }

    @PluginMethod
    public void submitScore(PluginCall call) {
        final String id = call.getString("id", "");
        final Long score = call.getLong("score", 0L);
        getActivity().runOnUiThread(() -> {
            if (!isConfigured() || !initialized || id == null || id.isEmpty()) {
                call.resolve(resultObj(false, "Play Games not active or leaderboard ID missing."));
                return;
            }
            try {
                PlayGames.getLeaderboardsClient(getActivity()).submitScore(id, score);
                call.resolve(resultObj(true, "Score submitted."));
            } catch (Exception e) {
                call.resolve(resultObj(false, "Unable to submit score."));
            }
        });
    }
}
