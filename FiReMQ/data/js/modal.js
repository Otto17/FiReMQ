// ОБЩИЕ ФУНКЦИИ ДЛЯ МОДАЛЬНЫХ ОКОН

// Глобальный обработчик нажатия клавиш (для закрытия окна кнопкой "Esc")
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    // Проверка окна просмотра вывода результатов CMD/PowerShell
    const terminalOutputModal = document.getElementById("terminalOutputModal");
    if (terminalOutputModal && terminalOutputModal.style.display === "flex") {
      closeTerminalOutputModal();
      event.stopPropagation();
      event.preventDefault();
      return;
    }

    // Проверка окна статуса MQTT авторизации
    const mqttStatusModal = document.getElementById("mqttAuthStatusModal");
    if (mqttStatusModal && mqttStatusModal.style.display === "flex") {
      closeMqttAuthStatusModal();
      event.stopPropagation();
      event.preventDefault();
      return;
    }

    // Проверка окна "Обновление FiReAgent"
    const updateAgentModal = document.getElementById("updateAgentModal");
    if (updateAgentModal && updateAgentModal.style.display === "flex") {
        closeUpdateAgentModal();
        event.stopPropagation();
        event.preventDefault();
        return;
    }

    // Проверка окна "Список полезных команд"
    const cheatsheetModal = document.getElementById("commandCheatsheetModal");
    if (cheatsheetModal && cheatsheetModal.style.display === "flex") {
      cheatsheetModal.style.display = "none";
      event.stopPropagation();
      event.preventDefault();
      return;
    }

    // Проверка окна подтверждения изменения разрешений прав доступа
    const permissionConfirmModal = document.getElementById("permissionConfirmModal");
    if (permissionConfirmModal && permissionConfirmModal.style.display === "flex") {
      closePermissionConfirmModal();
      event.stopPropagation();
      event.preventDefault();
      return;
    }


    // Проверка окна выбора прав с разрешёнными группами
    const groupsSelectModal = document.getElementById("groupsSelectModal");
    if (groupsSelectModal && groupsSelectModal.style.display === "flex") {
      closeGroupsSelectModal();
      event.stopPropagation();
      event.preventDefault();
      return;
    }

    // Проверка окна подтверждения отмены загрузки
    const confirmCancelUploadModal = document.getElementById("confirmCancelUploadModal");
    if (confirmCancelUploadModal && confirmCancelUploadModal.style.display === "flex") {
      confirmCancelUploadModal.style.display = "none";
      event.stopPropagation();
      event.preventDefault();
      return;
    }

    // Проверка других окна подтверждения
    const confirmModal = document.getElementById("confirmDeleteRequestModal");
    if (confirmModal && confirmModal.style.display === "flex") {
      // Если окно подтверждения на переднем плане, закрывает его и не закрывает окно отчётов
      confirmModal.style.display = "none";
      event.stopPropagation();
      event.preventDefault();
    } else {
      // Если окно подтверждения не активно, закрывает другие окна
      closeDeleteModal(); 				// Для одиночного удаления
      closeDeleteCheckModal(); 			// Для массового удаления
      closeMoveModal(); 				// Для перемещения клиента в группу
      closeMoveCheckModal(); 			// Для массового перемещения клиентов в группу
      closeAccountsModal(); 			// Для учётных записей Админов
      closeMqttAuthModal(); 			// Для MQTT авторизации
      closeExecuteCommandModal(); 		// Для выполнения CMD или PowerShell команды
      closeInstallProgramModal(); 		// Для установки ПО
      closeReportModal(); 				// Для отчётов По установкам и cmd / PowerShell
      closeAboutModal();				// Для окна "О программе"
      closeUninstallFiReAgentModal();	// Для удаления FiReAgent
      closeServerStatsModal(); 			// Для окна "Статистика сервера"
	  closeUpdateAgentModal();     		// Для окна "Обновление FiReAgent"
    }
  }
});

// Проверка "sessionStorage" (Хранение сеансов) после перезагрузки страницы для вывода push-уведомлений
window.addEventListener("load", function() {
  const message = sessionStorage.getItem("pushMessage");
  const color = sessionStorage.getItem("pushColor");
  if (message && color) {
    showPush(message, color);

    // Очищает "sessionStorage" после показа уведомления
    sessionStorage.removeItem("pushMessage");
    sessionStorage.removeItem("pushColor");
  }
});


// Константы с разрешёнными символами
const REGEX_NO_SPACE = /^[a-zA-Z0-9а-яА-ЯёЁ_!@#$%&.\-\/?\[\]{}~^№€₽]+$/; // Без пробелов
const REGEX_WITH_SPACE = /^[a-zA-Z0-9а-яА-ЯёЁ _!@#$%&.\-\/?\*\+=,:|()"'–—\[\]{}~^№€₽]+$/; // С доп. символами и буквальным пробелом

// Функция для валидации ввода (без знака пробела, либо с ним и доп. символами)
function validateInput(input, allowSpace = false) {
  return (allowSpace ? REGEX_WITH_SPACE : REGEX_NO_SPACE).test(input);
}


// Получение запрещённых символов из строки (для компактной всплывающей подсказки в полях ввода)
function getForbiddenChars(input, allowSpace = false) {
  const baseRegex = allowSpace ? REGEX_WITH_SPACE : REGEX_NO_SPACE;

  // Извлекает содержимое character class: [...]
  const match = baseRegex.source.match(/^\^\[(.*)\]\+\$$/);
  if (!match) {
    console.error('Неверный формат REGEX');
    return [];
  }

  const allowedChars = match[1];

  // Инвертированный regex: всё, что НЕ разрешено
  const forbiddenRegex = new RegExp(`[^${allowedChars}]`, 'g');

  // Находит запрещённые символы
  const forbidden = input.match(forbiddenRegex) || [];

  // Убирает дубликаты
  return [...new Set(forbidden)];
}

// Функция для обновления состояния валидации поля (для компактной всплывающей подсказки в полях ввода)
function updateFieldValidation(inputElement, allowSpace = false) {
  let tooltip;

  // Ищет tooltip в обёртке или как соседний элемент
  const wrapper = inputElement.closest('.input-validation-wrapper');
  if (wrapper) {
    tooltip = wrapper.querySelector('.validation-tooltip');
  } else {
    // Ищет tooltip как следующий соседний элемент
    tooltip = inputElement.nextElementSibling;
    if (!tooltip || !tooltip.classList.contains('validation-tooltip')) {
      // Создаёт tooltip динамически если его нет
      tooltip = document.createElement('span');
      tooltip.className = 'validation-tooltip';
      inputElement.parentNode.insertBefore(tooltip, inputElement.nextSibling);
    }
  }

  if (!tooltip) return;

  const value = inputElement.value;

  if (value === '') {
    // Поле пустое — сбрасывает состояние
    inputElement.classList.remove('validation-error');
    tooltip.textContent = '';
    tooltip.classList.remove('visible');
    return;
  }

  const forbiddenChars = getForbiddenChars(value, allowSpace);

  if (forbiddenChars.length > 0) {
    inputElement.classList.add('validation-error');

    if (forbiddenChars.length === 1) {
      tooltip.textContent = `Символ '${forbiddenChars[0]}' запрещён!`;
    } else {
      const charsFormatted = forbiddenChars.map(c => `'${c}'`).join(', ');
      tooltip.textContent = `Символы ${charsFormatted} запрещены!`;
    }
    tooltip.classList.add('visible');
  } else {
    inputElement.classList.remove('validation-error');
    tooltip.textContent = '';
    tooltip.classList.remove('visible');
  }
}

// Функция для сброса состояния валидации поля (для компактной всплывающей подсказки в полях ввода)
function resetFieldValidation(inputElement) {
  inputElement.classList.remove('validation-error');

  // Ищет tooltip
  const wrapper = inputElement.closest('.input-validation-wrapper');
  let tooltip;
  if (wrapper) {
    tooltip = wrapper.querySelector('.validation-tooltip');
  } else {
    tooltip = inputElement.nextElementSibling;
  }

  if (tooltip && tooltip.classList.contains('validation-tooltip')) {
    tooltip.textContent = '';
    tooltip.classList.remove('visible');
  }
}




// МОДАЛЬНОЕ ОКНО УДЛАЛЕНИЯ КЛИЕНТА

let currentClientName = null; // Имя текущего клиента для удаления

// Удаление клиента
function deleteClient() {
  const clientRow = document.querySelector(`tr[data-id="${currentClientID}"]`);
  const clientName = clientRow ? clientRow.querySelector('[data-field="name"]').textContent : "неизвестный";

  showDeleteModal(clientName); // Отображает модальное окно с именем клиента
}

// Показ модального окна удаления клиента
function showDeleteModal(clientName) {
  const modal = document.getElementById("deleteClientModal");
  const clientNameToDelete = document.getElementById("clientNameToDelete");
  const confirmDeleteButton = document.getElementById("confirmDeleteButton");

  currentClientName = clientName; // Сохраняет имя текущего клиента
  clientNameToDelete.textContent = clientName; // Устанавливает имя клиента в модальное окно

  modal.style.display = "flex"; // Показывает модальное окно

  // Устанавливает фокус на кнопку "Удалить"
  confirmDeleteButton.focus();
}

// Закрытие модального окна "Удалить"
function closeDeleteModal() {
  const modal = document.getElementById("deleteClientModal");
  modal.style.display = "none"; // Скрывает модальное окно
}

// Подтверждение удаления клиента
function confirmDeleteClient() {
  const requestData = {
    clientID: currentClientID
  }; // Сборка данных для POST
  apiPostJson("/delete-client", requestData)

    .then((response) => {
      if (!response.ok) {
        return response.text().then((errorText) => {
          throw new Error(errorText);
        });
      }
      return response.text();
    })
    .then((data) => {
      sessionStorage.setItem("pushMessage", data);
      sessionStorage.setItem("pushColor", "#2196F3"); // Голубой
      location.reload(); // Перезагружает страницу
    })
    .catch((error) => {
      showPush(error.message, "#ff4d4d"); // Красный
    });
}

// Привязка событий к элементам модального окна
document.getElementById("closeDeleteModal").addEventListener("click", closeDeleteModal);
document.getElementById("confirmDeleteButton").addEventListener("click", confirmDeleteClient);




// МОДАЛЬНОЕ ОКНО МАССОВОГО УДАЛЕНИЯ КЛИЕНТОВ

// Удаление выделенных клиентов
function deleteCheckClient() {
  const checkedClients = Object.keys(checkboxStates).filter((clientId) => checkboxStates[clientId] === true);

  if (checkedClients.length === 0) {
    showPush("Нет выбранных клиентов для удаления.", "#ff4d4d"); // Красный
    return;
  }

  // Показ нового модального окна
  showDeleteCheckClientsModal();
}

// Показ модального окна для удаления выделенных клиентов
function showDeleteCheckClientsModal() {
  const modal = document.getElementById("deleteCheckClientsModal");
  const deleteConfirmationInput = document.getElementById("deleteConfirmationInput");
  const confirmDeleteCheckButton = document.getElementById("confirmDeleteCheckButton");

  // Сброс состояния поля ввода и кнопки
  deleteConfirmationInput.value = "";
  confirmDeleteCheckButton.disabled = true;

  modal.style.display = "flex"; // Показывает модальное окно
}

// Закрытие модального окна "Удалить выделенных"
function closeDeleteCheckModal() {
  const modal = document.getElementById("deleteCheckClientsModal");
  modal.style.display = "none"; // Скрывает модальное окно
}

// Обработчик ввода текста для активации кнопки удаления (регистронезависимый ввод)
document.getElementById("deleteConfirmationInput").addEventListener("input", function(event) {
  const confirmDeleteCheckButton = document.getElementById("confirmDeleteCheckButton");
  const inputValue = event.target.value.trim().toLowerCase(); // Приводим ввод к нижнему регистру
  confirmDeleteCheckButton.disabled = inputValue !== "удаляем!";
});

// Подтверждение удаления выделенных клиентов
function confirmDeleteCheckClients() {
  const checkedClients = Object.keys(checkboxStates)
    .filter((clientId) => checkboxStates[clientId] === true)
    .map((clientId) => clientId.replace("checkbox_", "")); // Убирает префикс "checkbox_"

  if (checkedClients.length === 0) {
    showPush("Нет выбранных клиентов для удаления.", "#ff4d4d"); // Красный
    return;
  }

  apiPostJson("/delete-selected-clients", checkedClients)

    .then((response) => {
      if (!response.ok) {
        // Получает текст ошибки от сервера для отображения в PUSH
        return response.text().then((errorText) => {
          throw new Error(errorText);
        });
      }
      return response.text();
    })
    .then((data) => {
      // Удаляет удалённых клиентов из sessionStorage
      checkedClients.forEach((clientId) => {
        const checkboxKey = `checkbox_${clientId}`; // Восстанавливает ключ с префиксом
        delete checkboxStates[checkboxKey];
        sessionStorage.removeItem(checkboxKey);
      });

      // Обновляет sessionStorage с изменённым состоянием
      sessionStorage.setItem("checkboxStates", JSON.stringify(checkboxStates));

      // Сохраняет сообщение и цвет push-уведомления в "sessionStorage" (Хранение сеансов)
      sessionStorage.setItem("pushMessage", data);
      sessionStorage.setItem("pushColor", "#2196F3"); // Голубой

      closeDeleteCheckModal(); // Закрыть модальное окно только при успехе
      location.reload(); // Перезагрузка страницы
    })
    .catch((error) => {
      // Показывает PUSH с сообщением об ошибке, модальное окно остаётся открытым
      showPush(error.message, "#ff4d4d"); // Красный
    });
}

// Привязка событий к новому модальному окну
document.getElementById("closeDeleteCheckModal").addEventListener("click", closeDeleteCheckModal);
document.getElementById("confirmDeleteCheckButton").addEventListener("click", confirmDeleteCheckClients);

// Модальное окно массового удаления клиентов
document.getElementById("deleteCheckClientsModal").addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    const input = document.getElementById("deleteConfirmationInput");
    if (input.value.trim().toLowerCase() === "удаляем!") {
      document.getElementById("confirmDeleteCheckButton").click();
    }
  }
});




// МОДАЛЬНОЕ ОКНО "Перемещение клиента"

document.addEventListener("DOMContentLoaded", function() {
  const moveClientModal = document.getElementById("moveClientModal");
  const closeMoveClientModal = document.getElementById("closeMoveClientModal");
  const confirmMoveClientButton = document.getElementById("confirmMoveClientButton");

  //Закрытие модального окна при нажатии на крестик
  closeMoveClientModal.onclick = () => (moveClientModal.style.display = "none");

  // Открытие модального окна перемещения клиента
  const moveClientBtn = document.getElementById("moveClient");
  if (moveClientBtn) {
    moveClientBtn.addEventListener("click", () => {
      loadExistingGroups(); // Автоматическая загрузка групп и подгрупп
      document.getElementById("moveClientModal").style.display = "flex";
    });
  }

  // Обработка выбора радиокнопок
  document.querySelectorAll('input[name="moveOption"]').forEach((radio) =>
    radio.addEventListener("change", (e) => {
      const isExisting = e.target.value === "existing";
      document.getElementById("existingGroups").disabled = !isExisting;
      document.getElementById("newGroupName").disabled = isExisting;
      document.getElementById("newSubgroupName").disabled = isExisting;

      // Сбрасывает валидацию при переключении
      if (isExisting) {
        resetFieldValidation(document.getElementById("newGroupName"));
        resetFieldValidation(document.getElementById("newSubgroupName"));
      }
    })
  );

  // Инициализация валидации для полей ввода групп
  const newGroupNameInput = document.getElementById("newGroupName");
  const newSubgroupNameInput = document.getElementById("newSubgroupName");

  if (newGroupNameInput) {
    newGroupNameInput.addEventListener('input', () => updateFieldValidation(newGroupNameInput, true));
  }
  if (newSubgroupNameInput) {
    newSubgroupNameInput.addEventListener('input', () => updateFieldValidation(newSubgroupNameInput, true));
  }

  // Перемещение клиента
  confirmMoveClientButton.onclick = () => {
    const clientID = currentClientID;
    const moveOption = document.querySelector('input[name="moveOption"]:checked').value;

    let newGroupID, newSubgroupID;
    if (moveOption === "existing") {
      const selectedOption = document.getElementById("existingGroups").value;
      if (!selectedOption) {
        showPush("Выберите существующую группу и подгруппу.", "#ff4d4d"); // Красный
        return;
      }
      [newGroupID, newSubgroupID] = selectedOption.split("|");
    } else {
      newGroupID = document.getElementById("newGroupName").value.trim();
      newSubgroupID = document.getElementById("newSubgroupName").value.trim();

      if (!newGroupID || !newSubgroupID) {
        showPush("Введите названия новой группы и подгруппы.", "#ff4d4d"); // Красный
        return;
      }

      // Проверка на разрешённые символы (true = разрешить пробелы)
      if (!validateInput(newGroupID, true)) {
        showPush("Имя группы содержит запрещённые символы.", "#ff4d4d"); // Красный
        return;
      }
      if (!validateInput(newSubgroupID, true)) {
        showPush("Имя подгруппы содержит запрещённые символы.", "#ff4d4d"); // Красный
        return;
      }
    }

    // Формирование данных для POST
    const requestData = {
      clientID: clientID,
      newGroupID: newGroupID,
      newSubgroupID: newSubgroupID,
    };

    apiPostJson("/move-client", requestData)

      .then((response) => {
        if (!response.ok) {
          return response.text().then((errorText) => {
            throw new Error(errorText);
          });
        }
        return response.text();
      })
      .then((data) => {
        moveClientModal.style.display = "none";

        // Сохраняет сообщение и цвет push-уведомления в "sessionStorage" (Хранение сеансов)
        sessionStorage.setItem("pushMessage", data);
        sessionStorage.setItem("pushColor", "#4CAF50"); // Зелёный
        location.reload(); // Перезагружает страницу после успешного перемещения
      })
      .catch((error) => {
        showPush(error.message, "#ff4d4d"); // Красный
      });
  };
});

// Подгрузка существующих групп и подгрупп
function loadExistingGroups() {
  fetch("/get-all-groups-and-sub-groups")
    .then((response) => response.json())
    .then((data) => {
      const existingGroupsSelect = document.getElementById("existingGroups");
      existingGroupsSelect.innerHTML = `<option value="" disabled selected>Выберите группу и подгруппу</option>`;

      let currentGroup = null; // Текущая группа
      for (const [group, subgroups] of Object.entries(data)) {
        if (group !== currentGroup) {
          // Добавляет разделитель перед началом новой группы
          const divider = document.createElement("option");
          divider.disabled = true;
          divider.textContent = "---";
          existingGroupsSelect.appendChild(divider);

          currentGroup = group;
        }

        subgroups.forEach((subgroup) => {
          const option = document.createElement("option");
          option.value = `${group}|${subgroup}`;
          option.textContent = `${group} / ${subgroup}`;
          existingGroupsSelect.appendChild(option);
        });
      }
    })
    .catch((error) => console.error("Ошибка загрузки групп:", error));
}

// Отображение выбранной группы и подгруппы
document.getElementById("existingGroups").addEventListener("change", function() {
  const selectedOption = this.value;

  if (selectedOption) {
    const [group, subgroup] = selectedOption.split("|");
    this.options[0].textContent = `Выбрана: ${group} / ${subgroup}`; // Меняет текст в первой строке
    this.options[0].classList.add("highlight-selected"); // Добавляет класс выделения
  }
});

// Поддержка нажатия Enter для перемещения клиента
document.getElementById("moveClientForm").addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    document.getElementById("confirmMoveClientButton").click();
  }
});

// Закрытие модального окна "Переместить в..."
function closeMoveModal() {
  const modal = document.getElementById("moveClientModal");
  modal.style.display = "none"; // Скрывает модальное окно
}




// МОДАЛЬНОЕ ОКНО ДЛЯ "Массовое перемещение клиентов"

// Открытие модального окна массового перемещения клиентов
function moveClientCheckClient() {
  const checkedClients = Object.keys(checkboxStates).filter((clientId) => checkboxStates[clientId] === true);

  if (checkedClients.length === 0) {
    showPush("Нет выбранных клиентов для перемещения.", "#ff4d4d"); // Красный
    return;
  }

  loadExistingGroupsCheck(); // Загрузка списка групп и подгрупп
  showMoveCheckClientsModal(); // Показывает модальное окно
}

// Показ модального окна перемещения выделенных клиентов
function showMoveCheckClientsModal() {
  const modal = document.getElementById("moveCheckClientsModal");
  modal.style.display = "flex";
}

// Закрытие модального окна
function closeMoveCheckModal() {
  const modal = document.getElementById("moveCheckClientsModal");
  modal.style.display = "none";
}

// Привязка обработчиков событий к модальному окну
document.getElementById("closeMoveCheckModal").addEventListener("click", closeMoveCheckModal);

// Обработка выбора опций (существующая группа/новая)
document.querySelectorAll('#moveCheckClientsForm input[name="moveOption"]').forEach((radio) =>
  radio.addEventListener("change", (e) => {
    const isExisting = e.target.value === "existing";
    document.getElementById("existingGroupsCheck").disabled = !isExisting;
    document.getElementById("newGroupNameCheck").disabled = isExisting;
    document.getElementById("newSubgroupNameCheck").disabled = isExisting;

    // Сбрасывает валидацию при переключении
    if (isExisting) {
      resetFieldValidation(document.getElementById("newGroupNameCheck"));
      resetFieldValidation(document.getElementById("newSubgroupNameCheck"));
    }
  })
);

// Инициализация валидации для полей ввода групп (массовое перемещение)
const newGroupNameCheckInput = document.getElementById("newGroupNameCheck");
const newSubgroupNameCheckInput = document.getElementById("newSubgroupNameCheck");

if (newGroupNameCheckInput) {
  newGroupNameCheckInput.addEventListener('input', () => updateFieldValidation(newGroupNameCheckInput, true));
}
if (newSubgroupNameCheckInput) {
  newSubgroupNameCheckInput.addEventListener('input', () => updateFieldValidation(newSubgroupNameCheckInput, true));
}

// Подтверждение массового перемещения клиентов
document.getElementById("confirmMoveCheckClientsButton").addEventListener("click", () => {
  const checkedClients = Object.keys(checkboxStates)
    .filter((clientId) => checkboxStates[clientId] === true)
    .map((clientId) => clientId.replace("checkbox_", "")); // Убирает префикс "checkbox_"

  if (checkedClients.length === 0) {
    showPush("Нет выбранных клиентов для перемещения.", "#ff4d4d"); // Красный
    return;
  }

  const moveOption = document.querySelector('#moveCheckClientsForm input[name="moveOption"]:checked').value;
  let newGroupID, newSubgroupID;

  if (moveOption === "existing") {
    const selectedOption = document.getElementById("existingGroupsCheck").value;
    if (!selectedOption) {
      showPush("Выберите существующую группу и подгруппу.", "#ff4d4d"); // Красный
      return;
    }
    [newGroupID, newSubgroupID] = selectedOption.split("|");
  } else {
    newGroupID = document.getElementById("newGroupNameCheck").value.trim();
    newSubgroupID = document.getElementById("newSubgroupNameCheck").value.trim();

    if (!newGroupID || !newSubgroupID) {
      showPush("Введите названия новой группы и подгруппы.", "#ff4d4d"); // Красный
      return;
    }

    // Проверка на разрешённые символы (true = разрешить пробелы)
    if (!validateInput(newGroupID, true)) {
      showPush("Имя группы содержит запрещённые символы.", "#ff4d4d"); // Красный
      return;
    }
    if (!validateInput(newSubgroupID, true)) {
      showPush("Имя подгруппы содержит запрещённые символы.", "#ff4d4d"); // Красный
      return;
    }
  }

  // Формирование данных для POST
  const requestData = {
    clientIDs: checkedClients,
    newGroup: newGroupID,
    newSubgroup: newSubgroupID,
  };

  apiPostJson("/move-selected-clients", requestData)
    .then((response) => {
      if (!response.ok) {
        // Читает текст ошибки
        return response.text().then((errorText) => {
          throw new Error(errorText || "Ошибка перемещения клиентов");
        });
      }
      // Если ответ успешный, парсит его как JSON
      return response.json();
    })
    .then((data) => {
      clearAllCheckboxStates(); // Снимает все галочки в sessionStorage

      let pushMessage = data.message;
      let pushColor;

      // Определяет цвет на основе поля "status"
      if (data.status === "Предупреждение") {
        pushColor = "#ff4081"; // Розовый
      } else { // "Успех" или любой другой положительный статус
        pushColor = "#4CAF50"; // Зелёный
      }

      // Сохраняет сообщение и цвет push-уведомления в sessionStorage
      sessionStorage.setItem("pushMessage", pushMessage);
      sessionStorage.setItem("pushColor", pushColor);

      closeMoveCheckModal(); // Закрывает модальное окно только при успехе
      location.reload(); // Перезагружает страницу для отображения изменений
    })
    // Критические ошибки — модальное окно остаётся открытым
    .catch((error) => showPush(error.message, "#ff4d4d")); // Красный
});

// Очистка (false) выделенных клиентов в "sessionStorage" после массового премещения клиентов
function clearAllCheckboxStates() {
  for (const clientId in checkboxStates) {
    if (checkboxStates.hasOwnProperty(clientId)) {
      checkboxStates[clientId] = false; // Устанавливает состояние в false
    }
  }
  // Сохраняет изменения в sessionStorage
  sessionStorage.setItem("checkboxStates", JSON.stringify(checkboxStates));
}

// Загрузка существующих групп и подгрупп в модальном окне
function loadExistingGroupsCheck() {
  fetch("/get-all-groups-and-sub-groups")
    .then((response) => response.json())
    .then((data) => {
      const existingGroupsSelect = document.getElementById("existingGroupsCheck");
      existingGroupsSelect.innerHTML = `<option value="" disabled selected>Выберите группу и подгруппу</option>`;

      let currentGroup = null; // Текущая группа
      for (const [group, subgroups] of Object.entries(data)) {
        if (group !== currentGroup) {
          const divider = document.createElement("option");
          divider.disabled = true;
          divider.textContent = "---";
          existingGroupsSelect.appendChild(divider);
          currentGroup = group;
        }

        subgroups.forEach((subgroup) => {
          const option = document.createElement("option");
          option.value = `${group}|${subgroup}`;
          option.textContent = `${group} / ${subgroup}`;
          existingGroupsSelect.appendChild(option);
        });
      }
    })
    .catch((error) => console.error("Ошибка загрузки групп:", error));
}

// Отображение выбранной группы и подгруппы
document.getElementById("existingGroupsCheck").addEventListener("change", function() {
  const selectedOption = this.value;

  if (selectedOption) {
    const [group, subgroup] = selectedOption.split("|");
    this.options[0].textContent = `Выбрана: ${group} / ${subgroup}`; // Меняет текст в первой строке
    this.options[0].classList.add("highlight-selected"); // Добавляет класс выделения
  }
});

// Поддержка нажатия Enter для массового перемещения клиентов
document.getElementById("moveCheckClientsForm").addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    document.getElementById("confirmMoveCheckClientsButton").click();
  }
});




// МОДАЛЬНОЕ ОКНО "Учётные записи Админов"

// Данные для модального окна подтверждения изменения разрешения
let pendingPermissionChange = null;

// Данные для модального окна выбора групп перемещения
let pendingGroupsSelection = {
  context: null, // 'new' для новой учётки, 'existing' для существующей
  permissionType: null, // 'move' для перемещения, 'delete' для удаления клиентов
  login: null, // Логин учётки (для existing)
  userName: null, // Имя учётки (для existing)
  allowAllGroups: true, // Разрешить все группы
  selectedGroups: [] // Список выбранных групп
};

// Открытие модального окна
function openAccountsModal() {
  document.getElementById("accountsModal").style.display = "flex";
  loadAccounts();

  // Обработчики для кнопок переключения пароля
  document.querySelectorAll('.toggle-password').forEach(button => {
    button.addEventListener('click', () => {
      const targetId = button.getAttribute('data-target');
      togglePasswordVisibility(targetId);
    });
  });
}

// Закрытие модального окна
function closeAccountsModal() {
  document.getElementById("accountsModal").style.display = "none";
}

