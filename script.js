(() => {
  'use strict';

  const state = {
    name: '', course: CONFIG.COURSES[0], branch: Object.keys(CONFIG.BRANCHES)[0],
    mode: 'Online', rating: 0, experience: '',
    reviews: [], selectedIndex: 0, editedText: '', copied: false,
  };

  const el = {
    stepForm: document.getElementById('step-form'),
    stepReview: document.getElementById('step-review'),
    name: document.getElementById('f-name'),
    course: document.getElementById('f-course'),
    branch: document.getElementById('f-branch'),
    stars: document.getElementById('f-stars'),
    experience: document.getElementById('f-experience'),
    btnGenerate: document.getElementById('btn-generate'),
    formError: document.getElementById('form-error'),
    reviewMeta: document.getElementById('review-meta'),
    reviewOptions: document.getElementById('review-options'),
    edit: document.getElementById('r-edit'),
    charCount: document.getElementById('char-count'),
    btnCopy: document.getElementById('btn-copy'),
    btnGbp: document.getElementById('btn-gbp'),
    btnTeam: document.getElementById('btn-team'),
    btnBack: document.getElementById('btn-back'),
    hintCopyFirst: document.getElementById('hint-copy-first'),
    hintTeam: document.getElementById('hint-team'),
  };

  CONFIG.COURSES.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    el.course.appendChild(opt);
  });
  Object.keys(CONFIG.BRANCHES).forEach(b => {
    const opt = document.createElement('option');
    opt.value = b; opt.textContent = b;
    el.branch.appendChild(opt);
  });

  el.stars.querySelectorAll('span').forEach(star => {
    star.addEventListener('click', () => {
      state.rating = parseInt(star.dataset.v, 10);
      renderStars();
    });
  });
  function renderStars() {
    el.stars.querySelectorAll('span').forEach(star => {
      star.classList.toggle('active', parseInt(star.dataset.v, 10) <= state.rating);
    });
  }

  el.name.addEventListener('input', e => state.name = e.target.value);
  el.course.addEventListener('change', e => state.course = e.target.value);
  el.branch.addEventListener('change', e => state.branch = e.target.value);
  el.experience.addEventListener('input', e => state.experience = e.target.value);
  document.querySelectorAll('input[name="mode"]').forEach(r => {
    r.addEventListener('change', e => { if (e.target.checked) state.mode = e.target.value; });
  });

  // ---------- Duplicate detection (localStorage) ----------
  const HISTORY_KEY = 'medcity_past_reviews';
  function getPastReviews() {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); }
    catch { return []; }
  }
  function savePastReviews(newOnes, existing) {
    try {
      const updated = [...existing, ...newOnes].slice(-200);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    } catch (e) { console.warn('Could not save review history', e); }
  }
  function normalize(s) { return s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim(); }
  function isTooSimilar(a, b) {
    const wordsA = new Set(normalize(a).split(/\s+/));
    const wordsB = new Set(normalize(b).split(/\s+/));
    const intersection = [...wordsA].filter(w => wordsB.has(w)).length;
    const union = new Set([...wordsA, ...wordsB]).size;
    return union === 0 ? false : (intersection / union) > 0.75;
  }
  function shuffled(arr) { return [...arr].sort(() => Math.random() - 0.5); }

  // ---------- Text helpers ----------
  function cleanExperience(text) {
    let t = text.trim();
    // Ensure it ends with sensible punctuation
    if (!/[.!?]$/.test(t)) t += '.';
    return t;
  }
  function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
  function fillTemplate(template, vars) {
    let result = template.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '');
    // Collapse accidental double spaces/punctuation from empty slots
    result = result.replace(/\s{2,}/g, ' ').replace(/\s([.,!?])/g, '$1').trim();
    return capitalizeFirst(result);
  }

  function generateFromTemplates() {
    const tier = state.rating >= 4 ? 'positive' : 'negative';
    const parts = CONFIG.TEMPLATE_PARTS[tier];
    const phrases = CONFIG.KEYWORD_BANK[state.course] || [];
    const keyword = phrases.length ? phrases[Math.floor(Math.random() * phrases.length)] : `${state.course} in Kerala`;

    const vars = {
      course: state.course,
      branch: state.branch,
      mode: state.mode.toLowerCase(),
      keyword: keyword,
    };

    // Build one review: opener + student's own experience text + optional closer.
    // ~75% of the time a closer is included, for length variety.
    function buildOne(excludeOpener, excludeCloser) {
      let opener, closer;
      do { opener = parts.openers[Math.floor(Math.random() * parts.openers.length)]; }
      while (parts.openers.length > 1 && opener === excludeOpener);

      const includeCloser = Math.random() < 0.75;
      if (includeCloser) {
        do { closer = parts.closers[Math.floor(Math.random() * parts.closers.length)]; }
        while (parts.closers.length > 1 && closer === excludeCloser);
      }

      const openerFilled = fillTemplate(opener, vars);
      const experienceFilled = capitalizeFirst(cleanExperience(state.experience));
      const closerFilled = includeCloser ? fillTemplate(closer, vars) : '';

      return [openerFilled, experienceFilled, closerFilled].filter(Boolean).join(' ').trim();
    }

    const first = buildOne(null, null);
    const second = buildOne(null, null); // independence is enough given the combinatorial space; duplicate-check below catches rare collisions
    return [first, second];
  }

  function generateReviews() {
    if (!state.name || !state.experience || state.rating === 0) {
      el.formError.textContent = 'Please fill in all fields, including a star rating.';
      el.formError.hidden = false;
      return;
    }
    el.formError.hidden = true;

    const pastReviews = getPastReviews();
    let reviews = [];
    let attempt = 0;
    const maxAttempts = 5;

    while (attempt < maxAttempts) {
      const candidates = generateFromTemplates();
      const hasDuplicate = candidates.some(c => pastReviews.some(p => isTooSimilar(c, p)));
      const duplicateWithinPair = isTooSimilar(candidates[0], candidates[1]);

      if (!hasDuplicate && !duplicateWithinPair) { reviews = candidates; break; }
      attempt++;
      if (attempt === maxAttempts) reviews = candidates;
    }

    state.reviews = reviews;
    state.selectedIndex = 0;
    state.editedText = reviews[0];
    state.copied = false;
    savePastReviews(reviews, pastReviews);
    renderReviewStep();
    showStep('review');
  }

  function renderReviewStep() {
    el.reviewMeta.textContent = `${'★'.repeat(state.rating)} · ${state.course} · ${state.branch}`;

    el.reviewOptions.innerHTML = '';
    state.reviews.forEach((review, idx) => {
      const btn = document.createElement('button');
      btn.className = 'review-option' + (idx === state.selectedIndex ? ' selected' : '');
      btn.textContent = review;
      btn.addEventListener('click', () => {
        state.selectedIndex = idx;
        state.editedText = review;
        state.copied = false;
        renderReviewStep();
      });
      el.reviewOptions.appendChild(btn);
    });

    el.edit.value = state.editedText;
    el.charCount.textContent = state.editedText.length;

    const isGoodRating = state.rating >= 4;
    el.btnGbp.hidden = !(isGoodRating && state.copied);
    el.btnTeam.hidden = isGoodRating;
    el.hintCopyFirst.hidden = !(isGoodRating && !state.copied);
    el.hintTeam.hidden = isGoodRating;
    el.btnCopy.textContent = state.copied ? '✓ Copied!' : '📋 Copy Review';
  }

  el.edit.addEventListener('input', e => {
    state.editedText = e.target.value;
    state.copied = false;
    el.charCount.textContent = state.editedText.length;
    renderReviewStep();
  });

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return true; }
      catch (err) { console.warn('Clipboard API failed, falling back:', err); }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    } catch (err) {
      console.error('Copy fallback failed:', err);
      return false;
    }
  }

  function logSubmission() {
    if (!CONFIG.LOG_ENDPOINT) return; // no backend configured — skip silently
    fetch(CONFIG.LOG_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: state.name, course: state.course, branch: state.branch,
        mode: state.mode, rating: state.rating, reviewText: state.editedText,
      }),
    }).catch(err => console.warn('Logging failed (non-blocking):', err));
  }

  el.btnCopy.addEventListener('click', async () => {
    const success = await copyText(state.editedText);
    if (success) {
      state.copied = true;
      logSubmission();
      renderReviewStep();
    } else {
      alert('Could not copy automatically. Please select and copy the text manually from the box above.');
    }
  });

  el.btnGbp.addEventListener('click', () => {
    const link = CONFIG.BRANCHES[state.branch];
    if (link) window.open(link, '_blank');
  });

  el.btnTeam.addEventListener('click', () => {
    logSubmission();
    const body = `Student: ${state.name}%0ACourse: ${state.course}%0ABranch: ${state.branch}%0ARating: ${state.rating}/5%0A%0AReview:%0A${encodeURIComponent(state.editedText)}`;
    window.location.href = `mailto:${CONFIG.TEAM_EMAIL}?subject=${encodeURIComponent('Review - ' + state.name + ' (' + state.course + ')')}&body=${body}`;
  });

  el.btnBack.addEventListener('click', () => showStep('form'));
  el.btnGenerate.addEventListener('click', generateReviews);

  function showStep(step) {
    el.stepForm.hidden = step !== 'form';
    el.stepReview.hidden = step !== 'review';
  }

  renderStars();
})();
