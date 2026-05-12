/* ============================================
   SIMULADOR INSTAGRAM — STORIES
   ============================================ */

(function () {
  'use strict';

  const StoriesManager = {
    currentGroupIndex: 0,
    currentStoryIndex: 0,
    timer: null,
    STORY_DURATION: 5000,
    isPaused: false,
    pressTimer: null,

    renderTray() {
      const tray = document.getElementById('stories-tray');
      if (!tray) return;

      tray.innerHTML = '';

      // "Tu historia" add button
      const addItem = document.createElement('div');
      addItem.className = 'story-item';
      addItem.innerHTML = `
        <div class="story-item__ring" style="background: transparent; position: relative;">
          <div class="story-item__ring-inner" style="background: transparent;">
            <img class="story-item__avatar" 
              src="${window.appState.profile.avatarUrl || ''}" 
              alt="Tu historia"
              style="display: ${window.appState.profile.avatarUrl ? 'block' : 'none'};"
              id="story-tray-avatar">
            <div id="story-tray-avatar-placeholder" style="
              width: var(--ig-avatar-story); height: var(--ig-avatar-story);
              border-radius: 50%; background: var(--ig-bg-elevated);
              display: ${window.appState.profile.avatarUrl ? 'none' : 'flex'};
              align-items: center; justify-content: center;">
              ${Icons.profile}
            </div>
          </div>
          <div class="story-item__add">${Icons.plus}</div>
        </div>
        <span class="story-item__name">Tu historia</span>`;
      addItem.addEventListener('click', () => window.UploadManager?.open('story'));
      tray.appendChild(addItem);

      // Story groups
      const groups = window.appState.stories;
      groups.forEach((group, gIdx) => {
        const item = document.createElement('div');
        item.className = `story-item${group.seen ? ' story-item--seen' : ''}`;
        item.innerHTML = `
          <div class="story-item__ring">
            <div class="story-item__ring-inner">
              <img class="story-item__avatar" src="${group.avatarUrl || ''}" alt="${group.username}">
            </div>
          </div>
          <span class="story-item__name">${group.username}</span>`;
        item.addEventListener('click', () => this.open(gIdx));
        tray.appendChild(item);
      });
    },

    open(groupIndex) {
      this.currentGroupIndex = groupIndex;
      this.currentStoryIndex = 0;
      this.isPaused = false;

      const viewer = document.getElementById('story-viewer');
      if (!viewer) return;

      viewer.classList.add('active');
      viewer.classList.remove('paused');
      document.body.style.overflow = 'hidden';

      this.renderStory();
      this.bindViewerEvents(viewer);
    },

    renderStory() {
      const group = window.appState.stories[this.currentGroupIndex];
      if (!group) { this.close(); return; }

      const story = group.items[this.currentStoryIndex];
      if (!story) {
        // Next group
        if (this.currentGroupIndex < window.appState.stories.length - 1) {
          this.currentGroupIndex++;
          this.currentStoryIndex = 0;
          this.renderStory();
        } else {
          this.close();
        }
        return;
      }

      // Progress bars
      const progressContainer = document.getElementById('story-progress');
      if (progressContainer) {
        progressContainer.innerHTML = '';
        group.items.forEach((_, i) => {
          const bar = document.createElement('div');
          bar.className = 'story-viewer__progress-bar';
          const fill = document.createElement('div');
          fill.className = 'story-viewer__progress-fill';
          if (i < this.currentStoryIndex) fill.classList.add('complete');
          bar.appendChild(fill);
          progressContainer.appendChild(bar);
        });
      }

      // User info
      const avatarEl = document.getElementById('story-viewer-avatar');
      const usernameEl = document.getElementById('story-viewer-username');
      const timeEl = document.getElementById('story-viewer-time');
      if (avatarEl) avatarEl.src = group.avatarUrl || '';
      if (usernameEl) usernameEl.textContent = group.username;
      if (timeEl) timeEl.textContent = Utils.timeAgo(story.createdAt || Date.now());

      // Media
      const mediaContainer = document.getElementById('story-viewer-media');
      if (mediaContainer) {
        mediaContainer.innerHTML = '';
        if (story.type === 'video') {
          const video = document.createElement('video');
          video.src = story.url;
          video.className = 'story-viewer__media story-viewer__media--cover';
          video.playsInline = true;
          video.muted = false;
          video.autoplay = true;
          video.addEventListener('ended', () => this.next());
          video.addEventListener('loadedmetadata', () => {
            this.startTimer(video.duration * 1000);
          });
          mediaContainer.appendChild(video);
        } else {
          const img = document.createElement('img');
          img.src = story.url;
          img.className = 'story-viewer__media story-viewer__media--cover';
          img.alt = '';
          mediaContainer.appendChild(img);
          this.startTimer(this.STORY_DURATION);
        }
      }
    },

    startTimer(duration) {
      clearTimeout(this.timer);

      // Animate current progress bar
      const bars = document.querySelectorAll('.story-viewer__progress-fill');
      const currentBar = bars[this.currentStoryIndex];
      if (currentBar) {
        currentBar.style.animationDuration = `${duration}ms`;
        currentBar.classList.add('animating');
      }

      this.timer = setTimeout(() => {
        if (currentBar) {
          currentBar.classList.remove('animating');
          currentBar.classList.add('complete');
        }
        this.next();
      }, duration);
    },

    next() {
      clearTimeout(this.timer);
      const group = window.appState.stories[this.currentGroupIndex];
      if (!group) { this.close(); return; }

      if (this.currentStoryIndex < group.items.length - 1) {
        this.currentStoryIndex++;
        this.renderStory();
      } else {
        // Mark as seen
        group.seen = true;
        // Next group
        if (this.currentGroupIndex < window.appState.stories.length - 1) {
          this.currentGroupIndex++;
          this.currentStoryIndex = 0;
          this.renderStory();
        } else {
          this.close();
        }
      }
    },

    prev() {
      clearTimeout(this.timer);
      if (this.currentStoryIndex > 0) {
        this.currentStoryIndex--;
        this.renderStory();
      } else if (this.currentGroupIndex > 0) {
        this.currentGroupIndex--;
        const prevGroup = window.appState.stories[this.currentGroupIndex];
        this.currentStoryIndex = prevGroup ? prevGroup.items.length - 1 : 0;
        this.renderStory();
      }
    },

    togglePause(paused) {
      this.isPaused = paused;
      const viewer = document.getElementById('story-viewer');
      if (viewer) viewer.classList.toggle('paused', paused);

      const video = document.querySelector('#story-viewer-media video');
      if (video) {
        if (paused) video.pause();
        else video.play();
      }
    },

    close() {
      clearTimeout(this.timer);
      const viewer = document.getElementById('story-viewer');
      if (viewer) viewer.classList.remove('active');
      document.body.style.overflow = '';
      this.renderTray();

      const video = document.querySelector('#story-viewer-media video');
      if (video) video.pause();
    },

    bindViewerEvents(viewer) {
      const touchLeft = viewer.querySelector('.story-viewer__touch-left');
      const touchRight = viewer.querySelector('.story-viewer__touch-right');
      const closeBtn = viewer.querySelector('.story-viewer__close');

      if (touchLeft) {
        touchLeft.onmousedown = touchLeft.ontouchstart = () => {
          this.pressTimer = setTimeout(() => this.togglePause(true), 200);
        };
        touchLeft.onmouseup = touchLeft.ontouchend = () => {
          clearTimeout(this.pressTimer);
          if (this.isPaused) { this.togglePause(false); return; }
          this.prev();
        };
      }

      if (touchRight) {
        touchRight.onmousedown = touchRight.ontouchstart = () => {
          this.pressTimer = setTimeout(() => this.togglePause(true), 200);
        };
        touchRight.onmouseup = touchRight.ontouchend = () => {
          clearTimeout(this.pressTimer);
          if (this.isPaused) { this.togglePause(false); return; }
          this.next();
        };
      }

      if (closeBtn) closeBtn.onclick = () => this.close();
    },
  };

  window.StoriesManager = StoriesManager;
})();