// Загрузка учётных записей
function loadAccounts() {
  fetch("/get-admin-names", {})
    .then((response) => response.json())
    .then((data) => {
      const accountsList = document.getElementById("accountsList");
      accountsList.innerHTML = "";
      data.forEach((user) => {
        // Создаём форму для каждой учётной записи
        const accountForm = document.createElement("form");
        accountForm.className = "account-form";

        // Создаём контейнер для элементов учётной записи
        const accountItem = document.createElement("div");
        accountItem.className = "account-item";
        const encodedLogin = encodeURIComponent(user.auth_login);

        // Обёртка для поля имени с валидацией
        const nameWrapper = document.createElement("div");
        nameWrapper.className = "input-validation-wrapper";

        // Поле ввода имени
        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.name = `update-name-${encodedLogin}`;
        nameInput.placeholder = "Обновить имя (до 40)";
        nameInput.maxLength = 40;
        nameInput.value = user.auth_name;
        nameInput.setAttribute("origNameAdmin", user.auth_name);
        nameInput.dataset.login = encodedLogin;
        nameInput.className = "update-name";
        nameInput.required = true;

        const nameTooltip = document.createElement("span");
        nameTooltip.className = "validation-tooltip";

        nameWrapper.appendChild(nameInput);
        nameWrapper.appendChild(nameTooltip);

        // Отображение логина
        const loginDisplay = document.createElement("div");
        loginDisplay.className = "login-display";
        const loginSpan = document.createElement("span");
        loginSpan.className = "login-name";
        loginSpan.textContent = user.auth_login;
        loginDisplay.appendChild(loginSpan);

        // Обёртка для пароля с валидацией
        const passwordWrapper = document.createElement("div");
        passwordWrapper.className = "input-validation-wrapper";

        // Контейнер для пароля
        const passwordContainer = document.createElement("div");
        passwordContainer.className = "password-input-container";
        const passwordInput = document.createElement("input");
        passwordInput.type = "password";
        passwordInput.name = `update-password-${encodedLogin}`;
        passwordInput.placeholder = "Обновить пароль (до 64)";
        passwordInput.maxLength = 64;
        passwordInput.dataset.login = encodedLogin;
        passwordInput.className = "update-password";
        passwordInput.autocomplete = "off";

        // Кнопка переключения видимости пароля
        const toggleButton = document.createElement("button");
        toggleButton.type = "button";
        toggleButton.className = "toggle-password";
        toggleButton.dataset.login = encodedLogin;
        const toggleIcon = document.createElement("img");
        toggleIcon.id = `passwordIcon-${encodedLogin}`;
        toggleIcon.src = "../icon/Hide_Passwd.svg";
        toggleIcon.alt = "Показать пароль";
        toggleButton.appendChild(toggleIcon);
        passwordContainer.appendChild(passwordInput);
        passwordContainer.appendChild(toggleButton);

        const passwordTooltip = document.createElement("span");
        passwordTooltip.className = "validation-tooltip";

        passwordWrapper.appendChild(passwordContainer);
        passwordWrapper.appendChild(passwordTooltip);

        // Контейнер для иконок разрешений
        const permissionsIcons = document.createElement("div");
        permissionsIcons.className = "permissions-icons";

        // Обёртка для иконки создания с подсказкой
        const createWrapper = document.createElement("span");
        createWrapper.className = "permission-icon-wrapper";
        createWrapper.setAttribute("data-tooltip", user.perm_create ?
          "Создание новых учётных записей разрешено" :
          "Создание новых учётных записей запрещено");
        const createIcon = document.createElement("img");
        createIcon.src = user.perm_create ? "../icon/Permission_Create_ON.svg" : "../icon/Permission_Create_OFF.svg";
        createIcon.alt = user.perm_create ? "Создание разрешено" : "Создание запрещено";
        createIcon.className = "permission-icon";
        createWrapper.appendChild(createIcon);

        // Обёртка для иконки изменения с подсказкой
        const updateWrapper = document.createElement("span");
        updateWrapper.className = "permission-icon-wrapper";
        updateWrapper.setAttribute("data-tooltip", user.perm_update ?
          "Обновление действующих учётных записей разрешено" :
          "Обновление действующих учётных записей запрещено");
        const updateIcon = document.createElement("img");
        updateIcon.src = user.perm_update ? "../icon/Permission_Update_ON.svg" : "../icon/Permission_Update_OFF.svg";
        updateIcon.alt = user.perm_update ? "Обновление разрешено" : "Обновление запрещено";
        updateIcon.className = "permission-icon";
        updateWrapper.appendChild(updateIcon);

        // Обёртка для иконки удаления с подсказкой
        const deleteWrapper = document.createElement("span");
        deleteWrapper.className = "permission-icon-wrapper";
        deleteWrapper.setAttribute("data-tooltip", user.perm_delete ?
          "Удаление действующих учётных записей разрешено" :
          "Удаление действующих учётных записей запрещено");
        const deleteIcon = document.createElement("img");
        deleteIcon.src = user.perm_delete ? "../icon/Permission_Delete_ON.svg" : "../icon/Permission_Delete_OFF.svg";
        deleteIcon.alt = user.perm_delete ? "Удаление разрешено" : "Удаление запрещено";
        deleteIcon.className = "permission-icon";
        deleteWrapper.appendChild(deleteIcon);

        // Обёртка для иконки переименования клиентов с подсказкой
        const renameClientsWrapper = document.createElement("span");
        renameClientsWrapper.className = "permission-icon-wrapper";

        // Формирует подсказку с учётом разрешённых групп для переименования
        let renameClientsTooltip;
        if (!user.perm_rename_clients) {
          renameClientsTooltip = "Переименование клиентов запрещено";
        } else if (!user.perm_rename_clients_groups || user.perm_rename_clients_groups.length === 0) {
          renameClientsTooltip = "Переименование клиентов разрешено (все группы)";
        } else {
          renameClientsTooltip = `Переименование клиентов разрешено (группы: ${user.perm_rename_clients_groups.join(", ")})`;
        }
        renameClientsWrapper.setAttribute("data-tooltip", renameClientsTooltip);

        const renameClientsIcon = document.createElement("img");
        // Определяет иконку для переименования клиентов: OFF/HALF/ON
        if (!user.perm_rename_clients) {
          renameClientsIcon.src = "../icon/Permission_Rename_OFF.svg";
          renameClientsIcon.alt = "Переименование запрещено";
        } else if (user.perm_rename_clients_groups && user.perm_rename_clients_groups.length > 0) {
          renameClientsIcon.src = "../icon/Permission_Rename_HALF.svg";
          renameClientsIcon.alt = "Переименование разрешено (частично)";
        } else {
          renameClientsIcon.src = "../icon/Permission_Rename_ON.svg";
          renameClientsIcon.alt = "Переименование разрешено (все группы)";
        }
        renameClientsIcon.className = "permission-icon";
        renameClientsWrapper.appendChild(renameClientsIcon);

        // Обёртка для иконки удаления клиентов с подсказкой
        const deleteClientsWrapper = document.createElement("span");
        deleteClientsWrapper.className = "permission-icon-wrapper";

        // Формирует подсказку с учётом разрешённых групп для удаления
        let deleteClientsTooltip;
        if (!user.perm_delete_clients) {
          deleteClientsTooltip = "Удаление клиентов запрещено";
        } else if (!user.perm_delete_clients_groups || user.perm_delete_clients_groups.length === 0) {
          deleteClientsTooltip = "Удаление клиентов разрешено (все группы)";
        } else {
          deleteClientsTooltip = `Удаление клиентов разрешено (группы: ${user.perm_delete_clients_groups.join(", ")})`;
        }
        deleteClientsWrapper.setAttribute("data-tooltip", deleteClientsTooltip);

        const deleteClientsIcon = document.createElement("img");
        // Определяет иконку для удаления клиентов: OFF/HALF/ON
        if (!user.perm_delete_clients) {
          deleteClientsIcon.src = "../icon/Permission_DeleteUser_OFF.svg";
          deleteClientsIcon.alt = "Удаление клиентов запрещено";
        } else if (user.perm_delete_clients_groups && user.perm_delete_clients_groups.length > 0) {
          deleteClientsIcon.src = "../icon/Permission_DeleteUser_HALF.svg";
          deleteClientsIcon.alt = "Удаление клиентов разрешено (частично)";
        } else {
          deleteClientsIcon.src = "../icon/Permission_DeleteUser_ON.svg";
          deleteClientsIcon.alt = "Удаление клиентов разрешено (все группы)";
        }
        deleteClientsIcon.className = "permission-icon";
        deleteClientsWrapper.appendChild(deleteClientsIcon);

        // Обёртка для иконки перемещения клиентов с подсказкой
        const moveClientsWrapper = document.createElement("span");
        moveClientsWrapper.className = "permission-icon-wrapper";

        // Формирует подсказку с учётом разрешённых групп
        let moveTooltip;
        if (!user.perm_move_clients) {
          moveTooltip = "Перемещение клиентов запрещено";
        } else if (!user.perm_move_clients_groups || user.perm_move_clients_groups.length === 0) {
          moveTooltip = "Перемещение клиентов разрешено (все группы)";
        } else {
          moveTooltip = `Перемещение клиентов разрешено (группы: ${user.perm_move_clients_groups.join(", ")})`;
        }
        moveClientsWrapper.setAttribute("data-tooltip", moveTooltip);

        const moveClientsIcon = document.createElement("img");
        // Определяет иконку для перемещения клиентов: OFF/HALF/ON
        if (!user.perm_move_clients) {
          moveClientsIcon.src = "../icon/Permission_MovingGroup_OFF.svg";
          moveClientsIcon.alt = "Перемещение клиентов запрещено";
        } else if (user.perm_move_clients_groups && user.perm_move_clients_groups.length > 0) {
          moveClientsIcon.src = "../icon/Permission_MovingGroup_HALF.svg";
          moveClientsIcon.alt = "Перемещение клиентов разрешено (частично)";
        } else {
          moveClientsIcon.src = "../icon/Permission_MovingGroup_ON.svg";
          moveClientsIcon.alt = "Перемещение клиентов разрешено (все группы)";
        }
        moveClientsIcon.className = "permission-icon";
        moveClientsWrapper.appendChild(moveClientsIcon);

        // Обёртка для иконки полного удаления FiReAgent с подсказкой
        const uninstallAgentsWrapper = document.createElement("span");
        uninstallAgentsWrapper.className = "permission-icon-wrapper";
        uninstallAgentsWrapper.setAttribute("data-tooltip", user.perm_uninstall_agents ?
          "Полное удаление FiReAgent разрешено" :
          "Полное удаление FiReAgent запрещено");
        const uninstallAgentsIcon = document.createElement("img");
        uninstallAgentsIcon.src = user.perm_uninstall_agents ? "../icon/Permission_DeleteFiReAgent_ON.svg" : "../icon/Permission_DeleteFiReAgent_OFF.svg";
        uninstallAgentsIcon.alt = user.perm_uninstall_agents ? "Удаление FiReAgent разрешено" : "Удаление FiReAgent запрещено";
        uninstallAgentsIcon.className = "permission-icon";
        uninstallAgentsWrapper.appendChild(uninstallAgentsIcon);

        // Обёртка для иконки отправки cmd/PowerShell команд с подсказкой
        const terminalCommandsWrapper = document.createElement("span");
        terminalCommandsWrapper.className = "permission-icon-wrapper";

        // Формирует подсказку с учётом разрешённых групп для cmd/PowerShell команд
        let terminalCommandsTooltip;
        if (!user.perm_terminal_commands) {
          terminalCommandsTooltip = "Отправка cmd/PowerShell команд запрещена";
        } else if (!user.perm_terminal_commands_groups || user.perm_terminal_commands_groups.length === 0) {
          terminalCommandsTooltip = "Отправка cmd/PowerShell команд разрешена (все группы)";
        } else {
          terminalCommandsTooltip = `Отправка cmd/PowerShell команд разрешена (группы: ${user.perm_terminal_commands_groups.join(", ")})`;
        }
        terminalCommandsWrapper.setAttribute("data-tooltip", terminalCommandsTooltip);

        const terminalCommandsIcon = document.createElement("img");
        // Определяет иконку для cmd/PowerShell команд: OFF/HALF/ON
        if (!user.perm_terminal_commands) {
          terminalCommandsIcon.src = "../icon/Permission_cmd_PowerShell_OFF.svg";
          terminalCommandsIcon.alt = "Терминальные команды запрещены";
        } else if (user.perm_terminal_commands_groups && user.perm_terminal_commands_groups.length > 0) {
          terminalCommandsIcon.src = "../icon/Permission_cmd_PowerShell_HALF.svg";
          terminalCommandsIcon.alt = "Терминальные команды разрешены (частично)";
        } else {
          terminalCommandsIcon.src = "../icon/Permission_cmd_PowerShell_ON.svg";
          terminalCommandsIcon.alt = "Терминальные команды разрешены (все группы)";
        }
        terminalCommandsIcon.className = "permission-icon";
        terminalCommandsWrapper.appendChild(terminalCommandsIcon);

        // Обёртка для иконки установки ПО с подсказкой
        const installProgramsWrapper = document.createElement("span");
        installProgramsWrapper.className = "permission-icon-wrapper";

        // Формирует подсказку с учётом разрешённых групп для установки ПО
        let installProgramsTooltip;
        if (!user.perm_install_programs) {
          installProgramsTooltip = "Установка ПО запрещена";
        } else if (!user.perm_install_programs_groups || user.perm_install_programs_groups.length === 0) {
          installProgramsTooltip = "Установка ПО разрешена (все группы)";
        } else {
          installProgramsTooltip = `Установка ПО разрешена (группы: ${user.perm_install_programs_groups.join(", ")})`;
        }
        installProgramsWrapper.setAttribute("data-tooltip", installProgramsTooltip);

        const installProgramsIcon = document.createElement("img");
        // Определяет иконку для установки ПО: OFF/HALF/ON
        if (!user.perm_install_programs) {
          installProgramsIcon.src = "../icon/Permission_InstallProgram_OFF.svg";
          installProgramsIcon.alt = "Установка ПО запрещена";
        } else if (user.perm_install_programs_groups && user.perm_install_programs_groups.length > 0) {
          installProgramsIcon.src = "../icon/Permission_InstallProgram_HALF.svg";
          installProgramsIcon.alt = "Установка ПО разрешена (частично)";
        } else {
          installProgramsIcon.src = "../icon/Permission_InstallProgram_ON.svg";
          installProgramsIcon.alt = "Установка ПО разрешена (все группы)";
        }
        installProgramsIcon.className = "permission-icon";
        installProgramsWrapper.appendChild(installProgramsIcon);
		
		// Обёртка для иконки RDP-подключения с подсказкой
		const rdpWrapper = document.createElement("span");
		rdpWrapper.className = "permission-icon-wrapper";

		// Формирует подсказку с учётом разрешённых групп для RDP
		let rdpTooltip;
		if (!user.perm_rdp) {
		  rdpTooltip = "RDP-подключение к клиентам запрещено";
		} else if (!user.perm_rdp_groups || user.perm_rdp_groups.length === 0) {
		  rdpTooltip = "RDP-подключение к клиентам разрешено (все группы)";
		} else {
		  rdpTooltip = `RDP-подключение к клиентам разрешено (группы: ${user.perm_rdp_groups.join(", ")})`;
		}
		rdpWrapper.setAttribute("data-tooltip", rdpTooltip);

		const rdpIcon = document.createElement("img");
		// Определяет иконку для RDP: OFF/HALF/ON
		if (!user.perm_rdp) {
		  rdpIcon.src = "../icon/Permission_RDP_OFF.svg";
		  rdpIcon.alt = "RDP-подключение запрещено";
		} else if (user.perm_rdp_groups && user.perm_rdp_groups.length > 0) {
		  rdpIcon.src = "../icon/Permission_RDP_HALF.svg";
		  rdpIcon.alt = "RDP-подключение разрешено (частично)";
		} else {
		  rdpIcon.src = "../icon/Permission_RDP_ON.svg";
		  rdpIcon.alt = "RDP-подключение разрешено (все группы)";
		}
		rdpIcon.className = "permission-icon";
		rdpWrapper.appendChild(rdpIcon);

        // Обёртка для иконки системных настроек с подсказкой
        const systemSettingsWrapper = document.createElement("span");
        systemSettingsWrapper.className = "permission-icon-wrapper";
        systemSettingsWrapper.setAttribute("data-tooltip", user.perm_system_settings ?
          "Системные настройки разрешены (обновление/откат, MQTT авторизация)" :
          "Системные настройки запрещены (обновление/откат, MQTT авторизация)");
        const systemSettingsIcon = document.createElement("img");
        systemSettingsIcon.src = user.perm_system_settings ? "../icon/Permission_SystemSettings_ON.svg" : "../icon/Permission_SystemSettings_OFF.svg";
        systemSettingsIcon.alt = user.perm_system_settings ? "Системные настройки разрешены" : "Системные настройки запрещены";
        systemSettingsIcon.className = "permission-icon";
        systemSettingsWrapper.appendChild(systemSettingsIcon);

        // Добавляет обработчики для корректировки позиции подсказок
        createWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        updateWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        deleteWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        renameClientsWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        deleteClientsWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        moveClientsWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        uninstallAgentsWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        terminalCommandsWrapper.addEventListener('mouseenter', adjustTooltipPosition);
        installProgramsWrapper.addEventListener('mouseenter', adjustTooltipPosition);
		rdpWrapper.addEventListener('mouseenter', adjustTooltipPosition);

        // Добавляет обработчики клика для изменения разрешений
        createWrapper.addEventListener('click', () => {
          showPermissionConfirmModal(encodedLogin, user.auth_name, 'create', !user.perm_create);
        });
        updateWrapper.addEventListener('click', () => {
          showPermissionConfirmModal(encodedLogin, user.auth_name, 'update', !user.perm_update);
        });
        deleteWrapper.addEventListener('click', () => {
          showPermissionConfirmModal(encodedLogin, user.auth_name, 'delete', !user.perm_delete);
        });
        renameClientsWrapper.addEventListener('click', () => {
          // Открывает модальное окно выбора групп для переименования клиентов
          openGroupsSelectModal('existing', 'rename', encodedLogin, user.auth_name, user.perm_rename_clients, user.perm_rename_clients_groups || []);
        });
        deleteClientsWrapper.addEventListener('click', () => {
          // Открывает модальное окно выбора групп для удаления клиентов
          openGroupsSelectModal('existing', 'delete', encodedLogin, user.auth_name, user.perm_delete_clients, user.perm_delete_clients_groups || []);
        });
        moveClientsWrapper.addEventListener('click', () => {
          // Открывает модальное окно выбора групп для перемещения клиентов
          openGroupsSelectModal('existing', 'move', encodedLogin, user.auth_name, user.perm_move_clients, user.perm_move_clients_groups || []);
        });
        uninstallAgentsWrapper.addEventListener('click', () => {
          showPermissionConfirmModal(encodedLogin, user.auth_name, 'uninstall_agents', !user.perm_uninstall_agents);
        });
        terminalCommandsWrapper.addEventListener('click', () => {
          // Открывает модальное окно выбора групп для cmd/PowerShell команд
          openGroupsSelectModal('existing', 'terminal', encodedLogin, user.auth_name, user.perm_terminal_commands, user.perm_terminal_commands_groups || []);
        });
        installProgramsWrapper.addEventListener('click', () => {
          // Открывает модальное окно выбора групп для установки ПО
          openGroupsSelectModal('existing', 'install', encodedLogin, user.auth_name, user.perm_install_programs, user.perm_install_programs_groups || []);
        });
		rdpWrapper.addEventListener('click', () => {
		  // Открывает модальное окно выбора групп для RDP-подключения
		  openGroupsSelectModal('existing', 'rdp', encodedLogin, user.auth_name, user.perm_rdp, user.perm_rdp_groups || []);
		});
        systemSettingsWrapper.addEventListener('click', () => {
          showPermissionConfirmModal(encodedLogin, user.auth_name, 'system_settings', !user.perm_system_settings);
        });

        // Добавляет стиль курсора для кликабельных иконок
        createWrapper.style.cursor = 'pointer';
        updateWrapper.style.cursor = 'pointer';
        deleteWrapper.style.cursor = 'pointer';
        renameClientsWrapper.style.cursor = 'pointer';
        deleteClientsWrapper.style.cursor = 'pointer';
        moveClientsWrapper.style.cursor = 'pointer';
        uninstallAgentsWrapper.style.cursor = 'pointer';
        terminalCommandsWrapper.style.cursor = 'pointer';
        installProgramsWrapper.style.cursor = 'pointer';
		rdpWrapper.style.cursor = 'pointer';
        systemSettingsWrapper.style.cursor = 'pointer';

        // Добавляет обёртки с иконками в контейнер
        permissionsIcons.appendChild(createWrapper);
        permissionsIcons.appendChild(updateWrapper);
        permissionsIcons.appendChild(deleteWrapper);
        permissionsIcons.appendChild(renameClientsWrapper);
        permissionsIcons.appendChild(deleteClientsWrapper);
        permissionsIcons.appendChild(moveClientsWrapper);
        permissionsIcons.appendChild(uninstallAgentsWrapper);
        permissionsIcons.appendChild(terminalCommandsWrapper);
        permissionsIcons.appendChild(installProgramsWrapper);
		permissionsIcons.appendChild(rdpWrapper);
        permissionsIcons.appendChild(systemSettingsWrapper);

        // Информация о датах
        const dateInfo = document.createElement("div");
        dateInfo.className = "date-info";
        if (user.date_change === "--.--.--(--:--)")
          dateInfo.classList.add("padding-right-26");
        dateInfo.innerHTML = `Создан: ${user.date_create} | Изменён: ${user.date_change}`;

        // Кнопка "Обновить"
        const updateButton = document.createElement("button");
        updateButton.type = "button"; // Изменяет тип на button
        updateButton.className = "save-buttonModal update-button";
        updateButton.dataset.login = encodedLogin;
        updateButton.textContent = "Обновить";

        // Кнопка "Удалить"
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "save-buttonModal delete-button";
        deleteButton.dataset.login = encodedLogin;
        deleteButton.textContent = "Удалить";

        // Собирает элементы в "accountItem"
        accountItem.appendChild(nameWrapper);
        accountItem.appendChild(loginDisplay);
        accountItem.appendChild(passwordWrapper);
        accountItem.appendChild(permissionsIcons);
        accountItem.appendChild(dateInfo);
        accountItem.appendChild(updateButton);
        accountItem.appendChild(deleteButton);

        // Добавляет "accountItem" в форму
        accountForm.appendChild(accountItem);

        // Добавляет форму в "accountsList"
        accountsList.appendChild(accountForm);

        // Обработчики событий для кнопок
        toggleButton.addEventListener("click", () => {
          togglePasswordVisibility(encodedLogin);
        });

        updateButton.addEventListener("click", (event) => {
          event.preventDefault(); // Предотвращает любые действия формы
          toggleUpdateButtonState(encodedLogin);
        });

        deleteButton.addEventListener("click", () => {
          toggleDeleteButtonState(encodedLogin);
        });

        // Инициализация валидации для динамических полей
        initDynamicFieldValidation(nameInput, passwordInput);
      });
    })
    .catch((error) => console.error("Ошибка загрузки учётных записей:", error));
}

// Обновление учётной записи
function updateUser(login) {
  const newName = document.querySelector(`.update-name[data-login="${login}"]`).value;
  const newPassword = document.querySelector(`.update-password[data-login="${login}"]`).value;

  const updateData = {
    auth_login: login,
    auth_new_name: newName,
    auth_new_password: newPassword,
  };

  apiPostJson("/update-admin", updateData)

    .then((response) => response.text())
    .then((message) => {
      showPush(message, "#2196F3"); // Голубой
      loadAccounts();

      if (newName.trim() !== '') {
        fetchAuthName();
      }
    })
    .catch((error) => console.error("Ошибка обновления пользователя:", error));
}

// Функция для изменения состояния кнопки "Обновить"
function toggleUpdateButtonState(login) {
  const updateButton = document.querySelector(`button.update-button[data-login="${login}"]`);

  if (!updateButton) return;

  const handleConfirm = (e) => {
    e.preventDefault();
    updateUser(login);
  };

  const handleCancel = (e) => {
    if (e.button === 0) {
      resetUpdateButtonState(updateButton);
    }
  };

  const resetUpdateButtonState = (button) => {
    button.textContent = "Обновить";
    button.classList.remove("confirm-mode");
    button.removeEventListener("contextmenu", handleConfirm);
    button.removeEventListener("click", handleCancel);
  };

  if (!updateButton.classList.contains("confirm-mode")) {
    const nameInput = document.querySelector(`.update-name[data-login="${login}"]`);
    const origName = nameInput.getAttribute("origNameAdmin").trim();
    const newName = nameInput.value.trim();
    const newPassword = document.querySelector(`.update-password[data-login="${login}"]`).value;

    // Проверка на пустое имя
    if (!newName) {
      showPush("Имя пользователя должно быть заполнено.", "#ff4081"); // Розовый
      return;
    }

    // Проверка на совпадение имени и пустой пароль
    if (newName === origName && newPassword === "") {
      showPush("Имя админа совпадает с текущим!", "#ff4081"); // Розовый
      return;
    }

    // Проверка на спецсимволы по каждому полю отдельно
    if (!validateInput(newName, true)) {
      showPush("Имя обновляемого админа содержит запрещённые символы!", "#ff4081"); // Розовый
      return;
    }

    if (newPassword && !validateInput(newPassword)) {
      showPush("Пароль обновляемого админа содержит запрещённые символы!", "#ff4081"); // Розовый
      return;
    }

    updateButton.textContent = "Подтверди ПКМ";
    updateButton.classList.add("confirm-mode");

    updateButton.addEventListener("contextmenu", handleConfirm);
    updateButton.addEventListener("click", handleCancel);
  }
}

// Удаление учётной записи
function deleteUser(login) {
  const deleteData = {
    auth_login: login
  };
  apiPostJson("/delete-admin", deleteData)

    .then(response => {
      const status = response.status;
      return response.text().then(text => ({
        status,
        text
      }));
    })
    .then(({
      status,
      text
    }) => {
      if (status === 200) {
        showPush(text, "#ff4d4d"); // Красный
        loadAccounts();
      } else if (status === 401) {
        showPush(text, "#ff4d4d"); // Красный
        // Перезагружает страницу через 1,5 секунды (что бы успеть увидеть PUSH уведомление)
        setTimeout(() => {
          window.location.href = "/auth.html";
        }, 1500);
      } else {
        showPush(text, "#ff4d4d"); // Красный
      }
    })
    .catch((error) => console.error("Ошибка удаления пользователя:", error));
}

// Функция для изменения состояния кнопки "Удалить"
function toggleDeleteButtonState(login) {
  // Использует более надёжный селектор
  const deleteButton = document.querySelector(`button.save-buttonModal[data-login="${login}"]:not(.update-button)`);

  // Проверяет, что кнопка найдена
  if (!deleteButton) {
    console.error('Кнопка "Удалить" не найдена для логина:', login);
    return;
  }

  const handleConfirm = (e) => {
    e.preventDefault();
    deleteUser(login);
  };

  const handleCancel = (e) => {
    if (e.button === 0) {
      resetDeleteButtonState(deleteButton);
    }
  };

  const resetDeleteButtonState = (button) => {
    button.textContent = "Удалить";
    button.classList.remove("confirm-mode");

    button.removeEventListener("contextmenu", handleConfirm);
    button.removeEventListener("click", handleCancel);
  };

  if (!deleteButton.classList.contains("confirm-mode")) {
    deleteButton.textContent = "Подтверди ПКМ";
    deleteButton.classList.add("confirm-mode");

    deleteButton.removeEventListener("contextmenu", handleConfirm);
    deleteButton.removeEventListener("click", handleCancel);

    deleteButton.addEventListener("contextmenu", handleConfirm);
    deleteButton.addEventListener("click", handleCancel);
  }
}

// Добавление новой учётной записи
document.getElementById("addUserForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const newName = document.getElementById("newName").value;
  const newLogin = document.getElementById("newLogin").value;
  const newPassword = document.getElementById("newPassword").value;

  // Получает состояние чекбоксов разрешений
  const permCreate = document.getElementById("permCreate").checked;
  const permUpdate = document.getElementById("permUpdate").checked;
  const permDelete = document.getElementById("permDelete").checked;
  const permRenameClientsCheckbox = document.getElementById("permRenameClients");
  const permRenameClients = permRenameClientsCheckbox.checked;
  const permRenameClientsGroups = permRenameClientsCheckbox.dataset.allowedGroups ?
    JSON.parse(permRenameClientsCheckbox.dataset.allowedGroups) : [];
  const permDeleteClientsCheckbox = document.getElementById("permDeleteClients");
  const permDeleteClients = permDeleteClientsCheckbox.checked;
  const permDeleteClientsGroups = permDeleteClientsCheckbox.dataset.allowedGroups ?
    JSON.parse(permDeleteClientsCheckbox.dataset.allowedGroups) : [];
  const permMoveClientsCheckbox = document.getElementById("permMoveClients");
  const permMoveClients = permMoveClientsCheckbox.checked;
  const permMoveClientsGroups = permMoveClientsCheckbox.dataset.allowedGroups ?
    JSON.parse(permMoveClientsCheckbox.dataset.allowedGroups) : [];
  const permUninstallAgents = document.getElementById("permUninstallAgents").checked;
  const permTerminalCommandsCheckbox = document.getElementById("permTerminalCommands");
  const permTerminalCommands = permTerminalCommandsCheckbox.checked;
  const permTerminalCommandsGroups = permTerminalCommandsCheckbox.dataset.allowedGroups ?
    JSON.parse(permTerminalCommandsCheckbox.dataset.allowedGroups) : [];
  const permInstallProgramsCheckbox = document.getElementById("permInstallPrograms");
  const permInstallPrograms = permInstallProgramsCheckbox.checked;
  const permInstallProgramsGroups = permInstallProgramsCheckbox.dataset.allowedGroups ?
    JSON.parse(permInstallProgramsCheckbox.dataset.allowedGroups) : [];
  const permRDPCheckbox = document.getElementById("permRDP");
  const permRDP = permRDPCheckbox.checked;
  const permRDPGroups = permRDPCheckbox.dataset.allowedGroups ?
    JSON.parse(permRDPCheckbox.dataset.allowedGroups) : [];
  const permSystemSettings = document.getElementById("permSystemSettings").checked;

  // Проверка на пустые поля
  if (!newName || !newLogin || !newPassword) {
    showPush("Все поля должны быть заполнены.", "#ff4081"); // Розовый
    return;
  }

  // Проверка на спецсимволы по каждому полю отдельно
  if (!validateInput(newName, true)) {
    showPush("Имя нового админа содержит запрещённые символы!", "#ff4081"); // Розовый
    return;
  }

  if (!validateInput(newLogin)) {
    showPush("Логин нового админа содержит запрещённые символы!", "#ff4081"); // Розовый
    return;
  }

  if (!validateInput(newPassword)) {
    showPush("Пароль нового админа содержит запрещённые символы!", "#ff4081"); // Розовый
    return;
  }

  const addData = {
    auth_name: newName,
    auth_login: newLogin,
    auth_password: newPassword,
    perm_create: permCreate,
    perm_update: permUpdate,
    perm_delete: permDelete,
    perm_rename_clients: permRenameClients,
    perm_rename_clients_groups: permRenameClientsGroups,
    perm_delete_clients: permDeleteClients,
    perm_delete_clients_groups: permDeleteClientsGroups,
    perm_move_clients: permMoveClients,
    perm_move_clients_groups: permMoveClientsGroups,
    perm_uninstall_agents: permUninstallAgents,
    perm_terminal_commands: permTerminalCommands,
    perm_terminal_commands_groups: permTerminalCommandsGroups,
    perm_install_programs: permInstallPrograms,
    perm_install_programs_groups: permInstallProgramsGroups,
	perm_rdp: permRDP,
	perm_rdp_groups: permRDPGroups,
    perm_system_settings: permSystemSettings,
  };

  apiPostJson("/add-admin", addData)

    .then(response => {
      if (response.ok) {
        return response.text();
      } else if (response.status === 409) {
        return response.text().then(text => Promise.reject(text));
      } else {
        return response.text().then(text => Promise.reject(text));
      }
    })
    .then(message => {
      showPush(message, "#4CAF50"); // Зелёный
      loadAccounts();
      document.getElementById("addUserForm").reset();

      // Сбрасывает данные о группах переименования клиентов
      const permRenameClientsCheckbox = document.getElementById("permRenameClients");
      if (permRenameClientsCheckbox) {
        permRenameClientsCheckbox.dataset.allowedGroups = '[]';
        const renameIndicator = permRenameClientsCheckbox.parentElement.querySelector('.groups-indicator');
        if (renameIndicator) renameIndicator.remove();
      }

      // Сбрасывает данные о группах перемещения
      const permMoveClientsCheckbox = document.getElementById("permMoveClients");
      if (permMoveClientsCheckbox) {
        permMoveClientsCheckbox.dataset.allowedGroups = '[]';
        const moveIndicator = permMoveClientsCheckbox.parentElement.querySelector('.groups-indicator');
        if (moveIndicator) moveIndicator.remove();
      }

      // Сбрасывает данные о группах удаления клиентов
      const permDeleteClientsCheckbox = document.getElementById("permDeleteClients");
      if (permDeleteClientsCheckbox) {
        permDeleteClientsCheckbox.dataset.allowedGroups = '[]';
        const deleteIndicator = permDeleteClientsCheckbox.parentElement.querySelector('.groups-indicator');
        if (deleteIndicator) deleteIndicator.remove();
      }

      // Сбрасывает данные о группах cmd/PowerShell команд
      const permTerminalCommandsCheckbox = document.getElementById("permTerminalCommands");
      if (permTerminalCommandsCheckbox) {
        permTerminalCommandsCheckbox.dataset.allowedGroups = '[]';
        const terminalIndicator = permTerminalCommandsCheckbox.parentElement.querySelector('.groups-indicator');
        if (terminalIndicator) terminalIndicator.remove();
      }

      // Сбрасывает данные о группах установки ПО
      const permInstallProgramsCheckbox = document.getElementById("permInstallPrograms");
      if (permInstallProgramsCheckbox) {
        permInstallProgramsCheckbox.dataset.allowedGroups = '[]';
        const installIndicator = permInstallProgramsCheckbox.parentElement.querySelector('.groups-indicator');
        if (installIndicator) installIndicator.remove();
      }
	  
	  // Сбрасывает данные о группах RDP-подключения
	  const permRDPCheckbox = document.getElementById("permRDP");
	  if (permRDPCheckbox) {
		permRDPCheckbox.dataset.allowedGroups = '[]';
		const rdpIndicator = permRDPCheckbox.parentElement.querySelector('.groups-indicator');
		if (rdpIndicator) rdpIndicator.remove();
		}
    })
    .catch(errorMessage => {
      showPush(errorMessage, "#ff4081"); // Розовый
    });
});

