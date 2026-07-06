/* LAZZAT - animations. GSAP + ScrollTrigger + Lenis.
   All motion gated behind prefers-reduced-motion.
   Intro (teapot draws itself) plays once per session; quick fade afterwards. */

(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";

  const nav = document.getElementById("nav");
  const burger = document.getElementById("burger");
  const mobileMenu = document.getElementById("mobileMenu");
  const loader = document.getElementById("loader");
  const heroVideo = document.getElementById("heroVideo");

  /* Mobile menu */
  burger.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("open");
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  });
  mobileMenu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      mobileMenu.classList.remove("open");
      burger.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    })
  );

  /* Section videos: play only while on screen */
  function wireInviewVideos() {
    const vids = document.querySelectorAll("[data-inview-video]");
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const v = e.target;
          if (e.isIntersecting) {
            if (v.preload === "none") v.preload = "auto";
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        }),
      { rootMargin: "100px" }
    );
    vids.forEach((v) => io.observe(v));
  }

  if (reduceMotion || !hasGsap) {
    if (loader) loader.remove();
    if (heroVideo) heroVideo.remove();
    document.querySelectorAll(".reveal-lines, .dish, .review, .menu-group, .visit-row").forEach((el) => {
      el.style.opacity = "1";
      el.style.transform = "none";
    });
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
    document.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return;
  }

  wireInviewVideos();
  if (heroVideo) heroVideo.play().catch(() => {});

  gsap.registerPlugin(ScrollTrigger);

  /* Smooth scroll (Lenis) wired into ScrollTrigger */
  let lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95 });
    window.__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const target = document.querySelector(a.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -72 });
      });
    });
  }

  /* Nav background on scroll */
  ScrollTrigger.create({
    start: 40,
    onUpdate: (self) => nav.classList.toggle("scrolled", self.scroll() > 40),
  });

  /* ---------- Intro ---------- */
  const heroIn = gsap.timeline({ paused: true });
  heroIn
    .from(".hero-eyebrow", { opacity: 0, y: 18, duration: 0.6, ease: "power3.out" })
    .from(".hero-title .line > span", { yPercent: 115, duration: 0.95, stagger: 0.14, ease: "power4.out" }, "<0.05")
    .from(".hero-sub", { opacity: 0, y: 22, duration: 0.7, ease: "power3.out" }, "-=0.55")
    .from(".hero-cta", { opacity: 0, y: 22, duration: 0.7, ease: "power3.out" }, "-=0.5")
    .from(".hero-chip", { opacity: 0, y: 22, duration: 0.6, ease: "power3.out" }, "-=0.45")
    .from(".hero-media", { opacity: 0, y: 34, scale: 0.965, transformOrigin: "50% 100%", duration: 1.1, ease: "power3.out" }, 0.15)
    .from(".arch-hero video", { scale: 1.14, duration: 2.2, ease: "power2.out" }, 0.15)
    .from(".hero-star", { scale: 0, rotate: -90, stagger: 0.12, duration: 0.7, ease: "back.out(2)" }, "-=1.4");

  const seenIntro = sessionStorage.getItem("lazzat-intro") === "1";

  if (seenIntro) {
    gsap.to(loader, {
      opacity: 0,
      duration: 0.45,
      ease: "power2.out",
      onComplete: () => {
        loader.remove();
        heroIn.play();
      },
    });
  } else {
    sessionStorage.setItem("lazzat-intro", "1");

    /* Teapot line-drawing: each stroke draws in sequence */
    const strokes = gsap.utils.toArray(".tp-draw");
    strokes.forEach((p) => {
      const len = p.getTotalLength();
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
    });
    gsap.set(".tp-steam", { opacity: 0, y: 6 });

    const steamLoop = gsap.to(".tp-steam", {
      y: -3,
      duration: 1.1,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
      paused: true,
    });

    const intro = gsap.timeline();
    intro
      .to(strokes, {
        strokeDashoffset: 0,
        duration: 0.55,
        stagger: 0.16,
        ease: "power2.inOut",
      })
      .to(".tp-steam", { opacity: 1, duration: 0.4, onComplete: () => steamLoop.play() }, "-=0.2")
      .to(".loader-word span", { y: 0, duration: 0.65, stagger: 0.05, ease: "power3.out" }, "-=0.35")
      .to(".loader-sub", { opacity: 1, duration: 0.4 }, "-=0.3")
      .to(loader, {
        yPercent: -100,
        borderBottomLeftRadius: "50% 140px",
        borderBottomRightRadius: "50% 140px",
        duration: 0.9,
        ease: "power4.inOut",
        delay: 0.55,
        onComplete: () => {
          steamLoop.kill();
          loader.remove();
        },
      })
      .add(() => heroIn.play(), "-=0.45");
  }

  /* Hero arch parallax on scroll (desktop only: columns stack on mobile) */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 768px)", () => {
    gsap.to(".hero-media", {
      y: -46,
      ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });
  });

  /* Pause hero video whenever it is fully out of the viewport */
  ScrollTrigger.create({
    trigger: ".hero",
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => {
      if (!heroVideo) return;
      if (self.isActive) heroVideo.play().catch(() => {});
      else heroVideo.pause();
    },
  });

  /* Section headline reveals */
  gsap.utils.toArray(".reveal-lines").forEach((el) => {
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 84%" },
    });
  });

  /* Card / row reveals with stagger by group */
  const groups = [
    { sel: ".dish", parent: ".dish-grid" },
    { sel: ".menu-group", parent: ".menu-grid" },
    { sel: ".review", parent: ".review-grid" },
    { sel: ".visit-row", parent: ".visit-rows" },
  ];
  groups.forEach(({ sel, parent }) => {
    gsap.utils.toArray(parent).forEach((container) => {
      gsap.to(container.querySelectorAll(sel), {
        opacity: 1,
        y: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: container, start: "top 82%" },
      });
    });
  });

  /* Plate rings spin gently into place as dishes reveal */
  gsap.utils.toArray(".plate-ring").forEach((ring) => {
    gsap.from(ring, {
      rotate: -50,
      opacity: 0,
      transformOrigin: "50% 50%",
      duration: 1.4,
      ease: "power3.out",
      scrollTrigger: { trigger: ring.closest(".plate"), start: "top 85%" },
    });
  });

  /* Arch video: scale-settle reveal */
  gsap.from(".arch-frame", {
    opacity: 0,
    scale: 0.94,
    transformOrigin: "50% 100%",
    duration: 1.1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".tandoor", start: "top 74%" },
  });

  /* Inner-image parallax inside framed media */
  gsap.utils.toArray("[data-parallax] img, [data-parallax] video").forEach((el) => {
    if (el.closest(".plate")) return; /* circles clip differently, skip */
    gsap.fromTo(
      el,
      { yPercent: -8 },
      {
        yPercent: 0,
        ease: "none",
        scrollTrigger: { trigger: el.closest("[data-parallax]"), start: "top bottom", end: "bottom top", scrub: true },
      }
    );
  });

  /* Juma band: title scales in slightly */
  gsap.from(".friday-title", {
    scale: 0.92,
    ease: "none",
    scrollTrigger: { trigger: ".friday", start: "top bottom", end: "center center", scrub: true },
  });

  /* Caravan scene: ridge draws, yurt and camels walk in, star pops */
  const mtn = document.querySelector(".mtn-line");
  if (mtn) {
    const len = mtn.getTotalLength();
    gsap.set(mtn, { strokeDasharray: len, strokeDashoffset: len });
    gsap.to(mtn, {
      strokeDashoffset: 0,
      duration: 1.8,
      ease: "power2.out",
      scrollTrigger: { trigger: ".mountains", start: "top 88%" },
    });
    gsap.from(".crv", {
      opacity: 0,
      x: -26,
      stagger: 0.16,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: { trigger: ".mountains", start: "top 82%" },
    });
    gsap.from(".mtn-ground", {
      opacity: 0,
      duration: 1.2,
      scrollTrigger: { trigger: ".mountains", start: "top 82%" },
    });
    gsap.from(".mountains-note", {
      opacity: 0,
      y: 12,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: { trigger: ".mountains", start: "top 78%" },
    });
  }

  /* Kitchen frieze: icons stamp in one by one */
  gsap.from(".frieze-icon", {
    opacity: 0,
    y: 14,
    scale: 0.7,
    transformOrigin: "50% 100%",
    stagger: 0.09,
    duration: 0.6,
    ease: "back.out(1.8)",
    scrollTrigger: { trigger: ".frieze", start: "top 88%" },
  });

  /* Magnetic buttons (desktop pointers only) */
  if (window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".magnetic").forEach((btn) => {
      const strength = 18;
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width - 0.5) * strength;
        const y = ((e.clientY - r.top) / r.height - 0.5) * strength;
        gsap.to(btn, { x, y, duration: 0.4, ease: "power3.out" });
      });
      btn.addEventListener("mouseleave", () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: "elastic.out(1, 0.5)" });
      });
    });
  }
})();
