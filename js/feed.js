/* ============================================
   SIMULADOR INSTAGRAM — FEED
   ============================================ */

(function () {
  'use strict';

  const FeedManager = {
    currentPost: null,
    currentSlide: 0,

    render() {
      this.renderGrid();
      this.renderReelsGrid();
      this.bindEvents();
    },

    renderGrid() {
      const grid = document.getElementById('feed-grid');
      if (!grid) return;

      const posts = window.appState.posts;

      if (posts.length === 0) {
        grid.innerHTML = `
          <div class="feed-empty" style="grid-column: 1 / -1;">
            <div class="feed-empty__icon">${Icons.camera}</div>
            <h2 class="feed-empty__title">Compartir fotos</h2>
            <p class="feed-empty__text">Usa el botón + para agregar contenido al feed del simulador</p>
          </div>`;
        return;
      }

      grid.innerHTML = '';
      posts.forEach((post, index) => {
        const item = document.createElement('div');
        item.className = 'feed-grid__item';
        item.dataset.index = index;
        item.draggable = true;

        // Media
        const firstMedia = post.media[0];
        if (firstMedia && firstMedia.type === 'video') {
          item.classList.add('feed-grid__item--video');
          if (firstMedia.thumbnail) {
            const img = document.createElement('img');
            img.src = firstMedia.thumbnail;
            img.alt = post.caption || 'Video Thumbnail';
            img.loading = 'lazy';
            img.style.objectFit = 'cover';
            item.appendChild(img);
          } else {
            const video = document.createElement('video');
            video.src = firstMedia.url;
            video.muted = true;
            video.preload = 'metadata';
            video.playsInline = true;
            video.addEventListener('loadedmetadata', () => {
              video.currentTime = 0.1;
            });
            item.appendChild(video);
          }
        } else {
          const img = document.createElement('img');
          img.src = (firstMedia && firstMedia.url) || '';
          img.alt = post.caption || 'Post';
          img.loading = 'lazy';
          item.appendChild(img);
        }

        // Badge (carousel or video)
        if (post.media.length > 1) {
          const badge = document.createElement('div');
          badge.className = 'feed-grid__badge';
          badge.innerHTML = Icons.carousel;
          item.appendChild(badge);
        } else if (firstMedia.type === 'video') {
          const badge = document.createElement('div');
          badge.className = 'feed-grid__badge';
          badge.innerHTML = Icons.reels;
          item.appendChild(badge);
        }

        // Overlay (hover stats)
        const overlay = document.createElement('div');
        overlay.className = 'feed-grid__overlay';
        overlay.innerHTML = `
          <span class="feed-grid__stat">${Icons.heartFilled}<span>${Utils.formatNumber(post.likes || 0)}</span></span>
          <span class="feed-grid__stat">${Icons.comment}<span>${Utils.formatNumber(post.comments || 0)}</span></span>`;
        item.appendChild(overlay);

        // Click to open detail
        item.addEventListener('click', () => this.openPost(index));

        grid.appendChild(item);
      });

      // Update post count
      window.App?.updateProfileStats();
    },

    renderReelsGrid() {
      const grid = document.getElementById('reels-grid');
      if (!grid) return;

      const reels = window.appState.reels;

      if (reels.length === 0) {
        grid.innerHTML = `
          <div class="feed-empty" style="grid-column: 1 / -1;">
            <div class="feed-empty__icon">${Icons.reels}</div>
            <h2 class="feed-empty__title">Comparte Reels</h2>
            <p class="feed-empty__text">Los reels aparecerán aquí después de que los publiques</p>
          </div>`;
        return;
      }

      grid.innerHTML = '';
      reels.forEach((reel, index) => {
        const item = document.createElement('div');
        item.className = 'feed-grid__item feed-grid__item--reel';
        item.dataset.index = index;

        // Media — always show thumbnail/image in grid
        const mediaSrc = reel.thumbnail || reel.url;
        if (reel.type === 'image' || reel.thumbnail) {
          const img = document.createElement('img');
          img.src = mediaSrc;
          img.alt = 'Reel preview';
          item.appendChild(img);
        } else {
          const video = document.createElement('video');
          video.src = reel.url;
          video.muted = true;
          video.preload = 'metadata';
          video.playsInline = true;
          video.addEventListener('loadedmetadata', () => {
            video.currentTime = 0.1;
          });
          item.appendChild(video);
        }

        // Reel Icon Badge
        const badge = document.createElement('div');
        badge.className = 'feed-grid__badge';
        badge.innerHTML = Icons.reels;
        item.appendChild(badge);

        // Overlay
        const overlay = document.createElement('div');
        overlay.className = 'feed-grid__overlay';
        overlay.innerHTML = `
          <span class="feed-grid__stat">${Icons.play}<span>${Utils.formatNumber(reel.views || 0)}</span></span>`;
        item.appendChild(overlay);

        // Click to open Reel — mobile: card view inside frame, web: detail modal
        item.addEventListener('click', () => {
          const isMobile = document.body.dataset.viewMode === 'mobile';
          if (isMobile) {
            this.renderMobileReel(reel, index);
            if (window.App && window.App.navigate) {
              window.App.navigate('reel-detail');
            }
          } else {
            // En modo Web usamos el nuevo modal de Reel (estilo Post)
            this.openReel(index);
          }
        });

        grid.appendChild(item);
      });
    },

    /* ── Reel Detail Modal (Web) ── */
    currentReel: null,

    openReel(index) {
      const reel = window.appState.reels[index];
      if (!reel) return;
      this.currentReel = reel;

      const modal = document.getElementById('reel-modal');
      if (!modal) return;

      const profile = window.appState.profile;
      const avatarSrc = profile.avatarUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';

      // User info
      const avatarEl = document.getElementById('reel-modal-avatar');
      const captionAvatarEl = document.getElementById('reel-modal-caption-avatar');
      const usernameEl = document.getElementById('reel-modal-username');
      if (avatarEl) avatarEl.src = avatarSrc;
      if (captionAvatarEl) captionAvatarEl.src = avatarSrc;
      if (usernameEl) usernameEl.textContent = profile.username;

      // Caption
      const captionEl = document.getElementById('reel-modal-caption');
      if (captionEl) {
        let html = `<strong>${profile.username}</strong> `;
        html += (reel.caption || '').replace(/#(\w+)/g, '<span class="hashtag">#$1</span>');
        captionEl.innerHTML = html;
      }

      // Likes
      const likesEl = document.getElementById('reel-modal-likes');
      if (likesEl) likesEl.textContent = `${Utils.formatNumber(reel.likes || 0)} Me gusta`;

      // Timestamp
      const timeEl = document.getElementById('reel-modal-time');
      if (timeEl) timeEl.textContent = Utils.timeAgo(reel.createdAt || Date.now());

      // Media
      const mediaContainer = document.getElementById('reel-modal-media');
      if (mediaContainer) {
        mediaContainer.innerHTML = '';
        mediaContainer.className = 'post-modal__media reel-modal__media post-modal__media--reel';
        const video = document.createElement('video');
        video.src = reel.url;
        video.controls = true;
        video.autoplay = true;
        video.loop = true;
        video.playsInline = true;
        mediaContainer.appendChild(video);
      }

      // Action buttons logic
      const likeBtn = document.getElementById('reel-modal-like-btn');
      if (likeBtn) {
        likeBtn.classList.remove('liked');
        likeBtn.onclick = null; // Clear old
        likeBtn.addEventListener('click', () => {
          likeBtn.classList.toggle('liked');
          reel.likes = (reel.likes || 0) + (likeBtn.classList.contains('liked') ? 1 : -1);
          if (likesEl) likesEl.textContent = `${Utils.formatNumber(reel.likes)} Me gusta`;
          window.FeedManager.renderReelsGrid();
        });
      }

      const editBtn = document.getElementById('reel-modal-edit-btn');
      const deleteBtn = document.getElementById('reel-modal-delete-btn');
      const isVisitor = window.appState.isVisitorMode;

      if (editBtn) {
        editBtn.style.display = isVisitor ? 'none' : 'flex';
        editBtn.onclick = null;
        editBtn.addEventListener('click', () => {
          window.FeedManager.openEditReel(reel);
        });
      }

      if (deleteBtn) {
        deleteBtn.style.display = isVisitor ? 'none' : 'flex';
        deleteBtn.onclick = null;
        deleteBtn.addEventListener('click', () => {
          if (confirm('¿Estás seguro de que quieres eliminar este Reel?')) {
            const idx = window.appState.reels.indexOf(reel);
            if (idx > -1) {
              const deletedReel = window.appState.reels[idx];
              window.appState.reels.splice(idx, 1);
              window.FeedManager.closeReel();
              window.FeedManager.renderReelsGrid();
              window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'reel_deleted', data: deletedReel } }));
              Utils.showToast('Reel eliminado');
            }
          }
        });
      }

      // Close events
      const closeBtn = document.getElementById('btn-close-reel');
      if (closeBtn) {
        closeBtn.onclick = null;
        closeBtn.addEventListener('click', () => window.FeedManager.closeReel());
      }
      const backdrop = document.getElementById('reel-modal-backdrop');
      if (backdrop) {
        backdrop.onclick = null;
        backdrop.addEventListener('click', () => window.FeedManager.closeReel());
      }

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    },

    closeReel() {
      const modal = document.getElementById('reel-modal');
      if (modal) modal.classList.remove('active');
      document.body.style.overflow = '';
      const video = modal?.querySelector('video');
      if (video) video.pause();
      this.currentReel = null;
    },

    bindEvents() {
      // Drag & Drop reorder
      const grid = document.getElementById('feed-grid');
      if (!grid) return;

      let dragIndex = null;

      grid.addEventListener('dragstart', (e) => {
        const item = e.target.closest('.feed-grid__item');
        if (!item) return;
        dragIndex = parseInt(item.dataset.index);
        item.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });

      grid.addEventListener('dragend', (e) => {
        const item = e.target.closest('.feed-grid__item');
        if (item) item.classList.remove('dragging');
        grid.querySelectorAll('.feed-grid__item').forEach(i => i.classList.remove('drag-over'));
      });

      grid.addEventListener('dragover', (e) => {
        e.preventDefault();
        const item = e.target.closest('.feed-grid__item');
        if (item) {
          grid.querySelectorAll('.feed-grid__item').forEach(i => i.classList.remove('drag-over'));
          item.classList.add('drag-over');
        }
      });

      grid.addEventListener('drop', (e) => {
        e.preventDefault();
        const item = e.target.closest('.feed-grid__item');
        if (!item || dragIndex === null) return;
        const dropIndex = parseInt(item.dataset.index);
        if (dragIndex === dropIndex) return;

        // Swap posts
        const posts = window.appState.posts;
        const temp = posts[dragIndex];
        posts[dragIndex] = posts[dropIndex];
        posts[dropIndex] = temp;

        this.renderGrid();
        Utils.showToast('Posts reorganizados');
      });

      // Close modal
      const closeBtn = document.getElementById('btn-close-post');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closePost());

      const modal = document.getElementById('post-modal');
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) this.closePost();
        });
      }
    },

    openPost(index) {
      const post = window.appState.posts[index];
      if (!post) return;
      this.currentPost = post;
      this.currentSlide = 0;

      if (document.body.dataset.viewMode === 'mobile') {
        this.renderMobilePost(post, index);
        if (window.App && window.App.navigate) {
          window.App.navigate('post-detail');
        }
        return;
      }

      const modal = document.getElementById('post-modal');
      if (!modal) return;

      // Reset modal classes to avoid carryover from previous opens
      modal.className = 'post-modal';
      
      const firstMedia = post.media[0];
      if (firstMedia && firstMedia.type === 'video') {
        modal.classList.add('reel-modal'); // Reutilizar estilos de Reel para posts de video
      }

      // Render media
      this.renderPostMedia(post);

      const profile = window.appState.profile;
      const defaultAvatar = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
      const avatarSrc = profile.avatarUrl || defaultAvatar;

      // User Info Header
      const headerAvatar = document.getElementById('post-modal-avatar');
      if (headerAvatar) headerAvatar.src = avatarSrc;
      
      const headerUsername = document.getElementById('post-modal-username');
      const headerAudio = document.getElementById('post-modal-audio');
      if (headerUsername) headerUsername.textContent = profile.username;
      if (headerAudio) headerAudio.style.display = (firstMedia && firstMedia.type === 'video') ? 'block' : 'none';

      // Caption Info
      const captionAvatar = document.getElementById('post-modal-caption-avatar');
      if (captionAvatar) captionAvatar.src = avatarSrc;

      const captionEl = document.getElementById('post-modal-caption');
      if (captionEl) {
        let captionHtml = `<strong>${profile.username}</strong> `;
        captionHtml += (post.caption || '').replace(/#(\w+)/g, '<span class="hashtag">#$1</span>');
        captionEl.innerHTML = captionHtml;
      }

      // Likes
      const likesEl = document.getElementById('post-modal-likes');
      if (likesEl) likesEl.textContent = `${Utils.formatNumber(post.likes || 0)} Me gusta`;

      // Timestamp
      const timeEl = document.getElementById('post-modal-time');
      if (timeEl) timeEl.textContent = Utils.timeAgo(post.createdAt || Date.now());

      // Like button
      const likeBtn = document.getElementById('post-modal-like-btn');
      if (likeBtn) {
        likeBtn.classList.remove('liked');
        likeBtn.onclick = () => {
          likeBtn.classList.toggle('liked');
          if (likeBtn.classList.contains('liked')) {
            post.likes = (post.likes || 0) + 1;
          } else {
            post.likes = Math.max(0, (post.likes || 0) - 1);
          }
          if (likesEl) likesEl.textContent = `${Utils.formatNumber(post.likes)} Me gusta`;
          this.renderGrid();
        };
      }

      // Edit/Delete buttons visibility
      const isVisitor = window.appState.isVisitorMode;
      const editBtn = document.getElementById('post-modal-edit-btn');
      const deleteBtn = document.getElementById('post-modal-delete-btn');

      if (editBtn) {
        editBtn.style.display = isVisitor ? 'none' : 'flex';
        editBtn.onclick = () => this.openEditPost(post);
      }

      if (deleteBtn) {
        deleteBtn.style.display = isVisitor ? 'none' : 'flex';
        deleteBtn.onclick = () => {
          if (confirm('¿Estás seguro de que quieres eliminar esta publicación?')) {
            const idx = window.appState.posts.indexOf(post);
            if (idx > -1) {
              post.media.forEach(m => Utils.revokeObjectURL(m.url));
              window.appState.posts.splice(idx, 1);
              this.closePost();
              this.renderGrid();
              window.dispatchEvent(new Event('statechange'));
              Utils.showToast('Post eliminado');
            }
          }
        };
      }

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    },

    renderMobilePost(post, index) {
      const container = document.getElementById('mobile-post-container');
      if (!container) return;

      const profile = window.appState.profile;
      const isVisitor = window.appState.isVisitorMode;
      const avatarSrc = profile.avatarUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';

      // Update header title
      const detailTitle = document.querySelector('#view-post-detail .post-detail-title');
      if (detailTitle) detailTitle.textContent = isVisitor ? profile.username : 'Publicaciones';

      let allHtml = '';
      window.appState.posts.forEach((p, i) => {
        const fullCaption = p.caption || '';
        const isLong = fullCaption.length > 80;
        let captionHtml = `<strong>${profile.username}</strong> `;
        
        if (isLong) {
          captionHtml += `<span class="caption-text">${fullCaption.substring(0, 80)}...</span>`;
          captionHtml += ` <button class="caption-more-btn" data-type="post" data-index="${i}">más</button>`;
        } else {
          captionHtml += `<span class="caption-text">${fullCaption.replace(/#(\w+)/g, '<span class="hashtag">#$1</span>')}</span>`;
        }

        let mediaHtml = '';
        if (p.media && p.media.length > 0) {
          const isCarousel = p.media.length > 1;
          mediaHtml = `<div class="mobile-post-card__carousel-wrapper">
            <div class="mobile-post-card__carousel" data-post-index="${i}">`;
          p.media.forEach((m, mIdx) => {
            if (m.type === 'video') {
              mediaHtml += `<div class="mobile-post-card__media-item"><video src="${m.url}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;display:block;"></video></div>`;
            } else {
              mediaHtml += `<div class="mobile-post-card__media-item"><img src="${m.url}" alt="Post media ${mIdx + 1}"></div>`;
            }
          });
          mediaHtml += `</div>`;
          if (isCarousel) {
            mediaHtml += `<div class="mobile-post-card__dots">`;
            p.media.forEach((_, mIdx) => {
              mediaHtml += `<div class="mobile-post-card__dot${mIdx === 0 ? ' active' : ''}" data-index="${mIdx}"></div>`;
            });
            mediaHtml += `</div>`;
          }
          mediaHtml += `</div>`;
        }
        const isVideoPost = p.media && p.media.length > 0 && p.media[0].type === 'video';

        allHtml += `
          <article class="mobile-post-card" id="mobile-post-${i}">
            <div class="mobile-post-card__header">
              <div class="mobile-post-card__user">
                <img src='${avatarSrc}' class="mobile-post-card__avatar" alt="Avatar">
                <span class="mobile-post-card__username">${profile.username}</span>
              </div>
            </div>
            <div class="mobile-post-card__media${isVideoPost ? ' mobile-post-card__media--reel' : ''}">${mediaHtml}</div>
            <div class="mobile-post-card__actions">
              <button class="mobile-post-card__action"><svg viewBox="0 0 24 24"><path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-2.143-1.823-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.543 1.117 1.543s.277-.368 1.117-1.543a4.21 4.21 0 0 1 3.675-1.941z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action open-comments-btn" data-type="post" data-index="${i}"><svg viewBox="0 0 24 24"><path d="M20.656 17.008a9.993 9.993 0 1 0-3.59 3.615L22 22Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action"><svg viewBox="0 0 24 24"><line x1="22" y1="3" x2="9.218" y2="10.083" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><polygon points="11.698 20.334 22 3.001 2 3.001 9.218 10.084 11.698 20.334" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action mobile-post-edit" data-post-index="${i}" style="margin-left:auto; display: ${isVisitor ? 'none' : 'block'};"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action mobile-post-delete" data-post-index="${i}" style="margin-left:8px; color:var(--ig-red); display: ${isVisitor ? 'none' : 'block'};"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="mobile-post-card__likes">${Utils.formatNumber(p.likes || 0)} Me gusta</div>
            <div class="mobile-post-card__caption">${captionHtml}</div>
            <div class="mobile-post-card__time">${Utils.timeAgo(p.createdAt || Date.now())}</div>
          </article>`;
      });

      container.innerHTML = allHtml;
      this.bindMobileEvents(container);

      // Scroll to target
      setTimeout(() => {
        const target = document.getElementById(`mobile-post-${index}`);
        if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 50);
    },

    renderMobileReel(targetReel, startIndex) {
      const container = document.getElementById('mobile-reel-container');
      if (!container) return;

      const profile = window.appState.profile;
      const isVisitor = window.appState.isVisitorMode;
      const avatarSrc = profile.avatarUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';

      let allHtml = '';
      window.appState.reels.forEach((reel, i) => {
        const fullCaption = reel.caption || '';
        const isLong = fullCaption.length > 80;
        let captionHtml = `<strong>${profile.username}</strong> `;
        
        if (isLong) {
          captionHtml += `<span class="caption-text">${fullCaption.substring(0, 80)}...</span>`;
          captionHtml += ` <button class="caption-more-btn" data-type="reel" data-index="${i}">más</button>`;
        } else {
          captionHtml += `<span class="caption-text">${fullCaption.replace(/#(\w+)/g, '<span class="hashtag">#$1</span>')}</span>`;
        }

        let mediaHtml = reel.type === 'video' 
          ? `<video src="${reel.url}" controls autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;display:block;"></video>`
          : `<img src="${reel.url}" alt="Reel media" style="width:100%;height:100%;object-fit:cover;display:block;">`;

        allHtml += `
          <article class="mobile-post-card" id="mobile-reel-${i}">
            <div class="mobile-post-card__header">
              <div class="mobile-post-card__user">
                <img src='${avatarSrc}' class="mobile-post-card__avatar" alt="Avatar">
                <span class="mobile-post-card__username">${profile.username}</span>
              </div>
            </div>
            <div class="mobile-post-card__media mobile-post-card__media--reel">${mediaHtml}</div>
            <div class="mobile-post-card__actions">
              <button class="mobile-post-card__action"><svg viewBox="0 0 24 24"><path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-2.143-1.823-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.543 1.117 1.543s.277-.368 1.117-1.543a4.21 4.21 0 0 1 3.675-1.941z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action open-comments-btn" data-type="reel" data-index="${i}"><svg viewBox="0 0 24 24"><path d="M20.656 17.008a9.993 9.993 0 1 0-3.59 3.615L22 22Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action"><svg viewBox="0 0 24 24"><line x1="22" y1="3" x2="9.218" y2="10.083" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><polygon points="11.698 20.334 22 3.001 2 3.001 9.218 10.084 11.698 20.334" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>
              <button class="mobile-post-card__action mobile-reel-delete" data-reel-index="${i}" style="margin-left:auto; color:var(--ig-red); display: ${isVisitor ? 'none' : 'block'};"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            </div>
            <div class="mobile-post-card__likes">${Utils.formatNumber(reel.likes || 0)} Me gusta</div>
            <div class="mobile-post-card__caption">${captionHtml}</div>
            <div class="mobile-post-card__time">${Utils.timeAgo(reel.createdAt || Date.now())}</div>
          </article>`;
      });

      container.innerHTML = allHtml;
      this.bindMobileEvents(container);

      setTimeout(() => {
        const target = document.getElementById(`mobile-reel-${startIndex}`);
        if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
      }, 50);
    },

    bindMobileEvents(container) {
      // Caption "más"
      container.querySelectorAll('.caption-more-btn').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.dataset.index);
          const type = btn.dataset.type;
          const item = type === 'reel' ? window.appState.reels[idx] : window.appState.posts[idx];
          const textEl = btn.parentElement.querySelector('.caption-text');
          if (textEl && item) {
            textEl.innerHTML = item.caption.replace(/#(\w+)/g, '<span class="hashtag">#$1</span>');
            btn.remove();
          }
        };
      });

      // Comments
      container.querySelectorAll('.open-comments-btn').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.dataset.index);
          const type = btn.dataset.type;
          const item = type === 'reel' ? window.appState.reels[idx] : window.appState.posts[idx];
          this.openCommentsSheet(item);
        };
      });

      // Edit/Delete Post
      container.querySelectorAll('.mobile-post-edit').forEach(btn => {
        btn.onclick = (e) => { e.stopPropagation(); this.openEditPost(window.appState.posts[btn.dataset.postIndex]); };
      });
      container.querySelectorAll('.mobile-post-delete').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          if (confirm('¿Eliminar publicación?')) {
            const deletedPost = window.appState.posts[btn.dataset.postIndex];
            window.appState.posts.splice(btn.dataset.postIndex, 1);
            this.renderGrid();
            this.renderMobilePost(null, 0);
            window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'post_deleted', data: deletedPost } }));
          }
        };
      });

      // Delete Reel
      container.querySelectorAll('.mobile-reel-delete').forEach(btn => {
        btn.onclick = (e) => {
          e.stopPropagation();
          if (confirm('¿Eliminar Reel?')) {
            const deletedReel = window.appState.reels[btn.dataset.reelIndex];
            window.appState.reels.splice(btn.dataset.reelIndex, 1);
            this.renderReelsGrid();
            if (window.appState.reels.length === 0) window.App.navigate('profile');
            else this.renderMobileReel(null, 0);
            window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'reel_deleted', data: deletedReel } }));
          }
        };
      });

      // Carousel Scroll
      container.querySelectorAll('.mobile-post-card__carousel').forEach(carousel => {
        carousel.onscroll = () => {
          const idx = Math.round(carousel.scrollLeft / carousel.offsetWidth);
          const dots = carousel.closest('.mobile-post-card__carousel-wrapper').querySelectorAll('.mobile-post-card__dot');
          dots.forEach((dot, dIdx) => dot.classList.toggle('active', dIdx === idx));
        };
      });
    },

    renderPostMedia(post) {
      const content = document.getElementById('post-modal-media-container');
      if (!content) return;

      content.innerHTML = '';
      const media = post.media[this.currentSlide];

      // Aplicar clase de video vertical si es necesario
      content.className = 'post-modal__media';
      if (media.type === 'video') {
        content.classList.add('post-modal__media--reel');
        const video = document.createElement('video');
        video.src = media.url;
        video.controls = true;
        video.playsInline = true;
        video.autoplay = true;
        video.loop = true;
        content.appendChild(video);
      } else {
        const img = document.createElement('img');
        img.src = media.url;
        img.alt = post.caption || '';
        content.appendChild(img);
      }

      // Carousel controls
      const dotsContainer = document.getElementById('post-modal-dots');
      const prevBtn = document.getElementById('post-modal-prev');
      const nextBtn = document.getElementById('post-modal-next');

      if (post.media.length > 1) {
        if (dotsContainer) {
          dotsContainer.innerHTML = '';
          dotsContainer.style.display = 'flex';
          post.media.forEach((_, i) => {
            const dot = document.createElement('div');
            dot.className = `post-modal__dot${i === this.currentSlide ? ' active' : ''}`;
            dot.addEventListener('click', () => {
              this.currentSlide = i;
              this.renderPostMedia(post);
            });
            dotsContainer.appendChild(dot);
          });
        }
        if (prevBtn) {
          prevBtn.style.display = this.currentSlide > 0 ? 'flex' : 'none';
          prevBtn.onclick = () => { this.currentSlide--; this.renderPostMedia(post); };
        }
        if (nextBtn) {
          nextBtn.style.display = this.currentSlide < post.media.length - 1 ? 'flex' : 'none';
          nextBtn.onclick = () => { this.currentSlide++; this.renderPostMedia(post); };
        }
      } else {
        if (dotsContainer) dotsContainer.style.display = 'none';
        if (prevBtn) prevBtn.style.display = 'none';
        if (nextBtn) nextBtn.style.display = 'none';
      }
    },

    closePost() {
      const modal = document.getElementById('post-modal');
      if (modal) modal.classList.remove('active');
      document.body.style.overflow = '';

      // Pause any video
      const video = modal?.querySelector('video');
      if (video) video.pause();
      this.currentPost = null;
    },

    openEditPost(post) {
      this.currentPost = post;
      const modal = document.getElementById('edit-post-modal');
      if (!modal) return;

      const title = modal.querySelector('h2');
      if (title) title.textContent = 'Editar publicación';

      // Fill data
      const captionInput = document.getElementById('edit-post-caption');
      const likesInput = document.getElementById('edit-post-likes');
      const dateInput = document.getElementById('edit-post-date');

      if (captionInput) captionInput.value = post.caption || '';
      if (likesInput) likesInput.value = post.likes || 0;
      
      if (dateInput) {
        const date = new Date(post.createdAt || Date.now());
        // Format for datetime-local: YYYY-MM-DDThh:mm
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        const hh = String(date.getHours()).padStart(2, '0');
        const min = String(date.getMinutes()).padStart(2, '0');
        dateInput.value = `${yyyy}-${mm}-${dd}T${hh}:${min}`;
      }

      // Bind events
      const closeBtn = document.getElementById('btn-close-edit-post');
      if (closeBtn) closeBtn.onclick = () => this.closeEditPost();

      const saveBtn = document.getElementById('btn-save-post-edit');
      if (saveBtn) saveBtn.onclick = () => this.savePostEdit();

      modal.classList.add('active');
    },

    closeEditPost() {
      const modal = document.getElementById('edit-post-modal');
      if (modal) modal.classList.remove('active');
    },

    savePostEdit() {
      if (!this.currentPost) return;

      const caption = document.getElementById('edit-post-caption')?.value || '';
      const likes = parseInt(document.getElementById('edit-post-likes')?.value || 0);
      const dateVal = document.getElementById('edit-post-date')?.value;
      
      this.currentPost.caption = caption;
      this.currentPost.likes = likes;
      if (dateVal) {
        this.currentPost.createdAt = new Date(dateVal).getTime();
      }

      this.closeEditPost();
      
      // Update UI
      if (this.currentPost === window.FeedManager.currentPost) {
        // Re-open/Refresh current open post view
        const idx = window.appState.posts.indexOf(this.currentPost);
        this.openPost(idx);
      }
      
      this.renderGrid();
      window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'post_updated', data: this.currentPost } }));
      Utils.showToast('Publicación actualizada');
    },

    currentReel: null,

    openEditReel(reel) {
      this.currentReel = reel;
      const modal = document.getElementById('edit-post-modal');
      if (!modal) return;

      const title = modal.querySelector('h2');
      if (title) title.textContent = 'Editar Reel';

      const captionInput = document.getElementById('edit-post-caption');
      const likesInput = document.getElementById('edit-post-likes');
      const dateInput = document.getElementById('edit-post-date');

      if (captionInput) captionInput.value = reel.caption || '';
      if (likesInput) likesInput.value = reel.likes || 0;
      
      if (dateInput) {
        const date = new Date(reel.createdAt || Date.now());
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        const hh = String(date.getHours()).padStart(2, '0');
        const min = String(date.getMinutes()).padStart(2, '0');
        dateInput.value = `${yyyy}-${mm}-${dd}T${hh}:${min}`;
      }

      const closeBtn = document.getElementById('btn-close-edit-post');
      if (closeBtn) closeBtn.onclick = () => this.closeEditPost();

      const saveBtn = document.getElementById('btn-save-post-edit');
      if (saveBtn) saveBtn.onclick = () => this.saveReelEdit();

      modal.classList.add('active');
    },

    saveReelEdit() {
      if (!this.currentReel) return;

      const caption = document.getElementById('edit-post-caption')?.value || '';
      const likes = parseInt(document.getElementById('edit-post-likes')?.value || 0);
      const dateVal = document.getElementById('edit-post-date')?.value;
      
      this.currentReel.caption = caption;
      this.currentReel.likes = likes;
      if (dateVal) {
        this.currentReel.createdAt = new Date(dateVal).getTime();
      }

      this.closeEditPost();
      
      // Update Detail UI
      this.openReel(window.appState.reels.indexOf(this.currentReel));
      
      this.renderReelsGrid();
      window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'reel_updated', data: this.currentReel } }));
      Utils.showToast('Reel actualizado');
    },
    /* ── Bottom Sheet Methods ── */
    openCommentsSheet(post) {
      const sheet = document.getElementById('comments-bottom-sheet');
      if (!sheet) return;

      const profile = window.appState.profile;
      const avatarSrc = profile.avatarUrl || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23ccc"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>';
      
      const sheetAvatar = document.getElementById('sheet-comment-avatar');
      if (sheetAvatar) sheetAvatar.src = avatarSrc;

      const list = document.getElementById('bottom-sheet-comments-list');
      if (list) {
        // En un simulador real, aquí cargaríamos los comentarios del post
        // Por ahora mostramos un estado vacío o simulado
        list.innerHTML = `
          <div style="text-align:center; padding: 40px 0; color: var(--ig-text-secondary);">
            <p style="font-weight: 600; margin-bottom: 8px;">Aún no hay comentarios</p>
            <p style="font-size: 13px;">Comienza la conversación.</p>
          </div>
        `;
      }

      sheet.classList.add('active');
      
      // Bind close
      const backdrop = sheet.querySelector('.bottom-sheet__backdrop');
      const handle = sheet.querySelector('.bottom-sheet__handle');
      
      const close = () => {
        sheet.classList.remove('active');
        backdrop.removeEventListener('click', close);
        handle.removeEventListener('click', close);
      };

      backdrop.addEventListener('click', close);
      handle.addEventListener('click', close);
    },
  };

  window.FeedManager = FeedManager;
})();
