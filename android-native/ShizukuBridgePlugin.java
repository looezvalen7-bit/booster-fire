package com.boosterfire.app;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import rikka.shizuku.Shizuku;

@CapacitorPlugin(name = "ShizukuBridge")
public class ShizukuBridgePlugin extends Plugin {

    private static final String SHIZUKU_PACKAGE = "moe.shizuku.privileged.api";
    private static final int SHIZUKU_PERMISSION_REQUEST_CODE = 4201;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private PluginCall pendingPermissionCall;

    private final Shizuku.OnBinderReceivedListener binderReceivedListener = () -> {
        notifyStatus();
    };

    private final Shizuku.OnBinderDeadListener binderDeadListener = () -> {
        notifyStatus();
    };

    private final Shizuku.OnRequestPermissionResultListener permissionResultListener =
        (requestCode, grantResult) -> {
            if (requestCode != SHIZUKU_PERMISSION_REQUEST_CODE) {
                return;
            }
            boolean granted = grantResult == PackageManager.PERMISSION_GRANTED;
            if (pendingPermissionCall != null) {
                JSObject ret = buildStatusObject();
                ret.put("granted", granted);
                pendingPermissionCall.resolve(ret);
                pendingPermissionCall = null;
            }
            notifyStatus();
        };

    @Override
    public void load() {
        super.load();
        try {
            Shizuku.addBinderReceivedListenerSticky(binderReceivedListener);
            Shizuku.addBinderDeadListener(binderDeadListener);
            Shizuku.addRequestPermissionResultListener(permissionResultListener);
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void handleOnDestroy() {
        try {
            Shizuku.removeBinderReceivedListener(binderReceivedListener);
            Shizuku.removeBinderDeadListener(binderDeadListener);
            Shizuku.removeRequestPermissionResultListener(permissionResultListener);
        } catch (Throwable ignored) {
        }
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private boolean isShizukuInstalled() {
        try {
            getContext().getPackageManager().getPackageInfo(SHIZUKU_PACKAGE, 0);
            return true;
        } catch (Throwable ignored) {
            return false;
        }
    }

    private JSObject buildStatusObject() {
        boolean installed = isShizukuInstalled();
        boolean running = false;
        boolean authorized = false;
        boolean shouldShowRationale = false;
        int version = -1;

        try {
            running = Shizuku.pingBinder();
            if (running) {
                version = Shizuku.getVersion();
                if (Shizuku.isPreV11()) {
                    authorized = false;
                } else {
                    authorized = Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED;
                    if (!authorized) {
                        shouldShowRationale = Shizuku.shouldShowRequestPermissionRationale();
                    }
                }
            }
        } catch (Throwable ignored) {
        }

        JSObject ret = new JSObject();
        ret.put("installed", installed);
        ret.put("running", running);
        ret.put("authorized", authorized);
        ret.put("shouldShowRationale", shouldShowRationale);
        ret.put("version", version);
        return ret;
    }

    private void notifyStatus() {
        try {
            if (getBridge() == null || getContext() == null) {
                return;
            }
            notifyListeners("shizukuStatusChanged", buildStatusObject());
        } catch (Throwable ignored) {
        }
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        boolean running = false;
        try {
            running = Shizuku.pingBinder();
        } catch (Throwable ignored) {
        }

        if (!running) {
            JSObject ret = buildStatusObject();
            ret.put("granted", false);
            ret.put("message", "Shizuku no está iniciado. Abrí la app Shizuku e iniciá el servicio primero.");
            call.resolve(ret);
            return;
        }

        try {
            if (!Shizuku.isPreV11() && Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) {
                JSObject ret = buildStatusObject();
                ret.put("granted", true);
                call.resolve(ret);
                return;
            }

            pendingPermissionCall = call;
            Shizuku.requestPermission(SHIZUKU_PERMISSION_REQUEST_CODE);
        } catch (Throwable t) {
            pendingPermissionCall = null;
            call.reject("No se pudo solicitar autorización a Shizuku: " + t.getMessage());
        }
    }

    @PluginMethod
    public void openShizukuApp(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            Intent launchIntent = pm.getLaunchIntentForPackage(SHIZUKU_PACKAGE);
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(launchIntent);
                JSObject ret = new JSObject();
                ret.put("opened", true);
                call.resolve(ret);
                return;
            }

            Intent storeIntent = new Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://play.google.com/store/apps/details?id=" + SHIZUKU_PACKAGE)
            );
            storeIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(storeIntent);

            JSObject ret = new JSObject();
            ret.put("opened", false);
            call.resolve(ret);
        } catch (Throwable t) {
            call.reject("No se pudo abrir Shizuku: " + t.getMessage());
        }
    }

