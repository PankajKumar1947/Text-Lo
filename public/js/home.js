const navigation = document.querySelector('nav');
const menuToggle = navigation.querySelector('.menu-toggle');
const closeMenu = () => menuToggle.setAttribute('aria-expanded', 'false');

menuToggle.addEventListener('click', () => {
  menuToggle.setAttribute('aria-expanded', menuToggle.getAttribute('aria-expanded') !== 'true');
});
document.addEventListener('click', event => {
  if (!navigation.contains(event.target) || event.target.closest('a')) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!navigation.contains(event.target)) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuToggle.focus();
  }
});
matchMedia('(max-width: 860px)').addEventListener('change', closeMenu);

const reserved = new Set(['login', 'register', 'start', 'dashboard', 'health', 'api', 'js', 'css', 'images', 'pages', 'fonts', 'socket.io']);
const input = document.querySelector('#slugInput');
const error = document.querySelector('#slugError');

function focusPlayground() {
  input.focus({ preventScroll: true });
  input.scrollIntoView({ block: 'center' });
}

input.oninput = () => { error.textContent = ''; };
document.querySelectorAll('[data-create]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    focusPlayground();
  });
});
if (location.hash === '#create') focusPlayground();

document.querySelector('#upgrade').onclick = event => {
  event.preventDefault();
  document.querySelector('#modal').showModal();
};
document.querySelectorAll('dialog').forEach(panel => {
  panel.onclick = event => {
    if (event.target === panel && !panel.matches(':hover')) panel.close();
  };
});

document.querySelector('#slugForm').onsubmit = event => {
  event.preventDefault();
  const name = input.value.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
    error.textContent = 'Use only letters, numbers, hyphens, or underscores.';
  } else if (reserved.has(name.toLowerCase())) {
    error.textContent = 'That name is reserved. Please choose another.';
  } else {
    return location.assign('/' + name);
  }
  input.focus();
};

// A local simulation. No playground is created until the visitor submits the form.
const preview = document.querySelector('.preview');
const steps = preview.querySelectorAll('figcaption button');
const playback = preview.querySelector('#playback');
const title = preview.querySelector('#demo-url');
const nameField = preview.querySelector('#demo-name');
const notes = preview.querySelector('#demo-notes');
const status = preview.querySelector('#demo-state');
const start = preview.querySelector('#demo-start');
const editor = preview.querySelector('#demo-editor');
const peer = preview.querySelector('.alex');
const room = 'team-notes';
const draft = '# Team standup\n- Review the new homepage\n- Share the launch plan';
const reply = '\n\nLooks great! Ready to ship.';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let stage = 0;
let tick = 0;
let timer;

function renderStage() {
  const joining = stage === 2;
  start.hidden = stage !== 0;
  editor.hidden = stage === 0;
  peer.hidden = !joining;
  title.textContent = 'textlo / ' + (stage === 0 ? 'start' : room);
  steps.forEach((button, index) => button.setAttribute('aria-pressed', index === stage));

  if (stage === 0) {
    nameField.textContent = room.slice(0, Math.floor(tick / 2));
    return;
  }

  const text = joining ? reply : draft;
  const count = Math.max(0, tick - 6);
  notes.textContent = (joining ? draft : '') + text.slice(0, count);
  notes.classList.toggle('caret', count < text.length);
  if (joining) {
    status.textContent = count < reply.length ? 'Alex is typing…' : '2 online · Synced';
  } else {
    status.textContent = count < draft.length ? 'Writing…' : 'Auto-saved';
  }
}

function selectStage(index) {
  stage = index;
  tick = timer ? 0 : 100;
  renderStage();
}

function setPlaying(playing) {
  clearInterval(timer);
  timer = null;
  playback.textContent = playing ? 'Ⅱ' : '▶';
  playback.setAttribute('aria-label', playing ? 'Pause demo' : 'Play demo');
  if (playing) {
    if (tick >= 100) tick = 0;
    timer = setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return;
      if (++tick >= 100) selectStage((stage + 1) % steps.length);
      else renderStage();
    }, 45);
  }
}

steps.forEach((button, index) => button.onclick = () => selectStage(index));
playback.onclick = () => setPlaying(!timer);
setPlaying(!reducedMotion.matches);
selectStage(0);
