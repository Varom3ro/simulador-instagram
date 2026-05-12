/* ============================================
   SIMULADOR INSTAGRAM — PROFILE
   ============================================ */

(function () {
  'use strict';

  const ProfileManager = {
    render() {
      this.updateDisplay();
      this.bindEvents();
    },

    updateDisplay() {
      const p = window.appState.profile;

      // Username
      const usernameEl = document.getElementById('profile-username');
      if (usernameEl) usernameEl.textContent = p.username;

      // Verified badge
      const verifiedEl = document.getElementById('profile-verified');
      if (verifiedEl) verifiedEl.style.display = p.isVerified ? 'inline' : 'none';

      // Avatar
      const avatarImg = document.getElementById('profile-avatar-img');
      const avatarPlaceholder = document.getElementById('profile-avatar-placeholder');
      if (p.avatarUrl) {
        if (avatarImg) { avatarImg.src = p.avatarUrl; avatarImg.style.display = 'block'; }
        if (avatarPlaceholder) avatarPlaceholder.style.display = 'none';
      } else {
        if (avatarImg) avatarImg.style.display = 'none';
        if (avatarPlaceholder) avatarPlaceholder.style.display = 'flex';
      }

      // Story ring
      const ring = document.querySelector('.profile-avatar__ring');
      if (ring) ring.classList.toggle('profile-avatar__ring--inactive', !p.hasStory);

      // Display name
      const nameEl = document.getElementById('profile-display-name');
      if (nameEl) nameEl.textContent = p.displayName;

      // Category
      const catEl = document.getElementById('profile-category');
      if (catEl) catEl.textContent = p.category;

      // Bio
      const bioEl = document.getElementById('profile-bio-text');
      if (bioEl) bioEl.textContent = p.bio;

      // Website
      const webEl = document.getElementById('profile-website');
      if (webEl) {
        webEl.textContent = p.website;
        webEl.style.display = p.website ? 'block' : 'none';
      }

      // Stats
      window.App?.updateProfileStats();

      // Visitor Mode UI Adjustments
      const isVisitor = window.appState.isVisitorMode;
      const actionsContainer = document.querySelector('.profile-actions');
      const usernameBar = document.querySelector('.profile-username-bar');

      if (actionsContainer) {
        if (isVisitor) {
          actionsContainer.innerHTML = `
            <button class="profile-btn profile-btn--primary" style="flex:1; background: var(--ig-blue);">Seguir</button>
            <button class="profile-btn profile-btn--secondary" style="flex:1;">Mensaje</button>
            <button class="profile-btn profile-btn--secondary" style="flex:1;">Contacto</button>
            <button class="profile-btn profile-btn--secondary" style="padding: 8px;"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M19 13v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6m14-5l-7 7-7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          `;
        } else {
          actionsContainer.innerHTML = `
            <button class="profile-btn profile-btn--primary" id="btn-edit-profile">Editar perfil</button>
            <button class="profile-btn profile-btn--primary" onclick="window.UploadManager?.open()">Agregar contenido</button>
          `;
          this.bindEvents(); // Re-bind edit button
        }
      }

      if (usernameBar) {
        let backBtn = usernameBar.querySelector('.profile-back-btn');
        if (isVisitor && !backBtn) {
          const btn = document.createElement('button');
          btn.className = 'profile-back-btn';
          btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><line x1="19" y1="12" x2="5" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><polyline points="12 19 5 12 12 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
          btn.style.marginRight = '12px';
          btn.onclick = () => window.App.navigate('feed');
          usernameBar.prepend(btn);
        } else if (!isVisitor && backBtn) {
          backBtn.remove();
        }
      }
    },

    bindEvents() {
      // Edit profile button
      const editBtn = document.getElementById('btn-edit-profile');
      if (editBtn) {
        editBtn.addEventListener('click', () => this.openEditModal());
      }

      // Profile tabs
      document.querySelectorAll('.profile-tab').forEach(tab => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          const target = tab.dataset.tab;
          document.querySelectorAll('.profile-tab-content').forEach(c => {
            c.style.display = c.id === `tab-${target}` ? 'block' : 'none';
          });
        });
      });
    },

    openEditModal() {
      const modal = document.getElementById('profile-edit-modal');
      if (!modal) return;

      const p = window.appState.profile;
      const fields = {
        'edit-username': p.username,
        'edit-display-name': p.displayName,
        'edit-bio': p.bio,
        'edit-category': p.category,
        'edit-website': p.website,
        'edit-followers': p.followersCount,
        'edit-following': p.followingCount,
      };

      Object.entries(fields).forEach(([id, val]) => {
        const input = document.getElementById(id);
        if (input) input.value = val;
      });

      // Avatar preview
      const editAvatarImg = document.getElementById('edit-avatar-preview');
      if (editAvatarImg) {
        editAvatarImg.src = p.avatarUrl || '';
        editAvatarImg.style.display = p.avatarUrl ? 'block' : 'none';
      }

      // Verified checkbox
      const verifiedCheck = document.getElementById('edit-verified');
      if (verifiedCheck) verifiedCheck.checked = p.isVerified;

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';

      // Bind save
      const saveBtn = document.getElementById('btn-save-profile');
      const closeBtnEdit = document.getElementById('btn-close-edit');
      
      const handleSave = () => {
        this.saveProfile();
        modal.classList.remove('active');
        document.body.style.overflow = '';
        saveBtn.removeEventListener('click', handleSave);
      };

      const handleClose = () => {
        modal.classList.remove('active');
        document.body.style.overflow = '';
        closeBtnEdit.removeEventListener('click', handleClose);
      };

      saveBtn.addEventListener('click', handleSave);
      closeBtnEdit.addEventListener('click', handleClose);

      // Avatar change
      const changeAvatarBtn = document.getElementById('btn-change-avatar');
      const avatarInput = document.getElementById('input-avatar');
      if (changeAvatarBtn && avatarInput) {
        changeAvatarBtn.onclick = () => avatarInput.click();
        avatarInput.onchange = async (e) => {
          const file = e.target.files[0];
          if (file) {
            Utils.showToast('Subiendo avatar...');
            let url = Utils.createObjectURL(file);
            
            if (window.SupabaseService?.isReady()) {
              const remoteUrl = await window.SupabaseService.uploadFile(file);
              if (remoteUrl) url = remoteUrl;
            }

            window.appState.profile.avatarUrl = url;
            const preview = document.getElementById('edit-avatar-preview');
            if (preview) { preview.src = url; preview.style.display = 'block'; }
            Utils.showToast('Avatar listo');
          }
        };
      }
    },

    saveProfile() {
      const p = window.appState.profile;
      p.username = document.getElementById('edit-username')?.value || p.username;
      p.displayName = document.getElementById('edit-display-name')?.value || p.displayName;
      p.bio = document.getElementById('edit-bio')?.value || p.bio;
      p.category = document.getElementById('edit-category')?.value || p.category;
      p.website = document.getElementById('edit-website')?.value || p.website;
      p.followersCount = parseInt(document.getElementById('edit-followers')?.value) || p.followersCount;
      p.followingCount = parseInt(document.getElementById('edit-following')?.value) || p.followingCount;
      p.isVerified = document.getElementById('edit-verified')?.checked || false;

      this.updateDisplay();
      window.App?.updateNavAvatar();
      window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'profile', data: window.appState } }));
      Utils.showToast('Perfil actualizado');
    },
  };

  window.ProfileManager = ProfileManager;
})();
