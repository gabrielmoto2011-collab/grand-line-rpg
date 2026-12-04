const RoomChat = (() => {
  const panel = document.getElementById('room-chat');
  const toggle = document.getElementById('chat-toggle');
  const heading = document.getElementById('chat-heading');
  const badge = document.getElementById('chat-unread');
  const feed = document.getElementById('chat-feed');
  const list = document.getElementById('chat-messages');
  const empty = document.getElementById('chat-empty');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const send = document.getElementById('chat-send');
  const status = document.getElementById('chat-status');
  const privateCard = document.getElementById('chat-private');
  const privateQuestion = document.getElementById('chat-private-question');
  const privateReply = document.getElementById('chat-private-reply');
  const roles = { mestre: 'Mestre', player: 'Player', observador: 'Observador' };
  const clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

  let available = null;
  let lastRenderedId = 0;
  let unread = 0;
  let sequence = 0;
  let pending = null;
  let asking = false;

  function announce(text = '') {
    status.textContent = text;
    status.hidden = !text;
  }

  function updateComposer() {
    const body = input.value.trim();
    input.readOnly = Boolean(pending);
    send.disabled = input.readOnly || !body || (!available && !isPrivateCommand(body));
  }

  function ready(supported, reason = 'O mestre precisa atualizar a página para liberar o chat nesta mesa.') {
    if (available === supported && (supported || status.textContent === reason)) return;
    available = supported;
    if (!supported && pending) finishSend(false, reason);
    announce(supported ? '' : reason);
    updateComposer();
  }

  function updateBadge() {
    badge.hidden = !unread;
    badge.textContent = unread > 99 ? '99+' : String(unread);
    let label = panel.hidden ? 'Abrir chat da sala' : 'Fechar chat da sala';
    if (unread) label += unread === 1 ? ', 1 nova mensagem' : ', ' + unread + ' novas mensagens';
    toggle.setAttribute('aria-label', label);
  }

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      unread = 0;
      fitViewport();
      feed.scrollTop = feed.scrollHeight;
      heading.focus();
    } else {
      toggle.focus();
    }
    updateBadge();
  }

  function fitViewport() {
    const viewport = window.visualViewport;
    if (panel.hidden || !viewport) return;
    panel.style.setProperty('--chat-visible-height', viewport.height + 'px');
    panel.style.setProperty('--chat-viewport-offset', viewport.offsetTop + 'px');
    panel.dataset.compact = String(viewport.height < 480);
  }

  function makeMessage(message, ownId) {
    const row = document.createElement('li');
    row.className = 'chat-message';
    row.dataset.role = message.role;
    const meta = document.createElement('div');
    meta.className = 'chat-meta';
    const author = document.createElement('strong');
    author.textContent = message.author + (message.senderId === ownId ? ' (você)' : '');
    const role = document.createElement('span');
    role.textContent = roles[message.role] || 'Tripulante';
    const time = document.createElement('time');
    time.dateTime = new Date(message.time).toISOString();
    time.textContent = clock.format(message.time);
    meta.append(author, role, time);
    const text = document.createElement('p');
    text.textContent = message.body;
    row.append(meta, text);
    return row;
  }

  function finishSend(delivered, reason) {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending = null;
    if (delivered) input.value = '';
    announce(delivered ? '' : reason);
    updateComposer();
  }

  function sync(history, ownId, incoming) {
    if (pending && history.some(message => message.senderId === ownId && message.requestId === pending.id)) {
      finishSend(true);
    }
    const latest = history.at(-1)?.id || 0;
    if (latest === lastRenderedId) return;
    const nearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 48;
    if (incoming?.id === latest && lastRenderedId === (history.at(-2)?.id || 0)) {
      list.append(makeMessage(incoming, ownId));
      if (list.childElementCount > history.length) list.firstElementChild.remove();
    } else {
      list.replaceChildren(...history.map(message => makeMessage(message, ownId)));
    }
    lastRenderedId = latest;
    empty.hidden = history.length !== 0;
    if (nearBottom || incoming?.senderId === ownId) feed.scrollTop = feed.scrollHeight;
    if (panel.hidden && incoming && incoming.senderId !== ownId) {
      unread++;
      updateBadge();
    }
  }

  function reject(requestId, reason) {
    if (pending?.id === requestId) finishSend(false, reason);
  }

  function isPrivateCommand(body) {
    return /^\/ia(?:\s|$)/i.test(body);
  }

  async function askPrivately(question) {
    if (!question) return announce('Digite uma pergunta depois do comando.');
    if (asking) return announce('Aguarde a resposta anterior.');
    asking = true;
    input.value = '';
    announce();
    updateComposer();
    privateCard.hidden = false;
    if (!list.childElementCount) empty.hidden = true;
    privateQuestion.textContent = question;
    privateReply.textContent = 'Preparando o modelo no navegador… A primeira vez baixa cerca de 500 MB.';
    feed.scrollTop = feed.scrollHeight;
    try {
      privateReply.textContent = await RoomAI.ask(question, message => { privateReply.textContent = message; });
    } catch {
      privateReply.textContent = 'O modelo não abriu neste navegador. Confira a conexão e tente de novo. A pergunta ficou só nesta aba.';
    } finally {
      asking = false;
      feed.scrollTop = feed.scrollHeight;
    }
  }

  toggle.addEventListener('click', () => setOpen(panel.hidden));
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
  document.getElementById('chat-close').addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    setOpen(false);
  });
  input.addEventListener('input', updateComposer);
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const body = input.value.trim();
    if (!pending && isPrivateCommand(body)) {
      void askPrivately(body.slice(3).trim());
      return;
    }
    if (!available || pending || !body) return;
    const id = ++sequence;
    pending = {
      id,
      timer: setTimeout(() => finishSend(false, 'Envio sem confirmação do mestre. Tente de novo.'), 6500)
    };
    announce('Enviando…');
    updateComposer();
    try {
      if (!sendRoomChat(body, id)) finishSend(false, 'Conexão com o mestre indisponível.');
    } catch {
      finishSend(false, 'A mensagem não pôde ser enviada. Tente de novo.');
    }
  });

  updateComposer();
  return { ready, sync, reject };
})();
