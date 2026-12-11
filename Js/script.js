"use strict";
const $ = (selector) => document.querySelector(selector);
const dialog = $("#work-dialog");
const dialogBody = $("#dialog-body");
let lastTrigger = null;
let customCursor;
let cursorTrailCanvas;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
function picture(src, alt, lazy = true) {
  const img = element("img");
  img.src = src;
  img.alt = alt;
  if (lazy) img.loading = "lazy";
  return img;
}
function showDialog(title, trigger) {
  lastTrigger = trigger;
  $("#dialog-title").textContent = title;
  dialog.showModal();
  if (cursorTrailCanvas) dialog.append(cursorTrailCanvas);
  if (customCursor) dialog.append(customCursor);
  document.body.classList.add("modal-open");
  dialog.scrollTop = 0;
}
function safeLink(value) {
  try {
    const parsed = new URL(value, document.baseURI);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : null;
  } catch { return null; }
}
function openWork(work, trigger, isReel = false) {
  dialogBody.replaceChildren();
  if (work.video) {
    const video = element("video");
    video.controls = true;
    const vlogHasAudio = work.title === "출근길 브이로그";
    video.muted = !vlogHasAudio;
    video.defaultMuted = !vlogHasAudio;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = work.video;
    video.poster = work.image;
    video.append(element("p", "", "동영상을 재생할 수 없습니다."));
    const frame = element("div", "reel-popup-frame");
    if (work.popupSize === "portrait") frame.classList.add("is-portrait");
    if (work.popupSize === "landscape") frame.classList.add("is-landscape");
    if (work.edgeToEdge) frame.classList.add("is-edge-to-edge");
    frame.append(video);
    dialogBody.append(frame);
  } else {
    const images = work.images?.length ? work.images : [work.image].filter(Boolean);
    if (work.carousel && images.length > 1) {
      const shell = element("div", "popup-carousel-shell");
      const carousel = element("div", "popup-carousel");
      carousel.tabIndex = 0;
      carousel.setAttribute("role", "region");
      carousel.setAttribute("aria-label", `${work.title} 카드뉴스. 좌우로 넘겨 볼 수 있습니다.`);
      const track = element("div", "popup-carousel-track");
      images.forEach((src, i) => {
        const slide = element("div", "popup-carousel-slide");
        slide.append(picture(src, `${work.title} ${i + 1}`, false));
        track.append(slide);
      });
      carousel.append(track);
      const previous = element("button", "popup-carousel-button previous", "‹");
      previous.type = "button";
      previous.setAttribute("aria-label", "이전 카드 뉴스");
      const next = element("button", "popup-carousel-button next", "›");
      next.type = "button";
      next.setAttribute("aria-label", "다음 카드 뉴스");
      let slideIndex = 0;
      const showSlide = (nextIndex) => {
        slideIndex = Math.max(0, Math.min(images.length - 1, nextIndex));
        carousel.scrollTo({ left: slideIndex * carousel.clientWidth, behavior: "smooth" });
      };
      previous.addEventListener("click", () => showSlide(slideIndex - 1));
      next.addEventListener("click", () => showSlide(slideIndex + 1));
      const controls = element("div", "popup-carousel-controls");
      controls.append(previous, next);
      shell.append(carousel, controls);
      let drag = null;
      carousel.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        drag = { x: event.clientX, scrollLeft: carousel.scrollLeft, moved: false };
        carousel.setPointerCapture(event.pointerId);
        carousel.classList.add("is-dragging");
      });
      carousel.addEventListener("pointermove", (event) => {
        if (!drag) return;
        const dx = event.clientX - drag.x;
        if (Math.abs(dx) > 4) drag.moved = true;
        if (drag.moved) {
          event.preventDefault();
          carousel.scrollLeft = drag.scrollLeft - dx;
        }
      });
      const stopDrag = () => { drag = null; carousel.classList.remove("is-dragging"); };
      carousel.addEventListener("pointerup", stopDrag);
      carousel.addEventListener("pointercancel", stopDrag);
      carousel.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") showSlide(slideIndex + 1);
        if (event.key === "ArrowLeft") showSlide(slideIndex - 1);
      });
      carousel.addEventListener("scroll", () => {
        if (carousel.clientWidth) slideIndex = Math.round(carousel.scrollLeft / carousel.clientWidth);
      }, { passive: true });
      dialogBody.append(shell);
    } else images.forEach((src, i) => dialogBody.append(picture(src, `${work.title} ${i + 1}`, false)));
    if (isReel) dialogBody.append(element("p", "contact-note", "영상이 아직 등록되지 않았습니다."));
  }
  dialogBody.append(element("p", "", work.description));
  const url = work.url && safeLink(work.url);
  if (url) {
    const link = element("a", "project-link", "프로젝트 보기");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    dialogBody.append(link);
  }
  showDialog(work.title, trigger);
}

