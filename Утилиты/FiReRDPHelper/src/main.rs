// Copyright (c) 2025-2026 Otto
// Лицензия: MIT (см. LICENSE)

// Скрывает консольное окно при запуске программы в Release-сборке
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::os::windows::process::CommandExt;  // Доп. параметры запуска Windows-процессов

use std::{
    env,                // Работа с переменными окружения и аргументами командной строки
    fs,                 // Операции с файлами и папками
    net::Ipv4Addr,      // Проверка и разбор IPv4-адресов
    path::PathBuf,      // Формирование путей к файлам
    process::Command,   // Запуск внешних программ
};

use winreg::{
    enums::HKEY_CURRENT_USER,   // Ветка реестра текущего пользователя
    RegKey,                     // Работа с разделами и параметрами реестра
};

use windows_sys::Win32::UI::WindowsAndMessaging::{
    MessageBoxW,          // Отображение системного окна Windows
    MB_ICONERROR,         // Значок ошибки
    MB_ICONINFORMATION,   // Значок информации
    MB_OK,                // Кнопка «ОК»
};

// Основные настройки программы
const APP_NAME: &str = "FiReRDPHelper";                                                             // Название программы
const APP_VERSION: &str = env!("CARGO_PKG_VERSION");                                                // Версия из Cargo.toml
const PROTO_NAME: &str = "firemq-rdp";                                                              // Имя обрабатываемого URL-протокола
const PROTO_KEY: &str = r"Software\Classes\firemq-rdp";                                             // Раздел регистрации URL-протокола в реестре
const UNINSTALL_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\FiReRDPHelper";   // Раздел программы в списке удаления

// main — определяет действие программы на основании переданных аргументов командной строки
fn main() {
    let args: Vec<String> = env::args().skip(1).collect();

    match args.as_slice() {
        [] => install(),

        [arg] if arg.eq_ignore_ascii_case("--uninstall") => {
            uninstall();
        }

        [arg] if arg.len() > PROTO_NAME.len() + 1
            && arg.get(..PROTO_NAME.len() + 1)
                .is_some_and(|s| s.eq_ignore_ascii_case(
                    &format!("{PROTO_NAME}:")
                )) =>
        {
            handle_uri(arg);
        }

        _ => show_version(),
    }
}

// show_version — отображает пользователю текущую версию программы
fn show_version() {
    msg_box(
        APP_NAME,
        &format!("Версия \"{APP_NAME}\": {APP_VERSION}"),
        MB_OK | MB_ICONINFORMATION,
    );
}

// handle_uri — проверяет RDP-ссылку и запускает "mstsc.exe" с указанным IP-адресом и портом
fn handle_uri(raw: &str) {
    let mut target = &raw[PROTO_NAME.len() + 1..];

    if let Some(rest) = target.strip_prefix("//") {
        target = rest;
    }

    target = target.trim_end_matches('/');

    let Some((host, port_str)) = target.split_once(':') else {
        msg_box(
            APP_NAME,
            "Недопустимый адрес подключения.",
            MB_OK | MB_ICONERROR,
        );
        return;
    };

    // Только IPv4 и цифровой порт
    if port_str.is_empty()
        || !port_str.bytes().all(|b| b.is_ascii_digit())
    {
        msg_box(
            APP_NAME,
            "Недопустимый адрес подключения.",
            MB_OK | MB_ICONERROR,
        );
        return;
    }

    let Ok(ip) = host.parse::<Ipv4Addr>() else {
        msg_box(
            APP_NAME,
            "Недопустимый IP-адрес.",
            MB_OK | MB_ICONERROR,
        );
        return;
    };

    let Ok(port) = port_str.parse::<u16>() else {
        msg_box(
            APP_NAME,
            "Недопустимый порт.",
            MB_OK | MB_ICONERROR,
        );
        return;
    };

    if port == 0 {
        msg_box(
            APP_NAME,
            "Недопустимый порт.",
            MB_OK | MB_ICONERROR,
        );
        return;
    }

    let system_root = env::var_os("SystemRoot")
        .unwrap_or_else(|| r"C:\Windows".into());

    let mstsc = PathBuf::from(system_root)
        .join("System32")
        .join("mstsc.exe");


    if let Err(e) = Command::new(mstsc)
        .arg(format!("/v:{ip}:{port}"))
        .spawn()
    {
        msg_box(
            APP_NAME,
            &format!("Не удалось запустить mstsc.exe: {e}"),
            MB_OK | MB_ICONERROR,
        );
    }
}

