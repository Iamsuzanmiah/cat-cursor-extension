(() => {
  const DELAY_MS = 5 * 60 * 1000;
  if (window.__fiverrNekoCatKeeperV5) return;
  window.__fiverrNekoCatKeeperV5 = true;

  const CAT_WIDTH = 320; // Big cat size; video keeps its 16:9 aspect ratio.
  const CAT_HEIGHT = 180;

  let pet = null;
  let x = 80, y = 80;
  let vx = 2.0, vy = 1.35;
  let dragging = false;
  let pointerOffsetX = 0, pointerOffsetY = 0;
  let lastFrame = 0;

  function asset(name) {
    return chrome.runtime.getURL(name);
  }

  function place() {
    if (!pet) return;
    pet.style.transform =
      `translate3d(${x}px, ${y}px, 0) scaleX(${vx < 0 ? -1 : 1})`;
  }

  function clampPosition() {
    x = Math.max(0, Math.min(Math.max(0, window.innerWidth - CAT_WIDTH), x));
    y = Math.max(0, Math.min(Math.max(0, window.innerHeight - CAT_HEIGHT), y));
  }

  function buildPet() {
    if (pet || !document.documentElement) return;

    x = Math.max(0, Math.min(window.innerWidth - CAT_WIDTH, window.innerWidth * 0.38));
    y = Math.max(0, Math.min(window.innerHeight - CAT_HEIGHT, window.innerHeight * 0.32));

    pet = document.createElement("div");
    pet.id = "fiverr-neko-cat-keeper";
    pet.innerHTML = `
      <style>
        #fiverr-neko-cat-keeper {
          position: fixed;
          left: 0;
          top: 0;
          width: ${CAT_WIDTH}px;
          height: ${CAT_HEIGHT}px;
          z-index: 2147483647;
          pointer-events: none;
          user-select: none;
          will-change: transform;
          contain: layout style;
        }
        #fiverr-neko-cat-keeper video {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: transparent;
          pointer-events: auto;
          cursor: grab;
          user-select: none;
          -webkit-user-drag: none;
        }
        #fiverr-neko-cat-keeper video:active { cursor: grabbing; }
        #fiverr-neko-cat-keeper .enter { display: block; }
        #fiverr-neko-cat-keeper .walk { display: none; }
        #fiverr-neko-cat-keeper.ready .enter { display: none; }
        #fiverr-neko-cat-keeper.ready .walk { display: block; }
        #fiverr-neko-cat-keeper .hint {
          position: absolute;
          left: 50%;
          top: 100%;
          transform: translateX(-50%);
          margin-top: -5px;
          padding: 5px 9px;
          border-radius: 10px;
          background: rgba(255,255,255,.94);
          color: #333;
          box-shadow: 0 2px 8px rgba(0,0,0,.18);
          font: 11px Arial, sans-serif;
          white-space: nowrap;
          pointer-events: none;
        }
      </style>
      <video class="enter" muted playsinline preload="auto"></video>
      <video class="walk" muted playsinline loop preload="auto"></video>
      <div class="hint">Drag me 🐾</div>
    `;

    const enterVideo = pet.querySelector(".enter");
    const walkVideo = pet.querySelector(".walk");
    enterVideo.src = asset("assets/neko04-enter.webm");
    walkVideo.src = asset("assets/neko1.webm");

    document.documentElement.appendChild(pet);
    clampPosition();
    place();

    const startWalking = () => {
      if (!pet || pet.classList.contains("ready")) return;
      pet.classList.add("ready");
      walkVideo.play().catch(() => {});
    };

    enterVideo.addEventListener("ended", startWalking, { once: true });
    enterVideo.addEventListener("error", startWalking, { once: true });

    // Start the entrance animation. If autoplay is blocked, the walking clip is used.
    enterVideo.play().catch(startWalking);

    // Allow dragging either video while preserving the automatic movement.
    [enterVideo, walkVideo].forEach(video => {
      video.addEventListener("pointerdown", event => {
        dragging = true;
        const rect = pet.getBoundingClientRect();
        pointerOffsetX = event.clientX - rect.left;
        pointerOffsetY = event.clientY - rect.top;
        video.setPointerCapture(event.pointerId);
        event.preventDefault();
      });
      video.addEventListener("pointermove", event => {
        if (!dragging) return;
        x = event.clientX - pointerOffsetX;
        y = event.clientY - pointerOffsetY;
        clampPosition();
        place();
      });
      video.addEventListener("pointerup", () => { dragging = false; });
      video.addEventListener("pointercancel", () => { dragging = false; });
    });

    window.addEventListener("resize", () => {
      clampPosition();
      place();
    });

    lastFrame = performance.now();
    requestAnimationFrame(animate);
  }

  function animate(now) {
    if (!pet) return;
    const dt = Math.min(2, (now - lastFrame) / 16.67 || 1);
    lastFrame = now;

    if (!dragging) {
      const maxX = Math.max(0, window.innerWidth - CAT_WIDTH);
      const maxY = Math.max(0, window.innerHeight - CAT_HEIGHT);

      x += vx * dt;
      y += vy * dt;

      if (x <= 0 || x >= maxX) {
        x = Math.max(0, Math.min(maxX, x));
        vx *= -1;
      }
      if (y <= 0 || y >= maxY) {
        y = Math.max(0, Math.min(maxY, y));
        vy *= -1;
      }

      // Occasionally change direction so the cat explores the whole screen.
      if (Math.random() < 0.006) {
        vx = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.6);
        vy = (Math.random() < 0.5 ? -1 : 1) * (0.8 + Math.random() * 1.3);
      }
      place();
    }

    requestAnimationFrame(animate);
  }

  window.setTimeout(buildPet, DELAY_MS);
})();