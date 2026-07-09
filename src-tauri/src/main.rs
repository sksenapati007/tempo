#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Mutex;

use tauri::{
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, RunEvent, State, WindowEvent, Wry,
};

struct TrayHandles {
    icon: tauri::tray::TrayIcon<Wry>,
    focus15: MenuItem<Wry>,
    focus25: MenuItem<Wry>,
    focus50: MenuItem<Wry>,
    pause: MenuItem<Wry>,
    skip: MenuItem<Wry>,
    stop: MenuItem<Wry>,
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

/// Called by the webview timer on every state change / tick.
/// `title` is the menu-bar countdown ("" hides it), `phase` is idle|focus|break.
#[tauri::command]
fn update_tray(state: State<'_, Mutex<TrayHandles>>, title: String, phase: String, running: bool) {
    let t = state.lock().unwrap();
    let _ = t
        .icon
        .set_title(if title.is_empty() { None } else { Some(title.as_str()) });
    let idle = phase == "idle";
    let _ = t.focus15.set_enabled(idle);
    let _ = t.focus25.set_enabled(idle);
    let _ = t.focus50.set_enabled(idle);
    let _ = t.pause.set_enabled(!idle);
    let _ = t.skip.set_enabled(!idle);
    let _ = t.stop.set_enabled(!idle);
    let _ = t.pause.set_text(if running { "Pause" } else { "Resume" });
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![update_tray])
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Open Tempo", true, None::<&str>)?;
            let focus25 = MenuItem::with_id(app, "focus25", "Start focus — 25 min", true, None::<&str>)?;
            let focus15 = MenuItem::with_id(app, "focus15", "Start focus — 15 min", true, None::<&str>)?;
            let focus50 = MenuItem::with_id(app, "focus50", "Start focus — 50 min", true, None::<&str>)?;
            let pause = MenuItem::with_id(app, "pause", "Pause", false, None::<&str>)?;
            let skip = MenuItem::with_id(app, "skip", "Skip phase", false, None::<&str>)?;
            let stop = MenuItem::with_id(app, "stop", "Stop timer", false, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit Tempo", true, None::<&str>)?;
            let menu = Menu::with_items(
                app,
                &[
                    &open,
                    &PredefinedMenuItem::separator(app)?,
                    &focus25,
                    &focus15,
                    &focus50,
                    &PredefinedMenuItem::separator(app)?,
                    &pause,
                    &skip,
                    &stop,
                    &PredefinedMenuItem::separator(app)?,
                    &quit,
                ],
            )?;

            let icon = TrayIconBuilder::with_id("tempo-tray")
                .icon(Image::from_bytes(include_bytes!("../icons/tray.png"))?)
                .icon_as_template(true)
                .menu(&menu)
                .show_menu_on_left_click(true)
                .tooltip("Tempo")
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "quit" => app.exit(0),
                    // timer commands are handled by the webview, where the timer lives
                    id => {
                        let _ = app.emit("tray-cmd", id);
                        if id.starts_with("focus") {
                            // starting a session from the tray shouldn't force the window open,
                            // but if it was never shown the webview may be unloaded — ensure it exists
                            if app.get_webview_window("main").is_none() {
                                show_main(app);
                            }
                        }
                    }
                })
                .build(app)?;

            app.manage(Mutex::new(TrayHandles {
                icon,
                focus15,
                focus25,
                focus50,
                pause,
                skip,
                stop,
            }));
            Ok(())
        })
        // closing the window hides Tempo to the menu bar instead of quitting
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let _ = window.hide();
                api.prevent_close();
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building Tempo")
        .run(|app, event| {
            // clicking the dock icon re-opens the hidden window
            if let RunEvent::Reopen { .. } = event {
                show_main(app);
            }
        });
}