portfolioContent.skills.forEach((skill) => {
  const li = element("li");
  li.append(picture(skill.image, ""), element("span", "", skill.name));
  $("#skill-list").append(li);
});
function renderWorks(selector, works, type) {
  works.forEach((work, index) => {
    const directUrl = work.directLink && work.url ? safeLink(work.url) : null;
    const button = element(directUrl ? "a" : "button", `${type}-card`);
    if (directUrl) {
      button.classList.add("is-site-link");
      button.href = directUrl;
      button.target = "_blank";
      button.rel = "noopener noreferrer";
    } else button.type = "button";
    button.setAttribute("aria-label", `${work.title} ${type === "reel" ? "영상" : "상세"} 보기`);
    if (directUrl) button.setAttribute("aria-label", `${work.title} · 페이지 온 웹사이트 새 탭으로 열기`);
    else button.setAttribute("aria-haspopup", "dialog");
    if (type === "project") {
      // 브랜딩 이미지와 독립된 흰색 박스: 파일을 교체해도 크기와 그림자를 유지합니다.
      const box = element("span", "project-image-box");
      if (work.image || work.coverVideo) {
        box.classList.add("has-cover");
        const viewport = element("span", "project-image-viewport");
        if (work.coverVideo) {
          const cover = element("video", "project-cover-video");
          if (work.coverFit === "contain") cover.classList.add("is-contained");
          cover.muted = true;
          cover.defaultMuted = true;
          cover.autoplay = !matchMedia("(prefers-reduced-motion: reduce)").matches;
          cover.loop = true;
          cover.playsInline = true;
          cover.preload = "metadata";
          cover.tabIndex = -1;
          cover.setAttribute("aria-hidden", "true");
          if (work.image) cover.poster = work.image;
          cover.src = work.coverVideo;
          viewport.append(cover);
        } else viewport.append(picture(work.image, work.title));
        box.append(viewport);
      }
      button.append(box);
      // 장식을 카드에 고정해 두면 추후 자동 스크롤에서도 함께 이동합니다.
      if (selector === "#brand-one" && index === 2) {
        for (const [src, className] of [
          ["assets/images/main/cat1.svg", "sticker brand-cat"],
          ["assets/images/main/butterfly.svg", "sticker brand-butterfly"],
        ]) {
          const sticker = picture(src, "");
          sticker.className = className;
          sticker.setAttribute("aria-hidden", "true");
          button.append(sticker);
        }
      }
      if (selector === "#brand-two" && index === 0) {
        const sticker = picture("assets/images/main/game_2.svg", "");
        sticker.className = "sticker brand-controller";
        sticker.setAttribute("aria-hidden", "true");
        button.append(sticker);
      }
    } else if (type === "visual") {
      const box = element("span", "visual-image-box");
      if (work.image) box.append(picture(work.image, work.title));
      button.append(box);
    } else if (type === "reel") {
      if (work.image) button.append(picture(work.image, work.title));
      if (work.video) {
        const preview = element("video", "reel-card-video");
        preview.src = work.video;
        preview.poster = work.image || "";
        preview.muted = true;
        preview.defaultMuted = true;
        preview.loop = true;
        preview.playsInline = true;
        preview.preload = "none";
        preview.tabIndex = -1;
        preview.setAttribute("aria-hidden", "true");
        button.append(preview);
      }
    } else if (work.image) button.append(picture(work.image, work.title));
    if (type === "project") button.append(element("h3", "", work.title));
    if (type === "reel") {
      const play = element("span", "play-icon");
      play.setAttribute("aria-hidden", "true");
      button.append(play);
    }
    if (!directUrl) button.addEventListener("click", () => openWork(work, button, type === "reel"));
    if (type === "reel") {
      const item = element("div", "reel-item");
      item.append(button);
      if (index === 1 || index === 3) {
        const sticker = picture(index === 1 ? "assets/images/main/character.png" : "assets/images/main/TV.svg", "");
        sticker.className = index === 1 ? "sticker reel-character" : "sticker tv";
        sticker.setAttribute("aria-hidden", "true");
        item.append(sticker);
      }
      $(selector).append(item);
    } else $(selector).append(button);
  });
}
renderWorks("#brand-one", portfolioContent.brandOne, "project");
renderWorks("#brand-two", portfolioContent.brandTwo, "project");
renderWorks("#visual-list", portfolioContent.visual, "visual");
renderWorks("#reel-list", portfolioContent.reels, "reel");