// Обработка клика по ссылке "Учётные записи"
document.getElementById("accountsLink").addEventListener("click", function(event) {
  event.preventDefault(); // Предотвращает стандартное поведение ссылки
  openAccountsModal();
});

// Функция для переключения видимости пароля
function togglePasswordVisibility(elementId) {
  let passwordInput, passwordIcon;

  if (elementId.startsWith("new")) {
    passwordInput = document.getElementById(elementId);
    passwordIcon = document.getElementById(`${elementId}Icon`);
  } else {
    passwordInput = document.querySelector(`.update-password[data-login="${elementId}"]`);
    passwordIcon = document.getElementById(`passwordIcon-${elementId}`);
  }

  if (passwordInput && passwordIcon) {
    const isPasswordHidden = passwordInput.getAttribute("type") === "password";
    passwordInput.setAttribute("type", isPasswordHidden ? "text" : "password");
    passwordIcon.setAttribute("src", isPasswordHidden ? "../icon/Show_Passwd.svg" : "../icon/Hide_Passwd.svg");
    passwordIcon.setAttribute("alt", isPasswordHidden ? "Показать пароль" : "Скрыть пароль");
  }
}

// Обработчик закрытия модального окна крестиком и инициализация валидации
document.addEventListener("DOMContentLoaded", function() {
  const closeButton = document.getElementById("closeAccountsModal");
  if (closeButton) {
    closeButton.addEventListener("click", closeAccountsModal);
  }

  // Инициализация валидации для статических полей
  initStaticFieldsValidation();

  // Обработчик клика на чекбокс перемещения клиентов для новой учётки
  const permMoveClientsCheckbox = document.getElementById("permMoveClients");
  if (permMoveClientsCheckbox) {
    permMoveClientsCheckbox.addEventListener("click", function(e) {
      // Предотвращает стандартное поведение чекбокса
      e.preventDefault();
      // Открывает модальное окно выбора групп
      const currentChecked = permMoveClientsCheckbox.checked;
      const currentGroups = permMoveClientsCheckbox.dataset.allowedGroups ?
        JSON.parse(permMoveClientsCheckbox.dataset.allowedGroups) : [];
      openGroupsSelectModal('new', 'move', null, null, currentChecked, currentGroups);
    });
  }

  // Обработчик клика на чекбокс переименования клиентов для новой учётки
  const permRenameClientsCheckbox = document.getElementById("permRenameClients");
  if (permRenameClientsCheckbox) {
    permRenameClientsCheckbox.addEventListener("click", function(e) {
      // Предотвращает стандартное поведение чекбокса
      e.preventDefault();
      // Открывает модальное окно выбора групп
      const currentChecked = permRenameClientsCheckbox.checked;
      const currentGroups = permRenameClientsCheckbox.dataset.allowedGroups ?
        JSON.parse(permRenameClientsCheckbox.dataset.allowedGroups) : [];
      openGroupsSelectModal('new', 'rename', null, null, currentChecked, currentGroups);
    });
  }

  // Обработчик клика на чекбокс удаления клиентов для новой учётки
  const permDeleteClientsCheckbox = document.getElementById("permDeleteClients");
  if (permDeleteClientsCheckbox) {
    permDeleteClientsCheckbox.addEventListener("click", function(e) {
      // Предотвращает стандартное поведение чекбокса
      e.preventDefault();
      // Открывает модальное окно выбора групп
      const currentChecked = permDeleteClientsCheckbox.checked;
      const currentGroups = permDeleteClientsCheckbox.dataset.allowedGroups ?
        JSON.parse(permDeleteClientsCheckbox.dataset.allowedGroups) : [];
      openGroupsSelectModal('new', 'delete', null, null, currentChecked, currentGroups);
    });
  }

  // Обработчик клика на чекбокс cmd/PowerShell команд для новой учётки
  const permTerminalCommandsCheckbox = document.getElementById("permTerminalCommands");
  if (permTerminalCommandsCheckbox) {
    permTerminalCommandsCheckbox.addEventListener("click", function(e) {
      // Предотвращает стандартное поведение чекбокса
      e.preventDefault();
      // Открывает модальное окно выбора групп
      const currentChecked = permTerminalCommandsCheckbox.checked;
      const currentGroups = permTerminalCommandsCheckbox.dataset.allowedGroups ?
        JSON.parse(permTerminalCommandsCheckbox.dataset.allowedGroups) : [];
      openGroupsSelectModal('new', 'terminal', null, null, currentChecked, currentGroups);
    });
  }

  // Обработчик клика на чекбокс установки ПО для новой учётки
  const permInstallProgramsCheckbox = document.getElementById("permInstallPrograms");
  if (permInstallProgramsCheckbox) {
    permInstallProgramsCheckbox.addEventListener("click", function(e) {
      // Предотвращает стандартное поведение чекбокса
      e.preventDefault();
      // Открывает модальное окно выбора групп
      const currentChecked = permInstallProgramsCheckbox.checked;
      const currentGroups = permInstallProgramsCheckbox.dataset.allowedGroups ?
        JSON.parse(permInstallProgramsCheckbox.dataset.allowedGroups) : [];
      openGroupsSelectModal('new', 'install', null, null, currentChecked, currentGroups);
    });
  }
  
  // Обработчик клика на чекбокс RDP-подключения для новой учётки
  const permRDPCheckbox = document.getElementById("permRDP");
  if (permRDPCheckbox) {
    permRDPCheckbox.addEventListener("click", function(e) {
      // Предотвращает стандартное поведение чекбокса
      e.preventDefault();
      // Открывает модальное окно выбора групп
      const currentChecked = permRDPCheckbox.checked;
      const currentGroups = permRDPCheckbox.dataset.allowedGroups ?
        JSON.parse(permRDPCheckbox.dataset.allowedGroups) : [];
      openGroupsSelectModal('new', 'rdp', null, null, currentChecked, currentGroups);
    });
  }

  // Обработчики для универсального модального окна выбора групп
  initGroupsSelectModalHandlers();
});

// Инициализация валидации для статических полей (добавление нового админа)
function initStaticFieldsValidation() {
  const newNameInput = document.getElementById('newName');
  const newLoginInput = document.getElementById('newLogin');
  const newPasswordInput = document.getElementById('newPassword');

  if (newNameInput) {
    newNameInput.addEventListener('input', () => updateFieldValidation(newNameInput, true));
  }
  if (newLoginInput) {
    newLoginInput.addEventListener('input', () => updateFieldValidation(newLoginInput, false));
  }
  if (newPasswordInput) {
    newPasswordInput.addEventListener('input', () => updateFieldValidation(newPasswordInput, false));
  }
}

// Инициализация валидации для динамических полей (обновление админа)
function initDynamicFieldValidation(nameInput, passwordInput) {
  if (nameInput) {
    nameInput.addEventListener('input', () => updateFieldValidation(nameInput, true));
  }
  if (passwordInput) {
    passwordInput.addEventListener('input', () => updateFieldValidation(passwordInput, false));
  }
}

// Корректирует позицию всплывающей подсказки, чтобы она не выходила за пределы модального окна
function adjustTooltipPosition(event) {
  const wrapper = event.currentTarget;
  const modal = document.getElementById('accountsModal').querySelector('.modal-window-content');
  if (!modal) return;

  const modalRect = modal.getBoundingClientRect();
  const wrapperRect = wrapper.getBoundingClientRect();

  // Примерная ширина подсказки (максимальная)
  const tooltipWidth = 280;
  const tooltipHalfWidth = tooltipWidth / 2;

  // Вычисляет позицию центра иконки относительно модального окна
  const wrapperCenter = wrapperRect.left + (wrapperRect.width / 2);

  // Сбрасывает предыдущие классы выравнивания
  wrapper.classList.remove('tooltip-align-left', 'tooltip-align-right');

  // Проверяет, хватает ли места слева для центрированной подсказки
  const spaceLeft = wrapperCenter - modalRect.left;
  // Проверяет, хватает ли места справа для центрированной подсказки
  const spaceRight = modalRect.right - wrapperCenter;

  if (spaceLeft < tooltipHalfWidth + 15) {
    // Мало места слева — выравнивает подсказку по левому краю иконки
    wrapper.classList.add('tooltip-align-left');
  } else if (spaceRight < tooltipHalfWidth + 15) {
    // Мало места справа — выравнивает подсказку по правому краю иконки
    wrapper.classList.add('tooltip-align-right');
  }
}

// Показывает модальное окно подтверждения изменения разрешения
function showPermissionConfirmModal(login, userName, permissionType, newValue) {
  const modal = document.getElementById('permissionConfirmModal');
  const textElement = document.getElementById('permissionConfirmText');
  const confirmBtn = document.getElementById('confirmPermissionBtn');

  // Определяет название разрешения для отображения
  let permissionName;
  switch (permissionType) {
    case 'create':
      permissionName = 'создание новых учётных записей';
      break;
    case 'update':
      permissionName = 'изменение действующих учётных записей';
      break;
    case 'delete':
      permissionName = 'удаление действующих учётных записей';
      break;
    case 'uninstall_agents':
      permissionName = 'полное удаление FiReAgent';
      break;
    case 'system_settings':
      permissionName = 'системные настройки (обновление/откат, MQTT авторизация)';
      break;
  }

  // Формирует текст подтверждения с цветовым выделением
  const actionWord = newValue ? 'Разрешить' : 'Запретить';
  const actionClass = newValue ? 'action-allow' : 'action-deny';
  textElement.innerHTML = `<span class="${actionClass}">${actionWord}</span> ${permissionName} для <strong>"${userName}"</strong>?`;

  // Сохраняет данные для подтверждения
  pendingPermissionChange = {
    login: login,
    permissionType: permissionType,
    newValue: newValue
  };

  modal.style.display = 'flex';

  // Устанавливает фокус на кнопку подтверждения с небольшой задержкой
  setTimeout(() => {
    if (confirmBtn) {
      confirmBtn.focus();
    }
  }, 50);
}

// Закрывает модальное окно подтверждения
function closePermissionConfirmModal() {
  const modal = document.getElementById('permissionConfirmModal');
  modal.style.display = 'none';
  pendingPermissionChange = null;
}

// Отправляет запрос на изменение разрешения
async function confirmPermissionChange() {
  if (!pendingPermissionChange) return;

  const {
    login,
    permissionType,
    newValue
  } = pendingPermissionChange;

  try {
    const response = await apiPostJson('/toggle-admin-permission', {
      auth_login: login,
      permission_type: permissionType,
      new_value: newValue
    });

    const status = response.status;
    const text = await response.text();

    if (status === 200) {
      showPush(text, '#4CAF50'); // Зелёный
      loadAccounts(); // Перезагружает список учётных записей
    } else if (status === 403) {
      showPush(text, '#ff4081'); // Розовый
    } else {
      showPush(text, '#ff4d4d'); // Красный
    }
  } catch (error) {
    console.error('Ошибка изменения разрешения:', error);
    showPush('Ошибка при изменении разрешения', '#ff4d4d'); // Красный
  } finally {
    closePermissionConfirmModal();
  }
}

// Обработчики для модального окна подтверждения изменения разрешения
document.getElementById('closePermissionConfirmModal')?.addEventListener('click', closePermissionConfirmModal);
document.getElementById('confirmPermissionBtn')?.addEventListener('click', confirmPermissionChange);




// МОДАЛЬНОЕ ОКНО ВЫБОРА ПРАВ С РАЗРЕШЁННЫМИ ГРУППАМИ

// Конфигурация для разных типов разрешений
const groupsSelectConfig = {
  rename: {
    title: 'Разрешённые группы для переименования',
    description: 'Выберите группы, в которых разрешено переименовывать клиентов, без выбора — переименование запрещено.',
    checkboxId: 'permRenameClients',
    endpoint: '/update-rename-clients-groups'
  },
  move: {
    title: 'Разрешённые группы для перемещения',
    description: 'Выберите группы, между которыми разрешено перемещать клиентов, без выбора — перемещение запрещено.',
    checkboxId: 'permMoveClients',
    endpoint: '/update-move-clients-groups'
  },
  delete: {
    title: 'Разрешённые группы для удаления',
    description: 'Выберите группы, в которых разрешено удалять клиентов, без выбора — удаление запрещено.',
    checkboxId: 'permDeleteClients',
    endpoint: '/update-delete-clients-groups'
  },
  terminal: {
    title: 'Разрешённые группы для cmd/PowerShell',
    description: 'Выберите группы, в которых разрешено отправлять cmd/PowerShell команды клиентам, без выбора — отправка команд запрещена.',
    checkboxId: 'permTerminalCommands',
    endpoint: '/update-terminal-commands-groups'
  },
  install: {
    title: 'Разрешённые группы для установки ПО',
    description: 'Выберите группы, в которых разрешена установка ПО клиентам, без выбора — установка запрещена.',
    checkboxId: 'permInstallPrograms',
    endpoint: '/update-install-programs-groups'
  },
  rdp: {
	title: 'Разрешённые группы для RDP',
	description: 'Выберите группы, в которых разрешено подключаться по RDP к клиентам, без выбора — RDP-подключение запрещено.',
	checkboxId: 'permRDP',
	endpoint: '/update-rdp-groups'
  }
};

// Открывает универсальное модальное окно выбора групп
async function openGroupsSelectModal(context, permissionType, login, userName, currentEnabled, currentGroups) {
  const modal = document.getElementById('groupsSelectModal');
  const titleElement = document.getElementById('groupsSelectModalTitle');
  const descriptionElement = document.getElementById('groupsSelectModalDescription');
  const groupsList = document.getElementById('groupsSelectList');
  const allowAllCheckbox = document.getElementById('allowAllGroupsCheckbox');

  // Получает конфигурацию для текущего типа разрешения
  const config = groupsSelectConfig[permissionType];
  if (!config) {
    console.error('Неизвестный тип разрешения:', permissionType);
    return;
  }

  // Устанавливает заголовок и описание
  titleElement.textContent = config.title;
  descriptionElement.textContent = config.description;

  // Сохраняет контекст
  pendingGroupsSelection = {
    context: context,
    permissionType: permissionType,
    login: login,
    userName: userName,
    allowAllGroups: currentEnabled && (!currentGroups || currentGroups.length === 0),
    selectedGroups: currentGroups || []
  };

  // Загружает список групп с сервера
  try {
    const response = await fetch('/get-all-groups-and-sub-groups');
    const data = await response.json();
    const groups = Object.keys(data).sort((a, b) => a.localeCompare(b, 'ru'));

    // Очищает список
    groupsList.innerHTML = '';

    if (groups.length === 0) {
      groupsList.innerHTML = '<p class="groups-select-empty">Нет доступных групп</p>';
    } else {
      // Создаёт чекбоксы для каждой группы
      groups.forEach(group => {
        const groupItem = document.createElement('label');
        groupItem.className = 'groups-select-item permission-checkbox';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = group;
        checkbox.checked = pendingGroupsSelection.selectedGroups.includes(group);
        checkbox.addEventListener('change', () => {
          updateSelectedGroupsList();
        });

        // Кастомный чекбокс (галочка)
        const checkmark = document.createElement('span');
        checkmark.className = 'checkmark';

        const label = document.createElement('span');
        label.className = 'permission-label';
        label.textContent = group;

        groupItem.appendChild(checkbox);
        groupItem.appendChild(checkmark);
        groupItem.appendChild(label);
        groupsList.appendChild(groupItem);
      });
    }

    // Устанавливает состояние чекбокса "Разрешить все группы"
    allowAllCheckbox.checked = pendingGroupsSelection.allowAllGroups;
    updateGroupsListDisabledState();

  } catch (error) {
    console.error('Ошибка загрузки групп:', error);
    groupsList.innerHTML = '<p class="groups-select-empty">Ошибка загрузки групп</p>';
  }

  modal.style.display = 'flex';
}

// Закрывает универсальное модальное окно выбора групп
function closeGroupsSelectModal() {
  const modal = document.getElementById('groupsSelectModal');
  modal.style.display = 'none';
}

// Обновляет состояние списка групп (включён/выключен)
function updateGroupsListDisabledState() {
  const allowAllCheckbox = document.getElementById('allowAllGroupsCheckbox');
  const groupsList = document.getElementById('groupsSelectList');

  if (allowAllCheckbox.checked) {
    groupsList.classList.add('disabled');
  } else {
    groupsList.classList.remove('disabled');
  }
}

// Обновляет массив выбранных групп
function updateSelectedGroupsList() {
  const checkboxes = document.querySelectorAll('#groupsSelectList input[type="checkbox"]:checked');
  pendingGroupsSelection.selectedGroups = Array.from(checkboxes).map(cb => cb.value);
}

// Подтверждает выбор групп
async function confirmGroupsSelection() {
  const allowAllCheckbox = document.getElementById('allowAllGroupsCheckbox');
  const allowAll = allowAllCheckbox.checked;

  // Обновляет список выбранных групп
  updateSelectedGroupsList();
  const selectedGroups = pendingGroupsSelection.selectedGroups;

  // Определяет, включено ли разрешение:
  // - allowAll = true → действие разрешено для всех групп
  // - selectedGroups.length > 0 → действие разрешено только для выбранных групп
  // - ничего не выбрано → действие полностью запрещено
  const permissionEnabled = allowAll || selectedGroups.length > 0;

  const config = groupsSelectConfig[pendingGroupsSelection.permissionType];

  if (pendingGroupsSelection.context === 'new') {
    // Для новой учётки - обновляет чекбокс и сохраняет данные
    const checkbox = document.getElementById(config.checkboxId);
    checkbox.checked = permissionEnabled;

    // Если allowAll — пустой массив означает "все группы"
    // Если выбраны конкретные группы — сохраняет их
    // Если ничего не выбрано — permissionEnabled = false, массив пустой
    checkbox.dataset.allowedGroups = JSON.stringify(permissionEnabled && allowAll ? [] : selectedGroups);

    // Обновляет индикатор рядом с чекбоксом
    updateGroupsIndicator(checkbox, permissionEnabled, allowAll, selectedGroups);

    closeGroupsSelectModal();

  } else if (pendingGroupsSelection.context === 'existing') {
    // Для существующей учётки - отправляет запрос на сервер
    const login = pendingGroupsSelection.login;

    try {
      const response = await apiPostJson(config.endpoint, {
        auth_login: login,
        allow_all_groups: allowAll,
        allowed_groups: allowAll ? [] : selectedGroups
      });

      const status = response.status;
      const text = await response.text();

      if (status === 200) {
        showPush(text, '#4CAF50'); // Зелёный
        loadAccounts(); // Перезагружает список учётных записей
      } else if (status === 403) {
        showPush(text, '#ff4081'); // Розовый
      } else {
        showPush(text, '#ff4d4d'); // Красный
      }
    } catch (error) {
      console.error('Ошибка изменения групп:', error);
      showPush('Ошибка при изменении разрешённых групп', '#ff4d4d'); // Красный
    }

    closeGroupsSelectModal();
  }
}

// Обновляет индикатор рядом с чекбоксом разрешения
function updateGroupsIndicator(checkbox, enabled, allowAll, groups) {
  // Удаляет старый индикатор, если есть
  const existingIndicator = checkbox.parentElement.querySelector('.groups-indicator');
  if (existingIndicator) {
    existingIndicator.remove();
  }

  // Создаёт новый индикатор
  const indicator = document.createElement('span');
  indicator.className = 'groups-indicator';

  if (!enabled) {
    indicator.textContent = '(запрещено)';
    indicator.classList.add('no-groups');
  } else if (allowAll) {
    indicator.textContent = '(все группы)';
    indicator.classList.add('all-groups');
  } else {
    indicator.textContent = `(групп: ${groups.length})`;
    indicator.classList.add('limited-groups');
  }

  // Добавляет после текста метки
  const permLabel = checkbox.parentElement.querySelector('.permission-label');
  if (permLabel) {
    permLabel.after(indicator);
  }
}

// Инициализирует обработчики для универсального модального окна выбора групп
function initGroupsSelectModalHandlers() {
  // Закрытие по крестику
  document.getElementById('closeGroupsSelectModal')?.addEventListener('click', closeGroupsSelectModal);

  // Кнопка подтверждения
  document.getElementById('confirmGroupsSelectBtn')?.addEventListener('click', confirmGroupsSelection);

  // Чекбокс "Разрешить все группы"
  document.getElementById('allowAllGroupsCheckbox')?.addEventListener('change', function() {
    updateGroupsListDisabledState();
  });
}




// MQTT АВТОРИЗАЦИЯ

// Функция для переключения видимости пароля в MQTT модальном окне
function toggleMqttPasswordVisibility() {
  const passwordInput = document.getElementById("mqttPassword");
  const passwordIcon = document.getElementById("mqttPasswordIcon");

  if (passwordInput && passwordIcon) {
    const isPasswordHidden = passwordInput.getAttribute("type") === "password";
    passwordInput.setAttribute("type", isPasswordHidden ? "text" : "password");
    passwordIcon.setAttribute("src", isPasswordHidden ? "../icon/Show_Passwd.svg" : "../icon/Hide_Passwd.svg");
    passwordIcon.setAttribute("alt", isPasswordHidden ? "Показать пароль" : "Скрыть пароль");
  }
}

// Показ модального окна MQTT авторизации
function showMqttAuthModal() {
  const modal = document.getElementById("mqttAuthModal");
  modal.style.display = "flex";

  // Сбрасывает состояние интерфейса
  const resetUIState = () => {
    const saveButton = document.getElementById("saveMqttAuth");
    saveButton.textContent = "Сохранить";
    saveButton.classList.remove("confirm-mode");

    const usernameInput = document.getElementById("mqttUsername");
    const passwordInput = document.getElementById("mqttPassword");
    usernameInput.disabled = false;
    passwordInput.disabled = false;
    usernameInput.value = "";
    passwordInput.value = "";

    // Устанавливает тип поля пароля и обновляет иконку
    passwordInput.setAttribute("type", "password");

    // Сбрасывает иконку пароля
    const passwordIcon = document.getElementById("mqttPasswordIcon");
    if (passwordIcon) {
      passwordIcon.setAttribute("src", "../icon/Hide_Passwd.svg");
      passwordIcon.setAttribute("alt", "Показать пароль");
    }

    // Сбрасывает состояние валидации
    resetFieldValidation(usernameInput);
    resetFieldValidation(passwordInput);
  };

  resetUIState();

  // Загрузка данных с сервера
  fetch("/get-accounts-mqtt")
    .then((response) => response.json())
    .then((data) => {
      const account0 = data.find((acc) => acc.account === 0);
      if (account0) {
        document.getElementById("currentMqttUsername").value = account0.username;
      }

      // Управление состоянием резервного аккаунта
      const reserveAccount = data.find((acc) => acc.account === 1);
      if (reserveAccount) {
        const reserveAccountState = document.getElementById("reserveAccountState");
        const toggleReserveAccountButton = document.getElementById("toggleReserveAccount");

        if (reserveAccount.allow) {
          reserveAccountState.textContent = "Включён";
          reserveAccountState.className = "enabled";
          toggleReserveAccountButton.textContent = "Выключить";
        } else {
          reserveAccountState.textContent = "Выключен";
          reserveAccountState.className = "disabled";
          toggleReserveAccountButton.textContent = "Включить";
        }
      }
    })
    .catch((error) => {
      console.error("Ошибка загрузки данных:", error);
    });
}

// Обработчики для кнопки "Включить/Выключить"
document.getElementById("toggleReserveAccount").addEventListener("click", toggleReserveAccountState);
document.getElementById("toggleReserveAccount").addEventListener("contextmenu", handleReserveAccountContextMenu);

function toggleReserveAccountState(e) {
  const toggleButton = document.getElementById("toggleReserveAccount");
  const reserveAccountState = document.getElementById("reserveAccountState");
  const isEnabled = reserveAccountState.textContent === "Включён";

  // Если кнопка в режиме подтверждения, левый клик — отмена
  if (toggleButton.classList.contains("confirm-mode")) {
    if (e && e.button === 0) {
      resetReserveAccountButtonState();
    }
    return;
  }

  // Если аккаунт выключен
  if (!isEnabled) {
    // Активирует режим подтверждения
    toggleButton.textContent = "Подтверди правым кликом!";
    toggleButton.classList.add("confirm-mode");
  } else {
    // Если аккаунт включён, выключает без подтверждения
    updateReserveAccountStatus(false);
  }
}

// Обработчик правого клика для резервного аккаунта
function handleReserveAccountContextMenu(e) {
  const toggleButton = document.getElementById("toggleReserveAccount");
  if (toggleButton.classList.contains("confirm-mode")) {
    e.preventDefault();
    updateReserveAccountStatus(true);
  }
}

// Функция для сброса состояния кнопки
function resetReserveAccountButtonState() {
  const toggleButton = document.getElementById("toggleReserveAccount");
  const reserveAccountState = document.getElementById("reserveAccountState");
  toggleButton.classList.remove("confirm-mode");

  // Устанавливает текст кнопки в зависимости от текущего состояния аккаунта
  if (reserveAccountState.textContent === "Включён") {
    toggleButton.textContent = "Выключить";
  } else {
    toggleButton.textContent = "Включить";
  }
}

// Функция для обновления статуса резервного аккаунта
function updateReserveAccountStatus(allow) {
  apiPostJson("/update-allow-mqtt", {
      allow
    })

    .then(async (response) => {
	  // Обработка ошибки превышения лимита запросов
	  if (response.status === 429) {
		const text = await response.text().catch(() => "Слишком много запросов");
		showPush(text, "#ff4d4d"); // Красный
	  	return;
	  }
      const data = await response.json();
      if (response.ok && data.success) {
        showPush("Статус резервного аккаунта обновлён", "#2196F3"); // Голубой
        // Сначала обновляет UI, затем сбрасывает кнопку (порядок важен)
        refreshReserveAccountUI(allow);
        resetReserveAccountButtonState();
      } else if (response.status === 403) {
        // Показывает сообщение от сервера при ошибке прав доступа
        showPush(data.message || "У вас нет прав на это действие", "#ff4d4d"); // Красный
      } else {
        showPush(data.message || "Ошибка при обновлении статуса", "#ff4081"); // Розовый
      }
    })
    .catch((error) => {
      console.error("Ошибка при обновлении статуса:", error);
      showPush("Ошибка соединения с сервером", "#ff4081"); // Розовый
    });
}

// Запрашивает актуальное состояние резервного аккаунта с сервера и обновляет UI
function refreshReserveAccountFromServer() {
  fetch("/get-accounts-mqtt")
    .then(response => response.json())
    .then(data => {
      const reserveAccount = data.find(acc => acc.account === 1);
      if (reserveAccount) {
        refreshReserveAccountUI(reserveAccount.allow);
      }

      // Обновляет текущий логин на случай смены приоритетов
      const account0 = data.find(acc => acc.account === 0);
      if (account0) {
        document.getElementById("currentMqttUsername").value = account0.username;
      }
    })
    .catch(error => {
      console.error("Ошибка обновления состояния резервного аккаунта:", error);
    });
}

// Обновляет отображение состояния резервного аккаунта без перезагрузки окна
function refreshReserveAccountUI(allow) {
  const reserveAccountState = document.getElementById("reserveAccountState");
  const toggleReserveAccountButton = document.getElementById("toggleReserveAccount");

  if (allow) {
    reserveAccountState.textContent = "Включён";
    reserveAccountState.className = "enabled";
    toggleReserveAccountButton.textContent = "Выключить";
  } else {
    reserveAccountState.textContent = "Выключен";
    reserveAccountState.className = "disabled";
    toggleReserveAccountButton.textContent = "Включить";
  }
}

// Закрытие модального окна
function closeMqttAuthModal() {
  const modal = document.getElementById("mqttAuthModal");
  modal.style.display = "none";

  // Принудительный сброс состояния кнопок при закрытии
  resetSaveMqttButtonState();
  resetReserveAccountButtonState();

  // Сбрасывает состояние валидации
  resetFieldValidation(document.getElementById("mqttUsername"));
  resetFieldValidation(document.getElementById("mqttPassword"));
}

// Сохранение данных MQTT авторизации
function saveMqttAuth() {
  const username = document.getElementById("mqttUsername").value;
  const password = document.getElementById("mqttPassword").value;

  apiPostJson("/update-account-mqtt", {
      username,
      password
    })

    .then(async (response) => {
	  // Обработка ошибки превышения лимита запросов
	  if (response.status === 429) {
		const text = await response.text().catch(() => "Слишком много запросов");
		showPush(text, "#ff4d4d"); // Красный
		return;
	  }
      const data = await response.text();
      if (response.ok) {
        showPush(data, "#2196F3"); // Голубой

        // Разблокирует и очищает поля ввода после успешного сохранения
        const usernameInput = document.getElementById("mqttUsername");
        const passwordInput = document.getElementById("mqttPassword");
        usernameInput.value = "";
        passwordInput.value = "";

        // Сбрасывает состояние кнопки "Сохранить" (снимет блокировку полей и обработчики confirm)
        resetSaveMqttButtonState();

        // Обновляет отображение текущего логина
        document.getElementById("currentMqttUsername").value = username;

        // Сбрасывает состояние валидации
        resetFieldValidation(usernameInput);
        resetFieldValidation(passwordInput);

        // Обновляет состояние резервного аккаунта (сервер мог включить его автоматически)
        refreshReserveAccountFromServer();
      } else if (response.status === 403) {
        showPush(data, "#ff4d4d"); // Красный для ошибки прав доступа
      } else {
        showPush(data, "#ff4081"); // Розовый для других ошибок
      }
    })
    .catch((error) => {
      console.error("Ошибка сохранения данных:", error);
      showPush("Ошибка соединения с сервером", "#ff4081"); // Розовый
    });
}

// Функция для изменения состояния кнопки "Сохранить"
function toggleSaveButtonState(e) {
  const saveButton = document.getElementById("saveMqttAuth");
  const usernameInput = document.getElementById("mqttUsername");
  const passwordInput = document.getElementById("mqttPassword");

  // Если кнопка УЖЕ в режиме подтверждения, значит левый клик — это отмена
  if (saveButton.classList.contains("confirm-mode")) {
    if (e && e.button === 0) {
      resetSaveMqttButtonState();
    }
    return;
  }

  const username = usernameInput.value.trim();
  const passwd = passwordInput.value.trim();

  // Проверка на пустые поля
  if (!username || !passwd) {
    showPush("Все поля должны быть заполнены.", "#ff4081"); // Розовый
    return;
  }

  if (!validateInput(username)) {
    showPush("Логин содержит запрещённые символы!", "#ff4081"); // Розовый
    return;
  }
  if (!validateInput(passwd)) {
    showPush("Пароль содержит запрещённые символы!", "#ff4081"); // Розовый
    return;
  }

  // Активация режима подтверждения
  saveButton.textContent = "Подтверди правым кликом!";
  saveButton.classList.add("confirm-mode");
  usernameInput.disabled = true;
  passwordInput.disabled = true;
}

// Обработчик правого клика для кнопки "Сохранить"
function handleMqttSaveContextMenu(e) {
  const saveButton = document.getElementById("saveMqttAuth");
  if (saveButton.classList.contains("confirm-mode")) {
    e.preventDefault();
    saveMqttAuth();
  }
}

