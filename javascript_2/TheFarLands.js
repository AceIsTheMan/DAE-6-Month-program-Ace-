// ---- accounts/static/accounts/TFL.js ----
// ═══════════════════════════════════════════════════
// RULES GATE
// Shows once per browser tab/session: either the first time someone lands
// on the site, or on the first home-page load right after logging in.
// Once acknowledged, it's remembered in sessionStorage, so it stays hidden
// on refreshes and on later trips back to the home page in the same tab -
// it only reappears if the tab/window is fully closed and reopened (a
// genuinely new visit).
// ═══════════════════════════════════════════════════
(function () {
  var checkbox = document.getElementById('rules-checkbox');
  var proceedBtn = document.getElementById('rules-proceed');
  var gate = document.getElementById('rules-gate');
  if (!checkbox || !proceedBtn || !gate) return;

  var SEEN_KEY = 'tfl_rules_acknowledged';

  function hideGate() {
    gate.classList.remove('active');
    document.body.style.overflow = '';
  }

  // Set by home_view (via a template var) on the one page load right
  // after a login - overrides the "already seen it" suppression below so
  // the gate shows again for a freshly-logged-in agent even if this same
  // tab dismissed it earlier as an anonymous visitor.
  var justLoggedIn = (typeof TFL_FORCE_RULES_GATE !== 'undefined') && TFL_FORCE_RULES_GATE;

  var alreadySeen = false;
  if (!justLoggedIn) {
    try {
      alreadySeen = sessionStorage.getItem(SEEN_KEY) === '1';
    } catch (e) {
      // sessionStorage can be unavailable (some private-browsing modes) -
      // fail open and just show the gate rather than break the page.
    }
  }

  if (alreadySeen) {
    hideGate();
  } else {
    // block page scroll while the gate is up
    document.body.style.overflow = 'hidden';

    function syncButtonState() {
      proceedBtn.disabled = !checkbox.checked;
      proceedBtn.classList.toggle('enabled', checkbox.checked);
    }

    checkbox.addEventListener('change', syncButtonState);

    proceedBtn.addEventListener('click', function () {
      if (!checkbox.checked) return;
      try {
        sessionStorage.setItem(SEEN_KEY, '1');
      } catch (e) {
        // ignore - worst case the gate shows again next load
      }
      hideGate();
    });

    // Run once immediately: on a plain reload, browsers often restore a
    // checkbox's previously-checked state WITHOUT firing a 'change' event,
    // so the button could otherwise stay stuck disabled even though the
    // box visibly shows checked. This makes sure the button always starts
    // in sync with whatever the checkbox actually shows.
    syncButtonState();
  }
})();

// ═══════════════════════════════════════════════════
// PAGE SWITCHER + LIGHTBOX
// (Note: the old mockup PROFILE tab and its client-side-only photo
// preview / status toggle / nav-logo sync logic have been removed - the
// real profile now lives at /profile/, a proper Django page, with its own
// photo preview script inline on that template.)
// ═══════════════════════════════════════════════════

function showPage(name, link) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  if (link) link.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  return false;
}

/*
  Media base path: home.html sets `window.TFL_MEDIA_BASE` (via Django's
  {% static %} tag) before this script loads, since a plain static .js
  file can't use template tags itself. Falls back to '' (same-folder
  relative paths) if that variable somehow isn't set, so this still works
  if TFL.js is ever used standalone again.
*/
const MEDIA_BASE = (typeof TFL_MEDIA_BASE !== 'undefined') ? TFL_MEDIA_BASE : '';

const mediaItems = [
  { src: MEDIA_BASE + 'Animate.mp4', type: 'video', caption: 'SLOT 01 — VIDEO' },
  { src: MEDIA_BASE + 'Player effects.mp4', type: 'video', caption: 'SLOT 02 — VIDEO' },
  { src: MEDIA_BASE + 'Player pov.mp4', type: 'video', caption: 'SLOT 03 — VIDEO' },
];


function openLightbox(index) {
  const item = mediaItems[index];
  const content = document.getElementById('lightbox-content');
  const caption = document.getElementById('lightbox-caption');
  caption.textContent = item.caption;

  if (!item.src) {
    content.outerHTML = `<div class="lightbox-placeholder" id="lightbox-content">${item.caption}</div>`;
  } else if (item.type === 'video') {
    content.outerHTML = `<video id="lightbox-content" src="${item.src}" controls autoplay loop style="width:100%;max-height:80vh;"></video>`;
  } else {
    content.outerHTML = `<img id="lightbox-content" src="${item.src}" alt="${item.caption}">`;
  }

  document.getElementById('lightbox').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  document.getElementById('lightbox').classList.remove('active');
  document.body.style.overflow = '';
}

function closeLightboxOutside(e) {
  if (e.target === document.getElementById('lightbox')) closeLightbox();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

// ═══════════════════════════════════════════════════
// FEATURED CARD HOVER (onmouseover / onmouseout)
// Hovering a Featured card on Home turns its title red with a glow;
// moving the mouse off puts it back. The card's border glow is plain CSS
// (.gif-card:hover) - this adds the title effect in JavaScript.
// ═══════════════════════════════════════════════════
document.querySelectorAll('.gif-card').forEach(function (card) {
  var title = card.querySelector('.gif-title');
  if (!title) return;
  card.onmouseover = function () {
    title.style.color = '#ff1a1a';
    title.style.textShadow = '0 0 8px #cc0000';
  };
  card.onmouseout = function () {
    title.style.color = '';
    title.style.textShadow = '';
  };
});

// ---- accounts/templates/_ai_assistant_widget.html ----
  (function () {
    var widget = document.getElementById('ai-assistant-widget');
    var toggle = document.getElementById('ai-assistant-toggle');
    var closeBtn = document.getElementById('ai-assistant-close');
    var panel = document.getElementById('ai-assistant-panel');
    var picker = document.getElementById('ai-assistant-picker');
    var chatView = document.getElementById('ai-assistant-chat');
    var chatAvatar = document.getElementById('ai-assistant-chat-avatar');
    var chatAvatarWrap = document.getElementById('ai-assistant-chat-avatar-wrap');
    var chatThread = document.getElementById('ai-chat-thread');
    var chatForm = document.getElementById('ai-chat-form');
    var chatInput = document.getElementById('ai-chat-input');
    var backBtn = document.getElementById('ai-assistant-back');
    var chatName = document.getElementById('ai-assistant-chat-name');
    var panelTitle = document.getElementById('ai-assistant-title');

    // Picker hover preview: "// ASSISTANT [F.R.E.D.]" / "[David]" while the
    // mouse (or keyboard focus) is on a persona, plain "// ASSISTANT"
    // otherwise. Name comes from each persona button's aria-label.
    function setTitlePersona(name) {
      if (panelTitle) panelTitle.textContent = '// ASSISTANT' + (name ? ' [' + name + ']' : '');
    }
    if (!widget || !toggle || !panel) return;

    var userPfpUrl = chatForm ? chatForm.getAttribute('data-user-pfp') : '';
    var FRED_FRAME1_SRC = "{% static 'accounts/fred_frame1.png' %}";
    var FRED_FRAME2_SRC = "{% static 'accounts/fred_frame2.png' %}";
    var FRED_FRAME3_SRC = "{% static 'accounts/fred_frame3.png' %}";
    var FRED_FRAME5_SRC = "{% static 'accounts/fred_frame5.png' %}?v=2";

    // F.R.E.D.'s whole animation is a sequence of discrete frames with
    // per-step durations (ms) - not a baked GIF - so both idle and
    // "replying" can share one generic sequencer (makeFredAnimator
    // below). Idle loops forever; the reply sequence plays once and
    // gets cut short whenever the actual reply finishes (see
    // playFredReply) - its total (13s) comfortably covers typingMs's
    // max (7s) so it's never seen running out mid-reply in practice.
    var FRED_IDLE_SEQUENCE = [
      { src: FRED_FRAME1_SRC, duration: 3000 },
      { src: FRED_FRAME2_SRC, duration: 3000 },
      { src: FRED_FRAME3_SRC, duration: 2000 },
      { src: FRED_FRAME5_SRC, duration: 2000 },
      { src: FRED_FRAME3_SRC, duration: 2000 },
      { src: FRED_FRAME5_SRC, duration: 2000 },
      { src: FRED_FRAME3_SRC, duration: 2000 },
      { src: FRED_FRAME5_SRC, duration: 2000 },
    ];
    var FRED_REPLY_SEQUENCE = [
      { src: FRED_FRAME2_SRC, duration: 3000 },
      { src: FRED_FRAME3_SRC, duration: 2000 },
      { src: FRED_FRAME5_SRC, duration: 2000 },
      { src: FRED_FRAME3_SRC, duration: 2000 },
      { src: FRED_FRAME5_SRC, duration: 2000 },
      { src: FRED_FRAME3_SRC, duration: 2000 },
    ];
    // Powered down: while the asker is on AI cooldown (over the hourly
    // limit, see accounts.views.assistant_reply) F.R.E.D. holds frame1
    // and David naps (Z -> ZZ -> ZZZ, 2s each, looping) instead of their
    // idle loops. aiOnCooldown is updated from every reply (either
    // persona - they share one limit).
    var FRED_COOLDOWN_SEQUENCE = [
      { src: FRED_FRAME1_SRC, duration: 60000 },
    ];
    var DAVID_COOLDOWN_SEQUENCE = [
      { src: "{% static 'accounts/david_shutdown_frame1.png' %}", duration: 2000 },
      { src: "{% static 'accounts/david_shutdown_frame2.png' %}", duration: 2000 },
      { src: "{% static 'accounts/david_shutdown_frame3.png' %}", duration: 2000 },
    ];
    var aiOnCooldown = false;

    // Drives one <img> through a sequence of {src, duration} steps.
    // loop=true restarts from the first step after the last; loop=false
    // just stops after the last step. Each animator has its own
    // generation counter so an older sequence's pending setTimeout can
    // never clobber a newer one on the SAME image - switching persona,
    // resetting the chat, or a reply landing all bump it. Separate
    // animator instances (picker thumbnail vs. chat avatar) are fully
    // independent of each other.
    function makeFredAnimator(imgEl) {
      var gen = 0;
      var timer = null;
      function stop() {
        gen++;
        clearTimeout(timer);
        timer = null;
      }
      function play(steps, loop) {
        var myGen = ++gen;
        var i = 0;
        function step() {
          if (myGen !== gen) return;
          if (i >= steps.length) {
            if (!loop) return;
            i = 0;
          }
          var s = steps[i++];
          if (imgEl) imgEl.src = s.src;
          timer = setTimeout(step, s.duration);
        }
        step();
      }
      return { play: play, stop: stop };
    }

    var fredChatAnimator = makeFredAnimator(chatAvatar);
    // same sequencer, used only for David's cooldown nap
    var davidChatAnimator = makeFredAnimator(chatAvatar);

    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    // accounts.views.assistant_reply - scripted Q&A matching against
    // accounts.assistant_content.QA_ENTRIES. Resolves to a matched
    // reply string, or null if nothing matched / the request failed -
    // callers fall back to their own FRED_/DAVID_PLACEHOLDER_REPLIES in
    // that case, same as if this endpoint didn't exist.
    // history: the last few messages of this persona's chat (chat memory,
    // below) - the server re-checks it (accounts.assistant_ai.parse_history).
    function fetchAssistantReply(persona, message, history) {
      return fetch("{% url 'assistant_reply' %}", {
        method: 'POST',
        headers: {
          'X-CSRFToken': getCookie('csrftoken'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          persona: persona,
          message: message,
          history: JSON.stringify(history || []),
        }),
      })
        .then(function (r) { return r.ok ? r.json() : { reply: null }; })
        .then(function (data) {
          if (data && typeof data.cooldown === 'boolean') aiOnCooldown = data.cooldown;
          return data && data.reply ? data.reply : null;
        })
        .catch(function () { return null; });
    }

    // Chat memory: each persona's conversation is kept until logout -
    // across page changes, closing the widget, and (for logged-in
    // accounts) closing the tab. Stored only in this browser, never on the
    // server, tagged with the account it belongs to (data-user-key). A page
    // load as anyone else - logged out, or a different account - wipes the
    // previous owner's chat, so logging out is what ends it. Visitors who
    // aren't logged in use sessionStorage, so theirs ends with the tab.
    var CHAT_MEMORY_KEY = 'tflAssistantChat';
    var CHAT_MEMORY_MAX = 50;   // messages kept per persona
    var HISTORY_SENT = 10;      // of those, how many go to the AI each time
    var chatOwner = (chatForm && chatForm.getAttribute('data-user-key')) || 'anon';

    function storageOrNull(name) {
      try { return window[name] || null; } catch (e) { return null; }
    }
    ['localStorage', 'sessionStorage'].forEach(function (name) {
      var store = storageOrNull(name);
      if (!store) return;
      try {
        var saved = JSON.parse(store.getItem(CHAT_MEMORY_KEY) || 'null');
        if (saved && saved.owner !== chatOwner) store.removeItem(CHAT_MEMORY_KEY);
      } catch (e) {}
    });
    var chatStore = storageOrNull(chatOwner === 'anon' ? 'sessionStorage' : 'localStorage');
    var chatMemory = { owner: chatOwner, threads: { fred: [], david: [] } };
    try {
      var savedChat = chatStore && JSON.parse(chatStore.getItem(CHAT_MEMORY_KEY) || 'null');
      if (savedChat && savedChat.owner === chatOwner && savedChat.threads) chatMemory = savedChat;
    } catch (e) {}

    function threadFor(persona) {
      if (!chatMemory.threads[persona]) chatMemory.threads[persona] = [];
      return chatMemory.threads[persona];
    }
    function rememberMessage(persona, role, text) {
      var thread = threadFor(persona);
      thread.push({ role: role, content: text });
      if (thread.length > CHAT_MEMORY_MAX) thread.splice(0, thread.length - CHAT_MEMORY_MAX);
      if (!chatStore) return;
      try { chatStore.setItem(CHAT_MEMORY_KEY, JSON.stringify(chatMemory)); } catch (e) {}
    }
    function recentHistory(persona) {
      return threadFor(persona).slice(-HISTORY_SENT);
    }
    function showSavedThread(persona) {
      threadFor(persona).forEach(function (m) {
        appendMessage(m.role === 'user' ? 'user' : 'assistant', m.content);
      });
    }

    // F.R.E.D.'s resting state: the powered-down frame while on cooldown,
    // otherwise his normal idle loop.
    function playFredRest() {
      if (aiOnCooldown) {
        fredChatAnimator.play(FRED_COOLDOWN_SEQUENCE, true);
        setAvatarState('cooldown');
      } else {
        fredChatAnimator.play(FRED_IDLE_SEQUENCE, true);
        setAvatarState('idle');
      }
    }

    // David's resting state: his nap loop while on cooldown, otherwise his
    // idle GIF (re-assigning .src restarts the GIF from its first frame).
    function playDavidRest() {
      if (aiOnCooldown) {
        davidChatAnimator.play(DAVID_COOLDOWN_SEQUENCE, true);
        setAvatarState('cooldown');
      } else {
        davidChatAnimator.stop();
        if (chatAvatar) chatAvatar.src = DAVID_IDLE_SRC;
        setAvatarState('idle');
      }
    }

    // Fallback lines only - used when assistant_reply finds no scripted
    // match for what was typed, or the request itself fails.
    var FRED_PLACEHOLDER_REPLIES = [
      "Acknowledged.",
      "Noted. Standing by.",
      "Still coming online, operative. Full capability isn't live yet - try me again soon.",
      "Channel's quiet on my end right now. Give it another shot shortly.",
      "Logged. My response systems aren't fully wired up yet, but I'm listening.",
    ];

    var DAVID_IDLE_SRC = "{% static 'accounts/david_idle.gif' %}?v=3";
    var DAVID_FRAME1_SRC = "{% static 'accounts/david_frame1.png' %}?v=3";
    var DAVID_FRAME3_SRC = "{% static 'accounts/david_frame3.png' %}?v=3";
    var DAVID_FRAME4_SRC = "{% static 'accounts/david_frame4.png' %}?v=3";
    var DAVID_PLACEHOLDER_REPLIES = [
      "Woof!",
      "Bark bark - noted!",
      "Roof! Still getting my paws under me here, full replies coming soon.",
      "Woof woof - give me another minute to get set up properly.",
      "Roof roof! Hang tight a little longer - I'm still booting up my full conversation abilities, almost there, promise!",
    ];

    var activePersona = null;
    var fredReplyTimer = null;
    var davidReplyTimer = null;
    var davidFrame3Timer = null;
    var davidTalkInterval = null;
    // Bumped on every send and captured per-call so a reply fetch that's
    // still in flight when a newer message is sent (or the chat is
    // reset/closed) knows it's stale and quietly does nothing instead of
    // appending a late, out-of-order message.
    var fredRequestSeq = 0;
    var davidRequestSeq = 0;

    function clearFredTimers() {
      clearTimeout(fredReplyTimer);
      fredReplyTimer = null;
      fredChatAnimator.stop();
    }

    function clearDavidTimers() {
      davidChatAnimator.stop();
      clearTimeout(davidReplyTimer);
      clearTimeout(davidFrame3Timer);
      clearInterval(davidTalkInterval);
      davidReplyTimer = null;
      davidFrame3Timer = null;
      davidTalkInterval = null;
    }

    function resetChat() {
      clearFredTimers();
      clearDavidTimers();
      fredRequestSeq++;
      davidRequestSeq++;
      activePersona = null;
      if (chatThread) chatThread.innerHTML = '';
      if (chatInput) chatInput.value = '';
      if (chatName) chatName.textContent = '';
      if (chatAvatarWrap) chatAvatarWrap.classList.remove('is-idle', 'is-replying', 'persona-fred', 'persona-david');
    }

    // Avatar frame doubles as a status indicator - pulsing border while
    // idle, a steadier brighter glow while actually composing a reply.
    function setAvatarState(state) {
      if (!chatAvatarWrap) return;
      chatAvatarWrap.classList.toggle('is-idle', state === 'idle');
      chatAvatarWrap.classList.toggle('is-replying', state === 'replying');
    }

    function appendMessage(sender, text) {
      if (!chatThread) return;
      var msg = document.createElement('div');
      msg.className = 'ai-chat-msg ' + sender;
      if (sender === 'user') {
        var pfp;
        if (userPfpUrl) {
          pfp = document.createElement('img');
          pfp.className = 'ai-chat-msg-pfp';
          pfp.src = userPfpUrl;
          pfp.alt = '';
        } else {
          pfp = document.createElement('div');
          pfp.className = 'ai-chat-msg-pfp no-pic';
          pfp.textContent = '?';
        }
        msg.appendChild(pfp);
      }
      var bubble = document.createElement('div');
      bubble.className = 'ai-chat-bubble';
      bubble.textContent = text;
      msg.appendChild(bubble);
      chatThread.appendChild(msg);
      chatThread.scrollTop = chatThread.scrollHeight;
    }

    function playFredReply(userText, history) {
      clearFredTimers();
      var requestId = ++fredRequestSeq;
      var startedAt = Date.now();
      // start the "replying" sequence right away - don't wait on the
      // fetch, which is instant for scripted matches but can take
      // several seconds when it falls through to the AI
      fredChatAnimator.play(FRED_REPLY_SEQUENCE, false);
      setAvatarState('replying');
      fetchAssistantReply('fred', userText, history).then(function (matched) {
        var reply = matched || FRED_PLACEHOLDER_REPLIES[Math.floor(Math.random() * FRED_PLACEHOLDER_REPLIES.length)];
        // remembered even if the chat was closed meanwhile - it'll be
        // there next time F.R.E.D. is opened
        rememberMessage('fred', 'assistant', reply);
        if (requestId !== fredRequestSeq) return; // superseded or reset
        // simulated "typing" duration, scaled to reply length, minus
        // however long the fetch already took (an AI reply's wait
        // counts as typing) - well under the reply sequence's 13s total
        // so it always cuts the sequence short rather than running past it
        var typingMs = Math.max(0, Math.min(7000, Math.max(1500, reply.length * 60)) - (Date.now() - startedAt));
        fredReplyTimer = setTimeout(function () {
          if (requestId !== fredRequestSeq) return;
          appendMessage('assistant', reply);
          playFredRest();
        }, typingMs);
      });
    }

    function playDavidReply(userText, history) {
      clearDavidTimers();
      var requestId = ++davidRequestSeq;
      var startedAt = Date.now();
      // "talking" starts right away, same reasoning as F.R.E.D.'s
      // frame2 - don't wait on the fetch to start the animation
      var talkFrames = [DAVID_FRAME1_SRC, DAVID_FRAME4_SRC];
      var talkIdx = 0;
      if (chatAvatar) chatAvatar.src = talkFrames[talkIdx];
      davidTalkInterval = setInterval(function () {
        talkIdx = 1 - talkIdx;
        if (chatAvatar) chatAvatar.src = talkFrames[talkIdx];
      }, 350);
      setAvatarState('replying');

      fetchAssistantReply('david', userText, history).then(function (matched) {
        var reply = matched || DAVID_PLACEHOLDER_REPLIES[Math.floor(Math.random() * DAVID_PLACEHOLDER_REPLIES.length)];
        rememberMessage('david', 'assistant', reply); // same as F.R.E.D.'s
        if (requestId !== davidRequestSeq) return; // superseded or reset
        // simulated "typing" duration, scaled to reply length, so the
        // frame1/4 -> frame3 handoff is actually visible rather than
        // instant every time - minus however long the fetch already took,
        // same as F.R.E.D.'s
        var typingMs = Math.max(0, Math.min(9000, Math.max(1500, reply.length * 60)) - (Date.now() - startedAt));
        if (typingMs > 5000) {
          davidFrame3Timer = setTimeout(function () {
            if (requestId !== davidRequestSeq) return;
            clearInterval(davidTalkInterval);
            davidTalkInterval = null;
            if (chatAvatar) chatAvatar.src = DAVID_FRAME3_SRC;
          }, 5000);
        }
        davidReplyTimer = setTimeout(function () {
          if (requestId !== davidRequestSeq) return;
          clearInterval(davidTalkInterval);
          davidTalkInterval = null;
          appendMessage('assistant', reply);
          playDavidRest();
        }, typingMs);
      });
    }

    function sendMessage(text) {
      text = text.trim();
      if (!text || !activePersona) return;
      // history = the conversation BEFORE this message
      var history = recentHistory(activePersona);
      appendMessage('user', text);
      rememberMessage(activePersona, 'user', text);
      if (chatInput) chatInput.value = '';
      if (activePersona === 'fred') playFredReply(text, history);
      else if (activePersona === 'david') playDavidReply(text, history);
    }

    if (chatForm) {
      chatForm.addEventListener('submit', function (e) {
        e.preventDefault();
        sendMessage(chatInput ? chatInput.value : '');
      });
    }

    function setOpen(open) {
      widget.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (!open && picker && chatView) {
        // always land back on persona selection next time it's opened
        chatView.hidden = true;
        picker.hidden = false;
        resetChat();
      }
    }

    document.querySelectorAll('.ai-persona-option').forEach(function (btn) {
      var showName = function () { setTitlePersona(btn.getAttribute('aria-label')); };
      var clearName = function () { setTitlePersona(''); };
      btn.addEventListener('mouseenter', showName);
      btn.addEventListener('focus', showName);
      btn.addEventListener('mouseleave', clearName);
      btn.addEventListener('blur', clearName);
      btn.addEventListener('click', function () {
        // the picker hides on click, so mouseleave may never fire for it
        clearName();
        resetChat();
        activePersona = btn.getAttribute('data-persona');
        if (chatName) chatName.textContent = btn.getAttribute('aria-label');
        showSavedThread(activePersona);
        if (chatAvatarWrap) {
          chatAvatarWrap.classList.toggle('persona-fred', activePersona === 'fred');
          chatAvatarWrap.classList.toggle('persona-david', activePersona === 'david');
        }
        if (activePersona === 'fred') {
          playFredRest();
        } else {
          // idle GIF restarts fresh on every switch to him, or his nap
          // loop if on cooldown
          playDavidRest();
        }
        if (picker) picker.hidden = true;
        if (chatView) chatView.hidden = false;
        if (chatInput) chatInput.focus();
      });
    });
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (chatView) chatView.hidden = true;
        if (picker) picker.hidden = false;
        resetChat();
      });
    }

    toggle.addEventListener('click', function () {
      setOpen(!widget.classList.contains('open'));
    });
    closeBtn.addEventListener('click', function () {
      setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (!widget.classList.contains('open')) return;
      if (widget.contains(e.target)) return;
      setOpen(false);
    });
  })();