    @PluginMethod
    public void runCommands(PluginCall call) {
        String script = call.getString("script", "");
        if (script == null || script.trim().isEmpty()) {
            call.reject("No hay comandos para ejecutar.");
            return;
        }

        try {
            if (!Shizuku.pingBinder()) {
                call.reject("Shizuku no está activo. Iniciá Shizuku e intentá de nuevo.");
                return;
            }
            if (Shizuku.checkSelfPermission() != PackageManager.PERMISSION_GRANTED) {
                call.reject("BoosterFire no está autorizado en Shizuku. Tocá 'Autorizar en Shizuku' primero.");
                return;
            }
        } catch (Throwable t) {
            call.reject("Error al verificar Shizuku: " + t.getMessage());
            return;
        }

        executor.execute(() -> {
            try {
                Method newProcessMethod = Shizuku.class.getDeclaredMethod(
                    "newProcess",
                    String[].class,
                    String[].class,
                    String.class
                );
                newProcessMethod.setAccessible(true);

                String[] cmd = new String[]{"sh", "-c", script};
                Object remoteProcess = newProcessMethod.invoke(null, cmd, null, null);
                if (remoteProcess == null) {
                    call.reject("Shizuku no pudo iniciar el proceso.");
                    return;
                }

                InputStream stdout = (InputStream) remoteProcess.getClass().getMethod("getInputStream").invoke(remoteProcess);
                InputStream stderr = (InputStream) remoteProcess.getClass().getMethod("getErrorStream").invoke(remoteProcess);

                String outputText = readAll(stdout);
                String errorText = readAll(stderr);

                int exitCode = (Integer) remoteProcess.getClass().getMethod("waitFor").invoke(remoteProcess);

                JSObject ret = new JSObject();
                ret.put("success", exitCode == 0);
                ret.put("exitCode", exitCode);
                ret.put("output", outputText);
                ret.put("error", errorText);
                call.resolve(ret);
            } catch (Throwable t) {
                call.reject("Error ejecutando con Shizuku: " + t.getMessage());
            }
        });
    }

    @PluginMethod
    public void launchPackage(PluginCall call) {
        String packageName = call.getString("packageName", "").trim();
        if (packageName.isEmpty()) {
            call.reject("Falta el identificador del paquete Android.");
            return;
        }

        try {
            Intent launchIntent = getContext().getPackageManager().getLaunchIntentForPackage(packageName);
            if (launchIntent != null) {
                launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(launchIntent);
                JSObject ret = new JSObject();
                ret.put("launched", true);
                call.resolve(ret);
                return;
            }
        } catch (Throwable ignored) {
        }

        executor.execute(() -> {
            try {
                if (Shizuku.pingBinder() && Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED) {
                    Method newProcessMethod = Shizuku.class.getDeclaredMethod(
                        "newProcess",
                        String[].class,
                        String[].class,
                        String.class
                    );
                    newProcessMethod.setAccessible(true);
                    String safePkg = packageName.replaceAll("[^a-zA-Z0-9._]", "");
                    String[] cmd = new String[]{"sh", "-c", "monkey -p " + safePkg + " -c android.intent.category.LAUNCHER 1"};
                    Object remoteProcess = newProcessMethod.invoke(null, cmd, null, null);
                    if (remoteProcess != null) {
                        int exitCode = (Integer) remoteProcess.getClass().getMethod("waitFor").invoke(remoteProcess);
                        if (exitCode == 0) {
                            JSObject ret = new JSObject();
                            ret.put("launched", true);
                            call.resolve(ret);
                            return;
                        }
                    }
                }
                call.reject("No se encontró la app " + packageName + " instalada en el celular.");
            } catch (Throwable t) {
                call.reject("No se pudo abrir " + packageName + ": " + t.getMessage());
            }
        });
    }

    private static String readAll(InputStream is) {
        if (is == null) return "";
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                if (sb.length() > 0) sb.append('\n');
                sb.append(line);
            }
        } catch (Throwable ignored) {
        }
        return sb.toString();
    }
}
