// Copyright (c) 2025-2026 Otto
// Лицензия: MIT (см. LICENSE)

package main

import (
	"context"
	"encoding/binary"
	"errors"
	"fmt"
	"io"
	"math/rand/v2"
	"net"
	"sync"
	"sync/atomic"
	"time"

	"FiReMQ/logging" // Локальный пакет с логированием в HTML файл

	"github.com/quic-go/quic-go"
)

const (
	rdpALPN      = "quic-rdp-tunnel"
	rdpAgentWait = 30 * time.Second // Ожидание подключения агента по QUIC
	rdpAdminWait = 90 * time.Second // Ожидание подключения mstsc.exe после готовности агента
	rdpPortMin   = 33890            // Диапазон временных TCP-портов (откройте его в firewall сервера для LAN)
	rdpPortMax   = 33990

	ErrRDPLocalUnavailable uint16 = 11 // На клиенте не отвечает локальный RDP
)

const (
	rdpStateWaitingAgent int32 = iota
	rdpStateReady
	rdpStateConnected
	rdpStateClosed
)

var errRDPBusy = errors.New("для этого клиента уже есть активная RDP-сессия")

// rdpSession описывает одну временную RDP-сессию (TCP-порт + QUIC-поток агента)
type rdpSession struct {
	id         string // Идентификатор для WEB (НЕ токен)
	token      string // Одноразовый токен для агента
	clientID   string
	adminLogin string
	adminName  string
	allowedIP  string // Единственный IP, которому разрешено подключиться к порту
	port       int
	created    time.Time

	ln      net.Listener
	agentCh chan *quic.Stream
	claimed atomic.Bool
	state   atomic.Int32
	done    chan struct{}
	once    sync.Once

	mu     sync.Mutex
	errMsg string
}

var (
	rdpMu          sync.Mutex
	rdpSessions    = make(map[string]*rdpSession) // id -> сессия
	rdpByToken     = make(map[string]string)      // token -> id
	rdpByClient    = make(map[string]string)      // clientID -> id
	rdpActiveCount atomic.Int32                   // Число незавершённых сессий (для менеджера QUIC)
)

func rdpStateName(s int32) string {
	switch s {
	case rdpStateWaitingAgent:
		return "waiting"
	case rdpStateReady:
		return "ready"
	case rdpStateConnected:
		return "connected"
	default:
		return "closed"
	}
}

// listenRDPPort открывает случайный свободный TCP-порт из диапазона
func listenRDPPort() (net.Listener, int, error) {
	for range 60 {
		port := rdpPortMin + rand.IntN(rdpPortMax-rdpPortMin+1)
		ln, err := net.Listen("tcp4", fmt.Sprintf("0.0.0.0:%d", port))
		if err == nil {
			return ln, port, nil
		}
	}
	return nil, 0, fmt.Errorf("нет свободных TCP-портов в диапазоне %d-%d", rdpPortMin, rdpPortMax)
}

// createRDPSession создаёт сессию и временный TCP-порт, запускает её жизненный цикл
func createRDPSession(clientID, adminLogin, adminName, adminIP string) (*rdpSession, error) {
	rdpMu.Lock()
	if id, busy := rdpByClient[clientID]; busy {
		old := rdpSessions[id]
		rdpMu.Unlock()
		// Свою ещё не подключённую сессию (например, после установки хелпера) заменяет новой
		if old != nil && old.adminLogin == adminLogin && old.state.Load() != rdpStateConnected {
			old.finish("Заменена новой сессией")
		} else {
			return nil, errRDPBusy
		}
		rdpMu.Lock()
		if _, busy := rdpByClient[clientID]; busy {
			rdpMu.Unlock()
			return nil, errRDPBusy
		}
	}
	defer rdpMu.Unlock()

	ln, port, err := listenRDPPort()
	if err != nil {
		return nil, err
	}

	s := &rdpSession{
		id:         generateToken(),
		token:      generateToken(),
		clientID:   clientID,
		adminLogin: adminLogin,
		adminName:  adminName,
		allowedIP:  adminIP,
		port:       port,
		created:    time.Now(),
		ln:         ln,
		agentCh:    make(chan *quic.Stream, 1),
		done:       make(chan struct{}),
	}
	if s.id == "" || s.token == "" {
		ln.Close()
		return nil, errors.New("ошибка генерации токена")
	}

	rdpSessions[s.id] = s
	rdpByToken[s.token] = s.id
	rdpByClient[clientID] = s.id
	rdpActiveCount.Add(1)

	go s.run()
	return s, nil
}