// ---- accounts/templates/_cutscene_engine.html ----
  window.TFL_Cutscene = (function () {
    function shuffle(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }

    function typeLine(el, text, delay, done) {
      el.textContent = '';
      var i = 0;
      (function next() {
        if (i < text.length) {
          el.textContent += text[i];
          i++;
          setTimeout(next, delay);
        } else if (done) {
          done();
        }
      })();
    }

    // Cycles a span through '.' -> '..' -> '...' a few times, like a real
    // loading indicator, instead of just displaying three static dots.
    function animateDots(dotsEl, done, cycles) {
      var frames = ['.', '..', '...'];
      var frame = 0;
      var cyclesLeft = cycles || 2;
      var tick = setInterval(function () {
        dotsEl.textContent = frames[frame % 3];
        frame++;
        if (frame % 3 === 0) {
          cyclesLeft--;
          if (cyclesLeft <= 0) {
            clearInterval(tick);
            dotsEl.textContent = '...';
            if (done) done();
          }
        }
      }, 220);
    }

    // Every "..." anywhere in a terminal line plays as an animated loading
    // indicator instead of static dots - text before/after it (if any,
    // e.g. "<Clearing Breach ...>"'s trailing ">") still types normally.
    function typeAnimatedLine(el, text, done, cycles) {
      var dotsAt = text.indexOf('...');
      if (dotsAt === -1) {
        typeLine(el, text, 30, done);
        return;
      }
      var prefix = text.slice(0, dotsAt);
      var suffix = text.slice(dotsAt + 3);
      var prefixEl = document.createElement('span');
      var dotsEl = document.createElement('span');
      var suffixEl = document.createElement('span');
      el.appendChild(prefixEl);
      el.appendChild(dotsEl);
      el.appendChild(suffixEl);
      typeLine(prefixEl, prefix, 30, function () {
        animateDots(dotsEl, function () {
          if (suffix) {
            typeLine(suffixEl, suffix, 30, done);
          } else if (done) {
            done();
          }
        }, cycles);
      });
    }

    // Rapidly scrambles el's own text into glitch characters for
    // durationMs, then empties it and hides it (display:none) - "glitch
    // out and disappear", not a smooth fade.
    function glitchOut(el, originalText, durationMs, done) {
      var glitchChars = '!@#$%^&*▓▒░<>/\\|~01';
      var stepMs = 40;
      var elapsed = 0;
      var tick = setInterval(function () {
        var scrambled = '';
        for (var i = 0; i < originalText.length; i++) {
          scrambled += Math.random() < 0.5
            ? originalText[i]
            : glitchChars[Math.floor(Math.random() * glitchChars.length)];
        }
        el.textContent = scrambled;
        elapsed += stepMs;
        if (elapsed >= durationMs) {
          clearInterval(tick);
          el.textContent = '';
          el.style.display = 'none';
          if (done) done();
        }
      }, stepMs);
    }

    // Same rapid character-scramble as glitchOut, but restores the
    // original text afterward instead of erasing/hiding it - a quick
    // "flicker of corruption" on text that needs to keep being there.
    function glitchFlicker(el, originalText, durationMs, done) {
      var glitchChars = '!@#$%^&*▓▒░<>/\\|~01';
      var stepMs = 30;
      var elapsed = 0;
      var tick = setInterval(function () {
        var scrambled = '';
        for (var i = 0; i < originalText.length; i++) {
          scrambled += Math.random() < 0.5
            ? originalText[i]
            : glitchChars[Math.floor(Math.random() * glitchChars.length)];
        }
        el.textContent = scrambled;
        elapsed += stepMs;
        if (elapsed >= durationMs) {
          clearInterval(tick);
          el.textContent = originalText;
          if (done) done();
        }
      }, stepMs);
    }

    // Steps el's text color through `colors` in order, intervalMs apart,
    // settling on the last one - a "glitching between colors" effect.
    function colorCycle(el, colors, intervalMs, done) {
      var i = 0;
      el.style.color = colors[0];
      var tick = setInterval(function () {
        i++;
        if (i >= colors.length) {
          clearInterval(tick);
          if (done) done();
          return;
        }
        el.style.color = colors[i];
      }, intervalMs);
    }

    return {
      shuffle: shuffle,
      typeLine: typeLine,
      animateDots: animateDots,
      typeAnimatedLine: typeAnimatedLine,
      glitchOut: glitchOut,
      glitchFlicker: glitchFlicker,
      colorCycle: colorCycle,
    };
  })();

// ---- accounts/templates/_logout_screen.html ----
  (function () {
    var overlay = document.getElementById('lo-overlay');
    var box = document.getElementById('lo-box');
    var rank = overlay.dataset.rank;
    var typeLine = window.TFL_Cutscene.typeLine;
    var glitchOut = window.TFL_Cutscene.glitchOut;
    var TYPE_MS = 45;
    var LOADING_MS = 5000;
    var playing = false;

    function addLine() {
      var el = document.createElement('div');
      el.className = 'lo-line';
      box.appendChild(el);
      return el;
    }

    // Step 1: "Loading." -> ".." -> "..." on a loop while the bar fills.
    function playLoading(done) {
      var label = addLine();
      label.classList.add('lo-loading');
      var bar = document.createElement('div');
      bar.className = 'lo-bar';
      var fill = document.createElement('div');
      fill.className = 'lo-bar-fill';
      bar.appendChild(fill);
      box.appendChild(bar);

      var frames = ['Loading.', 'Loading..', 'Loading...'];
      var frame = 0;
      label.textContent = frames[0];
      var tick = setInterval(function () {
        frame++;
        label.textContent = frames[frame % 3];
      }, 400);
      // Next frame, so the 0 -> 100% width change actually transitions.
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { fill.style.width = '100%'; });
      });
      setTimeout(function () {
        clearInterval(tick);
        box.textContent = '';
        done();
      }, LOADING_MS);
    }

    // Step 2: the warning line, held 3s, then glitched away.
    function playWarning(done) {
      var text = 'We are always watching.';
      var line = addLine();
      typeLine(line, text, TYPE_MS, function () {
        setTimeout(function () {
          glitchOut(line, text, 700, function () {
            box.textContent = '';
            done();
          });
        }, 3000);
      });
    }

    // Step 3: the sign-off lines, one at a time - each disappears 3s
    // after it's fully typed, then the next one types.
    function playSignOff(done) {
      var lines = ['{Logout executed}', '{See you soon ' + rank + '}', '<Connection terminated>'];
      var i = 0;
      (function next() {
        if (i >= lines.length) {
          setTimeout(done, 300);
          return;
        }
        var text = lines[i++];
        typeLine(addLine(), text, TYPE_MS, function () {
          setTimeout(function () {
            box.textContent = '';
            next();
          }, 3000);
        });
      })();
    }

    function play(done) {
      if (playing) return;
      playing = true;
      box.textContent = '';
      overlay.classList.add('lo-active');
      playLoading(function () {
        playWarning(function () {
          playSignOff(done);
        });
      });
    }

    // Director-only preview (cheat code in _role_cutscenes.html): the full
    // screen with NO logout - the overlay just closes at the end.
    function preview() {
      play(function () {
        overlay.classList.remove('lo-active');
        box.textContent = '';
        playing = false;
      });
    }
    window.TFL_LogoutScreen = { preview: preview };

    // Pressing Back after logging out can restore this page from the
    // browser's back/forward cache with the overlay still up and nothing
    // left running - reset it so the page isn't stuck on a black screen.
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      overlay.classList.remove('lo-active');
      box.textContent = '';
      playing = false;
    });

    document.querySelectorAll('form.tfl-logout-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (playing || !confirm('Are you sure you WANT to logout?')) return;
        // form.submit() skips the submit event, so this doesn't loop.
        play(function () { form.submit(); });
      });
    });
  })();

// ---- accounts/templates/_nav_mail_icons.html ----
  (function () {
    var trigger = document.getElementById('mail-nav-trigger');
    var panel = document.getElementById('mail-nav-dropdown');
    if (!trigger || !panel) return;
    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !panel.classList.contains('open');
      document.querySelectorAll('.dropdown-panel.open').forEach(function (p) { p.classList.remove('open'); });
      document.querySelectorAll('.nav-icon-btn.open').forEach(function (t) { t.classList.remove('open'); });
      if (willOpen) { panel.classList.add('open'); trigger.classList.add('open'); }
    });
    document.addEventListener('click', function () {
      panel.classList.remove('open');
      trigger.classList.remove('open');
    });
  })();

