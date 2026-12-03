/* useless-charts v4 — the chart is the SVG. */
(function () {
  "use strict";

  var starters = window.USELESS_STARTERS || [];
  var DEBOUNCE = 140;
  var LINE_H = 18;

  var els = {
    tabs: document.getElementById("tabs"),
    source: document.getElementById("source"),
    highlight: document.getElementById("highlight"),
    editor: document.getElementById("editor"),
    chart: document.getElementById("chart"),
    pane: document.getElementById("pane-chart"),
    status: document.getElementById("status"),
    copy: document.getElementById("copy"),
    downloadSvg: document.getElementById("download-svg"),
    downloadPng: document.getElementById("download-png"),
    copyLink: document.getElementById("copy-link"),
    reset: document.getElementById("reset"),
    downloadGif: document.getElementById("download-gif")
  };

  var state = {
    id: starters[0] ? starters[0].id : "bar",
    original: "",
    lastGood: "",
    maps: [],
    lit: null,       // { start, end, i }
    hover: null,
    renderTimer: null,
    dragging: false,
    stream: null,
    introEls: null,
    ignoreHash: false
  };

  function starterById(id) {
    for (var i = 0; i < starters.length; i++) if (starters[i].id === id) return starters[i];
    return starters[0] || null;
  }

  function currentStarter() {
    return starterById(state.id);
  }

  /* ---------- SVG parse + line map ---------- */

  function parseSvg(text) {
    var trimmed = String(text || "").trim();
    if (!trimmed) return { ok: false, message: "Nothing to draw yet." };
    var doc = new DOMParser().parseFromString(trimmed, "image/svg+xml");
    var err = doc.querySelector("parsererror");
    if (err) return { ok: false, message: shortError(err.textContent) };
    var svg = doc.documentElement;
    if (!svg || String(svg.localName).toLowerCase() !== "svg") {
      return { ok: false, message: "The root element has to be <svg>." };
    }
    var scripts = svg.querySelectorAll("script");
    for (var i = 0; i < scripts.length; i++) scripts[i].parentNode.removeChild(scripts[i]);
    return { ok: true, svg: svg, doc: doc };
  }

  function shortError(raw) {
    var s = String(raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/Below is a rendering[\s\S]*$/i, "").trim();
    var line = s.match(/line\s+(\d+)/i);
    var msg = s.match(/error[^:]*:\s*(.*)/i);
    var detail = msg ? msg[1].replace(/[.:]+$/, "").trim() : s;
    detail = detail.replace(/error on line \d+ at column \d+:\s*/i, "").replace(/[.:]+$/, "").trim();
    if (detail.length > 80) detail = detail.slice(0, 77) + "…";
    if (line && detail) return "Line " + line[1] + ": " + detail + ".";
    if (detail) return detail + ".";
    return "This SVG isn’t well-formed.";
  }

  function scanTags(source) {
    var tags = [];
    var i = 0;
    var line = 1;
    var n = source.length;

    function skipTo(seq) {
      var end = source.indexOf(seq, i);
      if (end < 0) end = n - seq.length;
      end += seq.length;
      while (i < end && i < n) {
        if (source.charAt(i) === "\n") line++;
        i++;
      }
    }

    while (i < n) {
      var ch = source.charAt(i);
      if (ch === "\n") { line++; i++; continue; }
      if (ch !== "<") { i++; continue; }
      if (source.indexOf("<!--", i) === i) { skipTo("-->"); continue; }
      if (source.indexOf("<![CDATA[", i) === i) { skipTo("]]>"); continue; }
      if (source.indexOf("<?", i) === i) { skipTo("?>"); continue; }
      if (source.indexOf("<!", i) === i) { skipTo(">"); continue; }

      var start = i;
      var startLine = line;
      i++;
      var isClose = source.charAt(i) === "/";
      if (isClose) i++;
      var nameStart = i;
      while (i < n && /[A-Za-z0-9_:-]/.test(source.charAt(i))) i++;
      var name = source.slice(nameStart, i).replace(/^.*:/, "").toLowerCase();
      var quote = "";
      var self = false;
      while (i < n) {
        var c = source.charAt(i);
        if (c === "\n") line++;
        if (quote) {
          if (c === quote) quote = "";
        } else if (c === '"' || c === "'") {
          quote = c;
        } else if (c === ">") {
          self = !isClose && source.charAt(i - 1) === "/";
          i++;
          break;
        }
        i++;
      }
      tags.push({
        kind: isClose ? "close" : (self ? "self" : "open"),
        name: name,
        start: start,
        end: i,
        startLine: startLine,
        endLine: line
      });
    }
    return tags;
  }

  function openingTags(source) {
    var all = scanTags(source);
    var stack = [];
    var opens = [];
    for (var i = 0; i < all.length; i++) {
      var t = all[i];
      if (t.kind === "open") {
        stack.push(t);
        opens.push(t);
      } else if (t.kind === "self") {
        t.blockEndLine = t.endLine;
        opens.push(t);
      } else if (t.kind === "close") {
        for (var k = stack.length - 1; k >= 0; k--) {
          if (stack[k].name === t.name) {
            stack[k].blockEndLine = t.endLine;
            stack.splice(k, 1);
            break;
          }
        }
      }
    }
    for (var j = 0; j < opens.length; j++) {
      if (opens[j].blockEndLine == null) opens[j].blockEndLine = opens[j].endLine;
    }
    return opens;
  }

  function bindMaps(svg, source) {
    var opens = openingTags(source);
    var elsList = [svg].concat(Array.prototype.slice.call(svg.querySelectorAll("*")));
    var maps = [];
    var n = Math.min(opens.length, elsList.length);
    for (var i = 0; i < n; i++) {
      var t = opens[i];
      var el = elsList[i];
      el.setAttribute("data-uc-i", String(i));
      maps.push({
        i: i,
        el: el,
        name: t.name,
        openStart: t.start,
        openEnd: t.end,
        startLine: t.startLine,
        endLine: t.blockEndLine
      });
    }
    return maps;
  }

  function mapByIndex(i) {
    for (var k = 0; k < state.maps.length; k++) if (state.maps[k].i === i) return state.maps[k];
    return null;
  }

  function innermostAtLine(line) {
    var best = null;
    var bestSpan = Infinity;
    for (var i = 0; i < state.maps.length; i++) {
      var m = state.maps[i];
      if (line >= m.startLine && line <= m.endLine) {
        var span = m.endLine - m.startLine;
        if (span < bestSpan) { best = m; bestSpan = span; }
      }
    }
    return best;
  }

  /* ---------- render ---------- */

  function setStatus(msg, ok) {
    els.status.textContent = msg || "";
    els.status.className = "status" + (ok ? " is-ok" : "") + (msg ? "" : " is-empty");
  }

  function renderFrom(text, opts) {
    opts = opts || {};
    var parsed = parseSvg(text);
    if (!parsed.ok) {
      if (!opts.silentStatus) setStatus(parsed.message);
      if (window.FX) FX.glitch(els.chart, els.pane, true);
      return false;
    }
    var svg = parsed.svg;
    // Import into the document so CSS and events apply.
    var imported = document.importNode(svg, true);
    state.maps = bindMaps(imported, text);
    if (window.FX && !opts.instant) {
      FX.morph(els.chart, imported, { mode: opts.mode || "edit" });
      if (!opts.quiet) FX.beam(els.pane, true, opts.mode === "switch" ? 1100 : 650);
    } else {
      els.chart.innerHTML = "";
      els.chart.appendChild(imported);
    }
    if (window.FX) FX.glitch(els.chart, els.pane, false);
    state.lastGood = text;
    if (!opts.keepStatus) setStatus("");
    hookChart(imported);
    applyLit();
    return true;
  }

  function scheduleRender() {
    window.clearTimeout(state.renderTimer);
    state.renderTimer = window.setTimeout(function () {
      renderFrom(els.source.value);
    }, DEBOUNCE);
  }

  /* ---------- syntax highlight overlay ---------- */

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function colorize(escaped) {
    return escaped.replace(
      /(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?)([A-Za-z_][\w:.-]*)([\s\S]*?)(\/?&gt;)/g,
      function (_, cmt, open, name, body, close) {
        if (cmt) return '<span class="tok-cmt">' + cmt + "</span>";
        var b = body.replace(
          /([A-Za-z_:][\w:.-]*)(\s*=\s*)((?:"[\s\S]*?")|(?:'[\s\S]*?'))/g,
          '<span class="tok-attr">$1</span>$2<span class="tok-val">$3</span>'
        );
        return '<span class="tok-tag">' + open + name + "</span>" + b +
          '<span class="tok-tag">' + close + "</span>";
      }
    );
  }

  function paintHighlight() {
    var text = els.source.value;
    var colored = colorize(escapeHtml(text));
    var band = "";
    if (state.lit) {
      var lh = lineHeight();
      var top = (state.lit.start - 1) * lh;
      var height = (state.lit.end - state.lit.start + 1) * lh;
      band = '<span class="lit-band" style="top:' + top + "px;height:" + height + 'px"></span>';
    }
    els.highlight.innerHTML = '<div class="hl-inner">' + band + colored + "</div>";
    syncScroll();
  }

  function syncScroll() {
    els.highlight.scrollTop = els.source.scrollTop;
    els.highlight.scrollLeft = els.source.scrollLeft;
  }

  function lineHeight() {
    var cs = window.getComputedStyle(els.source);
    var lh = parseFloat(cs.lineHeight);
    return lh || LINE_H;
  }

  function paddingTop() {
    return parseFloat(window.getComputedStyle(els.source).paddingTop) || 0;
  }

  function lineFromCaret() {
    var pos = els.source.selectionStart || 0;
    return els.source.value.slice(0, pos).split("\n").length;
  }

  function lineFromMouse(ev) {
    var rect = els.source.getBoundingClientRect();
    var y = ev.clientY - rect.top + els.source.scrollTop - paddingTop();
    var n = Math.floor(y / lineHeight()) + 1;
    var max = els.source.value.split("\n").length;
    if (n < 1) n = 1;
    if (n > max) n = max;
    return n;
  }

  function scrollToLine(line) {
    var lh = lineHeight();
    var top = (line - 3) * lh;
    if (top < 0) top = 0;
    els.source.scrollTop = top;
    syncScroll();
  }

  /* ---------- chart <-> code highlight ---------- */

  function clearHot() {
    var nodes = els.chart.querySelectorAll(".is-hot, .is-lit");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.remove("is-hot");
      nodes[i].classList.remove("is-lit");
    }
  }

  function applyLit() {
    clearHot();
    if (!state.lit) return;
    var m = mapByIndex(state.lit.i);
    if (m && m.el) m.el.classList.add("is-lit");
  }

  function highlightMap(m, scroll) {
    if (!m) return;
    state.lit = { start: m.startLine, end: m.endLine, i: m.i };
    paintHighlight();
    applyLit();
    if (scroll) scrollToLine(m.startLine);
  }

  function hookChart(svg) {
    svg.addEventListener("click", function (ev) {
      if (state.dragging) return;
      var t = ev.target;
      if (!t || t === svg) return;
      var el = t.closest ? t.closest("[data-uc-i]") : t;
      if (!el || el === svg) {
        // click on a child without going to root paper? allow paper rects
        if (t.getAttribute && t.getAttribute("data-uc-i") != null) el = t;
        else return;
      }
      var i = Number(el.getAttribute("data-uc-i"));
      var m = mapByIndex(i);
      if (!m || m.name === "svg") return;
      highlightMap(m, true);
    });

    svg.addEventListener("pointerdown", onPointerDown);
  }

  /* ---------- drag bars and points ---------- */

  function svgPoint(svg, ev) {
    var pt = svg.createSVGPoint();
    pt.x = ev.clientX;
    pt.y = ev.clientY;
    var ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    return pt.matrixTransform(ctm.inverse());
  }

  function formatNum(n, integerPref) {
    if (integerPref) return String(Math.round(n));
    var r = Math.round(n * 10) / 10;
    return String(r);
  }

  function wasInteger(source, openStart, openEnd, attr) {
    var tag = source.slice(openStart, openEnd);
    var re = new RegExp(attr + '\\s*=\\s*["\\\'](-?\\d+)(\\.\\d+)?["\\\']');
    var m = tag.match(re);
    if (!m) return true;
    return !m[2];
  }

  function patchAttr(source, openStart, openEnd, attr, value) {
    var tag = source.slice(openStart, openEnd);
    var re = new RegExp("(\\s" + attr + "\\s*=\\s*)([\"'])([^\"']*)\\2");
    var next;
    if (re.test(tag)) {
      next = tag.replace(re, function (_, p, q) { return p + q + value + q; });
    } else {
      next = tag.replace(/(\/?)\s*>$/, " " + attr + "=\"" + value + "\"$1>");
    }
    return {
      text: source.slice(0, openStart) + next + source.slice(openEnd),
      delta: next.length - tag.length
    };
  }

  function isFullBleedRect(el, svg) {
    if (!svg || !svg.viewBox || !svg.viewBox.baseVal) return false;
    var vb = svg.viewBox.baseVal;
    return (Number(el.getAttribute("width")) || 0) >= vb.width * 0.9 && (Number(el.getAttribute("height")) || 0) >= vb.height * 0.9;
  }

  function onPointerDown(ev) {
    if (ev.button != null && ev.button !== 0) return;
    var el = ev.target;
    if (!el || !el.getAttribute) return;
    var i = el.getAttribute("data-uc-i");
    if (i == null && el.closest) {
      var host = el.closest("[data-uc-i]");
      if (host) { el = host; i = el.getAttribute("data-uc-i"); }
    }
    if (i == null) return;
    var m = mapByIndex(Number(i));
    if (!m) return;
    var name = (el.localName || m.name || "").toLowerCase();
    var drag = null;
    var host = els.chart.querySelector("svg");
    if (el.closest && el.parentNode && el.parentNode.closest && el.parentNode.closest("[transform]")) return;
    if (el.hasAttribute("transform") || el.querySelector("animate, animateTransform, set")) return;
    if (name === "rect" && isFullBleedRect(el, host)) return;
    if (name === "text") {
      drag = { kind: "text", el: el, map: m };
    } else if (name === "rect") {
      var w = Number(el.getAttribute("width")) || 0;
      var h = Number(el.getAttribute("height")) || 0;
      if (w <= 0 && h <= 0) return;
      drag = { kind: h >= w ? "bar-v" : "bar-h", el: el, map: m };
    } else if (name === "circle") {
      drag = { kind: "point", el: el, map: m };
    } else {
      return;
    }

    ev.preventDefault();
    ev.stopPropagation();
    if (window.FX) FX.settle();
    els.pane.classList.add("is-dragging");
    highlightMap(m, true);

    var svg = els.chart.querySelector("svg");
    var source = els.source.value;
    state.dragging = true;
    try { el.setPointerCapture(ev.pointerId); } catch (e) {}

    var intY = wasInteger(source, m.openStart, m.openEnd, drag.kind === "point" ? "cy" : (drag.kind === "bar-v" ? "height" : "width"));
    var intX = wasInteger(source, m.openStart, m.openEnd, drag.kind === "point" ? "cx" : "width");

    var baseY = Number(el.getAttribute("y")) || 0;
    var baseH = Number(el.getAttribute("height")) || 0;
    var baseX = Number(el.getAttribute("x")) || 0;
    var baseW = Number(el.getAttribute("width")) || 0;
    var bottom = baseY + baseH;
    var right = baseX + baseW;

    var start0 = svgPoint(svg, ev);
    var tx0 = Number(el.getAttribute("x")) || 0, ty0 = Number(el.getAttribute("y")) || 0;
    var intTX = wasInteger(source, m.openStart, m.openEnd, "x");
    var intTY = wasInteger(source, m.openStart, m.openEnd, "y");

    function move(e) {
      var p = svgPoint(svg, e);
      var text = els.source.value;
      var mm = mapByIndex(m.i) || m;
      if (drag.kind === "text") {
        var nx = tx0 + p.x - start0.x, ny = ty0 + p.y - start0.y;
        el.setAttribute("x", formatNum(nx, intTX));
        el.setAttribute("y", formatNum(ny, intTY));
        var tx = patchAttr(text, mm.openStart, mm.openEnd, "x", formatNum(nx, intTX));
        var ty = patchAttr(tx.text, mm.openStart, mm.openEnd + tx.delta, "y", formatNum(ny, intTY));
        applySource(ty.text, mm.i);
      } else if (drag.kind === "bar-v") {
        var newH = Math.max(2, bottom - p.y);
        var newY = bottom - newH;
        el.setAttribute("height", formatNum(newH, intY));
        el.setAttribute("y", formatNum(newY, intY));
        var a = patchAttr(text, mm.openStart, mm.openEnd, "height", formatNum(newH, intY));
        var shift = a.delta;
        var b = patchAttr(a.text, mm.openStart, mm.openEnd + shift, "y", formatNum(newY, intY));
        applySource(b.text, mm.i);
      } else if (drag.kind === "bar-h") {
        var newW = Math.max(2, p.x - baseX);
        el.setAttribute("width", formatNum(newW, intX));
        var c = patchAttr(text, mm.openStart, mm.openEnd, "width", formatNum(newW, intX));
        applySource(c.text, mm.i);
      } else if (drag.kind === "point") {
        el.setAttribute("cx", formatNum(p.x, intX));
        el.setAttribute("cy", formatNum(p.y, intY));
        var d = patchAttr(text, mm.openStart, mm.openEnd, "cx", formatNum(p.x, intX));
        var e2 = patchAttr(d.text, mm.openStart, mm.openEnd + d.delta, "cy", formatNum(p.y, intY));
        applySource(e2.text, mm.i);
      }
    }

    function up(e) {
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      svg.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.setTimeout(function () { state.dragging = false; }, 0);
      els.pane.classList.remove("is-dragging");
      // Rebind maps from the current DOM + source without remounting.
      rebind(el, m.i);
    }

    svg.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function applySource(text, keepIndex) {
    els.source.value = text;
    var svg = els.chart.querySelector("svg");
    if (svg) state.maps = bindMaps(svg, text);
    var m = keepIndex != null ? mapByIndex(keepIndex) : null;
    if (m) state.lit = { start: m.startLine, end: m.endLine, i: m.i };
    state.lastGood = text;
    paintHighlight();
  }

  function rebind(el, i) {
    var svg = els.chart.querySelector("svg");
    if (!svg) return;
    state.maps = bindMaps(svg, els.source.value);
    var m = mapByIndex(i);
    if (m) highlightMap(m, false);
  }

  /* ---------- tabs, load, reset, hash ---------- */

  function setSource(text, id, asOriginal, mode) {
    finishStream();
    els.source.value = text;
    if (id) state.id = id;
    if (asOriginal) state.original = text;
    if (mode === "switch") {
      state.lit = null;
      streamCode(text, { duration: 640 });
      renderFrom(text, { mode: "switch" });
    } else if (mode === "intro") {
      state.lit = null;
      renderFrom(text, { instant: true });
      var svg = els.chart.querySelector("svg");
      if (svg && window.FX && !FX.reduced()) {
        state.introEls = FX.prepareIntro(svg);
        FX.beam(els.pane, true);
        streamCode(text, { duration: 2600, intro: true });
      } else paintHighlight();
    } else {
      paintHighlight();
      renderFrom(text, mode === "reset" ? { mode: "edit" } : {});
    }
    markTabs();
  }

  /* ---------- streaming code reveal (AI-response feel) ----------
     The overlay shows a prefix of the source. The last few characters sit in a
     feathered fade (three opacity steps) with a soft ember caret; colour arrives
     as characters leave the edge. Chart shapes are revealed when the stream
     reaches their line. */

  function lineStarts(text) {
    var a = [0];
    for (var i = 0; i < text.length; i++) if (text.charAt(i) === "\n") a.push(i + 1);
    return a;
  }

  function lineOfIndex(starts, idx) {
    var lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= idx) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }

  function paintStream(text, shown, done) {
    var k = 18;
    var cut = Math.max(0, shown - k);
    var main = text.slice(0, cut);
    var tail = text.slice(cut, shown);
    var seg = Math.ceil(tail.length / 3) || 1;
    var html = colorize(escapeHtml(main));
    var ops = [0.9, 0.6, 0.32];
    for (var i = 0; i < 3; i++) {
      var piece = tail.slice(i * seg, (i + 1) * seg);
      if (piece) html += '<span class="stream-fade" style="opacity:' + ops[i] + '">' + escapeHtml(piece) + "</span>";
    }
    if (!done) html += '<span class="stream-caret"></span>';
    els.highlight.innerHTML = '<div class="hl-inner">' + html + "</div>";
    var lh = lineHeight();
    var line = lineOfIndex(state.stream.starts, shown);
    var want = line * lh + paddingTop() - els.source.clientHeight + lh * 3;
    if (want > els.source.scrollTop) els.source.scrollTop = want;
    syncScroll();
    return line;
  }

  function revealUpTo(line) {
    var list = state.introEls;
    if (!list) return;
    for (var i = 0; i < state.maps.length; i++) {
      var m = state.maps[i];
      if (m.done || !m.el || m.startLine > line) continue;
      m.done = true;
      if (list.indexOf(m.el) >= 0) FX.reveal(m.el);
    }
  }

  function finishStream() {
    var st = state.stream;
    if (!st) return;
    state.stream = null;
    if (st.raf) window.cancelAnimationFrame(st.raf);
    if (state.introEls) {
      revealUpTo(1e9);
      state.introEls = null;
    }
    paintHighlight();
    if (window.FX) FX.beam(els.pane, true, 500);
    if (els.source.scrollTop > 0 && !st.manual) {
      try { els.source.scrollTo({ top: 0, behavior: window.FX && FX.reduced() ? "auto" : "smooth" }); } catch (e) { els.source.scrollTop = 0; }
    }
  }

  function streamCode(text, o) {
    if (!window.FX || FX.reduced()) { paintHighlight(); return; }
    var st = { starts: lineStarts(text), raf: 0, t0: 0, manual: false };
    state.stream = st;
    els.source.scrollTop = 0;
    var n = text.length;
    var boundary = /[\s<>"=\/]/;
    function frame(now) {
      if (state.stream !== st) return;
      if (!st.t0) st.t0 = now;
      var p = Math.min(1, (now - st.t0) / o.duration);
      var e = 0.5 * p + 0.5 * (p * p * (3 - 2 * p));
      var target = Math.floor(e * n);
      while (target < n && !boundary.test(text.charAt(target))) target++;
      var line = paintStream(text, Math.min(n, target), false);
      if (o.intro) revealUpTo(line);
      if (p < 1) st.raf = window.requestAnimationFrame(frame);
      else { st.raf = 0; finishStream(); }
    }
    st.raf = window.requestAnimationFrame(frame);
  }

  function isAnimated(text) { return /<(animate|animateTransform|animateMotion|set)\b/.test(text || ""); }

  function loopSeconds(text) {
    var best = 0, re = /\bdur\s*=\s*"([\d.]+)(ms|s)?"/g, m;
    while ((m = re.exec(text))) {
      var v = parseFloat(m[1]) * (m[2] === "ms" ? 0.001 : 1);
      if (v > best) best = v;
    }
    return Math.min(10, Math.max(1, best || 4));
  }

  function markAnim() {
    els.downloadGif.hidden = !isAnimated(els.source.value);
  }

  function markTabs() {
    markAnim();
    var buttons = els.tabs.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      var on = state.id && buttons[i].getAttribute("data-starter") === state.id;
      buttons[i].setAttribute("aria-selected", on ? "true" : "false");
    }
  }

  function buildTabs() {
    els.tabs.innerHTML = "";
    for (var i = 0; i < starters.length; i++) {
      var s = starters[i];
      if (i > 0 && s.group !== starters[i - 1].group) {
        var sep = document.createElement("span");
        sep.className = "tab-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "/";
        els.tabs.appendChild(sep);
      }
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("data-starter", s.id);
      b.textContent = s.label;
      b.addEventListener("click", (function (st) {
        return function () {
          setSource(st.svg, st.id, true, "switch");
          writeHash("");
        };
      })(s));
      els.tabs.appendChild(b);
    }
  }

  function reset() {
    var text = state.original || (currentStarter() && currentStarter().svg) || "";
    setSource(text, state.id, false, "reset");
    setStatus("Reset.", true);
  }

  /* ---------- exports ---------- */

  function filename(ext) {
    var s = currentStarter();
    var base = (s && s.file) ? s.file.replace(/\.svg$/, "") : "chart";
    return base + ext;
  }

  function downloadBlob(name, blob) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 500);
  }

  function copyText(text, okMsg) {
    function done() { setStatus(okMsg, true); }
    function fail() { setStatus("Couldn’t copy."); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        fallbackCopy(text) ? done() : fail();
      });
    } else {
      fallbackCopy(text) ? done() : fail();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  function copySvg() {
    copyText(els.source.value, "Copied.");
  }

  function downloadSvg() {
    var text = els.source.value;
    downloadBlob(filename(".svg"), new Blob([text], { type: "image/svg+xml" }));
    setStatus("Saved " + filename(".svg") + ".", true);
  }

  function svgSize(svg, text) {
    var w = Number(svg && svg.getAttribute("width")) || 0;
    var h = Number(svg && svg.getAttribute("height")) || 0;
    var vb = (svg && svg.getAttribute("viewBox")) || (text.match(/viewBox="([^"]+)"/) || [])[1];
    if ((!w || !h) && vb) {
      var p = vb.trim().split(/[\s,]+/);
      if (p.length === 4) {
        if (!w) w = Number(p[2]);
        if (!h) h = Number(p[3]);
      }
    }
    return { width: w || 640, height: h || 400 };
  }

  /* An SVG drawn as an image cannot see the page's fonts, so exports carry
     the fonts they use inside the SVG itself (data URIs from fonts-data.js). */
  function embedFonts(text) {
    var fonts = window.UC_FONTS || [];
    var css = "";
    for (var i = 0; i < fonts.length; i++) {
      var f = fonts[i];
      if (text.indexOf(f.family) < 0) continue;
      css += "@font-face{font-family:'" + f.family + "';font-weight:" + f.weight + ";src:url(" + f.uri + ") format('woff');}";
    }
    if (!css) return text;
    return text.replace(/<svg\b[^>]*>/, function (tag) { return tag + "<defs><style>" + css + "</style></defs>"; });
  }

  function fontsReady() {
    var fonts = window.UC_FONTS || [];
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(fonts.map(function (f) { return document.fonts.load(f.weight + " 20px '" + f.family + "'"); })).catch(function () {});
  }

  function loadSvgImage(text) {
    return new Promise(function (resolve, reject) {
      var blob = new Blob([embedFonts(text)], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () { resolve({ img: img, url: url }); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("rasterize")); };
      img.src = url;
    });
  }

  function sleep(ms) { return new Promise(function (r) { window.setTimeout(r, ms); }); }

  /* PNG at the template's true pixel size (the SVG's width/height, else its viewBox). */
  function downloadPng() {
    var text = state.lastGood || els.source.value;
    var parsed = parseSvg(text);
    if (!parsed.ok) {
      setStatus("Can\u2019t export: " + parsed.message);
      return;
    }
    var size = svgSize(parsed.svg, text);
    fontsReady().then(function () { return loadSvgImage(text); }).then(function (r) {
      return (r.img.decode ? r.img.decode().catch(function () {}) : Promise.resolve()).then(function () {
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(size.width);
        canvas.height = Math.round(size.height);
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#f1e4cc";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(r.img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(r.url);
        canvas.toBlob(function (png) {
          if (!png) { setStatus("Couldn\u2019t build a PNG."); return; }
          downloadBlob(filename(".png"), png);
          setStatus("Saved " + filename(".png") + " (" + canvas.width + "\u00d7" + canvas.height + ").", true);
        }, "image/png");
      });
    }).catch(function () { setStatus("Couldn\u2019t rasterize this SVG."); });
  }

  /* GIF of an animated SVG. An SVG drawn as an image does not play its animation
     on a canvas, so we step it by hand: park a live copy off-screen, pause it,
     jump to each frame time, read the animated values back (animVal / computed
     style), bake them into a plain static SVG, draw that, and encode with gif.js. */
  var ANIM_TAGS = /^(animate|animateTransform|animateMotion|set)$/;

  function nextFrame() {
    return new Promise(function (r) {
      var done = false;
      function fin() { if (!done) { done = true; r(); } }
      window.requestAnimationFrame(function () { window.requestAnimationFrame(fin); });
      window.setTimeout(fin, 120);
    });
  }

  function bake(host) {
    var clone = host.cloneNode(true);
    var live = host.querySelectorAll("*");
    var copy = clone.querySelectorAll("*");
    var kill = [];
    for (var i = 0; i < live.length; i++) {
      var a = live[i];
      if (!ANIM_TAGS.test(a.localName)) continue;
      kill.push(copy[i]);
      var tgt = a.parentNode, ctgt = copy[i].parentNode;
      var name = a.getAttribute("attributeName");
      if (a.localName === "animateTransform") {
        var list = tgt.transform && tgt.transform.animVal;
        if (list && list.numberOfItems) {
          var m = new DOMMatrix();
          for (var q = 0; q < list.numberOfItems; q++) m.multiplySelf(list.getItem(q).matrix);
          ctgt.setAttribute("transform", "matrix(" + [m.a, m.b, m.c, m.d, m.e, m.f].join(" ") + ")");
        }
      } else if (name) {
        var v = null;
        try {
          var prop = tgt[name];
          if (prop && prop.animVal && prop.animVal.value != null) v = prop.animVal.value;
        } catch (e) {}
        if (v == null) v = window.getComputedStyle(tgt).getPropertyValue(name);
        if (v !== "" && v != null) ctgt.setAttribute(name, String(v));
      }
    }
    kill.forEach(function (k) { if (k.parentNode) k.parentNode.removeChild(k); });
    return new XMLSerializer().serializeToString(clone);
  }

  var gifBusy = false;
  function downloadGif() {
    if (gifBusy) return;
    var text = state.lastGood || els.source.value;
    var parsed = parseSvg(text);
    if (!parsed.ok) { setStatus("Can\u2019t export: " + parsed.message); return; }
    if (!isAnimated(text)) { setStatus("No animation in this SVG."); return; }
    var size = svgSize(parsed.svg, text);
    var scale = Math.min(1, 720 / size.width);
    var w = Math.round(size.width * scale), h = Math.round(size.height * scale);
    var loop = loopSeconds(text);
    var fps = 12.5, n = Math.round(loop * fps);
    gifBusy = true;
    els.downloadGif.disabled = true;
    setStatus("Recording GIF\u2026", true);

    var holder = document.createElement("div");
    holder.setAttribute("aria-hidden", "true");
    holder.style.cssText = "position:fixed;left:-10000px;top:0;width:" + w + "px;height:" + h + "px;overflow:hidden;pointer-events:none";
    var host = document.importNode(parsed.svg, true);
    holder.appendChild(host);
    document.body.appendChild(holder);
    try { host.pauseAnimations(); } catch (e) {}

    var canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext("2d", { willReadFrequently: true });
    var frames = [];

    function grab(i) {
      if (i >= n) return Promise.resolve();
      host.setCurrentTime(i / fps);
      return nextFrame().then(function () {
        return loadSvgImage(bake(host));
      }).then(function (r) {
        ctx.fillStyle = "#f1e4cc";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(r.img, 0, 0, w, h);
        URL.revokeObjectURL(r.url);
        frames.push(ctx.getImageData(0, 0, w, h));
        setStatus("Recording GIF\u2026 " + Math.round(((i + 1) / n) * 100) + "%", true);
        return grab(i + 1);
      });
    }

    fontsReady().then(function () { return grab(0); }).then(function () {
      setStatus("Encoding GIF\u2026", true);
      return sleep(30);
    }).then(function () {
      var bytes = window.UCGif.encode(frames, w, h, Math.round(100 / fps));
      downloadBlob(filename(".gif"), new Blob([bytes], { type: "image/gif" }));
      setStatus("Saved " + filename(".gif") + " (" + w + "\u00d7" + h + ", " + n + " frames, " + Math.round(bytes.length / 1024) + " KB).", true);
    }).catch(function (err) {
      if (window.console) console.error("GIF export failed:", err);
      setStatus("Couldn\u2019t record the GIF.");
    }).then(function () {
      if (holder.parentNode) holder.parentNode.removeChild(holder);
      gifBusy = false;
      els.downloadGif.disabled = false;
    });
  }

  /* ---------- share hash (optional, deflate) ---------- */

  function toB64Url(bytes) {
    var s = "";
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromB64Url(str) {
    var b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function deflate(text) {
    if (!window.CompressionStream) return Promise.resolve(null);
    var cs = new CompressionStream("deflate-raw");
    var stream = new Blob([new TextEncoder().encode(text)]).stream().pipeThrough(cs);
    return new Response(stream).arrayBuffer().then(function (buf) {
      return toB64Url(new Uint8Array(buf));
    });
  }

  function inflate(b64) {
    if (!window.DecompressionStream) return Promise.resolve(null);
    var ds = new DecompressionStream("deflate-raw");
    var stream = new Blob([fromB64Url(b64)]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (buf) {
      return new TextDecoder().decode(buf);
    });
  }

  function writeHash(hash) {
    state.ignoreHash = true;
    var url = location.href.split("#")[0] + (hash || "");
    if (history.replaceState) history.replaceState(null, "", url);
    else location.hash = hash.replace(/^#/, "");
    window.setTimeout(function () { state.ignoreHash = false; }, 0);
  }

  function copyLink() {
    var text = els.source.value;
    var base = location.href.split("#")[0];
    deflate(text).then(function (d) {
      var url;
      if (d) url = base + "#s=" + d;
      else url = base + "#u=" + encodeURIComponent(text);
      writeHash(url.indexOf("#") >= 0 ? url.slice(url.indexOf("#")) : "");
      copyText(url, "Link copied.");
    }).catch(function () {
      var url = base + "#u=" + encodeURIComponent(text);
      writeHash("#u=" + encodeURIComponent(text));
      copyText(url, "Link copied.");
    });
  }

  function loadFromHash() {
    var raw = location.hash || "";
    if (raw.charAt(0) === "#") raw = raw.slice(1);
    if (!raw) return Promise.resolve(false);
    if (raw.indexOf("s=") === 0) {
      return inflate(raw.slice(2)).then(function (text) {
        if (!text) return false;
        state.id = "";
        setSource(text, "", true);
        return true;
      }).catch(function () { return false; });
    }
    if (raw.indexOf("u=") === 0) {
      try {
        var text = decodeURIComponent(raw.slice(2));
        state.id = "";
        setSource(text, "", true);
        return Promise.resolve(true);
      } catch (e) {
        return Promise.resolve(false);
      }
    }
    return Promise.resolve(false);
  }

  /* ---------- events ---------- */

  function onInput() {
    if (state.stream) { state.stream.manual = true; finishStream(); }
    paintHighlight();
    markTabs();
    scheduleRender();
  }

  function onCodeMove(ev) {
    if (state.dragging) return;
    var line = ev.type === "mousemove" ? lineFromMouse(ev) : lineFromCaret();
    var m = innermostAtLine(line);
    clearHot();
    if (state.lit) applyLit();
    if (m && m.el && (!state.lit || m.i !== state.lit.i)) m.el.classList.add("is-hot");
  }

  function boot() {
    buildTabs();
    els.source.addEventListener("input", onInput);
    els.source.addEventListener("scroll", syncScroll);
    els.source.addEventListener("keydown", function (ev) {
      if (ev.key === "Tab") {
        ev.preventDefault();
        var ta = els.source;
        var a = ta.selectionStart;
        var b = ta.selectionEnd;
        var v = ta.value;
        ta.value = v.slice(0, a) + "  " + v.slice(b);
        ta.selectionStart = ta.selectionEnd = a + 2;
        onInput();
      }
    });
    els.source.addEventListener("keyup", onCodeMove);
    els.source.addEventListener("click", onCodeMove);
    els.source.addEventListener("mousemove", onCodeMove);
    els.copy.addEventListener("click", copySvg);
    els.downloadSvg.addEventListener("click", downloadSvg);
    els.downloadPng.addEventListener("click", downloadPng);
    els.downloadGif.addEventListener("click", downloadGif);
    els.copyLink.addEventListener("click", copyLink);
    els.reset.addEventListener("click", reset);
    window.addEventListener("hashchange", function () {
      if (state.ignoreHash) return;
      loadFromHash();
    });

    var first = starters[0];
    loadFromHash().then(function (fromHash) {
      if (!fromHash && first) setSource(first.svg, first.id, true, "intro");
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
