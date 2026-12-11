
import Reveal from 'reveal.js';

import { SocialNetworkModel } from './models/social-network.js';
import { createLiveScienceAPI } from './core/live-science-api.js';
import 'reveal.js/reset.css';
import 'reveal.js/reveal.css';
import '../css/style.css';
import '../css/premium.css';
import '../css/motion.css';
import { initMotionEffects } from './effects/motion.js';
import '../css/experience.css';
import '../css/cinematic.css';
import '../css/laboratory.css';
import '../css/responsive.css';
import '../css/living.css';
import { initLivingEffects } from './effects/living.js';
import { initLaboratory } from './effects/laboratory.js';
import { initExperienceEffects } from './effects/experience.js';

// ============================================================
// SOCIAL NEXUS — INTERACTIVE ENGINE 2.0
// PREMIUM EDITION
// ============================================================

// 01. CORE CONFIGURATION

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  Array.from(root.querySelectorAll(selector));

const byId = id => document.getElementById(id);

const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, value));

const pad = value => String(value).padStart(2, '0');

const motionPreference = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
);

const SVG_NS = 'http://www.w3.org/2000/svg';

const CONFIG = Object.freeze({
  version: '3.0.0',
  width: 1920,
  height: 1080,
  maxNetworkNodes: 16,
  backgroundFPS: 30,
  toastDuration: 2800,
  storagePrefix: 'social-nexus:',
  audioVolume: 0.075,
});

const PALETTE = Object.freeze({
  indigo: '#818cf8',
  cyan: '#38bdf8',
  purple: '#a855f7',
  green: '#34d399',
  teal: '#2dd4bf',
  amber: '#fbbf24',
  rose: '#fb7185',
});

function setText(id, value) {
  const element = byId(id);

  if (element) {
    element.textContent = String(value);
  }
}

function readStorage(key, fallback = null) {
  try {
    return localStorage.getItem(
      CONFIG.storagePrefix + key
    ) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(
      CONFIG.storagePrefix + key,
      String(value)
    );
  } catch {
    // Storage may be unavailable.
  }
}

function createSVG(tag, attributes = {}) {
  const element = document.createElementNS(
    SVG_NS,
    tag
  );

  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }

  return element;
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;

  if (text !== undefined) {
    element.textContent = String(text);
  }

  return element;
}

function normalizeText(value) {
  return String(value)
    .toLocaleLowerCase('ru')
    .replaceAll('ё', 'е')
    .replace(/\s+/g, ' ')
    .trim();
}

function isInteractiveTarget(target) {
  return target instanceof Element &&
    Boolean(
      target.closest(
        'input, textarea, select, button, a, ' +
        '[contenteditable="true"], [role="textbox"]'
      )
    );
}

function isTypingTarget(target) {
  return target instanceof Element &&
    Boolean(
      target.closest(
        'input, textarea, select, ' +
        '[contenteditable="true"], [role="textbox"]'
      )
    );
}

function setPressed(elements, predicate) {
  elements.forEach(element => {
    element.setAttribute(
      'aria-pressed',
      String(predicate(element))
    );
  });
}

function shuffleArray(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [result[i], result[j]] = [
      result[j],
      result[i],
    ];
  }

  return result;
}

const activeAnimations = new WeakMap();

function animateElement(
  element,
  duration = 260,
  distance = 8
) {
  if (
    !element ||
    motionPreference.matches ||
    document.documentElement.classList.contains('living-off') ||
    typeof element.animate !== 'function'
  ) {
    return;
  }

  activeAnimations.get(element)?.cancel();

  const animation = element.animate(
    [
      {
        opacity: 0.78,
      },
      {
        opacity: 1,
      },
    ],
    {
      duration: Math.max(duration, 420),
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    }
  );

  activeAnimations.set(element, animation);
}

function bindBackdropClose(dialog) {
  dialog?.addEventListener('click', event => {
    if (event.target !== dialog) return;

    const rect = dialog.getBoundingClientRect();

    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (outside) dialog.close();
  });
}

// ============================================================
// 02. NOTIFICATION ENGINE
// ============================================================

class NotificationEngine {
  constructor() {
    this.container = byId('toast-container');
    this.limit = 3;
    this.lastMessage = '';
    this.lastTime = 0;
    this.timers = new Map();
  }

  remove(toast) {
    const timer = this.timers.get(toast);

    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(toast);
    }

    toast.remove();
  }

  show(message, type = 'info') {
    if (!this.container) return;

    const now = performance.now();

    if (
      this.lastMessage === message &&
      now - this.lastTime < 600
    ) {
      return;
    }

    this.lastMessage = message;
    this.lastTime = now;

    while (
      this.container.children.length >= this.limit
    ) {
      this.remove(this.container.firstElementChild);
    }

    const toast = createElement(
      'div',
      `toast ${type}`,
      message
    );

    this.container.append(toast);

    const timer = window.setTimeout(() => {
      this.remove(toast);
    }, CONFIG.toastDuration);

    this.timers.set(toast, timer);
  }

  clear() {
    for (const toast of [...this.timers.keys()]) {
      this.remove(toast);
    }
  }
}

const notifications = new NotificationEngine();

// ============================================================
// 03. SOUND ENGINE — WEB AUDIO API
// ============================================================

class SoundEngine {
  constructor() {
    this.context = null;
    this.master = null;

    this.enabled =
      readStorage('sound', 'false') === 'true';

    this.volume = CONFIG.audioVolume;
    this.lastSound = -Infinity;

    this.initializing = null;
    this.toggling = false;
    this.voices = new Set();
  }

  async initialize() {
    if (this.context?.state === 'running') {
      return true;
    }

    if (this.initializing) {
      return this.initializing;
    }

    this.initializing = this.createContext();

    try {
      return await this.initializing;
    } finally {
      this.initializing = null;
    }
  }

  async createContext() {
    try {
      if (
        !this.context ||
        this.context.state === 'closed'
      ) {
        const AudioContextClass =
          window.AudioContext ||
          window.webkitAudioContext;

        if (!AudioContextClass) return false;

        this.context = new AudioContextClass();

        this.master = this.context.createGain();

        this.master.gain.value =
          this.enabled ? this.volume : 0;

        this.master.connect(
          this.context.destination
        );
      }

      if (this.context.state !== 'running') {
        await this.context.resume();
      }

      return this.context.state === 'running';
    } catch (error) {
      console.warn('Social Nexus Audio:', error);

      return false;
    }
  }

  updateVolume() {
    if (!this.context || !this.master) return;

    const now = this.context.currentTime;

    this.master.gain.cancelScheduledValues(now);

    this.master.gain.setTargetAtTime(
      this.enabled ? this.volume : 0,
      now,
      0.015
    );
  }

  setVolume(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) return;

    this.volume = clamp(number, 0, 0.15);

    this.updateVolume();
  }

  async toggle() {
    if (this.toggling) return;

    this.toggling = true;

    try {
      if (this.enabled) {
        this.enabled = false;

        this.updateVolume();

        writeStorage('sound', false);

        this.updateUI();

        notifications.show(
          'Звуковые эффекты отключены'
        );

        return;
      }

      const available = await this.initialize();

      if (!available) {
        notifications.show(
          'Звук недоступен в этом браузере',
          'warning'
        );

        return;
      }

      this.enabled = true;

      this.updateVolume();

      writeStorage('sound', true);

      this.updateUI();

      this.play('success');

      notifications.show(
        'Звуковые эффекты включены',
        'success'
      );
    } finally {
      this.toggling = false;
    }
  }

  updateUI() {
    $$('[data-action="sound"]').forEach(button => {
      const label = this.enabled
        ? 'Отключить звук'
        : 'Включить звук';

      button.setAttribute(
        'aria-pressed',
        String(this.enabled)
      );

      button.setAttribute('aria-label', label);
      button.title = label;
    });
  }

  tone(
    frequency,
    duration = 0.1,
    delay = 0,
    amplitude = 0.3,
    waveform = 'sine'
  ) {
    if (
      !this.enabled ||
      !this.context ||
      !this.master ||
      this.context.state !== 'running' ||
      document.hidden
    ) {
      return;
    }

    if (this.voices.size >= 16) return;

    const now = this.context.currentTime + delay;

    const oscillator =
      this.context.createOscillator();

    const envelope =
      this.context.createGain();

    oscillator.type = waveform;

    oscillator.frequency.setValueAtTime(
      frequency,
      now
    );

    envelope.gain.setValueAtTime(0.001, now);

    envelope.gain.exponentialRampToValueAtTime(
      Math.max(0.002, amplitude),
      now + Math.min(0.015, duration / 3)
    );

    envelope.gain.exponentialRampToValueAtTime(
      0.001,
      now + duration
    );

    oscillator.connect(envelope);
    envelope.connect(this.master);

    this.voices.add(oscillator);

    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();

      this.voices.delete(oscillator);
    };

    oscillator.start(now);
    oscillator.stop(now + duration + 0.025);
  }

  play(type = 'click') {
    if (
      !this.enabled ||
      this.context?.state !== 'running' ||
      document.hidden
    ) {
      return;
    }

    const now = performance.now();

    if (now - this.lastSound < 45) return;

    this.lastSound = now;

    switch (type) {
      case 'navigation':
        this.tone(440, 0.09, 0, 0.25);
        this.tone(660, 0.12, 0.045, 0.18);
        break;

      case 'success':
        this.tone(523.25, 0.15, 0, 0.35);
        this.tone(659.25, 0.15, 0.07, 0.28);
        this.tone(783.99, 0.2, 0.14, 0.25);
        break;

      case 'incorrect':
        this.tone(330, 0.12, 0, 0.23);
        this.tone(247, 0.16, 0.08, 0.18);
        break;

      case 'complete':
        [523.25, 659.25, 783.99, 1046.5]
          .forEach((frequency, index) => {
            this.tone(
              frequency,
              0.25,
              index * 0.1,
              0.25
            );
          });
        break;

      case 'network':
        this.tone(740, 0.1, 0, 0.18);
        this.tone(880, 0.13, 0.06, 0.16);
        break;

      case 'open':
        this.tone(480, 0.09, 0, 0.2);
        this.tone(720, 0.1, 0.05, 0.15);
        break;

      case 'close':
        this.tone(720, 0.08, 0, 0.15);
        this.tone(480, 0.09, 0.04, 0.18);
        break;

      default:
        this.tone(580, 0.075, 0, 0.22);
    }
  }
}