// ---- accounts/templates/_profile_edit_panel.html ----
  // Profile picture picking, with an optional crop/zoom step.
  //
  // If the picked image already fits within TARGET_SIZE in both
  // dimensions, it's used as-is (small uploads shouldn't be forced
  // through an extra step). Otherwise the crop tool (markup + CSS above)
  // is shown: drag the square to reposition it, drag the corner handle to
  // resize it (this is the "adjust the size" step - a smaller box zooms
  // in tighter on the image), and the live canvas mirrors exactly what
  // will be saved. The actual crop happens at submit time: the selected
  // region is drawn onto an offscreen TARGET_SIZE x TARGET_SIZE canvas
  // and that becomes the file that gets uploaded, so the server always
  // receives an already-square, already-reasonably-sized image no matter
  // how large or oddly-shaped the original was.
  (function () {
    var TARGET_SIZE = 400;  // saved crop is square, TARGET_SIZE x TARGET_SIZE
    var MIN_BOX = 40;       // smallest the crop square can be dragged down to

    var input = document.getElementById('{{ edit_form.profile_picture.id_for_label }}');
    var preview = document.getElementById('photo-preview');
    var cropTool = document.getElementById('crop-tool');
    var stage = document.getElementById('crop-stage');
    var sourceImg = document.getElementById('crop-source-img');
    var box = document.getElementById('crop-box');
    var handle = document.getElementById('crop-handle');
    var liveCanvas = document.getElementById('crop-live-canvas');
    var form = input ? input.closest('form') : null;
    if (!input || !preview || !cropTool || !stage || !sourceImg || !box || !handle || !liveCanvas || !form) return;

    var liveCtx = liveCanvas.getContext('2d');
    var cropActive = false;   // true once the current file needs cropping
    var displayedW = 0, displayedH = 0;  // rendered <img> size, in CSS px
    var cropX = 0, cropY = 0, cropSize = 0;  // crop box, in the same CSS px

    function clamp(value, min, max) {
      return Math.min(Math.max(value, min), max);
    }

    function positionBox() {
      box.style.left = cropX + 'px';
      box.style.top = cropY + 'px';
      box.style.width = cropSize + 'px';
      box.style.height = cropSize + 'px';
    }

    function drawInto(ctx, size) {
      // sourceImg is drawn at its natural resolution regardless of how
      // small/large it's displayed on the page, so scale the on-screen
      // crop box back into natural-pixel coordinates first.
      var scale = sourceImg.naturalWidth / displayedW;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(
        sourceImg,
        cropX * scale, cropY * scale, cropSize * scale, cropSize * scale,
        0, 0, size, size
      );
    }

    function updatePreview() {
      drawInto(liveCtx, liveCanvas.width);
    }

    function startDrag(e, onMove) {
      e.preventDefault();
      e.stopPropagation();
      var pointerId = e.pointerId;
      var startX = e.clientX, startY = e.clientY;
      var moveHandler = function (ev) { onMove(ev.clientX - startX, ev.clientY - startY); };
      var upHandler = function () {
        document.removeEventListener('pointermove', moveHandler);
        document.removeEventListener('pointerup', upHandler);
      };
      document.addEventListener('pointermove', moveHandler);
      document.addEventListener('pointerup', upHandler);
    }

    // Drag the box itself to reposition it.
    box.addEventListener('pointerdown', function (e) {
      var startLeft = cropX, startTop = cropY;
      startDrag(e, function (dx, dy) {
        cropX = clamp(startLeft + dx, 0, displayedW - cropSize);
        cropY = clamp(startTop + dy, 0, displayedH - cropSize);
        positionBox();
        updatePreview();
      });
    });

    // Drag the corner handle to resize (box stays square, top-left anchored).
    handle.addEventListener('pointerdown', function (e) {
      var startSize = cropSize;
      startDrag(e, function (dx, dy) {
        var delta = Math.max(dx, dy);
        var maxSize = Math.min(displayedW - cropX, displayedH - cropY);
        cropSize = clamp(startSize + delta, MIN_BOX, maxSize);
        positionBox();
        updatePreview();
      });
    });

    function setupCropFor(dataUrl) {
      cropTool.style.display = 'block';
      sourceImg.onload = function () {
        // Read the rendered size now that the (previously hidden) crop
        // tool is actually visible and laid out.
        displayedW = sourceImg.clientWidth;
        displayedH = sourceImg.clientHeight;
        var square = Math.min(displayedW, displayedH);
        cropSize = square;
        cropX = (displayedW - square) / 2;
        cropY = (displayedH - square) / 2;
        positionBox();
        updatePreview();
      };
      sourceImg.src = dataUrl;
    }

    input.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var dataUrl = ev.target.result;
        var probe = new Image();
        probe.onload = function () {
          if (probe.naturalWidth <= TARGET_SIZE && probe.naturalHeight <= TARGET_SIZE) {
            // Already small enough - just preview it, no cropping needed.
            cropActive = false;
            cropTool.style.display = 'none';
            preview.src = dataUrl;
            preview.style.display = 'block';
          } else {
            cropActive = true;
            preview.style.display = 'none';
            setupCropFor(dataUrl);
          }
        };
        probe.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });

    form.addEventListener('submit', function (e) {
      if (!cropActive) return;  // small image, uploaded as picked - nothing to do
      e.preventDefault();
      var outCanvas = document.createElement('canvas');
      outCanvas.width = TARGET_SIZE;
      outCanvas.height = TARGET_SIZE;
      drawInto(outCanvas.getContext('2d'), TARGET_SIZE);
      outCanvas.toBlob(function (blob) {
        var croppedFile = new File([blob], 'profile_picture.jpg', { type: 'image/jpeg' });
        var dataTransfer = new DataTransfer();
        dataTransfer.items.add(croppedFile);
        input.files = dataTransfer.files;
        form.submit();  // the real DOM submit() - bypasses this listener, no loop
      }, 'image/jpeg', 0.9);
    });
  })();