// install_dir — возвращает путь к папке установки программы в профиле текущего пользователя
fn install_dir() -> PathBuf {
    env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_default()
        .join(APP_NAME)
}

// exe_path — возвращает полный путь к исполняемому файлу установленной программы
fn exe_path() -> PathBuf {
    install_dir().join(format!("{APP_NAME}.exe"))
}

// set_reg — создаёт раздел реестра при необходимости и записывает в него строковое значение
fn set_reg(path: &str, name: &str, value: &str)
    -> Result<(), Box<dyn std::error::Error>>
{
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    let (key, _) = hkcu.create_subkey(path)?;

    key.set_value(name, &value)?;

    Ok(())
}

// set_reg_dword — создаёт раздел реестра при необходимости и записывает в него DWORD-значение
fn set_reg_dword(path: &str, name: &str, value: u32)
    -> Result<(), Box<dyn std::error::Error>>
{
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    let (key, _) = hkcu.create_subkey(path)?;

    key.set_value(name, &value)?;

    Ok(())
}

// install — выполняет установку программы и отображает результат операции
fn install() {
    let result = install_internal();

    match result {
        Ok(()) => {
            msg_box(
                APP_NAME,
                "Установка завершена.\n\n\
                Теперь вернитесь в WEB-админку FiReMQ \
                и повторите «Подключиться по RDP».",
                MB_OK | MB_ICONINFORMATION,
            );
        }

        Err(e) => {
            msg_box(
                APP_NAME,
                &format!("Ошибка установки: {e}"),
                MB_OK | MB_ICONERROR,
            );
        }
    }
}

// install_internal — копирует EXE в папку установки и регистрирует протокол и запись удаления в реестре
fn install_internal()
    -> Result<(), Box<dyn std::error::Error>>
{
    let exe = env::current_exe()?;

    let dir = install_dir();
    let dst = exe_path();

    fs::create_dir_all(&dir)?;

    // Если программа уже запущена из папки установки, копировать её повторно не нужно
    if !exe.to_string_lossy()
        .eq_ignore_ascii_case(&dst.to_string_lossy())
    {
        fs::copy(&exe, &dst)?;
    }

    // Получение размера установленного EXE в килобайтах
    let size_kb = u32::try_from((fs::metadata(&dst)?.len() + 1023) / 1024)?;

    let dst_str = dst.to_string_lossy().to_string();
    let dir_str = dir.to_string_lossy().to_string();

    // Название зарегистрированного URL-протокола
    set_reg(
        PROTO_KEY,
        "",
        "URL:FiReMQ RDP Protocol",
    )?;

    // Пометка, что раздел реестра является обработчиком URL-протокола
    set_reg(
        PROTO_KEY,
        "URL Protocol",
        "",
    )?;

    // Путь к EXE и номер иконки для URL-протокола
    set_reg(
        &format!(r"{PROTO_KEY}\DefaultIcon"),
        "",
        &format!("\"{dst_str}\",0"),
    )?;

    // Команда запуска программы при открытии ссылки firemq-rdp
    set_reg(
        &format!(r"{PROTO_KEY}\shell\open\command"),
        "",
        &format!("\"{dst_str}\" \"%1\""),
    )?;

    // Отображаемое название программы в списке удаления установленных программ
    set_reg(
        UNINSTALL_KEY,
        "DisplayName",
        "FiReRDPHelper (RDP для FiReMQ)",
    )?;

    // Версия программы в списке удаления установленных программ
    set_reg(
        UNINSTALL_KEY,
        "DisplayVersion",
        APP_VERSION,
    )?;

    // Имя разработчика в колонке «Издатель»
    set_reg(
        UNINSTALL_KEY,
        "Publisher",
        "Otto",
    )?;

    // Путь к значку программы в списке удаления
    set_reg(
        UNINSTALL_KEY,
        "DisplayIcon",
        &format!("\"{dst_str}\",0"),
    )?;

    // Папка, в которой установлена программа
    set_reg(
        UNINSTALL_KEY,
        "InstallLocation",
        &dir_str,
    )?;

    // Команда удаления программы
    set_reg(
        UNINSTALL_KEY,
        "UninstallString",
        &format!("\"{dst_str}\" --uninstall"),
    )?;

    set_reg_dword(UNINSTALL_KEY, "NoModify", 1)?;               // Запретить изменение параметров установки
    set_reg_dword(UNINSTALL_KEY, "NoRepair", 1)?;               // Запретить восстановление установки
    set_reg_dword(UNINSTALL_KEY, "EstimatedSize", size_kb)?;    // Размер EXE в килобайтах для колонки «Размер»

    Ok(())
}