const sound = new SoundEngine();

// ============================================================
// 04. AMBIENT NETWORK ENGINE 2.0
// ============================================================

class AmbientNetwork {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas?.getContext('2d') ?? null;

    this.width = 0;
    this.height = 0;
    this.particles = [];

    this.frame = null;
    this.resizeFrame = null;

    this.running = false;
    this.lastFrame = 0;

    this.pauseReasons = new Set();

    this.lowPower =
      (navigator.hardwareConcurrency || 8) <= 4;

    this.fps = this.lowPower
      ? 24
      : CONFIG.backgroundFPS;

    this.interval = 1000 / this.fps;

    this.connectionDistance = 150;

    this.color = [129, 140, 248];
    this.targetColor = [...this.color];

    this.animate = this.animate.bind(this);

    if (!this.context) return;

    if (document.hidden) {
      this.pauseReasons.add('visibility');
    }

    if (motionPreference.matches) {
      this.pauseReasons.add('motion');
    }

    window.addEventListener('resize', () => {
      if (this.resizeFrame !== null) {
        cancelAnimationFrame(this.resizeFrame);
      }

      this.resizeFrame = requestAnimationFrame(() => {
        this.resize();
        this.resizeFrame = null;
      });
    }, { passive: true });

    document.addEventListener(
      'visibilitychange',
      () => {
        this.setPaused(
          'visibility',
          document.hidden
        );
      }
    );

    motionPreference.addEventListener(
      'change',
      event => {
        this.setPaused('motion', event.matches);
      }
    );

    this.resize();
  }

  setPaused(reason, paused) {
    if (paused) {
      this.pauseReasons.add(reason);
    } else {
      this.pauseReasons.delete(reason);
    }

    if (this.pauseReasons.size) {
      this.stop();

      if (!document.hidden) this.draw();
    } else {
      this.start();
    }
  }

  setAccent(accent) {
    const hex = PALETTE[accent] || PALETTE.indigo;

    this.targetColor = [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];

    if (!this.running) {
      this.color = [...this.targetColor];
      this.draw();
    }
  }

  resize() {
    if (!this.context) return;

    const oldWidth = this.width;
    const oldHeight = this.height;

    const dpr = Math.min(
      window.devicePixelRatio || 1,
      this.lowPower ? 1.25 : 1.5
    );

    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);

    this.canvas.width = Math.round(
      this.width * dpr
    );

    this.canvas.height = Math.round(
      this.height * dpr
    );

    this.context.setTransform(
      dpr, 0, 0, dpr, 0, 0
    );

    const count = clamp(
      Math.round(
        this.width * this.height / 34000
      ),
      16,
      this.lowPower ? 42 : 65
    );

    this.connectionDistance =
      this.width < 700 ? 95 : 145;

    if (oldWidth && oldHeight) {
      this.particles.forEach(particle => {
        particle.x *= this.width / oldWidth;
        particle.y *= this.height / oldHeight;
      });
    }

    if (this.particles.length > count) {
      this.particles.length = count;
    }

    while (this.particles.length < count) {
      this.particles.push(this.createParticle());
    }

    this.draw();
  }

  createParticle() {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,

      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,

      radius: 0.7 + Math.random() * 1.6,
      opacity: 0.22 + Math.random() * 0.45,
    };
  }

  update(delta = 1) {
    for (let i = 0; i < 3; i++) {
      this.color[i] +=
        (this.targetColor[i] - this.color[i]) * 0.09;
    }

    for (const particle of this.particles) {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;

      if (particle.x < 0) {
        particle.x = this.width;
      }

      if (particle.x > this.width) {
        particle.x = 0;
      }

      if (particle.y < 0) {
        particle.y = this.height;
      }

      if (particle.y > this.height) {
        particle.y = 0;
      }
    }
  }

  draw() {
    if (!this.context) return;

    const ctx = this.context;

    const rgb = this.color
      .map(Math.round)
      .join(',');

    const maxDistance =
      this.connectionDistance;

    const maxDistanceSquared =
      maxDistance * maxDistance;

    ctx.clearRect(
      0, 0, this.width, this.height
    );

    // Group connections by opacity to reduce
    // the number of canvas draw calls.

    const buckets = [
      [], [], [], [], [],
    ];

    for (let i = 0; i < this.particles.length; i++) {
      const a = this.particles[i];

      for (
        let j = i + 1;
        j < this.particles.length;
        j++
      ) {
        const b = this.particles[j];

        const dx = a.x - b.x;
        const dy = a.y - b.y;

        const squared = dx * dx + dy * dy;

        if (squared >= maxDistanceSquared) {
          continue;
        }

        const strength =
          1 - Math.sqrt(squared) / maxDistance;

        const bucket = clamp(
          Math.floor(strength * 5),
          0,
          4
        );

        buckets[bucket].push([a, b]);
      }
    }

    ctx.lineWidth = 0.8;

    buckets.forEach((connections, index) => {
      if (!connections.length) return;

      ctx.beginPath();

      connections.forEach(([a, b]) => {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      });

      ctx.strokeStyle =
        `rgba(${rgb},${(index + 1) * 0.045})`;

      ctx.stroke();
    });

    for (const particle of this.particles) {
      ctx.beginPath();

      ctx.arc(
        particle.x,
        particle.y,
        particle.radius,
        0,
        Math.PI * 2
      );

      ctx.fillStyle =
        `rgba(${rgb},${particle.opacity})`;

      ctx.fill();
    }
  }

  animate(timestamp) {
    if (!this.running) return;

    const elapsed = timestamp - this.lastFrame;

    if (elapsed >= this.interval) {
      const delta = clamp(
        elapsed / this.interval,
        0.5,
        2
      );

      this.lastFrame =
        timestamp - elapsed % this.interval;

      this.update(delta);
      this.draw();
    }

    this.frame = requestAnimationFrame(
      this.animate
    );
  }

  start() {
    if (
      !this.context ||
      this.running ||
      document.hidden ||
      motionPreference.matches ||
      this.pauseReasons.size
    ) {
      return;
    }

    this.running = true;
    this.lastFrame = performance.now();

    this.frame = requestAnimationFrame(
      this.animate
    );
  }

  stop() {
    this.running = false;

    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }
}

const ambient = new AmbientNetwork(
  byId('network-canvas')
);

// ============================================================
// 05. SOCIAL LEVELS EXPLORER
// ============================================================

class SocialLevelsExplorer {
  constructor() {
    this.buttons = $$('[data-level]');
    this.panels = $$('[data-level-panel]');

    this.active = 'micro';

    this.visited = new Set();

    this.buttons.forEach(button => {
      button.addEventListener('click', () => {
        if (this.select(button.dataset.level)) {
          sound.play();
        }
      });
    });

    this.select(this.active, false);
  }

  select(level, animate = true) {
    if (
      !['micro', 'meso', 'macro'].includes(level)
    ) {
      return false;
    }

    const changed = this.active !== level;

    this.active = level;
    this.visited.add(level);

    setPressed(
      this.buttons,
      button => button.dataset.level === level
    );

    this.panels.forEach(panel => {
      panel.hidden =
        panel.dataset.levelPanel !== level;

      if (!panel.hidden && animate && changed) {
        animateElement(panel);
      }
    });

    return changed;
  }
}

// ============================================================
// 06. SOCIOLOGICAL THEORY DATABASE
// ============================================================

const THEORY_DATA = Object.freeze({
  weber: {
    name: 'МАКС ВЕБЕР',

    heading: 'Смысл и мотивы действий',

    description:
      'Каждый студент ориентирует своё поведение ' +
      'на действия других участников. Одни стремятся ' +
      'получить хорошую оценку, другие руководствуются ' +
      'ответственностью перед командой. Для Вебера ' +
      'важно понять субъективный смысл этих действий.',

    keyword: 'Субъективный смысл',
  },

  mead: {
    name: 'ДЖОРДЖ ГЕРБЕРТ МИД',

    heading: 'Символы и общие значения',

    description:
      'Участники проекта используют язык, жесты, ' +
      'профессиональные термины и общие символы. ' +
      'Они учатся учитывать позиции друг друга, ' +
      'а согласованные значения позволяют ' +
      'координировать совместную деятельность.',

    keyword: 'Символическое взаимодействие',
  },

  homans: {
    name: 'ДЖОРДЖ ХОМАНС',

    heading: 'Обмен и последствия поведения',

    description:
      'Студенты обмениваются знаниями, временем, ' +
      'помощью и признанием. Если сотрудничество ' +
      'приносит значимые положительные результаты, ' +
      'вероятность повторения такого поведения ' +
      'может увеличиваться.',

    keyword: 'Социальный обмен',
  },

  goffman: {
    name: 'ЭРВИНГ ГОФМАН',

    heading: 'Самопрезентация и впечатления',

    description:
      'На защите проекта студенты демонстрируют ' +
      'подготовленность и согласованность команды. ' +
      'За пределами публичного выступления их ' +
      'поведение может быть менее формальным. ' +
      'Гофман анализирует подобные различия через ' +
      'метафору театрального представления.',

    keyword: 'Управление впечатлениями',
  },

  sorokin: {
    name: 'ПИТИРИМ СОРОКИН',

    heading: 'Личность, общество и культура',

    description:
      'Совместный проект объединяет личности, ' +
      'социальные отношения и культурные значения. ' +
      'Нормы, ценности и знания направляют поведение ' +
      'участников, образуя взаимосвязанную ' +
      'социокультурную систему.',

    keyword: 'Социокультурное взаимодействие',
  },
  festinger: {"name": "ЛЕОН ФЕСТИНГЕР", "heading": "Социальное сравнение", "description": "Студенты сопоставляют свои результаты с результатами других, особенно когда объективный критерий неясен.", "keyword": "Социальное сравнение"},
  tajfel: {"name": "АНРИ ТЭДЖФЕЛ И ДЖОН ТЁРНЕР", "heading": "Социальная идентичность", "description": "Принадлежность к команде становится частью самоопределения и может влиять на оценку других групп.", "keyword": "Социальная идентичность"},
  bandura: {"name": "АЛЬБЕРТ БАНДУРА", "heading": "Наблюдение и обучение", "description": "Участники осваивают способы работы, наблюдая за действиями других и их последствиями.", "keyword": "Социальное научение"},
  granovetter: {"name": "МАРК ГРАНОВЕТТЕР", "heading": "Слабые связи", "description": "Знакомые вне близкого круга могут сообщить команде о новых ресурсах и возможностях.", "keyword": "Слабые связи"},
  blumer: {"name": "ГЕРБЕРТ БЛУМЕР", "heading": "Интерпретация значений", "description": "Студенты согласуют значение терминов и пересматривают его в ходе совместной работы.", "keyword": "Символический интеракционизм"},
});

