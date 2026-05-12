/* ============================================
   SIMULADOR INSTAGRAM — APP (Router + Estado)
   ============================================ */

(function () {
  'use strict';

  // ── Estado Global ──
  window.appState = {
    currentView: 'profile',
    profile: {
      username: 'supersnow_global',
      displayName: 'Supersnow - Kaixue',
      bio: 'Expertos en equipos de refrigeración para el transporte 🚚❄️\nSoluciones térmicas desde 1998.',
      category: 'Empresa Industrial',
      website: 'kaixuecn.com',
      avatarUrl: null,
      postsCount: 3,
      followersCount: 25400,
      followingCount: 120,
      isVerified: true,
      hasStory: false,
    },
    posts: [
      {
        id: 'post_1',
        media: [{ url: 'Imagenes_pruebas/1_24_feed_nano.png', type: 'image' }],
        caption: 'Garantizando la temperatura ideal en cada ruta. 🚛❄️ Nuestros sistemas de refrigeración diésel y eléctricos están diseñados para resistir climas extremos y asegurar la cadena de frío. #Supersnow #ColdChain #Logistica',
        likes: 1245,
        comments: 34,
        createdAt: Date.now() - 1000000
      },
      {
        id: 'post_2',
        media: [{ url: 'Imagenes_pruebas/1_65_feed_nano.png', type: 'image' }],
        caption: 'La innovación es nuestra fuerza motriz. 💡 Con cientos de patentes y más de 20 años de experiencia, ofrecemos soluciones personalizadas para el transporte de alimentos y vacunas. #Innovacion #Tecnologia #Transporte',
        likes: 892,
        comments: 12,
        createdAt: Date.now() - 86400000
      },
      {
        id: 'post_3',
        media: [{ url: 'Imagenes_pruebas/2_20_feed_nano.png', type: 'image' }],
        caption: 'Presencia global, calidad insuperable. 🌍 Desde Asia hasta América Latina, los equipos Supersnow acompañan tu carga crítica con eficiencia energética y fiabilidad garantizada. #Global #Calidad #Refrigeracion',
        likes: 2100,
        comments: 56,
        createdAt: Date.now() - 172800000
      }
    ],
    stories: [],
    reels: [
      {
        id: 'reel_1',
        url: 'assets/images/reels/camion.mp4',
        thumbnail: 'Imagenes_pruebas/Camion.jpg',
        type: 'video',
        caption: 'La potencia del equipo en acción. 🚚❄️ #Supersnow #Logistica',
        likes: 5420,
        comments: 130,
        views: 12300,
        createdAt: Date.now() - 259200000
      }
    ],
    highlights: [],
    isVisitorMode: false
  };

  // ── Router ──
  const VIEWS = ['feed', 'profile', 'reels', 'search', 'post-detail', 'reel-detail'];

  function navigate(view) {
    if (!VIEWS.includes(view)) view = 'profile';
    window.appState.currentView = view;

    // Ocultar todas las vistas
    document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
    const section = document.getElementById(`view-${view}`);
    if (section) section.classList.add('active');

    // Actualizar nav
    document.querySelectorAll('.app-nav__item').forEach(item => {
      item.classList.toggle('active', item.dataset.view === view);
    });

    // Actualizar header
    updateHeader(view);

    // Cerrar modales abiertos
    closeAllModals();

    // Disparar evento
    window.dispatchEvent(new CustomEvent('viewchange', { detail: { view } }));
  }

  function updateHeader(view) {
    const header = document.querySelector('.app-header');
    if (!header) return;
    // En perfil mostramos username bar diferente
    const profileUsernameBar = document.querySelector('.profile-username-bar');
    if (profileUsernameBar) {
      profileUsernameBar.style.display = view === 'profile' ? 'flex' : 'none';
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.post-modal, .reel-modal, .upload-modal, .profile-edit-modal, .story-viewer, .reels-container').forEach(m => {
      m.classList.remove('active');
    });
    document.body.style.overflow = '';
  }

  // ── Persistence ──
  const STORAGE_KEY = 'ig_simulator_state';

  function saveState() {
    try {
      const stateToSave = { ...window.appState };
      // No guardamos la vista actual para que siempre inicie en perfil
      stateToSave.currentView = 'profile';
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Error saving state:', e);
    }
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Merge saved state with default state to avoid breaking changes if structure evolves
        window.appState = { ...window.appState, ...parsed };
      }
    } catch (e) {
      console.error('Error loading state:', e);
    }
  }

  // ── Inicialización ──
  async function init() {
    loadState();

    // Carga desde Supabase (Sobrescribe local si hay datos)
    if (window.SupabaseService) {
      const remoteState = await window.SupabaseService.loadInitialState();
      if (remoteState) {
        window.appState = { ...window.appState, ...remoteState };
        console.log('[Supabase] Estado sincronizado con la nube ✓');
      }
    }

    // Bind navigation
    document.querySelectorAll('.app-nav__item[data-view]').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const view = item.dataset.view;
        if (view === 'upload') {
          window.UploadManager?.open();
          return;
        }
        if (view === 'reels') {
          if (window.appState.reels && window.appState.reels.length > 0) {
            window.FeedManager?.openReel(0);
          } else {
            Utils.showToast('No hay Reels cargados.', 'error');
          }
          return;
        }
        navigate(view);
      });
    });

    // Hash-based routing
    function handleHash() {
      const hash = location.hash.replace('#', '') || 'profile';
      navigate(hash);
    }
    window.addEventListener('hashchange', handleHash);

    // Actualizar avatar en nav
    updateNavAvatar();

    // Actualizar contadores del perfil
    updateProfileStats();

    // Vista inicial
    navigate('profile');

    // Render initial views
    if (window.ProfileManager) window.ProfileManager.render();
    if (window.FeedManager) window.FeedManager.render();
    if (window.StoriesManager) window.StoriesManager.renderTray();

    // View Mode Toggle
    document.querySelectorAll('#view-mode-toggle .toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#view-mode-toggle .toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.body.dataset.viewMode = btn.dataset.mode;
        
        // Si estábamos en detalle de post y pasamos a web, volvemos a perfil
        if (btn.dataset.mode === 'web' && document.querySelector('.view-section.active').id === 'view-post-detail') {
          navigate('profile');
        }
      });
    });

    // Theme Toggle
    document.querySelectorAll('#view-mode-toggle .theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#view-mode-toggle .theme-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.documentElement.dataset.theme = btn.dataset.theme;
      });
    });

    // Visitor Mode Toggle
    const visitorBtn = document.getElementById('visitor-mode-btn');
    if (visitorBtn) {
      if (window.appState.isVisitorMode) {
        visitorBtn.classList.add('active');
        document.body.classList.add('visitor-mode');
      }
      visitorBtn.addEventListener('click', () => {
        window.appState.isVisitorMode = !window.appState.isVisitorMode;
        visitorBtn.classList.toggle('active', window.appState.isVisitorMode);
        document.body.classList.toggle('visitor-mode', window.appState.isVisitorMode);
        
        // Refrescar vistas
        if (window.ProfileManager) window.ProfileManager.render();
        if (window.FeedManager) window.FeedManager.render();
        window.dispatchEvent(new Event('statechange'));
        
        Utils.showToast(window.appState.isVisitorMode ? 'Modo Espejo activado' : 'Modo Administrador activado');
      });
    }

    console.log('[IG Simulator] Inicializado ✓');
  }

  function updateNavAvatar() {
    const avatarEl = document.querySelector('.app-nav__avatar');
    if (avatarEl && window.appState.profile.avatarUrl) {
      avatarEl.src = window.appState.profile.avatarUrl;
    }
  }

  function updateProfileStats() {
    const state = window.appState;
    state.profile.postsCount = state.posts.length;
    const postsEl = document.getElementById('stat-posts');
    if (postsEl) postsEl.textContent = Utils.formatNumber(state.profile.postsCount);
    const followersEl = document.getElementById('stat-followers');
    if (followersEl) followersEl.textContent = Utils.formatNumber(state.profile.followersCount);
    const followingEl = document.getElementById('stat-following');
    if (followingEl) followingEl.textContent = Utils.formatNumber(state.profile.followingCount);
  }

  // Escuchar cambios de estado
  window.addEventListener('statechange', (e) => {
    updateNavAvatar();
    updateProfileStats();
    saveState();
    
    // Sincronizar con Supabase si está disponible
    if (window.SupabaseService?.isReady()) {
      const type = e.detail?.type || 'general';
      const data = e.detail?.data || window.appState;
      window.SupabaseService.syncChange(type, data);
    }
  });

  // Exponer funciones globales
  window.App = { navigate, closeAllModals, updateNavAvatar, updateProfileStats, saveState };

  // Init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
