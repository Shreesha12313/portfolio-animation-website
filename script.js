/* ==========================================================================
   SHREE AI PORTFOLIO - Interactive & Neural Canvas Controller
   ========================================================================== */

(() => {
  "use strict";

  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /**
   * 1. Animated Orange AI Neural Network Canvas
   * Renders glowing orange nodes, distance-weighted synaptic connections,
   * and subtle drifting digital particles over a clean white background.
   */
  function initNeuralNetwork() {
    const canvas = document.getElementById("neural-bg");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let nodes = [];
    let digitalParticles = [];
    let tick = 0;
    let animationId = null;

    const pointer = { x: null, y: null, radius: 155 };

    function createNodes() {
      const area = width * height;
      const targetCount = Math.max(28, Math.min(72, Math.floor(area / 21000)));
      nodes = Array.from({ length: targetCount }, (_, index) => {
        const isHub = index % 5 === 0;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          radius: isHub ? 3.4 : 1.9 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
          isHub
        };
      });

      const particleCount = Math.max(18, Math.min(44, Math.floor(area / 36000)));
      digitalParticles = Array.from({ length: particleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.15 - Math.random() * 0.25,
        size: 1.4 + Math.random() * 1.6,
        alpha: 0.14 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2
      }));
    }

    function resizeCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      createNodes();
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);
      tick += 0.025;
      const maxDist = width < 768 ? 118 : 155;

      // Subtle ambient digital particles
      for (const particle of digitalParticles) {
        if (!REDUCED_MOTION) {
          particle.x += particle.vx;
          particle.y += particle.vy;

          if (particle.y < -8) particle.y = height + 8;
          if (particle.x < -8) particle.x = width + 8;
          if (particle.x > width + 8) particle.x = -8;
        }

        const shimmer = 0.7 + 0.3 * Math.sin(tick * 1.6 + particle.phase);
        ctx.fillStyle = `rgba(249, 115, 22, ${(particle.alpha * shimmer).toFixed(3)})`;
        ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
      }

      // Update positions and draw neural network connecting lines
      for (let i = 0; i < nodes.length; i += 1) {
        const nodeA = nodes[i];

        if (!REDUCED_MOTION) {
          nodeA.x += nodeA.vx;
          nodeA.y += nodeA.vy;

          if (nodeA.x <= 0 || nodeA.x >= width) nodeA.vx *= -1;
          if (nodeA.y <= 0 || nodeA.y >= height) nodeA.vy *= -1;
        }

        for (let j = i + 1; j < nodes.length; j += 1) {
          const nodeB = nodes[j];
          const dx = nodeA.x - nodeB.x;
          const dy = nodeA.y - nodeB.y;
          const dist = Math.hypot(dx, dy);

          if (dist < maxDist) {
            const opacity = (1 - dist / maxDist) * 0.25;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(249, 115, 22, ${opacity.toFixed(3)})`;
            ctx.lineWidth = nodeA.isHub || nodeB.isHub ? 1.15 : 0.9;
            ctx.moveTo(nodeA.x, nodeA.y);
            ctx.lineTo(nodeB.x, nodeB.y);
            ctx.stroke();
          }
        }

        // Subtle pointer synaptic highlight
        if (pointer.x !== null && pointer.y !== null) {
          const pdx = nodeA.x - pointer.x;
          const pdy = nodeA.y - pointer.y;
          const pDist = Math.hypot(pdx, pdy);

          if (pDist < pointer.radius) {
            const pOpacity = (1 - pDist / pointer.radius) * 0.34;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(234, 88, 12, ${pOpacity.toFixed(3)})`;
            ctx.lineWidth = 1.15;
            ctx.moveTo(nodeA.x, nodeA.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw glowing orange AI nodes on top of edges
      for (const node of nodes) {
        const pulse = REDUCED_MOTION ? 1 : 0.88 + 0.22 * Math.sin(tick * 1.4 + node.phase);

        if (node.isHub) {
          const glowRadius = (node.radius + 7) * pulse;
          const glow = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, glowRadius);
          glow.addColorStop(0, "rgba(249, 115, 22, 0.34)");
          glow.addColorStop(0.55, "rgba(251, 146, 60, 0.14)");
          glow.addColorStop(1, "rgba(249, 115, 22, 0)");

          ctx.beginPath();
          ctx.arc(node.x, node.y, glowRadius, 0, Math.PI * 2);
          ctx.fillStyle = glow;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = node.isHub ? "rgba(249, 115, 22, 0.72)" : "rgba(249, 115, 22, 0.42)";
        ctx.fill();
      }
    }

    function animate() {
      drawFrame();
      if (!REDUCED_MOTION) {
        animationId = window.requestAnimationFrame(animate);
      }
    }

    window.addEventListener("resize", () => {
      resizeCanvas();
      if (REDUCED_MOTION) drawFrame();
    });

    window.addEventListener("mousemove", (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    });

    window.addEventListener("mouseleave", () => {
      pointer.x = null;
      pointer.y = null;
    });

    resizeCanvas();
    if (animationId) window.cancelAnimationFrame(animationId);
    animate();
  }

  /**
   * 2. Responsive Navigation & Active Section Highlighting
   */
  function initNavigation() {
    const toggleBtn = document.getElementById("navToggle");
    const navMenu = document.getElementById("primaryNav");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));
    const sections = Array.from(document.querySelectorAll("main section[id]"));

    if (toggleBtn && navMenu) {
      const closeMenu = () => {
        navMenu.classList.remove("is-open");
        toggleBtn.setAttribute("aria-expanded", "false");
      };

      toggleBtn.addEventListener("click", () => {
        const isOpen = navMenu.classList.toggle("is-open");
        toggleBtn.setAttribute("aria-expanded", String(isOpen));
      });

      navLinks.forEach((link) => link.addEventListener("click", closeMenu));

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMenu();
      });
    }

    if ("IntersectionObserver" in window && sections.length > 0) {
      const sectionObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const currentId = entry.target.getAttribute("id");
            navLinks.forEach((link) => {
              const isMatch = link.getAttribute("href") === `#${currentId}`;
              link.classList.toggle("active", isMatch);
            });
          });
        },
        { rootMargin: "-40% 0px -50% 0px" }
      );

      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  /**
   * 3. Scroll Reveal Animations for Cards & Section Headers
   */
  function initScrollReveal() {
    const revealItems = Array.from(document.querySelectorAll(".reveal"));
    if (revealItems.length === 0) return;

    document
      .querySelectorAll(".about-grid, .education-grid, .skills-grid, .projects-grid, .three-col-grid, .contact-grid")
      .forEach((grid) => {
        const cards = grid.querySelectorAll(".card.reveal");
        cards.forEach((card, index) => {
          card.style.setProperty("--reveal-delay", `${Math.min(index * 70, 210)}ms`);
        });
      });

    if (REDUCED_MOTION || !("IntersectionObserver" in window)) {
      revealItems.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    revealItems.forEach((el) => revealObserver.observe(el));
  }

  /**
   * 3b. Top Scroll Progress Indicator
   */
  function initScrollProgress() {
    const progressBar = document.getElementById("scrollProgress");
    if (!progressBar) return;

    let ticking = false;
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const percent = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      progressBar.style.width = `${percent.toFixed(2)}%`;
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateProgress);
      },
      { passive: true }
    );

    updateProgress();
  }

  /**
   * 4. Project Domain Filter Controls
   */
  function initProjectFilters() {
    const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
    const projectCards = Array.from(document.querySelectorAll(".project-card"));
    if (filterBtns.length === 0 || projectCards.length === 0) return;

    filterBtns.forEach((button) => {
      button.addEventListener("click", () => {
        const selected = button.dataset.filter || "all";

        filterBtns.forEach((btn) => btn.classList.toggle("active", btn === button));

        projectCards.forEach((card) => {
          const matches = selected === "all" || card.dataset.category === selected;
          card.classList.toggle("is-hidden", !matches);
        });
      });
    });
  }

  /**
   * 5. Project Brief Modal
   */
  function initProjectModal() {
    const PROJECT_BRIEFS = {
      marine: {
        category: "Marine & Environmental AI",
        title: "MARINE GUARDIAN",
        summary:
          "An AI-assisted monitoring concept focused on coastal safety, marine habitat protection, and early anomaly detection.",
        problem:
          "Coastal and marine zones face delayed visibility when monitoring environmental hazards, surface anomalies, and safety events.",
        approach:
          "Combines automated detection workflows, structured alert prioritization, and dashboard reporting to support faster intervention.",
        tags: ["AI Detection", "Environmental Monitoring", "Safety Alerts"]
      },
      civic: {
        category: "Civic Intelligence",
        title: "CIVICSENSE AI",
        summary:
          "An intelligent civic reporting and issue triage platform built to help classify and route urban infrastructure concerns.",
        problem:
          "Municipal grievance channels often receive unstructured reports that slow down categorization and priority assignment.",
        approach:
          "Applies AI classification and structured severity tagging to route civic issues cleanly to relevant response workflows.",
        tags: ["Issue Classification", "Civic Tech", "Smart Triage"]
      },
      ksrtc: {
        category: "Public Transit AI",
        title: "KSRTC SMART MOBILITY INTELLIGENCE",
        summary:
          "A public transit intelligence concept designed around KSRTC bus operations, commuter demand visibility, and route planning.",
        problem:
          "Public transit networks experience fluctuating commuter demand and route bottlenecks that impact scheduling efficiency.",
        approach:
          "Uses historical and contextual mobility data modeling to surface demand insights and support smarter route decisions.",
        tags: ["Transit Analytics", "Demand Forecasting", "Smart Mobility"]
      }
    };

    const modal = document.getElementById("projectModal");
    const closeBtn = document.getElementById("modalCloseBtn");
    const doneBtn = document.getElementById("modalDoneBtn");
    const triggers = Array.from(document.querySelectorAll(".view-project-btn"));
    if (!modal || triggers.length === 0) return;

    const modalCategory = document.getElementById("modalCategory");
    const modalTitle = document.getElementById("modalTitle");
    const modalSummary = document.getElementById("modalSummary");
    const modalProblem = document.getElementById("modalProblem");
    const modalApproach = document.getElementById("modalApproach");
    const modalTags = document.getElementById("modalTags");

    let lastFocusedElement = null;

    function openModal(key) {
      const data = PROJECT_BRIEFS[key];
      if (!data) return;

      lastFocusedElement = document.activeElement;
      modalCategory.textContent = data.category;
      modalTitle.textContent = data.title;
      modalSummary.textContent = data.summary;
      modalProblem.textContent = data.problem;
      modalApproach.textContent = data.approach;

      modalTags.innerHTML = "";
      data.tags.forEach((tag) => {
        const span = document.createElement("span");
        span.className = "chip chip-accent";
        span.textContent = tag;
        modalTags.appendChild(span);
      });

      modal.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn?.focus();
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
    }

    triggers.forEach((btn) => {
      btn.addEventListener("click", () => openModal(btn.dataset.project));
    });

    closeBtn?.addEventListener("click", closeModal);
    doneBtn?.addEventListener("click", closeModal);

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  /**
   * 6. Contact Form Validation & Clipboard Helper
   */
  function initContactInteractions() {
    const copyBtn = document.getElementById("copyEmailBtn");
    const copyFeedback = document.getElementById("copyFeedback");
    const contactForm = document.getElementById("contactForm");
    const formStatus = document.getElementById("formStatus");

    if (copyBtn && copyFeedback) {
      copyBtn.addEventListener("click", async () => {
        const placeholderEmail = "your.email@example.com";
        try {
          await navigator.clipboard.writeText(placeholderEmail);
          copyFeedback.textContent = "Placeholder email copied. Replace it in index.html with your real email.";
        } catch {
          copyFeedback.textContent = "Clipboard unavailable. Update your email directly in index.html.";
        }
      });
    }

    if (contactForm && formStatus) {
      contactForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const name = contactForm.senderName.value.trim();
        const email = contactForm.senderEmail.value.trim();
        const subject = contactForm.messageSubject.value.trim();
        const body = contactForm.messageBody.value.trim();
        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (!name || !emailValid || !subject || !body) {
          formStatus.classList.add("is-error");
          formStatus.textContent = "Please complete all fields with a valid email address.";
          return;
        }

        formStatus.classList.remove("is-error");
        formStatus.textContent =
          "Message validated! Connect a form endpoint (e.g., Formspree or backend API) to deliver submissions.";
        contactForm.reset();
      });
    }
  }

  // Boot all modules once DOM is ready
  document.addEventListener("DOMContentLoaded", () => {
    initNeuralNetwork();
    initNavigation();
    initScrollReveal();
    initScrollProgress();
    initProjectFilters();
    initProjectModal();
    initContactInteractions();
  });
})();