class TheoryExplorer {
  constructor() {
    this.buttons = $$('[data-theory]');
    this.output = byId('theory-output');

    this.active = null;
    this.visited = new Set();

    this.buttons.forEach(button => {
      button.addEventListener('click', () => {
        if (this.select(button.dataset.theory)) {
          sound.play();
        }
      });
    });

    this.select('weber', false);
  }

  select(key, animate = true) {
    if (!Object.hasOwn(THEORY_DATA, key)) {
      return false;
    }

    if (this.active === key) return false;

    const theory = THEORY_DATA[key];

    this.active = key;
    this.visited.add(key);

    setPressed(
      this.buttons,
      button => button.dataset.theory === key
    );

    setText('theory-name', theory.name);
    setText('theory-heading', theory.heading);

    setText(
      'theory-description',
      theory.description
    );

    setText(
      'theory-keyword',
      theory.keyword
    );

    if (animate) {
      animateElement(this.output, 280);
    }

    return true;
  }
}

// ============================================================
// 07. SOCIAL NETWORK LAB — GRAPH ENGINE
// ============================================================

class SocialNetworkLab {
  constructor() {
    this.svg = byId('social-network-svg');

    this.nodeLayer =
      byId('social-network-nodes');

    this.edgeLayer =
      byId('social-network-edges');

    this.buttons = $$('[data-network-action]');

    this.nodes = [];
    this.edges = new Set();

    this.nextId = 1;
    this.selectedNode = null;

    this.buttons.forEach(button => {
      button.addEventListener('click', () => {
        this.handleAction(
          button.dataset.networkAction
        );
      });
    });

    this.nodeLayer?.addEventListener(
      'click',
      event => {
        const node = event.target.closest(
          '[data-node-id]'
        );

        if (node) {
          this.inspectNode(
            Number(node.dataset.nodeId)
          );
        }
      }
    );

    this.nodeLayer?.addEventListener(
      'keydown',
      event => {
        if (
          event.key !== 'Enter' &&
          event.key !== ' '
        ) {
          return;
        }

        const node = event.target.closest(
          '[data-node-id]'
        );

        if (!node) return;

        event.preventDefault();
        event.stopPropagation();

        this.inspectNode(
          Number(node.dataset.nodeId)
        );
      }
    );

    this.reset();
  }

  edgeKey(a, b) {
    return a < b
      ? `${a}:${b}`
      : `${b}:${a}`;
  }

  reset() {
    this.nodes = [1, 2, 3, 4, 5];

    this.nextId = 6;
    this.selectedNode = null;

    this.edges = new Set([
      '1:2',
      '1:3',
      '1:4',
      '1:5',
    ]);

    this.render();

    this.feedback(
      'Начальная модель: 5 участников, 4 связи. ' +
      'Нажмите на участника, чтобы изучить его связи.'
    );
  }

  addNode() {
    if (
      this.nodes.length >= CONFIG.maxNetworkNodes
    ) {
      this.feedback(
        'Достигнут предел участников модели.'
      );

      return;
    }

    const id = this.nextId++;

    this.nodes.push(id);

    this.selectedNode = null;

    this.render();

    this.feedback(
      `Участник ${id} добавлен. ` +
      'Он пока не имеет связей и образует ' +
      'отдельный компонент сети.'
    );

    sound.play('network');
  }

  availableEdges() {
    const available = [];

    for (let i = 0; i < this.nodes.length; i++) {
      for (
        let j = i + 1;
        j < this.nodes.length;
        j++
      ) {
        const a = this.nodes[i];
        const b = this.nodes[j];

        const key = this.edgeKey(a, b);

        if (!this.edges.has(key)) {
          available.push({ a, b, key });
        }
      }
    }

    return available;
  }

  addEdge() {
    const available = this.availableEdges();

    if (!available.length) {
      this.feedback(
        'Все возможные связи уже существуют.'
      );

      return;
    }

    const degrees = this.getDegrees();

    const componentMap = this.getComponentMap();

    available.sort((first, second) => {
      const rank = edge => {
        const differentComponents =
          componentMap.get(edge.a) !==
          componentMap.get(edge.b);

        const degreeSum =
          degrees.get(edge.a) +
          degrees.get(edge.b);

        return (
          (differentComponents ? 0 : 100) +
          degreeSum
        );
      };

      return rank(first) - rank(second);
    });

    const edge = available[0];

    const before = this.getComponents();

    this.edges.add(edge.key);

    this.selectedNode = null;

    this.render();

    const after = this.getComponents();

    const explanation = after < before
      ? ' Раздельные компоненты объединились.'
      : ' Плотность социальной сети увеличилась.';

    this.feedback(
      `Создана связь ${edge.a} ↔ ${edge.b}.` +
      explanation
    );

    sound.play('network');
  }

  removeEdge() {
    if (!this.edges.size) {
      this.feedback(
        'В модели больше нет связей.'
      );

      return;
    }

    const before = this.getComponents();

    const key = Array.from(this.edges).at(-1);

    this.edges.delete(key);

    const [a, b] = key.split(':');

    this.selectedNode = null;

    this.render();

    const after = this.getComponents();

    const explanation = after > before
      ? ' Сеть разделилась на компоненты.'
      : ' Связность сети сохранилась.';

    this.feedback(
      `Связь ${a} ↔ ${b} удалена.` +
      explanation
    );

    sound.play();
  }


  /**
   * Creates an independent scientific model
   * from the current laboratory state.
   */
  createModel() {
    const edges = [...this.edges].map(
      edge => edge.split(':').map(Number)
    );

    return new SocialNetworkModel(
      this.nodes,
      edges
    );
  }

  getDegrees() {
    return this.createModel().getDegrees();
  }

  getAdjacency() {
    return this.createModel().getAdjacency();
  }

  getComponentMap() {
    return this.createModel().getComponentMap();
  }

  getComponents() {
    return this.createModel().getComponents();
  }

  getDensity() {
    return this.createModel().getDensity();
  }

  getStatistics() {
    return this.createModel().getStatistics();
  }



  getPositions() {
    const positions = new Map();

    const cx = 400;
    const cy = 220;

    const count = this.nodes.length;

    if (!count) return positions;

    positions.set(this.nodes[0], {
      x: cx,
      y: cy,
    });

    const remaining = count - 1;

    for (let i = 0; i < remaining; i++) {
      const angle =
        -Math.PI / 2 +
        (i / remaining) * Math.PI * 2;

      positions.set(this.nodes[i + 1], {
        x: cx + Math.cos(angle) * 300,
        y: cy + Math.sin(angle) * 165,
      });
    }

    return positions;
  }

  updateMetrics() {
    const statistics = this.getStatistics();

    setText(
      'network-node-count',
      statistics.nodes
    );

    setText(
      'network-edge-count',
      statistics.edges
    );

    setText(
      'network-density',
      `${Math.round(statistics.density * 100)}%`
    );

    setText(
      'network-components',
      statistics.components
    );

    const complete =
      statistics.edges >=
      statistics.nodes *
      (statistics.nodes - 1) / 2;

    this.buttons.forEach(button => {
      switch (button.dataset.networkAction) {
        case 'add-node':
          button.disabled =
            statistics.nodes >=
            CONFIG.maxNetworkNodes;
          break;

        case 'add-edge':
          button.disabled = complete;
          break;

        case 'remove-edge':
          button.disabled =
            statistics.edges === 0;
          break;
      }
    });
  }

  render() {
    if (!this.nodeLayer || !this.edgeLayer) {
      return;
    }

    const positions = this.getPositions();

    const degrees = this.getDegrees();

    const edgeFragment =
      document.createDocumentFragment();

    const nodeFragment =
      document.createDocumentFragment();

    for (const edge of this.edges) {
      const [a, b] = edge.split(':').map(Number);

      const start = positions.get(a);
      const end = positions.get(b);

      if (!start || !end) continue;

      const line = createSVG('line', {
        x1: start.x,
        y1: start.y,
        x2: end.x,
        y2: end.y,

        'data-edge-key': edge,
      });

      edgeFragment.append(line);
    }

    for (const id of this.nodes) {
      const position = positions.get(id);
      const degree = degrees.get(id);

      const group = createSVG('g', {
        'data-node-id': id,
        tabindex: 0,
        role: 'button',

        'aria-label':
          `Участник ${id}, связей: ${degree}`,

        'aria-pressed': 'false',
      });

      group.style.cursor = 'pointer';

      const radius =
        this.nodes.length > 12 ? 18 : 24;

      const circle = createSVG('circle', {
        cx: position.x,
        cy: position.y,
        r: radius,
      });

      if (degree === 0) {
        circle.style.strokeDasharray = '5 4';
        circle.style.opacity = '0.65';
      }

      const title = createSVG('title');

      title.textContent =
        `Участник ${id}. Количество связей: ${degree}`;

      const label = createSVG('text', {
        x: position.x,
        y: position.y,

        'pointer-events': 'none',
      });

      label.textContent = id;

      group.append(title, circle, label);

      nodeFragment.append(group);
    }

    this.edgeLayer.replaceChildren(edgeFragment);

    this.nodeLayer.replaceChildren(nodeFragment);

    this.updateMetrics();
    this.updateSelection();
  }

  inspectNode(id) {
    if (!this.nodes.includes(id)) return;

    if (this.selectedNode === id) {
      this.selectedNode = null;

      this.updateSelection();

      this.feedback(
        'Выделение снято. Выберите участника ' +
        'для изучения его социальных связей.'
      );

      sound.play();

      return;
    }

    this.selectedNode = id;

    const adjacency = this.getAdjacency();

    const neighbors = adjacency.get(id);

    const centrality = this.nodes.length > 1
      ? Math.round(
          neighbors.length /
          (this.nodes.length - 1) * 100
        )
      : 0;

    this.updateSelection();

    if (!neighbors.length) {
      this.feedback(
        `Участник ${id} изолирован: ` +
        'социальных связей нет.'
      );
    } else {
      this.feedback(
        `Участник ${id}: связей — ${neighbors.length}. ` +
        `Соседи: ${neighbors.join(', ')}. ` +
        `Нормированная степенная центральность: ${centrality}%.`
      );
    }

    sound.play('network');
  }