// ---- accounts/templates/_retro_countdown.html ----
  // One shared ticker for every .retro-countdown on the page, however
  // many times this partial gets included.
  (function () {
    if (window.retroCountdownStarted) return;
    window.retroCountdownStarted = true;

    function pad(n) { return n < 10 ? '0' + n : String(n); }

    function tick() {
      document.querySelectorAll('.retro-countdown').forEach(function (el) {
        var clock = el.querySelector('.retro-countdown-clock');
        if (!clock) return;
        // server clock minus this browser's clock, measured once
        if (el.serverOffset === undefined) el.serverOffset = Number(el.dataset.now) * 1000 - Date.now();
        var left = Math.floor((Number(el.dataset.expires) * 1000 - (Date.now() + el.serverOffset)) / 1000);
        if (left <= 0) {
          clock.textContent = 'EXPIRED';
          el.classList.add('is-expired');
          return;
        }
        var days = Math.floor(left / 86400);
        var hours = Math.floor((left % 86400) / 3600);
        var minutes = Math.floor((left % 3600) / 60);
        clock.textContent = days + 'D ' + pad(hours) + ':' + pad(minutes) + ':' + pad(left % 60);
      });
    }

    function start() {
      tick();
      setInterval(tick, 1000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  })();

// ---- accounts/templates/_role_cutscenes.html ----
  (function () {
    var overlay = document.getElementById('rc-overlay');
    if (!overlay) return;
    var linesEl = document.getElementById('rc-lines');
    var finalEl = document.getElementById('rc-final');
    var typeLine = window.TFL_Cutscene.typeLine;
    var typeAnimatedLine = window.TFL_Cutscene.typeAnimatedLine;
    var glitchOut = window.TFL_Cutscene.glitchOut;
    var glitchFlicker = window.TFL_Cutscene.glitchFlicker;
    var colorCycle = window.TFL_Cutscene.colorCycle;

    var playing = false;

    function appendLine(container) {
      var el = document.createElement('div');
      container.appendChild(el);
      return el;
    }

    function typeSequence(container, lines, done) {
      var i = 0;
      (function next() {
        if (i >= lines.length) { if (done) done(); return; }
        var el = appendLine(container);
        typeAnimatedLine(el, lines[i], function () {
          i++;
          setTimeout(next, 350);
        });
      })();
    }

    function finish(delayBeforeFade) {
      setTimeout(function () {
        overlay.classList.add('rc-fade');
        setTimeout(function () {
          overlay.classList.remove('rc-active', 'rc-fade');
          playing = false;
        }, 500);
      }, delayBeforeFade);
    }

    function resetOverlay() {
      linesEl.innerHTML = '';
      finalEl.style.display = 'none';
      finalEl.style.color = '';
      finalEl.style.textShadow = '';
      finalEl.textContent = '';
      overlay.classList.remove('rc-fade');
      overlay.classList.add('rc-active');
    }

    // agent_create - a brand-new Agent account's very first login (see
    // accounts.signals.queue_role_cutscene_on_login). Three red lines,
    // then everything clears and a green "Welcome" line shows.
    function playAgentCreate(username) {
      if (playing) return;
      playing = true;
      resetOverlay();
      var lines = ['>:Reading information ...', '<:Uploading Data ...', '^: Data Uploaded ...'];
      typeSequence(linesEl, lines, function () {
        setTimeout(function () {
          linesEl.innerHTML = '';
          finalEl.style.display = 'block';
          typeAnimatedLine(finalEl, '[Welcome Agent ' + username + ']', function () {
            finish(1200);
          });
        }, 500);
      });
    }

    // agent_login - an Agent account's regular (non-first) login. The
    // first two lines stay red and stay on screen (no clearing); the
    // final "[Approved! ...]" line is green, like agent_create's own
    // final line.
    function playAgentLogin(username) {
      if (playing) return;
      playing = true;
      resetOverlay();
      var lines = ['>:Proccessing Data ...', '<:Searching ...'];
      typeSequence(linesEl, lines, function () {
        var el = appendLine(linesEl);
        el.style.color = '#33ff5b';
        el.style.textShadow = '0 0 8px #33ff5b, 0 0 20px #0e6621';
        typeAnimatedLine(el, '[Approved! Welcome back Agent ' + username + ']', function () {
          finish(1200);
        });
      });
    }

    // guest_create - a brand-new Guest ("Hacker") account's first login
    // (guest_register_view logs a guest in immediately on creation, so
    // this is their very first page load). The most elaborate of the
    // bunch: a line that glitches out and vanishes after 6 loading
    // cycles, a switch to green, that green line glitching through
    // red/white/orange/yellow, then a held countdown line that swaps to
    // a second, red one.
    function playGuestCreate() {
      if (playing) return;
      playing = true;
      resetOverlay();

      var line1 = appendLine(linesEl);
      typeAnimatedLine(line1, '>:Reading Information ...', function () {
        var line2 = appendLine(linesEl);
        typeAnimatedLine(line2, '<:Uploading Data ...', function () {
          glitchOut(line2, '<:Uploading Data ...', 500, function () {
            var line3 = appendLine(linesEl);
            typeAnimatedLine(line3, '>*New Directive ...', function () {
              var line4 = appendLine(linesEl);
              typeAnimatedLine(line4, '^Uploading Infiltration.exe ...', function () {
                setTimeout(function () {
                  linesEl.innerHTML = '';
                  finalEl.style.display = 'block';
                  finalEl.style.color = '#33ff5b';
                  finalEl.style.textShadow = '0 0 8px #33ff5b, 0 0 20px #0e6621';
                  typeLine(finalEl, '[Virus uploaded successfully]', 30, function () {
                    finalEl.style.textShadow = 'none';
                    colorCycle(finalEl, ['red', 'white', 'orange', 'yellow'], 180, function () {
                      setTimeout(function () {
                        finalEl.innerHTML = '';
                        typeLine(finalEl, '?: "You have in total of 07:00:00"', 25, function () {
                          setTimeout(function () {
                            // Fixed hex, not var(--red-bright)/var(--red)/
                            // var(--red-dim) - see .rc-box's comment above
                            // on why cutscene text never follows the theme.
                            finalEl.style.color = '#ff1a1a';
                            finalEl.style.textShadow = '0 0 8px #cc0000, 0 0 16px #660000';
                            // Instant swap, not typed - the hold ends and
                            // the new value is just already there.
                            finalEl.textContent = '?: "You have in total of 06:23:59:59"';
                            finish(1200);
                          }, 5000);
                        });
                      }, 400);
                    });
                  });
                }, 400);
              });
            });
          });
        }, 6);
      });
    }

    // guest_login - a returning Guest's regular (non-first) login.
    // activeGuestTrialRemaining defaults to the real computed trial
    // countdown for the account actually logging in (see home_view's
    // guest_trial_remaining); the Director's cheat code below overrides
    // it with a placeholder since the Director isn't really a guest.
    var activeGuestTrialRemaining = '{{ guest_trial_remaining|default:"" }}';

    function playGuestLogin() {
      if (playing) return;
      playing = true;
      resetOverlay();
      var trialRemaining = activeGuestTrialRemaining || '0:00:00';

      var line1 = appendLine(linesEl);
      typeLine(line1, '>:Reading', 30, function () {
        // Glitches right as "ading" (the tail of "Reading") finishes
        // typing, then the rest types on in yellow instead of red.
        glitchFlicker(line1, '>:Reading', 210, function () {
          line1.style.color = 'yellow';
          var rest = ' Informat';
          var i = 0;
          (function typeRest() {
            if (i < rest.length) {
              line1.textContent += rest[i];
              i++;
              setTimeout(typeRest, 30);
              return;
            }
            setTimeout(function () {
              linesEl.innerHTML = '';
              var line2 = appendLine(linesEl);
              line2.style.color = 'yellow';
              typeAnimatedLine(line2, '?: "You\'re back ..."', function () {
                setTimeout(function () {
                  linesEl.innerHTML = '';
                  var line3 = appendLine(linesEl);
                  line3.style.color = 'yellow';
                  typeLine(line3, '?: "You have ' + trialRemaining + ' Left, be careful."', 25, function () {
                    setTimeout(function () {
                      linesEl.innerHTML = '';
                      finalEl.style.display = 'block';
                      typeLine(finalEl, '[Access Granted]', 30, function () {
                        colorCycle(finalEl, ['#33ff5b', 'yellow', 'red', 'yellow'], 180, function () {
                          finish(1200);
                        });
                      });
                    }, 5000);
                  });
                }, 5000);
              });
            }, 300);
          })();
        });
      });
    }

    // admin_login - an Admin account's login. Stays red/retro throughout
    // (no color changes anywhere, per the spec) - a terminal lockout,
    // then the Director personally stepping in via a simulated chat
    // message (real Director pfp - see activeDirectorPfpUrl), then
    // access granted.
    var activeDirectorPfpUrl = '{{ director_profile_picture_url|default:"" }}';

    function playAdminLogin(username) {
      if (playing) return;
      playing = true;
      resetOverlay();

      var lockoutLines = [
        '>:Reading Information ...',
        '<:Your Information has been locked',
        '<:Error 999',
        '<:Send Pass Key Immediately.',
      ];
      typeSequence(linesEl, lockoutLines, function () {
        setTimeout(function () {
          linesEl.innerHTML = '';
          var chatLines = [
            'Handled.',
            'Uploaded an overwrite .exe so you can progress.',
            "I'll be watching...",
          ];
          var i = 0;
          (function nextChat() {
            if (i >= chatLines.length) {
              setTimeout(function () {
                linesEl.innerHTML = '';
                var finalLine = appendLine(linesEl);
                typeLine(finalLine, '[Access Granted Admin ' + username + ']', 30, function () {
                  finish(1200);
                });
              }, 600);
              return;
            }
            var row = document.createElement('div');
            row.className = 'rc-chat-row';
            var avatar;
            if (activeDirectorPfpUrl) {
              avatar = document.createElement('img');
              avatar.className = 'rc-chat-avatar';
              avatar.src = activeDirectorPfpUrl;
            } else {
              avatar = document.createElement('div');
              avatar.className = 'rc-chat-avatar rc-chat-noavatar';
              avatar.textContent = '?';
            }
            var textEl = document.createElement('span');
            row.appendChild(avatar);
            row.appendChild(textEl);
            linesEl.appendChild(row);
            typeAnimatedLine(textEl, 'Director: "' + chatLines[i] + '"', function () {
              i++;
              setTimeout(nextChat, 500);
            });
          })();
        }, 500);
      });
    }

    // director_login - the Director's own login. Shortest of the six:
    // stays red throughout except the final line, which switches green.
    function playDirectorLogin() {
      if (playing) return;
      playing = true;
      resetOverlay();

      var line1 = appendLine(linesEl);
      typeAnimatedLine(line1, '>:Reading Information ...', function () {
        setTimeout(function () {
          linesEl.innerHTML = '';
          var line2 = appendLine(linesEl);
          typeLine(line2, "<:Oh, It's you.", 30, function () {
            setTimeout(function () {
              linesEl.innerHTML = '';
              finalEl.style.display = 'block';
              finalEl.style.color = '#33ff5b';
              finalEl.style.textShadow = '0 0 8px #33ff5b, 0 0 20px #0e6621';
              typeLine(finalEl, '[Level 10 Access level Granted.]', 30, function () {
                finish(1200);
              });
            }, 500);
          });
        }, 500);
      });
    }

    var CUTSCENES = {
      agent_create: playAgentCreate,
      agent_login: playAgentLogin,
      guest_create: playGuestCreate,
      guest_login: playGuestLogin,
      admin_login: playAdminLogin,
      director_login: playDirectorLogin,
    };

    // Real trigger: home_view queues the key in session, popped into
    // role_cutscene_to_play on the one page load right after login - but
    // it only plays once the "BE ADVISED" rules gate has actually been
    // agreed to and dismissed (see home.html), not immediately on load.
    var pendingKey = '{{ role_cutscene_to_play|default:"" }}';
    var pendingUsername = '{{ user.username|default:"" }}';
    if (pendingKey && CUTSCENES[pendingKey]) {
      var proceedBtn = document.getElementById('rules-proceed');
      var checkbox = document.getElementById('rules-checkbox');
      if (proceedBtn) {
        proceedBtn.addEventListener('click', function () {
          if (checkbox && !checkbox.checked) return;
          CUTSCENES[pendingKey](pendingUsername);
        });
      } else {
        // No rules gate on this page (shouldn't normally happen - only
        // home_view ever sets role_cutscene_to_play) - play anyway rather
        // than silently losing it.
        CUTSCENES[pendingKey](pendingUsername);
      }
    }

    {% if user.is_director %}
    // Director-only preview: each cheat code below, typed into any text
    // field or textarea anywhere on the site, plays its cutscene
    // immediately using the Director's own username - same broad
    // trigger shape as C1's "!cmd_C1". One entry per cutscene; adding a
    // new one is just another line here.
    var TEXT_INPUT_TYPES = ['text', 'search', 'email', 'url', ''];
    var directorUsername = '{{ user.username }}';
    // Guarded with an actual if-tag below (not just the `|default`
    // filter) since calling .url on an ImageField with no file raises,
    // it doesn't just come back empty - same pattern profile.html uses.
    var directorOwnPfpUrl = '{% if user.profile_picture %}{{ user.profile_picture.url }}{% endif %}';
    // "!cmd_?" - not a cutscene, a 10-second display-only reference
    // panel listing every cheat code above. Doesn't touch `playing` at
    // all - it can show regardless of whether a cutscene happens to be
    // running, they're entirely separate overlays.
    var helpOverlay = document.getElementById('rc-help-overlay');
    function showCheatCodeHelp() {
      if (!helpOverlay) return;
      helpOverlay.classList.remove('rc-help-fade');
      helpOverlay.classList.add('rc-help-active');
      setTimeout(function () {
        helpOverlay.classList.add('rc-help-fade');
        setTimeout(function () {
          helpOverlay.classList.remove('rc-help-active', 'rc-help-fade');
        }, 400);
      }, 10000);
    }

    var CHEAT_CODES = {
      '!cmd_CAgent': function () { playAgentCreate(directorUsername); },
      '!cmd_CAgentLogin': function () { playAgentLogin(directorUsername); },
      '!cmd_CGuest': function () { playGuestCreate(); },
      '!cmd_CGuestLogin': function () { activeGuestTrialRemaining = '6:23:45'; playGuestLogin(); },
      '!cmd_CAdminLogin': function () { activeDirectorPfpUrl = directorOwnPfpUrl; playAdminLogin(directorUsername); },
      '!cmd_CDirector': function () { playDirectorLogin(); },
      // Lives in _logout_screen.html (included later, so looked up at call time).
      '!cmd_LoggingOut': function () { if (window.TFL_LogoutScreen) window.TFL_LogoutScreen.preview(); },
      // The tutorial always starts on Home: go there with ?tutorial=1 and
      // _tutorial.html plays it once the page loads.
      '!cmd_tutorial': function () { window.location.href = '{% url "home" %}?tutorial=1'; },
      '!cmd_?': function () { showCheatCodeHelp(); },
    };

    // "!Token_<amount>" - the one cheat code that isn't just a client-side
    // preview. Matched separately from CHEAT_CODES above since the
    // amount varies (can't be a fixed object key).
    var TOKEN_CHEAT_RE = /^!Token_(\d{1,7})$/i;
    var tokenToast = document.getElementById('rc-token-toast');
    var tokenToastTimer = null;
    function showTokenToast(message, success) {
      if (!tokenToast) return;
      tokenToast.textContent = message;
      tokenToast.classList.toggle('rc-token-toast-error', !success);
      tokenToast.classList.add('rc-token-toast-active');
      if (tokenToastTimer) clearTimeout(tokenToastTimer);
      tokenToastTimer = setTimeout(function () {
        tokenToast.classList.remove('rc-token-toast-active');
      }, 3000);
    }
    function tokenCheatCsrf() {
      // Self-contained rather than relying on base.html's TFL_getCookie -
      // this partial is included before that script runs (both here and
      // in home.html, which doesn't extend base.html at all), so load
      // order can't be relied on.
      var match = document.cookie.match('(^|;)\\s*csrftoken\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }
    function grantTokensViaCheatCode(amount) {
      fetch('{% url "director_grant_tokens" %}', {
        method: 'POST',
        headers: {
          'X-CSRFToken': tokenCheatCsrf(),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'amount=' + encodeURIComponent(amount),
      })
        .then(function (r) {
          return r.json().then(function (data) { return { ok: r.ok, data: data }; });
        })
        .then(function (res) {
          if (res.ok) {
            showTokenToast('+' + res.data.amount + ' CIPHER TOKENS', true);
            // Live-update any balance already on the page (nav dropdown,
            // Store page token-square) without a full reload.
            document.querySelectorAll('.token-amount').forEach(function (el) {
              el.textContent = res.data.balance;
            });
          } else {
            showTokenToast(res.data.error || 'TOKEN GRANT FAILED', false);
          }
        })
        .catch(function () { showTokenToast('TOKEN GRANT FAILED', false); });
    }

    document.addEventListener('input', function (e) {
      var el = e.target;
      var isTextField = el.tagName === 'TEXTAREA'
        || (el.tagName === 'INPUT' && TEXT_INPUT_TYPES.indexOf(el.type) !== -1);
      if (!isTextField) return;
      var handler = CHEAT_CODES[el.value];
      if (handler) {
        el.value = '';
        handler();
        return;
      }
      var tokenMatch = TOKEN_CHEAT_RE.exec(el.value);
      if (tokenMatch) {
        el.value = '';
        grantTokensViaCheatCode(parseInt(tokenMatch[1], 10));
      }
    });
    {% endif %}
  })();

// ---- accounts/templates/_secret_cutscene.html ----
  (function () {
    var overlay = document.getElementById('sc-overlay');
    if (!overlay) return;
    var linesEl = document.getElementById('sc-lines');
    var dumpEl = document.getElementById('sc-dump');
    var clearingEl = document.getElementById('sc-clearing');
    var finalEl = document.getElementById('sc-final');
    var userRole = '{{ user.role|default:"Agent" }}';

    // Lore flavor text for the "breach" dump - agents/hackers chasing
    // The Truth, rumors of a King, the Creator, factions, brainwashed
    // militias, corruption. A random subset plays each time, shuffled,
    // so no two breaches read quite the same.
    var LORE_LINES = [
      '[AGENT-004] still searching for The Truth...',
      '[HACKER-119] intercepted: "the Truth is not what they tell you"',
      'rumor log: a King rules above the Director - unconfirmed',
      'archive fragment: "the Creator built this place, then vanished"',
      'faction report: Obsidian Circle vs. Ashen Guard, active',
      'militia unit 7 flagged for brainwashing protocol',
      'corruption detected in Admin ledger, root cause unknown',
      'signal: "they are not who they say they are"',
      'tracing the King\'s bloodline... incomplete',
      'hacker collective F.R.E.D. still active, still watching',
      'agents dispatched to locate the Creator\'s first Directive',
      'militia recruits reporting memory gaps after induction',
      'faction Ashen Guard denies all militia involvement',
      'corruption index climbing in Sector 9',
      'unverified: the King and the Creator are the same person',
      'agents warned: The Truth is fragmented across 7 accounts',
      'hacker broadcast jammed mid-transmission',
      'Director override attempted... access denied',
    ];

    var playing = false;
    var shuffle = window.TFL_Cutscene.shuffle;
    var typeAnimatedLine = window.TFL_Cutscene.typeAnimatedLine;

    function play() {
      if (playing) return;
      playing = true;
      linesEl.innerHTML = '';
      dumpEl.innerHTML = '';
      clearingEl.style.display = 'none';
      clearingEl.textContent = '';
      finalEl.style.display = 'none';
      finalEl.textContent = '';
      overlay.classList.remove('sc-fade');
      overlay.classList.add('sc-active');

      var header = ['loading ...', '>/Directive_exe ...', '^Transmission message ...', ':"I am always watching."'];
      var headerIndex = 0;

      function nextHeaderLine() {
        if (headerIndex >= header.length) {
          setTimeout(runDump, 500);
          return;
        }
        var lineEl = document.createElement('div');
        linesEl.appendChild(lineEl);
        typeAnimatedLine(lineEl, header[headerIndex], function () {
          headerIndex++;
          setTimeout(nextHeaderLine, 350);
        });
      }

      // Floods the ENTIRE page with scrolling code (see .sc-dump's
      // fixed/full-viewport CSS) - cycles through a reshuffled LORE_LINES
      // repeatedly rather than just 10 lines, so it actually fills and
      // keeps filling the screen like a real terminal takeover, not a
      // small bounded panel.
      function runDump() {
        dumpEl.innerHTML = '';
        dumpEl.classList.add('sc-dump-active');
        var TOTAL_LINES = 90;
        var pool = shuffle(LORE_LINES);
        var poolIndex = 0;
        var i = 0;
        var tick = setInterval(function () {
          if (i >= TOTAL_LINES) {
            clearInterval(tick);
            cutToClearing();
            return;
          }
          if (poolIndex >= pool.length) {
            pool = shuffle(LORE_LINES);
            poolIndex = 0;
          }
          var row = document.createElement('div');
          row.textContent = pool[poolIndex];
          poolIndex++;
          dumpEl.appendChild(row);
          dumpEl.scrollTop = dumpEl.scrollHeight;
          i++;
        }, 40);
      }

      // The whole flood (and the header text sitting underneath it)
      // vanishes at once, instantly - no fade - right before Clearing
      // Breach appears.
      function cutToClearing() {
        dumpEl.classList.remove('sc-dump-active');
        dumpEl.innerHTML = '';
        linesEl.innerHTML = '';
        runClearing();
      }

      function runClearing() {
        clearingEl.style.display = 'block';
        typeAnimatedLine(clearingEl, '<Clearing Breach ...>', function () {
          setTimeout(runFinal, 500);
        });
      }

      function runFinal() {
        finalEl.style.display = 'block';
        typeAnimatedLine(finalEl, '{All cleared! proceed (' + userRole + ')}', function () {
          setTimeout(function () {
            overlay.classList.add('sc-fade');
            setTimeout(function () {
              overlay.classList.remove('sc-active', 'sc-fade');
              playing = false;
            }, 500);
          }, 1200);
        });
      }

      nextHeaderLine();
    }

    // Trigger 1: switching back to this browser tab is a 1/100 roll.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Math.random() < 0.01) {
        play();
      }
    });

    {% if user.is_director %}
    // Trigger 2: Director-only cheat code, typed into ANY text field or
    // textarea anywhere on the site (mail compose, bio, report reason,
    // a username search, ...) - bypasses the 1/100 roll entirely.
    var CMD_TRIGGER = '!cmd_C1';
    var TEXT_INPUT_TYPES = ['text', 'search', 'email', 'url', ''];
    document.addEventListener('input', function (e) {
      var el = e.target;
      var isTextField = el.tagName === 'TEXTAREA'
        || (el.tagName === 'INPUT' && TEXT_INPUT_TYPES.indexOf(el.type) !== -1);
      if (!isTextField) return;
      if (el.value === CMD_TRIGGER) {
        el.value = '';
        play();
      }
    });
    {% endif %}
  })();

// ---- accounts/templates/_tutorial.html ----
  (function () {
    // page: which page a step lives on (Django url name) - no page means
    // any page. waitForClick: only a click on the target continues, and it
    // follows the target's link to the next page. optional: skipped when
    // the target isn't there (e.g. no Forum posts yet).
    var STEPS = [ {
      label: '// BRIEFING',
      page: 'home',
      target: null,
      text: "Welcome to The Far Lands, Agent. Let's get you briefed.",
    },
    {
      label: '// BANNERS',
      page: 'home',
      target: '#tut-banner',
      text: "These are the banners. They change with the seasons, " +
      "or whenever the Director's mood shifts. Keep an eye on them.",
    },
    {
      label: '// FEATURED',
      page: 'home',
      target: '#tut-featured',
      scrollHint: 'Scroll down, Agent.',
      text: "This is featured content for The Far Lands. Every update to the game " +
      "appears here, showing it's latest and newest build.",
    },
    {
      label: '// NAVIGATION',
      page: 'home',
      target: '#tut-nav',
      text: "This is your navigation bar. HOME, FORUM, UPDATES, SOCIALS & SUPPORT " +
      "and STORE: every part of The Far Lands is one click away from up here.",
    },
    {
      label: '// FORUM',
      page: 'home',
      target: '#tut-nav-forum',
      waitForClick: true,
      hint: '[ CLICK FORUM TO CONTINUE ]',
      text: "Next stop: the Forum. Click FORUM, Agent.",
    },
    {
      label: '// FORUM',
      page: 'forum',
      target: '#tut-forum-header',
      text: "Welcome to the Forum. Official transmissions from the Director land here: " +
      "news, reveals and game updates.",
    },
    {
      label: '// SEARCH',
      page: 'forum',
      target: '#tut-forum-search',
      text: "Looking for something? Search by keyword or date, and sort by newest or oldest.",
    },
    {
      label: '// EXCLUSIVE',
      page: 'forum',
      target: '#tut-forum-vip',
      text: "VIP members can flip this switch to see Exclusive posts. " +
      "Locked? VIP from the Store unlocks it.",
    },
    {
      label: '// REACTIONS',
      page: 'forum',
      target: '#tut-forum-react',
      optional: true,
      text: "React to a transmission. Let the Director know what you think.",
    },
    {
      label: '// COMMENTS',
      page: 'forum',
      target: '#tut-forum-comments',
      optional: true,
      text: "Open the comment section to join the conversation. " +
      "Type @ and a codename to mention another user.",
    },
    // The rest of the site, pointed at from the Forum page's nav bar.
    {
      label: '// UPDATES',
      page: 'forum',
      target: '#tut-nav-updates',
      text: "Check in here for major updates: changes to the website, progress on " +
      "the game, and news from the Admin and Development teams.",
    },
    {
      label: '// STORE',
      page: 'forum',
      target: '#tut-nav-store',
      text: "This is the Store. Cipher Tokens are the site's currency: spend them on " +
      "VIP Membership to unlock Exclusive posts, background themes and more.",
    },
    {
      label: '// PROFILE',
      page: 'forum',
      target: '#tut-nav-profile',
      text: "This is your file, Agent. Set your profile picture, alias and bio, and " +
      "see your rank. Other users can view your profile and message you from it.",
    },
    {
      label: '// MAIL',
      page: 'forum',
      target: '#mail-nav-trigger',
      text: "Your inbox. Messages, site updates, friends and fan letters all arrive " +
      "here. Use Social to chat with other users, Saved to keep important messages, " +
      "and Cipher Tokens to check your token history.",
    },
    {
      label: '// SETTINGS',
      page: 'forum',
      target: '#tut-nav-settings',
      text: "Your controls. Edit your profile, manage Blocked users, choose " +
      "Notifications, replay Cutscenes and manage your VIP membership.",
    },
    {
      label: '// CHAT',
      page: 'forum',
      target: ['#ai-assistant-toggle', '#ai-assistant-panel'],
      text: "Need help? David and F.R.E.D. are the site's assistants. " +
      "Ask them how things work, or about other users' public profiles. " +
      "David's the friendly one. F.R.E.D. is the guard.",
    },
    {
      label: '// BRIEFING COMPLETE',
      page: 'forum',
      target: null,
      hint: '[ CLICK ANYWHERE TO FINISH ]',
      text: "Briefing complete. You know your way around now. Good luck, Agent.",
    },
    ];
    var TYPE_MS = 28;
    var LINE_MS = 900;
    var PAD = 6;  // spotlight gap around the target

    var root = document.getElementById('tut-root');
    var spotlight = document.getElementById('tut-spotlight');
    var path = document.getElementById('tut-path');
    var dot = document.getElementById('tut-dot');
    var arrow = document.getElementById('tut-arrow');
    var box = document.getElementById('tut-box');
    var labelEl = document.getElementById('tut-label');
    var textEl = document.getElementById('tut-text');
    var hint = document.getElementById('tut-hint');
    var dotsBtn = document.getElementById('tut-dots');
    var menu = document.getElementById('tut-menu');
    var menuMain = document.getElementById('tut-menu-main');
    var menuConfirm = document.getElementById('tut-menu-confirm');

    var stepIndex = 0;
    var typing = false;
    var typed = false;
    var finishTyping = null;
    var PAGE = root.dataset.page;

    // The current step is kept in sessionStorage so the tutorial picks up
    // where it left off after moving to another page (Home -> Forum).
    var STORE_KEY = 'tflTutorialStep';
    function saveStep(i) {
      try { sessionStorage.setItem(STORE_KEY, String(i)); } catch (e) {}
    }
    function clearStep() {
      try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
    }
    function savedStep() {
      try {
        var v = sessionStorage.getItem(STORE_KEY);
        return v === null ? -1 : parseInt(v, 10);
      } catch (e) { return -1; }
    }

    // step.target can be a list of selectors - the first one that's
    // actually on screen wins (e.g. the // CHAT button is hidden while
    // the chat panel is open, so fall back to the whole widget).
    function targetEl(step) {
      var selectors = [].concat(step.target);
      for (var i = 0; i < selectors.length; i++) {
        var el = selectors[i] && document.querySelector(selectors[i]);
        var r = el && el.getBoundingClientRect();
        if (r && r.width && r.height) return el;
      }
      return null;
    }
    function targetRect(step) {
      var el = targetEl(step);
      return el ? el.getBoundingClientRect() : null;
    }
    // True when the whole target fits on the svreen right now.
    function onScreen(step) {
      var r = targetRect(step);
      return r && r.top >= 0 && r.bottom <= window.innerHeight;
    }

    // Box sits centered, a bit above the middle of the screen; the line
    // then goes down from the box, across, and down/up into the target.
    function layout(step) {
      var r = targetRect(step);
      box.style.left = Math.max(16, (window.innerWidth - box.offsetWidth) / 2) + 'px';
      var middle = r ? 0.3 : 0.5;
      box.style.top = Math.max(16, window.innerHeight * middle - box.offsetHeight / 2) + 'px';
      if (!r) {
        spotlight.style.display = 'none';
        path.setAttribute('points', '');
        return 0;
      }
      // Frame kept inside the screen, so a big target (the 900px banner)
      // or one touching the edge (the nav bar) still shows all 4 sides.
      var left = Math.max(2, r.left - PAD), top = Math.max(2, r.top - PAD);
      var right = Math.min(window.innerWidth - 2, r.right + PAD);
      var bottom = Math.min(window.innerHeight - 2, r.bottom + PAD);
      spotlight.style.display = '';
      spotlight.style.left = left + 'px';
      spotlight.style.top = top + 'px';
      spotlight.style.width = (right - left) + 'px';
      spotlight.style.height = (bottom - top) + 'px';

      var b = box.getBoundingClientRect();
      // Box sitting on top of the target (the banner): it's already
      // "inside" what it explains, so no line.
      if (b.top >= r.top && b.bottom <= r.bottom) {
        path.setAttribute('points', '');
        return 0;
      }
      var below = r.top > b.bottom;
      var x1 = b.left + b.width / 2;
      var y1 = below ? b.bottom : b.top;
      var x2 = r.left + r.width / 2;
      var y2 = below ? r.top - PAD : r.bottom + PAD;
      var midY = (y1 + y2) / 2;
      var points = [[x1, y1], [x1, midY], [x2, midY], [x2, y2]];
      path.setAttribute('points', points.map(function (p) { return p.join(','); }).join(' '));
      dot.setAttribute('cx', x2);
      dot.setAttribute('cy', y2);
      return Math.abs(midY - y1) + Math.abs(x2 - x1) + Math.abs(y2 - midY);
    }

    function drawLine(length, done) {
      path.style.transition = 'none';
      path.style.strokeDasharray = length;
      path.style.strokeDashoffset = length;
      dot.style.opacity = 0;
      if (!length) {
        done();
        return;
      }
      path.getBoundingClientRect();  // apply the reset before animating
      path.style.transition = 'stroke-dashoffset ' + LINE_MS + 'ms linear';
      path.style.strokeDashoffset = 0;
      setTimeout(function () {
        dot.style.opacity = 1;
        done();
      }, LINE_MS);
    }
// Target is off screen: show the hint and the bouncing arrow,
// then wait for the agent to scroll it into view.
function waitForScroll(step) {
  layout({ target: null });
  dot.style.opacity = 0;
  textEl.textContent = step.scrollHint;
  arrow.classList.add('tut-show');

  function check() {
    if (!root.classList.contains('tut-active')) {
      window.removeEventListener('scroll', check);
      return;
    }
    if (!onScreen(step)) return;
    window.removeEventListener('scroll', check);
    arrow.classList.remove('tut-show');
    showStep(stepIndex);
  }
  window.addEventListener('scroll', check);
}
    function showStep(i) {
      var step = STEPS[i];
      if (step.optional && !targetEl(step)) {
        next();
        return;
      }
      saveStep(i);
      typed = false;
      hint.classList.remove('tut-show');
      labelEl.textContent = step.label;
      textEl.textContent = '';
      if (step.scrollHint && !onScreen(step)) {
        waitForScroll(step);
        return;
      }
      // No scroll hint: just bring an off-screen target into view. Jump,
      // don't glide (the page CSS has smooth scrolling) - the line is
      // measured right after.
      if (step.target && !onScreen(step)) {
        var el = targetEl(step);
        if (el) {
          var html = document.documentElement;
          var before = html.style.scrollBehavior;
          html.style.scrollBehavior = 'auto';
          el.scrollIntoView({ block: 'center' });
          html.style.scrollBehavior = before;
        }
      }
      drawLine(layout(step), function () {
        // Own typing loop (not TFL_Cutscene.typeLine) so a click can
        // stop it and show the whole text at once.
        typing = true;
        var n = 0;
        var timer = setInterval(function () {
          n++;
          textEl.textContent = step.text.slice(0, n);
          if (n >= step.text.length) finishTyping();
        }, TYPE_MS);
        finishTyping = function () {
          clearInterval(timer);
          doneTyping();
        };
      });
    }

    function doneTyping() {
      typing = false;
      typed = true;
      finishTyping = null;
      textEl.textContent = STEPS[stepIndex].text;
      hint.textContent = STEPS[stepIndex].hint || '[ CLICK ANYWHERE TO CONTINUE ]';
      hint.classList.add('tut-show');
    }

    function next() {
      stepIndex++;
      if (stepIndex >= STEPS.length) end(); else showStep(stepIndex);
    }

    function closeMenu() {
      menu.classList.remove('tut-open');
      dotsBtn.setAttribute('aria-expanded', 'false');
      menuMain.hidden = false;
      menuConfirm.hidden = true;
    }

    function end() {
      closeMenu();
      root.classList.remove('tut-active');
      arrow.classList.remove('tut-show');
      clearStep();
    }

    function play(start) {
      stepIndex = start || 0;
      closeMenu();
      root.classList.add('tut-active');
      showStep(stepIndex);
    }

    // Click anywhere: finish typing if mid-type, otherwise next step.
    root.addEventListener('click', function (e) {
      if (box.contains(e.target) && (menu.contains(e.target) || e.target === dotsBtn)) return;
      if (menu.classList.contains('tut-open')) { closeMenu(); return; }
      if (typing && finishTyping) { finishTyping(); return; }
      if (!typed) return;  // line still drawing
      var step = STEPS[stepIndex];
      if (step.waitForClick) {
        // The overlay sits on top of the page, so the real link never gets
        // the click - check the spot ourselves, then follow its link.
        var el = targetEl(step);
        var r = el && el.getBoundingClientRect();
        if (r && e.clientX >= r.left && e.clientX <= r.right &&
            e.clientY >= r.top && e.clientY <= r.bottom) {
          saveStep(stepIndex + 1);
          window.location.href = el.href;
        }
        return;
      }
      next();
    });

    dotsBtn.addEventListener('click', function () {
      var open = !menu.classList.contains('tut-open');
      if (!open) { closeMenu(); return; }
      menu.classList.add('tut-open');
      dotsBtn.setAttribute('aria-expanded', 'true');
    });
    document.getElementById('tut-skip').addEventListener('click', function () {
      menuMain.hidden = true;
      menuConfirm.hidden = false;
    });
    document.getElementById('tut-skip-yes').addEventListener('click', end);
    document.getElementById('tut-skip-no').addEventListener('click', closeMenu);

    function relayout(){
      if (!root.classList.contains('tut-active')) return;
      if (arrow.classList.contains('tut-show')) return;
      var length = layout(STEPS[stepIndex]);
      path.style.transition = 'none';
      path.style.strokeDasharray = length;
      path.style.strokeDashoffset = 0;
    }
    window.addEventListener('resize', relayout);
    window.addEventListener('scroll', relayout);

    window.TFL_Tutorial = { play: play };

    // Every trigger sends the user to Home with ?tutorial=1 (see the
    // "!cmd_tutorial" cheat code) - start once the page has fully loaded
    // so the targets are in their final spots. The flag is removed from
    // the address bar so a refresh doesn't replay it.
    var params = new URLSearchParams(window.location.search);
    if (params.get('tutorial') === '1') {
      params.delete('tutorial');
      var query = params.toString();
      history.replaceState(null, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
      window.addEventListener('load', function () { play(0); });
    } else {
      // Mid-tutorial page change (e.g. after clicking FORUM): pick up the
      // saved step if it belongs on this page. Wandering off to any other
      // page drops the tutorial.
      var resumeAt = savedStep();
      var saved = STEPS[resumeAt];
      if (saved && (!saved.page || saved.page === PAGE)) {
        window.addEventListener('load', function () { play(resumeAt); });
      } else if (resumeAt !== -1) {
        clearStep();
      }
    }
  })();

// ---- accounts/templates/base.html ----
  // Shared show/hide toggle for any password field. Call with the input's
  // id and the button that was clicked.
  function togglePasswordVisibility(inputId, btn) {
    var input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
      input.type = 'text';
      btn.textContent = '[ HIDE ]';
    } else {
      input.type = 'password';
      btn.textContent = '[ SHOW ]';
    }
  }

  // Wires up every .dots-menu on the page (see _dots_menu.html, used by
  // profile.html and forum/templates/forum/index.html) - open/close via
  // the shared anchored-panel recipe, plus the Friend/Mute/Block toggles
  // those menus offer. Report is a plain link (to mail_report_new), not
  // wired here at all. Friend/Mute/Block are not rendered into a guest's
  // dots-menu at all (see _dots_menu.html).
  (function () {
    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }
    window.TFL_getCookie = window.TFL_getCookie || getCookie;

    function closeAllPanels() {
      document.querySelectorAll('.dropdown-panel.open').forEach(function (p) { p.classList.remove('open'); });
      document.querySelectorAll('.dots-menu-trigger.open, .nav-icon-btn.open').forEach(function (t) { t.classList.remove('open'); });
    }
    document.addEventListener('click', closeAllPanels);

    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('.dots-menu-trigger');
      if (!trigger) return;
      e.stopPropagation();
      var panel = trigger.nextElementSibling;
      var willOpen = panel && !panel.classList.contains('open');
      closeAllPanels();
      if (willOpen) {
        panel.classList.add('open');
        trigger.classList.add('open');
      }
    });

    // Mute/Block toggles - instant, plain boolean (see mail.models.
    // UserRelationship's docstring). Friend is handled separately below -
    // it's a 3-state request/accept flow now, not a boolean toggle.
    var relationshipUrls = {
      mute: "{% url 'mail_relationship_mute' 'PLACEHOLDER' %}",
      block: "{% url 'mail_relationship_block' 'PLACEHOLDER' %}",
    };
    var relationshipLabels = {
      mute: ['Mute', 'Unmute'],
      block: ['Block', 'Unblock'],
    };
    var relationshipResponseKey = { mute: 'muted', block: 'blocked' };
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-mute-toggle, .js-block-toggle');
      if (!btn) return;
      var kind = btn.classList.contains('js-mute-toggle') ? 'mute' : 'block';
      var username = btn.getAttribute('data-username');
      fetch(relationshipUrls[kind].replace('PLACEHOLDER', encodeURIComponent(username)), {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data) return;
          var active = !!data[relationshipResponseKey[kind]];
          btn.classList.toggle('active-state', active);
          btn.textContent = active ? relationshipLabels[kind][1] : relationshipLabels[kind][0];
        });
    });

    // Friend - files/cancels a request (see mail.models.FriendRequest);
    // the response carries a 'state' string, not a boolean, since a click
    // can land on 'friends', 'pending_sent', or 'none'.
    var friendUrl = "{% url 'mail_relationship_friend' 'PLACEHOLDER' %}";
    var friendLabels = { friends: 'Unfriend', pending_sent: 'Pending', none: 'Friend' };
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-friend-toggle');
      if (!btn || btn.disabled) return;
      var username = btn.getAttribute('data-username');
      fetch(friendUrl.replace('PLACEHOLDER', encodeURIComponent(username)), {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data) return;
          btn.classList.toggle('active-state', data.state === 'friends');
          btn.textContent = friendLabels[data.state] || 'Friend';
          btn.disabled = data.state === 'pending_sent';
        });
    });

    // Accept/Decline a request someone else sent - replaces the three
    // "wants to be friends"/Accept/Decline dropdown-items with a plain
    // confirmation line once answered.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-friend-respond');
      if (!btn) return;
      var requestId = btn.getAttribute('data-request-id');
      var action = btn.getAttribute('data-action');
      var panelGroup = btn.parentElement;
      fetch(
        "{% url 'mail_friend_request_respond' 0 %}".replace('/0/', '/' + requestId + '/'),
        { method: 'POST', headers: { 'X-CSRFToken': getCookie('csrftoken') }, body: new URLSearchParams({ action: action }) }
      ).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !panelGroup) return;
          panelGroup.querySelectorAll('.js-friend-respond, .dropdown-item.inert').forEach(function (el) { el.remove(); });
        });
    });
  })();

