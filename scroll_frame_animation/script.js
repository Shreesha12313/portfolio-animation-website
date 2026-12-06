(() => {
  const total = window.FRAME_COUNT;
  const image = document.getElementById('sequenceFrame');
  const bar = document.getElementById('progressBar');
  const counter = document.getElementById('frameCounter');
  const section = document.querySelector('.sequence');
  let current = -1;
  const cache = new Array(total);
  let ticking = false;

  // Preload frames in the background for smoother scrubbing.
  for (let i = 0; i < total; i++) {
    const preload = new Image();
    preload.src = `frames/frame_${String(i).padStart(4, '0')}.jpg`;
    cache[i] = preload;
  }

  function render() {
    const rect = section.getBoundingClientRect();
    const scrollable = section.offsetHeight - window.innerHeight;
    const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
    const index = Math.min(total - 1, Math.round(progress * (total - 1)));

    if (index !== current) {
      current = index;
      const nextSrc = `frames/frame_${String(index).padStart(4, '0')}.jpg`;
      if (cache[index] && cache[index].complete) image.src = cache[index].src;
      else image.src = nextSrc;
      counter.textContent = `${index + 1} / ${total}`;
    }
    bar.style.width = `${progress * 100}%`;
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(render);
      ticking = true;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', render);
  render();
})();