// 자동 스크롤 속도: 초당 이동할 px 값입니다.
const autoScrollSettings = [
  { selector: "#visual-list", works: portfolioContent.visual, speed: 22, draggable: true },
  { selector: "#reel-list", works: portfolioContent.reels, speed: 24, draggable: true },
];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const scrollingRails = [];

function wrapScrollDistance(distance, cycleWidth) {
  return cycleWidth > 0 ? ((distance % cycleWidth) + cycleWidth) % cycleWidth : 0;
}

function setupAutoScroll({ selector, works, speed, draggable = false }) {
  const rail = $(selector);
  const originals = Array.from(rail.children);
  if (originals.length < 2) return;
  const section = rail.closest("section");
  const state = { rail, speed, originals, cycleWidth: 0, distance: 0, hovered: false, focused: false, visible: true, holdUntil: 0, pointerHeld: false };

  function duplicateCard(original, index) {
    const copy = original.cloneNode(true);
    copy.classList.add("auto-scroll-copy");
    copy.removeAttribute("id");
    copy.setAttribute("aria-hidden", "true");
    copy.tabIndex = -1;
    copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
    copy.querySelectorAll("a, button, [tabindex]").forEach(node => { node.tabIndex = -1; });
    // cloneNode는 팝업 클릭 이벤트를 복사하지 않으므로 다시 연결합니다.
    const trigger = copy.tagName === "BUTTON" ? copy : copy.querySelector(".reel-card");
    if (trigger?.tagName === "BUTTON") trigger.addEventListener("click", () => openWork(works[index], trigger, selector === "#reel-list"));
    copy.querySelectorAll("video").forEach(video => { video.muted = true; video.defaultMuted = true; });
    return copy;
  }

  const leading = document.createDocumentFragment();
  originals.forEach((card, index) => leading.append(duplicateCard(card, index)));
  rail.prepend(leading);
  // 앞뒤에 동일한 카드를 이어 붙여 처음과 끝 사이에 빈 구간이 생기지 않습니다.
  const initialCycle = originals.reduce((sum, card) => sum + card.getBoundingClientRect().width, 0);
  const extraSets = Math.max(2, Math.ceil(window.innerWidth / initialCycle) + 1);
  for (let set = 0; set < extraSets; set++) originals.forEach((card, index) => rail.append(duplicateCard(card, index)));
  rail.classList.add("auto-scroll-track");

  function measure() {
    const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    state.cycleWidth = originals.reduce((sum, card) => sum + card.getBoundingClientRect().width + gap, 0);
    state.distance = wrapScrollDistance(state.distance, state.cycleWidth);
    paint();
  }
  function paint() {
    rail.style.transform = `translate3d(${-state.cycleWidth - state.distance}px, 0, 0)`;
  }
  state.paint = paint;
  measure();
  new ResizeObserver(measure).observe(rail);
  new IntersectionObserver(([entry]) => { state.visible = entry.isIntersecting; }).observe(section);
  rail.addEventListener("pointerenter", event => { if (event.pointerType !== "touch") state.hovered = true; });
  rail.addEventListener("pointerleave", () => { state.hovered = false; });
  rail.addEventListener("focusin", event => {
    state.focused = !state.pointerHeld && event.target.matches(":focus-visible");
    const index = originals.findIndex(card => card === event.target || card.contains(event.target));
    if (index < 0) return;
    const box = originals[index].getBoundingClientRect();
    if (box.left < 16 || box.right > window.innerWidth - 16) {
      const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
      state.distance = originals.slice(0, index).reduce((sum, card) => sum + card.getBoundingClientRect().width + gap, 0);
      paint();
    }
  });
  rail.addEventListener("focusout", event => { state.focused = rail.contains(event.relatedTarget); });
  if (draggable) {
    rail.classList.add("is-draggable");
    let drag = null;
    let suppressClickUntil = 0;
    rail.addEventListener("dragstart", event => event.preventDefault());
    rail.addEventListener("pointerdown", event => {
      if (event.button !== 0) return;
      state.pointerHeld = true;
      state.holdUntil = Infinity;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: state.distance, active: false };
    });
    rail.addEventListener("pointermove", event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        drag.active = true;
        rail.setPointerCapture(event.pointerId);
        rail.classList.add("is-dragging");
      }
      if (!drag.active) return;
      event.preventDefault();
      state.distance = wrapScrollDistance(drag.distance - dx, state.cycleWidth);
      paint();
    });
    function finishDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.active) suppressClickUntil = performance.now() + 400;
      if (rail.hasPointerCapture(event.pointerId)) rail.releasePointerCapture(event.pointerId);
      drag = null;
      state.pointerHeld = false;
      state.holdUntil = performance.now() + 2500;
      rail.classList.remove("is-dragging");
    }
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    window.addEventListener("blur", () => { if (drag) finishDrag({ pointerId: drag.id }); });
    rail.addEventListener("click", event => {
      if (performance.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    rail.addEventListener("wheel", event => {
      const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
      if (!delta) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerWidth : 1;
      state.distance = wrapScrollDistance(state.distance + delta * unit, state.cycleWidth);
      state.holdUntil = performance.now() + 2500;
      paint();
    }, { passive: false });
  } else {
    rail.addEventListener("pointerdown", () => { state.holdUntil = Infinity; state.pointerHeld = true; });
    const release = () => { if (state.pointerHeld) { state.pointerHeld = false; state.holdUntil = performance.now() + 1500; } };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
  }
  scrollingRails.push(state);
}

autoScrollSettings.forEach(setupAutoScroll);
const reelRail = $("#reel-list");
reelRail.addEventListener("pointerover", (event) => {
  if (event.pointerType !== "mouse") return;
  const card = event.target.closest(".reel-card");
  if (!card || card.contains(event.relatedTarget)) return;
  const video = card.querySelector(".reel-card-video");
  if (!video) return;
  card.classList.add("is-playing");
  video.play().catch(() => card.classList.remove("is-playing"));
});
reelRail.addEventListener("pointerout", (event) => {
  if (event.pointerType !== "mouse") return;
  const card = event.target.closest(".reel-card");
  if (!card || card.contains(event.relatedTarget)) return;
  const video = card.querySelector(".reel-card-video");
  if (!video) return;
  video.pause();
  try { video.currentTime = 0; } catch {}
  card.classList.remove("is-playing");
});
document.querySelectorAll(".branding .rail-wrap").forEach((viewport, index) => {
  viewport.tabIndex = 0;
  viewport.setAttribute("role", "region");
  viewport.setAttribute("aria-label", `브랜딩 ${index + 1} 작업물 가로 스크롤`);

  // Anchor the scrollbar to the branding section so it sits at the color boundary.
  const section = viewport.closest(".branding");

  const scrollbar = document.createElement("div");
  scrollbar.className = "branding-scrollbar";
  scrollbar.style.setProperty("--rail-track-color", index === 0 ? "#d3e7cb" : "#e3c9f5");
  scrollbar.style.setProperty("--rail-thumb-color", index === 0 ? "#a9cc9d" : "#c39ce5");
  scrollbar.style.setProperty("--rail-thumb-hover-color", index === 0 ? "#8eb77f" : "#ad7cdb");
  scrollbar.setAttribute("role", "scrollbar");
  scrollbar.setAttribute("aria-label", `브랜딩 ${index + 1} 작업물 가로 스크롤바`);
  scrollbar.setAttribute("aria-controls", viewport.firstElementChild?.id || "");
  scrollbar.setAttribute("aria-orientation", "horizontal");
  const thumb = document.createElement("div");
  thumb.className = "branding-scrollbar-thumb";
  scrollbar.append(thumb);
  section.append(scrollbar);

  const updateScrollbar = () => {
    const maxScroll = viewport.scrollWidth - viewport.clientWidth;
    const width = scrollbar.clientWidth;
    if (maxScroll <= 0 || width <= 0) {
      scrollbar.hidden = true;
      return;
    }
    scrollbar.hidden = false;
    // Keep the thumb visibly movable even when only a small amount overflows.
    const thumbWidth = Math.max(48, Math.min(width * 0.72, width * viewport.clientWidth / viewport.scrollWidth));
    const travel = width - thumbWidth;
    const position = travel * viewport.scrollLeft / maxScroll;
    thumb.style.width = `${thumbWidth}px`;
    thumb.style.left = `${position}px`;
    scrollbar.setAttribute("aria-valuemin", "0");
    scrollbar.setAttribute("aria-valuemax", String(Math.round(maxScroll)));
    scrollbar.setAttribute("aria-valuenow", String(Math.round(viewport.scrollLeft)));
  };
  viewport.addEventListener("scroll", updateScrollbar, { passive: true });
  const resizeObserver = new ResizeObserver(updateScrollbar);
  resizeObserver.observe(viewport);
  if (viewport.firstElementChild) resizeObserver.observe(viewport.firstElementChild);
  requestAnimationFrame(updateScrollbar);

  let dragStartX = 0;
  let dragStartScroll = 0;
  thumb.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    event.preventDefault();
    dragStartX = event.clientX;
    dragStartScroll = viewport.scrollLeft;
    thumb.classList.add("is-dragging");
    thumb.setPointerCapture(event.pointerId);
  });
  thumb.addEventListener("pointermove", (event) => {
    if (!thumb.hasPointerCapture(event.pointerId)) return;
    const maxScroll = viewport.scrollWidth - viewport.clientWidth;
    const travel = scrollbar.clientWidth - thumb.offsetWidth;
    if (travel > 0) {
      viewport.scrollLeft = dragStartScroll + (event.clientX - dragStartX) * maxScroll / travel;
      thumb.style.left = `${Math.max(0, Math.min(travel, (dragStartScroll + (event.clientX - dragStartX) * maxScroll / travel) / maxScroll * travel))}px`;
    }
  });
  const finishThumbDrag = (event) => {
    if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
    thumb.classList.remove("is-dragging");
  };
  thumb.addEventListener("pointerup", finishThumbDrag);
  thumb.addEventListener("pointercancel", finishThumbDrag);
});
let previousScrollTime;
function animateRails(now) {
  const elapsed = previousScrollTime === undefined ? 0 : Math.min((now - previousScrollTime) / 1000, 0.05);
  previousScrollTime = now;
  for (const state of scrollingRails) {
    if (document.hidden || reducedMotion.matches || dialog.open || !state.visible || state.hovered || state.focused || now < state.holdUntil) continue;
    state.distance = wrapScrollDistance(state.distance + state.speed * elapsed, state.cycleWidth);
    state.paint();
  }
  requestAnimationFrame(animateRails);
}
requestAnimationFrame(animateRails);