// ---- accounts/templates/base.html ----
  // @mention autocomplete - any textarea.mention-aware anywhere on the
  // site (mail compose, forum posts/comments) gets this for free, no
  // per-page wiring needed. Fuzzy substring match (see mail.views.
  // mail_recipient_search's mode=mention) - "@th" matches "th" anywhere
  // in a username, not just as a prefix.
  (function () {
    var dropdown = document.createElement('div');
    dropdown.className = 'mention-dropdown';
    document.body.appendChild(dropdown);
    var activeTextarea = null;
    var activeAt = null;
    var activeQuery = '';
    var searchTimer = null;

    function hide() {
      dropdown.style.display = 'none';
      activeTextarea = null;
      activeAt = null;
    }

    function position(el) {
      var rect = el.getBoundingClientRect();
      dropdown.style.left = (rect.left + window.scrollX) + 'px';
      dropdown.style.top = (rect.bottom + window.scrollY + 2) + 'px';
      dropdown.style.width = Math.min(Math.max(rect.width, 180), 280) + 'px';
    }

    document.addEventListener('input', function (e) {
      var el = e.target;
      if (!el.classList || !el.classList.contains('mention-aware')) return;
      var caret = el.selectionStart;
      var before = el.value.slice(0, caret);
      var match = before.match(/(?:^|\s)@(\w*)$/);
      if (!match) { hide(); return; }
      activeTextarea = el;
      activeAt = caret - match[1].length - 1;
      activeQuery = match[1];
      clearTimeout(searchTimer);
      if (!activeQuery) { hide(); return; }
      searchTimer = setTimeout(function () {
        fetch("{% url 'mail_recipient_search' %}?mode=mention&q=" + encodeURIComponent(activeQuery))
          .then(function (r) { return r.json(); })
          .then(function (data) {
            if (activeTextarea !== el) return;
            var results = data.results || [];
            if (!results.length) { hide(); return; }
            dropdown.innerHTML = '';
            results.forEach(function (u) {
              var row = document.createElement('button');
              row.type = 'button';
              row.className = 'mention-dropdown-row';
              row.textContent = u.username;
              row.addEventListener('mousedown', function (ev) {
                ev.preventDefault();
                var value = el.value;
                var end = activeAt + 1 + activeQuery.length;
                el.value = value.slice(0, activeAt) + '@' + u.username + ' ' + value.slice(end);
                var newPos = activeAt + u.username.length + 2;
                el.selectionStart = el.selectionEnd = newPos;
                el.focus();
                hide();
              });
              dropdown.appendChild(row);
            });
            position(el);
            dropdown.style.display = 'block';
          });
      }, 200);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hide();
    });
    document.addEventListener('click', function (e) {
      if (dropdown.contains(e.target)) return;
      if (e.target.classList && e.target.classList.contains('mention-aware')) return;
      hide();
    });
    window.addEventListener('scroll', function () {
      if (activeTextarea) position(activeTextarea);
    }, true);
  })();