// Сброс состояния кнопки сохранения
function resetSaveMqttButtonState() {
  const saveButton = document.getElementById("saveMqttAuth");
  const usernameInput = document.getElementById("mqttUsername");
  const passwordInput = document.getElementById("mqttPassword");

  saveButton.textContent = "Сохранить";
  saveButton.classList.remove("confirm-mode");
  usernameInput.disabled = false;
  passwordInput.disabled = false;
}

document.getElementById('toggleMqttPasswordButton')?.addEventListener('click', toggleMqttPasswordVisibility);

// Привязка событий к элементам модального окна MQTT
document.getElementById("mqttAuthForm").addEventListener("submit", (e) => e.preventDefault());
document.getElementById("closeMqttAuthModal").addEventListener("click", closeMqttAuthModal);
document.getElementById("saveMqttAuth").addEventListener("click", toggleSaveButtonState);
document.getElementById("saveMqttAuth").addEventListener("contextmenu", handleMqttSaveContextMenu);


// Привязка события к пункту меню "MQTT авторизация"
document.getElementById("accountsMQTT").addEventListener("click", showMqttAuthModal);

// Инициализация валидации для полей MQTT авторизации
document.addEventListener("DOMContentLoaded", function() {
  const mqttUsernameInput = document.getElementById("mqttUsername");
  const mqttPasswordInput = document.getElementById("mqttPassword");

  if (mqttUsernameInput) {
    mqttUsernameInput.addEventListener('input', () => updateFieldValidation(mqttUsernameInput, false));
  }
  if (mqttPasswordInput) {
    mqttPasswordInput.addEventListener('input', () => updateFieldValidation(mqttPasswordInput, false));
  }

  // Привязка события к кнопке "Статус"
  const showStatusBtn = document.getElementById("showMqttStatusBtn");
  if (showStatusBtn) {
    showStatusBtn.addEventListener("click", showMqttAuthStatusModal);
  }
});




// МОДАЛЬНОЕ ОКНО "Статус смены MQTT логина/пароля"

// Интервал автообновления статусов
let mqttStatusRefreshInterval = null;

// Текущий фильтр статусов (all, pending, success, error)
let mqttStatusCurrentFilter = "all";

// Кэш данных клиентов для фильтрации без повторного запроса
let mqttStatusClientsCache = {};

// Показ модального окна статуса MQTT авторизации
function showMqttAuthStatusModal() {
  const modal = document.getElementById("mqttAuthStatusModal");
  modal.style.display = "flex";

  // Сбрасывает фильтр при открытии
  mqttStatusCurrentFilter = "all";
  updateFilterButtonsState();

  // Загружает статусы при открытии
  loadMqttAuthStatus();

  // Запускает автообновление каждые 5 секунд
  mqttStatusRefreshInterval = setInterval(loadMqttAuthStatus, 5000);
}

// Закрытие модального окна статуса MQTT авторизации
function closeMqttAuthStatusModal() {
  const modal = document.getElementById("mqttAuthStatusModal");
  modal.style.display = "none";

  // Останавливает автообновление
  if (mqttStatusRefreshInterval) {
    clearInterval(mqttStatusRefreshInterval);
    mqttStatusRefreshInterval = null;
  }

  // Сбрасывает состояние кнопки очистки
  resetClearSessionButton();

  // Сбрасывает фильтр и кэш
  mqttStatusCurrentFilter = "all";
  mqttStatusClientsCache = {};
}

// Загрузка статусов клиентов с сервера
function loadMqttAuthStatus() {
  fetch("/mqtt-auth-status")
    .then(response => response.json())
    .then(data => {
      if (!data.success) {
        console.error("Ошибка загрузки статусов:", data.message);
        return;
      }

      updateMqttStatusUI(data);
    })
    .catch(error => {
      console.error("Ошибка запроса статусов:", error);
    });
}

// Обновление интерфейса статусов
function updateMqttStatusUI(data) {
  const clientsList = document.getElementById("mqttStatusClientsList");
  const resendBtn = document.getElementById("mqttResendErrorsBtn");

  // Обновляет статистику
  document.getElementById("statTotal").textContent = data.stats?.total || 0;
  document.getElementById("statPending").textContent = data.stats?.pending || 0;
  document.getElementById("statSuccess").textContent = data.stats?.success || 0;
  document.getElementById("statError").textContent = data.stats?.error || 0;

  // Управляет кнопкой повторной отправки
  const hasErrors = (data.stats?.error || 0) > 0;
  resendBtn.disabled = !hasErrors;

  // Если все клиенты успешно обновились, обновляет состояние резервного аккаунта на заднем плане
  if (data.active && data.stats?.total > 0 && data.stats?.pending === 0 && data.stats?.error === 0) {
    refreshReserveAccountFromServer();
  }

  const clearBtn = document.getElementById("mqttClearSessionBtn");

  if (!data.active) {
    // Нет активной рассылки
    document.getElementById("mqttStatusCreatedAt").textContent = "";
    document.getElementById("mqttStatusUsername").textContent = "";
    clientsList.innerHTML = '<div class="mqtt-status-empty">Рассылка не запущена</div>';
    resendBtn.disabled = true;
    clearBtn.disabled = true; // Отключает кнопку очистки
    mqttStatusClientsCache = {};
    return;
  }

  clearBtn.disabled = false; // Включает кнопку очистки, если сессия есть

  // Обновляет информацию о сессии
  document.getElementById("mqttStatusCreatedAt").textContent = `Создано: ${data.created_at || "—"}`;
  document.getElementById("mqttStatusUsername").textContent = `Новый логин: ${data.new_username || "—"}`;

  // Сохраняет данные в кэш для фильтрации
  const clients = data.clients || {};
  mqttStatusClientsCache = clients;

  // Рендерит список с учётом текущего фильтра
  renderFilteredClientsList();
}

// Рендеринг списка клиентов с учётом фильтра
function renderFilteredClientsList() {
  const clientsList = document.getElementById("mqttStatusClientsList");
  const clients = mqttStatusClientsCache;
  let clientIDs = Object.keys(clients);

  if (clientIDs.length === 0) {
    clientsList.innerHTML = '<div class="mqtt-status-empty">Нет клиентов</div>';
    return;
  }

  // Фильтрует по текущему фильтру
  if (mqttStatusCurrentFilter !== "all") {
    clientIDs = clientIDs.filter(id => clients[id].status === mqttStatusCurrentFilter);
  }

  if (clientIDs.length === 0) {
    const filterText = getFilterText(mqttStatusCurrentFilter);
    clientsList.innerHTML = `<div class="mqtt-status-empty">Нет клиентов со статусом "${filterText}"</div>`;
    return;
  }

  // Сортирует клиентов: сначала ошибки, потом ожидающие, потом успешные
  const statusOrder = {
    error: 0,
    pending: 1,
    success: 2
  };
  clientIDs.sort((a, b) => {
    const statusA = statusOrder[clients[a].status] ?? 3;
    const statusB = statusOrder[clients[b].status] ?? 3;
    if (statusA !== statusB) return statusA - statusB;
    return (clients[a].client_name || a).localeCompare(clients[b].client_name || b);
  });

  // Проверяет, нужно ли полностью перестроить список
  const existingItems = clientsList.querySelectorAll(".mqtt-client-item");
  const existingIDs = Array.from(existingItems).map(el => el.dataset.clientId);
  const needsRebuild = existingIDs.length !== clientIDs.length ||
    !clientIDs.every((id, idx) => existingIDs[idx] === id);

  if (needsRebuild) {
    // Полная перестройка списка
    clientsList.innerHTML = clientIDs.map(clientID => createClientItemHTML(clientID, clients[clientID])).join("");
  } else {
    // Обновляет только статусы существующих элементов
    existingItems.forEach(item => {
      const clientID = item.dataset.clientId;
      const clientData = clients[clientID];
      if (!clientData) return;

      updateClientItemStatus(item, clientData);
    });
  }
}

// Получение текста фильтра для сообщения
function getFilterText(filter) {
  switch (filter) {
    case "pending":
      return "Ожидание";
    case "success":
      return "Успешно";
    case "error":
      return "Ошибка";
    default:
      return filter;
  }
}

// Обработчик клика по статистике для фильтрации
function handleStatFilterClick(event) {
  const target = event.target.closest(".stat-item");
  if (!target) return;

  const filter = target.dataset.filter;
  if (!filter) return;

  // Если кликнули на уже активный фильтр — сбрасываем на "all"
  if (mqttStatusCurrentFilter === filter && filter !== "all") {
    mqttStatusCurrentFilter = "all";
  } else {
    mqttStatusCurrentFilter = filter;
  }

  updateFilterButtonsState();
  renderFilteredClientsList();
}

// Обновление визуального состояния кнопок фильтра
function updateFilterButtonsState() {
  const statItems = document.querySelectorAll(".mqtt-status-stats .stat-item");
  statItems.forEach(item => {
    const filter = item.dataset.filter;
    if (filter === mqttStatusCurrentFilter) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
}

// Создание HTML для элемента клиента
function createClientItemHTML(clientID, clientData) {
  const statusClass = `status-${clientData.status}`;
  const badgeClass = clientData.status;
  const statusText = getStatusText(clientData.status);

  let errorMsg = "";
  if (clientData.status === "error" && clientData.message) {
    errorMsg = `<div class="mqtt-client-error-msg">${escapeHtml(clientData.message)}</div>`;
  }

  return `
		<div class="mqtt-client-item ${statusClass}" data-client-id="${escapeHtml(clientID)}">
			<div class="mqtt-client-info">
				<span class="mqtt-client-name">${escapeHtml(clientData.client_name || clientID)}</span>
				<span class="mqtt-client-id">${escapeHtml(clientID)}</span>
			</div>
			<div class="mqtt-client-status">
				<span class="mqtt-status-badge ${badgeClass}">${statusText}</span>
				<span class="mqtt-client-time">${escapeHtml(clientData.updated_at || "")}</span>
				${errorMsg}
			</div>
		</div>
	`;
}

// Обновление статуса существующего элемента клиента (без перестройки DOM)
function updateClientItemStatus(item, clientData) {
  // Обновляет классы статуса
  item.className = `mqtt-client-item status-${clientData.status}`;

  // Обновляет бейдж
  const badge = item.querySelector(".mqtt-status-badge");
  if (badge) {
    badge.className = `mqtt-status-badge ${clientData.status}`;
    badge.textContent = getStatusText(clientData.status);
  }

  // Обновляет время
  const timeEl = item.querySelector(".mqtt-client-time");
  if (timeEl) {
    timeEl.textContent = clientData.updated_at || "";
  }

  // Обновляет сообщение об ошибке
  let errorEl = item.querySelector(".mqtt-client-error-msg");
  if (clientData.status === "error" && clientData.message) {
    if (!errorEl) {
      errorEl = document.createElement("div");
      errorEl.className = "mqtt-client-error-msg";
      item.querySelector(".mqtt-client-status").appendChild(errorEl);
    }
    errorEl.textContent = clientData.message;
  } else if (errorEl) {
    errorEl.remove();
  }
}

// Получение текста статуса
function getStatusText(status) {
  switch (status) {
    case "pending":
      return "Ожидание";
    case "success":
      return "Успешно";
    case "error":
      return "Ошибка";
    default:
      return status;
  }
}

// Экранирование HTML (защита от XSS)
function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Повторная отправка команд клиентам с ошибками
function resendMqttAuthToErrors() {
  const resendBtn = document.getElementById("mqttResendErrorsBtn");
  resendBtn.disabled = true;
  resendBtn.textContent = "Отправка...";

  apiPostJson("/mqtt-auth-resend", {})
    .then(async response => {
	  // Обработка ошибки превышения лимита запросов
	  if (response.status === 429) {
		const text = await response.text().catch(() => "Слишком много запросов");
		showPush(text, "#ff4d4d"); // Красный
		return;
	  }
      const data = await response.json();
      if (response.ok && data.success) {
        showPush(data.message || "Команды отправлены", "#2196F3"); // Голубой
        // Немедленно обновляет статусы
        loadMqttAuthStatus();
      } else {
        showPush(data.message || "Ошибка отправки", "#ff4081"); // Розовый
      }
    })
    .catch(error => {
      console.error("Ошибка повторной отправки:", error);
      showPush("Ошибка соединения с сервером", "#ff4081"); // Розовый
    })
    .finally(() => {
      resendBtn.textContent = "Повторить для ошибок";
      // Кнопка будет включена/выключена при следующем обновлении статусов
    });
}

// Очистка сессии смены авторизации (с подтверждением)
function clearMqttAuthSession(e) {
  const clearBtn = document.getElementById("mqttClearSessionBtn");

  // Если уже в режиме подтверждения, левый клик — отмена
  if (clearBtn.classList.contains("confirm-mode")) {
    if (e && e.button === 0) {
      resetClearSessionButton();
    }
    return;
  }

  // Активирует режим подтверждения
  clearBtn.textContent = "Подтверди правым кликом!";
  clearBtn.classList.add("confirm-mode");
}

// Обработчик правого клика для очистки сессии
function handleClearSessionContextMenu(e) {
  const clearBtn = document.getElementById("mqttClearSessionBtn");
  if (clearBtn.classList.contains("confirm-mode")) {
    e.preventDefault();
    performClearSession();
  }
}

// Выполнение очистки сессии
function performClearSession() {
  const clearBtn = document.getElementById("mqttClearSessionBtn");
  clearBtn.disabled = true;

  apiPostJson("/mqtt-auth-clear", {})
    .then(async response => {
	  // Обработка ошибки превышения лимита запросов
	  if (response.status === 429) {
		const text = await response.text().catch(() => "Слишком много запросов");
		showPush(text, "#ff4d4d"); // Красный
		return;
	  }
      const data = await response.json();
      if (response.ok && data.success) {
        showPush(data.message || "Сессия очищена", "#2196F3"); // Голубой
        // Немедленно обновляет статусы в текущем окне
        loadMqttAuthStatus();
        // Обновляет состояние резервного аккаунта в родительском окне (сервер мог выключить его)
        refreshReserveAccountFromServer();
      } else {
        showPush(data.message || "Ошибка очистки", "#ff4d4d"); // Красный
      }
    })
    .catch(error => {
      console.error("Ошибка очистки сессии:", error);
      showPush("Ошибка соединения с сервером", "#ff4081"); // Розовый
    })
    .finally(() => {
      clearBtn.disabled = false;
      resetClearSessionButton();
    });
}

// Сброс состояния кнопки очистки
function resetClearSessionButton() {
  const clearBtn = document.getElementById("mqttClearSessionBtn");
  clearBtn.textContent = "Очистить сессию";
  clearBtn.classList.remove("confirm-mode");
}

// Привязка событий к элементам модального окна статуса MQTT
document.getElementById("closeMqttStatusModal")?.addEventListener("click", closeMqttAuthStatusModal);
document.getElementById("mqttResendErrorsBtn")?.addEventListener("click", resendMqttAuthToErrors);
document.getElementById("mqttClearSessionBtn")?.addEventListener("click", clearMqttAuthSession);
document.getElementById("mqttClearSessionBtn")?.addEventListener("contextmenu", handleClearSessionContextMenu);

// Привязка обработчика фильтрации к статистике
document.querySelector(".mqtt-status-stats")?.addEventListener("click", handleStatFilterClick);




/* МОДАЛЬНОЕ ОКНО "Выполнить команду" */

// Инициализация состояния при загрузке
document.addEventListener("DOMContentLoaded", function() {
  const passwordField = document.getElementById("commandPassword");
  passwordField.disabled = true; // Деактивирует поле "Пароль" при загрузке страницы
  updateUserExecutionRadioState();

  // Обработчик для кнопки переключения пароля
  const togglePasswordButton = document.querySelector(".command-toggle-password");
  if (togglePasswordButton) {
    togglePasswordButton.addEventListener("click", toggleCommandPasswordVisibility);
  }

  // Кнопка "Памятка с командами"
  const openCheatsheetButton = document.getElementById("openCommandCheatsheet");
  if (openCheatsheetButton) {
    openCheatsheetButton.addEventListener("click", openCommandCheatsheetModal);
  }

  // Крестик закрытия окна "Памятка с командами"
  const closeCheatsheetBtn = document.getElementById("closeCommandCheatsheetModal");
  if (closeCheatsheetBtn) {
    closeCheatsheetBtn.addEventListener("click", closeCommandCheatsheetModal);
  }

  // Инициализация вкладок в модалке "Список полезных команд"
  initCheatsheetTabs();

  // Клик по кнопке "вставить" рядом с командой
  const cheatsheetModalEl = document.getElementById("commandCheatsheetModal");
  if (cheatsheetModalEl) {
    cheatsheetModalEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".cheat-insert-btn");
      if (!btn) return;

      e.preventDefault();
      e.stopPropagation();

      const row = btn.closest(".cheat-row");
      const codeEl = row && row.querySelector(".cheat-cmd code");
      const cmdText = codeEl ? codeEl.textContent.trim() : "";

      if (cmdText) {
        const textarea = document.getElementById("commandText");
        if (textarea) {
          textarea.value = cmdText; // Вставляет команду
          textarea.focus();
          // Курсор в конец
          textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
        }

        // Автовыбор типа терминала по активной панели (CMD/PowerShell)
        const panel = btn.closest(".cheatsheet-panel");
        if (panel) {
          const isPs = panel.id.includes("powershell");
          const radio = document.querySelector(`input[name="terminalType"][value="${isPs ? "powershell" : "cmd"}"]`);
          if (radio) radio.checked = true;
        }
      }

      // Закрывает только "Список полезных команд"
      closeCommandCheatsheetModal();
    });
  }
});

// Открытие модального окна для выполнения команды
function openExecuteCommandModal() {
  document.getElementById("executeCommandModal").style.display = "flex";

  // Сброс состояния пароля при открытии
  const passwordInput = document.getElementById("commandPassword");
  const passwordIcon = document.getElementById("commandPasswordIcon");
  if (passwordInput && passwordIcon) {
    passwordInput.setAttribute("type", "password");
    passwordIcon.setAttribute("src", "../icon/Hide_Passwd.svg");
    passwordIcon.setAttribute("alt", "Показать пароль");
  }
}

// Закрытие модального окна для выполнения команды
function closeExecuteCommandModal() {
  document.getElementById("executeCommandModal").style.display = "none";
  // document.getElementById('executeCommandForm').reset(); // Сброс формы

  // Сброс состояния пароля
  const passwordInput = document.getElementById("commandPassword");
  const passwordIcon = document.getElementById("commandPasswordIcon");
  if (passwordInput && passwordIcon) {
    passwordInput.setAttribute("type", "password");
    passwordIcon.setAttribute("src", "../icon/Hide_Passwd.svg");
    passwordIcon.setAttribute("alt", "Показать пароль");
  }
}

// Открыть/закрыть "Памятка с командами"
function openCommandCheatsheetModal() {
  const modal = document.getElementById("commandCheatsheetModal");
  if (modal) {
    modal.style.display = "flex";
    setCheatsheetActiveTab("cmd"); // По умолчанию открывает вкладку CMD
  }
}

function closeCommandCheatsheetModal() {
  const modal = document.getElementById("commandCheatsheetModal");
  if (modal) modal.style.display = "none";
}

function initCheatsheetTabs() {
  const modal = document.getElementById("commandCheatsheetModal");
  if (!modal) return;

  const tabs = modal.querySelectorAll(".cheatsheet-tab");
  tabs.forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const tabName = tabBtn.dataset.tab; // "cmd" или "powershell"
      setCheatsheetActiveTab(tabName);
    });
  });
}

function setCheatsheetActiveTab(name) {
  const modal = document.getElementById("commandCheatsheetModal");
  if (!modal) return;

  // Переключает активные кнопки
  modal.querySelectorAll(".cheatsheet-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === name);
  });

  // Переключает активные панели
  modal.querySelectorAll(".cheatsheet-panel").forEach((panel) => {
    panel.classList.remove("active");
  });
  const target = modal.querySelector(`#cheat-tab-${name}`);
  if (target) target.classList.add("active");
}

// Функция для переключения видимости пароля в модальном окне "Выполнить команду"
function toggleCommandPasswordVisibility() {
  const passwordInput = document.getElementById("commandPassword");
  const passwordIcon = document.getElementById("commandPasswordIcon");
  const userNameField = document.getElementById("commandUserName");

  if (passwordInput && passwordIcon) {
    const isPasswordHidden = passwordInput.getAttribute("type") === "password";
    passwordInput.setAttribute("type", isPasswordHidden ? "text" : "password");
    passwordIcon.setAttribute("src", isPasswordHidden ? "../icon/Show_Passwd.svg" : "../icon/Hide_Passwd.svg");
    passwordIcon.setAttribute("alt", isPasswordHidden ? "Показать пароль" : "Скрыть пароль");

    // Если поле "Имя пользователя" пустое, сохраняет стили для неактивного поля
    if (userNameField.value.trim() === "") {
      passwordInput.disabled = true;
    }
  }
}

// Функция для обновления состояния radio-кнопок
function updateUserExecutionRadioState() {
  const userName = document.getElementById("commandUserName").value.trim();
  const radios = document.querySelectorAll('#userExecutionFieldset input[type="radio"]');
  const isDisabled = userName === "";

  radios.forEach((radio) => {
    radio.disabled = isDisabled;

    // Если поле пустое, форсирует выбор "Выполнять для всех пользователей"
    if (isDisabled) {
      document.querySelector('#userExecutionFieldset input[value="true"]').checked = true;
    }
  });

  // Обновляет стили для всего fieldset
  const fieldset = document.getElementById("userExecutionFieldset");
  fieldset.style.opacity = isDisabled ? 0.6 : 1;
  fieldset.style.pointerEvents = isDisabled ? "none" : "auto";
}

// Привязка обработчика к кнопке закрытия
document.getElementById("closeExecuteCommandModal").addEventListener("click", closeExecuteCommandModal);

// Поддержка абзаца клавишей Enter в поле "textarea"
document.getElementById("commandText").addEventListener("keydown", function(event) {
  if (event.key === "Enter" && !event.shiftKey) {
    event.stopPropagation(); // Предотвращает всплытие
    return; // Обычное поведение textarea (перенос строки)
  }
});

// Поддержка Tab в поле "textarea" (отступ вместо переключения фокуса)
document.getElementById("commandText").addEventListener("keydown", function(event) {
  if (event.key === "Tab") {
    // Блокировка стандартного поведения клавиши Tab
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();

    const textarea = this;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    // Отступ: 4 пробела
    const tabChar = "    ";

    // Вставка только пробелов
    textarea.value = textarea.value.substring(0, start) + tabChar + textarea.value.substring(end);

    // Сдвиг курсора сразу после вставленных пробелов
    textarea.selectionStart = textarea.selectionEnd = start + tabChar.length;
  }
});

// Обработка отправки формы
document.getElementById("executeCommandForm").addEventListener("submit", function(event) {
  event.preventDefault();

  // Получает выбранных клиентов (true в checkboxStates)
  const selectedClients = Object.entries(checkboxStates)
    .filter(([key, state]) => state && key.startsWith("checkbox_"))
    .map(([clientId]) => clientId.replace("checkbox_", ""));

  if (selectedClients.length === 0) {
    showPush("Выберите хотя бы одного клиента.", "#ff4081"); // Розовый
    return;
  }

  // Формирует константы перед отправкой
  const terminalType = document.querySelector('input[name="terminalType"]:checked').value;
  const commandText = document.getElementById("commandText").value.trim();
  const workingFolder = document.getElementById("workingFolder").value.trim();
  const runUserScope = document.querySelector('input[name="runUserScope"]:checked').value === "true";
  const commandUserName = document.getElementById("commandUserName").value.trim();
  const commandPassword = document.getElementById("commandPassword").value.trim();
  const highestPrivileges = document.getElementById("highestPrivileges").checked;

  // Проверка поля на пустоту
  if (!commandText) {
    showPush("Поле команды не может быть пустым.", "#ff4081"); // Розовый
    return;
  }

  // Переопределяет runUserScope если имя пользователя не указано
  let finalRunUserScope = runUserScope;
  if (commandUserName === "") {
    finalRunUserScope = true;
  }

  // Формирует данные для отправки
  const requestData = {
    client_ids: selectedClients,
    terminal_command: terminalType,
    command: commandText,
    working_folder: workingFolder,
    run_whether_user_is_logged_on_or_not: finalRunUserScope,
    user_name: commandUserName,
    user_password: commandPassword,
    run_with_highest_privileges: highestPrivileges,
  };

  // Отправка POST-запроса на сервер
  apiPostJson("/send-terminal-command", requestData)
    .then(async (response) => {
      // Проверяет статус ответа перед парсингом
      if (!response.ok) {
        // При ошибке (403, 500 и т.д.) читает текст ответа
        const errorText = await response.text();
        showPush(errorText || "Ошибка отправки команды", "#ff4d4d"); // Красный
        return;
      }
      // При успешном ответе парсим JSON
      const data = await response.json();
      if (data.status === "Ошибка") {
        showPush(data.message, "#ff4d4d"); // Красный
      } else if (data.status === "Успех") {
        showPush(data.message, "#4CAF50"); // Зелёный
        closeExecuteCommandModal(); // Закрывает модальное окно только при успехе
      }
    })
    .catch((error) => {
      console.error("Ошибка отправки команды:", error);
      showPush("Не удалось отправить команду.", "#ff4081"); // Розовый
    });
});

// Обработчик изменений в поле "Имя пользователя"
document.getElementById("commandUserName").addEventListener("input", function(event) {
  const passwordField = document.getElementById("commandPassword");
  const userName = event.target.value.trim();

  // Обновление состояния поля пароля
  if (userName !== "") {
    passwordField.disabled = false;
  } else {
    passwordField.disabled = true;
    passwordField.value = "";
  }

  // Обновление состояния radio-кнопок
  updateUserExecutionRadioState();
});

// При открытии модального окна проверяет состояние поля "Имя пользователя"
document.getElementById("executeCommandModal").addEventListener("click", function() {
  const userNameField = document.getElementById("commandUserName");
  const passwordField = document.getElementById("commandPassword");
  if (userNameField.value.trim() === "") {
    passwordField.disabled = true; // Деактивирует поле "Пароль", если имя пользователя пустое
  }
});

// Функция для вызова из контекстного меню
function runCommand() {
  openExecuteCommandModal();
}




/* МОДАЛЬНОЕ ОКНО "Установка ПО" */

// Глобальные переменные
let uploadXHR = null; // Для отмены загрузки
let uploadedFilePath = null; // Для хранения пути загруженного файла
let isUploading = false; // Флаг для отслеживания состояния загрузки

let currentUploadFile = null; // Добавляет для отслеживания текущего файла
let lastUploadPercent = -1; // Добавляет для хранения последнего процента

// Возвращает true, если в данный момент нет возможности начать новую загрузку
function isBlocked() {
  return isUploading || uploadedFilePath !== null;
}

// Инициализация состояния при загрузке
document.addEventListener("DOMContentLoaded", function() {
  const installPasswordField = document.getElementById("installPassword");
  installPasswordField.disabled = true;
  updateInstallUserExecutionRadioState();
});

// Функция для открытия модального окна установки ПО
function openInstallProgramModal() {
  document.getElementById("installProgramModal").style.display = "flex";

  // Если идет загрузка, восстанавливает состояние
  if (isUploading && currentUploadFile) {
    document.getElementById("dropText").style.display = "none";
    document.getElementById("fileNameText").textContent = currentUploadFile.name;
    document.getElementById("fileNameText").style.display = "block";
    document.getElementById("uploadProgress").style.display = "block";
    document.getElementById("uploadProgress").textContent = `Загружено ${lastUploadPercent}%`;
    document.getElementById("cancelUploadText").style.display = "block";
  }
}

// Функция для закрытия модального окна установки ПО
function closeInstallProgramModal() {
  document.getElementById("installProgramModal").style.display = "none";
}

// Привязка обработчика к кнопке закрытия
document.getElementById("closeInstallProgramModal").addEventListener("click", closeInstallProgramModal);

// Функция для вызова из контекстного меню или кнопки
function installProgram() {
  openInstallProgramModal();
}

// Функция для переключения видимости пароля в модальном окне "Установка ПО"
function toggleInstallPasswordVisibility() {
  const passwordInput = document.getElementById("installPassword");
  const passwordIcon = document.getElementById("installPasswordIcon");
  const userNameField = document.getElementById("installUserName");

  if (passwordInput && passwordIcon) {
    const isPasswordHidden = passwordInput.getAttribute("type") === "password";
    passwordInput.setAttribute("type", isPasswordHidden ? "text" : "password");
    passwordIcon.setAttribute("src", isPasswordHidden ? "../icon/Show_Passwd.svg" : "../icon/Hide_Passwd.svg");
    passwordIcon.setAttribute("alt", isPasswordHidden ? "Показать пароль" : "Скрыть пароль");

    // Если поле "Имя пользователя" пустое, сохраняет стили для неактивного поля
    if (userNameField.value.trim() === "") {
      passwordInput.disabled = true;
    }
  }
}

// Функция для обновления состояния radio-кнопок и поля пароля
function updateInstallUserExecutionRadioState() {
  const userName = document.getElementById("installUserName").value.trim();
  const radios = document.querySelectorAll('#installUserExecutionFieldset input[type="radio"]');
  const passwordField = document.getElementById("installPassword");
  const isDisabled = userName === "";

  radios.forEach((radio) => {
    radio.disabled = isDisabled;
    if (isDisabled) {
      document.querySelector('#installUserExecutionFieldset input[value="true"]').checked = true;
    }
  });

  // Обновляет стили для всего fieldset
  const fieldset = document.getElementById("installUserExecutionFieldset");
  fieldset.style.opacity = isDisabled ? 0.6 : 1;
  fieldset.style.pointerEvents = isDisabled ? "none" : "auto";

  // Обновляет состояние поля пароля
  if (isDisabled) {
    passwordField.disabled = true;
    passwordField.value = "";
  } else {
    passwordField.disabled = false;
  }
}

// Обработчик для кнопки переключения пароля в установке ПО
document.addEventListener('DOMContentLoaded', function() {
  const toggleInstallPasswordButton = document.getElementById('toggleInstallPasswordButton');
  if (toggleInstallPasswordButton) {
    toggleInstallPasswordButton.addEventListener('click', toggleInstallPasswordVisibility);
  }
});

// Обработчик изменений в поле "Имя пользователя" для "Установка ПО"
document.getElementById("installUserName").addEventListener("input", function(event) {
  updateInstallUserExecutionRadioState();
});

// Обработка Drag-and-drop
const dropArea = document.getElementById("dropArea");
const fileInput = document.getElementById("fileInput");
const dropText = document.getElementById("dropText");

// Выбор файла по клику
dropArea.addEventListener("click", () => {
  if (isBlocked()) return; // <-- блокирует клик
  fileInput.click();
});

// Выбор файла методом перетягивания на панель
fileInput.addEventListener("change", (event) => {
  if (isBlocked()) {
    // Сбрасывает ненужный выбор, чтобы input.value не хранил новый файл
    event.target.value = "";
    return;
  }
  const file = event.target.files[0];
  if (file) uploadFile(file);
});

