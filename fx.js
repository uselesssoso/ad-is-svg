/* useless-charts FX — motion layer. Vanilla, no libraries.
   Techniques (all rewritten from scratch, see CREDITS-FX.md):
   - closed-form damped spring (settles with slight overshoot)
   - FLIP-style "first / last / play" morph between two SVG renders
   - stroke-dash draw-on, scale rise, feathered streaming edge
   - SVG filter glitch (turbulence displacement + RGB split)
   - conic-gradient border beam (CSS, driven by .is-beam)                    */
(function (global) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var reduceMQ = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function reduced() { return !!(reduceMQ && reduceMQ.matches) || !!global.__UC_FORCE_REDUCED; }

  var NUM_ATTRS = ["x", "y", "width", "height", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2", "stroke-width", "font-size", "opacity", "fill-opacity", "stroke-opacity"];
  var NO_NEG = { width: 1, height: 1, r: 1, rx: 1, ry: 1, "stroke-width": 1, "font-size": 1 };
  var STR_ATTRS = ["d", "points"];
  var COLOR_ATTRS = ["fill", "stroke"];
  var SHAPES = { rect: 1, circle: 1, ellipse: 1, line: 1, polyline: 1, polygon: 1, path: 1, text: 1 };
  var NUM_RE = /^\s*-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?\s*$/i;

  /* ---------- spring ----------
     x(t) = 1 - e^(-zeta*w*t) * (cos(wd*t) + (zeta*w/wd) * sin(wd*t))
     Solution of  x'' + 2*zeta*w*x' + w^2*x = w^2  from rest. zeta < 1 overshoots. */
  function spring(t, w, zeta) {
    if (t <= 0) return 0;
    var wd = w * Math.sqrt(1 - zeta * zeta);
    var e = Math.exp(-zeta * w * t);
    return 1 - e * (Math.cos(wd * t) + (zeta * w / wd) * Math.sin(wd * t));
  }

  /* ---------- number-template for path d / points ---------- */
  // Split into text/number pieces; letters stay in the text parts. Arc flags are marked.
  function rebuild(str, isPath) {
    var re = /(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;
    var parts = [], nums = [], flags = [];
    var last = 0, m, cmd = "", arg = 0;
    var ARGN = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 1 };
    while ((m = re.exec(str))) {
      var chunk = str.slice(last, m.index);
      var letters = chunk.match(/[a-zA-Z]/g);
      if (letters) { cmd = letters[letters.length - 1].toLowerCase(); arg = 0; }
      parts.push(chunk);
      var f = false;
      if (isPath && cmd === "a") f = (arg % 7 === 3 || arg % 7 === 4);
      arg++;
      nums.push(parseFloat(m[1]));
      flags.push(f);
      last = m.index + m[0].length;
    }
    parts.push(str.slice(last));
    return { parts: parts, nums: nums, flags: flags };
  }
  function fmt(n) { return String(Math.round(n * 100) / 100); }

  function hex(c) {
    if (!c) return null;
    c = c.trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
    if (!m) return null;
    var h = m[1];
    if (h.length === 3) h = h.replace(/./g, "$&$&");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function clamp255(v) { return Math.max(0, Math.min(255, Math.round(v))); }

  /* ---------- tween engine (one rAF loop for everything) ---------- */
  var tracks = [];
  var raf = 0;
  var ghosts = [];

  function setAttr(el, name, val) { el.setAttribute(name, val); }

  function stepTrack(tr, s) {
    for (var i = 0; i < tr.fx.length; i++) tr.fx[i](s);
  }

  function loop(now) {
    raf = 0;
    var alive = [];
    for (var i = 0; i < tracks.length; i++) {
      var tr = tracks[i];
      if (tr.t0 == null) tr.t0 = now;
      var t = (now - tr.t0) / 1000 - tr.delay;
      if (t < 0) { alive.push(tr); continue; }
      if (t > tr.dur) { stepTrack(tr, 1); tr.end(); continue; }
      stepTrack(tr, spring(t, tr.w, tr.zeta));
      alive.push(tr);
    }
    tracks = alive;
    if (tracks.length) raf = global.requestAnimationFrame(loop);
  }

  function settle() {
    for (var i = 0; i < tracks.length; i++) { stepTrack(tracks[i], 1); tracks[i].end(); }
    tracks = [];
    if (raf) { global.cancelAnimationFrame(raf); raf = 0; }
    for (var g = 0; g < ghosts.length; g++) if (ghosts[g].parentNode) ghosts[g].parentNode.removeChild(ghosts[g]);
    ghosts = [];
  }

  function buildTrack(oldEl, newEl, opt) {
    var fx = [];
    var finals = [];
    function addNum(name, a, b) {
      var lo = NO_NEG[name];
      fx.push(function (s) {
        var v = a + (b - a) * s;
        if (lo && v < 0) v = 0;
        setAttr(newEl, name, fmt(v));
      });
    }
    NUM_ATTRS.forEach(function (name) {
      var a = oldEl.getAttribute(name), b = newEl.getAttribute(name);
      if (a == null || b == null || a === b) return;
      if (!NUM_RE.test(a) || !NUM_RE.test(b)) return;
      var from = parseFloat(a), to = parseFloat(b);
      finals.push([name, b]);
      setAttr(newEl, name, a);
      addNum(name, from, to);
    });
    STR_ATTRS.forEach(function (name) {
      var a = oldEl.getAttribute(name), b = newEl.getAttribute(name);
      if (a == null || b == null || a === b) return;
      var isP = name === "d";
      var ta = rebuild(a, isP), tb = rebuild(b, isP);
      var ok = ta.nums.length === tb.nums.length && ta.nums.length > 0 && ta.parts.length === tb.parts.length;
      if (ok) for (var i = 0; i < ta.parts.length; i++) {
        if (ta.parts[i].replace(/\s+/g, "") !== tb.parts[i].replace(/\s+/g, "")) { ok = false; break; }
      }
      if (!ok) return;
      finals.push([name, b]);
      setAttr(newEl, name, a);
      fx.push(function (s) {
        var out = "";
        for (var i = 0; i < tb.nums.length; i++) {
          var v = tb.flags[i] ? tb.nums[i] : ta.nums[i] + (tb.nums[i] - ta.nums[i]) * s;
          out += tb.parts[i] + fmt(v);
        }
        out += tb.parts[tb.parts.length - 1];
        setAttr(newEl, name, out);
      });
    });
    COLOR_ATTRS.forEach(function (name) {
      var a = oldEl.getAttribute(name), b = newEl.getAttribute(name);
      if (a == null || b == null || a === b) return;
      var ca = hex(a), cb = hex(b);
      if (!ca || !cb) return;
      finals.push([name, b]);
      setAttr(newEl, name, a);
      fx.push(function (s) {
        var k = Math.max(0, Math.min(1, s));
        setAttr(newEl, name, "rgb(" + clamp255(ca[0] + (cb[0] - ca[0]) * k) + "," + clamp255(ca[1] + (cb[1] - ca[1]) * k) + "," + clamp255(ca[2] + (cb[2] - ca[2]) * k) + ")");
      });
    });
    if (!fx.length) return null;
    return {
      fx: fx, delay: opt.delay, dur: opt.dur, w: opt.w, zeta: opt.zeta, t0: null,
      end: function () { for (var i = 0; i < finals.length; i++) setAttr(newEl, finals[i][0], finals[i][1]); }
    };
  }

  function shapeList(svg) {
    var out = [];
    var all = svg.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) if (SHAPES[all[i].localName] && !all[i].closest("defs")) out.push(all[i]);
    return out;
  }

  function sameSeq(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i].localName !== b[i].localName) return false;
    return true;
  }

  var GHOST_PROPS = ["fill", "stroke", "stroke-width", "font-family", "font-size", "font-weight", "text-anchor"];

  function makeGhost(el) {
    var c = el.cloneNode(true);
    c.removeAttribute("data-uc-i");
    c.removeAttribute("class");
    var cs = global.getComputedStyle(el);
    GHOST_PROPS.forEach(function (p) { c.style.setProperty(p, cs.getPropertyValue(p)); });
    c.style.pointerEvents = "none";
    c.style.transformBox = "fill-box";
    c.style.transformOrigin = "center";
    return c;
  }

  /* Replace container's <svg> with newSvg, animating old -> new.
     mode "edit": index-matched, tight spring.  mode "switch": per-tag matched,
     staggered, looser spring, unmatched old shapes shatter away, new ones rise in. */
  function morph(container, newSvg, o) {
    o = o || {};
    var mode = o.mode || "edit";
    settle();
    var oldSvg = container.querySelector("svg");
    var canAnimate = oldSvg && !reduced();
    if (!canAnimate) {
      container.innerHTML = "";
      container.appendChild(newSvg);
      return;
    }
    if (oldSvg.getAttribute("viewBox") !== newSvg.getAttribute("viewBox")) {
      // different canvas (e.g. square -> banner): no shape matching, build the new one in
      container.innerHTML = "";
      container.appendChild(newSvg);
      shapeList(newSvg).forEach(function (el, k) { hide(el); riseIn(el, Math.min(450, k * 16)); });
      return;
    }
    var oldS = shapeList(oldSvg), newS = shapeList(newSvg);
    var pairs = [], usedOld = {}, usedNew = {};
    if (mode === "edit" && sameSeq(oldS, newS)) {
      for (var i = 0; i < newS.length; i++) { pairs.push([oldS[i], newS[i]]); usedOld[i] = usedNew[i] = true; }
    } else {
      var buckets = {};
      oldS.forEach(function (el, i) { (buckets[el.localName] = buckets[el.localName] || []).push(i); });
      newS.forEach(function (el, j) {
        var b = buckets[el.localName];
        if (b && b.length) { var i2 = b.shift(); pairs.push([oldS[i2], el]); usedOld[i2] = usedNew[j] = true; }
      });
    }
    var sameBox = oldSvg.getAttribute("viewBox") === newSvg.getAttribute("viewBox");
    var ghostEls = [];
    if (mode === "switch" && sameBox) oldS.forEach(function (el, i) { if (!usedOld[i]) ghostEls.push(makeGhost(el)); });

    // snapshot "first" values into new elements, schedule "play"
    var switching = mode === "switch";
    var p = switching ? { w: 9.5, zeta: 0.58, dur: 1.5 } : { w: 20, zeta: 0.52, dur: 0.9 };
    var textFades = [];
    pairs.forEach(function (pr, k) {
      var tr = buildTrack(pr[0], pr[1], {
        delay: switching ? Math.min(0.28, k * 0.008 + (pr[1].localName === "text" ? 0.05 : 0)) : 0,
        dur: p.dur, w: p.w, zeta: p.zeta
      });
      if (tr) tracks.push(tr);
      if (switching && pr[1].localName === "text" && pr[0].textContent !== pr[1].textContent) textFades.push(pr[1]);
    });

    container.innerHTML = "";
    container.appendChild(newSvg);

    // new shapes with no partner rise in
    var risers = [];
    if (switching) newS.forEach(function (el, j) { if (!usedNew[j]) risers.push(el); });
    risers.forEach(function (el, k) { riseIn(el, 120 + Math.min(300, k * 14)); });
    textFades.forEach(function (el) {
      if (el.animate) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 60, easing: "ease-out" });
    });

    // old shapes with no partner shatter away
    if (ghostEls.length) {
      var layer = document.createElementNS(NS, "g");
      layer.setAttribute("class", "uc-ghosts");
      layer.setAttribute("pointer-events", "none");
      newSvg.appendChild(layer);
      ghostEls.forEach(function (g, k) {
        layer.appendChild(g);
        var dx = (Math.random() - 0.5) * 90, dy = -20 - Math.random() * 60, rot = (Math.random() - 0.5) * 40;
        g.animate([
          { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + dx + "px," + dy + "px) rotate(" + rot + "deg)", opacity: 0 }
        ], { duration: 520, delay: k * 6, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
      });
      ghosts.push(layer);
      global.setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 520 + ghostEls.length * 6 + 40);
    }
    if (!raf && tracks.length) raf = global.requestAnimationFrame(loop);
  }

  /* ---------- draw-on / rise (used by intro and by new shapes) ---------- */
  var EASE_OUT = "cubic-bezier(.2,.9,.25,1.15)";

  function isFullBleed(el) {
    var svg = el.ownerSVGElement;
    if (!svg || el.localName !== "rect") return false;
    var vb = svg.viewBox && svg.viewBox.baseVal;
    var w = parseFloat(el.getAttribute("width")) || 0;
    return vb && vb.width && w >= vb.width * 0.95;
  }

  function hide(el) { el.style.opacity = "0"; }

  function finish(el, anim, cleanup) {
    var done = function () { el.style.opacity = ""; if (cleanup) cleanup(); try { anim.cancel(); } catch (e) {} };
    anim.onfinish = done;
  }

  function riseIn(el, delay) {
    var tag = el.localName;
    if (!el.animate) { el.style.opacity = ""; return; }
    el.style.transformBox = "fill-box";
    var kf, dur = 620, ease = EASE_OUT;
    if (tag === "rect" && !isFullBleed(el)) {
      var w = parseFloat(el.getAttribute("width")) || 0, h = parseFloat(el.getAttribute("height")) || 0;
      if (h >= w) { el.style.transformOrigin = "50% 100%"; kf = [{ transform: "scale(1,0)", opacity: 1 }, { transform: "scale(1,1)", opacity: 1 }]; }
      else { el.style.transformOrigin = "0 50%"; kf = [{ transform: "scale(0,1)", opacity: 1 }, { transform: "scale(1,1)", opacity: 1 }]; }
    } else if (tag === "text") {
      el.style.transformOrigin = "50% 50%"; dur = 480;
      kf = [{ transform: "translateY(5px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }];
    } else if (isFullBleed(el)) {
      dur = 300; ease = "ease-out"; kf = [{ opacity: 0 }, { opacity: 1 }];
    } else {
      el.style.transformOrigin = "50% 50%";
      kf = [{ transform: "scale(.82)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }];
    }
    var a = el.animate(kf, { duration: dur, delay: delay || 0, easing: ease, fill: "both" });
    finish(el, a, function () { el.style.transform = ""; el.style.transformBox = ""; el.style.transformOrigin = ""; });
  }

  function drawOn(el, delay) {
    var len = 0;
    try { len = el.getTotalLength(); } catch (e) {}
    if (!len || !el.animate) return riseIn(el, delay);
    el.style.strokeDasharray = len + " " + len;
    var a = el.animate([
      { strokeDashoffset: len, opacity: 1 },
      { strokeDashoffset: 0, opacity: 1 }
    ], { duration: 700 + Math.min(500, len), delay: delay || 0, easing: "cubic-bezier(.45,.05,.25,1)", fill: "both" });
    finish(el, a, function () { el.style.strokeDasharray = ""; el.style.strokeDashoffset = ""; });
  }

  function reveal(el) {
    var tag = el.localName;
    var fill = el.getAttribute("fill");
    var stroked = el.getAttribute("stroke") && el.getAttribute("stroke") !== "none";
    if ((tag === "line") || ((tag === "polyline" || tag === "path" || tag === "polygon") && (fill === "none" || fill == null && stroked))) {
      drawOn(el, 0);
    } else riseIn(el, 0);
  }

  function prepareIntro(svg) {
    var list = shapeList(svg);
    list.forEach(hide);
    return list;
  }

  /* ---------- beam (CSS-driven) ---------- */
  var beamTimer = 0;
  function beam(pane, on, holdMs) {
    if (!pane) return;
    global.clearTimeout(beamTimer);
    pane.classList.toggle("is-beam", !!on && !reduced());
    if (on && holdMs) beamTimer = global.setTimeout(function () { pane.classList.remove("is-beam"); }, holdMs);
  }

  /* ---------- glitch ---------- */
  var gl = { on: false, raf: 0, level: 0, pane: null, chart: null, off: [], disp: null, turb: null, t0: 0, mode: "", seedT: 0 };
  function glT() { return (gl.chart && gl.chart.querySelector("svg")) || gl.chart || document.body; }
  function glNodes() {
    if (gl.disp) return true;
    gl.disp = document.getElementById("uc-glitch-disp");
    gl.turb = document.getElementById("uc-glitch-turb");
    gl.off = [document.getElementById("uc-glitch-r"), document.getElementById("uc-glitch-b")];
    return !!(gl.disp && gl.turb && gl.off[0]);
  }
  function glApply(level, jitter) {
    if (!glNodes()) return;
    gl.disp.setAttribute("scale", String(Math.round(level * 26 * (jitter ? 0.4 + Math.random() * 0.8 : 1))));
    var dx = level * 6 + (level > 0 ? 0.8 : 0);
    gl.off[0].setAttribute("dx", fmt(dx * (jitter && Math.random() < 0.5 ? -1 : 1)));
    gl.off[1].setAttribute("dx", fmt(-dx));
    if (jitter) gl.turb.setAttribute("seed", String((Math.random() * 90) | 0));
  }
  function glTick(now) {
    gl.raf = 0;
    var el = now - gl.t0;
    var burst = gl.mode === "in" ? 480 : 320;
    if (el < burst) {
      var k = el / burst;
      var lvl = gl.mode === "in" ? (1 - k * 0.7) : (1 - k) * 0.8;
      if (((now / 40) | 0) % 2 === 0 || Math.random() < 0.3) glApply(lvl, true);
      glT().style.transform = "translateX(" + fmt((Math.random() - 0.5) * 8 * lvl) + "px)";
      gl.raf = global.requestAnimationFrame(glTick);
      return;
    }
    glT().style.transform = "";
    if (gl.mode === "in") {
      glApply(0.12, false); // residue: faint fringe stays while the SVG is broken
      gl.level = 0.12;
      scheduleFlicker();
    } else {
      glApply(0, false);
      glT().style.filter = "";
      gl.level = 0;
    }
  }
  function scheduleFlicker() {
    global.clearTimeout(gl.seedT);
    gl.seedT = global.setTimeout(function () {
      if (!gl.on || reduced()) return;
      gl.t0 = performance.now() - 380; gl.mode = "flick";
      var n = 0;
      (function f() {
        if (!gl.on) return;
        glApply(0.3, true);
        if (++n < 4) global.setTimeout(f, 50);
        else { glApply(0.12, false); scheduleFlicker(); }
      })();
    }, 2200 + Math.random() * 1200);
  }
  function glitch(chart, pane, on) {
    if (on === gl.on) return;
    gl.on = on; gl.chart = chart; gl.pane = pane;
    global.clearTimeout(gl.seedT);
    if (gl.raf) { global.cancelAnimationFrame(gl.raf); gl.raf = 0; }
    pane.classList.toggle("is-glitch", on);
    if (reduced()) {
      if (on) { glT().style.filter = "url(#uc-glitch)"; glApply(0.1, false); }
      else { glT().style.filter = ""; glT().style.transform = ""; }
      return;
    }
    if (on) {
      glT().style.filter = "url(#uc-glitch)";
      gl.mode = "in";
    } else {
      gl.mode = "out";
      glT().style.filter = "url(#uc-glitch)";
      glApply(0.8, true);
    }
    gl.t0 = performance.now();
    gl.raf = global.requestAnimationFrame(glTick);
  }

  global.FX = {
    reduced: reduced, spring: spring, morph: morph, settle: settle,
    prepareIntro: prepareIntro, reveal: reveal, beam: beam, glitch: glitch
  };
})(window);