  updateSelection() {
    if (!this.nodeLayer || !this.edgeLayer) return;

    const selected = this.selectedNode;

    const adjacency = this.getAdjacency();

    const neighbors = new Set(
      adjacency.get(selected) || []
    );

    $$('[data-node-id]', this.nodeLayer)
      .forEach(group => {
        const id = Number(group.dataset.nodeId);

        const active = id === selected;

        const related =
          selected === null ||
          active ||
          neighbors.has(id);

        group.style.opacity =
          related ? '1' : '0.28';

        group.setAttribute(
          'aria-pressed',
          String(active)
        );

        const circle = $('circle', group);

        if (circle) {
          circle.style.strokeWidth =
            active ? '4' : '';

          circle.style.stroke =
            active ? '#f8fafc' : '';
        }
      });

    $$('[data-edge-key]', this.edgeLayer)
      .forEach(line => {
        const [a, b] = line.dataset.edgeKey
          .split(':')
          .map(Number);

        const active =
          selected === null ||
          a === selected ||
          b === selected;

        line.style.opacity =
          active ? '1' : '0.12';

        line.style.strokeWidth =
          selected !== null && active
            ? '3'
            : '';
      });
  }

  feedback(message) {
    setText('network-feedback', message);
  }

  handleAction(action) {
    switch (action) {
      case 'add-node':
        this.addNode();
        break;

      case 'add-edge':
        this.addEdge();
        break;

      case 'remove-edge':
        this.removeEdge();
        break;

      case 'reset':
        this.reset();
        sound.play();
        break;
    }
  }
}

// ============================================================
// 08. INTERACTION LAB — SCENARIO DATABASE
// ============================================================

const SCENARIOS = Object.freeze({
  team: {
    title: 'Командный проект',

    description:
      'Участники учебного проекта не могут согласовать ' +
      'распределение обязанностей.',

    options: [
      {
        title: 'Обсудить обязанности',

        description:
          'Согласовать интересы участников.',

        resultTitle: 'Сотрудничество',

        result:
          'Открытое обсуждение помогает распределить ' +
          'задачи, учесть возможности участников ' +
          'и сформировать общую ответственность. ' +
          'Такое взаимодействие способствует координации.',

        tone: 'positive',
      },

      {
        title: 'Работать независимо',

        description:
          'Отказаться от координации.',

        resultTitle: 'Ослабление координации',

        result:
          'Самостоятельная работа может быть эффективной ' +
          'для отдельных задач. Однако отсутствие ' +
          'согласования повышает вероятность повторения ' +
          'работы и несовместимости решений.',

        tone: 'warning',
      },

      {
        title: 'Навязать решение',

        description:
          'Не учитывать мнения остальных.',

        resultTitle: 'Риск социального конфликта',

        result:
          'Игнорирование интересов участников может ' +
          'снизить доверие, вызвать недовольство ' +
          'и осложнить дальнейшее сотрудничество.',

        tone: 'negative',
      },
    ],
  },

  competition: {
    title: 'Конкурс учебных проектов',

    description:
      'Несколько команд претендуют на первое место. ' +
      'Участникам необходимо выбрать стратегию поведения.',

    options: [
      {
        title: 'Улучшить свой проект',

        description:
          'Соблюдать правила конкурса.',

        resultTitle: 'Конструктивная конкуренция',

        result:
          'Соперничество в рамках общих правил ' +
          'может стимулировать развитие навыков, ' +
          'поиск новых решений и повышение качества работы.',

        tone: 'positive',
      },

      {
        title: 'Обменяться опытом',

        description:
          'Сотрудничать с другими командами.',

        resultTitle: 'Сочетание социальных процессов',

        result:
          'Конкуренция может сочетаться с сотрудничеством. ' +
          'Команды продолжают соперничать, одновременно ' +
          'обмениваясь знаниями в допустимых пределах.',

        tone: 'positive',
      },

      {
        title: 'Обесценивать соперников',

        description:
          'Перенести внимание на личные оценки.',

        resultTitle: 'Деструктивное соперничество',

        result:
          'Личные нападки могут усиливать напряжённость ' +
          'и превращать регулируемую конкуренцию ' +
          'в социальный конфликт.',

        tone: 'negative',
      },
    ],
  },

  adaptation: {
    title: 'Новый учебный коллектив',

    description:
      'Первокурсник приходит в новую группу, где уже ' +
      'формируются собственные нормы и социальные связи.',

    options: [
      {
        title: 'Познакомиться с группой',

        description:
          'Постепенно включаться в общение.',

        resultTitle: 'Социальная адаптация',

        result:
          'Знакомство с участниками и правилами среды ' +
          'помогает формировать социальные связи, ' +
          'понимать ожидания и осваивать роль студента.',

        tone: 'positive',
      },

      {
        title: 'Сначала наблюдать',

        description:
          'Изучить особенности коллектива.',

        resultTitle: 'Постепенное освоение среды',

        result:
          'Наблюдение позволяет понять нормы и ожидания. ' +
          'Человек может постепенно выбрать комфортный ' +
          'способ участия в жизни группы.',

        tone: 'positive',
      },

      {
        title: 'Игнорировать общие правила',

        description:
          'Не учитывать социальный контекст.',

        resultTitle: 'Трудности согласования',

        result:
          'Несоблюдение необходимых общих правил может ' +
          'привести к недопониманию. При этом адаптация ' +
          'не предполагает отказа от индивидуальности.',

        tone: 'warning',
      },
    ],
  },
  chat: {"title": "Неясное сообщение", "description": "В учебном чате короткий ответ показался резким.", "options": [{"title": "Уточнить смысл", "description": "Спросить, что имелось в виду.", "resultTitle": "Уточнить смысл", "result": "Уточнение снижает риск ошибочной интерпретации.", "tone": "positive"}, {"title": "Отложить обсуждение", "description": "Вернуться к вопросу позже.", "resultTitle": "Отложить обсуждение", "result": "Пауза может помочь, но проблема останется открытой.", "tone": "warning"}, {"title": "Сразу обвинить", "description": "Приписать автору намерение.", "resultTitle": "Сразу обвинить", "result": "Обвинение может усилить напряжение.", "tone": "negative"}]},
  rumor: {"title": "Непроверенная новость", "description": "В группе появилась новость без источника.", "options": [{"title": "Проверить источник", "description": "Найти первичное сообщение.", "resultTitle": "Проверить источник", "result": "Проверка помогает отличить факт от слуха.", "tone": "positive"}, {"title": "Отложить обсуждение", "description": "Вернуться к вопросу позже.", "resultTitle": "Отложить обсуждение", "result": "Пауза может помочь, но проблема останется открытой.", "tone": "warning"}, {"title": "Переслать всем", "description": "Распространить без проверки.", "resultTitle": "Переслать всем", "result": "Ошибочная информация может распространиться дальше.", "tone": "negative"}]},
  roles: {"title": "Перегрузка участника", "description": "Один участник выполняет большинство задач.", "options": [{"title": "Пересогласовать задачи", "description": "Обсудить нагрузку.", "resultTitle": "Пересогласовать задачи", "result": "Распределение может стать более справедливым.", "tone": "positive"}, {"title": "Отложить обсуждение", "description": "Вернуться к вопросу позже.", "resultTitle": "Отложить обсуждение", "result": "Пауза может помочь, но проблема останется открытой.", "tone": "warning"}, {"title": "Игнорировать", "description": "Оставить всё как есть.", "resultTitle": "Игнорировать", "result": "Перегрузка может сохраниться.", "tone": "negative"}]},
  majority: {"title": "Спорное решение", "description": "Большинство выбрало вариант, но есть контраргумент.", "options": [{"title": "Обсудить аргумент", "description": "Проверить его по критериям.", "resultTitle": "Обсудить аргумент", "result": "Группа получает дополнительную информацию.", "tone": "positive"}, {"title": "Отложить обсуждение", "description": "Вернуться к вопросу позже.", "resultTitle": "Отложить обсуждение", "result": "Пауза может помочь, но проблема останется открытой.", "tone": "warning"}, {"title": "Подавить возражение", "description": "Не дать высказаться.", "resultTitle": "Подавить возражение", "result": "Важные данные могут быть потеряны.", "tone": "negative"}]},
  resource: {"title": "Общий ресурс", "description": "Двум командам нужен один компьютер.", "options": [{"title": "Согласовать график", "description": "Уточнить сроки и потребности.", "resultTitle": "Согласовать график", "result": "График может учесть интересы обеих сторон.", "tone": "positive"}, {"title": "Отложить обсуждение", "description": "Вернуться к вопросу позже.", "resultTitle": "Отложить обсуждение", "result": "Пауза может помочь, но проблема останется открытой.", "tone": "warning"}, {"title": "Занять без обсуждения", "description": "Не учитывать другую команду.", "resultTitle": "Занять без обсуждения", "result": "Конфликт может усилиться.", "tone": "negative"}]},
});

class InteractionLab {
  constructor() {
    this.tabs = $$('[data-scenario]');

    this.options = byId('scenario-options');

    this.result = byId('scenario-result');

    this.active = null;

    this.selections = new Map();

    this.explored = new Set();

    this.tabs.forEach(button => {
      button.addEventListener('click', () => {
        if (
          this.selectScenario(
            button.dataset.scenario
          )
        ) {
          sound.play();
        }
      });
    });

    this.options?.addEventListener(
      'click',
      event => {
        const button = event.target.closest(
          '[data-choice]'
        );

        if (!button) return;

        this.choose(
          Number(button.dataset.choice)
        );
      }
    );

    this.selectScenario('team', false);
  }

