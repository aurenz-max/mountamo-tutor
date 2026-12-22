//! The Lumina window. Starts the Python backend and the Next server (both in `payload/`), shows a splash until the server
//! answers, then opens the app. Both helpers are in a job object, so Windows stops them when this process ends, even
//! after a crash.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    fs::{create_dir_all, File},
    io::{Read, Write},
    net::{TcpListener, TcpStream},
    os::windows::{io::AsRawHandle, process::CommandExt},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    time::{Duration, Instant},
};
use tauri::{
    webview::{NewWindowResponse, PermissionKind, PermissionResponse},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};
use tauri_plugin_opener::OpenerExt;
use win32job::{ExtendedLimitInfo, Job};

// Not 3000/8000, so the app runs beside the dev servers. Also in scripts/build.mjs: the page has them built in.
const WEB_PORT: u16 = 34170;
const API_PORT: u16 = 34180;
const START_TIMEOUT: Duration = Duration::from_secs(120);
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

// WebUsbDeviceDetection: Chromium's USB scan knocks USB speakers off the bus (agent-kit/testBrowser.mjs). The other
// names are the defaults that setting this argument replaces.
const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,WebUsbDeviceDetection \
    --autoplay-policy=no-user-gesture-required";

/// Closing the last handle to the job stops both helpers. Held by the app until it exits.
struct Helpers(#[allow(dead_code)] Job);

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let window = open_window(app.handle())?;
            let app = app.handle().clone();
            std::thread::spawn(move || {
                if let Err(message) = start(&app, &window) {
                    let mut page = Url::parse("http://tauri.localhost/index.html").unwrap();
                    page.set_fragment(Some(&message.replace('%', "%25")));
                    let _ = window.navigate(page);
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Lumina could not start");
}

fn open_window(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    let (links, popups) = (app.clone(), app.clone());
    let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
        .title("Lumina")
        .inner_size(1440.0, 900.0)
        .min_inner_size(900.0, 600.0)
        .additional_browser_args(BROWSER_ARGS)
        // The tutor's microphone, without a prompt. Safe because on_navigation keeps every other site out of the window.
        .on_permission_request(|_, kind| match kind {
            PermissionKind::Microphone => PermissionResponse::Allow,
            _ => PermissionResponse::Default,
        })
        // Outside links open in the default browser.
        .on_navigation(move |url| {
            let own = matches!(url.host_str(), Some("localhost" | "tauri.localhost"));
            if matches!(url.scheme(), "http" | "https") && !own {
                open_in_browser(&links, url);
                return false;
            }
            true
        })
        .on_new_window(move |url, _| {
            open_in_browser(&popups, &url);
            NewWindowResponse::Deny
        })
        .build()?;
    Ok(window)
}

fn open_in_browser(app: &AppHandle, url: &Url) {
    if matches!(url.scheme(), "http" | "https") {
        let _ = app.opener().open_url(url.as_str(), None::<&str>);
    }
}

fn start(app: &AppHandle, window: &WebviewWindow) -> Result<(), String> {
    let config = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let payload = app.path().resource_dir().map_err(|e| e.to_string())?.join("payload");
    // Node cannot load a script from a `\\?\` path.
    let payload = PathBuf::from(payload.to_string_lossy().trim_start_matches(r"\\?\"));
    let backend_config = config.join("backend");
    let frontend_env = config.join("frontend.env");
    for file in [&frontend_env, &backend_config.join(".env")] {
        if !file.exists() {
            return Err(format!(
                "Lumina's settings file is missing:\n{}\n\nRun \"npm run config\" in the repo's desktop folder to create it.",
                file.display()
            ));
        }
    }
    for port in [WEB_PORT, API_PORT] {
        TcpListener::bind(("127.0.0.1", port))
            .map_err(|_| format!("Port {port} is in use by another program, so Lumina can't start."))?;
    }
    let logs = config.join("logs");
    let data = config.join("data");
    for dir in [&logs, &data] {
        create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
    }

    let mut limits = ExtendedLimitInfo::new();
    limits.limit_kill_on_job_close();
    let job = Job::create_with_limit_info(&limits).map_err(|e| e.to_string())?;

    let mut api = Command::new(payload.join("lumina-backend").join("lumina-backend.exe"));
    api.args(["--port", &API_PORT.to_string(), "--config"])
        .arg(&backend_config)
        .env("LUMINA_LOG_DIR", &logs)
        .env("LUMINA_EXTRA_ORIGINS", format!("http://localhost:{WEB_PORT}"))
        .env("PYTHONUTF8", "1");

    let web_dir = payload.join("web");
    let mut web = Command::new(payload.join("node.exe"));
    web.arg(format!("--env-file={}", frontend_env.display()))
        .arg(web_dir.join("server.js"))
        .current_dir(&web_dir)
        .env("PORT", WEB_PORT.to_string())
        .env("HOSTNAME", "127.0.0.1")
        .env("NODE_ENV", "production")
        .env("LUMINA_BACKEND_URL", format!("http://127.0.0.1:{API_PORT}"))
        .env("LUMINA_SPEND_DIR", data.join("gemini-spend"))
        .env("LUMINA_FIT_LEDGER_DIR", data.join("fit-gate"))
        .env("LUMINA_GEN_DISPLAY_DIR", data.join("gen-display"));

    let mut api = spawn(&mut api, &job, &logs.join("backend.log"))?;
    let mut web = spawn(&mut web, &job, &logs.join("frontend.log"))?;
    app.manage(Helpers(job));

    // The backend takes a few seconds longer, but it listens from the start (desktop_server.py), so the page's first
    // requests wait for it and the window does not have to.
    wait_until_up("frontend", &mut web, WEB_PORT, "/login", &logs)?;
    let _ = window.navigate(Url::parse(&format!("http://localhost:{WEB_PORT}/lumina")).unwrap());
    wait_until_up("backend", &mut api, API_PORT, "/health", &logs)
}

fn spawn(command: &mut Command, job: &Job, log: &Path) -> Result<Child, String> {
    let out = File::create(log).map_err(|e| format!("{}: {e}", log.display()))?;
    let err = out.try_clone().map_err(|e| e.to_string())?;
    let child = command
        .env_remove("LUMINA_AGENT")
        .stdin(Stdio::null())
        .stdout(out)
        .stderr(err)
        .creation_flags(CREATE_NO_WINDOW)
        .spawn()
        .map_err(|e| format!("{}: {e}", command.get_program().to_string_lossy()))?;
    job.assign_process(child.as_raw_handle() as isize).map_err(|e| e.to_string())?;
    Ok(child)
}

fn wait_until_up(name: &str, child: &mut Child, port: u16, path: &str, logs: &Path) -> Result<(), String> {
    let log = logs.join(format!("{name}.log"));
    let started = Instant::now();
    while started.elapsed() < START_TIMEOUT {
        if let Ok(Some(status)) = child.try_wait() {
            return Err(format!("Lumina's {name} stopped while starting ({status}).\nDetails: {}", log.display()));
        }
        if answers(port, path) {
            return Ok(());
        }
        std::thread::sleep(Duration::from_millis(250));
    }
    Err(format!("Lumina's {name} did not start in {} seconds.\nDetails: {}", START_TIMEOUT.as_secs(), log.display()))
}

fn answers(port: u16, path: &str) -> bool {
    let Ok(mut stream) = TcpStream::connect(("127.0.0.1", port)) else { return false };
    let _ = stream.set_read_timeout(Some(Duration::from_secs(20)));
    let request = format!("GET {path} HTTP/1.1\r\nHost: localhost:{port}\r\nConnection: close\r\n\r\n");
    let mut head = [0u8; 12];
    stream.write_all(request.as_bytes()).is_ok() && stream.read_exact(&mut head).is_ok() && head.ends_with(b" 200")
}