dropArea.addEventListener("dragover", (event) => {
  event.preventDefault();

  if (isBlocked()) {
    dropArea.classList.add("drag-over");
    event.dataTransfer.dropEffect = "none"; // <-- это ключ!
    return;
  }

  dropText.textContent = "Отпустите кнопку мыши";
  event.dataTransfer.dropEffect = "copy"; // Разрешает копирование
});

dropArea.addEventListener("dragleave", () => {
  dropArea.classList.remove("drag-over");

  if (isBlocked()) return;

  dropText.textContent = "Перетащите исполняемый файл на панель или кликнете сюда";
});

dropArea.addEventListener("drop", (event) => {
  event.preventDefault();
  dropArea.classList.remove("drag-over");

  if (isBlocked()) return;

  const file = event.dataTransfer.files[0];
  if (file) uploadFile(file);
});

// Функция для загрузки файла на сервер
function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  // Сохраняет текущий файл и состояние
  currentUploadFile = file;
  isUploading = true;
  lastUploadPercent = 0;
  dropArea.classList.add("blocked");

  // Показывает информацию о загрузке
  document.getElementById("dropText").style.display = "none";
  document.getElementById("fileNameText").textContent = file.name;
  document.getElementById("fileNameText").style.display = "block";
  document.getElementById("uploadProgress").textContent = `Загружено 0%`;
  document.getElementById("uploadProgress").style.display = "block";
  document.getElementById("cancelUploadText").style.display = "block";

  uploadXHR = new XMLHttpRequest();
  uploadXHR.open("POST", "/upload-file-QUIC", true);
  const csrf = getCsrfSyncOrThrow();
  uploadXHR.setRequestHeader("X-CSRF-Token", csrf);

  uploadXHR.upload.onprogress = (event) => {
    if (event.lengthComputable) {
      const percentComplete = Math.round((event.loaded / event.total) * 100);
      lastUploadPercent = percentComplete;
      document.getElementById("uploadProgress").textContent = `Загружено ${percentComplete}%`;
    }
  };

  // Обработчик onload
  uploadXHR.onload = function() {
    try {
      // Подхват ротации токена из ответа XHR
      const newTok = uploadXHR.getResponseHeader("X-CSRF-Token");
      if (newTok) window.CSRF_TOKEN = newTok;
    } catch (_) {}

    if (uploadXHR.status === 403) {
      // Читает сообщение от сервера и парсим JSON
      let serverMessage = "Доступ запрещён";
      try {
        const errorData = JSON.parse(uploadXHR.responseText);
        serverMessage = errorData.message || serverMessage;
      } catch (e) {
        // Если не JSON, использует текст как есть
        serverMessage = uploadXHR.responseText || serverMessage;
      }
      showPush(serverMessage, "#ff4d4d"); // Красный
      // Обновляет CSRF токен на всякий случай
      fetchCsrfToken();

      // Сброс визуального состояния
      isUploading = false;
      currentUploadFile = null;
      lastUploadPercent = -1;
      dropArea.classList.remove("blocked");

      document.getElementById("uploadProgress").style.display = "none";
      document.getElementById("cancelUploadText").style.display = "none";
      document.getElementById("fileNameText").style.display = "none";
      document.getElementById("dropText").style.display = "block";

    } else if (uploadXHR.status === 200) {
      try {
        const response = JSON.parse(uploadXHR.responseText);
        if (response.status === "Успех") {
          showPush("Файл успешно загружен на сервер", "#4CAF50"); // Зелёный
          uploadedFilePath = response.filePath;
          document.getElementById("dropText").textContent = file.name;

          const postUploadCancelTextElement = document.getElementById("postUploadCancelText");
          if (postUploadCancelTextElement) {
            postUploadCancelTextElement.style.display = "block";
          }
        } else {
          showPush(response.message || "Ошибка загрузки файла", "#ff4d4d"); // Красный
        }
      } catch (e) {
        showPush("Ошибка парсинга ответа сервера", "#ff4d4d"); // Красный
      }

      isUploading = false;
      currentUploadFile = null;
      lastUploadPercent = -1;
      document.getElementById("uploadProgress").style.display = "none";
      document.getElementById("cancelUploadText").style.display = "none";

    } else {
      showPush("Ошибка загрузки файла", "#ff4d4d"); // Красный

      isUploading = false;
      currentUploadFile = null;
      lastUploadPercent = -1;
      document.getElementById("fileNameText").style.display = "none";
      document.getElementById("dropText").style.display = "block";
    }
  };

  // Полный обработчик onerror
  uploadXHR.onerror = function() {
    isUploading = false;
    currentUploadFile = null;
    lastUploadPercent = -1;

    showPush("Ошибка загрузки файла: проблема с соединением", "#ff4d4d"); // Красный
    document.getElementById("uploadProgress").style.display = "none";
    document.getElementById("cancelUploadText").style.display = "none";
    document.getElementById("fileNameText").style.display = "none";
    document.getElementById("dropText").style.display = "block";
  };

  uploadXHR.send(formData);
}

// Обработчик для чекбокса "Только скачать"
const onlyDownloadCheckbox = document.getElementById("onlyDownload");
const launchKeysInput = document.getElementById("launchKeys");
const installUserNameInput = document.getElementById("installUserName");
const installHighestPrivilegesCheckbox = document.getElementById("installHighestPrivileges");
const notDeleteAfterInstallationCheckbox = document.getElementById("notDeleteAfterInstallation");

// Функция для обновления состояния полей в зависимости от галочки "Только скачать"
function updateFieldsBasedOnOnlyDownload() {
  const isOnlyDownload = onlyDownloadCheckbox.checked;

  launchKeysInput.disabled = isOnlyDownload;
  installUserNameInput.disabled = isOnlyDownload;
  installHighestPrivilegesCheckbox.disabled = isOnlyDownload;
  notDeleteAfterInstallationCheckbox.disabled = isOnlyDownload;

  if (isOnlyDownload) {
    launchKeysInput.value = "";
    installUserNameInput.value = "";
    installHighestPrivilegesCheckbox.checked = false;
    notDeleteAfterInstallationCheckbox.checked = false;

    // Явно обновляет состояние полей "Выполнение для пользователей:" и "Пароль (опционально):"
    updateInstallUserExecutionRadioState();
  }
}

// Обработчик для чекбокса "Только скачать"
onlyDownloadCheckbox.addEventListener("change", updateFieldsBasedOnOnlyDownload);

// Обработка отправки формы
document.getElementById("installProgramForm").addEventListener("submit", function(event) {
  event.preventDefault();

  // Проверка, загружен ли файл
  if (!uploadedFilePath) {
    showPush("Файл ещё не загружен!", "#ff4081"); // Розовый
    return;
  }

  // Получает выбранных клиентов
  const selectedClients = Object.entries(checkboxStates)
    .filter(([key, state]) => state && key.startsWith("checkbox_"))
    .map(([clientId]) => clientId.replace("checkbox_", ""));

  if (selectedClients.length === 0) {
    showPush("Выберите хотя бы одного клиента.", "#ff4081"); // Розовый
    return;
  }

  // Собирает данные формы
  const onlyDownload = document.getElementById("onlyDownload").checked;
  const downloadPath = document.getElementById("downloadPath").value.trim();
  let launchKeys = document.getElementById("launchKeys").value.trim();
  let runUserScope = document.querySelector('input[name="installRunUserScope"]:checked').value === "true";
  let installUserName = document.getElementById("installUserName").value.trim();
  let installPassword = document.getElementById("installPassword").value.trim();
  let highestPrivileges = document.getElementById("installHighestPrivileges").checked;
  let notDeleteAfterInstallation = document.getElementById("notDeleteAfterInstallation").checked;

  // Формирует "DownloadRunPath"
  let downloadRunPath;
  const fileName = uploadedFilePath.split("/").pop(); // Получает имя файла
  if (downloadPath) {
    downloadRunPath = `${downloadPath}\\${fileName}`.replace(/\\+/g, "\\");
  } else {
    downloadRunPath = fileName; // Только имя файла, если путь не указан
  }

  // Если "OnlyDownload" == true, корректирует значения
  if (onlyDownload) {
    launchKeys = "";
    installUserName = "";
    installPassword = "";
    runUserScope = true;
    highestPrivileges = false;
    notDeleteAfterInstallation = false;
  } else if (installUserName === "") {
    runUserScope = true;
  }

  // Формирует данные для отправки
  const requestData = {
    client_ids: selectedClients,
    OnlyDownload: onlyDownload,
    DownloadRunPath: downloadRunPath,
    ProgramRunArguments: launchKeys,
    RunWhetherUserIsLoggedOnOrNot: runUserScope,
    UserName: installUserName,
    UserPassword: installPassword,
    RunWithHighestPrivileges: highestPrivileges,
    NotDeleteAfterInstallation: notDeleteAfterInstallation,
  };

  // Отправка POST-запроса на сервер
  apiPostJson("/send-install-QUIC-program", requestData)
    .then((response) => response.json())
    .then((data) => {
      if (data.status === "Ошибка") {
        showPush(data.message, "#ff4d4d"); // Красный
      } else if (data.status === "Успех") {
        showPush(data.message, "#4CAF50"); // Зелёный
        resetDropArea(); // Очищает только Drag-and-drop панель
        closeInstallProgramModal(); // Закрывает модальное окно только при успехе
      }
    })
    .catch((error) => {
      showPush("Не удалось отправить запрос на установку.", "#ff4081"); // Розовый
    });
});

// Функция для отображения модального окна подтверждения отмены загрузки
function showConfirmCancelUploadModal(message, onConfirm) {
  const modal = document.getElementById("confirmCancelUploadModal");
  const msgEl = document.getElementById("confirmCancelUploadMessage");
  const confirmButton = document.getElementById("confirmCancelReportButton");
  const closeButton = document.getElementById("closeConfirmCancelUploadModal");

  msgEl.textContent = message;
  modal.style.display = "flex";

  function confirmHandler() {
    onConfirm();
    modal.style.display = "none";
    cleanup();
  }

  function cancelHandler() {
    modal.style.display = "none";
    cleanup();
  }

  function handleKeyPress(event) {
    if (event.key === "Enter") {
      confirmHandler();
    }
  }

  function handleEscPress(event) {
    if (event.key === "Escape") {
      cancelHandler();
    }
  }

  function cleanup() {
    confirmButton.removeEventListener("click", confirmHandler);
    closeButton.removeEventListener("click", cancelHandler);
    confirmButton.removeEventListener("keydown", handleKeyPress);
    document.removeEventListener("keydown", handleEscPress);
  }

  confirmButton.addEventListener("click", confirmHandler);
  closeButton.addEventListener("click", cancelHandler);

  // Добавляет обработчик Enter для кнопки
  confirmButton.addEventListener("keydown", handleKeyPress);

  // Добавляет обработчик Esc для всего документа
  document.addEventListener("keydown", handleEscPress);

  // Устанавливает фокус на кнопку "Отменить"
  confirmButton.focus();
}

// Функция для удаления файла на сервере
async function deleteFileOnServer(filename) {
  try {
    const resp = await apiPostJson("/delete-file-QUIC", {
      filename
    });
    const data = await resp.json();

    if (data.status === "Успех") {
      showPush(data.message, "#2196F3"); // Голубой
      return true;
    } else {
      showPush(data.message || "Ошибка отмены загрузки", "#ff4d4d"); // Красный
      return false;
    }
  } catch (error) {
    showPush("Ошибка при отправке запроса на отмену загрузки", "#ff4d4d"); // Красный
    return false;
  }
}

// Функция для сброса состояния загрузки
function resetUploadState() {
  document.getElementById("fileNameText").style.display = "none";
  document.getElementById("uploadProgress").style.display = "none";
  document.getElementById("cancelUploadText").style.display = "none";
  document.getElementById("dropText").style.display = "block";
  document.getElementById("dropText").textContent = "Перетащите исполняемый файл на панель или кликнете сюда";

  const postUploadCancelTextElement = document.getElementById("postUploadCancelText");
  if (postUploadCancelTextElement) {
    postUploadCancelTextElement.style.display = "none";
  }

  uploadedFilePath = null;
  isUploading = false;
  currentUploadFile = null;
  lastUploadPercent = -1;
  uploadXHR = null;
  fileInput.value = "";
}

// Функция очистки Drag-and-drop панели после успешной отправки JSON серверу
function resetDropArea() {
  document.getElementById("fileNameText").style.display = "none";
  document.getElementById("uploadProgress").style.display = "none";
  document.getElementById("cancelUploadText").style.display = "none";
  document.getElementById("dropText").style.display = "block";
  document.getElementById("dropText").textContent = "Перетащите исполняемый файл на панель или кликнете сюда";

  const postUploadCancelTextElement = document.getElementById("postUploadCancelText");
  if (postUploadCancelTextElement) {
    postUploadCancelTextElement.style.display = "none";
  }

  uploadedFilePath = null;
  currentUploadFile = null;
  lastUploadPercent = -1;
  fileInput.value = "";
}


// Обработчик отмены загрузки (для всех случаев)
dropArea.addEventListener("contextmenu", async (event) => {
  event.preventDefault();

  // Если нет активной загрузки и нет загруженного файла
  if (!isUploading && !uploadedFilePath && !currentUploadFile) {
    return;
  }

  // Определяет имя файла для сообщения
  let fileName = "";
  if (currentUploadFile) {
    fileName = currentUploadFile.name;
  } else if (uploadedFilePath) {
    fileName = uploadedFilePath.split("/").pop();
  }

  // Формирует сообщение в зависимости от состояния
  let message;
  if (isUploading) {
    message = `"${fileName}"?`;
  } else {
    message = `"${fileName}"?`;
  }

  showConfirmCancelUploadModal(message, async () => {
    // Отменяет загрузку, если она идет
    if (isUploading && uploadXHR) {
      uploadXHR.abort();
    }

    // Отправляет запрос на удаление файла на сервере
    let deleteSuccess = true;
    if (fileName) {
      deleteSuccess = await deleteFileOnServer(fileName);
    }

    // Сбрасывает состояние только если удаление прошло успешно или файла не было
    if (deleteSuccess || !fileName) {
      resetUploadState();
    } else {
      // Если не удалось удалить, но файл был загружен - оставляет его
      if (uploadedFilePath) {
        document.getElementById("dropText").textContent = fileName;
      }
    }
  });
});



// СОРТИРОВКА В МОДАЛЬНОМ ОКНЕ "Отчёт"

// Получение текущего состояния сортировки из localStorage
function getReportSortState(tab) {
  const key = tab === 'install' ? 'reportInstallSort' : 'reportCmdSort';
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      /* Игнорирует */
    }
  }
  return {
    field: 'client',
    dir: 'asc'
  }; // По умолчанию: клиенты по возрастанию
}

// Сохранение состояния сортировки в localStorage
function saveReportSortState(tab, state) {
  const key = tab === 'install' ? 'reportInstallSort' : 'reportCmdSort';
  localStorage.setItem(key, JSON.stringify(state));
}

// Определение типа статуса ячейки "Выполнено"
function getReportStatusType(cell) {
  if (cell.querySelector('.done')) return 'success';
  if (cell.querySelector('.error')) return 'error';
  return 'pending';
}

// Следующее направление для столбца "Выполнено" (три состояния)
function nextDoneDir(currentDir) {
  if (currentDir === 'success') return 'pending';
  if (currentDir === 'pending') return 'error';
  return 'success';
}

// Сортировка таблицы отчёта
function sortReportTable(tab, field, forceApply) {
  const sortState = getReportSortState(tab);

  if (!forceApply) {
    // Клик пользователя — переключает направление
    if (sortState.field === field) {
      if (field === 'client') {
        sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
      } else {
        sortState.dir = nextDoneDir(sortState.dir);
      }
    } else {
      // Другое поле — устанавливает направление по умолчанию
      sortState.field = field;
      sortState.dir = field === 'client' ? 'asc' : 'success';
    }
    saveReportSortState(tab, sortState);
  }

  const tbodyId = tab === 'install' ? 'installClientsTableBody' : 'clientsTableBody';
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  const rows = Array.from(tbody.rows);

  rows.sort((a, b) => {
    if (sortState.field === 'client') {
      const nameA = a.cells[0].textContent.trim();
      const nameB = b.cells[0].textContent.trim();
      const cmp = nameA.localeCompare(nameB, 'ru');
      return sortState.dir === 'asc' ? cmp : -cmp;
    } else {
      const typeA = getReportStatusType(a.cells[1]);
      const typeB = getReportStatusType(b.cells[1]);

      let order;
      if (sortState.dir === 'success') {
        order = {
          success: 0,
          pending: 1,
          error: 2
        };
      } else if (sortState.dir === 'pending') {
        order = {
          pending: 0,
          success: 1,
          error: 2
        };
      } else {
        order = {
          error: 0,
          pending: 1,
          success: 2
        };
      }

      return order[typeA] - order[typeB];
    }
  });

  rows.forEach(row => tbody.appendChild(row));
  updateReportSortIndicator(tab, sortState);
}

// Применение сохранённой сортировки (без переключения направления)
function applyReportSort(tab) {
  const sortState = getReportSortState(tab);
  sortReportTable(tab, sortState.field, true);
}

// Обновление индикатора сортировки в модальном окне "Отчёт"
function updateReportSortIndicator(tab, sortState) {
  // Сбрасывает индикаторы для текущей вкладки
  ['client', 'done'].forEach(f => {
    const el = document.getElementById('reportSortIndicator_' + tab + '_' + f);
    if (el) {
      el.classList.remove('active');
      el.textContent = '';
    }
  });

  // Устанавливает индикатор для активного поля
  const indicator = document.getElementById('reportSortIndicator_' + tab + '_' + sortState.field);
  if (indicator) {
    indicator.classList.add('active');
    if (sortState.field === 'client') {
      indicator.textContent = sortState.dir === 'asc' ? '▲' : '▼';
    } else {
      if (sortState.dir === 'success') indicator.textContent = '▲';
      else if (sortState.dir === 'pending') indicator.textContent = '▶';
      else indicator.textContent = '▼';
    }
  }
}




// МОДАЛЬНОЕ ОКНО "Отчёт"

// Функция для открытия вкладки
function openReportTab(event, tabName) {
  const tabContents = document.querySelectorAll(".report-tab-content");
  tabContents.forEach((tab) => {
    tab.style.display = "none";
    tab.classList.remove("active");
  });

  const tabButtons = document.querySelectorAll(".report-tab-button");
  tabButtons.forEach((button) => {
    button.classList.remove("active");
  });

  document.getElementById(tabName).style.display = "block";
  document.getElementById(tabName).classList.add("active");
  event.currentTarget.classList.add("active");



  if (tabName === "cmdReport") {
    loadCmdDates();
    CmdAutoUpdater.start(); // Запускает автообновление
    InstallAutoUpdater.stop();
  } else if (tabName === "installReport") {
    loadInstallDates();
    InstallAutoUpdater.start();
    CmdAutoUpdater.stop(); // Останавливает автообновление
  }
}

// Закрытие модального окна отчётов
function closeReportModal() {
  document.getElementById("reportModal").style.display = "none";
  CmdAutoUpdater.stop(); // Останавливает автообновление при закрытии модального окна
  InstallAutoUpdater.stop();
}

// Открытие модального окна отчётов
function openReportModal() {
  document.getElementById("reportModal").style.display = "flex";

  // Создаёт фейковое событие для инициализации
  const fakeEvent = {
    currentTarget: document.getElementById("installReportTab")
  };
  openReportTab(fakeEvent, "installReport");
}

// Функция для парсинга даты из строки
function parseCustomDate(dateString) {
  const [datePart, timeAndMs] = dateString.split('(');
  const [day, month, year] = datePart.split('.');
  const [timePart] = timeAndMs.split(')');
  const [hours, minutes, seconds] = timePart.split(':');
  const fullYear = parseInt(year) < 100 ? 2000 + parseInt(year) : parseInt(year);
  return new Date(fullYear, month - 1, day, hours, minutes, seconds);
}

// Функция для форматирования даты
function formatDate(dateString) {
  const date = parseCustomDate(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(2);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${day}.${month}.${year} (${hours}:${minutes}:${seconds})`;
}

// Функция вычисления размера загруженного файла на сервер
function formatFileSize(bytes) {
  if (bytes === undefined || bytes === null || isNaN(bytes)) return '—';
  const b = Number(bytes);

  if (b < 1024) {
    // Меньше килобайта — показать в байтах
    return b + ' байт' + (b !== 1 ? 'а' : '');
  } else if (b < 1024 * 1024) {
    // Килобайты
    return (b / 1024).toFixed(2) + ' КБ';
  } else if (b < 1024 * 1024 * 1024) {
    // Мегабайты
    return (b / (1024 * 1024)).toFixed(2) + ' МБ';
  } else {
    // Гигабайты
    return (b / (1024 * 1024 * 1024)).toFixed(2) + ' ГБ';
  }
}

function adjustHeaderPadding(containerClass) {
  const bodyContainer = document.querySelector(`.${containerClass} .clients-table-body-container`);
  const headerContainer = document.querySelector(`.${containerClass} .clients-table-header-container`);
  if (!bodyContainer || !headerContainer) return;
  const isChromium = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
  if (bodyContainer.scrollHeight > bodyContainer.clientHeight && isChromium) {
    headerContainer.style.paddingRight = "18px";
  } else {
    headerContainer.style.paddingRight = "3px";
  }
}

// Функция для загрузки дат создания команд
function loadDates(url, selectId, reportType) {
  fetch(url, {
      method: "GET",
      credentials: "same-origin"
    })

    .then((response) => response.json())
    .then((data) => {
      const select = document.getElementById(selectId);
      if (!data || data.length === 0) {
        select.innerHTML = '<option value="">Нет запросов</option>';
        return;
      }
      data.sort((a, b) => parseCustomDate(b.Date_Of_Creation) - parseCustomDate(a.Date_Of_Creation));
      select.innerHTML = "";
      data.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.Date_Of_Creation;
        option.textContent = formatDate(item.Date_Of_Creation);
        select.appendChild(option);
      });
      if (data.length > 0) {
        if (reportType === 'cmd') {
          loadCmdReport();
        } else if (reportType === 'install') {
          loadInstallReport();
        }
      }
    })
    .catch((error) => {
      console.error("Ошибка загрузки дат:", error);
    });
}

// Функция для удаления всего запроса с подтверждением
function deleteSelectedRequest(url, selectId, reportType) {
  const selectElement = document.getElementById(selectId);
  const selectedDate = selectElement.value;
  if (!selectedDate) {
    showPush("Выберите запрос для удаления!", "#ff4081"); // Розовый
    return;
  }
  const selectedOptionText = selectElement.options[selectElement.selectedIndex].text;
  showConfirmModal(`От "${selectedOptionText}"?`, function() {

    apiPostJson(url, {
        Date_Of_Creation: selectedDate
      })

      .then(async (response) => {
        // Проверяет статус ответа перед парсингом
        if (!response.ok) {
          // При ошибке (403, 500 и т.д.) читает текст ответа
          const errorText = await response.text();
          showPush(errorText || "Ошибка удаления запроса", "#ff4d4d"); // Красный
          return;
        }
        // При успешном ответе парсим JSON
        const result = await response.json();
        if (result.status === "Успех") {
          showPush(result.message, "#4CAF50"); // Зелёный
          if (reportType === 'cmd') {
            loadCmdDates();
            document.getElementById("cmdDetails").innerHTML = "";
            document.getElementById("clientsTableBody").innerHTML = "";
          } else if (reportType === 'install') {
            loadInstallDates();
            document.getElementById("installDetails").innerHTML = "";
            document.getElementById("installClientsTableBody").innerHTML = "";
          }
        } else {
          showPush(result.message, "#ff4d4d"); // Красный
        }
      })
      .catch((error) => {
        console.error("Ошибка:", error);
        showPush("Ошибка: " + error.message, "#ff4d4d"); // Красный
      });
  });
}


// "По Установкам ПО"

// Вызов загрузки дат для вкладки "По установкам ПО"
function loadInstallDates() {
  loadDates("/get-QUIC-report", "installDateSelect", "install");
}

// Вызов удаления всего запроса с подтверждением
function deleteSelectedInstall() {
  deleteSelectedRequest("/delete-by-date-QUIC-report", "installDateSelect", "install");
}

function loadInstallReport() {
  const selectedDate = document.getElementById('installDateSelect').value;
  fetch('/get-QUIC-report', {
      method: 'GET',
      credentials: "same-origin"
    })

    .then(response => response.json())
    .then(data => {
      if (!data || data.length === 0) {
        document.getElementById('installDetails').innerHTML = '';
        document.getElementById('installClientsTableBody').innerHTML = '';
        document.getElementById('installDateSelect').innerHTML = '<option value="">Нет запросов</option>';
        showPush("Нет доступных запросов.", '#ff4081'); // Розовый
        return;
      }
      const selectedCommand = data.find(item => item.Date_Of_Creation === selectedDate);
      if (selectedCommand) {
        displayInstallDetails(selectedCommand);
        displayInstallClients(selectedCommand.ClientID_QUIC);

        const detailsDiv = document.getElementById('installDetails');
        const fieldset = document.querySelector('.install-fieldset-fixed');
        const savedState = sessionStorage.getItem('installDetailsState') || 'collapsed';

        if (savedState === 'expanded') {
          fieldset.classList.add('expanded');
          fieldset.classList.remove('collapsed');
          document.getElementById('toggleInstallDetails').textContent = '-';
        } else {
          fieldset.classList.add('collapsed');
          fieldset.classList.remove('expanded');
          document.getElementById('toggleInstallDetails').textContent = '+';
        }
        setInstallClientsTableHeight();
        adjustHeaderPadding('install-clients-table-container');
      } else {
        document.getElementById('installDetails').innerHTML = '';
        document.getElementById('installClientsTableBody').innerHTML = '';
        loadInstallDates();
        showPush("Клиентов не осталось, запрос удалён", '#4CAF50'); // Зелёный
      }
    })
    .catch(error => {
      console.error('Ошибка загрузки отчёта:', error);
      showPush("Ошибка: " + error.message, '#ff4d4d'); // Красный
    });
}

// Анимация и работа кнопки "+/-" для Установка ПО
function toggleInstallDetails() {
  const fieldset = document.querySelector('.install-fieldset-fixed');
  const details = document.getElementById('installDetails');
  const toggleButton = document.getElementById('toggleInstallDetails');

  if (details.dataset.animating === '1') return;
  details.dataset.animating = '1';

  const isExpanded = fieldset.classList.contains('expanded');

  if (isExpanded) {
    // Сворачивание — обе анимации синхронно
    sessionStorage.setItem('installDetailsState', 'collapsed');
    setInstallClientsTableHeight();
    adjustHeaderPadding('install-clients-table-container');

    // Детали к 0px (плавное сворачивание)
    const startHeight = details.offsetHeight;
    details.style.maxHeight = startHeight + 'px';
    void details.getBoundingClientRect();
    details.style.maxHeight = '0px';
    toggleButton.textContent = '+';

    const onEnd = (e) => {
      if (e.propertyName !== 'max-height') return;
      details.removeEventListener('transitionend', onEnd);

      // Только после окончания — переключает класс "рамки"
      fieldset.classList.remove('expanded');
      fieldset.classList.add('collapsed');

      // Чистим инлайн
      details.style.maxHeight = '';

      // Финальная корректировка шапки (после анимации)
      setTimeout(() => adjustHeaderPadding('install-clients-table-container'), 0);
      details.dataset.animating = '0';
    };
    details.addEventListener('transitionend', onEnd);
  } else {
    // Разворачивание — обе анимации синхронно
    sessionStorage.setItem('installDetailsState', 'expanded');
    setInstallClientsTableHeight();
    adjustHeaderPadding('install-clients-table-container');

    // Детали к целевому значению через CSS
    fieldset.classList.add('expanded');
    fieldset.classList.remove('collapsed');
    details.style.maxHeight = ''; // Позволяет правилу .expanded #cmdDetails анимировать до 185px
    toggleButton.textContent = '-';

    const onEnd = (e) => {
      if (e.propertyName !== 'max-height') return;
      details.removeEventListener('transitionend', onEnd);
      setTimeout(() => adjustHeaderPadding('install-clients-table-container'), 0);
      details.dataset.animating = '0';
    };
    details.addEventListener('transitionend', onEnd);
  }
}

function setInstallClientsTableHeight() {
  const tableContainer = document.querySelector('.install-clients-table-container');
  if (!tableContainer) return;
  const state = sessionStorage.getItem('installDetailsState') || 'collapsed';
  if (state === 'expanded') {
    tableContainer.style.maxHeight = '294px';
  } else {
    tableContainer.style.maxHeight = '450px';
  }
}

// Нормализация строки
function normalizeStr(s) {
  return (s === undefined || s === null) ? '' : String(s).trim();
}

// Сигнатура состояния статуса клиента (чтобы не перерисовывать без надобности)
function getInstallStatusSig(cd) {
  return [
    normalizeStr(cd.Answer),
    normalizeStr(cd.QUIC_Execution),
    normalizeStr(cd.Attempts),
    normalizeStr(cd.Description)
  ].join('|');
}

// Экранирование текста для безопасной вставки в data-атрибут
function escapeAttr(s) {
  if (s === undefined || s === null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Генерация HTML статуса для "По установкам ПО"
function buildInstallStatusHTML(clientData) {
  const hasAnswer = !!(clientData && clientData.Answer && clientData.Answer.trim());
  if (!hasAnswer) {
    return '<span class="pending">—</span>';
  }

  const status = (clientData.QUIC_Execution || '').trim();
  const attempts = (clientData.Attempts || '').trim();
  const descr = (clientData.Description || '').trim();

  if (status === 'Успех') {
    const tip = `Попытка: ${attempts || '—'}\n\nОписание: ${descr || '—'}`;
    // добавили tt-wide
    return `<span class="done tt-btn tt-wide" data-tt="${escapeAttr(tip)}">✓ - ${clientData.Answer}</span>`;
  } else if (status === 'Ошибка') {
    const tip = `Неудачных попыток: ${attempts || '—'}\n\nОписание: ${descr || '—'}`;
    // добавили tt-wide
    return `<span class="error tt-btn tt-wide" data-tt="${escapeAttr(tip)}">X - ${clientData.Answer}</span>`;
  }

  // Фолбек для старых записей
  return `<span class="done">✓ - ${clientData.Answer}</span>`;
}

// Сигнатура состояния статуса клиента для cmd/PowerShell (чтобы не перерисовывать без надобности)
function getCmdStatusSig(cd) {
  return [
    normalizeStr(cd.Answer),
    normalizeStr(cd.Cmd_Execution),
    normalizeStr(cd.Description)
  ].join('|');
}

// Генерация HTML статуса для "По cmd / PowerShell"
function buildCmdStatusHTML(clientData) {
  const hasAnswer = !!(clientData && clientData.Answer && clientData.Answer.trim());
  if (!hasAnswer) {
    return '<span class="pending">—</span>';
  }

  const answer = (clientData.Answer || '').trim();
  const execution = (clientData.Cmd_Execution || '').trim();

  // При успехе выводит только галочку и время, без тултипа
  if (answer === 'success') {
    return `<span class="done">✓ - ${execution}</span>`;
  }
  // При ошибке выводит крестик, время и ТОЛЬКО описание ошибки (для краткости тултипа)
  else if (answer === 'error') {
    const descr = (clientData.Description || '').trim();
    const tip = `${descr || 'Ошибка исполнения'}`;
    return `<span class="error tt-btn tt-wide" data-tt="${escapeAttr(tip)}">X - ${execution}</span>`;
  }

  // Фолбек для старых записей
  return `<span class="done">✓ - ${clientData.Answer}</span>`;
}

function displayInstallDetails(command) {
  const detailsDiv = document.getElementById('installDetails');
  const quicCommand = JSON.parse(command.QUIC_Command);
  const fileSizeHuman = formatFileSize(command.File_Size_Bytes);
  detailsDiv.innerHTML = `
        <p><span class="label-bold">Запрос создал:</span> ${command.Created_By}</p>
        <p><span class="label-bold">Только скачать:</span> ${quicCommand.OnlyDownload ? 'Да' : 'Нет'}</p>
        <p><span class="label-bold">Удаление после установки:</span> ${quicCommand.NotDeleteAfterInstallation ? 'Не удалять' : 'Удалить'}</p>
        <p><span class="label-bold">С наивысшими правами:</span> ${quicCommand.RunWithHighestPrivileges ? 'Да' : 'Нет'}</p>
        <p><span class="label-bold">Выполнение:</span> ${quicCommand.RunWhetherUserIsLoggedOnOrNot ? 'Для всех пользователей (без доступа к GUI)' : 'Только для пользователей, вошедших в систему (с доспупом к GUI)'}</p>
        <p><span class="label-bold">Пользователь:</span> ${quicCommand.UserName || 'Не указано'}</p>
        <p><span class="label-bold">Аргументы:</span> ${quicCommand.ProgramRunArguments || 'Не указаны'}</p>
        <p><span class="label-bold">Хеш-сумма "XXH3":</span> ${quicCommand.XXH3}</p>
		<p><span class="label-bold">Размер файла:</span> ${fileSizeHuman}</p>
        <p><span class="label-bold">Путь к файлу:</span> ${quicCommand.DownloadRunPath.replace(/\\\\/g, '\\')}</p>
    `;
}

function displayInstallClients(clients) {
  const tbody = document.getElementById('installClientsTableBody');
  tbody.innerHTML = '';

  for (const [clientId, clientData] of Object.entries(clients)) {
    const row = document.createElement('tr');
    row.setAttribute('data-client-id', clientId);

    const statusHTML = buildInstallStatusHTML(clientData);
    row.innerHTML = `
      <td>${clientData.ClientName}</td>
      <td>${statusHTML}</td>
      <td>
        <button class="action-button delete tt-btn" data-client-id="${clientId}" data-tt="Удаление клиента из запроса на установку">✖</button>
        <button class="action-button restart tt-btn" data-client-id="${clientId}" data-tt="Повторная отправка запроса на установку">↻</button>
      </td>
    `;

    // Сохраняет сигнатуру в ячейке "Выполнено"
    const doneCell = row.cells[1];
    if (doneCell) {
      doneCell.setAttribute('data-sig', getInstallStatusSig(clientData));
    }

    tbody.appendChild(row);
  }

  tbody.querySelectorAll('.action-button').forEach(button => {
    button.addEventListener('click', function() {
      const clientId = this.dataset.clientId;
      const dateCreation = document.getElementById('installDateSelect').value;
      if (this.classList.contains('delete')) {
        sendActionRequest("/delete-client-QUIC-report", {
          client_id: clientId,
          Date_Of_Creation: dateCreation
        });
      } else if (this.classList.contains('restart')) {
        sendActionRequest("/resend-QUIC-report", {
          client_id: clientId,
          Date_Of_Creation: dateCreation
        });
      }
    });
  });

  // Применяет сохранённую сортировку
  applyReportSort('install');
}

const InstallAutoUpdater = (function() {
  let timerId = null;

  function updateClientsColumn() {
    if (!document.getElementById("installReport").classList.contains("active")) {
      stop();
      return;
    }
    const selectedDate = document.getElementById("installDateSelect").value;
    if (!selectedDate) return;

    fetch('/get-QUIC-report', {
        method: 'GET',
        credentials: "same-origin"
      })
      .then((response) => response.json())
      .then((data) => {
        if (!data) return;
        const selectedCommand = data.find((item) => item.Date_Of_Creation === selectedDate);
        if (!selectedCommand) return;

        const clients = selectedCommand.ClientID_QUIC;
        Object.keys(clients).forEach((clientId) => {
          const clientData = clients[clientId];
          const row = document.querySelector(`#installClientsTableBody tr[data-client-id="${clientId}"]`);
          if (!row) return;

          const doneCell = row.cells[1];
          if (!doneCell) return;

          const newSig = getInstallStatusSig(clientData);
          const oldSig = doneCell.getAttribute('data-sig') || '';

          // Ничего не меняет, если данные идентичны — тултип не моргает
          if (newSig === oldSig) return;

          // Данные изменились — обновляет ячейку и сигнатуру
          doneCell.innerHTML = buildInstallStatusHTML(clientData);
          doneCell.setAttribute('data-sig', newSig);
        });

        // Пересортировка, если активна сортировка по столбцу "Выполнено"
        const installSort = getReportSortState('install');
        if (installSort.field === 'done') {
          applyReportSort('install');
        }
      })
      .catch((error) => console.error('Ошибка обновления колонки "Выполнено":', error));
  }

  function start() {
    if (timerId === null) {
      timerId = setInterval(updateClientsColumn, 5000);
    }
  }

  function stop() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }
  return {
    start,
    stop
  };
})();