  selectScenario(key, animate = true) {
    if (
      !Object.hasOwn(SCENARIOS, key) ||
      !this.options ||
      this.active === key
    ) {
      return false;
    }

    const scenario = SCENARIOS[key];

    this.active = key;

    setPressed(
      this.tabs,
      button => button.dataset.scenario === key
    );

    setText('scenario-title', scenario.title);

    setText(
      'scenario-description',
      scenario.description
    );

    const fragment =
      document.createDocumentFragment();

    scenario.options.forEach((option, index) => {
      const button = createElement(
        'button',
        'scenario-option'
      );

      button.type = 'button';
      button.dataset.choice = index;

      button.setAttribute(
        'aria-pressed',
        'false'
      );

      const title = createElement(
        'strong',
        '',
        option.title
      );

      const description = createElement(
        'span',
        '',
        option.description
      );

      button.append(title, description);

      fragment.append(button);
    });

    this.options.replaceChildren(fragment);

    if (this.result) {
      delete this.result.dataset.tone;
    }

    setText(
      'scenario-result-title',
      'Выберите действие'
    );

    setText(
      'scenario-result-description',
      'Сравните возможные последствия различных ' +
      'моделей социального поведения.'
    );

    if (this.selections.has(key)) {
      this.choose(
        this.selections.get(key),
        false
      );
    }

    if (animate) {
      animateElement(this.options, 240);
    }

    return true;
  }

  choose(index, feedback = true) {
    const option =
      SCENARIOS[this.active]?.options[index];

    if (!option || !this.options) return;

    this.selections.set(this.active, index);

    this.explored.add(
      `${this.active}:${index}`
    );

    $$('[data-choice]', this.options)
      .forEach(button => {
        const selected =
          Number(button.dataset.choice) === index;

        button.classList.toggle(
          'is-selected',
          selected
        );

        button.setAttribute(
          'aria-pressed',
          String(selected)
        );
      });

    if (this.result) {
      this.result.dataset.tone = option.tone;
    }

    setText(
      'scenario-result-title',
      option.resultTitle
    );

    setText(
      'scenario-result-description',
      option.result
    );

    if (!feedback) return;

    sound.play(
      option.tone === 'positive'
        ? 'success'
        : 'click'
    );

    animateElement(this.result, 300);
  }
}

// ============================================================
// 09. KNOWLEDGE CHALLENGE — QUESTION DATABASE
// ============================================================

