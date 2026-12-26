const slug = document.querySelector('.slug').textContent;
const language = document.querySelector('#language');
const connection = document.querySelector('#status');
const share = document.querySelector('#share');
const shareLabel = share.querySelector('span');
let resetShare;
share.onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    shareLabel.textContent = 'Copied!';
    share.classList.add('copied');
    clearTimeout(resetShare);
    resetShare = setTimeout(() => {
      shareLabel.textContent = 'Copy link';
      share.classList.remove('copied');
    }, 2000);
  } catch {
    window.prompt('Copy playground link', location.href);
  }
};

const socket = io({
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
});

// Handle connection lifecycle and ensure room rejoin
socket.on("disconnect", () => {
  connection.title = connection.textContent = 'Reconnecting…';
  connection.classList.remove('online');
});

socket.on("connect", () => {
  connection.title = connection.textContent = 'Connected';
  connection.classList.add('online');
  socket.emit("join-room", slug);
});

socket.on("reconnect", () => {
  socket.emit("join-room", slug);
});

// Fallback reconnect check (useful for unstable free hosting)
setInterval(() => {
  if (!socket.connected) {
    socket.connect();
  }
}, 5000);


// Editor State
let isRemoteUpdate = false;
let editor;
let pendingContent = null;
let pendingLanguage = null;


// Debounce to reduce excessive socket traffic
function debounce(func, delay) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  }
}

// Send editor content to server
function sendMessage(message) {
  socket.emit("send-message", {
    slug: slug,
    message: message
  });
}

// Apply remote updates safely without triggering loops
function applyRemoteContent(msg) {
  if (!editor) {
    pendingContent = msg;
    return;
  }

  isRemoteUpdate = true;

  const position = editor.getPosition();
  editor.setValue(msg);

  if (position) {
    editor.setPosition(position);
  }

  isRemoteUpdate = false;
}

// Listen for updates from other users
socket.on("receive-message", (msg) => {
  applyRemoteContent(msg);
});

function applyRemoteLanguage(lang) {
  const normalized = lang || '';


  language.value = normalized;

  if (!editor) {
    pendingLanguage = normalized;
    return;
  }

  const model = editor.getModel();
  if (model) {
    monaco.editor.setModelLanguage(model, normalized || 'plaintext');
  }
}

socket.on("receive-language", (lang) => {
  applyRemoteLanguage(lang);
});


// Monaco editor
require.config({ paths: { 'vs': 'https://unpkg.com/monaco-editor@latest/min/vs' } });
require(['vs/editor/editor.main'], function () {
  // Custom theme for editor UI
  monaco.editor.defineTheme('textlo-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: '', foreground: '292837', background: 'FFFFFF' },
      { token: 'comment', foreground: '6B7280', fontStyle: 'italic' },
      { token: 'keyword', foreground: '8244CE' },
      { token: 'string', foreground: '087A58' },
      { token: 'number', foreground: 'CE491D' },
      { token: 'type', foreground: '2263D6' },
      { token: 'function', foreground: '2263D6' },
      { token: 'variable', foreground: '292837' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#292837',
      'editor.lineHighlightBackground': '#FCF9F4',
      'editor.selectionBackground': '#FFE2D4',
      'editorCursor.foreground': '#8244CE',
      'editorLineNumber.foreground': '#92909C',
      'editorLineNumber.activeForeground': '#454451',
    }
  });

  monaco.editor.defineTheme('textlo-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '9A9BA8', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'C5A4FF' },
      { token: 'string', foreground: '76DBAE' },
      { token: 'number', foreground: 'FFA47C' }
    ],
    colors: {
      'editor.background': '#1E1E23',
      'editor.foreground': '#F4F3EF',
      'editor.lineHighlightBackground': '#28282F',
      'editor.selectionBackground': '#604438',
      'editorCursor.foreground': '#FF8055',
      'editorLineNumber.foreground': '#91929D'
    }
  });
  const editorTheme = () => 'textlo-' + document.documentElement.dataset.theme;
  window.addEventListener('themechange', () => monaco.editor.setTheme(editorTheme()));

  // Initialize editor instance
  editor = monaco.editor.create(document.getElementById('container'), {
    value: '',
    padding: { top: 6 },
    lineHeight: 25,
    minimap: { enabled: false },
    wordWrap: 'on',
    language: '',
    theme: editorTheme(),
    fontSize: 15,
    fontFamily: "Menlo, Consolas, monospace",
    quickSuggestions: false,
    suggestOnTriggerCharacters: false,
    wordBasedSuggestions: false,
    parameterHints: { enabled: false },
    automaticLayout: true
  });

  // Hide loading UI
  const loader = document.getElementById('loader');
  if (loader) loader.classList.add('hidden');

  // Apply any content received before editor init
  if (pendingContent !== null) {
    applyRemoteContent(pendingContent);
  }
  if (pendingLanguage !== null) {
    applyRemoteLanguage(pendingLanguage);
    pendingLanguage = null;
  }

  const debouncedSendMessage = debounce(sendMessage, 2000);

  // Emit updates when user edits content
  editor.onDidChangeModelContent(() => {
    const editorValue = editor.getValue();

    if (isRemoteUpdate) return;

    debouncedSendMessage(editorValue);
  });
});

language.onchange = () => {
  applyRemoteLanguage(language.value);
  socket.emit("change-language", { slug, language: language.value });
};