// uninstall — удаляет записи программы из реестра и запускает отложенное удаление файлов
fn uninstall() {
    let mut errors = Vec::new();

    // Удаляет ВСЕ ключи протокола вместе с вложенными ключами
    if let Err(e) = delete_reg_tree(PROTO_KEY) {
        errors.push(format!("Протокол: {e}"));
    }

    // Удаляет ВСЮ запись из списка установленных программ
    if let Err(e) = delete_reg_tree(UNINSTALL_KEY) {
        errors.push(format!("Запись удаления: {e}"));
    }

    // Запускает отдельный процесс для удаления себя
    if let Err(e) = schedule_self_cleanup() {
        errors.push(format!("Удаление файлов: {e}"));
    }

    let message = if errors.is_empty() {
        "FiReRDPHelper удалён!"
            .to_string()
    } else {
        format!(
            "Удаление завершено с ошибками:\n\n{}",
            errors.join("\n")
        )
    };

    msg_box(
        APP_NAME,
        &message,
        MB_OK | if errors.is_empty() {
            MB_ICONINFORMATION
        } else {
            MB_ICONERROR
        },
    );
}

// delete_reg_tree — удаляет указанный раздел реестра вместе со всеми вложенными разделами
fn delete_reg_tree(path: &str) -> std::io::Result<()> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);

    match hkcu.delete_subkey_all(path) {
        Ok(()) => Ok(()),

        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),

        Err(e) => Err(e),
    }
}

// schedule_self_cleanup — создаёт и запускает скрытый CMD-скрипт для удаления EXE и папки программы
fn schedule_self_cleanup() -> std::io::Result<()> {
    let temp_dir = env::temp_dir();

    let script_path = temp_dir.join(format!(
        "FiReRDPHelper-cleanup-{}.cmd",
        std::process::id()
    ));

    // Скрипт ожидает завершения программы, удаляет EXE, папку и самого себя
    let script = r#"@echo off
setlocal
set "FR_DIR=%LOCALAPPDATA%\FiReRDPHelper"
set "FR_EXE=%FR_DIR%\FiReRDPHelper.exe"

:wait_exe
del /f /q "%FR_EXE%" >nul 2>&1
if exist "%FR_EXE%" (
    ping 127.0.0.1 -n 2 >nul
    goto wait_exe
)

:wait_dir
rmdir /s /q "%FR_DIR%" >nul 2>&1
if exist "%FR_DIR%" (
    ping 127.0.0.1 -n 2 >nul
    goto wait_dir
)

del /f /q "%~f0" >nul 2>&1
"#;

    fs::write(&script_path, script)?;

    let system_root = env::var_os("SystemRoot")
        .unwrap_or_else(|| "C:\\Windows".into());

    let cmd_exe = PathBuf::from(system_root)
        .join("System32")
        .join("cmd.exe");

    Command::new(cmd_exe)
        .arg("/D")
        .arg("/C")
        .arg(&script_path)
        .creation_flags(0x08000000)
        .spawn()?;

    Ok(())
}

// msg_box — отображает системное диалоговое окно Windows с указанным заголовком, текстом и типом сообщения
fn msg_box(title: &str, text: &str, flags: u32) {
    let title: Vec<u16> =
        title.encode_utf16().chain(Some(0)).collect();

    let text: Vec<u16> =
        text.encode_utf16().chain(Some(0)).collect();

    unsafe {
        MessageBoxW(
            std::ptr::null_mut(),
            text.as_ptr(),
            title.as_ptr(),
            flags,
        );
    }
}
