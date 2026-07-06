/* LAZZAT - animations. GSAP + ScrollTrigger + Lenis.
   All motion gated behind prefers-reduced-motion.
   Intro plays once per session (sessionStorage), short fade afterwards. */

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

  /* Section videos: play only while on screen (battery + CPU) */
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
    /* Static fallback: no loader, no autoplaying videos, plain nav toggle */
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
  const seenIntro = sessionStorage.getItem("lazzat-intro") === "1";
  const heroIn = gsap.timeline({ paused: true });
  heroIn
    .from(".hero-eyebrow", { opacity: 0, y: 18, duration: 0.6, ease: "power3.out" })
    .from(".hero-title .line > span", { yPercent: 115, duration: 0.95, stagger: 0.14, ease: "power4.out" }, "<0.05")
    .from(".hero-sub", { opacity: 0, y: 22, duration: 0.7, ease: "power3.out" }, "-=0.55")
    .from(".hero-cta", { opacity: 0, y: 22, duration: 0.7, ease: "power3.out" }, "-=0.5")
    .from(".hero-chip", { opacity: 0, y: 26, duration: 0.6, ease: "power3.out" }, "-=0.45")
    .from(".hero-video", { scale: 1.14, duration: 2.2, ease: "power2.out" }, 0);

  if (seenIntro) {
    /* Repeat visit in same session: quick fade, no ceremony */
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
    const medOuterLen = 2 * Math.PI * 52;
    gsap.set(".med-outer", { strokeDasharray: medOuterLen, strokeDashoffset: medOuterLen, rotate: -40 });
    gsap.set(".med-ring", { scale: 0.6, opacity: 0, transformOrigin: "60px 60px" });
    gsap.set(".med-dots circle", { scale: 0, transformOrigin: "60px 60px" });
    gsap.set(".med-star", { scale: 0, rotate: -60 });

    const intro = gsap.timeline();
    intro
      /* 1. medallion draws itself: chekich circle, dots, girih star */
      .to(".med-outer", { strokeDashoffset: 0, rotate: 0, duration: 0.9, ease: "power2.inOut" })
      .to(".med-ring", { scale: 1, opacity: 0.5, duration: 0.6, ease: "power3.out" }, "-=0.55")
      .to(".med-dots circle", { scale: 1, duration: 0.45, stagger: 0.045, ease: "back.out(2.5)" }, "-=0.4")
      .to(".med-star", { scale: 1, rotate: 0, duration: 0.7, ease: "back.out(1.8)" }, "-=0.35")
      /* 2. wordmark rises */
      .to(".loader-word span", { y: 0, duration: 0.65, stagger: 0.05, ease: "power3.out" }, "-=0.45")
      .to(".loader-sub", { opacity: 1, duration: 0.4 }, "-=0.3")
      /* 3. arch curtain lifts */
      .to(loader, {
        yPercent: -100,
        borderBottomLeftRadius: "50% 140px",
        borderBottomRightRadius: "50% 140px",
        duration: 0.9,
        ease: "power4.inOut",
        delay: 0.5,
        onComplete: () => loader.remove(),
      })
      .add(() => heroIn.play(), "-=0.45");
  }

  /* Hero video slow parallax on scroll (video is absolutely positioned, safe on mobile) */
  gsap.to(".hero-bg", {
    yPercent: 18,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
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

  /* Arch video: scale-settle reveal when it enters */
  gsap.from(".arch-frame", {
    opacity: 0,
    scale: 0.94,
    transformOrigin: "50% 100%",
    duration: 1.1,
    ease: "power3.out",
    scrollTrigger: { trigger: ".tandoor", start: "top 74%" },
  });

  /* Inner-image parallax on photos/videos inside masked frames */
  gsap.utils.toArray("[data-parallax] img, [data-parallax] video").forEach((el) => {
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