// ---- accounts/templates/home.html ----
  (function () {
    var TFL_STORE_BALANCE = {{ currency_balance|default:"0" }};
    var TFL_STORE_VIP_EXPIRES_AT = {% if user.vip_expires_at %}"{{ user.vip_expires_at|date:'c' }}"{% else %}null{% endif %};
    var scState = null;
    var giftSelectedRecipient = null;
    var giftRecipientTimer = null;

    function storeCheckoutCsrf() {
      var match = document.cookie.match('(^|;)\\s*csrftoken\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    function giftSourceMode() {
      var checked = document.querySelector('input[name="sc-source"]:checked');
      return checked ? checked.value : 'buy';
    }

    window.openStoreCheckout = function (btn) {
      var isGift = btn.dataset.gift === 'true';
      scState = {
        item: btn.dataset.item,
        label: btn.dataset.label,
        icon: btn.dataset.icon || '',
        unitPriceCents: parseInt(btn.dataset.unitPriceCents, 10),
        unitTokens: btn.dataset.unitTokens ? parseInt(btn.dataset.unitTokens, 10) : null,
        unitDays: btn.dataset.unitDays ? parseInt(btn.dataset.unitDays, 10) : null,
        isGift: isGift,
      };
      document.getElementById('sc-title').textContent = scState.label;
      var iconEl = document.getElementById('sc-icon');
      if (scState.icon) {
        iconEl.src = scState.icon;
        iconEl.style.display = 'block';
      } else {
        iconEl.style.display = 'none';
      }
      document.getElementById('sc-unit-price').textContent = '$' + (scState.unitPriceCents / 100).toFixed(2) + ' each';

      var qtyEl = document.getElementById('sc-quantity');
      qtyEl.value = 1;
      qtyEl.max = isGift ? '1000000' : '50';
      document.getElementById('sc-quantity-label').textContent = isGift ? 'Quantity (per gift)' : 'Quantity (per checkout, max 50)';

      document.getElementById('sc-payment').value = 'card';
      document.getElementById('sc-error').style.display = 'none';

      document.querySelectorAll('.sc-gift-only').forEach(function (el) { el.style.display = isGift ? '' : 'none'; });

      // Recipient picker reset
      giftSelectedRecipient = null;
      document.getElementById('sc-recipient-search').value = '';
      document.getElementById('sc-recipient-results').innerHTML = '';
      document.getElementById('sc-recipient-selected').style.display = 'none';
      document.getElementById('sc-recipient-search-wrap').style.display = 'block';

      // Note reset
      var noteEl = document.getElementById('sc-note');
      if (noteEl) noteEl.value = '';

      // Source toggle - only meaningful for gifting tokens (not VIP)
      var sourceField = document.getElementById('sc-gift-source-field');
      if (isGift && scState.unitTokens) {
        sourceField.style.display = '';
        document.querySelector('input[name="sc-source"][value="buy"]').checked = true;
      } else {
        sourceField.style.display = 'none';
      }

      var confirmBtn = document.getElementById('sc-confirm');
      confirmBtn.disabled = false;
      confirmBtn.textContent = isGift ? '[ SEND GIFT ]' : '[ CONFIRM PURCHASE ]';
      recomputeStoreCheckout();
      document.getElementById('store-checkout-modal').classList.add('active');
    };

    window.closeStoreCheckout = function () {
      document.getElementById('store-checkout-modal').classList.remove('active');
    };

    window.searchGiftRecipient = function () {
      clearTimeout(giftRecipientTimer);
      var q = document.getElementById('sc-recipient-search').value.trim();
      var resultsEl = document.getElementById('sc-recipient-results');
      if (q.length < 2) { resultsEl.innerHTML = ''; return; }
      giftRecipientTimer = setTimeout(function () {
        fetch('{% url "mail_recipient_search" %}?q=' + encodeURIComponent(q) + '&mode=social')
          .then(function (r) { return r.json(); })
          .then(function (data) {
            resultsEl.innerHTML = '';
            (data.results || []).forEach(function (u) {
              var row = document.createElement('div');
              row.className = 'sc-recipient-row';
              row.textContent = u.username;
              row.onclick = function () { selectGiftRecipient(u.username); };
              resultsEl.appendChild(row);
            });
          })
          .catch(function () {});
      }, 250);
    };

    window.selectGiftRecipient = function (username) {
      giftSelectedRecipient = username;
      document.getElementById('sc-recipient-search').value = '';
      document.getElementById('sc-recipient-results').innerHTML = '';
      document.getElementById('sc-recipient-name').textContent = username;
      document.getElementById('sc-recipient-selected').style.display = 'block';
      document.getElementById('sc-recipient-search-wrap').style.display = 'none';
      document.getElementById('sc-error').style.display = 'none';
    };

    window.clearGiftRecipient = function () {
      giftSelectedRecipient = null;
      document.getElementById('sc-recipient-selected').style.display = 'none';
      document.getElementById('sc-recipient-search-wrap').style.display = 'block';
    };

    window.recomputeStoreCheckout = function () {
      if (!scState) return;
      var qtyEl = document.getElementById('sc-quantity');
      var maxQty = scState.isGift ? 1000000 : 50;
      var qty = parseInt(qtyEl.value, 10);
      if (!qty || qty < 1) qty = 1;
      if (qty > maxQty) qty = maxQty;
      qtyEl.value = qty;

      var isOwnGift = scState.isGift && scState.unitTokens && giftSourceMode() === 'own';

      var totalCents = isOwnGift ? 0 : scState.unitPriceCents * qty;
      document.getElementById('sc-r-item').textContent = scState.label;
      document.getElementById('sc-r-unit-row').style.display = isOwnGift ? 'none' : 'flex';
      document.getElementById('sc-r-unit').textContent = '$' + (scState.unitPriceCents / 100).toFixed(2);
      document.getElementById('sc-r-qty').textContent = qty;
      document.getElementById('sc-r-fee-row').style.display = isOwnGift ? 'none' : 'flex';
      document.getElementById('sc-r-total').textContent = '$' + (totalCents / 100).toFixed(2);

      document.getElementById('sc-payment-field').style.display = isOwnGift ? 'none' : '';

      var tokensRow = document.getElementById('sc-r-tokens-row');
      var daysRow = document.getElementById('sc-r-days-row');
      var buyPreview = document.getElementById('sc-buy-preview');
      var giftPreview = document.getElementById('sc-gift-preview');
      var balanceRow = document.getElementById('sc-preview-balance');
      var vipRow = document.getElementById('sc-preview-vip');
      var balanceAfterRow = document.getElementById('sc-gift-balance-after-row');

      buyPreview.style.display = scState.isGift ? 'none' : '';
      giftPreview.style.display = (scState.isGift && scState.unitTokens) ? '' : 'none';

      if (scState.unitTokens) {
        var totalTokens = scState.unitTokens * qty;
        tokensRow.style.display = 'flex';
        document.getElementById('sc-r-tokens').textContent = '+' + totalTokens;
        daysRow.style.display = 'none';

        if (scState.isGift) {
          document.getElementById('sc-gift-current-balance').textContent = TFL_STORE_BALANCE;
          if (isOwnGift) {
            balanceAfterRow.style.display = 'flex';
            document.getElementById('sc-gift-balance-after').textContent = Math.max(0, TFL_STORE_BALANCE - totalTokens);
          } else {
            balanceAfterRow.style.display = 'none';
          }
        } else {
          balanceRow.style.display = 'flex';
          document.getElementById('sc-preview-balance-val').textContent = TFL_STORE_BALANCE + totalTokens;
          vipRow.style.display = 'none';
        }
      } else {
        var totalDays = scState.unitDays * qty;
        daysRow.style.display = 'flex';
        document.getElementById('sc-r-days').textContent = totalDays + ' day' + (totalDays === 1 ? '' : 's');
        tokensRow.style.display = 'none';

        if (!scState.isGift) {
          vipRow.style.display = 'flex';
          var now = new Date();
          var currentExpiry = TFL_STORE_VIP_EXPIRES_AT ? new Date(TFL_STORE_VIP_EXPIRES_AT) : null;
          var base = (currentExpiry && currentExpiry > now) ? currentExpiry : now;
          var newExpiry = new Date(base.getTime() + totalDays * 86400000);
          var daysRemaining = Math.ceil((newExpiry - now) / 86400000);
          document.getElementById('sc-preview-vip-val').textContent =
            newExpiry.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) + ' (' + daysRemaining + ' days)';
          balanceRow.style.display = 'none';
        }
      }
    };

    window.confirmStoreCheckout = function () {
      if (!scState) return;
      var confirmBtn = document.getElementById('sc-confirm');
      var errorEl = document.getElementById('sc-error');
      errorEl.style.display = 'none';

      if (scState.isGift && !giftSelectedRecipient) {
        errorEl.textContent = 'Please select who you are gifting this to.';
        errorEl.style.display = 'block';
        return;
      }

      var qty = parseInt(document.getElementById('sc-quantity').value, 10);
      var payment = document.getElementById('sc-payment').value;
      var source = scState.isGift && scState.unitTokens ? giftSourceMode() : 'buy';

      if (scState.isGift && source === 'own' && scState.unitTokens * qty > TFL_STORE_BALANCE) {
        errorEl.textContent = 'You do not have enough Cipher Tokens for this gift.';
        errorEl.style.display = 'block';
        return;
      }

      confirmBtn.disabled = true;
      confirmBtn.textContent = '[ PROCESSING... ]';

      var url = scState.isGift ? '{% url "store_gift" %}' : '{% url "store_purchase" %}';
      var body = 'item=' + encodeURIComponent(scState.item) + '&quantity=' + encodeURIComponent(qty) + '&payment_method=' + encodeURIComponent(payment);
      if (scState.isGift) {
        body += '&recipient=' + encodeURIComponent(giftSelectedRecipient) + '&source=' + encodeURIComponent(source);
        var note = document.getElementById('sc-note').value;
        if (note) body += '&note=' + encodeURIComponent(note);
      }

      fetch(url, {
        method: 'POST',
        headers: {
          'X-CSRFToken': storeCheckoutCsrf(),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body,
      })
        .then(function (r) {
          return r.json().then(function (data) { return { ok: r.ok, data: data }; });
        })
        .then(function (res) {
          if (!res.ok) {
            errorEl.textContent = res.data.error || (scState.isGift ? 'Gift failed.' : 'Purchase failed.');
            errorEl.style.display = 'block';
            confirmBtn.disabled = false;
            confirmBtn.textContent = scState.isGift ? '[ SEND GIFT ]' : '[ CONFIRM PURCHASE ]';
            return;
          }
          if (!scState.isGift && res.data.kind === 'tokens') {
            TFL_STORE_BALANCE = res.data.balance;
            document.querySelectorAll('.token-amount').forEach(function (el) { el.textContent = res.data.balance; });
          } else if (!scState.isGift) {
            TFL_STORE_VIP_EXPIRES_AT = res.data.vip_expires_at;
          } else if (res.data.sender_balance !== undefined) {
            TFL_STORE_BALANCE = res.data.sender_balance;
            document.querySelectorAll('.token-amount').forEach(function (el) { el.textContent = res.data.sender_balance; });
          }
          confirmBtn.textContent = scState.isGift ? '[ GIFT SENT ]' : '[ PURCHASE COMPLETE ]';
          setTimeout(window.closeStoreCheckout, 1200);
        })
        .catch(function () {
          errorEl.textContent = 'Something went wrong - please try again.';
          errorEl.style.display = 'block';
          confirmBtn.disabled = false;
          confirmBtn.textContent = scState.isGift ? '[ SEND GIFT ]' : '[ CONFIRM PURCHASE ]';
        });
    };
  })();

// ---- accounts/templates/home.html ----
  // Base URL for media files referenced by filename in TFL.js's
  // mediaItems array (used by the lightbox) - injected here since TFL.js
  // itself is a plain static file and can't use Django template tags.
  var TFL_MEDIA_BASE = "{% static 'accounts/' %}";

  // Set by home_view right after a login (regular or guest) - tells the
  // rules-gate logic in TFL.js to show the "BE ADVISED" popup again on
  // this load even if the tab already dismissed it earlier as an
  // anonymous visitor. False on every other visit to this page.
  var TFL_FORCE_RULES_GATE = {{ force_rules_gate|yesno:"true,false" }};

// ---- accounts/templates/home.html ----
  // The UPDATES / SOCIALS & SUPPORT / STORE nav links on every OTHER page
  // (see base.html) can't call showPage() directly - there's no
  // page-switcher on those pages, just this one. They instead link back
  // here with ?page=updates / ?page=socials / ?page=store, and this picks
  // that up on load and switches to the right section, same as clicking
  // the tab would.
  (function () {
    var page = new URLSearchParams(window.location.search).get('page');
    if (page !== 'updates' && page !== 'socials' && page !== 'store') return;
    var target = null;
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      var onclick = a.getAttribute('onclick') || '';
      if (onclick.indexOf("'" + page + "'") !== -1) target = a;
    });
    showPage(page, target);
  })();

// ---- accounts/templates/profile.html ----
  // Optional one-click Online/Offline toggle (see accounts.views.
  // toggle_status) - purely cosmetic, changes nothing unless clicked.
  // The full "// EDIT PROFILE" Status dropdown below still covers all
  // four states (including Active/Deactivated); this button only ever
  // flips between Online and Offline.
  (function () {
    var btn = document.getElementById('status-toggle-btn');
    var label = document.getElementById('status-toggle-label');
    if (!btn || !label) return;

    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    btn.addEventListener('click', function () {
      fetch("{% url 'toggle_status' %}", {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data) return;
          btn.className = 'field-value status-value status-' + data.status;
          label.textContent = data.status_display;
        });
    });
  })();

// ---- accounts/templates/settings.html ----
  (function () {
    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-unblock-btn');
      if (!btn) return;
      var username = btn.getAttribute('data-username');
      var urlTemplate = "{% url 'mail_relationship_block' '__username__' %}";
      fetch(urlTemplate.replace('__username__', username), {
        method: 'POST', headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || data.blocked) return;
          var row = btn.closest('.blocked-row');
          if (row) row.remove();
        });
    });
  })();

// ---- forum/templates/forum/_composer_scripts.html ----
  (function () {
    var textarea = document.getElementById('{{ form.body.id_for_label }}');
    if (!textarea) return;

    // Wrap the current selection in the marker pair, or insert an empty
    // pair with the cursor left in the middle when nothing's selected -
    // plain textarea selection APIs, so this works the same everywhere
    // (the old contenteditable + execCommand toolbar didn't).
    document.querySelectorAll('.composer-toolbar button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var before = btn.getAttribute('data-before');
        var after = btn.getAttribute('data-after');
        var start = textarea.selectionStart;
        var end = textarea.selectionEnd;
        var value = textarea.value;
        var selected = value.slice(start, end);

        textarea.value = value.slice(0, start) + before + selected + after + value.slice(end);
        textarea.focus();
        textarea.selectionStart = start + before.length;
        textarea.selectionEnd = start + before.length + selected.length;
      });
    });
  })();

  (function () {
    // Local preview only - nothing here touches the server. Shows the
    // picked file (image or video) in the composer before it's posted,
    // via an object URL, and lets the poster clear the selection.
    var input = document.getElementById('{{ form.media.id_for_label }}');
    var box = document.getElementById('media-preview');
    if (!input || !box) return;

    var img = document.getElementById('media-preview-img');
    var video = document.getElementById('media-preview-video');
    var nameLabel = document.getElementById('media-preview-name');
    var clearBtn = document.getElementById('media-preview-clear');
    var currentUrl = null;

    function reset() {
      if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
      box.hidden = true;
      img.hidden = true;
      video.hidden = true;
      img.src = '';
      video.src = '';
      nameLabel.textContent = '';
    }

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) { reset(); return; }

      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(file);
      nameLabel.textContent = file.name + ' (' + (file.size / (1024 * 1024)).toFixed(1) + ' MB)';

      if (file.type.indexOf('video/') === 0) {
        video.src = currentUrl;
        video.hidden = false;
        img.hidden = true;
      } else {
        img.src = currentUrl;
        img.hidden = false;
        video.hidden = true;
      }
      box.hidden = false;
    });

    clearBtn.addEventListener('click', function () {
      input.value = '';
      reset();
    });
  })();

// ---- forum/templates/forum/index.html ----
(function() {
  var overlay = document.getElementById('exclusive-guard-overlay');
  if (!overlay) return;
  var eyeL = overlay.querySelector('.exclusive-guard-eye-l');
  var eyeR = overlay.querySelector('.exclusive-guard-eye-r');
  var mouseX = window.innerWidth / 2;
  var mouseY = window.innerHeight / 2;
  var maxShift = 6;

  function updatePupil(eyeEl) {
    var rect = eyeEl.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var angle = Math.atan2(mouseY - cy, mouseX - cx);
    var dx = Math.cos(angle) * maxShift;
    var dy = Math.sin(angle) * maxShift;
    eyeEl.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
  }

  function trackLoop() {
    if (!overlay.classList.contains('active')) return;
    updatePupil(eyeL);
    updatePupil(eyeR);
    requestAnimationFrame(trackLoop);
  }

  document.addEventListener('mousemove', function(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function showOverlay() {
    if (overlay.classList.contains('active')) return;
    overlay.classList.add('active');
    overlay.classList.remove('can-dismiss');
    requestAnimationFrame(trackLoop);
    // minimum display time so a tab-switch-and-immediately-back can't
    // dismiss itself via the same click/focus event that triggered it
    setTimeout(function() { overlay.classList.add('can-dismiss'); }, 500);
  }

  function hideOverlay() {
    overlay.classList.remove('active');
    overlay.classList.remove('can-dismiss');
  }

  document.addEventListener('visibilitychange', function() {
    if (document.hidden) showOverlay();
  });
  window.addEventListener('blur', showOverlay);

  overlay.addEventListener('click', function() {
    if (overlay.classList.contains('can-dismiss')) hideOverlay();
  });
})();

// ---- forum/templates/forum/index.html ----
  (function () {
    var toggles = document.querySelectorAll('.comment-toggle-btn');
    if (!toggles.length) return;

    // '/forum/0/comments/' and '/forum/comments/delete/0/' - the '0'
    // stands in for whatever id we actually need, swapped in below. Keeps
    // the JS from hardcoding the URL layout (see forum/urls.py).
    var urlTemplate = "{% url 'forum_comments' 0 %}";
    var deleteUrlTemplate = "{% url 'forum_delete_comment' 0 %}";

    function commentsUrl(postId, offset) {
      return urlTemplate.replace('/0/', '/' + postId + '/') + '?offset=' + offset;
    }

    function deleteCommentUrl(commentId) {
      return deleteUrlTemplate.replace('/0/', '/' + commentId + '/');
    }

    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    function loadComments(postId, offset, list) {
      if (!list) return;
      fetch(commentsUrl(postId, offset))
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (html) {
          if (!html.trim() && Number(offset) === 0) {
            list.innerHTML = '<div class="comment-empty">No comments yet.</div>';
            return;
          }
          list.insertAdjacentHTML('beforeend', html);
        });
    }

    toggles.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var postId = btn.getAttribute('data-post');
        var section = document.getElementById('comments-' + postId);
        var icon = btn.querySelector('.comment-toggle-icon');
        if (!section) return;

        var opening = section.hidden;
        section.hidden = !opening;
        if (icon) icon.textContent = opening ? '[-]' : '[+]';

        if (opening && !section.dataset.loaded) {
          section.dataset.loaded = '1';
          loadComments(postId, 0, document.getElementById('comment-list-' + postId));
        }
      });
    });

    // Delegated - "Load 5 more" buttons are inserted dynamically as pages
    // of comments get fetched in, so they can't be wired up up front.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.comment-load-more');
      if (!btn) return;
      var postId = btn.getAttribute('data-post');
      var offset = btn.getAttribute('data-offset');
      var list = document.getElementById('comment-list-' + postId);
      btn.remove();
      loadComments(postId, offset, list);
    });

    // Delete on a comment's own dots-menu (see _dots_menu.html's
    // show_delete_comment - the comment's own author, or the Director's
    // existing moderate-anything power) - delegated, same reason as
    // above. Removes the comment in place and decrements the visible
    // count, no page reload.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-comment-delete');
      if (!btn) return;
      if (!confirm('Delete this comment? This can\'t be undone.')) return;

      var commentId = btn.getAttribute('data-comment');
      var postId = btn.getAttribute('data-post');
      fetch(deleteCommentUrl(commentId), {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) {
        if (!r.ok) return;
        var item = document.getElementById('comment-' + commentId);
        if (item) item.remove();

        var countEl = document.getElementById('comment-count-' + postId);
        if (countEl) {
          var current = parseInt((countEl.textContent.match(/\d+/) || [0])[0], 10) || 0;
          var next = Math.max(0, current - 1);
          countEl.textContent = next > 0 ? '(' + next + ')' : '';
        }
      });
    });

    // Copy a comment's own text to the clipboard - reads straight from
    // the live .comment-body DOM (innerText turns its <br>s into real
    // newlines) rather than baking the text into a data attribute.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-comment-copy');
      if (!btn) return;
      var commentId = btn.getAttribute('data-comment-id');
      var body = document.querySelector('#comment-' + commentId + ' .comment-body');
      if (!body || !navigator.clipboard) return;
      navigator.clipboard.writeText(body.innerText).then(function () {
        var original = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(function () { btn.textContent = original; }, 1200);
      });
    });
  })();