// Custom pencil cursor with a warm hover state for interactive elements.
customCursor = $(".custom-cursor");
const customCursorImage = customCursor?.querySelector("img");
if (customCursor && customCursorImage && matchMedia("(pointer: fine)").matches) {
  const baseCursor = "assets/images/main/mouse_cursor.png";
  const hoverCursor = "assets/images/main/mouse_hover_cursor.png";
  cursorTrailCanvas = $(".cursor-trail");
  const trailContext = cursorTrailCanvas?.getContext("2d");
  const trailDots = [];
  const trailColors = ["#B9D8FF", "#FFE08A"];
  const trailLifetime = 520;
  let lastTrailPoint = null;
  let trailAnimation = 0;
  let trailColorIndex = 0;
  const resizeTrailCanvas = () => {
    if (!cursorTrailCanvas || !trailContext) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    cursorTrailCanvas.width = Math.round(window.innerWidth * ratio);
    cursorTrailCanvas.height = Math.round(window.innerHeight * ratio);
    trailContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  const paintTrail = (now) => {
    if (!cursorTrailCanvas || !trailContext) return;
    trailContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = trailDots.length - 1; i >= 0; i--) {
      const dot = trailDots[i];
      const age = (now - dot.born) / trailLifetime;
      if (age >= 1) {
        trailDots.splice(i, 1);
        continue;
      }
      trailContext.globalAlpha = .52 * (1 - age);
      trailContext.fillStyle = dot.color;
      trailContext.beginPath();
      trailContext.arc(dot.x, dot.y, dot.radius * (1 - age * .45), 0, Math.PI * 2);
      trailContext.fill();
    }
    trailContext.globalAlpha = 1;
    if (trailDots.length) trailAnimation = requestAnimationFrame(paintTrail);
    else trailAnimation = 0;
  };
  const canShowTrail = cursorTrailCanvas && trailContext && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canShowTrail) {
    resizeTrailCanvas();
    window.addEventListener("resize", resizeTrailCanvas, { passive: true });
  }
  const interactiveSelector = "a, button, [role='button'], input, select, textarea, summary, label, .branding-scrollbar";
  document.body.classList.add("has-custom-cursor");
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    customCursor.style.left = `${event.clientX}px`;
    customCursor.style.top = `${event.clientY}px`;
    customCursor.classList.add("is-visible");
    const target = event.target instanceof Element ? event.target : null;
    const interactive = target?.closest(interactiveSelector);
    const nativeCursor = target?.closest("dialog video");
    customCursorImage.src = interactive ? hoverCursor : baseCursor;
    customCursor.classList.toggle("is-hover", Boolean(interactive));
    customCursor.classList.toggle("is-native-cursor", Boolean(nativeCursor));
    customCursor.classList.toggle("is-text", Boolean(target?.closest("input, textarea, [contenteditable='true']")));
    if (canShowTrail) {
      const point = { x: event.clientX, y: event.clientY };
      if (lastTrailPoint) {
        let dx = point.x - lastTrailPoint.x;
        let dy = point.y - lastTrailPoint.y;
        let distance = Math.hypot(dx, dy);
        const spacing = 12;
        if (distance > 120) {
          lastTrailPoint = point;
        } else {
          let created = 0;
          while (distance >= spacing && created < 10) {
            const ratio = spacing / distance;
            lastTrailPoint = { x: lastTrailPoint.x + dx * ratio, y: lastTrailPoint.y + dy * ratio };
            trailDots.push({
              x: lastTrailPoint.x,
              y: lastTrailPoint.y,
              radius: 1.5 + (trailColorIndex % 3) * .35,
              color: trailColors[trailColorIndex++ % trailColors.length],
              born: performance.now(),
            });
            created++;
            dx = point.x - lastTrailPoint.x;
            dy = point.y - lastTrailPoint.y;
            distance = Math.hypot(dx, dy);
          }
        }
        if (trailDots.length > 90) trailDots.splice(0, trailDots.length - 90);
      } else {
        lastTrailPoint = point;
      }
      if (!trailAnimation && trailDots.length) trailAnimation = requestAnimationFrame(paintTrail);
    }
  });
  document.addEventListener("pointerleave", () => {
    customCursor.classList.remove("is-visible");
    lastTrailPoint = null;
  });
  document.addEventListener("pointerdown", () => customCursor.classList.add("is-pressed"));
  document.addEventListener("pointerup", () => customCursor.classList.remove("is-pressed"));
}