/* "По cmd / PowerShell" */

// Вызов загрузки дат
function loadCmdDates() {
  loadDates("/get-terminal-report", "cmdDateSelect", "cmd");
}

// Вызов удаления всего запроса с подтверждением
function deleteSelectedCommand() {
  deleteSelectedRequest("/delete-by-date-terminal-report", "cmdDateSelect", "cmd");
}

// Функция для загрузки отчёта по выбранной дате
function loadCmdReport() {
  const selectedDate = document.getElementById('cmdDateSelect').value;
  fetch('/get-terminal-report', {
      method: 'GET',
      credentials: "same-origin"
    })

    .then(response => response.json())
    .then(data => {
      if (!data || data.length === 0) {
        document.getElementById('cmdDetails').innerHTML = '';
        document.getElementById('clientsTableBody').innerHTML = '';
        // Если данных нет, обновляет выпадающий список
        document.getElementById('cmdDateSelect').innerHTML = '<option value="">Нет запросов</option>';
        showPush("Нет доступных запросов.", '#ff4081'); // Розовый
        return;
      }
      const selectedCommand = data.find(item => item.Date_Of_Creation === selectedDate);
      if (selectedCommand) {
        displayCmdDetails(selectedCommand);
        displayCmdClients(selectedCommand.ClientID_Command, selectedDate);

        const detailsDiv = document.getElementById('cmdDetails');
        const fieldset = document.querySelector('.cmd-fieldset-fixed');
        const savedState = sessionStorage.getItem('cmdDetailsState') || 'collapsed';

        if (savedState === 'expanded') {
          fieldset.classList.add('expanded'); // <-- ограничивает высоту + скролл
          fieldset.classList.remove('collapsed');
          document.getElementById('toggleCmdDetails').textContent = '-';
        } else {
          fieldset.classList.add('collapsed');
          fieldset.classList.remove('expanded');
          document.getElementById('toggleCmdDetails').textContent = '+';
        }

        setClientsTableHeight();
        adjustHeaderPadding('cmd-clients-table-container');
      } else {
        // Если выбранного запроса нет, очистим детали и таблицу и обновим выпадающий список
        document.getElementById('cmdDetails').innerHTML = '';
        document.getElementById('clientsTableBody').innerHTML = '';
        loadCmdDates();
        showPush("Клиентов не осталось, запрос удалён", '#4CAF50'); // Зелёный
      }
    })
    .catch(error => {
      console.error('Ошибка загрузки отчёта:', error);
      showPush("Ошибка: " + error.message, '#ff4d4d'); // Красный 
    });
}

// Анимация и работа кнопки "+/-" для cmd/PowerShell
function toggleCmdDetails() {
  const fieldset = document.querySelector('.cmd-fieldset-fixed');
  const details = document.getElementById('cmdDetails');
  const toggleButton = document.getElementById('toggleCmdDetails');

  // Защита от повторного клика во время анимации
  if (details.dataset.animating === '1') return;
  details.dataset.animating = '1';

  const isExpanded = fieldset.classList.contains('expanded');

  if (isExpanded) {
    // Сворачивание — обе анимации синхронно
    sessionStorage.setItem('cmdDetailsState', 'collapsed');
    setClientsTableHeight();
    adjustHeaderPadding('cmd-clients-table-container');

    // Детали к 0px (плавное сворачивание)
    const startHeight = details.offsetHeight;
    details.style.maxHeight = startHeight + 'px';

    void details.getBoundingClientRect();
    details.style.maxHeight = '0px';
    toggleButton.textContent = '+';

    const onEnd = (e) => {
      if (e.propertyName !== 'max-height') return;
      details.removeEventListener('transitionend', onEnd);

      // Только после окончания — переключает класс "рамки"
      fieldset.classList.remove('expanded');
      fieldset.classList.add('collapsed');

      // Чистит инлайн
      details.style.maxHeight = '';

      // Финальная корректировка шапки (после анимации)
      setTimeout(() => adjustHeaderPadding('cmd-clients-table-container'), 0);
      details.dataset.animating = '0';
    };
    details.addEventListener('transitionend', onEnd);
  } else {
    // Разворачивание — обе анимации синхронно
    sessionStorage.setItem('cmdDetailsState', 'expanded');
    setClientsTableHeight();
    adjustHeaderPadding('cmd-clients-table-container');

    // Детали к целевому значению через CSS
    fieldset.classList.add('expanded');
    fieldset.classList.remove('collapsed');
    details.style.maxHeight = ''; // Позволяет правилу .expanded #cmdDetails анимировать до 185px
    toggleButton.textContent = '-';

    const onEnd = (e) => {
      if (e.propertyName !== 'max-height') return;
      details.removeEventListener('transitionend', onEnd);
      setTimeout(() => adjustHeaderPadding('cmd-clients-table-container'), 0);
      details.dataset.animating = '0';
    };
    details.addEventListener('transitionend', onEnd);
  }
}

// Функция установки размера таблицы клиентов
function setClientsTableHeight() {
  const tableContainer = document.querySelector('.cmd-clients-table-container');
  if (!tableContainer) return;
  const state = sessionStorage.getItem('cmdDetailsState') || 'collapsed';
  if (state === 'expanded') {
    tableContainer.style.maxHeight = '294px';
  } else {
    tableContainer.style.maxHeight = '450px';
  }
}

// Привязка обработчиков событий
document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('toggleCmdDetails').addEventListener('click', toggleCmdDetails);
  document.getElementById('toggleLegend').addEventListener('click', toggleCmdDetails);
  document.getElementById('deleteCommandBtn').addEventListener('click', deleteSelectedCommand);
  document.getElementById('clientsReportButton').addEventListener('click', openReportModal);
  document.getElementById('closeReportModal').addEventListener('click', closeReportModal);
  document.getElementById('toggleInstallDetails').addEventListener('click', toggleInstallDetails);
  document.getElementById('toggleLegendInstall').addEventListener('click', toggleInstallDetails);
  document.getElementById('deleteInstallBtn').addEventListener('click', deleteSelectedInstall);
  document.getElementById('closeTerminalOutputModal').addEventListener('click', closeTerminalOutputModal);
  document.getElementById('closeTerminalOutputModalBtn').addEventListener('click', closeTerminalOutputModal);
  document.getElementById('copyTerminalOutputBtn').addEventListener('click', copyTerminalOutput);

  // Обработчики для кнопок вкладок
  document.getElementById('installReportTab').addEventListener('click', function(event) {
    openReportTab(event, 'installReport');
  });

  document.getElementById('cmdReportTab').addEventListener('click', function(event) {
    openReportTab(event, 'cmdReport');
  });

  // Обработчики для select-элементов
  document.getElementById('installDateSelect').addEventListener('change', loadInstallReport);
  document.getElementById('cmdDateSelect').addEventListener('change', loadCmdReport);

  // Обработчики сортировки для модального окна "Отчёт"
  document.getElementById('reportSortTh_install_client').addEventListener('click', function() {
    sortReportTable('install', 'client');
  });
  document.getElementById('reportSortTh_install_done').addEventListener('click', function() {
    sortReportTable('install', 'done');
  });
  document.getElementById('reportSortTh_cmd_client').addEventListener('click', function() {
    sortReportTable('cmd', 'client');
  });
  document.getElementById('reportSortTh_cmd_done').addEventListener('click', function() {
    sortReportTable('cmd', 'done');
  });
});

// Функция для отображения деталей команды
function displayCmdDetails(command) {
  const detailsDiv = document.getElementById('cmdDetails');
  const teamCommand = JSON.parse(command.Team_Command);
  detailsDiv.innerHTML = `
    <p><span class="label-bold">Запрос создал:</span> ${command.Created_By}</p>
	<p><span class="label-bold">Терминал:</span> ${teamCommand.Terminal}</p>
    <p><span class="label-bold">С наивысшими правами:</span> ${teamCommand.RunWithHighestPrivileges ? 'Да' : 'Нет'}</p>
    <p><span class="label-bold">Выполнение:</span> ${teamCommand.RunWhetherUserIsLoggedOnOrNot ? 'Для всех пользователей (без доступа к GUI)' : 'Только для пользователей, вошедших в систему (с доспупом к GUI)'}</p>
    <p><span class="label-bold">Пользователь:</span> ${teamCommand.User || 'Не указано'}</p>
    <p><span class="label-bold">Рабочая папка:</span> ${teamCommand.WorkingFolder || 'Не указано'}</p>
    <p><span class="label-bold">Команда:</span></p>
  `;
  const commandTextEl = document.createElement('p');
  commandTextEl.textContent = teamCommand.Command;
  commandTextEl.style.whiteSpace = 'pre-wrap';
  detailsDiv.appendChild(commandTextEl);
}

// Функция для отображения списка клиентов
function displayCmdClients(clients, dateCreationParam) {
  const tbody = document.getElementById('clientsTableBody');
  tbody.innerHTML = '';
  const selectedDate = dateCreationParam || document.getElementById('cmdDateSelect').value;
  for (const [clientId, clientData] of Object.entries(clients)) {
    const row = document.createElement('tr');
    // Добавляет data-атрибут для идентификации строки по clientId
    row.setAttribute('data-client-id', clientId);

    const statusHTML = buildCmdStatusHTML(clientData);
    row.innerHTML = `
            <td>${clientData.ClientName}</td>
            <td>${statusHTML}</td>
            <td>
				<button class="action-button view tt-btn" data-client-id="${clientId}" data-tt="Показать полный вывод запроса">ⅈ</button>
                <button class="action-button delete tt-btn" data-client-id="${clientId}" data-tt="Удаление клиента из запроса на выполнение">✖</button>
                <button class="action-button restart tt-btn" data-client-id="${clientId}" data-tt="Повторная отправка запроса на выполнение команды">↻</button>
            </td>
        `;

    // Сохраняет сигнатуру в ячейке "Выполнено"
    const doneCell = row.cells[1];
    if (doneCell) {
      doneCell.setAttribute('data-sig', getCmdStatusSig(clientData));
    }

    tbody.appendChild(row);
  }

  tbody.querySelectorAll('.action-button').forEach(button => {
    button.addEventListener('click', function() {
      const clientId = this.dataset.clientId;
      const dateCreation = document.getElementById('cmdDateSelect').value;

      // Логика для кнопки просмотра
      if (this.classList.contains('view')) {
        viewTerminalOutput(clientId, dateCreation);
        return;
      }

      // Логика для удаления и перезапуска
      if (this.classList.contains('delete')) {
        sendActionRequest("/delete-client-terminal-report", {
          client_id: clientId,
          Date_Of_Creation: dateCreation
        });
      } else if (this.classList.contains('restart')) {
        sendActionRequest("/resend-terminal-report", {
          client_id: clientId,
          Date_Of_Creation: dateCreation
        });
      }
    });
  });

  // Применяет сохранённую сортировку
  applyReportSort('cmd');
}

// Всплывающие подсказки в модальном окне отчётов
(function() {
  // Переменные доступны только в этой области видимости
  const tooltipEl = document.getElementById('tooltipBox');
  let curTarget = null;

  // Обработчик наведения на элемент с классом .tt-btn
  document.addEventListener('mouseover', e => {
    const target = e.target.closest('.tt-btn');
    if (!target) return;
    const text = target.getAttribute('data-tt');
    if (!text) return;

    clearTimeout(target._ttTimeout);

    target._ttTimeout = setTimeout(() => {
      const tipHTML = (text || '')
        .replace(/\r\n/g, '\n')
        .replace(/\n\n+/g, '<br><br>') // абзац
        .replace(/\n/g, '<br>'); // перенос строки

      tooltipEl.innerHTML = tipHTML;

      // Ширина тултипа: для "Выполнено" элементы имеют класс tt-wide
      const isWide = target.classList.contains('tt-wide');
      tooltipEl.classList.toggle('wide', isWide);

      tooltipEl.style.display = 'block';

      // Позиционирует после установки контента и ширины
      const rect = target.getBoundingClientRect();
      tooltipEl.style.left = rect.left + (rect.width - tooltipEl.offsetWidth) / 2 + window.pageXOffset + 'px';
      tooltipEl.style.top = rect.top - tooltipEl.offsetHeight - 10 + window.pageYOffset + 'px';
      tooltipEl.style.opacity = '1';

      curTarget = target;
    }, 500);
  });

  // Обработчик ухода курсора с элемента
  document.addEventListener('mouseout', (e) => {
    const target = e.target.closest('.tt-btn');
    if (!target) return;

    clearTimeout(target._ttTimeout);
    hideTooltip();
  });

  function hideTooltip() {
    tooltipEl.style.opacity = '0';
    setTimeout(() => {
      tooltipEl.style.display = 'none';
      tooltipEl.innerHTML = '';
      tooltipEl.classList.remove('wide'); // сброс ширины, чтобы другие подсказки были 180px
      curTarget = null;
    }, 300);
  }

  // MutationObserver – если элемент с активной подсказкой удаляется из DOM, принудительно скрывает подсказку
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.removedNodes) {
        if (node.contains && curTarget && node.contains(curTarget)) {
          hideTooltip();
        }
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
})();

// Функция отправки запросов для операций удаления клиента или повторной отправки команды
function sendActionRequest(url, data) {
  apiPostJson(url, data)

    .then(async (response) => {
      // Проверяет статус ответа перед парсингом
      if (!response.ok) {
        // При ошибке (403, 500 и т.д.) читает текст ответа
        const errorText = await response.text();
        showPush(errorText || "Ошибка выполнения действия", "#ff4d4d"); // Красный
        return;
      }
      // При успешном ответе парсим JSON
      const result = await response.json();
      if (result.status === 'Успех') {
        let pushColor = '#4CAF50'; // Зелёный по умолчанию
        if (url.includes('/resend-')) {
          pushColor = '#2196F3'; // Голубой для повторной отправки
        } else if (url.includes('/delete-client-')) {
          pushColor = '#4CAF50'; // Зелёный для удаления клиента
        }
        showPush(result.message, pushColor);
        if (url.includes('QUIC')) {
          loadInstallReport(); // Обновляет вкладку "По установкам ПО"
          setTimeout(() => {
            const tbody = document.getElementById('installClientsTableBody');
            if (tbody.children.length === 0) {
              loadInstallDates(); // Обновляет выпадающий список, если клиентов не осталось
            }
          }, 100);
        } else {
          loadCmdReport(); // Обновляет вкладку "По cmd / PowerShell"
          setTimeout(() => {
            const tbody = document.getElementById('clientsTableBody');
            if (tbody.children.length === 0) {
              loadCmdDates(); // Обновляет выпадающий список, если клиентов не осталось
            }
          }, 100);
        }
      } else {
        showPush(result.message, '#ff4d4d'); // Красный
      }
    })
    .catch(error => {
      console.error('Ошибка:', error);
      showPush("Ошибка: " + error.message, '#ff4d4d'); // Красный
    });
}

// Экранирование HTML
function escapeHTML(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Подсветка синтаксиса консоли (для CMD и PowerShell)
function highlightTerminalSyntax(text) {
  if (!text) return "";

  // Нормализация служебных символов
  text = String(text)
    .replace(/\r/g, '')
    .replace(/\x08/g, '');

  const lines = text.split('\n');

  // Проверяет только НАЧАЛО строки на ключевые слова ошибки/предупреждения
  const errorLineRegex = /^(error|ошибка|exception|fail|failed|access denied|отказано в доступе|сбой)[\s:]/i;
  const warningLineRegex = /^(warning|предупреждение|warn)[\s:]/i;

  return lines.map((line) => {
    // Проверяет, начинается ли строка с ключевого слова ошибки или предупреждения
    if (errorLineRegex.test(line.trim())) {
      return `<span class="term-error">${escapeHTML(line)}</span>`;
    }
    if (warningLineRegex.test(line.trim())) {
      return `<span class="term-warn">${escapeHTML(line)}</span>`;
    }

    // Определяет тип prompt и разделяем строку
    let promptPart = "";
    let rest = line;
    let hasPrompt = false;
    let promptClass = "";
    let shellKind = "cmd";

    // PowerShell prompt: PS C:\path>
    if (/^PS\s+[a-zA-Z]:\\/.test(line) && line.includes('>')) {
      const p = line.indexOf('>');
      promptPart = line.slice(0, p + 1);
      rest = line.slice(p + 1);
      hasPrompt = true;
      promptClass = "term-ps-prompt";
      shellKind = "ps";
    }
    // CMD prompt: C:\path>
    else if (/^[a-zA-Z]:\\/.test(line) && line.includes('>')) {
      const p = line.indexOf('>');
      promptPart = line.slice(0, p + 1);
      rest = line.slice(p + 1);
      hasPrompt = true;
      promptClass = "term-cmd-prompt";
      shellKind = "cmd";
    }

    // Токенизация и подсветка остатка строки (первое слово подсвечивается как команда только для строк с prompt)
    let renderedRest = tokenizeAndHighlight(rest, shellKind, hasPrompt);

    // Сборка строки
    if (hasPrompt) {
      let promptRendered = escapeHTML(promptPart);
      promptRendered = promptRendered.replace(
        /(PS\s+)?([a-zA-Z]:\\[^&]*?)(&gt;)/,
        (m, ps, path, gt) => {
          const psPart = ps ? ps : "";
          return `${psPart}<span class="term-path">${path}</span><span class="term-op">${gt}</span>`;
        }
      );
      return `<span class="${promptClass}">${promptRendered}</span>${renderedRest}`;
    }

    return renderedRest;
  }).join('\n');
}

// Токенизация строки и применение подсветки
function tokenizeAndHighlight(text, shellKind, isCommandLine) {
  if (!text) return "";

  const tokens = [];
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    // Пробелы и табы
    if (ch === ' ' || ch === '\t') {
      let j = i + 1;
      while (j < text.length && (text[j] === ' ' || text[j] === '\t')) j++;
      tokens.push({
        type: 'ws',
        text: text.slice(i, j)
      });
      i = j;
      continue;
    }

    // Строки в кавычках (с учётом экранирования \")
    if (ch === '"') {
      let j = i + 1;
      while (j < text.length) {
        if (text[j] === '\\' && j + 1 < text.length) {
          j += 2; // Пропускает экранированный символ
          continue;
        }
        if (text[j] === '"') {
          j++;
          break;
        }
        j++;
      }
      tokens.push({
        type: 'string',
        text: text.slice(i, j)
      });
      i = j;
      continue;
    }

    // Одинарные кавычки
    if (ch === "'") {
      let j = i + 1;
      while (j < text.length && text[j] !== "'") j++;
      if (j < text.length) j++;
      tokens.push({
        type: 'string',
        text: text.slice(i, j)
      });
      i = j;
      continue;
    }

    // Двоеточие как отдельный токен (для времени 14:06:30)
    if (ch === ':') {
      tokens.push({
        type: 'punct',
        text: ':'
      });
      i++;
      continue;
    }

    // Точка как отдельный токен (для дат и окончаний предложений)
    if (ch === '.') {
      tokens.push({
        type: 'punct',
        text: '.'
      });
      i++;
      continue;
    }

    // Запятая как отдельный токен
    if (ch === ',') {
      tokens.push({
        type: 'punct',
        text: ','
      });
      i++;
      continue;
    }

    // Многосимвольные операторы перенаправления: 2>&1, 1>&2
    const fourChar = text.slice(i, i + 4);
    if (/^[12]>&[12]/.test(fourChar)) {
      tokens.push({
        type: 'op',
        text: fourChar
      });
      i += 4;
      continue;
    }

    // Двухсимвольные операторы
    const two = text.slice(i, i + 2);
    if (two === '&&' || two === '||' || two === '>>' || two === '2>' || two === '1>') {
      tokens.push({
        type: 'op',
        text: two
      });
      i += 2;
      continue;
    }

    // Односимвольные операторы
    if (ch === '|' || ch === '>' || ch === '<' || ch === '&') {
      tokens.push({
        type: 'op',
        text: ch
      });
      i++;
      continue;
    }

    // Ключи CMD: /x, /?, /nologo
    if (ch === '/' && i + 1 < text.length && /[a-zA-Z?]/.test(text[i + 1])) {
      let j = i + 1;
      while (j < text.length && /[a-zA-Z0-9_-]/.test(text[j])) j++;
      tokens.push({
        type: 'switch',
        text: text.slice(i, j)
      });
      i = j;
      continue;
    }

    // Ключи PowerShell: -Command, -File
    if (ch === '-' && i + 1 < text.length && /[a-zA-Z]/.test(text[i + 1])) {
      let j = i + 1;
      while (j < text.length && /[a-zA-Z0-9_-]/.test(text[j])) j++;
      tokens.push({
        type: 'switch',
        text: text.slice(i, j)
      });
      i = j;
      continue;
    }

    // Числа: отрицательные (-42) только если минус отделён пробелом или пунктуацией слева
    if (ch === '-' && i + 1 < text.length && /[0-9]/.test(text[i + 1])) {
      const prevToken = tokens.length > 0 ? tokens[tokens.length - 1] : null;
      const isPrevSpace = !prevToken || prevToken.type === 'ws' || prevToken.type === 'op' || prevToken.type === 'punct';

      if (isPrevSpace) {
        let j = i + 1;
        while (j < text.length && /[0-9]/.test(text[j])) j++;
        if (j < text.length && text[j] === '.' && j + 1 < text.length && /[0-9]/.test(text[j + 1])) {
          j++;
          while (j < text.length && /[0-9]/.test(text[j])) j++;
        }
        tokens.push({
          type: 'number',
          text: text.slice(i, j)
        });
        i = j;
        continue;
      }
    }

    // Положительные числа
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < text.length && /[0-9]/.test(text[j])) j++;
      // Десятичная точка только если за ней цифра
      if (j < text.length && text[j] === '.' && j + 1 < text.length && /[0-9]/.test(text[j + 1])) {
        j++;
        while (j < text.length && /[0-9]/.test(text[j])) j++;
      }
      tokens.push({
        type: 'number',
        text: text.slice(i, j)
      });
      i = j;
      continue;
    }

    // Обычные слова
    let j = i + 1;
    while (j < text.length) {
      const c = text[j];
      // Останавливается на пробелах, операторах, кавычках, пунктуации
      if (c === ' ' || c === '\t' || c === '"' || c === "'" ||
        c === '|' || c === '>' || c === '<' || c === '&' ||
        c === ':' || c === '.' || c === ',') break;
      // Останавливается на ключах, если перед ними пробел
      if ((c === '/' || c === '-') && j > 0 && (text[j - 1] === ' ' || text[j - 1] === '\t')) break;
      // Останавливается, если встретили цифру (чтобы отделить числа в конце слов)
      if (/[0-9]/.test(c) && j > i) {
        // Проверяет, не является ли это частью слова типа "file10"
        // Если перед цифрой буква, продолжает
        if (!/[a-zA-Zа-яА-ЯёЁ]/.test(text[j - 1])) break;
      }
      j++;
    }

    if (j > i) {
      tokens.push({
        type: 'word',
        text: text.slice(i, j)
      });
      i = j;
    } else {
      // Одиночный символ, который не попал в другие категории
      tokens.push({
        type: 'word',
        text: ch
      });
      i++;
    }
  }

  // Определяет, какой токен является командой (подсветка команды только для строк с prompt "isCommandLine")
  let firstWordFound = false;

  return tokens.map(tok => {
    switch (tok.type) {
      case 'ws':
        return tok.text;
      case 'punct':
        return escapeHTML(tok.text);
      case 'string':
        return `<span class="term-string">${escapeHTML(tok.text)}</span>`;
      case 'op':
        return `<span class="term-op">${escapeHTML(tok.text)}</span>`;
      case 'switch':
        return `<span class="term-switch">${escapeHTML(tok.text)}</span>`;
      case 'number':
        return `<span class="term-number">${escapeHTML(tok.text)}</span>`;
      case 'word':
        const t = tok.text;

        // Проверяет, похоже ли на путь
        if (/^[a-zA-Z]:\\/.test(t) || /^\\\\/.test(t)) {
          firstWordFound = true;
          return `<span class="term-path">${escapeHTML(t)}</span>`;
        }

        // Первое слово — команда (только в строках с prompt)
        if (!firstWordFound && isCommandLine) {
          firstWordFound = true;
          const cmdClass = shellKind === 'ps' ? 'term-ps-command' : 'term-cmd-command';
          return `<span class="${cmdClass}">${escapeHTML(t)}</span>`;
        }
        firstWordFound = true;

        // Проверяет, содержит ли слово числа в конце (например, "...10")
        const trailingNumberMatch = t.match(/^(.+?)(\d+)$/);
        if (trailingNumberMatch) {
          const textPart = trailingNumberMatch[1];
          const numPart = trailingNumberMatch[2];
          return `${escapeHTML(textPart)}<span class="term-number">${escapeHTML(numPart)}</span>`;
        }

        // Обычный текст
        return escapeHTML(t);
      default:
        return escapeHTML(tok.text);
    }
  }).join('');
}

// Открывает модальное окно с результатом выполнения
function viewTerminalOutput(clientId, dateCreation) {
  const modal = document.getElementById('terminalOutputModal');
  const textArea = document.getElementById('terminalOutputText');

  // Сбрасывает содержимое перед загрузкой
  textArea.innerHTML = "Загрузка...";
  modal.style.display = "flex";

  fetch(`/get-terminal-client-info?date_of_creation=${encodeURIComponent(dateCreation)}&client_id=${encodeURIComponent(clientId)}`, {
      method: "GET",
      credentials: "same-origin"
    })
    .then(res => res.json())
    .then(data => {
      if (data.status === "success" && data.data) {
        const desc = data.data.Description || "";
        const ans = data.data.Answer || "Unknown";

        let finalText = "";
        // Заголовок остаётся ТОЛЬКО если это ошибка (error), чтобы было понятно, что скрипт упал
        if (ans === "error") {
          finalText += `[ERROR] Ошибка выполнения:\n\n`;
        }

        finalText += desc.trim(); // Убирает пустые переносы в начале и конце

        // Применяет синтаксическую подсветку и вставляет как HTML
        textArea.innerHTML = highlightTerminalSyntax(finalText);
      } else {
        textArea.innerHTML = "Не удалось загрузить данные.";
      }
    })
    .catch(error => {
      console.error('Ошибка загрузки:', error);
      textArea.innerHTML = "Ошибка соединения с сервером: " + error.message;
    });
}

