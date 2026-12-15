// RDP ПОДКЛЮЧЕНИЕ ЧЕРЕЗ ОБРАТНЫЙ QUIC-ТУННЕЛЬ

let rdpBusy = false;

// Запуск RDP-подключения по пункту контекстного меню
async function connectRDP() {
  const clientID = currentClientID;
  if (!clientID) {
    showPush("Клиент не выбран", "#ff4d4d"); // Красный
    return;
  }
  if (rdpBusy) {
    showPush("RDP-подключение уже запускается...", "#ff9800"); // Оранжевый
    return;
  }
  rdpBusy = true;

  try {
    const resp = await apiPostJson("/start-rdp-session", {
      client_id: clientID
    });

    // Тело ответа может быть как JSON, так и обычным текстом (например, 429 от RateLimit)
    const raw = await resp.text();
    let data = {};
    try {
      data = JSON.parse(raw);
    } catch (_) {
      data = {
        message: raw
      };
    }

    if (!resp.ok) {
      showPush(data.message || `Ошибка ${resp.status}`, "#ff4d4d"); // Красный
      return;
    }

	showPush("Запрос RDP-туннеля у клиента...", "#2196F3"); // Голубой, показывается только если сервер разрешил подключение

    if (!(await waitRdpReady(data.session_id))) return;

    const launched = await launchRdpUri(`firemq-rdp://${data.host}:${data.port}`);
    if (launched) {
      showPush("Запуск RDP-клиента...", "#4CAF50"); // Зелёный
    } else {
      // Окно не потеряло фокус — протокол не зарегистрирован, предлагает установить хелпер
      downloadRdpHelper();
      showPush("Протокол firemq-rdp:// не найден. Скачивается FiReRDPHelper.exe: запустите его и повторите подключение.", "#ff9800"); // Оранжевый
    }
  } catch (err) {
    showPush(`Ошибка сети: ${err.message}`, "#ff4d4d"); // Красный
  } finally {
    rdpBusy = false;
  }
}

// Ожидает готовности агента (QUIC-поток установлен), опрашивая сервер
async function waitRdpReady(sessionID) {
  const deadline = Date.now() + 40000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 600));

    let resp;
    try {
      resp = await fetch("/rdp-session-status?session=" + encodeURIComponent(sessionID), {
        credentials: "same-origin",
        cache: "no-store",
      });
    } catch (_) {
      continue; // Временная сетевая ошибка — продолжает опрос
    }

    if (!resp.ok) {
      showPush("Не удалось получить статус RDP-сессии", "#ff4d4d"); // Красный
      return false;
    }
    const st = await resp.json();
    if (st.state === "ready" || st.state === "connected") return true;
    if (st.state === "closed") {
      showPush(st.error || "RDP-сессия закрыта", "#ff4d4d"); // Красный
      return false;
    }
  }
  showPush("Таймаут ожидания подключения клиента", "#ff4d4d"); // Красный
  return false;
}

// Запускает URI и определяет по потере фокуса, был ли обработан протокол (true = обработан)
function launchRdpUri(uri) {
  return new Promise((resolve) => {
    let finished = false;

    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      resolve(result);
    };
    const onBlur = () => finish(true);
    const onVisibility = () => {
      if (document.hidden) finish(true);
    };
    const timer = setTimeout(() => finish(false), 2000);

    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);

    try {
      const a = document.createElement("a");
      a.href = uri;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (_) {
      // Игнорирует: результат определит таймер
    }
  });
}

// Скачивание архива с хелпером (только для авторизованных)
function downloadRdpHelper() {
  const a = document.createElement("a");
  a.href = "/download-rdp-helper";
  a.download = "FiReRDPHelper.exe";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

document.addEventListener("DOMContentLoaded", function() {
  const rdpBtn = document.getElementById("rdpConnectItem");
  if (rdpBtn) {
    rdpBtn.addEventListener("click", connectRDP);
  }
});