// ---- forum/templates/forum/index.html ----
  // Comment Share - identical lazy-load pattern to Forum Share below,
  // just against mail_comment_share/data-comment-id instead of
  // mail_forum_share/data-post-id.
  (function () {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-comment-share-open');
      if (!btn) return;
      var panel = btn.closest('.dropdown-panel');
      var trigger = panel && panel.previousElementSibling;
      if (!panel) return;
      if (panel.querySelector('.recipient-picker')) {
        panel.classList.add('open');
        if (trigger) trigger.classList.add('open');
        return;
      }
      var commentId = btn.getAttribute('data-comment-id');
      var urlTemplate = "{% url 'mail_comment_share' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + commentId + '/'))
        .then(function (r) { return r.text(); })
        .then(function (html) {
          btn.remove();
          panel.insertAdjacentHTML('beforeend', html);
          panel.classList.add('share-picker-panel', 'open');
          if (trigger) trigger.classList.add('open');
        });
    });
  })();

// ---- forum/templates/forum/index.html ----
  // Forum's Share action (see the .dots-menu in .post-meta above) -
  // lazy-loads the recipient picker fragment from mail.views.
  // mail_forum_share the first time Share is clicked on a given post,
  // then leaves it in the DOM (mail/_recipient_picker_scripts.html's
  // delegated listeners handle everything from there). Re-opens the
  // panel after injecting since base.html's document-level "close every
  // open panel" click listener (registered before this one) already
  // closed it as part of handling this same click.
  (function () {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-share-open');
      if (!btn) return;
      var panel = btn.closest('.dropdown-panel');
      var trigger = panel && panel.previousElementSibling;
      if (!panel) return;
      if (panel.querySelector('.recipient-picker')) {
        panel.classList.add('open');
        if (trigger) trigger.classList.add('open');
        return;
      }
      var postId = btn.getAttribute('data-post-id');
      var urlTemplate = "{% url 'mail_forum_share' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + postId + '/'))
        .then(function (r) { return r.text(); })
        .then(function (html) {
          btn.remove();
          panel.insertAdjacentHTML('beforeend', html);
          panel.classList.add('share-picker-panel', 'open');
          if (trigger) trigger.classList.add('open');
        });
    });
  })();

// ---- mail/templates/mail/_compose_scripts.html ----
  (function () {
    var MAX_LEN = 800;
    var textarea = document.getElementById('mail-compose-body');
    var counter = document.getElementById('mail-char-counter');
    if (!textarea || !counter) return;

    function updateCounter() {
      var len = textarea.value.length;
      counter.textContent = len + '/' + MAX_LEN;
      counter.classList.toggle('warn', len >= MAX_LEN * 0.9 && len < MAX_LEN);
      counter.classList.toggle('limit', len >= MAX_LEN);
    }

    // Auto-grow the compose box with its content instead of starting at
    // the forum-sized 120px min-height (see .mail-compose-body in mail/
    // index.html) - stays small for a one-line "lol" and only takes up
    // more room once a message actually needs it, capped by that same
    // rule's max-height (further growth scrolls inside the box instead
    // of pushing the rest of the page down indefinitely).
    function autoGrow() {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    }
    textarea.addEventListener('input', autoGrow);
    autoGrow();

    textarea.addEventListener('input', updateCounter);
    updateCounter();

    function insertAtCursor(text) {
      var start = textarea.selectionStart, end = textarea.selectionEnd;
      var value = textarea.value;
      textarea.value = value.slice(0, start) + text + value.slice(end);
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + text.length;
      updateCounter();
    }

    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    // Emoji picker - dropdown-panel open/close pattern.
    var emojiToggle = document.getElementById('mail-emoji-toggle');
    var emojiPanel = document.getElementById('mail-emoji-panel');

    if (emojiToggle && emojiPanel) {
      emojiToggle.addEventListener('click', function (e) { e.stopPropagation(); emojiPanel.classList.toggle('open'); });
      emojiPanel.querySelectorAll('.emoji-pick').forEach(function (btn) {
        btn.addEventListener('click', function () { insertAtCursor(btn.textContent); });
      });
      emojiPanel.addEventListener('click', function (e) { e.stopPropagation(); });
    }
    document.addEventListener('click', function () {
      if (emojiPanel) emojiPanel.classList.remove('open');
    });

    // Attachment preview - same object-URL pattern as forum's composer.
    var mediaInput = document.querySelector('input[name="media"]');
    var previewBox = document.getElementById('mail-media-preview');
    var previewImg = document.getElementById('mail-media-preview-img');
    var previewVideo = document.getElementById('mail-media-preview-video');
    var previewClear = document.getElementById('mail-media-preview-clear');
    var currentUrl = null;
    if (mediaInput && previewBox && previewImg && previewVideo && previewClear) {
      mediaInput.addEventListener('change', function () {
        var file = mediaInput.files && mediaInput.files[0];
        if (!file) return;
        if (currentUrl) URL.revokeObjectURL(currentUrl);
        currentUrl = URL.createObjectURL(file);
        if (file.type.indexOf('video/') === 0) {
          previewVideo.src = currentUrl; previewVideo.hidden = false; previewImg.hidden = true;
        } else {
          previewImg.src = currentUrl; previewImg.hidden = false; previewVideo.hidden = true;
        }
        previewBox.hidden = false;
      });
      previewClear.addEventListener('click', function () {
        mediaInput.value = '';
        if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
        previewBox.hidden = true;
        previewImg.hidden = true;
        previewVideo.hidden = true;
      });
    }
  })();

// ---- mail/templates/mail/_recipient_picker_scripts.html ----
  (function () {
    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    function serialize(picker) {
      var chips = picker.querySelectorAll('.chip');
      var usernames = Array.prototype.map.call(chips, function (c) { return c.getAttribute('data-username'); });
      var field = picker.querySelector('.recipient-usernames-field');
      if (field) field.value = usernames.join(',');
      var counter = picker.querySelector('.recipient-counter');
      var max = picker.getAttribute('data-max');
      if (counter) counter.textContent = max ? (usernames.length + '/' + max) : (usernames.length ? usernames.length + ' selected' : '');
    }

    function addUsername(picker, username) {
      var max = parseInt(picker.getAttribute('data-max') || '0', 10);
      var chips = picker.querySelector('.recipient-chips');
      if (chips.querySelector('[data-username="' + username + '"]')) return;
      if (max && chips.children.length >= max) return;
      var chip = document.createElement('span');
      chip.className = 'chip';
      chip.setAttribute('data-username', username);
      chip.textContent = username;
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'chip-remove';
      remove.textContent = '×';
      chip.appendChild(remove);
      chips.appendChild(chip);
      serialize(picker);
    }

    var searchTimers = new WeakMap();
    document.addEventListener('input', function (e) {
      if (!e.target.classList || !e.target.classList.contains('recipient-search-input')) return;
      var input = e.target;
      var picker = input.closest('.recipient-picker');
      var resultsBox = picker.querySelector('.recipient-results');
      var q = input.value.trim();
      clearTimeout(searchTimers.get(picker));
      if (!q) { resultsBox.innerHTML = ''; return; }
      var timer = setTimeout(function () {
        var mode = picker.getAttribute('data-mode') || 'social';
        fetch("{% url 'mail_recipient_search' %}?q=" + encodeURIComponent(q) + '&mode=' + mode)
          .then(function (r) { return r.json(); })
          .then(function (data) {
            resultsBox.innerHTML = '';
            (data.results || []).forEach(function (u) {
              var row = document.createElement('button');
              row.type = 'button';
              row.className = 'recipient-row';
              row.textContent = u.username;
              row.addEventListener('click', function () {
                addUsername(picker, u.username);
                input.value = '';
                resultsBox.innerHTML = '';
              });
              resultsBox.appendChild(row);
            });
          });
      }, 250);
      searchTimers.set(picker, timer);
    });

    document.addEventListener('click', function (e) {
      var removeBtn = e.target.closest('.chip-remove');
      if (!removeBtn) return;
      var chip = removeBtn.closest('.chip');
      var picker = e.target.closest('.recipient-picker');
      if (chip) chip.remove();
      if (picker) serialize(picker);
    });

    // Forum Share's own [ SEND ] button - the only recipient-picker
    // context with no surrounding <form>, so it posts directly.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-share-submit');
      if (!btn) return;
      var picker = btn.closest('.recipient-picker');
      var postId = picker.getAttribute('data-share-post-id');
      var usernames = picker.querySelector('.recipient-usernames-field').value;
      if (!usernames || !postId) return;
      var urlTemplate = "{% url 'mail_forum_share' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + postId + '/'), {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'usernames=' + encodeURIComponent(usernames),
      }).then(function (r) {
        if (!r.ok) return;
        btn.textContent = 'Sent!';
        setTimeout(function () {
          var panel = picker.closest('.dropdown-panel');
          if (panel) panel.classList.remove('open');
        }, 1200);
      });
    });

    // Forward's own [ FORWARD ] button - same "no surrounding <form>"
    // situation as Forum Share above.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-forward-submit');
      if (!btn) return;
      var picker = btn.closest('.recipient-picker');
      var messageId = picker.getAttribute('data-forward-message-id');
      var usernames = picker.querySelector('.recipient-usernames-field').value;
      if (!usernames || !messageId) return;
      var urlTemplate = "{% url 'mail_message_forward' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + messageId + '/'), {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'usernames=' + encodeURIComponent(usernames),
      }).then(function (r) {
        if (!r.ok) return;
        btn.textContent = 'Sent!';
        setTimeout(function () {
          var panel = picker.closest('.dropdown-panel');
          if (panel) panel.classList.remove('open');
        }, 1200);
      });
    });

    // Comment Share's own [ SEND ] button - same "no surrounding <form>"
    // situation as Forum Share/Forward above.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-comment-share-submit');
      if (!btn) return;
      var picker = btn.closest('.recipient-picker');
      var commentId = picker.getAttribute('data-share-comment-id');
      var usernames = picker.querySelector('.recipient-usernames-field').value;
      if (!usernames || !commentId) return;
      var urlTemplate = "{% url 'mail_comment_share' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + commentId + '/'), {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'usernames=' + encodeURIComponent(usernames),
      }).then(function (r) {
        if (!r.ok) return;
        btn.textContent = 'Sent!';
        setTimeout(function () {
          var panel = picker.closest('.dropdown-panel');
          if (panel) panel.classList.remove('open');
        }, 1200);
      });
    });
  })();

// ---- mail/templates/mail/draft_new.html ----
  (function () {
    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    var searchInput = document.getElementById('draft-username-input');
    var resultsBox = document.getElementById('draft-search-results');
    var targetBox = document.getElementById('draft-target-box');
    var targetName = document.getElementById('draft-target-name');
    var searchBox = document.getElementById('draft-username-search');
    var changeBtn = document.getElementById('draft-target-change');
    var sendBtn = document.getElementById('draft-send-btn');
    var bodyField = document.getElementById('draft-body');
    var counter = document.getElementById('draft-char-counter');
    var errorBox = document.getElementById('draft-error');
    var sentNote = document.getElementById('draft-sent-note');
    var targetId = null;
    var targetUsername = null;

    function updateSendState() {
      sendBtn.disabled = !targetId || !bodyField.value.trim();
    }

    if (searchInput && resultsBox) {
      var timer = null;
      searchInput.addEventListener('input', function () {
        clearTimeout(timer);
        var q = searchInput.value.trim();
        if (!q) { resultsBox.innerHTML = ''; return; }
        timer = setTimeout(function () {
          fetch("{% url 'mail_recipient_search' %}?q=" + encodeURIComponent(q) + '&mode=draft')
            .then(function (r) { return r.json(); })
            .then(function (data) {
              resultsBox.innerHTML = '';
              (data.results || []).forEach(function (u) {
                var row = document.createElement('div');
                row.className = 'draft-search-row';
                var rowAvatar = u.profile_picture_url
                  ? '<img src="' + u.profile_picture_url + '" class="draft-search-avatar" alt="">'
                  : '<span class="draft-search-avatar draft-search-avatar-blank">?</span>';
                row.innerHTML = rowAvatar + '<span>' + u.username + '</span>';
                row.addEventListener('click', function () {
                  targetId = u.id;
                  targetUsername = u.username;
                  targetName.textContent = u.username;
                  targetBox.hidden = false;
                  searchBox.hidden = true;
                  resultsBox.innerHTML = '';
                  searchInput.value = '';
                  errorBox.hidden = true;
                  updateSendState();
                });
                resultsBox.appendChild(row);
              });
              if (!(data.results || []).length) {
                resultsBox.innerHTML = '<div class="empty-feed" style="font-size:0.75rem;">No matches.</div>';
              }
            });
        }, 250);
      });
    }

    if (changeBtn) {
      changeBtn.addEventListener('click', function () {
        targetId = null;
        targetUsername = null;
        targetBox.hidden = true;
        searchBox.hidden = false;
        if (searchInput) searchInput.focus();
        updateSendState();
      });
    }

    if (bodyField && counter) {
      var MAX_LEN = 800;
      function updateCounter() {
        var len = bodyField.value.length;
        counter.textContent = len + '/' + MAX_LEN;
        counter.classList.toggle('warn', len >= MAX_LEN * 0.9 && len < MAX_LEN);
        counter.classList.toggle('limit', len >= MAX_LEN);
        updateSendState();
      }
      bodyField.addEventListener('input', updateCounter);
      updateCounter();
    }

    if (sendBtn) {
      sendBtn.addEventListener('click', function () {
        if (!targetId || !bodyField.value.trim()) return;
        errorBox.hidden = true;
        sentNote.hidden = true;
        sendBtn.disabled = true;
        fetch("{% url 'mail_draft_new' %}", {
          method: 'POST',
          headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'body=' + encodeURIComponent(bodyField.value) + '&target_id=' + encodeURIComponent(targetId),
        })
          .then(function (r) { return r.json().then(function (data) { return { ok: r.ok, data: data }; }); })
          .then(function (result) {
            var data = result.data;
            if (data.blocked) {
              alert('Oh no! turns out @' + data.username + ' has blocked you? unfortunate.');
              updateSendState();
              return;
            }
            if (!result.ok || data.error) {
              errorBox.textContent = data.error || 'Something went wrong sending this draft.';
              errorBox.hidden = false;
              updateSendState();
              return;
            }
            sentNote.hidden = false;
            bodyField.value = '';
            counter.textContent = '0/800';
            targetId = null;
            targetUsername = null;
            targetBox.hidden = true;
            searchBox.hidden = false;
            updateSendState();
          })
          .catch(function () {
            errorBox.textContent = 'Something went wrong sending this draft.';
            errorBox.hidden = false;
            updateSendState();
          });
      });
    }

    updateSendState();
  })();