// Функция закрытия модального окна результата выполнения
function closeTerminalOutputModal() {
  const modal = document.getElementById('terminalOutputModal');
  if (modal && modal.style.display === "flex") {
    modal.style.display = 'none';
    // Очищает память
    setTimeout(() => {
      const textEl = document.getElementById('terminalOutputText');
      if (textEl) textEl.innerHTML = '';
    }, 100);
  }
}

// Копирует текст из окна вывода терминала в буфер обмена
function copyTerminalOutput() {
  const pre = document.getElementById('terminalOutputText');
  if (!pre) return;

  // Получает текст без HTML-тегов
  const textToCopy = pre.innerText || pre.textContent;

  navigator.clipboard.writeText(textToCopy)
    .then(() => {
      showPush("Текст скопирован в буфер обмена", "#4CAF50"); // Зелёный
    })
    .catch(err => {
      console.error("Ошибка копирования:", err);
      showPush("Не удалось скопировать текст", "#ff4d4d"); // Красный
    });
}

// Функция для отображения кастомного модального окна подтверждения удаления запроса
function showConfirmModal(message, onConfirm) {
  const modal = document.getElementById("confirmDeleteRequestModal");
  const msgEl = document.getElementById("confirmMessage");
  const confirmButton = document.getElementById("confirmDeleteReportButton");
  const closeButton = document.getElementById("closeConfirmDeleteRequestModal");

  msgEl.textContent = message;
  modal.style.display = "flex";

  function confirmHandler() {
    onConfirm();
    modal.style.display = "none";
    cleanup();
  }

  function closeHandler() {
    modal.style.display = "none";
    cleanup();
  }

  function cleanup() {
    confirmButton.removeEventListener("click", confirmHandler);
    closeButton.removeEventListener("click", closeHandler);
  }

  confirmButton.addEventListener("click", confirmHandler);
  closeButton.addEventListener("click", closeHandler);

  // Устанавливает фокус на кнопку "Удалить"
  confirmButton.focus();
}

const CmdAutoUpdater = (function() {
  // Приватная переменная для хранения ID таймера автообновления
  let timerId = null;

  // Приватная функция для обновления колонки "Выполнено"
  function updateClientsColumn() {
    // Если вкладка "По cmd / PowerShell" неактивна, останавливает автообновление
    if (!document.getElementById("cmdReport").classList.contains("active")) {
      stop();
      return;
    }
    const selectedDate = document.getElementById("cmdDateSelect").value;
    if (!selectedDate) return;
    fetch('/get-terminal-report', {
        method: 'GET',
        credentials: "same-origin"
      })

      .then((response) => response.json())
      .then((data) => {
        if (!data) return;
        const selectedCommand = data.find((item) => item.Date_Of_Creation === selectedDate);
        if (!selectedCommand) return;
        const clients = selectedCommand.ClientID_Command;
        Object.keys(clients).forEach((clientId) => {
          const clientData = clients[clientId];
          const row = document.querySelector(`#clientsTableBody tr[data-client-id="${clientId}"]`);
          if (!row) return;

          const doneCell = row.cells[1];
          if (!doneCell) return;

          const newSig = getCmdStatusSig(clientData);
          const oldSig = doneCell.getAttribute('data-sig') || '';

          // Ничего не меняет, если данные идентичны — тултип не моргает
          if (newSig === oldSig) return;

          // Данные изменились — обновляет ячейку и сигнатуру
          doneCell.innerHTML = buildCmdStatusHTML(clientData);
          doneCell.setAttribute('data-sig', newSig);
        });

        // Пересортировка, если активна сортировка по столбцу "Выполнено"
        const cmdSort = getReportSortState('cmd');
        if (cmdSort.field === 'done') {
          applyReportSort('cmd');
        }
      })
      .catch((error) => console.error('Ошибка обновления колонки "Выполнено":', error));
  }

  // Функция для запуска автообновления
  function start() {
    if (timerId === null) {
      timerId = setInterval(updateClientsColumn, 5000);
    }
  }

  // Функция для остановки автообновления
  function stop() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  // Публичный API модуля
  return {
    start: start,
    stop: stop,
  };
})();




// МОДАЛЬНОЕ ОКНО "О проекте"

document.addEventListener("DOMContentLoaded", function() {
  // Получает элементы один раз при загрузке
  const aboutProjectBtn = document.getElementById("aboutProject");
  const aboutModal = document.getElementById("aboutProjectModal");
  const aboutCloseBtn = document.getElementById("aboutCloseButton");
  const currentYearSpan = document.getElementById("currentYear");

  // Элементы OWASP CRS
  const elOwaspCurrent = document.getElementById("owaspCRSCurrentVersion");
  const elOwaspNew = document.getElementById("owaspCRSNewVersion");
  const btnOwaspUpdate = document.getElementById("owaspCRSUpdateBtn");
  const btnOwaspRollback = document.getElementById("owaspCRSRollbackBtn");
  const defaultOwaspRollbackTip = (btnOwaspRollback?.dataset?.tooltip);

  // Элементы FiReMQ
  const elFiCurrent = document.getElementById("firemqCurrentVersion");
  const elFiNew = document.getElementById("firemqNewVersion");
  const btnFiUpdate = document.getElementById("firemqUpdateBtn");
  const btnFiRollback = document.getElementById("firemqRollbackBtn");
  const defaultFiRollbackTip = (btnFiRollback?.dataset?.tooltip);

  // Если до перезагрузки был установлен reopenAbout — открывает модалку снова
  if (sessionStorage.getItem("reopenAbout") === "1") {
    sessionStorage.removeItem("reopenAbout");
    // Немного задержим, чтобы DOM точно успел построиться
    setTimeout(() => {
      showAboutModal();
    }, 200);
  }

  // Устанавливает текущий год
  if (currentYearSpan) {
    currentYearSpan.textContent = new Date().getFullYear();
  }

  // Обновление OWASP CRS
  // Небольшой компаратор версий вида x.y.z (числовые части); если не удаётся — считает равными
  function compareVersions(a, b) {
    if (!a || !b) return 0;
    const toNums = v => String(v).split(".").map(p => parseInt((p.match(/\d+/)?.[0]) ?? "0", 10));
    const A = toNums(a),
      B = toNums(b);
    const len = Math.max(A.length, B.length);
    for (let i = 0; i < len; i++) {
      const x = A[i] ?? 0,
        y = B[i] ?? 0;
      if (x > y) return 1;
      if (x < y) return -1;
    }
    return 0;
  }

  function setUpdateEnabled(enabled) {
    if (btnOwaspUpdate) btnOwaspUpdate.disabled = !enabled;
  }

  async function refreshOWASPCRSStatus() {
    if (!elOwaspCurrent || !elOwaspNew) return;
    elOwaspCurrent.textContent = "…";
    elOwaspNew.textContent = "…";
    setUpdateEnabled(false);

    try {
      const resp = await fetch("/check-OWASP-CRS", {
        method: "GET",
        headers: {
          "Accept": "application/json"
        },
        cache: "no-store",
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();

      const current = data?.CurrentVersion ?? "—";
      const latest = data?.NewVersion ?? "—";
      const backupVersion = data?.BackupVersion ?? null;

      elOwaspCurrent.textContent = current;
      elOwaspNew.textContent = latest;

      const canUpdate = compareVersions(latest, current) > 0;
      setUpdateEnabled(canUpdate);

      // Без PUSH, если бэкапа нет — просто дефолтный текст
      if (btnOwaspRollback) {
        if (typeof backupVersion === "string" && backupVersion.trim() !== "") {
          btnOwaspRollback.dataset.tooltip =
            `Откатывает правила к предыдущей (ранее установленной) версии ${backupVersion}? ` +
            `Это может понадобиться в случае серьёзных изменений новых правил, которые могут привести к некорректной работе FiReMQ.`;
        } else {
          btnOwaspRollback.dataset.tooltip = defaultOwaspRollbackTip;
        }
      }
    } catch (e) {
      elOwaspCurrent.textContent = "—";
      elOwaspNew.textContent = "—";
      setUpdateEnabled(false);
      if (btnOwaspRollback) btnOwaspRollback.dataset.tooltip = defaultOwaspRollbackTip;

      // PUSH только для сбоев запроса/сети/JSON, не связанных с отсутствия бэкапа
      showPush(`Не удалось проверить OWASP CRS: ${e.message}`, "#ff4d4d");
    }
  }

  async function handleUpdateOWASP() {
    if (!btnOwaspUpdate || !btnOwaspRollback) return;
    btnOwaspUpdate.disabled = true;
    btnOwaspRollback.disabled = true;
    try {
      const resp = await apiPostJson("/update-OWASP-CRS", {});

      // Сначала пробует прочитать как текст
      const text = await resp.text();
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        // Если не JSON, использует текст как сообщение об ошибке
        if (!resp.ok) {
          throw new Error(text || `Ошибка HTTP ${resp.status}`);
        }
      }

      if (!resp.ok) {
        throw new Error(data?.Description || text || `Ошибка HTTP ${resp.status}`);
      }

      const answer = data?.UpdateAnswer;
      if (answer === "Успех") {
        showPush(`Правила OWASP CRS обновлены до версии ${data?.Version ?? ""}`, "#4CAF50"); // Зелёный
      } else if (answer === "Обновление не требуется") {
        showPush("Обновление не требуется.", "#ff4081"); // Розовый
      } else {
        throw new Error(data?.Description);
      }
    } catch (e) {
      showPush(e.message, "#ff4d4d"); // Красный
    } finally {
      await refreshOWASPCRSStatus();
      btnOwaspRollback.disabled = false; // Состояние кнопки "Обновить" установит refresh
    }
  }

  async function handleRollbackOWASP() {
    if (!btnOwaspUpdate || !btnOwaspRollback) return;
    btnOwaspUpdate.disabled = true;
    btnOwaspRollback.disabled = true;
    try {
      const resp = await apiPostJson("/rollback-backup-OWASP-CRS", {});

      // Сначала пробует прочитать как текст
      const text = await resp.text();
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        // Если не JSON, использует текст как сообщение об ошибке
        if (!resp.ok) {
          throw new Error(text || `Ошибка HTTP ${resp.status}`);
        }
      }

      if (!resp.ok) {
        throw new Error(data?.Description || text || `Ошибка HTTP ${resp.status}`);
      }

      if (data?.RollbackAnswer === "Успех") {
        showPush(`Откат выполнен. Текущая версия: ${data?.RollbackVersion ?? "неизвестно"}`, "#2196F3"); // Голубой
      } else if (data?.Description?.includes("Не требуется")) {
        showPush(data?.Description, "#ff4081"); // Розовый
      } else {
        throw new Error(data?.Description);
      }
    } catch (e) {
      showPush(e.message, "#ff4d4d"); // Красный
    } finally {
      await refreshOWASPCRSStatus();
      btnOwaspRollback.disabled = false;
    }
  }


  // Обновление FiReMQ
  function setFiUpdateEnabled(enabled) {
    if (btnFiUpdate) btnFiUpdate.disabled = !enabled;
  }

  async function refreshFiReMQStatus() {
    if (!elFiCurrent || !elFiNew) return;
    elFiCurrent.textContent = "…";
    elFiNew.textContent = "…";
    setFiUpdateEnabled(false);

    try {
      const resp = await fetch("/check-FiReMQ", {
        method: "GET",
        headers: {
          "Accept": "application/json"
        },
        cache: "no-store",
      });
      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        // Если сервер всё же прислал JSON с текущей версией — покажет её
        if (data && data.CurrentVersion) {
          elFiCurrent.textContent = data.CurrentVersion;
          elFiNew.textContent = "—";
        }
        const errMsg = data?.error || data?.Description || `HTTP ${resp.status}`;
        throw new Error(errMsg);
      }

      // Служебный заголовок от сервера "X-FiReMQ-Repo-State", сообщает состояние релиза в репозитории относительно текущей версии:
      //   ok    — релиз равен текущей или новее
      //   older — релиз в репозитории старее
      //   none  — релизов или подходящих ассетов нет вовсе
      const repoState = resp.headers.get("X-FiReMQ-Repo-State");

      const current = data?.CurrentVersion ?? "—";
      const latest = data?.NewVersion ?? null;
      const backup = data?.BackupVersion ?? null;

      elFiCurrent.textContent = current;

      if (latest && String(latest).trim()) {
        // Пришла равная или более новая версия
        elFiNew.textContent = latest;

        // Преобразование "дд.мм.гг" в "гг.мм.дд" для корректного сравнения
        const toSortable = (v) => {
          const parts = String(v).split('.');
          // Если это дата из 3 частей, меняет порядок на Год.Месяц.День
          if (parts.length === 3) {
            return `${parts[2]}.${parts[1]}.${parts[0]}`;
          }
          return v;
        };

        // Сравнение нормализованных версий
        setFiUpdateEnabled(compareVersions(toSortable(latest), toSortable(current)) > 0);

      } else {
        // Нет новой версии для показа (старее или релизов нет)
        elFiNew.textContent = "—";
        setFiUpdateEnabled(false);

        // Розовый PUSH — только когда репозиторий старее
        if (repoState === "older") {
          showPush(`В репозитории доступна более старая версия, чем установлена (${current}).`, "#ff4081"); // Розовый
        }
      }

      // Динамический tooltip с версией из бэкапа (если есть); иначе — дефолт
      if (btnFiRollback) {
        if (backup && String(backup).trim()) {
          btnFiRollback.dataset.tooltip =
            `Откатывает сервер FiReMQ к предыдущей (ранее установленной) версии ${backup}? ` +
            `Это может понадобиться в случае, если после обновления FiReMQ возникли проблемы.`;
        } else {
          btnFiRollback.dataset.tooltip = defaultFiRollbackTip;
        }
      }
    } catch (e) {
      elFiCurrent.textContent = "—";
      elFiNew.textContent = "—";
      setFiUpdateEnabled(false);
      if (btnFiRollback) btnFiRollback.dataset.tooltip = defaultFiRollbackTip;

      // Ошибка запроса/сети — показывает PUSH
      showPush(`Не удалось проверить FiReMQ: ${e.message}`, "#ff4d4d"); // Красный
    }
  }

  async function handleUpdateFiReMQ() {
    if (!btnFiUpdate || !btnFiRollback) return;
    btnFiUpdate.disabled = true;
    btnFiRollback.disabled = true;

    // Флаг для предотвращения PUSH о старой версии в репозитории при ошибке прав
    let skipRefreshPush = false;

    try {
      const resp = await apiPostJson("/update-FiReMQ", {});

      // Сначала пробует прочитать как текст
      const text = await resp.text();
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        // Если не JSON, использует текст как сообщение об ошибке
        if (!resp.ok) {
          throw new Error(text || `Ошибка HTTP ${resp.status}`);
        }
      }

      if (resp.ok) {
        // Успех: сервер запланирует shutdown через ~1 сек
        const targetVer = data?.latest || data?.Version || elFiNew.textContent || "";
        showPush(`FiReMQ обновляется до версии ${targetVer}. Сервер перезапустится автоматически.`, "#4CAF50"); // Зелёный

        // <-- Новое: автоперезагрузка страницы через 5,5 сек и повтор открытия About
        setTimeout(() => {
          sessionStorage.setItem("reopenAbout", "1");
          location.reload();
        }, 5500);
      } else if (data?.Description?.toLowerCase().includes("обновление не требуется")) {
        showPush("Обновление не требуется.", "#ff4081"); // Розовый
      } else {
        skipRefreshPush = true;
        throw new Error(data?.Description || text || "Неизвестная ошибка");
      }
    } catch (e) {
      showPush(e.message, "#ff4d4d"); // Красный
    } finally {
      // Обновляет статус без показа PUSH о старой версии при ошибке прав
      if (!skipRefreshPush) {
        try {
          await refreshFiReMQStatus();
        } catch {}
      } else {
        // Только обновляет UI без PUSH
        try {
          const resp = await fetch("/check-FiReMQ", {
            method: "GET",
            headers: {
              "Accept": "application/json"
            },
            cache: "no-store",
          });
          if (resp.ok) {
            const data = await resp.json();
            if (elFiCurrent) elFiCurrent.textContent = data?.CurrentVersion ?? "—";
            if (elFiNew) elFiNew.textContent = data?.NewVersion ?? "—";
          }
        } catch {}
      }
      btnFiRollback.disabled = false; // Состояние "Обновить" установит refresh
    }
  }

  async function handleRollbackFiReMQ() {
    if (!btnFiUpdate || !btnFiRollback) return;
    btnFiUpdate.disabled = true;
    btnFiRollback.disabled = true;

    // Флаг для предотвращения PUSH о старой версии в репозитории при ошибке прав
    let skipRefreshPush = false;

    try {
      const resp = await apiPostJson("/rollback-backup-FiReMQ", {});

      // Сначала пробует прочитать как текст
      const text = await resp.text();
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        // Если не JSON, использует текст как сообщение об ошибке
        if (!resp.ok) {
          skipRefreshPush = true;
          throw new Error(text || `Ошибка HTTP ${resp.status}`);
        }
      }

      if (!resp.ok) {
        skipRefreshPush = true;
        throw new Error(data?.Description || text || `Ошибка HTTP ${resp.status}`);
      }

      if (data?.ok === true || (data?.RollbackAnswer === "Успех")) {
        // После ответа сервер завершится и ServerUpdater восстановит предыдущий релиз
        showPush(data?.message, "#2196F3"); // Голубой

        // <-- Новое: автоперезагрузка страницы через 5,5 сек
        setTimeout(() => {
          sessionStorage.setItem("reopenAbout", "1");
          location.reload();
        }, 5500);
      } else if (data?.RollbackAnswer === "Не требуется") {
        // Просто информирует пользователя
        showPush(data?.message, "#ff4081"); // Розовый
      } else {
        throw new Error(data?.Description);
      }
    } catch (e) {
      showPush(e.message, "#ff4d4d"); // Красный
    } finally {
      // Обновляет статус без показа PUSH о старой версии при ошибке прав
      if (!skipRefreshPush) {
        try {
          await refreshFiReMQStatus();
        } catch {}
      } else {
        // Только обновляет UI без PUSH
        try {
          const resp = await fetch("/check-FiReMQ", {
            method: "GET",
            headers: {
              "Accept": "application/json"
            },
            cache: "no-store",
          });
          if (resp.ok) {
            const data = await resp.json();
            if (elFiCurrent) elFiCurrent.textContent = data?.CurrentVersion ?? "—";
            if (elFiNew) elFiNew.textContent = data?.NewVersion ?? "—";
          }
        } catch {}
      }
      btnFiRollback.disabled = false; // Состояние "Обновить" установит refresh
    }
  }

  // Функция показа модального окна
  function showAboutModal() {
    aboutModal.style.display = "flex";
    aboutCloseBtn.focus(); // Устанавливает фокус на кнопку "Закрыть"
    // При открытии сразу проверяет версии OWASP CRS
    refreshOWASPCRSStatus();
    refreshFiReMQStatus();
  }

  // Подписки на клики по кнопкам FiReMQ
  if (btnFiUpdate) {
    btnFiUpdate.addEventListener("click", handleUpdateFiReMQ);
  }
  if (btnFiRollback) {
    btnFiRollback.addEventListener("click", handleRollbackFiReMQ);
  }

  // Делает функцию закрытия доступной глобально
  window.closeAboutModal = function() {
    aboutModal.style.display = "none";
  };

  // Обработчики событий
  if (aboutProjectBtn) {
    aboutProjectBtn.addEventListener("click", showAboutModal);
  }
  if (aboutCloseBtn) {
    // Закрытие через клик по кнопке
    aboutCloseBtn.addEventListener("click", closeAboutModal);
    // Закрытие по нажатию Enter
    aboutCloseBtn.addEventListener("keydown", function(event) {
      if (event.key === "Enter") {
        closeAboutModal();
      }
    });
  }

  if (btnOwaspUpdate) {
    btnOwaspUpdate.addEventListener("click", handleUpdateOWASP);
  }
  if (btnOwaspRollback) {
    btnOwaspRollback.addEventListener("click", handleRollbackOWASP);
  }
});




// МОДАЛЬНОЕ ОКНО "Полное удаление FiReAgent"

// Вспомогательный нормализатор статусов
function isSuccessStatus(status) {
  const s = (status || "").toLowerCase();
  return s === "успех" || s === "ok" || s === "success";
}

// Рендер чипа клиента
function createClientChip(id, {
  pending = false,
  removable = false,
  onRemove = null,
  removeTitle = null
} = {}) {
  const chip = document.createElement("span");
  chip.className = "client-id-chip" + (pending ? " pending" : "");
  chip.setAttribute("data-id", id);

  const text = document.createElement("span");
  text.textContent = id;
  chip.appendChild(text);

  if (removable && typeof onRemove === "function") {
    const btn = document.createElement("button");
    btn.className = "chip-remove";
    btn.type = "button";
    const title = removeTitle || (pending ? "Отменить удаление" : "Убрать из отправки");
    btn.title = title;
    btn.setAttribute("aria-label", `${title}: ${id}`);
    btn.textContent = "×";
    btn.addEventListener("click", () => onRemove(id, btn, chip));
    chip.appendChild(btn);
  }

  return chip;
}