// 반복 카드의 영상도 화면에 보일 때만 재생합니다.
const coverVisibility = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting && !reducedMotion.matches && !document.hidden) entry.target.play().catch(() => {});
    else entry.target.pause();
  }
});
const projectCoverVideos = [...document.querySelectorAll(".project-cover-video")];
projectCoverVideos.forEach(video => coverVisibility.observe(video));

const menuButton = $(".menu-toggle");
const header = $(".site-header");
const navigation = $("#navigation");
function closeMenu() {
  navigation.classList.remove("is-open");
  header.classList.remove("contact-menu-mode");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "메뉴 열기");
}
menuButton.addEventListener("click", () => {
  if (!navigation.classList.contains("is-open") && !header.classList.contains("contact-menu-mode")) {
    navigation.classList.add("is-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "메뉴 닫기");
  } else if (navigation.classList.contains("is-open")) {
    navigation.classList.remove("is-open");
    header.classList.add("contact-menu-mode");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "메뉴 닫기");
  } else {
    closeMenu();
  }
});
document.querySelectorAll("#navigation a").forEach((link) => link.addEventListener("click", closeMenu));
$(".header-contact").addEventListener("click", closeMenu);
// 섹션으로 이동하되 주소에는 index.html만 유지합니다.
function clearSectionHash() {
  if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
}
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.getAttribute("href").slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
    if (link.classList.contains("skip-link")) {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
    clearSectionHash();
  });
});
if (location.hash) {
  const initialTarget = document.getElementById(location.hash.slice(1));
  clearSectionHash();
  initialTarget?.scrollIntoView({ behavior: "instant", block: "start" });
}
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });
$(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  const bounds = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
});
dialog.addEventListener("close", () => {
  dialogBody.querySelector("video")?.pause();
  dialogBody.replaceChildren();
  if (cursorTrailCanvas) document.body.append(cursorTrailCanvas);
  if (customCursor) document.body.append(customCursor);
  document.body.classList.remove("modal-open");
  lastTrigger?.focus({ preventScroll: true });
});
$("#contact-open").addEventListener("click", (event) => {
  dialogBody.replaceChildren(element("p", "", portfolioContent.contact.message));
  const email = portfolioContent.contact.email.trim();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const link = element("a", "email-link", email);
    link.href = `mailto:${encodeURIComponent(email)}`;
    dialogBody.append(link);
  } else dialogBody.append(element("p", "contact-note", "연락처를 준비하고 있습니다."));
  showDialog("CONTACT", event.currentTarget);
});
$("#copyright-year").textContent = new Date().getFullYear();

