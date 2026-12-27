(function () {
  'use strict';
  var MAX_CHARS = 500, MAX_TURNS = 6, COOLDOWN_MS = 3000;
  var cfg = window.ABS_CHAT || {};
  var log = document.getElementById('chat-log'), form = document.getElementById('chat-form'),
      input = document.getElementById('chat-input'), send = document.getElementById('chat-send'),
      count = document.getElementById('chat-count'), note = document.getElementById('chat-disabled');
  if (!form) return;
  var history = [], busy = false, lastSent = 0;

  var ERRORS = {
    rate_limited: 'በጣም ብዙ ጥያቄዎች ተልከዋል። እባክዎ ትንሽ ቆይተው ይሞክሩ።',
    message_too_long: 'መልዕክቱ በጣም ረጅም ነው። እባክዎ ከ' + MAX_CHARS + ' ፊደላት በታች ያድርጉት።',
    default: 'ይቅርታ፣ አሁን መልስ መስጠት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።'
  };

  function add(role, text) {
    var d = document.createElement('div');
    d.className = 'msg ' + role;
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  if (!/^https:\/\//.test(cfg.endpoint || '')) {
    form.hidden = true; note.hidden = false; return;
  }
  add('bot', 'ሰላም! ስለ ኢትዮጵያ አጠቃላይ ዜና በአማርኛ ይጠይቁኝ። መልሶቼ በድረ-ገጹ የዜና ዝርዝር ላይ የተመሠረቱ ናቸው፤ ሁሉም መረጃ ወቅታዊ ላይሆን ይችላል።');

  input.addEventListener('input', function () { count.textContent = input.value.length + '/' + MAX_CHARS; });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text || busy) return;
    if (text.length > MAX_CHARS) { add('err', ERRORS.message_too_long); return; }
    if (Date.now() - lastSent < COOLDOWN_MS) { add('err', ERRORS.rate_limited); return; }
    lastSent = Date.now();
    busy = true; send.disabled = true;
    add('user', text);
    input.value = ''; count.textContent = '0/' + MAX_CHARS;
    history.push({ role: 'user', content: text });
    var messages = history.slice(-(MAX_TURNS * 2 - 1));
    var pending = add('bot pending', '…');
    fetch(cfg.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: messages })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, j: j }; }, function () { return { ok: false, j: {} }; });
    }).then(function (x) {
      if (x.ok && x.j.reply) {
        pending.className = 'msg bot'; pending.textContent = x.j.reply;
        history.push({ role: 'assistant', content: x.j.reply });
      } else {
        history.pop();
        pending.className = 'msg err'; pending.textContent = ERRORS[x.j.error] || ERRORS.default;
      }
    }).catch(function () {
      history.pop(); pending.className = 'msg err'; pending.textContent = ERRORS.default;
    }).then(function () { busy = false; send.disabled = false; input.focus(); log.scrollTop = log.scrollHeight; });
  });
})();
