// Copyright (c) 2025-2026 Otto
// Лицензия: MIT (см. LICENSE)

package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"FiReMQ/logging"     // Локальный пакет с логированием в HTML файл
	"FiReMQ/mqtt_client" // Локальный пакет MQTT клиента AutoPaho
	"FiReMQ/mqtt_server"
	"FiReMQ/pathsOS"    // Локальный пакет с путями для разных платформ
	"FiReMQ/protection" // Локальный пакет с функциями базовой защиты
)

// serverIPv4FromRequest возвращает IPv4 сервера, по которому админ открыл WEB-админку
func serverIPv4FromRequest(r *http.Request) (string, error) {
	if la, ok := r.Context().Value(http.LocalAddrContextKey).(net.Addr); ok {
		if host, _, err := net.SplitHostPort(la.String()); err == nil {
			if ip := net.ParseIP(host); ip != nil && ip.To4() != nil {
				return ip.To4().String(), nil
			}
		}
	}
	host := r.Host
	if h, _, err := net.SplitHostPort(r.Host); err == nil {
		host = h
	}
	if ip := net.ParseIP(host); ip != nil && ip.To4() != nil {
		return ip.To4().String(), nil
	}
	return "", errors.New("не удалось определить IPv4-адрес сервера (откройте админку по IPv4)")
}

// StartRDPSessionHandler создаёт временный TCP-порт и отправляет агенту команду запуска туннеля
func StartRDPSessionHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		sendErrorResponse(w, http.StatusMethodNotAllowed, "Разрешены только POST запросы")
		return
	}

	authInfo, errs := getAuthInfoFromRequest(r)
	if errs != nil {
		sendErrorResponse(w, http.StatusUnauthorized, "Ошибка авторизации")
		return
	}
	currentAdmin, err := GetAdminByLogin(authInfo.Login)
	if err != nil {
		sendErrorResponse(w, http.StatusInternalServerError, "Ошибка получения данных текущего админа")
		return
	}

	// Проверяет базовое право на RDP-подключение
	if !currentAdmin.Perm_RemoteRDP {
		sendErrorResponse(w, http.StatusForbidden, "У вас нет прав на подключение по RDP")
		return
	}

	var req struct {
		ClientID string `json:"client_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil || strings.TrimSpace(req.ClientID) == "" {
		sendErrorResponse(w, http.StatusBadRequest, "Ошибка парсинга данных или не указан client_id")
		return
	}

	clientGroup, err := GetClientGroup(req.ClientID)
	if err != nil {
		sendErrorResponse(w, http.StatusNotFound, "Клиент не найден")
		return
	}
	if !CanRDPInGroup(currentAdmin, clientGroup) {
		msg := fmt.Sprintf("RDP-подключение к клиенту из группы '%s' запрещено!", clientGroup)
		if len(currentAdmin.Perm_RemoteRDPGroups) > 0 {
			msg += " Разрешённые группы: '" + strings.Join(currentAdmin.Perm_RemoteRDPGroups, "', '") + "'"
		}
		sendErrorResponse(w, http.StatusForbidden, msg)
		return
	}

	online, err := isClientOnline(req.ClientID)
	if err != nil {
		sendErrorResponse(w, http.StatusInternalServerError, "Ошибка проверки статуса клиента")
		return
	}
	if !online {
		sendErrorResponse(w, http.StatusConflict, "Клиент офлайн, RDP-подключение невозможно")
		return
	}
	// Дополнительно проверяет реальное MQTT-подключение (статус в БД может отставать после перезапуска сервера)
	if _, connected := mqtt_server.Server.Clients.Get(req.ClientID); !connected {
		sendErrorResponse(w, http.StatusConflict, "Клиент ещё не подключился к MQTT-серверу, подождите немного и повторите")
		return
	}

	serverIP, err := serverIPv4FromRequest(r)
	if err != nil {
		sendErrorResponse(w, http.StatusInternalServerError, err.Error())
		return
	}

	s, err := createRDPSession(req.ClientID, authInfo.Login, authInfo.Name, protection.GetClientIP(r))
	if err != nil {
		if errors.Is(err, errRDPBusy) {
			sendErrorResponse(w, http.StatusConflict, err.Error())
		} else {
			logging.LogError("RDP: Ошибка создания сессии для клиента %s: %v", req.ClientID, err)
			sendErrorResponse(w, http.StatusInternalServerError, "Не удалось создать RDP-сессию: "+err.Error())
		}
		return
	}

	// Активация QUIC (если был в простое отключён)
	EnsureQUICOpen("RDP-сессия для клиента " + req.ClientID)

	payload, _ := json.Marshal(map[string]string{"Token": s.token})
	topic := "Client/" + req.ClientID + "/ModuleRDP"
	if err := mqtt_client.Publish(topic, payload, 2); err != nil {
		logging.LogError("RDP: Ошибка публикации в топик %s: %v", topic, err)
		s.finish("Ошибка отправки MQTT-команды агенту")
		sendErrorResponse(w, http.StatusBadGateway, "Не удалось отправить команду клиенту")
		return
	}

	logging.LogAction("RDP: Админ \"%s\" (с именем: %s) запросил RDP-подключение к клиенту '%s' (временный порт %d, разрешённый IP %s)",
		authInfo.Login, authInfo.Name, req.ClientID, s.port, s.allowedIP)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"status":     "Успех",
		"session_id": s.id,
		"host":       serverIP,
		"port":       s.port,
	})
}

// RDPSessionStatusHandler возвращает состояние RDP-сессии (только её владельцу)
func RDPSessionStatusHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		sendErrorResponse(w, http.StatusMethodNotAllowed, "Только GET запросы поддерживаются")
		return
	}
	authInfo, errs := getAuthInfoFromRequest(r)
	if errs != nil {
		sendErrorResponse(w, http.StatusUnauthorized, "Ошибка авторизации")
		return
	}

	rdpMu.Lock()
	s := rdpSessions[r.URL.Query().Get("session")]
	rdpMu.Unlock()
	if s == nil || s.adminLogin != authInfo.Login {
		sendErrorResponse(w, http.StatusNotFound, "Сессия не найдена")
		return
	}

	s.mu.Lock()
	errMsg := s.errMsg
	s.mu.Unlock()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{
		"state": rdpStateName(s.state.Load()),
		"error": errMsg,
	})
}

// DownloadRDPHelperHandler отдаёт FiReRDPHelper.exe только авторизованным админам
func DownloadRDPHelperHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Только GET запросы поддерживаются", http.StatusMethodNotAllowed)
		return
	}
	authInfo, errs := getAuthInfoFromRequest(r)
	if errs != nil {
		http.Error(w, "Ошибка авторизации", http.StatusUnauthorized)
		return
	}

	filePath := filepath.Join(pathsOS.Path_Web_Data, "download", "FiReRDPHelper.exe")
	if _, err := os.Stat(filePath); err != nil {
		logging.LogError("RDP: Файл %s не найден: %v", filePath, err)
		http.Error(w, "Файл FiReRDPHelper.exe отсутствует на сервере", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/octet-stream")
	w.Header().Set("Content-Disposition", `attachment; filename="FiReRDPHelper.exe"`)
	logging.LogAction("RDP: Админ \"%s\" (с именем: %s) скачал FiReRDPHelper.exe", authInfo.Login, authInfo.Name)
	http.ServeFile(w, r, filePath)
}
