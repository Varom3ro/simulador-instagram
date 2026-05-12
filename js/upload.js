/* ============================================
   SIMULADOR INSTAGRAM — UPLOAD MANAGER
   ============================================ */

(function () {
  'use strict';

  const UploadManager = {
    selectedFiles: [],
    thumbnailFile: null,
    contentType: 'post', // post | story | reel

    open(forceType) {
      const modal = document.getElementById('upload-modal');
      if (!modal) return;

      this.selectedFiles = [];
      this.contentType = forceType || 'post';
      this.updateTypeButtons();
      this.clearPreview();

      // Caption
      const caption = document.getElementById('upload-caption');
      if (caption) caption.value = '';

      // Submit state
      const submit = document.getElementById('upload-submit');
      if (submit) submit.disabled = true;

      modal.classList.add('active');
      document.body.style.overflow = 'hidden';

      this.bindEvents();
    },

    close() {
      const modal = document.getElementById('upload-modal');
      if (modal) modal.classList.remove('active');
      document.body.style.overflow = '';
      // Revoke preview URLs
      this.selectedFiles.forEach(f => Utils.revokeObjectURL(f._previewUrl));
      this.selectedFiles = [];
      if (this.thumbnailFile) {
        Utils.revokeObjectURL(this.thumbnailFile._previewUrl);
        this.thumbnailFile = null;
      }
    },

    bindEvents() {
      // Close
      const closeBtn = document.getElementById('btn-close-upload');
      if (closeBtn) closeBtn.onclick = () => this.close();

      // Type buttons
      document.querySelectorAll('.upload-type-btn').forEach(btn => {
        btn.onclick = () => {
          this.contentType = btn.dataset.type;
          this.updateTypeButtons();
          if (this.contentType !== 'post') {
            // Story/Reel: solo 1 archivo
            if (this.selectedFiles.length > 1) {
              this.selectedFiles = [this.selectedFiles[0]];
              this.renderPreviews();
            }
          }
        };
      });

      // File input
      const fileInput = document.getElementById('upload-file-input');
      const dropzone = document.getElementById('upload-dropzone');
      const selectBtn = document.getElementById('upload-select-btn');

      if (selectBtn && fileInput) {
        selectBtn.onclick = () => fileInput.click();
      }

      if (dropzone && fileInput) {
        dropzone.onclick = () => fileInput.click();

        dropzone.addEventListener('dragover', (e) => {
          e.preventDefault();
          dropzone.classList.add('drag-over');
        });

        dropzone.addEventListener('dragleave', () => {
          dropzone.classList.remove('drag-over');
        });

        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.classList.remove('drag-over');
          this.handleFiles(e.dataTransfer.files);
        });
      }

      if (fileInput) {
        fileInput.onchange = (e) => {
          this.handleFiles(e.target.files);
          fileInput.value = '';
        };
      }

      // Thumbnail logic
      const thumbBtn = document.getElementById('btn-upload-thumbnail');
      const thumbInput = document.getElementById('input-upload-thumbnail');
      if (thumbBtn && thumbInput) {
        thumbBtn.onclick = () => thumbInput.click();
        thumbInput.onchange = (e) => {
          const file = e.target.files[0];
          if (file) {
            if (this.thumbnailFile) Utils.revokeObjectURL(this.thumbnailFile._previewUrl);
            this.thumbnailFile = file;
            this.thumbnailFile._previewUrl = Utils.createObjectURL(file);
            const preview = document.getElementById('upload-thumbnail-preview');
            if (preview) {
              preview.src = this.thumbnailFile._previewUrl;
              preview.style.display = 'block';
            }
          }
        };
      }

      // Submit
      const submitBtn = document.getElementById('upload-submit');
      if (submitBtn) submitBtn.onclick = () => this.submit();
    },

    handleFiles(fileList) {
      const files = Array.from(fileList);
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];

      files.forEach(file => {
        if (!validTypes.includes(file.type)) {
          Utils.showToast(`Formato no soportado: ${file.name}`, 'error');
          return;
        }

        if (this.contentType !== 'post' && this.selectedFiles.length >= 1) {
          Utils.showToast('Solo se permite un archivo para Stories/Reels', 'error');
          return;
        }

        if (this.contentType === 'post' && this.selectedFiles.length >= 10) {
          Utils.showToast('Máximo 10 archivos por carrusel', 'error');
          return;
        }

        file._previewUrl = Utils.createObjectURL(file);
        this.selectedFiles.push(file);
      });

      this.renderPreviews();
      this.updateSubmitState();
    },

    renderPreviews() {
      const grid = document.getElementById('upload-preview-grid');
      const dropzone = document.getElementById('upload-dropzone');
      if (!grid) return;

      grid.innerHTML = '';

      if (this.selectedFiles.length === 0) {
        grid.style.display = 'none';
        if (dropzone) dropzone.style.display = 'flex';
        return;
      }

      grid.style.display = 'grid';
      if (dropzone) dropzone.style.display = 'none';

      this.selectedFiles.forEach((file, i) => {
        const item = document.createElement('div');
        item.className = 'upload-preview-item';

        if (Utils.isVideo(file)) {
          const video = document.createElement('video');
          video.src = file._previewUrl;
          video.muted = true;
          video.playsInline = true;
          video.preload = 'metadata';
          item.appendChild(video);
        } else {
          const img = document.createElement('img');
          img.src = file._previewUrl;
          img.alt = file.name;
          item.appendChild(img);
        }

        // Remove button
        const removeBtn = document.createElement('button');
        removeBtn.className = 'upload-preview-item__remove';
        removeBtn.innerHTML = Icons.close;
        removeBtn.onclick = (e) => {
          e.stopPropagation();
          Utils.revokeObjectURL(file._previewUrl);
          this.selectedFiles.splice(i, 1);
          this.renderPreviews();
          this.updateSubmitState();
        };
        item.appendChild(removeBtn);

        grid.appendChild(item);
      });

      // Add more button (for posts)
      if (this.contentType === 'post' && this.selectedFiles.length < 10) {
        const addMore = document.createElement('div');
        addMore.className = 'upload-preview-item';
        addMore.style.cssText = 'display:flex;align-items:center;justify-content:center;cursor:pointer;border:2px dashed var(--ig-border-light);';
        addMore.innerHTML = `<div style="text-align:center;color:var(--ig-text-tertiary);">${Icons.plus}<br><span style="font-size:12px;">Agregar</span></div>`;
        addMore.onclick = () => document.getElementById('upload-file-input')?.click();
        grid.appendChild(addMore);
      }

      const thumbSection = document.getElementById('upload-thumbnail-section');
      if (thumbSection) {
        const hasVideo = this.selectedFiles.some(f => Utils.isVideo(f));
        thumbSection.style.display = hasVideo ? 'block' : 'none';
      }
    },

    updateTypeButtons() {
      document.querySelectorAll('.upload-type-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === this.contentType);
      });
    },

    updateSubmitState() {
      const submit = document.getElementById('upload-submit');
      if (submit) submit.disabled = this.selectedFiles.length === 0;
    },

    async submit() {
      if (this.selectedFiles.length === 0) return;

      const caption = document.getElementById('upload-caption')?.value || '';
      const now = Date.now();
      
      Utils.showToast('Subiendo archivos a la nube...');

      // 1. Subir archivos a Supabase si está listo
      const uploadedMedia = [];
      for (const file of this.selectedFiles) {
        let url = file._previewUrl;
        if (window.SupabaseService?.isReady()) {
          const remoteUrl = await window.SupabaseService.uploadFile(file);
          if (remoteUrl) url = remoteUrl;
        }
        uploadedMedia.push({
          url: url,
          type: Utils.isVideo(file) ? 'video' : 'image',
          _file: file // Mantener referencia por si acaso
        });
      }

      let uploadedThumbnailUrl = null;
      if (this.thumbnailFile) {
        if (window.SupabaseService?.isReady()) {
           uploadedThumbnailUrl = await window.SupabaseService.uploadFile(this.thumbnailFile);
        }
        if (!uploadedThumbnailUrl) {
           uploadedThumbnailUrl = this.thumbnailFile._previewUrl;
        }
      }

      if (this.contentType === 'post') {
        // Generar miniatura para el primer video si existe y no hay portada manual
        const firstMedia = uploadedMedia[0];
        let thumbnailUrl = null;
        if (firstMedia && firstMedia.type === 'video') {
          thumbnailUrl = uploadedThumbnailUrl || await Utils.getVideoThumbnail(firstMedia.url) || firstMedia.url;
          firstMedia.thumbnail = thumbnailUrl; // Guardar en el objeto de media
        }

        const post = {
          id: Utils.uid(),
          media: uploadedMedia.map(m => ({ 
            url: m.url, 
            type: m.type,
            thumbnail: m.thumbnail || null 
          })),
          caption,
          likes: 0,
          comments: 0,
          createdAt: now,
        };
        window.appState.posts.unshift(post);
        window.FeedManager?.renderGrid();
        Utils.showToast('Post publicado y guardado en la nube');

      } else if (this.contentType === 'story') {
        const media = uploadedMedia[0];
        let myGroup = window.appState.stories.find(g => g.username === window.appState.profile.username);
        if (!myGroup) {
          myGroup = {
            username: window.appState.profile.username,
            avatarUrl: window.appState.profile.avatarUrl,
            seen: false,
            items: [],
          };
          window.appState.stories.unshift(myGroup);
        }
        myGroup.items.push({
          url: media.url,
          type: media.type,
          createdAt: now,
        });
        window.appState.profile.hasStory = true;
        window.StoriesManager?.renderTray();
        window.ProfileManager?.updateDisplay();
        Utils.showToast('Story publicada');

      } else if (this.contentType === 'reel') {
        const media = uploadedMedia[0];
        
        let thumbnailUrl = media.url;
        if (media.type === 'video') {
          if (uploadedThumbnailUrl) {
            thumbnailUrl = uploadedThumbnailUrl;
          } else {
            thumbnailUrl = await Utils.getVideoThumbnail(media.url) || media.url;
          }
        }

        const reel = {
          id: Utils.uid(),
          url: media.url,
          thumbnail: thumbnailUrl,
          type: media.type,
          caption,
          likes: 0,
          comments: 0,
          createdAt: now,
          views: 0,
        };
        window.appState.reels.unshift(reel);
        window.FeedManager?.renderReelsGrid();
        Utils.showToast('Reel publicado y guardado en la nube');
      }

      // Disparar evento de sincronización
      if (this.contentType === 'post') {
        window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'post_added', data: window.appState.posts[0] } }));
      } else if (this.contentType === 'reel') {
        window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'reel_added', data: window.appState.reels[0] } }));
      } else {
        window.dispatchEvent(new CustomEvent('statechange', { detail: { type: 'profile', data: window.appState } }));
      }

      this.selectedFiles = [];
      this.close();
    },

    clearPreview() {
      const grid = document.getElementById('upload-preview-grid');
      if (grid) { grid.innerHTML = ''; grid.style.display = 'none'; }
      const dropzone = document.getElementById('upload-dropzone');
      if (dropzone) dropzone.style.display = 'flex';

      if (this.thumbnailFile) {
        Utils.revokeObjectURL(this.thumbnailFile._previewUrl);
        this.thumbnailFile = null;
      }
      const thumbInput = document.getElementById('input-upload-thumbnail');
      if (thumbInput) thumbInput.value = '';
      const thumbPreview = document.getElementById('upload-thumbnail-preview');
      if (thumbPreview) thumbPreview.style.display = 'none';
      const thumbSection = document.getElementById('upload-thumbnail-section');
      if (thumbSection) thumbSection.style.display = 'none';
    },
  };

  window.UploadManager = UploadManager;
})();
