(() => {
  const total = Math.max(1, Number(window.FRAME_COUNT) || 190);
  const image = document.getElementById('sequenceFrame');
  const bar = document.getElementById('progressBar');
  const counter = document.getElementById('frameCounter');

  if (!image || !bar || !counter) return;

  image.decoding = 'sync';

  const frameSrc = (i) => `frames/frame_${String(i).padStart(4, '0')}.jpg`;
  const readySrc = new Array(total);
  const decodedCache = new Array(total);
  const state = new Uint8Array(total); // 0 = queued, 1 = loading, 2 = ready

  readySrc[0] = image.getAttribute('src') || frameSrc(0);
  state[0] = 2;

  const DAMPING = 14;
  const EPSILON = 0.00015;
  const CONCURRENCY = 6;
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function computeTargetProgress() {
    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.scrollY / scrollable));
  }

  let targetProgress = computeTargetProgress();
  let smoothProgress = targetProgress;
  let desiredIndex = Math.round(smoothProgress * (total - 1));
  let displayedIndex = 0;
  let displayedCounter = -1;
  let rafId = 0;
  let lastTime = 0;

  function findBestReadyIndex(target) {
    if (readySrc[target]) return target;

    const currentDist = displayedIndex >= 0 && readySrc[displayedIndex]
      ? Math.abs(displayedIndex - target)
      : total + 1;

    for (let d = 1; d < currentDist; d++) {
      const right = target + d;
      if (right < total && readySrc[right]) return right;
      const left = target - d;
      if (left >= 0 && readySrc[left]) return left;
    }
    return displayedIndex;
  }

  function renderFrame(progress) {
    const clamped = Math.min(1, Math.max(0, progress));
    const targetIndex = Math.min(total - 1, Math.max(0, Math.round(clamped * (total - 1))));
    desiredIndex = targetIndex;

    const bestIndex = findBestReadyIndex(targetIndex);
    if (bestIndex >= 0 && bestIndex !== displayedIndex && readySrc[bestIndex]) {
      displayedIndex = bestIndex;
      image.src = readySrc[bestIndex];
    }

    if (targetIndex !== displayedCounter) {
      displayedCounter = targetIndex;
      counter.textContent = `${targetIndex + 1} / ${total}`;
    }

    bar.style.transform = `scaleX(${clamped})`;
  }

  function tick(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (reducedMotionQuery && reducedMotionQuery.matches) {
      smoothProgress = targetProgress;
    } else {
      const factor = 1 - Math.exp(-DAMPING * dt);
      smoothProgress += (targetProgress - smoothProgress) * factor;
      if (Math.abs(targetProgress - smoothProgress) < EPSILON) {
        smoothProgress = targetProgress;
      }
    }

    renderFrame(smoothProgress);

    if (smoothProgress !== targetProgress) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
      lastTime = 0;
    }
  }

  function scheduleTick() {
    if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onScroll() {
    targetProgress = computeTargetProgress();
    scheduleTick();
  }

  function onResize() {
    targetProgress = computeTargetProgress();
    smoothProgress = targetProgress;
    renderFrame(smoothProgress);
  }

  // Build coarse-to-fine preload order so scrubbing has keyframes immediately.
  const queue = [];
  const queued = new Uint8Array(total);
  queued[0] = 1;

  for (const step of [16, 8, 4, 2, 1]) {
    for (let i = 0; i < total; i += step) {
      if (!queued[i]) {
        queued[i] = 1;
        queue.push(i);
      }
    }
  }
  if (!queued[total - 1]) {
    queued[total - 1] = 1;
    queue.unshift(total - 1);
  }

  let queueCursor = 0;

  function takeNextIndex() {
    // Prioritize frames near the current scroll position first.
    for (let offset = 0; offset <= 12; offset++) {
      const forward = desiredIndex + offset;
      if (forward < total && state[forward] === 0) {
        state[forward] = 1;
        return forward;
      }
      if (offset > 0 && offset <= 4) {
        const backward = desiredIndex - offset;
        if (backward >= 0 && state[backward] === 0) {
          state[backward] = 1;
          return backward;
        }
      }
    }

    while (queueCursor < queue.length) {
      const idx = queue[queueCursor++];
      if (state[idx] === 0) {
        state[idx] = 1;
        return idx;
      }
    }
    return -1;
  }

  async function loadFrame(index) {
    const url = frameSrc(index);
    try {
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) throw new Error(response.statusText);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.decoding = 'async';
      img.src = objectUrl;
      if (img.decode) await img.decode();
      decodedCache[index] = img;
      readySrc[index] = objectUrl;
    } catch (_) {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      const loaded = await new Promise((resolve) => {
        if (img.complete) return resolve(img.naturalWidth > 0);
        img.onload = () => resolve(img.naturalWidth > 0);
        img.onerror = () => resolve(false);
      });
      if (!loaded) {
        state[index] = 3;
        return;
      }
      if (img.decode) {
        try { await img.decode(); } catch (_) {}
      }
      decodedCache[index] = img;
      readySrc[index] = url;
    }

    state[index] = 2;

    if (
      index === desiredIndex ||
      Math.abs(index - desiredIndex) < Math.abs(displayedIndex - desiredIndex)
    ) {
      renderFrame(smoothProgress);
    }
  }

  async function runWorker() {
    while (true) {
      const next = takeNextIndex();
      if (next === -1) return;
      await loadFrame(next);
    }
  }

  // Upgrade frame 0 into the decoded objectURL cache too.
  loadFrame(0);
  for (let w = 0; w < CONCURRENCY; w++) {
    runWorker();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  renderFrame(smoothProgress);

  // Enquiry form validation & confirmation
  const enquiryForm = document.getElementById('enquiryForm');
  const enquiryStatus = document.getElementById('enquiryStatus');
  if (enquiryForm && enquiryStatus) {
    const nameInput = document.getElementById('enquiryName');
    const emailInput = document.getElementById('enquiryEmail');
    const messageInput = document.getElementById('enquiryMessage');
    const requiredFields = [nameInput, emailInput, messageInput].filter(Boolean);

    requiredFields.forEach((el) => {
      el.addEventListener('input', () => {
        el.classList.remove('is-invalid');
        if (enquiryStatus.classList.contains('is-error')) {
          enquiryStatus.textContent = '';
          enquiryStatus.className = 'form-status';
        }
      });
    });

    enquiryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let firstInvalid = null;

      requiredFields.forEach((el) => el.classList.remove('is-invalid'));

      const name = nameInput ? nameInput.value.trim() : '';
      const email = emailInput ? emailInput.value.trim() : '';
      const message = messageInput ? messageInput.value.trim() : '';
      const budgetEl = document.getElementById('enquiryBudget');
      const budget = budgetEl ? budgetEl.value : '';
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name && nameInput) {
        nameInput.classList.add('is-invalid');
        firstInvalid = firstInvalid || nameInput;
      }
      if (!emailValid && emailInput) {
        emailInput.classList.add('is-invalid');
        firstInvalid = firstInvalid || emailInput;
      }
      if (!message && messageInput) {
        messageInput.classList.add('is-invalid');
        firstInvalid = firstInvalid || messageInput;
      }

      if (firstInvalid) {
        enquiryStatus.textContent = 'Please fill in your name, a valid email, and project details.';
        enquiryStatus.className = 'form-status is-error';
        firstInvalid.focus();
        return;
      }

      const selectedServices = Array.from(
        enquiryForm.querySelectorAll('input[name="service"]:checked')
      ).map((input) => input.value);
      const serviceSummary = selectedServices.length
        ? ` (${selectedServices.join(', ')})`
        : '';

      const endpoint = (window.ENQUIRY_ENDPOINT || '').trim();
      if (!endpoint) {
        enquiryStatus.textContent = `Thanks, ${name}! Your enquiry${serviceSummary} is ready — add your Apps Script URL to send live.`;
        enquiryStatus.className = 'form-status is-success';
        enquiryForm.reset();
        return;
      }

      const submitBtn = enquiryForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      enquiryStatus.textContent = 'Sending enquiry...';
      enquiryStatus.className = 'form-status';

      try {
        // Use text/plain so Google Apps Script receives JSON without a CORS preflight.
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            name,
            email,
            services: selectedServices,
            budget,
            message
          })
        });
        const data = await response.json().catch(() => ({ ok: response.ok }));
        if (!response.ok || data.ok === false) {
          throw new Error(data.error || 'Submission failed');
        }
        enquiryStatus.textContent = `Thanks, ${name}! Your enquiry${serviceSummary} was sent — I'll reply within 24 hours.`;
        enquiryStatus.className = 'form-status is-success';
        enquiryForm.reset();
      } catch (err) {
        enquiryStatus.textContent = 'Apps Script blocked access (403). Set Deploy → Who has access to "Anyone".';
        enquiryStatus.className = 'form-status is-error';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
})();
