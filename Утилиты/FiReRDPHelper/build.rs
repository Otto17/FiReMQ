// Copyright (c) 2025-2026 Otto
// Лицензия: MIT (см. LICENSE)

fn main() {
    println!("cargo:rerun-if-changed=icon.ico");

    let mut res = winresource::WindowsResource::new();
    res.set_icon("icon.ico");

    res.compile().expect("Не удалось встроить иконку");
}