// Загрузка и отрисовка оффлайн-очереди
async function loadPendingUninstallList() {
  const pendingList = document.getElementById("pendingUninstallList");
  if (!pendingList) return;

  // Плейсхолдер загрузки
  pendingList.innerHTML = '<div class="list-empty">Загрузка...</div>';

  try {
    const resp = await fetch("/uninstall-pending", {
      method: "GET",
      credentials: "same-origin"
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const ids = await resp.json();

    pendingList.innerHTML = "";

    if (!Array.isArray(ids) || ids.length === 0) {
      pendingList.innerHTML = '<div class="list-empty">Пусто...</div>';
      return;
    }

    ids.forEach((id) => {
      const chip = createClientChip(id, {
        pending: true,
        removable: true,
        onRemove: cancelPendingUninstall,
      });
      pendingList.appendChild(chip);
    });
  } catch (err) {
    pendingList.innerHTML = `<div class="list-empty">Ошибка загрузки: ${err.message}</div>`;
  }
}

// Функция отмены удаления FiReAgent у офлайн клиента
async function cancelPendingUninstall(clientId, btnEl, chipEl) {
  try {
    btnEl.disabled = true;

    const resp = await apiPostJson("/uninstall-cancel", {
      client_id: clientId
    });
    const contentType = resp.headers.get("content-type") || "";
    let ok = resp.ok;
    let message = "";

    if (contentType.includes("application/json")) {
      const data = await resp.json();
      message = (data.message || "").trim();
      ok = ok && isSuccessStatus(data.status);
    } else {
      message = (await resp.text()).trim();
    }

    if (!message) message = ok ? "Удаление отменено" : `Ошибка ${resp.status}`;

    if (ok && chipEl && chipEl.parentNode) {
      chipEl.parentNode.removeChild(chipEl);
      const pendingList = document.getElementById("pendingUninstallList");
      if (pendingList && pendingList.children.length === 0) {
        pendingList.innerHTML = '<div class="list-empty">Пусто...</div>';
      }
    }

    // Цвет PUSH: голубой при успешной отмене, красный при ошибке
    if (typeof showPush === "function") {
      showPush(message, ok ? "#2196F3" : "#ff4d4d"); // Голубой при успехе; Красный при ошибке
    }
  } catch (err) {
    if (typeof showPush === "function") {
      showPush(`Ошибка: ${err.message}`, "#ff4d4d"); // Красный
    }
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

// Удаление ID из нижнего списка + снятие галочки
function removeSelectedFromUninstallList(clientId, _btnEl, chipEl) {
  // Удаляет чип из модалки
  if (chipEl && chipEl.parentNode) {
    chipEl.parentNode.removeChild(chipEl);
  }

  // Снимает чекбокс в DOM (если есть)
  const key = `checkbox_${clientId}`;
  const checkbox = document.getElementById(key);
  if (checkbox) checkbox.checked = false;

  // Обновляет состояние чекбоксов
  try {
    if (typeof checkboxStates !== "undefined") {
      delete checkboxStates[key];
      sessionStorage.setItem("checkboxStates", JSON.stringify(checkboxStates));
    } else {
      const saved = JSON.parse(sessionStorage.getItem("checkboxStates") || "{}");
      delete saved[key];
      sessionStorage.setItem("checkboxStates", JSON.stringify(saved));
    }
  } catch (e) {
    // ignore
  }

  // Обновим кнопки действий
  if (typeof updateClientActionButtons === "function") {
    updateClientActionButtons();
  }

  // Если ничего не выбрано — блокирует "Удалить"
  const btn = document.getElementById("confirmUninstallButton");
  if (btn) {
    const state = (typeof checkboxStates !== "undefined") ?
      checkboxStates :
      (JSON.parse(sessionStorage.getItem("checkboxStates") || "{}"));
    const anyChecked = Object.keys(state).some((k) => state[k] === true);
    if (!anyChecked) btn.disabled = true;
  }
}

// Показ модального окна удаления FiReAgent
async function showUninstallFiReAgentModal() {
  // Берём состояние чекбоксов из глобальной переменной, либо из sessionStorage
  const state = (typeof checkboxStates !== "undefined") ?
    checkboxStates :
    (JSON.parse(sessionStorage.getItem("checkboxStates")) || {});

  const checkedClients = Object.keys(state)
    .filter((key) => state[key] === true)
    .map((key) => key.replace("checkbox_", ""));

  if (checkedClients.length === 0) {
    showPush("Нет выбранных клиентов для отправки команды удаления FiReAgent.", "#ff4d4d"); // Красный
    return;
  }

  const modal = document.getElementById("uninstallFiReAgentModal");
  const listBox = document.getElementById("uninstallClientsList");
  const pendingList = document.getElementById("pendingUninstallList");
  const input = document.getElementById("uninstallConfirmationInput");
  const btn = document.getElementById("confirmUninstallButton");

  // Сброс состояния
  input.value = "";
  btn.disabled = true;
  listBox.innerHTML = "";
  if (pendingList) {
    pendingList.innerHTML = '<div class="list-empty">Загрузка...</div>';
  }

  // Заполняет чипы текущего выбора
  checkedClients.forEach((id) => {
    const chip = createClientChip(id, {
      pending: false,
      removable: true,
      onRemove: removeSelectedFromUninstallList,
      removeTitle: "Убрать из отправки",
    });
    listBox.appendChild(chip);
  });

  // Открывает модалку
  modal.style.display = "flex";
  setTimeout(() => input.focus(), 50);

  // Подгружает оффлайн-очередь
  loadPendingUninstallList();
}

// Закрытие модального окна удаления FiReAgent
function closeUninstallFiReAgentModal() {
  const modal = document.getElementById("uninstallFiReAgentModal");
  if (modal) modal.style.display = "none";
}

// Активация кнопки по фразе "Удаляем!"
document.getElementById("uninstallConfirmationInput")?.addEventListener("input", function(e) {
  const btn = document.getElementById("confirmUninstallButton");
  const val = e.target.value.trim().toLowerCase();
  btn.disabled = val !== "удаляем!";
});

// Подтверждение и отправка запроса на удаление FiReAgent
async function confirmUninstallFiReAgent() {
  const checkedClients = Object.keys(checkboxStates)
    .filter((key) => checkboxStates[key] === true)
    .map((key) => key.replace("checkbox_", ""));

  if (checkedClients.length === 0) {
    showPush("Нет выбранных клиентов для отправки команды удаления FiReAgent.", "#ff4d4d"); // Красный
    return;
  }

  try {
    const response = await apiPostJson("/uninstall-fireagent", checkedClients);
    const contentType = response.headers.get("content-type") || "";
    let message = "";
    let category = "unknown";

    if (contentType.includes("application/json")) {
      const data = await response.json();
      message = (data.message || "").trim();
      category = statusCategory(data.status);
    } else {
      message = (await response.text()).trim();
    }

    if (!response.ok) {
      category = "error";
    }

    if (!message) {
      message = category === "error" ? `Ошибка ${response.status}` : "Готово";
    }

    // Цвет PUSH: зелёный — успех, розовый — предупреждение, красный — ошибка
    let pushColor = "#4CAF50"; // Зелёный
    if (category === "warning") pushColor = "#ff4081"; // Розовый
    if (category === "error") pushColor = "#ff4d4d"; // Красный

    // При ошибке прав доступа (403) не закрывает модальное окно
    if (response.status === 403) {
      showPush(message, pushColor);
      return;
    }

    // Чистим состояния чекбоксов для success и warning
    if (category !== "error") {
      checkedClients.forEach((clientId) => {
        const key = `checkbox_${clientId}`;
        delete checkboxStates[key];
        sessionStorage.removeItem(key);
      });
      sessionStorage.setItem("checkboxStates", JSON.stringify(checkboxStates));
    }

    sessionStorage.setItem("pushMessage", message);
    sessionStorage.setItem("pushColor", pushColor);

    closeUninstallFiReAgentModal();
    location.reload();

  } catch (err) {
    // При сетевых ошибках показывает PUSH, но не закрывает модальное окно
    showPush(`Ошибка: ${err.message}`, "#ff4d4d"); // Красный
  }
}

// Категории статуса
function statusCategory(status) {
  const s = (status || "").toLowerCase();
  if (["успех", "ok", "success"].includes(s)) return "success";
  if (["предупреждение", "warning"].includes(s)) return "warning";
  if (["ошибка", "error", "fail", "failed"].includes(s)) return "error";
  return "unknown";
}

// Привязки к элементам модального окна удаления FiReAgent
document.getElementById("closeUninstallFiReAgentModal")?.addEventListener("click", closeUninstallFiReAgentModal);
document.getElementById("confirmUninstallButton")?.addEventListener("click", confirmUninstallFiReAgent);

// Enter внутри модального окна — выполнить, если подтверждение корректно
document.getElementById("uninstallFiReAgentModal")?.addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    const input = document.getElementById("uninstallConfirmationInput");
    if (input.value.trim().toLowerCase() === "удаляем!") {
      document.getElementById("confirmUninstallButton").click();
    }
  }
});




/* МОДАЛЬНОЕ ОКНО "Статистика сервера" */

document.addEventListener("DOMContentLoaded", function() {
  const ssModal = document.getElementById("serverStatsModal");
  const ssBody = document.getElementById("serverStatsBody");
  const ssCloseBtn = document.getElementById("closeServerStatsModal");
  const ssOpenBtn = document.getElementById("servStatic");
  let ssTimer = null;
  let ssFirstLoad = true; // Флаг первой загрузки (для полного рендеринга структуры)

  // Открытие модального окна
  if (ssOpenBtn) {
    ssOpenBtn.addEventListener("click", function() {
      ssModal.style.display = "flex";
      ssBody.innerHTML = '<div class="ss-loading">Загрузка данных...</div>';
      ssFirstLoad = true;
      ssLoadData();
      ssTimer = setInterval(ssLoadData, 3000);
    });
  }

  // Закрытие модального окна
  window.closeServerStatsModal = function() {
    ssModal.style.display = "none";
    if (ssTimer) {
      clearInterval(ssTimer);
      ssTimer = null;
    }
  };

  if (ssCloseBtn) {
    ssCloseBtn.addEventListener("click", closeServerStatsModal);
  }

  // Загрузка данных с сервера
  async function ssLoadData() {
    try {
      const resp = await apiPostJson("/get-linux-info", {});
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const data = await resp.json();

      if (ssFirstLoad) {
        ssRenderFull(data);
        ssFirstLoad = false;
      } else {
        ssUpdateValues(data);
      }
    } catch (e) {
      if (ssFirstLoad) {
        ssBody.innerHTML = '<div class="ss-error">Ошибка загрузки: ' + ssEsc(e.message) + '</div>';
      }
    }
  }

  // Полный рендеринг (первый запуск)

  function ssRenderFull(data) {
    if (!data.available) {
      ssBody.innerHTML = '<div class="ss-unavailable">' + ssEsc(data.message || "Недоступно") + '</div>';
      return;
    }

    var h = "";

    // [СЕРВЕР]
    if (data.server) {
      var s = data.server;
      h += '<div class="ss-section">';
      h += ssHeader("СЕРВЕР");
      h += '<div class="ss-grid">';
      if (s.os) h += ssRow("Дистрибутив", s.os, "ss-srv-dist");
      if (s.kernel) h += ssRow("Ядро", s.kernel, "ss-srv-kernel");
      if (s.hardware) h += ssRow("Модель сервера", s.hardware, "ss-srv-hw");
      if (s.cpu) h += ssRow("CPU", s.cpu, "ss-srv-cpu");
      if (s.total_ram) h += ssRow("Память", s.total_ram, "ss-srv-ram");
      if (s.server_time) h += ssRow("Серверное время", s.server_time, "ss-srv-time");
      if (s.uptime) h += ssRow("Время работы", s.uptime, "ss-srv-uptime");
      h += '</div></div>';
    }

    // [ТЕМПЕРАТУРА]
    if (data.temperature && data.temperature.length) {
      h += '<div class="ss-section">';
      h += ssHeader("ТЕМПЕРАТУРА");
      h += '<div class="ss-grid" id="ss-temp-grid">';
      data.temperature.forEach(function(t, i) {
        h += '<span class="ss-label">' + ssEsc(t.label) + ':</span>';
        h += '<span class="ss-value ' + ssTempClass(t.temperature) + '" id="ss-temp-' + i + '">' + ssEsc(t.temperature) + '</span>';
      });
      h += '</div></div>';
    }

    //[НАГРУЗКА]
    if (data.load) {
      var l = data.load;
      h += '<div class="ss-section">';
      h += ssHeader("НАГРУЗКА");
      if (l.load_1min) h += '<div class="ss-load-line"><span class="ss-label">За последнюю минуту: </span><span id="ss-load1">' + ssEsc(l.load_1min) + '</span></div>';
      if (l.load_5min) h += '<div class="ss-load-line"><span class="ss-label">За последние 5 минут: </span><span id="ss-load5">' + ssEsc(l.load_5min) + '</span></div>';
      if (l.load_15min) h += '<div class="ss-load-line"><span class="ss-label">За последние 15 минут: </span><span id="ss-load15">' + ssEsc(l.load_15min) + '</span></div>';
      if (l.cpu_status1 || l.cpu_status5 || l.cpu_status15) {
        h += '<div class="ss-load-divider"></div>';
        if (l.cpu_status1) h += ssStatusLine("Кратковременная за 1 минуту", l.cpu_status1, "ss-cpust1");
        if (l.cpu_status5) h += ssStatusLine("Среднесрочная за 5 минут", l.cpu_status5, "ss-cpust5");
        if (l.cpu_status15) h += ssStatusLine("Долговременная за 15 минут", l.cpu_status15, "ss-cpust15");
      }
      h += '</div>';
    }

    // [ПАМЯТЬ]
    if (data.memory) {
      var m = data.memory;
      h += '<div class="ss-section">';
      h += ssHeader("ПАМЯТЬ");
      h += ssMemBar("RAM", m.ram_total, m.ram_used, m.ram_free, "ss-mem-ram");
      h += ssMemBar("SWAP", m.swap_total, m.swap_used, m.swap_free, "ss-mem-swap");
      h += '</div>';
    }

    // [ДИСКИ]
    if (data.disks && data.disks.length) {
      h += '<div class="ss-section">';
      h += ssHeader("ДИСКИ");
      data.disks.forEach(function(d, i) {
        h += ssDiskCard(d, i);
      });
      h += '</div>';
    }

    // [СЕТЬ]
    if (data.network) {
      var n = data.network;
      h += '<div class="ss-section">';
      h += ssHeader("СЕТЬ");
      h += '<div class="ss-grid">';
      if (n.hostname) h += ssRow("Хост", n.hostname, "ss-net-host");
      if (n.gateway) h += ssRow("Шлюз", n.gateway, "ss-net-gw");
      if (n.dns && n.dns.length) h += ssRow("DNS", n.dns.join(", "), "ss-net-dns");
      h += '</div>';
      if (n.interfaces && n.interfaces.length) {
        n.interfaces.forEach(function(iface, i) {
          h += ssIfaceCard(iface, i);
        });
      }
      h += '</div>';
    }

    // [FiReMQ]
    if (data.firemq) {
      var f = data.firemq;
      h += '<div class="ss-section">';
      h += ssHeader("FiReMQ");

      // Процесс
      if (f.process_FiReMQ) {
        var p = f.process_FiReMQ;
        h += '<div class="ss-subsection-title">Процесс</div>';
        h += '<div class="ss-grid">';
        if (p.pid !== undefined) h += ssRow("PID", p.pid, "ss-proc-pid");
        if (p.owner) h += ssRow("Владелец", p.owner, "ss-proc-owner");
        if (p.group) h += ssRow("Группа", p.group, "ss-proc-group");
        if (p.memory) h += ssRow("Память", p.memory, "ss-proc-mem");
        if (p.cpu) h += ssRow("CPU", p.cpu, "ss-proc-cpu");
        if (p.priority) h += ssRow("Приоритет", p.priority, "ss-proc-prio");
        if (p.uptime) h += ssRow("Время работы", p.uptime, "ss-proc-uptime");
        h += '</div>';
      }

      // Каталоги
      if (f.directories && f.directories.length) {
        h += '<div class="ss-subsection-title">Каталоги</div>';
        h += '<table class="ss-dir-table">';
        h += '<tr><th>Название</th><th>Размер</th><th>Путь</th></tr>';
        f.directories.forEach(function(d, i) {
          h += '<tr>';
          h += '<td>' + ssEsc(d.name) + '</td>';
          h += '<td id="ss-dir-size-' + i + '">' + ssEsc(d.size) + '</td>';
          h += '<td class="ss-path">' + ssEsc(d.path) + '</td>';
          h += '</tr>';
        });
        h += '</table>';
      }

      h += '</div>';
    }

    ssBody.innerHTML = h;

    // Устанавливает ширину прогресс-баров через JS
    ssApplyProgressBars(data);
  }

  //очечное обновление значений (последующие запросы)
  function ssUpdateValues(data) {
    if (!data.available) return;

    // Сервер
    if (data.server) {
      ssSetText("ss-srv-time", data.server.server_time);
      ssSetText("ss-srv-uptime", data.server.uptime);
    }

    // Температура
    if (data.temperature) {
      data.temperature.forEach(function(t, i) {
        var el = document.getElementById("ss-temp-" + i);
        if (el) {
          el.textContent = t.temperature;
          ssSetClass(el, ssTempClass(t.temperature), ["ss-temp-ok", "ss-temp-warm", "ss-temp-hot", "ss-temp-crit"]);
        }
      });
    }

    // Нагрузка
    if (data.load) {
      ssSetText("ss-load1", data.load.load_1min);
      ssSetText("ss-load5", data.load.load_5min);
      ssSetText("ss-load15", data.load.load_15min);
      ssSetStatusClass("ss-cpust1", data.load.cpu_status1);
      ssSetStatusClass("ss-cpust5", data.load.cpu_status5);
      ssSetStatusClass("ss-cpust15", data.load.cpu_status15);
    }

    // Память
    if (data.memory) {
      ssUpdateMemValues("ss-mem-ram", data.memory.ram_total, data.memory.ram_used, data.memory.ram_free);
      ssUpdateMemValues("ss-mem-swap", data.memory.swap_total, data.memory.swap_used, data.memory.swap_free);
    }

    // Диски
    if (data.disks) {
      data.disks.forEach(function(d, i) {
        ssSetText("ss-disk-avail-" + i, d.available);
        var usedEl = document.getElementById("ss-disk-used-" + i);
        if (usedEl) usedEl.textContent = d.used_percent + " (" + d.used + ")";
        ssUpdateProgress("ss-disk-prog-" + i, ssParsePercent(d.used_percent));
      });
    }

    // Сеть - DNS
    if (data.network && data.network.dns) {
      ssSetText("ss-net-dns", data.network.dns.join(", "));
    }

    // Сеть - интерфейсы
    if (data.network && data.network.interfaces) {
      data.network.interfaces.forEach(function(iface, i) {
        var statusEl = document.getElementById("ss-iface-status-" + i);
        if (statusEl) {
          var dotEl = statusEl.querySelector(".ss-dot");
          if (dotEl) {
            ssSetClass(dotEl, iface.status === "Включён" ? "ss-dot-up" : "ss-dot-down", ["ss-dot-up", "ss-dot-down"]);
          }
          // Обновляет текст статуса (без пересоздания точки)
          var textNode = statusEl.lastChild;
          if (textNode && textNode.nodeType === 3) {
            textNode.textContent = iface.status;
          }
        }
        ssSetText("ss-iface-speed-" + i, iface.speed + " (Дуплекс: " + iface.duplex + ")");
        if (iface.ipv4) ssSetText("ss-iface-ipv4-" + i, iface.ipv4);
        if (iface.ipv6) ssSetText("ss-iface-ipv6-" + i, iface.ipv6);
      });
    }

    // FiReMQ процесс
    if (data.firemq && data.firemq.process_FiReMQ) {
      var p = data.firemq.process_FiReMQ;
      ssSetText("ss-proc-mem", p.memory);
      ssSetText("ss-proc-cpu", p.cpu);
      ssSetText("ss-proc-uptime", p.uptime);
    }

    // FiReMQ каталоги (обновляет только размеры)
    if (data.firemq && data.firemq.directories) {
      data.firemq.directories.forEach(function(d, i) {
        ssSetText("ss-dir-size-" + i, d.size);
      });
    }
  }

  // Устанавливает ширину и класс цвета всех прогресс-баров после вставки HTML в DOM
  function ssApplyProgressBars(data) {
    // Память
    if (data.memory) {
      ssUpdateProgress("ss-mem-ram-prog", ssCalcMemPct(data.memory.ram_total, data.memory.ram_used));
      ssUpdateProgress("ss-mem-swap-prog", ssCalcMemPct(data.memory.swap_total, data.memory.swap_used));
    }

    // Диски
    if (data.disks) {
      data.disks.forEach(function(d, i) {
        ssUpdateProgress("ss-disk-prog-" + i, ssParsePercent(d.used_percent));
      });
    }
  }

  // Вычисляет процент использования памяти
  function ssCalcMemPct(total, used) {
    var totalB = ssParseSize(total);
    var usedB = ssParseSize(used);
    return totalB > 0 ? (usedB / totalB * 100) : 0;
  }

  // Вспомогательные функции обновления DOM:

  // Устанавливает текст элемента по id
  function ssSetText(id, text) {
    var el = document.getElementById(id);
    if (el && text !== undefined) el.textContent = text;
  }

  // Устанавливает CSS-класс, убирая предыдущие из списка
  function ssSetClass(el, newClass, allClasses) {
    allClasses.forEach(function(c) {
      el.classList.remove(c);
    });
    el.classList.add(newClass);
  }

  // Обновляет строку статуса нагрузки (текст + класс цвета)
  function ssSetStatusClass(id, status) {
    var el = document.getElementById(id);
    if (el && status) {
      el.textContent = status;
      ssSetClass(el, ssLoadClass(status), ["ss-load-ok", "ss-load-norm", "ss-load-high", "ss-load-crit"]);
    }
  }

  // Обновляет только значения памяти (без перерисовки статических слов)
  function ssUpdateMemValues(id, total, used, free) {
    ssSetText(id + "-total", total);
    ssSetText(id + "-used", used);
    ssSetText(id + "-free", free);

    var totalB = ssParseSize(total);
    var usedB = ssParseSize(used);
    var pct = totalB > 0 ? (usedB / totalB * 100) : 0;
    ssUpdateProgress(id + "-prog", pct);
  }

  // Обновляет прогресс-бар (ширину и класс цвета)
  function ssUpdateProgress(id, pct) {
    var fill = document.getElementById(id);
    if (fill) {
      fill.style.width = pct.toFixed(1) + "%";
      ssSetClass(fill, ssProgClass(pct), ["ss-prog-ok", "ss-prog-warn", "ss-prog-high", "ss-prog-crit"]);
    }
  }

  // Вспомогательные функции рендеринга:

  // Экранирование HTML
  function ssEsc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Заголовок секции
  function ssHeader(title) {
    return '<div class="ss-section-title">' + ssEsc(title) + '</div>';
  }

  // Строка ключ-значение с id для обновления
  function ssRow(label, value, id) {
    var idAttr = id ? ' id="' + id + '"' : '';
    return '<span class="ss-label">' + ssEsc(label) + ':</span><span class="ss-value"' + idAttr + '>' + ssEsc(value) + '</span>';
  }

  // Строка статуса нагрузки с id и CSS-классом цвета
  function ssStatusLine(prefix, status, id) {
    var cls = ssLoadClass(status);
    return '<div class="ss-status-line"><span class="ss-status-prefix">' + ssEsc(prefix) + ': </span><span id="' + id + '" class="' + cls + '">' + ssEsc(status) + '</span></div>';
  }

  // Блок памяти с отдельными id для значений (статические слова не обновляются)
  function ssMemBar(name, total, used, free, id) {
    var h = '<div class="ss-mem-block">';
    h += '<div class="ss-mem-header">';
    h += '<strong>' + ssEsc(name) + '</strong>: ';
    h += 'Всего: <span id="' + id + '-total">' + ssEsc(total) + '</span>';
    h += ' / Использовано: <span id="' + id + '-used">' + ssEsc(used) + '</span>';
    h += ' / Свободно: <span id="' + id + '-free">' + ssEsc(free) + '</span>';
    h += '</div>';
    h += '<div class="ss-progress"><div class="ss-progress-fill" id="' + id + '-prog"></div></div>';
    h += '</div>';
    return h;
  }

  // Карточка диска с прогресс-баром
  function ssDiskCard(d, index) {
    var h = '<div class="ss-card">';
    h += '<div class="ss-card-title">' + ssEsc(d.device) + '</div>';
    h += '<div class="ss-grid">';
    h += ssRow("Точка монтирования", d.mount_point);
    h += ssRow("Файловая система", d.fs_type);
    h += ssRow("Размер", d.total);
    h += ssRow("Доступно", d.available, "ss-disk-avail-" + index);
    h += '<span class="ss-label">Используется:</span><span class="ss-value" id="ss-disk-used-' + index + '">' + ssEsc(d.used_percent) + ' (' + ssEsc(d.used) + ')</span>';
    h += '</div>';
    h += '<div class="ss-progress"><div class="ss-progress-fill" id="ss-disk-prog-' + index + '"></div></div>';
    h += '</div>';
    return h;
  }

  // Карточка сетевого интерфейса
  function ssIfaceCard(iface, index) {
    var dotCls = iface.status === "Включён" ? "ss-dot-up" : "ss-dot-down";

    var h = '<div class="ss-card">';
    h += '<div class="ss-card-title">' + ssEsc(iface.name) + '</div>';
    h += '<div class="ss-grid">';
    h += '<span class="ss-label">Статус:</span>';
    h += '<span class="ss-value" id="ss-iface-status-' + index + '"><span class="ss-dot ' + dotCls + '"></span>' + ssEsc(iface.status) + '</span>';
    h += '<span class="ss-label">Скорость:</span>';
    h += '<span class="ss-value" id="ss-iface-speed-' + index + '">' + ssEsc(iface.speed) + ' (Дуплекс: ' + ssEsc(iface.duplex) + ')</span>';
    if (iface.mac) h += ssRow("MAC", iface.mac, "ss-iface-mac-" + index);
    if (iface.ipv4) h += ssRow("IPv4", iface.ipv4, "ss-iface-ipv4-" + index);
    if (iface.ipv6) h += ssRow("IPv6", iface.ipv6, "ss-iface-ipv6-" + index);
    h += '</div></div>';
    return h;
  }

  // Вспомогательные функции расчёта:

  // Парсинг размера из строки "5.70 ГБ" → байты
  function ssParseSize(s) {
    var m = String(s).match(/([\d.]+)\s*(Б|КБ|МБ|ГБ|ТБ)/);
    if (!m) return 0;
    var num = parseFloat(m[1]);
    var mul = {
      "Б": 1,
      "КБ": 1024,
      "МБ": 1048576,
      "ГБ": 1073741824,
      "ТБ": 1099511627776
    };
    return num * (mul[m[2]] || 1);
  }

  // Парсинг процента из строки "5.0%"
  function ssParsePercent(s) {
    var m = String(s).match(/([\d.]+)/);
    return m ? parseFloat(m[1]) : 0;
  }

  // CSS-класс прогресс-бара по проценту
  function ssProgClass(pct) {
    if (pct < 60) return "ss-prog-ok";
    if (pct < 80) return "ss-prog-warn";
    if (pct < 90) return "ss-prog-high";
    return "ss-prog-crit";
  }

  // CSS-класс температуры
  function ssTempClass(tempStr) {
    var m = String(tempStr).match(/(\d+)/);
    if (!m) return "ss-temp-ok";
    var t = parseInt(m[1], 10);
    if (t < 50) return "ss-temp-ok";
    if (t < 70) return "ss-temp-warm";
    if (t < 85) return "ss-temp-hot";
    return "ss-temp-crit";
  }

  // CSS-класс статуса нагрузки
  function ssLoadClass(status) {
    if (status.indexOf("Низкая") === 0) return "ss-load-ok";
    if (status.indexOf("Нормальная") === 0) return "ss-load-norm";
    if (status.indexOf("Высокая") === 0) return "ss-load-high";
    if (status.indexOf("Критическая") === 0) return "ss-load-crit";
    return "ss-load-ok";
  }
});




// МОДАЛЬНОЕ ОКНО "Обновление FiReAgent"

// Состояние модального окна
let uaRefreshInterval = null; 		// Интервал автообновления
let uaClientsCache = []; 			// Кэш данных клиентов
let uaExpandedClients = new Set();	// Раскрытые секции модулей (хранит client_id)
let uaCurrentFilter = "all";		// Текущий фильтр (all, online, offline)
let uaFirstLoad = true;				// Флаг первой загрузки (полный рендеринг)

// Открытие модального окна
function openUpdateAgentModal() {
  const modal = document.getElementById("updateAgentModal");
  modal.style.display = "flex";

  // Сбрасывает состояние при открытии
  uaFirstLoad = true;
  uaCurrentFilter = "all";
  uaExpandedClients.clear();
  uaUpdateFilterState();

  // Загружает данные при открытии
  uaLoadClients();

  // Запускает автообновление каждые 5 секунд
  uaRefreshInterval = setInterval(uaLoadClients, 5000);
}

// Закрытие модального окна
function closeUpdateAgentModal() {
  const modal = document.getElementById("updateAgentModal");
  modal.style.display = "none";

  // Останавливает автообновление
  if (uaRefreshInterval) {
    clearInterval(uaRefreshInterval);
    uaRefreshInterval = null;
  }

  // Сбрасывает состояние
  uaClientsCache = [];
  uaFirstLoad = true;
}

// Загрузка данных с сервера
function uaLoadClients() {
  fetch("/get-update-clients")
    .then(function(r) {
      return r.json();
    })
    .then(function(clients) {
      if (!Array.isArray(clients)) clients = [];

      // Обновляет статистику
      uaUpdateStats(clients);

      if (uaFirstLoad) {
        uaRenderFull(clients);
        uaFirstLoad = false;
      } else {
        uaUpdateDiff(clients);
      }

      uaClientsCache = clients;
    })
    .catch(function(err) {
      console.error("Ошибка загрузки данных обновлений:", err);
      if (uaFirstLoad) {
        document.getElementById("uaClientsList").innerHTML =
          '<div class="ua-empty">Ошибка загрузки данных</div>';
      }
    });
}

// Обновление статистики
function uaUpdateStats(clients) {
  var total = clients.length;
  var online = 0;
  for (var i = 0; i < clients.length; i++) {
    if (clients[i].status === "On") online++;
  }
  var offline = total - online;

  document.getElementById("uaStatTotal").textContent = total;
  document.getElementById("uaStatOnline").textContent = online;
  document.getElementById("uaStatOffline").textContent = offline;
}

// Фильтрация клиентов по текущему фильтру
function uaFilterClients(clients) {
  if (uaCurrentFilter === "all") return clients;
  if (uaCurrentFilter === "online") return clients.filter(function(c) {
    return c.status === "On";
  });
  if (uaCurrentFilter === "offline") return clients.filter(function(c) {
    return c.status !== "On";
  });
  return clients;
}

// Сортировка клиентов (алфавитный порядок по имени)
function uaSortClients(clients) {
  return clients.slice().sort(function(a, b) {
    var nameA = (a.name || a.client_id).toLowerCase();
    var nameB = (b.name || b.client_id).toLowerCase();
    return nameA.localeCompare(nameB);
  });
}

// Поиск карточки клиента в DOM по ID
function uaFindCard(clientId) {
  var cards = document.getElementById("uaClientsList").querySelectorAll(".ua-client-card");
  for (var i = 0; i < cards.length; i++) {
    if (cards[i].dataset.clientId === clientId) return cards[i];
  }
  return null;
}

// Сравнение модулей двух клиентов
function uaModulesEqual(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  var keysA = Object.keys(a).sort();
  var keysB = Object.keys(b).sort();
  if (keysA.length !== keysB.length) return false;
  for (var i = 0; i < keysA.length; i++) {
    if (keysA[i] !== keysB[i] || a[keysA[i]] !== b[keysB[i]]) return false;
  }
  return true;
}

// Полный рендеринг списка клиентов (первый запуск или структурные изменения)
function uaRenderFull(clients) {
  var list = document.getElementById("uaClientsList");
  var filtered = uaSortClients(uaFilterClients(clients));

  if (filtered.length === 0) {
    list.innerHTML = clients.length === 0 ?
      '<div class="ua-empty">Нет клиентов в базе данных</div>' :
      '<div class="ua-empty">Нет клиентов с данным статусом</div>';
    return;
  }

  list.innerHTML = filtered.map(uaCreateCardHTML).join("");

  // Синхронизирует uaExpandedClients с фактическим состоянием карточек
  filtered.forEach(function(c) {
    var hasModules = c.modules && Object.keys(c.modules).length > 0;
    if (hasModules) {
      uaExpandedClients.add(c.client_id);
    }
  });

  // Восстанавливает раскрытые секции модулей (для ранее раскрытых вручную)
  uaExpandedClients.forEach(function(id) {
    var card = uaFindCard(id);
    if (card) {
      var body = card.querySelector(".ua-modules-body");
      var arrow = card.querySelector(".ua-arrow");
      if (body) body.classList.remove("ua-collapsed");
      if (arrow) arrow.textContent = "▾";
    }
  });
}

// Точечное обновление изменённых элементов (последующие запросы)
function uaUpdateDiff(newClients) {
  var filteredNew = uaSortClients(uaFilterClients(newClients));
  var filteredOld = uaSortClients(uaFilterClients(uaClientsCache));

  // Собирает массивы ID
  var newIDs = filteredNew.map(function(c) {
    return c.client_id;
  });
  var oldIDs = filteredOld.map(function(c) {
    return c.client_id;
  });

  // Если структура изменилась (добавлены/удалены/переупорядочены клиенты), перестраивает полностью
  var structureChanged = newIDs.length !== oldIDs.length;
  if (!structureChanged) {
    for (var i = 0; i < newIDs.length; i++) {
      if (newIDs[i] !== oldIDs[i]) {
        structureChanged = true;
        break;
      }
    }
  }

  if (structureChanged) {
    uaRenderFull(newClients);
    return;
  }

  // Если пустой список - ничего обновлять
  if (filteredNew.length === 0) return;

  // Карта старых данных для быстрого сравнения
  var oldMap = {};
  filteredOld.forEach(function(c) {
    oldMap[c.client_id] = c;
  });

  // Точечное обновление каждой карточки
  filteredNew.forEach(function(c) {
    var card = uaFindCard(c.client_id);
    if (!card) return;

    var old = oldMap[c.client_id];

    // Обновляет статус (класс карточки и цвет точки)
    if (!old || old.status !== c.status) {
      card.className = "ua-client-card " + (c.status === "On" ? "ua-status-on" : "ua-status-off");
    }

    // Обновляет имя
    if (!old || old.name !== c.name) {
      var nameEl = card.querySelector(".ua-name");
      if (nameEl) nameEl.textContent = c.name || c.client_id;
    }

    // Обновляет дату последней проверки
    if (!old || old.last_check !== c.last_check) {
      var checkEl = card.querySelector(".ua-check-val");
      if (checkEl) checkEl.textContent = c.last_check || "—";
    }

    // Обновляет версию FiReAgent
    if (!old || old.FiReAgent !== c.FiReAgent) {
      var verEl = card.querySelector(".ua-ver-val");
      if (verEl) verEl.textContent = c.FiReAgent || "—";
    }

    // Обновляет модули (только если изменились)
    if (!uaModulesEqual(old ? old.modules : null, c.modules)) {
      var modCount = c.modules ? Object.keys(c.modules).length : 0;
      var countEl = card.querySelector(".ua-mod-count");
      if (countEl) countEl.textContent = "Модули (" + modCount + ")";

      var bodyEl = card.querySelector(".ua-modules-body");
      if (bodyEl) bodyEl.innerHTML = uaRenderModulesHTML(c.modules);
    }
  });
}

// Создание HTML карточки клиента
function uaCreateCardHTML(c) {
  var isOn = c.status === "On";
  var statusClass = isOn ? "ua-status-on" : "ua-status-off";
  var lastCheck = c.last_check || "—";
  var agentVer = c.FiReAgent || "—";
  var modCount = c.modules ? Object.keys(c.modules).length : 0;
  var name = c.name || c.client_id;

     var expanded = modCount > 0;

    return '<div class="ua-client-card ' + statusClass + '" data-client-id="' + escapeHtml(c.client_id) + '">' +
        '<div class="ua-card-header">' +
            '<div class="ua-card-left">' +
                '<div class="ua-name-row">' +
                    '<span class="ua-dot"></span>' +
                    '<span class="ua-name">' + escapeHtml(name) + '</span>' +
                '</div>' +
                '<span class="ua-id">' + escapeHtml(c.client_id) + '</span>' +
            '</div>' +
            '<div class="ua-card-right">' +
                '<span class="ua-check"><span class="ua-check-label">Проверка: </span><span class="ua-check-val">' + escapeHtml(lastCheck) + '</span></span>' +
                '<span class="ua-ver"><span class="ua-ver-label">FiReAgent: </span><span class="ua-ver-val">' + escapeHtml(agentVer) + '</span></span>' +
            '</div>' +
        '</div>' +
        '<div class="ua-modules-toggle">' +
            '<span class="ua-arrow">' + (expanded ? '▾' : '▸') + '</span>' +
			'<span class="ua-mod-count">Модули (' + modCount + ')</span>' +
		'</div>' +
		'<div class="ua-modules-body' + (modCount > 0 ? '' : ' ua-collapsed') + '">' +
    uaRenderModulesHTML(c.modules) +
    '</div>' +
    '</div>';
}

// Рендеринг HTML для списка модулей
function uaRenderModulesHTML(modules) {
  if (!modules || Object.keys(modules).length === 0) {
    return '<div class="ua-mod-empty">Нет данных о модулях</div>';
  }

  var sorted = Object.keys(modules).sort();
  var html = '<div class="ua-mod-grid">';
  for (var i = 0; i < sorted.length; i++) {
    var name = sorted[i];
    html += '<span class="ua-mod-item">' +
      '<span class="ua-mod-name">' + escapeHtml(name) + ':</span> ' +
      '<span class="ua-mod-ver">' + escapeHtml(modules[name]) + '</span>' +
      '</span>';
  }
  html += '</div>';
  return html;
}

// Переключение раскрытия секции модулей
function uaToggleModules(clientId) {
  var card = uaFindCard(clientId);
  if (!card) return;

  var body = card.querySelector(".ua-modules-body");
  var arrow = card.querySelector(".ua-arrow");
  if (!body) return;

  if (body.classList.contains("ua-collapsed")) {
    body.classList.remove("ua-collapsed");
    if (arrow) arrow.textContent = "▾";
    uaExpandedClients.add(clientId);
  } else {
    body.classList.add("ua-collapsed");
    if (arrow) arrow.textContent = "▸";
    uaExpandedClients.delete(clientId);
  }
}

// Обработчик клика по статистике для фильтрации
function uaHandleFilterClick(e) {
  var target = e.target.closest(".ua-stat-item");
  if (!target) return;

  var filter = target.dataset.filter;
  if (!filter) return;

  // Повторный клик по активному фильтру — сброс на "all"
  if (uaCurrentFilter === filter && filter !== "all") {
    uaCurrentFilter = "all";
  } else {
    uaCurrentFilter = filter;
  }

  uaUpdateFilterState();
  uaRenderFull(uaClientsCache);
}

// Обновление визуального состояния кнопок фильтра
function uaUpdateFilterState() {
  var items = document.querySelectorAll(".ua-stats .ua-stat-item");
  for (var i = 0; i < items.length; i++) {
    if (items[i].dataset.filter === uaCurrentFilter) {
      items[i].classList.add("active");
    } else {
      items[i].classList.remove("active");
    }
  }
}

// Отправка запроса принудительной проверки обновлений
function uaSendUpdateCheck() {
  var btn = document.getElementById("uaSendUpdateBtn");
  btn.disabled = true;
  btn.textContent = "Отправка...";

  apiPostJson("/send-update-check", {})
    .then(function(response) {
      // Обрабатывает не-JSON ответы (от DoS)
      if (!response.ok) {
        return response.text().then(function(text) {
          showPush(text || "Ошибка отправки запроса", "#ff4d4d"); // Красный
        });
      }
      return response.json().then(function(data) {
        if (data.sent > 0) {
          showPush("Запрос отправлен! Отправлено: " + data.sent + ", пропущено (офлайн): " + data.skipped, "#4caf50"); // Зелёный
        } else {
          showPush("Нет онлайн-клиентов для отправки запроса", "#ff4081"); // Розовый
        }
      });
    })
    .catch(function(error) {
      console.error("Ошибка отправки запроса обновлений:", error);
      showPush("Ошибка соединения с сервером", "#ff4081"); // Розовый
    })
    .then(function() {
      btn.disabled = false;
      btn.textContent = "Запросить обновления";
    });
}

// Привязка событий модального окна "Обновление FiReAgent"
document.getElementById("updateFiReAgent")?.addEventListener("click", openUpdateAgentModal);
document.getElementById("closeUpdateAgentModal")?.addEventListener("click", closeUpdateAgentModal);
document.getElementById("uaSendUpdateBtn")?.addEventListener("click", uaSendUpdateCheck);
document.querySelector(".ua-stats")?.addEventListener("click", uaHandleFilterClick);

// Делегирование клика по переключателю модулей (обработчик на родительском контейнере)
document.getElementById("uaClientsList")?.addEventListener("click", function(e) {
  var toggle = e.target.closest(".ua-modules-toggle");
  if (toggle) {
    var card = toggle.closest(".ua-client-card");
    if (card) uaToggleModules(card.dataset.clientId);
  }
});
