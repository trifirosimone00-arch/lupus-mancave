// Collegamento TV <-> telefoni, diretto tra i dispositivi (WebRTC tramite PeerJS).
// Nessun server nostro e nessun database: la TV tiene la partita, i telefoni sono i controller.
window.NET = (() => {
  const PREFIX = 'lupus-mancave-v1-';

  function host(room, { onMessage, onOpen, onClose, onReady, onError }) {
    let peer, tries = 0;
    const conns = new Map(); // connId -> conn
    function start() {
      peer = new Peer(PREFIX + room, { debug: 0 });
      peer.on('open', () => { tries = 0; onReady && onReady(); });
      peer.on('connection', conn => {
        conn.on('open', () => { conns.set(conn.connectionId, conn); onOpen && onOpen(conn); });
        conn.on('data', d => onMessage && onMessage(conn, d));
        conn.on('close', () => { conns.delete(conn.connectionId); onClose && onClose(conn); });
        conn.on('error', () => {});
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      peer.on('error', err => {
        if (err.type === 'unavailable-id' && tries < 8) { tries++; try { peer.destroy(); } catch (e) {} setTimeout(start, 2500); return; }
        onError && onError(err);
      });
    }
    start();
    return {
      send(conn, msg) { try { if (conn && conn.open) conn.send(msg); } catch (e) {} },
      destroy() { try { peer.destroy(); } catch (e) {} }
    };
  }

  function join(room, { onMessage, onOpen, onClose, onError }) {
    let peer, conn, closed = false, retryT = null;
    function connect() {
      if (closed) return;
      if (!peer || peer.destroyed) {
        peer = new Peer({ debug: 0 });
        peer.on('open', () => openConn());
        peer.on('error', err => { onError && onError(err); scheduleRetry(); });
        peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
      } else openConn();
    }
    function openConn() {
      conn = peer.connect(PREFIX + room, { reliable: true });
      conn.on('open', () => onOpen && onOpen());
      conn.on('data', d => onMessage && onMessage(d));
      conn.on('close', () => { onClose && onClose(); scheduleRetry(); });
      conn.on('error', () => scheduleRetry());
    }
    function scheduleRetry() { if (closed || retryT) return; retryT = setTimeout(() => { retryT = null; if (!conn || !conn.open) connect(); }, 2000); }
    connect();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (!conn || !conn.open)) connect(); });
    return {
      send(msg) { try { if (conn && conn.open) conn.send(msg); } catch (e) {} },
      isOpen() { return !!(conn && conn.open); },
      close() { closed = true; try { peer.destroy(); } catch (e) {} }
    };
  }
  return { host, join };
})();
