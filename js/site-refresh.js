(function () {
  'use strict';

  document.documentElement.classList.add('js');

  // Reveal sections and cards only as they enter the viewport.
  var revealTargets = document.querySelectorAll(
    '#about, #services, .fact, .video, #projects .section-header, .work-card, #partners, #clients, #FQA, .footer'
  );
  revealTargets.forEach(function (element) {
    element.classList.add('reveal');
  });

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries, instance) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          instance.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach(function (element) { observer.observe(element); });
  } else {
    revealTargets.forEach(function (element) { element.classList.add('is-visible'); });
  }

  // Portfolio category filtering with a four-card preview and progressive expansion.
  var filterButtons = document.querySelectorAll('.project-filter[data-filter]');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.work-card[data-category]'));
  var moreButton = document.getElementById('projectMoreButton');
  var activeFilter = 'all';
  var galleryExpanded = false;
  var previewCount = 4;
  var isArabic = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;

  function updateGallery() {
    var matchingCards = cards.filter(function (card) {
      return activeFilter === 'all' || card.getAttribute('data-category') === activeFilter;
    });

    cards.forEach(function (card) {
      var matchIndex = matchingCards.indexOf(card);
      var visible = matchIndex !== -1 && (galleryExpanded || matchIndex < previewCount);
      card.hidden = !visible;
      if (visible) {
        card.classList.add('is-visible');
        // Images use native lazy loading, so newly revealed cards fetch as
        // they approach the viewport instead of downloading the whole gallery at once.
        card.querySelectorAll('img').forEach(function (img) {
          if (!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');
        });
      }
    });

    if (moreButton) {
      moreButton.hidden = matchingCards.length <= previewCount;
      moreButton.textContent = galleryExpanded
        ? (isArabic ? 'عرض أقل' : 'Show Less')
        : (isArabic ? 'عرض الكل' : 'View All');
      moreButton.setAttribute('aria-expanded', galleryExpanded ? 'true' : 'false');
      moreButton.setAttribute('aria-label', galleryExpanded
        ? (isArabic ? 'عرض عدد أقل من الأعمال' : 'Show fewer portfolio items')
        : (isArabic ? 'عرض جميع الأعمال' : 'Show all portfolio items'));
    }
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      activeFilter = button.getAttribute('data-filter') || 'all';
      galleryExpanded = false;
      filterButtons.forEach(function (item) {
        item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
      });
      updateGallery();
    });
  });

  if (moreButton) {
    moreButton.addEventListener('click', function () {
      galleryExpanded = !galleryExpanded;
      updateGallery();
    });
  }

  updateGallery();

  // Accessible image lightbox.
  var overlay = document.getElementById('overlay');
  var largeImage = document.getElementById('largeImage');
  var closeButton = overlay ? overlay.querySelector('.overlay-close') : null;
  var lastFocused = null;

  function closeLightbox() {
    if (!overlay) return;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    if (largeImage) largeImage.removeAttribute('src');
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  window.openImage = function (src) {
    if (!overlay || !largeImage || !src) return;
    lastFocused = document.activeElement;
    largeImage.src = src;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
  };
  window.closeImage = closeLightbox;

  document.addEventListener('click', function (event) {
    var imageButton = event.target.closest('[data-image]');
    if (imageButton && overlay && largeImage) {
      lastFocused = imageButton;
      largeImage.src = imageButton.getAttribute('data-image');
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      if (closeButton) closeButton.focus();
      return;
    }
    if (event.target === overlay || event.target === closeButton) closeLightbox();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeLightbox();
  });

  // Keep video playback user-controlled and release the file when the modal closes.
  if (window.jQuery) {
    var $videoModal = window.jQuery('#videoModal');
    var videoPlayer = document.getElementById('videoPlayer');
    var videoSource = document.getElementById('videoSource');
    if ($videoModal.length && videoPlayer && videoSource) {
      $videoModal.on('show.bs.modal', function (event) {
        var trigger = event.relatedTarget;
        var src = trigger && trigger.getAttribute('data-src');
        if (!src) return;
        videoPlayer.pause();
        videoSource.setAttribute('src', src);
        videoPlayer.load();
      });
      $videoModal.on('hidden.bs.modal', function () {
        videoPlayer.pause();
        videoSource.removeAttribute('src');
        videoPlayer.load();
      });
    }
  }
})();