const QUESTIONS = Object.freeze([
  {
    question:
      'Что является главным признаком социального взаимодействия?',

    options: [
      'Наличие материального вознаграждения',
      'Взаимная ориентация действий участников',
      'Обязательное совпадение интересов',
      'Отсутствие социальных норм',
    ],

    correct: 1,

    explanation:
      'Взаимодействие предполагает взаимную ориентацию ' +
      'действий и влияние участников друг на друга.',

    topic: 'Основы социального взаимодействия',
  },

  {
    question:
      'К какому уровню относится диалог двух студентов?',

    options: [
      'Макроуровень',
      'Мезоуровень',
      'Микроуровень',
      'Институциональный уровень',
    ],

    correct: 2,

    explanation:
      'Микроуровень охватывает межличностное ' +
      'взаимодействие и повседневное общение.',

    topic: 'Уровни взаимодействия',
  },

  {
    question:
      'Как называется совместная деятельность ради общей цели?',

    options: [
      'Сотрудничество',
      'Конкуренция',
      'Социальный конфликт',
      'Социальная санкция',
    ],

    correct: 0,

    explanation:
      'Сотрудничество основано на согласовании ' +
      'действий для достижения общей цели.',

    topic: 'Виды взаимодействия',
  },

  {
    question:
      'Кто разработал классификацию четырёх типов социального действия?',

    options: [
      'Эрвинг Гофман',
      'Джордж Хоманс',
      'Питирим Сорокин',
      'Макс Вебер',
    ],

    correct: 3,

    explanation:
      'Макс Вебер выделял целерациональное, ' +
      'ценностно-рациональное, аффективное ' +
      'и традиционное действие.',

    topic: 'Теория Макса Вебера',
  },

  {
    question:
      'Какое действие основано преимущественно на привычках и обычаях?',

    options: [
      'Аффективное',
      'Традиционное',
      'Целерациональное',
      'Ценностно-рациональное',
    ],

    correct: 1,

    explanation:
      'Традиционное действие связано с привычным ' +
      'поведением и усвоенными обычаями.',

    topic: 'Типы социального действия',
  },

  {
    question:
      'Какой подход уделяет особое внимание языку, жестам и символам?',

    options: [
      'Теория социального обмена',
      'Драматургический подход',
      'Символический интеракционизм',
      'Теория социальной стратификации',
    ],

    correct: 2,

    explanation:
      'Символический интеракционизм исследует значения ' +
      'и символы, формирующиеся во взаимодействии.',

    topic: 'Символический интеракционизм',
  },

  {
    question:
      'Какой социолог исследовал взаимодействие через обмен и вознаграждения?',

    options: [
      'Джордж Хоманс',
      'Макс Вебер',
      'Джордж Герберт Мид',
      'Эрвинг Гофман',
    ],

    correct: 0,

    explanation:
      'Хоманс рассматривал социальное поведение ' +
      'через обмен, затраты и вознаграждения.',

    topic: 'Теория социального обмена',
  },

  {
    question:
      'Что представляет собой компромисс?',

    options: [
      'Полный отказ от общения',
      'Обязательную победу одной стороны',
      'Отсутствие различий в интересах',
      'Соглашение посредством взаимных уступок',
    ],

    correct: 3,

    explanation:
      'Компромисс позволяет согласовать интересы ' +
      'посредством взаимных уступок.',

    topic: 'Компромисс',
  },

  {
    question:
      'Что такое социальная роль?',

    options: [
      'Количество социальных контактов',
      'Ожидаемая модель поведения носителя статуса',
      'Материальное положение человека',
      'Любое случайное действие',
    ],

    correct: 1,

    explanation:
      'Социальная роль описывает поведение, ' +
      'ожидаемое от человека с определённым статусом.',

    topic: 'Социальные статусы и роли',
  },

  {
    question:
      'Как цифровые технологии влияют на социальное взаимодействие?',

    options: [
      'Полностью устраняют социальные отношения',
      'Всегда предотвращают конфликты',
      'Изменяют способы и условия коммуникации',
      'Отменяют необходимость социальных норм',
    ],

    correct: 2,

    explanation:
      'Цифровые технологии расширяют возможности ' +
      'коммуникации, одновременно создавая новые риски.',

    topic: 'Цифровое общество',
  },
  {"question": "Какое утверждение соответствует понятию «Наблюдение» в теме «Социальное восприятие»?", "options": ["Мы замечаем слова, поступки и контекст.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Мы замечаем слова, поступки и контекст.", "topic": "Социальная психология"},
  {"question": "Какое утверждение соответствует понятию «Личность» в теме «Атрибуция»?", "options": ["Объяснение через качества человека.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Объяснение через качества человека.", "topic": "Социальная психология"},
  {"question": "Какое утверждение соответствует понятию «Перспектива» в теме «Эмпатия»?", "options": ["Попытка понять точку зрения другого.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Попытка понять точку зрения другого.", "topic": "Социальная психология"},
  {"question": "Какое утверждение соответствует понятию «Категория» в теме «Стереотипы»?", "options": ["Групповые признаки упрощают восприятие.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Групповые признаки упрощают восприятие.", "topic": "Социальная психология"},
  {"question": "Какое утверждение соответствует понятию «Мы» в теме «Групповая идентичность»?", "options": ["Принадлежность может укреплять поддержку.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Принадлежность может укреплять поддержку.", "topic": "Групповая динамика"},
  {"question": "Какое утверждение соответствует понятию «Нормативное» в теме «Конформизм»?", "options": ["Желание быть принятым группой.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Желание быть принятым группой.", "topic": "Групповая динамика"},
  {"question": "Какое утверждение соответствует понятию «Задача» в теме «Лидерство»?", "options": ["Организация работы и распределение ресурсов.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Организация работы и распределение ресурсов.", "topic": "Групповая динамика"},
  {"question": "Какое утверждение соответствует понятию «Идеи» в теме «Групповые решения»?", "options": ["Сначала соберите независимые предложения.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Сначала соберите независимые предложения.", "topic": "Групповая динамика"},
  {"question": "Какое утверждение соответствует понятию «Текст» в теме «Цифровая коммуникация»?", "options": ["Интонация часто неочевидна.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Интонация часто неочевидна.", "topic": "Цифровое общество"},
  {"question": "Какое утверждение соответствует понятию «Близкие связи» в теме «Слабые связи»?", "options": ["Часто обеспечивают поддержку.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Часто обеспечивают поддержку.", "topic": "Цифровое общество"},
  {"question": "Какое утверждение соответствует понятию «Источник» в теме «Распространение информации»?", "options": ["У сообщения есть происхождение.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "У сообщения есть происхождение.", "topic": "Цифровое общество"},
  {"question": "Какое утверждение соответствует понятию «Согласие» в теме «Цифровые нормы»?", "options": ["Учитывайте разрешение на публикацию чужих данных.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Учитывайте разрешение на публикацию чужих данных.", "topic": "Цифровое общество"},
  {"question": "Какое утверждение соответствует понятию «Сообщение» в теме «Обратная связь»?", "options": ["Сформулируйте мысль конкретно.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Сформулируйте мысль конкретно.", "topic": "Коммуникация"},
  {"question": "Какое утверждение соответствует понятию «Язык» в теме «Барьеры общения»?", "options": ["Неизвестные термины и неоднозначность.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "Неизвестные термины и неоднозначность.", "topic": "Коммуникация"},
  {"question": "Какое утверждение соответствует понятию «Позиция» в теме «Переговоры»?", "options": ["То, чего участник требует.", "Любое поведение определяется только случайностью.", "Контекст никогда не влияет на взаимодействие.", "Мнение большинства всегда является доказательством."], "correct": 0, "explanation": "То, чего участник требует.", "topic": "Коммуникация"},
]);

// ============================================================
// 10. QUIZ ENGINE 2.0
// ============================================================

class QuizEngine {
  constructor() {
    this.root = byId('quiz-app');

    this.screens = {
      start: byId('quiz-start'),
      game: byId('quiz-game'),
      result: byId('quiz-result'),
    };

    this.options = byId('quiz-options');

    this.progress = byId('quiz-progress');

    this.nextButton = $(
      '[data-quiz-action="next"]'
    );

    this.index = 0;
    this.score = 0;

    this.answered = false;

    this.history = [];
    this.session = [];

    this.state = 'start';

    this.startedAt = 0;
    this.finishedAt = 0;

    this.best = clamp(
      Number(readStorage('quiz-best', '0')) || 0,
      0,
      QUESTIONS.length
    );

    this.root?.addEventListener('click', event => {
      const actionButton = event.target.closest(
        '[data-quiz-action]'
      );

      if (actionButton) {
        if (!actionButton.disabled) {
          this.handleAction(
            actionButton.dataset.quizAction
          );
        }

        return;
      }

      const answerButton = event.target.closest(
        '[data-quiz-answer]'
      );

      if (answerButton && !answerButton.disabled) {
        this.answer(
          Number(answerButton.dataset.quizAnswer)
        );
      }
    });

    this.showScreen('start');
  }

  createSession() {
    return shuffleArray(QUESTIONS).map(question => {
      const answers = shuffleArray(
        question.options.map((text, index) => ({
          text,
          correct: index === question.correct,
        }))
      );

      return {
        question: question.question,
        options: answers.map(answer => answer.text),

        correct: answers.findIndex(
          answer => answer.correct
        ),

        explanation: question.explanation,
        topic: question.topic,
      };
    });
  }

  showScreen(name) {
    if (!Object.hasOwn(this.screens, name)) return;

    this.state = name;

    for (
      const [key, screen] of
      Object.entries(this.screens)
    ) {
      if (screen) {
        screen.hidden = key !== name;
      }
    }
  }

  start() {
    this.index = 0;
    this.score = 0;

    this.answered = false;

    this.history = [];
    this.session = this.createSession();

    this.startedAt = performance.now();
    this.finishedAt = 0;

    this.showScreen('game');

    this.renderQuestion();

    sound.play('success');
  }

  renderQuestion() {
    const question = this.session[this.index];

    if (!question || !this.options) return;

    this.answered = false;

    setText(
      'quiz-counter',
      `Вопрос ${this.index + 1} из ${this.session.length}`
    );

    setText(
      'quiz-score',
      `Баллы: ${this.score}`
    );

    setText(
      'quiz-question',
      question.question
    );

    setText('quiz-feedback', '');

    if (this.progress) {
      this.progress.max = this.session.length;
      this.progress.value = this.index;
    }

    if (this.nextButton) {
      this.nextButton.disabled = true;

      this.nextButton.textContent =
        this.index === this.session.length - 1
          ? 'Посмотреть результат →'
          : 'Следующий вопрос →';
    }

    const fragment =
      document.createDocumentFragment();

    question.options.forEach((option, index) => {
      const button = createElement('button');

      button.type = 'button';

      button.dataset.quizAnswer = index;

      button.setAttribute(
        'aria-pressed',
        'false'
      );

      const letter = createElement(
        'span',
        '',
        `${'ABCD'[index]}.`
      );

      letter.style.color = 'var(--accent)';
      letter.style.fontWeight = '800';

      const label = createElement(
        'span',
        '',
        option
      );

      button.append(letter, label);

      fragment.append(button);
    });

    this.options.replaceChildren(fragment);

    animateElement(this.options, 240, 5);

    byId('quiz-question')?.focus({
      preventScroll: true,
    });
  }

  answer(index) {
    if (
      this.state !== 'game' ||
      this.answered ||
      !this.options
    ) {
      return;
    }

    const question = this.session[this.index];

    if (
      !question ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= question.options.length
    ) {
      return;
    }

    this.answered = true;

    const correct = index === question.correct;

    if (correct) this.score++;

    this.history.push({
      question: this.index,
      text: question.question,
      selected: index,

      selectedText: question.options[index],

      correctText:
        question.options[question.correct],

      correct,
      explanation: question.explanation,
      topic: question.topic,
    });

    $$('[data-quiz-answer]', this.options)
      .forEach(button => {
        const answerIndex = Number(
          button.dataset.quizAnswer
        );

        button.disabled = true;

        button.setAttribute(
          'aria-pressed',
          String(answerIndex === index)
        );

        if (answerIndex === question.correct) {
          button.dataset.state = 'correct';
        } else if (answerIndex === index) {
          button.dataset.state = 'incorrect';
        }
      });

    setText(
      'quiz-score',
      `Баллы: ${this.score}`
    );

    setText(
      'quiz-feedback',
      `${correct ? 'Верно!' : 'Не совсем.'} ` +
      question.explanation
    );

    if (this.progress) {
      this.progress.value = this.index + 1;
    }

    if (this.nextButton) {
      this.nextButton.disabled = false;

      this.nextButton.focus({
        preventScroll: true,
      });
    }

    animateElement(
      byId('quiz-feedback'),
      220,
      4
    );

    sound.play(
      correct ? 'success' : 'incorrect'
    );
  }

  next() {
    if (
      this.state !== 'game' ||
      !this.answered
    ) {
      return;
    }

    if (this.index >= this.session.length - 1) {
      this.finish();
      return;
    }

    this.index++;

    this.renderQuestion();

    sound.play('navigation');
  }

  getStatistics() {
    const total =
      this.session.length || QUESTIONS.length;

    const elapsed = this.startedAt
      ? Math.max(
          0,
          (this.finishedAt || performance.now()) -
          this.startedAt
        )
      : 0;

    return {
      total,
      answered: this.history.length,
      correct: this.score,

      incorrect:
        this.history.length - this.score,

      percentage: Math.round(
        this.score / total * 100
      ),

      elapsedSeconds: Math.round(
        elapsed / 1000
      ),

      best: this.best,

      reviewTopics: [
        ...new Set(
          this.history
            .filter(item => !item.correct)
            .map(item => item.topic)
        ),
      ],
    };
  }

  finish() {
    if (
      this.state !== 'game' ||
      this.history.length !== this.session.length
    ) {
      return;
    }

    this.finishedAt = performance.now();

    const previousBest = this.best;

    this.best = Math.max(
      this.best,
      this.score
    );

    writeStorage('quiz-best', this.best);

    this.showScreen('result');

    const statistics = this.getStatistics();

    const percentage = statistics.percentage;

    let title;
    let message;

    if (percentage === 100) {
      title = 'Превосходный результат!';

      message =
        'Все ответы верны. Вы отлично освоили ' +
        'основные понятия и теории социального взаимодействия.';
    } else if (percentage >= 80) {
      title = 'Отличное понимание темы';

      message =
        'Основной материал усвоен. Повторите отдельные ' +
        'понятия для более глубокого понимания.';
    } else if (percentage >= 60) {
      title = 'Хороший результат';

      message =
        'Вы понимаете ключевые идеи. Дополнительное ' +
        'повторение поможет закрепить знания.';
    } else {
      title = 'Продолжаем изучение';

      message =
        'Вернитесь к определениям и примерам, ' +
        'а затем попробуйте пройти тест ещё раз.';
    }

    setText(
      'quiz-final-score',
      `${this.score} / ${statistics.total}`
    );

    setText('quiz-result-title', title);

    setText(
      'quiz-result-message',
      message
    );

    this.renderSummary(statistics);

    animateElement(
      this.screens.result,
      350,
      10
    );

    sound.play('complete');

    notifications.show(
      this.score > previousBest
        ? `Новый личный рекорд: ${percentage}%`
        : `Тест завершён: ${percentage}%`,
      'success'
    );
  }

  renderSummary(statistics) {
    const screen = this.screens.result;

    if (!screen) return;

    let summary = byId('quiz-detailed-summary');

    if (!summary) {
      summary = createElement('div');

      summary.id = 'quiz-detailed-summary';

      summary.style.cssText = `
        display: grid;
        gap: 12px;
        width: 100%;
        font-size: 22px;
        text-align: left;
        color: var(--text-secondary);
      `;

      const restart = $(
        '[data-quiz-action="restart"]',
        screen
      );

      if (restart) {
        restart.before(summary);
      } else {
        screen.append(summary);
      }
    }

    summary.replaceChildren();

    const metrics = createElement('div');

    metrics.style.cssText = `
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 12px 24px;
      padding: 12px;
      border: 1px solid rgba(148,163,184,.18);
      border-radius: 14px;
    `;

    [
      `Точность: ${statistics.percentage}%`,
      `Верно: ${statistics.correct}`,
      `Ошибок: ${statistics.incorrect}`,
      `Рекорд: ${statistics.best}/${statistics.total}`,
    ].forEach(text => {
      metrics.append(
        createElement('span', '', text)
      );
    });

    summary.append(metrics);

    if (statistics.reviewTopics.length) {
      const review = createElement('details');

      const heading = createElement(
        'summary',
        '',
        'Темы для повторения'
      );

      heading.style.cursor = 'pointer';

      const list = createElement('ul');

      statistics.reviewTopics.forEach(topic => {
        list.append(
          createElement('li', '', topic)
        );
      });

      review.append(heading, list);

      summary.append(review);
    }
  }

  handleAction(action) {
    switch (action) {
      case 'start':
      case 'restart':
        this.start();
        break;

      case 'next':
        this.next();
        break;
    }
  }
}

// ============================================================
// 11. PRESENTATION NAVIGATION ENGINE
// ============================================================

class NavigationEngine {
  constructor(deck) {
    this.deck = deck;

    this.slides = $$(
      '.reveal .slides > section'
    );

    this.menu = byId('slide-menu');

    this.navigationPanel =
      byId('navigation-panel');

    this.helpPanel = byId('help-panel');

    this.search = byId('slide-search');
    this.chapterFilter = byId('chapter-filter');

    this.currentIndex = 0;

    this.menuEntries = [];

    this.visitedSlides = new Set();

    this.ready = false;

    this.buildMenu();
    this.bindEvents();

    setText(
      'total-slides',
      pad(this.slides.length)
    );
  }

  buildMenu() {
    if (!this.menu) return;

    this.menuEntries = [];

    const fragment =
      document.createDocumentFragment();

    let currentChapter = null;
    let chapterElement = null;

    this.slides.forEach((slide, index) => {
      const chapter =
        slide.dataset.chapter || 'Раздел';

      const title =
        slide.dataset.title || `Слайд ${index + 1}`;

      if (chapter !== currentChapter) {
        currentChapter = chapter;

        chapterElement = createElement(
          'div',
          'menu-chapter',
          chapter
        );

        fragment.append(chapterElement);
      }

      const button = createElement('button');

      button.type = 'button';
      button.dataset.slideIndex = index;

      const number = createElement(
        'span',
        'menu-number',
        pad(index + 1)
      );

      const label = createElement(
        'span',
        '',
        title
      );

      button.append(number, label);

      fragment.append(button);

      const content =
        $('.slide-shell', slide)?.textContent || '';

      this.menuEntries.push({
        button,
        chapterElement,
        chapter,

        searchText: normalizeText(
          `${index + 1} ${pad(index + 1)} ` +
          `${title} ${chapter} ${content}`
        ),
      });
    });

    this.menu.replaceChildren(fragment);
    if (this.chapterFilter) {
      const chapters = [...new Set(this.menuEntries.map(entry => entry.chapter))];
      this.chapterFilter.replaceChildren(new Option('Все разделы', ''));
      for (const chapter of chapters) {
        this.chapterFilter.add(new Option(chapter, chapter));
      }
    }
  }

  filterMenu(query) {
    if (!this.menu) return;

    const terms = normalizeText(query)
      .split(' ')
      .filter(Boolean);

    const visibleChapters = new Set();

    let visibleCount = 0;

    for (const entry of this.menuEntries) {
      const selectedChapter = this.chapterFilter?.value || '';
      const visible = (!selectedChapter || entry.chapter === selectedChapter) && terms.every(term =>
        entry.searchText.includes(term)
      );

      entry.button.hidden = !visible;

      if (visible) {
        visibleCount++;

        visibleChapters.add(
          entry.chapterElement
        );
      }
    }

    $$('.menu-chapter', this.menu)
      .forEach(chapter => {
        chapter.hidden =
          !visibleChapters.has(chapter);
      });

    setText('search-count', `Найдено: ${visibleCount} из ${this.menuEntries.length}`);
    const empty = byId('search-empty');

    if (empty) {
      empty.hidden = visibleCount !== 0;
    }
  }

  closeNotes() {
    const dialog = byId('speaker-notes-panel');

    if (dialog?.open) dialog.close();
  }

  openMenu() {
    if (!this.navigationPanel) return;

    if (this.navigationPanel.open) {
      this.closeMenu();
      return;
    }

    this.closeHelp();
    this.closeNotes();

    if (this.search) {
      this.search.value = '';
    }

    if (this.chapterFilter) this.chapterFilter.value = '';
    this.filterMenu('');

    this.navigationPanel.showModal();

    $$('[data-action="menu"]')
      .forEach(button => {
        button.setAttribute(
          'aria-expanded',
          'true'
        );
      });

    this.search?.focus();

    this.menu
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({
        block: 'nearest',
      });

    sound.play('open');
  }

  closeMenu() {
    if (this.navigationPanel?.open) {
      this.navigationPanel.close();
    }

    $$('[data-action="menu"]')
      .forEach(button => {
        button.setAttribute(
          'aria-expanded',
          'false'
        );
      });
  }

  openHelp() {
    if (!this.helpPanel) return;

    if (this.helpPanel.open) {
      this.closeHelp();
      return;
    }

    this.closeMenu();
    this.closeNotes();

    this.helpPanel.showModal();

    sound.play('open');
  }

  closeHelp() {
    if (this.helpPanel?.open) {
      this.helpPanel.close();
    }
  }

  async fullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (
        document.documentElement.requestFullscreen
      ) {
        await document.documentElement
          .requestFullscreen();
      } else {
        notifications.show(
          'Полноэкранный режим недоступен',
          'warning'
        );
      }
    } catch {
      notifications.show(
        'Браузер не разрешил полноэкранный режим',
        'warning'
      );
    }
  }

  showSpeakerNotes() {
    const slide = this.deck.getCurrentSlide();

    const source = slide?.querySelector('.notes');

    if (!source?.textContent.trim()) {
      notifications.show(
        'Для этого слайда нет заметок'
      );

      return;
    }

    let dialog = byId('speaker-notes-panel');

    if (!dialog) {
      dialog = createElement(
        'dialog',
        'help-panel'
      );

      dialog.id = 'speaker-notes-panel';

      dialog.setAttribute(
        'aria-labelledby',
        'speaker-notes-title'
      );

      document.body.append(dialog);

      bindBackdropClose(dialog);
    }

    if (dialog.open) {
      dialog.close();
      return;
    }

    dialog.replaceChildren();

    const header = createElement(
      'div',
      'panel-header'
    );

    const titleGroup = createElement('div');

    const label = createElement(
      'div',
      'panel-label',
      `СЛАЙД ${pad(this.currentIndex + 1)}`
    );

    const title = createElement(
      'h2',
      '',
      'Заметки докладчика'
    );

    title.id = 'speaker-notes-title';

    titleGroup.append(label, title);

    const close = createElement(
      'button',
      '',
      '×'
    );

    close.type = 'button';

    close.setAttribute(
      'aria-label',
      'Закрыть заметки'
    );

    close.addEventListener('click', () => {
      dialog.close();
    });

    header.append(titleGroup, close);

    const slideTitle = createElement(
      'h3',
      '',
      slide.dataset.title || 'Слайд'
    );

    slideTitle.style.fontSize = '18px';

    const content = createElement('div');

    content.style.cssText = `
      line-height: 1.8;
      font-size: 16px;
      color: var(--text-secondary);
      white-space: pre-line;
      overflow-wrap: anywhere;
    `;

    const blocks = $$(
      'p, li, h3, h4',
      source
    );

    if (blocks.length) {
      blocks.forEach(block => {
        const paragraph = createElement(
          'p',
          '',
          block.textContent.trim()
        );

        paragraph.style.marginBottom = '12px';

        content.append(paragraph);
      });
    } else {
      content.textContent =
        source.textContent.trim();
    }

    dialog.append(
      header,
      slideTitle,
      content
    );

    this.closeMenu();
    this.closeHelp();

    dialog.showModal();

    sound.play('open');
  }

  goTo(index) {
    if (!this.ready || !this.slides.length) return;

    if (!Number.isInteger(index)) return;

    const target = clamp(
      index,
      0,
      this.slides.length - 1
    );

    this.deck.slide(target);
  }

  handleAction(action) {
    if (!this.ready) return;

    switch (action) {
      case 'home':
        this.goTo(0);
        break;

      case 'next':
        this.deck.next();
        break;

      case 'prev':
        this.deck.prev();
        break;

      case 'menu':
        this.openMenu();
        break;

      case 'close-menu':
        this.closeMenu();
        break;

      case 'help':
        this.openHelp();
        break;

      case 'close-help':
        this.closeHelp();
        break;

      case 'sound':
        sound.toggle();
        break;

      case 'fullscreen':
        this.fullscreen();
        break;

      case 'overview':
        this.deck.toggleOverview();
        break;

      case 'notes':
        this.showSpeakerNotes();
        break;
    }
  }

  bindEvents() {
    document.addEventListener('click', event => {
      const button = event.target.closest(
        '[data-action]'
      );

      if (!button || button.disabled) return;

      this.handleAction(
        button.dataset.action
      );
    });

    this.menu?.addEventListener('click', event => {
      const button = event.target.closest(
        '[data-slide-index]'
      );

      if (!button) return;

      const index = Number(
        button.dataset.slideIndex
      );

      if (!Number.isInteger(index)) return;

      this.closeMenu();

      this.goTo(index);
    });

    this.chapterFilter?.addEventListener('change', () => {
      this.filterMenu(this.search?.value || '');
    });

    this.search?.addEventListener(
      'input',
      event => {
        this.filterMenu(event.target.value);
      }
    );

    this.search?.addEventListener(
      'keydown',
      event => {
        if (
          event.key !== 'Enter' &&
          event.key !== 'ArrowDown'
        ) {
          return;
        }

        const first = this.menu?.querySelector(
          '[data-slide-index]:not([hidden])'
        );

        if (!first) return;

        event.preventDefault();

        if (event.key === 'Enter') {
          first.click();
        } else {
          first.focus();
        }
      }
    );

    this.navigationPanel?.addEventListener(
      'close',
      () => {
        $$('[data-action="menu"]')
          .forEach(button => {
            button.setAttribute(
              'aria-expanded',
              'false'
            );
          });
      }
    );

    bindBackdropClose(this.navigationPanel);
    bindBackdropClose(this.helpPanel);

    document.addEventListener(
      'fullscreenchange',
      () => {
        if (this.ready) {
          this.deck.layout();
        }

        setPressed(
          $$('[data-action="fullscreen"]'),
          () => Boolean(document.fullscreenElement)
        );
      }
    );

    document.addEventListener(
      'keydown',
      event => this.handleKeyboard(event),
      true
    );
  }

  handleKeyboard(event) {
    if (
      !this.ready ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.repeat ||
      event.isComposing
    ) {
      return;
    }

    if ($('dialog[open]')) return;

    if (isTypingTarget(event.target)) return;

    // Physical keyboard codes support both
    // Russian and English keyboard layouts.

    const actions = {
      KeyM: () => this.openMenu(),
      KeyU: () => sound.toggle(),
      KeyF: () => this.fullscreen(),

      KeyO: () => this.deck.toggleOverview(),

      KeyS: () => this.showSpeakerNotes(),

      Home: () => this.goTo(0),

      End: () => this.goTo(
        this.slides.length - 1
      ),
    };

    const action = event.key === '?'
      ? () => this.openHelp()
      : actions[event.code];

    if (!action) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    action();
  }

  update(event, playSound = true) {
    const slide =
      event?.currentSlide ||
      this.deck.getCurrentSlide();

    if (!slide) return;

    const index = this.slides.indexOf(slide);

    if (index < 0) return;

    const total = this.slides.length;

    const progress = total > 1
      ? Math.round(index / (total - 1) * 100)
      : 100;

    const chapter =
      slide.dataset.chapter || '';

    const accent =
      slide.dataset.accent || 'indigo';

    this.currentIndex = index;

    this.visitedSlides.add(index);

    setText('current-slide', pad(index + 1));

    setText('total-slides', pad(total));

    setText('current-chapter', chapter);

    setText('progress-percent', `${progress}%`);

    const fill = byId('progress-fill');

    if (fill) {
      fill.style.width = `${progress}%`;
    }

    const progressElement =
      byId('presentation-progress');

    progressElement?.setAttribute(
      'aria-valuenow',
      String(progress)
    );

    progressElement?.setAttribute(
      'aria-valuetext',
      `Слайд ${index + 1} из ${total}`
    );

    document.documentElement.style.setProperty(
      '--accent',
      PALETTE[accent] || PALETTE.indigo
    );

    ambient.setAccent(accent);

    this.menuEntries.forEach((entry, i) => {
      const active = i === index;

      entry.button.classList.toggle(
        'is-active',
        active
      );

      if (active) {
        entry.button.setAttribute(
          'aria-current',
          'true'
        );
      } else {
        entry.button.removeAttribute(
          'aria-current'
        );
      }
    });

    $$('[data-action="prev"]')
      .forEach(button => {
        button.disabled = index === 0;
      });

    $$('[data-action="next"]')
      .forEach(button => {
        button.disabled = index === total - 1;
      });

    const shell = $('.slide-shell', slide);

    if (shell) shell.scrollTop = 0;

    document.title =
      `${slide.dataset.title || 'Презентация'} — Social Nexus`;

    if (playSound) {
      sound.play('navigation');
    }
  }
}

// ============================================================
// 12. PRESENTATION ENGINE — REVEAL.JS
// ============================================================

const deck = new Reveal(
  $('.reveal'),
  {
    width: CONFIG.width,
    height: CONFIG.height,

    margin: 0.035,

    minScale: 0.1,
    maxScale: 2,

    controls: false,
    progress: false,
    slideNumber: false,

    center: false,

    hash: true,
    history: false,

    keyboard: {
      70: null,
      77: null,
      79: null,
      83: null,
      85: null,
      36: null,
      35: null,
    },

    keyboardCondition: event => {
      if ($('dialog[open]')) return false;

      return !isInteractiveTarget(event.target);
    },

    overview: true,
    touch: true,

    loop: false,
    rtl: false,
    shuffle: false,

    fragments: true,

    transition: motionPreference.matches
      ? 'none'
      : 'fade',

    transitionSpeed: 'fast',

    backgroundTransition: 'none',

    autoAnimate: false,
    autoSlide: 0,

    mouseWheel: false,

    hideInactiveCursor: false,

    viewDistance: 2,
    mobileViewDistance: 1,

    disableLayout: false,

    navigationMode: 'linear',

    display: 'block',
  }
);

// ============================================================
// 13. PERFORMANCE MANAGER
// ============================================================

class PerformanceManager {
  constructor(deck) {
    this.deck = deck;

    this.resizeFrame = null;

    this.initializedAt = performance.now();

    this.layoutCount = 0;

    this.scheduleLayout =
      this.scheduleLayout.bind(this);

    window.addEventListener(
      'resize',
      this.scheduleLayout,
      { passive: true }
    );

    motionPreference.addEventListener(
      'change',
      event => {
        this.deck.configure({
          transition: event.matches
            ? 'none'
            : 'fade',
        });

        this.scheduleLayout();
      }
    );

    document.addEventListener(
      'visibilitychange',
      () => {
        if (!document.hidden) {
          this.scheduleLayout();
        }
      }
    );

    this.deck.on('overviewshown', () => {
      ambient.setPaused('overview', true);
    });

    this.deck.on('overviewhidden', () => {
      ambient.setPaused('overview', false);

      this.scheduleLayout();
    });

    document.fonts?.ready
      .then(this.scheduleLayout)
      .catch(() => {});

    window.addEventListener(
      'pagehide',
      () => {
        ambient.setPaused('pagehide', true);
      }
    );

    window.addEventListener(
      'pageshow',
      () => {
        ambient.setPaused('pagehide', false);

        this.scheduleLayout();
      }
    );
  }

  scheduleLayout() {
    if (this.resizeFrame !== null) return;

    this.resizeFrame = requestAnimationFrame(() => {
      this.resizeFrame = null;

      if (document.hidden) return;

      this.deck.layout();

      this.layoutCount++;
    });
  }

  getCurrentLayout() {
    const slide = this.deck.getCurrentSlide();

    const shell = slide
      ? $('.slide-shell', slide)
      : null;

    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,

      slide: slide?.id || null,

      contentHeight: shell?.scrollHeight || 0,

      availableHeight: shell?.clientHeight || 0,

      overflow: shell
        ? shell.scrollHeight > shell.clientHeight + 2
        : false,

      reducedMotion: motionPreference.matches,

      backgroundFPS: ambient.fps,

      particles: ambient.particles.length,

      backgroundRunning: ambient.running,

      lowPowerMode: ambient.lowPower,

      layoutCount: this.layoutCount,
    };
  }
}

// ============================================================
// 14. DIAGNOSTICS
// ============================================================

function validateApplication() {
  const requiredIds = [
    'network-canvas',
    'current-chapter',
    'current-slide',
    'total-slides',
    'progress-percent',
    'progress-fill',
    'presentation-progress',
    'navigation-panel',
    'help-panel',
    'slide-menu',
    'slide-search',
    'theory-output',
    'theory-name',
    'theory-heading',
    'theory-description',
    'theory-keyword',
    'social-network-svg',
    'social-network-nodes',
    'social-network-edges',
    'network-node-count',
    'network-edge-count',
    'network-density',
    'network-components',
    'network-feedback',
    'scenario-options',
    'scenario-result',
    'scenario-title',
    'scenario-description',
    'scenario-result-title',
    'scenario-result-description',
    'quiz-app',
    'quiz-start',
    'quiz-game',
    'quiz-result',
    'quiz-options',
    'quiz-question',
    'quiz-progress',
    'quiz-feedback',
    'quiz-counter',
    'quiz-score',
    'quiz-final-score',
    'quiz-result-title',
    'quiz-result-message',
    'toast-container',
  ];

  const missing = requiredIds.filter(
    id => !byId(id)
  );

  const seen = new Set();
  const duplicates = new Set();

  $$('[id]').forEach(element => {
    if (seen.has(element.id)) {
      duplicates.add(element.id);
    }

    seen.add(element.id);
  });

  const slides = $$(
    '.reveal .slides > section'
  );

  const notes = slides.filter(
    slide => Boolean($('.notes', slide))
  );

  const invalidQuestions = QUESTIONS
    .map((question, index) => ({
      question,
      index,
    }))
    .filter(({ question }) =>
      !Number.isInteger(question.correct) ||
      question.correct < 0 ||
      question.correct >= question.options.length
    );

  return {
    missing,
    duplicates: [...duplicates],
    slides: slides.length,
    notes: notes.length,
    invalidQuestions,

    valid:
      missing.length === 0 &&
      duplicates.size === 0 &&
      invalidQuestions.length === 0 &&
      slides.length > 0,
  };
}

// ============================================================
// 15. APPLICATION BOOTSTRAP
// ============================================================

async function bootstrap() {
  const bootStarted = performance.now();

  console.info(
    `%c SOCIAL NEXUS v${CONFIG.version} `,
    'background:#4f46e5;color:white;' +
    'padding:8px;font-weight:bold'
  );

  console.info(
    'Initializing Interactive Engine 2.0...'
  );

  const validation = validateApplication();

  if (!validation.valid) {
    console.warn(
      'Social Nexus validation:',
      validation
    );
  }

  $$('.brand .version').forEach(element => {
    element.textContent = 'V3.0';
  });

  sound.updateUI();

  // Audio is unlocked only after user interaction.

  const unlockAudio = async () => {
    if (!sound.enabled) return;

    if (sound.context?.state === 'running') {
      return;
    }

    await sound.initialize();
  };

  document.addEventListener(
    'pointerdown',
    unlockAudio,
    { passive: true }
  );

  document.addEventListener(
    'keydown',
    unlockAudio
  );

  const levels = new SocialLevelsExplorer();

  const theories = new TheoryExplorer();

  const network = new SocialNetworkLab();

  const science = createLiveScienceAPI(
  () => network.createModel()
  );
  initLaboratory(network, science);
  const interaction = new InteractionLab();

  const quiz = new QuizEngine();

  const navigation = new NavigationEngine(deck);

  await deck.initialize();
  initMotionEffects(deck, {
    lowPower: ambient.lowPower
  });
  initExperienceEffects(deck, {
    lowPower: ambient.lowPower
  });

  navigation.ready = true;

  navigation.update(null, false);

  deck.on('slidechanged', event => {
    navigation.update(event);
  });

  const performanceManager =
    new PerformanceManager(deck);

  ambient.start();
  initLivingEffects(deck, ambient);

  const diagnostics = () => {
    const result = {
      version: CONFIG.version,

      slides: navigation.slides.length,

      visitedSlides:
        navigation.visitedSlides.size,

      exploredLevels:
        levels.visited.size,

      exploredTheories:
        theories.visited.size,

      exploredScenarios:
        interaction.explored.size,

      network: network.getStatistics(),

      quiz: quiz.getStatistics(),

      layout:
        performanceManager.getCurrentLayout(),

      validation: validateApplication(),
    };

    console.log(
      'Social Nexus Diagnostics',
      result
    );

    return result;
  };

  window.SocialNexus = Object.freeze({
    version: CONFIG.version,

    deck,
    levels,
    theories,
    network,
    science,
    interaction,
    quiz,
    navigation,
    performanceManager,

    sound,
    ambient,

    diagnostics,

    validate: validateApplication,
  });

  console.table({
    Version: CONFIG.version,

    Slides: navigation.slides.length,

    SpeakerNotes: validation.notes,

    Theories: Object.keys(THEORY_DATA).length,

    Scenarios: Object.keys(SCENARIOS).length,

    Questions: QUESTIONS.length,

    ReducedMotion: motionPreference.matches,

    LowPowerMode: ambient.lowPower,

    BackgroundFPS: ambient.fps,

    Validation: validation.valid
      ? 'Passed'
      : 'Warnings',

    Initialization:
      `${Math.round(performance.now() - bootStarted)} ms`,

    Status: 'Ready',
  });

  console.info(
    'Social Nexus initialized successfully.'
  );

  console.info(
    'Diagnostics: SocialNexus.diagnostics()'
  );
}

bootstrap().catch(error => {
  console.error(
    'Social Nexus initialization failed:',
    error
  );

  notifications.show(
    'Ошибка запуска презентации. ' +
    'Проверьте консоль браузера.',
    'error'
  );
});

// ============================================================
// END OF SOCIAL NEXUS INTERACTIVE ENGINE 2.0
// ============================================================