const firstContentSection = $("#about");
function updateHeaderText() {
  const contentStart = firstContentSection.getBoundingClientRect().top + window.scrollY;
  header.classList.toggle("on-content", window.scrollY >= contentStart - 1);
}
window.addEventListener("scroll", updateHeaderText, { passive: true });
window.addEventListener("resize", updateHeaderText);
updateHeaderText();

const heroVideo = $(".hero-video");
if (reducedMotion.matches) {
  heroVideo.autoplay = false;
  heroVideo.pause();
}

// 탭 복귀나 브라우저 뒤로 가기(BFCache 복원) 후 자동 재생이 멈춘 영상을 다시 시작합니다.
function isVideoVisible(video) {
  const rect = video.getBoundingClientRect();
  if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) return false;

  // 가로 레일에서 화면 밖에 있는 카드는 재생하지 않습니다.
  const rail = video.closest(".rail-wrap");
  if (rail) {
    const railRect = rail.getBoundingClientRect();
    if (rect.right <= railRect.left || rect.left >= railRect.right) return false;
  }
  return true;
}

function resumeVisibleVideos() {
  if (document.hidden || reducedMotion.matches) return;
  if (heroVideo && isVideoVisible(heroVideo) && heroVideo.paused) heroVideo.play().catch(() => {});
  projectCoverVideos.forEach(video => {
    if (isVideoVisible(video) && video.paused) video.play().catch(() => {});
  });
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) requestAnimationFrame(resumeVisibleVideos);
});
window.addEventListener("pageshow", () => requestAnimationFrame(resumeVisibleVideos));
window.addEventListener("focus", () => requestAnimationFrame(resumeVisibleVideos));

// Contact animation: play the character wave first, then the cat tail loop.
const contactAnimation = [$(".contact-character"), $(".contact-cat")].filter(Boolean);
if (contactAnimation.length === 2 && "IntersectionObserver" in window) {
  let contactTimer = 0;
  let contactVisible = false;
  let contactStep = 0;

  const showContactStill = () => {
    window.clearTimeout(contactTimer);
    contactAnimation.forEach((image) => {
      image.src = image.dataset.still;
    });
  };

  const playContactStep = () => {
    if (!contactVisible) return;
    showContactStill();
    const active = contactAnimation[contactStep];
    active.src = active.dataset.gif;
    contactTimer = window.setTimeout(() => {
      active.src = active.dataset.still;
      contactStep = (contactStep + 1) % contactAnimation.length;
      playContactStep();
    }, Number(active.dataset.duration) || 2200);
  };

  const contactObserver = new IntersectionObserver(([entry]) => {
    contactVisible = entry.isIntersecting;
    if (contactVisible) playContactStep();
    else showContactStill();
  }, { threshold: .15 });
  contactObserver.observe($(".contact"));
}
