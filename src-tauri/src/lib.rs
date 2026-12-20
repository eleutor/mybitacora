use tauri::{
    webview::{PermissionKind, PermissionResponse, WebviewWindowBuilder},
    Manager, WebviewUrl,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // A single instance avoids two windows writing to the same local diary.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        // Signed updates: the public key lives in tauri.conf.json, never a private key.
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        // Opens the release download link in the user's default browser.
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("Mi Bitácora")
                .inner_size(1060.0, 780.0)
                .min_inner_size(360.0, 560.0)
                .resizable(true)
                .center()
                // A secure context is required for the microphone and persistent storage.
                // Keep this setting stable across releases: changing it moves local data.
                .use_https_scheme(true)
                // The diary only needs the microphone, and only when the user presses record.
                .on_permission_request(|_webview, permission| match permission {
                    PermissionKind::Microphone => PermissionResponse::Allow,
                    _ => PermissionResponse::Deny,
                })
                // Keep native file-drop interception off so the web drop zone receives photos.
                .disable_drag_drop_handler()
                // Keep the webview on our own bundled app. External links never load inside it.
                .on_navigation(|url| {
                    if cfg!(debug_assertions) {
                        matches!(url.scheme(), "http" | "https")
                            && matches!(url.host_str(), Some("localhost") | Some("127.0.0.1"))
                    } else {
                        (url.scheme() == "https" && url.host_str() == Some("tauri.localhost"))
                            || (url.scheme() == "tauri" && url.host_str() == Some("localhost"))
                    }
                })
                .build()?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar Mi Bitácora");
}
