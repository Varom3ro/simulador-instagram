/* ============================================
   SIMULADOR INSTAGRAM — REELS
   ============================================ */

(function () {
  'use strict';

  const ReelsManager = {
    observer: null,
    currentReel: null,

    open(startIndex = 0) {
      const container = document.getElementById('reels-container');
      if (!container) return;

      if (window.appState.reels.length === 0) {
        Utils.showToast('No hay Reels cargados. Usa el botón + para agregar.', 'error');
        return;
      }

      container.classList.add('active');
      document.body.style.overflow = 'hidden';
      this.render();

      // Scroll to start index if provided
      if (startIndex > 0) {
        setTimeout(() => {
          const viewport = document.getElementById('reels-viewport');
          const target = viewport?.querySelector(`.reel-item[data-index="${startIndex}"]`);
          if (target) target.scrollIntoView({ behavior: 'auto' });
        }, 50);
      }
    },

    close() {
      const container = document.getElementById('reels-container');
      if (container) container.classList.remove('active');
      document.body.style.overflow = '';
      this.pauseAll();
      if (this.observer) this.observer.disconnect();
    },

    render() {
      const viewport = document.getElementById('reels-viewport');
      if (!viewport) return;

      viewport.innerHTML = '';

      window.appState.reels.forEach((reel, index) => {
        const item = document.createElement('div');
        item.className = 'reel-item';
        item.dataset.index = index;

        // Media (Video or Image fallback)
        let mediaEl;
        if (reel.type === 'image') {
          mediaEl = document.createElement('img');
          mediaEl.className = 'reel-item__media';
          mediaEl.src = reel.url;
          mediaEl.alt = 'Reel media';
          mediaEl.style.objectFit = 'cover';
        } else {
          mediaEl = document.createElement('video');
          mediaEl.className = 'reel-item__media';
          mediaEl.src = reel.url;
          mediaEl.loop = true;
          mediaEl.muted = true;
          mediaEl.playsInline = true;
          mediaEl.preload = 'metadata';
        }
        item.appendChild(mediaEl);

        // Play/pause indicator
        const playInd = document.createElement('div');
        playInd.className = 'reel-item__play-indicator';
        playInd.innerHTML = Icons.play;
        item.appendChild(playInd);

        // Heart animation
        const heart = document.createElement('div');
        heart.className = 'reel-item__heart';
        heart.innerHTML = Icons.heartFilled;
        item.appendChild(heart);

        // Info bottom
        const info = document.createElement('div');
        info.className = 'reel-item__info';
        info.innerHTML = `
          <div class="reel-item__user">
            <img class="reel-item__user-avatar" src="${window.appState.profile.avatarUrl || ''}" alt="">
            <span class="reel-item__user-name">${window.appState.profile.username}</span>
          </div>
          <div class="reel-item__caption truncate-2">${reel.caption || ''}</div>
          <div class="reel-item__audio-tag">${Icons.music} Audio original</div>`;
        item.appendChild(info);

        // Comment bar at the very bottom
        const commentBar = document.createElement('div');
        commentBar.className = 'reel-item__comment-bar';
        commentBar.innerHTML = `
          <input type="text" placeholder="Agrega un comentario..." class="reel-item__comment-input">
        `;
        item.appendChild(commentBar);

        // Actions sidebar
        const actions = document.createElement('div');
        actions.className = 'reel-item__actions';
        actions.innerHTML = `
          <div class="reel-action">
            <button class="reel-action__btn reel-like-btn">${Icons.heart}</button>
            <span class="reel-action__count">${Utils.formatNumber(reel.likes || 0)}</span>
          </div>
          <div class="reel-action">
            <button class="reel-action__btn">${Icons.comment}</button>
            <span class="reel-action__count">${Utils.formatNumber(reel.comments || 0)}</span>
          </div>
          <div class="reel-action">
            <button class="reel-action__btn">${Icons.share}</button>
          </div>
          <div class="reel-action">
            <button class="reel-action__btn">${Icons.bookmark}</button>
          </div>
          <div class="reel-action">
            <button class="reel-action__btn reel-mute-btn">${Icons.mute}</button>
          </div>
          <div class="reel-action">
            <button class="reel-action__btn reel-delete-btn" style="color:var(--ig-red)"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>`;
        item.appendChild(actions);

        // Progress
        const progress = document.createElement('div');
        progress.className = 'reel-item__progress';
        progress.innerHTML = '<div class="reel-item__progress-fill"></div>';
        item.appendChild(progress);

        // Events
        this.bindReelEvents(item, mediaEl, reel, index);

        viewport.appendChild(item);
      });

      // IntersectionObserver for auto play/pause
      this.setupObserver(viewport);

      // Back button
      const backBtn = document.getElementById('reels-back-btn');
      if (backBtn) backBtn.onclick = () => this.close();
    },

    bindReelEvents(item, mediaEl, reel, index) {
      let lastTap = 0;

      // Click to play/pause
      mediaEl.addEventListener('click', (e) => {
        const now = Date.now();
        if (now - lastTap < 300) {
          // Double tap - like
          this.animateHeart(item);
          const likeBtn = item.querySelector('.reel-like-btn');
          if (likeBtn && !likeBtn.classList.contains('liked')) {
            likeBtn.classList.add('liked');
            likeBtn.innerHTML = Icons.heartFilled;
            reel.likes = (reel.likes || 0) + 1;
            const countEl = likeBtn.closest('.reel-action')?.querySelector('.reel-action__count');
            if (countEl) countEl.textContent = Utils.formatNumber(reel.likes);
          }
          lastTap = 0;
          return;
        }
        lastTap = now;

        setTimeout(() => {
          if (Date.now() - lastTap >= 300) {
            // Single tap — toggle play
            if (mediaEl.tagName === 'VIDEO') {
              if (mediaEl.paused) {
                mediaEl.play();
                this.hidePlayIndicator(item);
              } else {
                mediaEl.pause();
                this.showPlayIndicator(item);
              }
            }
          }
        }, 300);
      });

      // Like button
      const likeBtn = item.querySelector('.reel-like-btn');
      if (likeBtn) {
        likeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          likeBtn.classList.toggle('liked');
          if (likeBtn.classList.contains('liked')) {
            likeBtn.innerHTML = Icons.heartFilled;
            reel.likes = (reel.likes || 0) + 1;
          } else {
            likeBtn.innerHTML = Icons.heart;
            reel.likes = Math.max(0, (reel.likes || 0) - 1);
          }
          const countEl = likeBtn.closest('.reel-action')?.querySelector('.reel-action__count');
          if (countEl) countEl.textContent = Utils.formatNumber(reel.likes);
        });
      }

      // Mute button
      const muteBtn = item.querySelector('.reel-mute-btn');
      if (muteBtn) {
        muteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (mediaEl.tagName === 'VIDEO') {
            mediaEl.muted = !mediaEl.muted;
            muteBtn.innerHTML = mediaEl.muted ? Icons.mute : Icons.unmute;
          }
        });
      }

      // Delete button
      const deleteBtn = item.querySelector('.reel-delete-btn');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (confirm('¿Estás seguro de que quieres eliminar este Reel?')) {
            const idx = window.appState.reels.indexOf(reel);
            if (idx > -1) {
              Utils.revokeObjectURL(reel.url);
              if (reel.thumbnail) Utils.revokeObjectURL(reel.thumbnail);
              window.appState.reels.splice(idx, 1);
              window.dispatchEvent(new Event('statechange'));
              window.FeedManager?.renderReelsGrid();
              // If no reels left, close viewer
              if (window.appState.reels.length === 0) {
                this.close();
                Utils.showToast('Reel eliminado');
              } else {
                // Re-render the viewer
                this.render();
                Utils.showToast('Reel eliminado');
              }
            }
          }
        });
      }

      // Progress update
      if (mediaEl.tagName === 'VIDEO') {
        mediaEl.addEventListener('timeupdate', () => {
          if (mediaEl.duration) {
            const fill = item.querySelector('.reel-item__progress-fill');
            if (fill) fill.style.width = `${(mediaEl.currentTime / mediaEl.duration) * 100}%`;
          }
        });
      }
    },

    setupObserver(viewport) {
      if (this.observer) this.observer.disconnect();

      this.observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const video = entry.target.querySelector('video');
          if (entry.isIntersecting && entry.intersectionRatio > 0.7) {
            this.currentReel = entry.target;
            if (video) video.play().catch(() => {});
          } else {
            if (video) {
              video.pause();
              video.currentTime = 0;
            }
          }
        });
      }, { root: viewport, threshold: [0.7] });

      viewport.querySelectorAll('.reel-item').forEach(item => {
        this.observer.observe(item);
      });
    },

    animateHeart(item) {
      const svg = item.querySelector('.reel-item__heart svg');
      if (svg) {
        svg.classList.remove('animate');
        void svg.offsetWidth;
        svg.classList.add('animate');
      }
    },

    showPlayIndicator(item) {
      const ind = item.querySelector('.reel-item__play-indicator');
      if (ind) { ind.innerHTML = Icons.pause; ind.classList.add('visible'); }
      setTimeout(() => ind?.classList.remove('visible'), 500);
    },

    hidePlayIndicator(item) {
      const ind = item.querySelector('.reel-item__play-indicator');
      if (ind) { ind.innerHTML = Icons.play; ind.classList.add('visible'); }
      setTimeout(() => ind?.classList.remove('visible'), 300);
    },

    pauseAll() {
      document.querySelectorAll('#reels-viewport video').forEach(v => {
        v.pause();
        v.currentTime = 0;
      });
    },
  };

  window.ReelsManager = ReelsManager;
})();