// ---- mail/templates/mail/index.html ----
  // Boot-up terminal splash - only ever eligible to play when this page
  // load came from clicking the nav envelope's "Mail" dropdown item
  // specifically (see accounts/templates/_nav_mail_icons.html's
  // ?cutscene=1) - every other way into a mail page (a sidebar tab,
  // search, "Load More" pagination, a bookmark, the "Directive" nav
  // item) omits that marker and skips this entirely, regardless of mode.
  //
  // Once that gate passes, how often it actually plays is the per-
  // account setting from Settings tab, Cutscenes sub-tab (accounts.
  // models.CustomUser.mail_cutscene_mode, injected by mail.context_
  // processors.notification_counts so it's available here without
  // threading it through every mail view):
  //   'never'    - never shown at all.
  //   'cooldown' - shown once, then suppressed for COOLDOWN_MS so
  //                clicking the Mail button again shortly after doesn't
  //                replay it every time. The default, and the only mode
  //                localStorage matters for.
  //   'always'   - shown every time the Mail button is clicked, no
  //                cooldown.
  (function () {
    var overlay = document.getElementById('mail-terminal-boot');
    if (!overlay) return;

    var enteredViaMailButton = new URLSearchParams(window.location.search).get('cutscene') === '1';
    if (!enteredViaMailButton) {
      overlay.classList.add('mail-terminal-hidden');
      return;
    }

    var cutsceneMode = '{{ mail_cutscene_mode|default:"cooldown" }}';
    if (cutsceneMode === 'never') {
      overlay.classList.add('mail-terminal-hidden');
      return;
    }
    if (cutsceneMode === 'cooldown') {
      var COOLDOWN_MS = 10 * 60 * 1000;
      var STORAGE_KEY = 'mailTerminalLastShown';
      var lastShown = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
      if (Date.now() - lastShown < COOLDOWN_MS) {
        overlay.classList.add('mail-terminal-hidden');
        return;
      }
      localStorage.setItem(STORAGE_KEY, String(Date.now()));
    }
    // cutsceneMode === 'always' falls straight through - plays every time.

    var typedEl = document.getElementById('mail-terminal-typed');
    var dotsEl = document.getElementById('mail-terminal-dots');
    var acceptedEl = document.getElementById('mail-terminal-accepted');
    var entryText = '>.entry_key (:communicate:) ';
    var charIndex = 0;

    function typeNextChar() {
      if (charIndex < entryText.length) {
        typedEl.textContent += entryText[charIndex];
        charIndex++;
        setTimeout(typeNextChar, 35);
      } else {
        animateLoadingDots();
      }
    }

    function animateLoadingDots() {
      var frames = ['.', '..', '...'];
      var frame = 0;
      var cyclesLeft = 5;
      var tick = setInterval(function () {
        dotsEl.textContent = frames[frame % frames.length];
        frame++;
        if (frame % frames.length === 0) {
          cyclesLeft--;
          if (cyclesLeft <= 0) {
            clearInterval(tick);
            dotsEl.textContent = '...';
            revealAccepted();
          }
        }
      }, 250);
    }

    function revealAccepted() {
      acceptedEl.style.display = 'block';
      setTimeout(function () {
        overlay.classList.add('mail-terminal-fade');
        setTimeout(function () { overlay.classList.add('mail-terminal-hidden'); }, 400);
      }, 700);
    }

    typeNextChar();
  })();

// ---- mail/templates/mail/index.html ----
          (function () {
            function getCookie(name) {
              var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
              return match ? decodeURIComponent(match.pop()) : '';
            }
            document.addEventListener('click', function (e) {
              var btn = e.target.closest('.js-friend-request-btn');
              if (!btn) return;
              var requestId = btn.getAttribute('data-request-id');
              var action = btn.getAttribute('data-action');
              var urlTemplate = "{% url 'mail_friend_request_respond' 0 %}";
              fetch(urlTemplate.replace('/0/', '/' + requestId + '/'), {
                method: 'POST',
                headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
                body: 'action=' + action,
              }).then(function (r) { return r.ok ? location.reload() : null; });
            });
          })();
        

// ---- mail/templates/mail/index.html ----
          (function () {
            var input = document.getElementById('social-dm-search-input');
            var results = document.getElementById('social-dm-search-results');
            if (!input || !results) return;
            var timer = null;
            var urlTemplate = "{% url 'mail_social_dm_start' 'PLACEHOLDER' %}";
            input.addEventListener('input', function () {
              clearTimeout(timer);
              var q = input.value.trim();
              if (!q) { results.innerHTML = ''; return; }
              timer = setTimeout(function () {
                fetch("{% url 'mail_recipient_search' %}?q=" + encodeURIComponent(q) + '&mode=social')
                  .then(function (r) { return r.json(); })
                  .then(function (data) {
                    results.innerHTML = '';
                    (data.results || []).forEach(function (u) {
                      var row = document.createElement('a');
                      row.className = 'recipient-row';
                      row.textContent = u.username;
                      row.href = urlTemplate.replace('PLACEHOLDER', encodeURIComponent(u.username));
                      results.appendChild(row);
                    });
                    if (!(data.results || []).length) {
                      results.innerHTML = '<div class="empty-feed" style="font-size:0.75rem;">No matches.</div>';
                    }
                  });
              }, 250);
            });
          })();
        

// ---- mail/templates/mail/index.html ----
        (function () {
          function getCookie(name) {
            var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
            return match ? decodeURIComponent(match.pop()) : '';
          }
          document.addEventListener('click', function (e) {
            var btn = e.target.closest('.js-resolve-report');
            if (!btn) return;
            var reportId = btn.getAttribute('data-report');
            var status = btn.getAttribute('data-status');
            var urlTemplate = "{% url 'mail_report_resolve' 0 %}";
            fetch(urlTemplate.replace('/0/', '/' + reportId + '/'), {
              method: 'POST',
              headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
              body: 'status=' + status,
            }).then(function (r) {
              if (!r.ok) return;
              if (r.status === 204) {
                var item = document.getElementById('report-' + reportId);
                if (item) item.remove();
                return;
              }
              // Admin request - report stays open, just reload to show
              // the "(@admin) requested ..." banner.
              location.reload();
            });
          });

          document.addEventListener('click', function (e) {
            var btn = e.target.closest('.js-warn-open');
            if (!btn) return;
            var box = document.getElementById('report-warn-' + btn.getAttribute('data-report'));
            if (box) box.hidden = !box.hidden;
          });

          document.addEventListener('click', function (e) {
            var btn = e.target.closest('.js-warn-send');
            if (!btn) return;
            var reportId = btn.getAttribute('data-report');
            var box = document.getElementById('report-warn-' + reportId);
            var text = box.querySelector('.report-warn-text');
            if (!text.value.trim()) return;
            var urlTemplate = "{% url 'mail_report_warn' 0 %}";
            fetch(urlTemplate.replace('/0/', '/' + reportId + '/'), {
              method: 'POST',
              headers: { 'X-CSRFToken': getCookie('csrftoken'), 'Content-Type': 'application/x-www-form-urlencoded' },
              body: 'message=' + encodeURIComponent(text.value),
            }).then(function (r) {
              if (!r.ok) return;
              text.value = '';
              box.hidden = true;
              btn.closest('.report-warn-box').insertAdjacentHTML('beforebegin', '<div class="report-reason" style="color: var(--red-bright);">Warning sent.</div>');
            });
          });
        })();
      

// ---- mail/templates/mail/index.html ----
        (function () {
          function getCookie(name) {
            var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
            return match ? decodeURIComponent(match.pop()) : '';
          }
          document.addEventListener('click', function (e) {
            var btn = e.target.closest('.js-lift-action');
            if (!btn) return;
            if (!confirm('Lift this action now?')) return;
            var actionId = btn.getAttribute('data-action');
            var urlTemplate = "{% url 'mail_moderation_lift' 0 %}";
            fetch(urlTemplate.replace('/0/', '/' + actionId + '/'), {
              method: 'POST',
              headers: { 'X-CSRFToken': getCookie('csrftoken') },
            }).then(function (r) { if (r.ok) location.reload(); });
          });
        })();
      

// ---- mail/templates/mail/index.html ----
  (function () {
    function getCookie(name) {
      var match = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
      return match ? decodeURIComponent(match.pop()) : '';
    }

    // Categories search panel (Inbox only) - plain collapse/expand, same
    // toggle-open-close idea as the emoji panel in mail/_compose_
    // scripts.html, just scoped to this one page-level panel.
    document.addEventListener('click', function (e) {
      var toggle = e.target.closest('.categories-toggle');
      if (!toggle) return;
      var panel = toggle.parentElement.querySelector('.categories-panel');
      if (panel) panel.classList.toggle('open');
    });

    // Forward - lazy-loads the recipient-picker fragment into this
    // dots-menu's own dropdown-panel, same pattern as forum/index.html's
    // js-share-open.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-forward-open');
      if (!btn) return;
      var panel = btn.closest('.dropdown-panel');
      var trigger = panel && panel.previousElementSibling;
      if (!panel) return;
      if (panel.querySelector('.recipient-picker')) {
        panel.classList.add('open');
        if (trigger) trigger.classList.add('open');
        return;
      }
      var messageId = btn.getAttribute('data-message-id');
      var urlTemplate = "{% url 'mail_message_forward' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + messageId + '/'))
        .then(function (r) { return r.text(); })
        .then(function (html) {
          btn.remove();
          panel.insertAdjacentHTML('beforeend', html);
          panel.classList.add('open');
          if (trigger) trigger.classList.add('open');
        });
    });

    // Save/Unsave - plain boolean toggle.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-save-toggle');
      if (!btn) return;
      var messageId = btn.getAttribute('data-message-id');
      var urlTemplate = "{% url 'mail_message_save' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + messageId + '/'), {
        method: 'POST', headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data) return;
          btn.textContent = data.saved ? 'Unsave' : 'Save';
        });
    });

    // Delete message - soft delete (see mail.views.mail_message_delete),
    // just removes it from the DOM here; it survives for the
    // Director-only Chat Logs panel.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-message-delete');
      if (!btn) return;
      if (!confirm('Delete this message?')) return;
      var messageId = btn.getAttribute('data-message-id');
      var urlTemplate = "{% url 'mail_message_delete' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + messageId + '/'), {
        method: 'POST', headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) {
        if (!r.ok) return;
        var bubble = btn.closest('.message-bubble') || btn.closest('.thread-list-item');
        if (bubble) bubble.remove();
      });
    });

    // Mark as Read - one-shot, no further state to reflect beyond
    // disabling the button (the unread badge itself updates on next
    // page load, same as opening a thread already does).
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-mark-read');
      if (!btn) return;
      var messageId = btn.getAttribute('data-message-id');
      var urlTemplate = "{% url 'mail_message_mark_read' 0 %}";
      fetch(urlTemplate.replace('/0/', '/' + messageId + '/'), {
        method: 'POST', headers: { 'X-CSRFToken': getCookie('csrftoken') },
      }).then(function (r) {
        if (!r.ok) return;
        btn.textContent = 'Read';
        btn.disabled = true;
      });
    });

    // Fan Letters compression row - loads FAN_LETTER_PAGE_SIZE at a time,
    // "load more" appended on scroll-to-bottom of the panel itself.
    document.addEventListener('click', function (e) {
      var row = e.target.closest('.js-fan-letters-open');
      if (!row) return;
      var panel = row.nextElementSibling;
      if (!panel || !panel.classList.contains('fan-letters-panel')) return;
      var isOpen = panel.style.display !== 'none';
      if (isOpen) { panel.style.display = 'none'; return; }
      panel.style.display = 'block';
      if (panel.getAttribute('data-loaded')) return;
      panel.setAttribute('data-loaded', '1');
      loadFanLetters(panel, 0);
    });

    function loadFanLetters(panel, offset) {
      fetch("{% url 'mail_fan_letters_page' %}?offset=" + offset)
        .then(function (r) { return r.text(); })
        .then(function (html) {
          panel.insertAdjacentHTML('beforeend', html);
        });
    }

    document.addEventListener('click', function (e) {
      var more = e.target.closest('.js-fan-letters-more');
      if (!more) return;
      var panel = more.closest('.fan-letters-panel');
      var offset = parseInt(more.getAttribute('data-next-offset'), 10);
      more.remove();
      loadFanLetters(panel, offset);
    });

    // Flat mail list (Sent, ...) "load more" - see mail.views.
    // mail_list_page/_LIST_QUERYSET_BUILDERS. Appends into .mail-main,
    // the message loop's own direct parent, same append-at-the-end idea
    // as the Fan Letters panel above.
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.js-mail-list-more');
      if (!btn) return;
      var container = document.querySelector('.mail-main');
      var params = new URLSearchParams(window.location.search);
      params.set('category', btn.getAttribute('data-category'));
      params.set('offset', btn.getAttribute('data-offset'));
      btn.remove();
      fetch("{% url 'mail_list_page' %}?" + params.toString())
        .then(function (r) { return r.text(); })
        .then(function (html) { container.insertAdjacentHTML('beforeend', html); });
    });
  })();

// ---- mail/templates/mail/moderation_new.html ----
  (function () {
    var kindTabs = document.querySelectorAll('.mod-kind-tab');
    var unitTabs = document.querySelectorAll('.mod-unit-tab');
    var kindField = document.getElementById('id_kind');
    var unitField = document.getElementById('id_duration_unit');
    var durationFields = document.getElementById('mod-duration-fields');
    var permbanNote = document.getElementById('mod-permban-note');

    function setKind(kind) {
      kindField.value = kind;
      kindTabs.forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-kind') === kind); });
      durationFields.hidden = kind === 'perm_ban' || kind === 'warn';
      permbanNote.hidden = kind !== 'perm_ban';
    }
    function setUnit(unit) {
      unitField.value = unit;
      unitTabs.forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-unit') === unit); });
    }

    kindTabs.forEach(function (btn) {
      btn.addEventListener('click', function () { setKind(btn.getAttribute('data-kind')); });
    });
    unitTabs.forEach(function (btn) {
      btn.addEventListener('click', function () { setUnit(btn.getAttribute('data-unit')); });
    });

    setKind(kindField.value || 'mute');
    setUnit(unitField.value || unitTabs[0].getAttribute('data-unit'));
  })();

// ---- mail/templates/mail/report_new.html ----
  (function () {
    // Username search (single-select, with an avatar shown once picked
    // "to prevent confusion during the report") - only relevant when no
    // target was already handed off via the Report link in
    // _dots_menu.html (profile page / a Social message).
    var searchInput = document.getElementById('report-username-input');
    var resultsBox = document.getElementById('report-search-results');
    var targetTypeField = document.getElementById('report-target-type');
    var targetIdField = document.getElementById('report-target-id');
    var targetBox = document.getElementById('report-target-box');
    var searchBox = document.getElementById('report-username-search');
    var changeBtn = document.getElementById('report-target-change');

    function avatarHtml(url) {
      return url
        ? '<img src="' + url + '" class="report-target-avatar" alt="">'
        : '<span class="report-target-avatar report-target-avatar-blank">?</span>';
    }

    if (searchInput && resultsBox) {
      var timer = null;
      searchInput.addEventListener('input', function () {
        clearTimeout(timer);
        var q = searchInput.value.trim();
        if (!q) { resultsBox.innerHTML = ''; return; }
        timer = setTimeout(function () {
          fetch("{% url 'mail_recipient_search' %}?q=" + encodeURIComponent(q) + '&mode=report')
            .then(function (r) { return r.json(); })
            .then(function (data) {
              resultsBox.innerHTML = '';
              (data.results || []).forEach(function (u) {
                var row = document.createElement('div');
                row.className = 'report-search-row';
                var rowAvatar = u.profile_picture_url
                  ? '<img src="' + u.profile_picture_url + '" class="report-search-avatar" alt="">'
                  : '<span class="report-search-avatar report-search-avatar-blank">?</span>';
                row.innerHTML = rowAvatar + '<span>' + u.username + '</span>';
                row.addEventListener('click', function () {
                  targetTypeField.value = 'user';
                  targetIdField.value = u.id;
                  targetBox.innerHTML =
                    avatarHtml(u.profile_picture_url) +
                    '<div><div class="report-target-name">' + u.username + '</div>' +
                    '<div class="report-target-context">Reporting this account</div></div>' +
                    '<button type="button" class="report-target-change" id="report-target-change">[ CHANGE ]</button>';
                  targetBox.hidden = false;
                  searchBox.hidden = true;
                  resultsBox.innerHTML = '';
                  searchInput.value = '';
                });
                resultsBox.appendChild(row);
              });
              if (!(data.results || []).length) {
                resultsBox.innerHTML = '<div class="empty-feed" style="font-size:0.75rem;">No matches.</div>';
              }
            });
        }, 250);
      });
    }

    // Delegated since the [ CHANGE ] button gets replaced by the JS
    // above once a search result is picked.
    document.addEventListener('click', function (e) {
      if (!e.target.closest('#report-target-change')) return;
      targetTypeField.value = '';
      targetIdField.value = '';
      targetBox.hidden = true;
      searchBox.hidden = false;
      if (searchInput) searchInput.focus();
    });

    // Live character counter for the 1500-char reason field.
    var MAX_LEN = 1500;
    var reasonField = document.getElementById('{{ form.reason.id_for_label }}');
    var counter = document.getElementById('report-char-counter');
    if (reasonField && counter) {
      function updateCounter() {
        var len = reasonField.value.length;
        counter.textContent = len + '/' + MAX_LEN;
        counter.classList.toggle('warn', len >= MAX_LEN * 0.9 && len < MAX_LEN);
        counter.classList.toggle('limit', len >= MAX_LEN);
      }
      reasonField.addEventListener('input', updateCounter);
      updateCounter();
    }
  })();