// claimRDPSession атомарно "погашает" одноразовый токен и возвращает сессию
func claimRDPSession(token, clientID string) *rdpSession {
	rdpMu.Lock()
	defer rdpMu.Unlock()

	id, ok := rdpByToken[token]
	if !ok {
		return nil
	}
	s := rdpSessions[id]
	if s == nil || s.clientID != clientID || s.state.Load() == rdpStateClosed || !s.claimed.CompareAndSwap(false, true) {
		return nil
	}
	delete(rdpByToken, token) // Токен одноразовый
	return s
}

// finish завершает сессию (идемпотентно): закрывает порт, освобождает ресурсы
func (s *rdpSession) finish(reason string) {
	s.once.Do(func() {
		s.mu.Lock()
		s.errMsg = reason
		s.mu.Unlock()

		s.state.Store(rdpStateClosed)
		close(s.done)
		_ = s.ln.Close()

		rdpMu.Lock()
		delete(rdpByToken, s.token)
		if rdpByClient[s.clientID] == s.id {
			delete(rdpByClient, s.clientID)
		}
		rdpMu.Unlock()

		// Для опроса статуса из WEB сессия хранится ещё минуту
		time.AfterFunc(time.Minute, func() {
			rdpMu.Lock()
			delete(rdpSessions, s.id)
			rdpMu.Unlock()
		})

		rdpActiveCount.Add(-1)
		RecalculateQUICAccess("RDP-сессия завершена")

		if reason == "" {
			logging.LogSystem("RDP: Сессия клиента %s (админ \"%s\") завершена, длительность %s", s.clientID, s.adminLogin, time.Since(s.created).Round(time.Second))
		} else {
			logging.LogSystem("RDP: Сессия клиента %s (админ \"%s\") закрыта: %s", s.clientID, s.adminLogin, reason)
		}
	})
}

func remoteIPEquals(addr net.Addr, want string) bool {
	host, _, err := net.SplitHostPort(addr.String())
	if err != nil {
		return false
	}
	a, b := net.ParseIP(host), net.ParseIP(want)
	return a != nil && b != nil && a.Equal(b)
}

// run: ждёт агента -> ждёт mstsc.exe админа (одно соединение) -> проксирует байты
func (s *rdpSession) run() {
	var stream *quic.Stream
	select {
	case stream = <-s.agentCh:
	case <-time.After(rdpAgentWait):
		s.finish("Агент не подключился к QUIC-серверу за 30 секунд")
		return
	case <-s.done:
		return
	}
	s.state.CompareAndSwap(rdpStateWaitingAgent, rdpStateReady)

	connCh := make(chan net.Conn, 1)
	go func() {
		for {
			c, err := s.ln.Accept()
			if err != nil {
				return
			}
			if !remoteIPEquals(c.RemoteAddr(), s.allowedIP) {
				logging.LogSecurity("RDP: Отклонено подключение с %s к временному порту %d (разрешён только %s)", c.RemoteAddr(), s.port, s.allowedIP)
				c.Close()
				continue
			}
			select {
			case connCh <- c:
			case <-s.done:
				c.Close()
			}
			return
		}
	}()

	select {
	case c := <-connCh:
		_ = s.ln.Close() // Порт закрыт: больше ни одного соединения
		s.state.Store(rdpStateConnected)
		// Сигнал агенту: админ подключился, можно открывать локальный RDP
		if _, err := stream.Write([]byte{1}); err != nil {
			c.Close()
			s.finish("Ошибка отправки сигнала старта агенту: " + err.Error())
			return
		}
		logging.LogSystem("RDP: Админ \"%s\" подключился к клиенту %s через туннель", s.adminLogin, s.clientID)
		pipeRDP(c, stream)
		s.finish("")
	case <-time.After(rdpAdminWait):
		s.finish("Администратор не подключился к временному порту за 90 секунд")
	case <-s.done:
	}
}

