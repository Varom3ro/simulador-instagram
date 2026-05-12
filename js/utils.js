/* ============================================
   SIMULADOR INSTAGRAM — UTILS
   ============================================ */

const Utils = {
  /**
   * Formatea un número: 1000 → 1K, 1000000 → 1M
   */
  formatNumber(num) {
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (num >= 10_000) return (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
    if (num >= 1_000) return num.toLocaleString();
    return String(num);
  },

  /**
   * Genera un ID único
   */
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  /**
   * Debounce
   */
  debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },

  /**
   * Crea un elemento DOM con atributos
   */
  createElement(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([key, val]) => {
      if (key === 'className') el.className = val;
      else if (key === 'innerHTML') el.innerHTML = val;
      else if (key === 'textContent') el.textContent = val;
      else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), val);
      else el.setAttribute(key, val);
    });
    children.forEach(child => {
      if (typeof child === 'string') el.appendChild(document.createTextNode(child));
      else if (child) el.appendChild(child);
    });
    return el;
  },

  /**
   * Crea URL temporal de un archivo
   */
  createObjectURL(file) {
    return URL.createObjectURL(file);
  },

  /**
   * Revoca URL temporal
   */
  revokeObjectURL(url) {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  },

  /**
   * Detecta si un archivo es video
   */
  isVideo(file) {
    if (file instanceof File) return file.type.startsWith('video/');
    if (typeof file === 'string') return /\.(mp4|webm|mov|ogg)(\?|$)/i.test(file);
    return false;
  },

  /**
   * Detecta si un archivo es imagen
   */
  isImage(file) {
    if (file instanceof File) return file.type.startsWith('image/');
    if (typeof file === 'string') return /\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i.test(file);
    return false;
  },

  /**
   * Genera thumbnail de video (primer frame)
   */
  getVideoThumbnail(videoUrl) {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.src = videoUrl;
      video.addEventListener('loadeddata', () => {
        video.currentTime = 0.1;
      });
      video.addEventListener('seeked', () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      });
      video.addEventListener('error', () => resolve(null));
    });
  },

  /**
   * Muestra un toast
   */
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = this.createElement('div', {
      className: `toast toast--${type}`,
      textContent: message
    });
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'fadeOut 300ms ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  },

  /**
   * Tiempo relativo: "2h", "3d", etc.
   */
  timeAgo(date) {
    const now = Date.now();
    const diff = now - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'ahora';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    const weeks = Math.floor(days / 7);
    return `${weeks}sem`;
  }
};