// pipeRDP двунаправленно связывает TCP-соединение админа и QUIC-поток агента
func pipeRDP(c net.Conn, st *quic.Stream) {
	done := make(chan struct{}, 2)
	go func() { _, _ = io.Copy(st, c); _ = st.Close(); done <- struct{}{} }()
	go func() {
		_, _ = io.Copy(c, st)
		if tc, ok := c.(*net.TCPConn); ok {
			_ = tc.CloseWrite()
		}
		done <- struct{}{}
	}()
	<-done
	select { // Короткая "дослать данные" пауза для второй стороны
	case <-done:
	case <-time.After(3 * time.Second):
	}
	_ = c.Close()
	st.CancelRead(0)
	st.CancelWrite(0)
}

func readLenPrefixed(r io.Reader, maxLen uint16) ([]byte, error) {
	var n uint16
	if err := binary.Read(r, binary.BigEndian, &n); err != nil {
		return nil, err
	}
	if n == 0 || n > maxLen {
		return nil, fmt.Errorf("недопустимая длина поля: %d", n)
	}
	b := make([]byte, n)
	_, err := io.ReadFull(r, b)
	return b, err
}

// handleRDPConnection обрабатывает QUIC-соединение ModuleRDP.exe.
// Заголовок потока: [uint16 len][token][uint16 len][mqttID][byte localOK]
func handleRDPConnection(conn *quic.Conn) {
	defer conn.CloseWithError(0, "")

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	stream, err := conn.AcceptStream(ctx)
	cancel()
	if err != nil {
		logging.LogError("RDP: Ошибка открытия потока: %v", err)
		return
	}

	_ = stream.SetReadDeadline(time.Now().Add(10 * time.Second))
	tokenB, err := readLenPrefixed(stream, 128)
	if err != nil {
		logging.LogError("RDP: Ошибка чтения токена: %v", err)
		return
	}
	idB, err := readLenPrefixed(stream, 128)
	if err != nil {
		logging.LogError("RDP: Ошибка чтения mqttID: %v", err)
		return
	}
	var localOK byte
	if err := binary.Read(stream, binary.BigEndian, &localOK); err != nil {
		logging.LogError("RDP: Ошибка чтения флага локального RDP: %v", err)
		return
	}
	_ = stream.SetReadDeadline(time.Time{})

	clientID := string(idB)
	s := claimRDPSession(string(tokenB), clientID)
	if s == nil {
		logging.LogSecurity("RDP: Недействительный токен RDP-сессии от клиента %s", clientID)
		_ = sendProtoError(stream, ErrInvalidToken, "Недопустимый или просроченный токен RDP-сессии")
		return
	}

	if localOK != 1 {
		_ = sendProtoError(stream, ErrRDPLocalUnavailable, "Локальный RDP клиента недоступен")
		s.finish("На клиенте не отвечает локальный RDP (127.0.0.1:3389). Проверьте службу TermService / RDP Wrapper")
		return
	}

	if err := binary.Write(stream, binary.BigEndian, statusOK); err != nil {
		s.finish("Ошибка отправки статуса агенту: " + err.Error())
		return
	}

	// Если агент оборвал QUIC-соединение — сессия закрывается
	go func() {
		select {
		case <-conn.Context().Done():
			s.finish("QUIC-соединение с агентом разорвано")
		case <-s.done:
		}
	}()

	select {
	case s.agentCh <- stream:
	default:
		s.finish("Повторное подключение агента")
		return
	}
	<-s.done // Соединение живёт, пока жива сессия
}