// SVG Icons centralizados
const Icons = {
  home: `<svg viewBox="0 0 24 24"><path d="M9.005 16.545a2.997 2.997 0 0 1 2.997-2.997A2.997 2.997 0 0 1 15 16.545V22h7V11.543L12 2 2 11.543V22h7.005z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  homeFilled: `<svg viewBox="0 0 24 24"><path d="M9.005 16.545a2.997 2.997 0 0 1 2.997-2.997A2.997 2.997 0 0 1 15 16.545V22h7V11.543L12 2 2 11.543V22h7.005z" fill="currentColor" stroke="currentColor" stroke-width="1"/></svg>`,
  search: `<svg viewBox="0 0 24 24"><path d="M19 10.5A8.5 8.5 0 1 1 10.5 2a8.5 8.5 0 0 1 8.5 8.5z" fill="none" stroke="currentColor" stroke-width="2"/><line x1="16.511" y1="16.511" x2="22" y2="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  reels: `<svg viewBox="0 0 24 24"><path d="M2.049 7.797Q2 8.373 2 9v6a7 7 0 0 0 7 7h6a7 7 0 0 0 7-7V9a7 7 0 0 0-7-7H9a7 7 0 0 0-6.951 5.797zM18.226 2.007A6.96 6.96 0 0 0 15 2H9c-1.105 0-2.156.256-3.088.713" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="m12.823 8.373.86-4.3M8.863 9.063l.86-4.298M10.032 14.051l4.165-2.404a.5.5 0 0 0 0-.866l-4.165-2.404a.5.5 0 0 0-.75.433v4.808a.5.5 0 0 0 .75.433z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  create: `<svg viewBox="0 0 24 24"><path d="M2 12v3.45c0 2.849.698 4.005 1.606 4.944.94.909 2.098 1.608 4.946 1.608h6.896c2.849 0 4.006-.699 4.946-1.608.908-.939 1.606-2.095 1.606-4.944V8.552c0-2.849-.698-4.006-1.606-4.945C19.454 2.7 18.296 2 15.448 2H8.552c-2.848 0-4.006.699-4.946 1.607C2.698 4.547 2 5.703 2 8.552z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="6.545" y1="12.001" x2="17.455" y2="12.001" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="12" y1="6.545" x2="12" y2="17.455" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  profile: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 21.5c0-4.142 3.806-7.5 8.5-7.5s8.5 3.358 8.5 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  heart: `<svg viewBox="0 0 24 24"><path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-1.834-1.532-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.763 1.12 1.763s.278-.588 1.11-1.766a4.17 4.17 0 0 1 3.679-1.938z" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  heartFilled: `<svg viewBox="0 0 24 24"><path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-1.834-1.532-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.763 1.12 1.763s.278-.588 1.11-1.766a4.17 4.17 0 0 1 3.679-1.938z" fill="currentColor"/></svg>`,
  comment: `<svg viewBox="0 0 24 24"><path d="M20.656 17.008a9.993 9.993 0 1 0-3.59 3.615L22 22z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  share: `<svg viewBox="0 0 24 24"><line x1="22" y1="3" x2="9.218" y2="10.083" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><polygon points="11.698 20.334 22 3.001 2 3.001 9.218 10.084 11.698 20.334" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24"><polygon points="20 21 12 13.44 4 21 4 3 20 3 20 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  close: `<svg viewBox="0 0 24 24"><line x1="21" y1="3" x2="3" y2="21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="21" y1="21" x2="3" y2="3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  grid: `<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="3" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="14" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2"/><rect x="14" y="14" width="7" height="7" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><polygon points="5,3 19,12 5,21" fill="currentColor"/></svg>`,
  pause: `<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/></svg>`,
  carousel: `<svg viewBox="0 0 24 24"><rect x="3" y="5" width="16" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M21 7v10a2 2 0 0 1-2 2" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  music: `<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  plus: `<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24"><polyline points="16 3 7 12 16 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24"><polyline points="8 3 17 12 8 21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  mute: `<svg viewBox="0 0 24 24"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.796 8.796 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" fill="currentColor"/></svg>`,
  unmute: `<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" fill="currentColor"/></svg>`,
  menu: `<svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="3" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="3" y1="18" x2="21" y2="18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  verified: `<svg viewBox="0 0 24 24"><path d="M12 2L14.4 4.8L18 4L17.2 7.6L20 10L17.6 12.8L18 16.4L14.4 15.6L12 18.4L9.6 15.6L6 16.4L6.8 12.8L4 10L6.4 7.2L6 3.6L9.6 4.4Z" fill="#0095f6"/><path d="M9 12l2 2 4-4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  camera: `<svg viewBox="0 0 24 24"><path d="M22 16V8a2 2 0 0 0-2-2h-3.17l-1.24-1.35A1.99 1.99 0 0 0 14.12 4H9.88c-.56 0-1.1.24-1.47.65L7.17 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>`,
  instagram: `<svg viewBox="0 0 175.72 51"><path d="M42.97 0L21.49 0C9.62 0 0 9.62 0 21.49L0 29.52C0 41.39 9.62 51 21.49 51L42.97 51L42.97 0Z" fill="none"/><text x="0" y="35" fill="currentColor" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica" font-size="32" font-weight="400" font-style="italic" letter-spacing="-1">Instagram</text></svg>`,
};

window.Utils = Utils;
window.Icons = Icons;
