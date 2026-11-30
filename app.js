/* useless-charts
   Official-looking charts for data nobody asked for.
   Charts are drawn as SVG in this file. No libraries, no server. */

(function () {
  "use strict";

  var SITE_URL = "https://uselesssoso.github.io/useless-charts/";
  var PAPER = "#fdfcf9";
  var INK = "#1a1a1a";
  var INK2 = "rgba(26, 26, 26, 0.56)";
  var RULE = "rgba(70, 70, 70, 0.22)";
  var FONT = '"Courier Prime", "Courier New", Courier, ui-monospace, monospace';
  var CELL = 22;

  var PALETTE = [
    "#3d4a56",
    "#6b3f38",
    "#4a5a3c",
    "#3d5554",
    "#5c4a36",
    "#4a3f55",
    "#5a3d4a",
    "#2f3f4f"
  ];

  var PRESETS = [
    {
      id: "workday",
      type: "bar",
      title: "Where my workday went",
      subtitle: "Hours, allegedly.",
      footnote: "Source: a feeling, uncorrected.",
      rows: [
        { label: "Meetings about meetings", value: 3.2 },
        { label: "Finding the meeting link", value: 1.4 },
        { label: "Waiting for the build", value: 2.1 },
        { label: "Actual work", value: 0.8 }
      ]
    },
    {
      id: "monday",
      type: "line",
      title: "Things I said I'd do Monday",
      subtitle: "Remaining optimism, by afternoon.",
      footnote: "Source: the list I wrote on Sunday.",
      rows: [
        { label: "Mon", value: 12 },
        { label: "Tue", value: 9 },
        { label: "Wed", value: 5 },
        { label: "Thu", value: 2 },
        { label: "Fri", value: 0 }
      ]
    },
    {
      id: "quick-question",
      type: "pie",
      title: "What \"quick question\" means",
      subtitle: "As measured in wall-clock time.",
      footnote: "Source: every afternoon this month.",
      rows: [
        { label: "A 45-minute meeting", value: 40 },
        { label: "A meeting about a typo", value: 22 },
        { label: "\"Can you just hop on?\"", value: 27 },
        { label: "An actual quick question", value: 11 }
      ]
    },
    {
      id: "estimate",
      type: "bar",
      title: "Confidence in the estimate",
      subtitle: "Percent, declining on contact with reality.",
      footnote: "Source: the same ticket, four days later.",
      rows: [
        { label: "When I wrote it", value: 92 },
        { label: "After lunch", value: 61 },
        { label: "After the first review", value: 28 },
        { label: "After the fourth \"small change\"", value: 6 }
      ]
    },
    {
      id: "standup",
      type: "pie",
      title: "Where the standup went",
      subtitle: "Fifteen minutes, in theory.",
      footnote: "Source: the calendar, which still believes us.",
      rows: [
        { label: "Updates nobody asked for", value: 38 },
        { label: "Blockers that are not blockers", value: 28 },
        { label: "Waiting for someone \"one minute away\"", value: 22 },
        { label: "The actual standup", value: 12 }
      ]
    },
    {
      id: "tabs",
      type: "line",
      title: "Open tabs, by the hour",
      subtitle: "A rising action, then a small collapse.",
      footnote: "Source: the browser, which has given up.",
      rows: [
        { label: "9am", value: 8 },
        { label: "11am", value: 23 },
        { label: "1pm", value: 41 },
        { label: "3pm", value: 67 },
        { label: "5pm", value: 14 }
      ]
    },
    {
      id: "prompt",
      type: "bar",
      title: "A \"quick\" assist from a model",
      subtitle: "Minutes, not counting the sigh.",
      footnote: "Source: one task I still did myself.",
      rows: [
        { label: "Writing the prompt", value: 8 },
        { label: "Rewriting the prompt", value: 14 },
        { label: "Editing the output", value: 19 },
        { label: "Doing it myself anyway", value: 25 }
      ]
    },
    {
      id: "thread",
      type: "pie",
      title: "People who needed to be on the thread",
      subtitle: "Heads, not including the mailing list.",
      footnote: "Source: I am still on this thread.",
      rows: [
        { label: "Needed", value: 2 },
        { label: "Added as \"FYI\"", value: 11 },
        { label: "Me, added late", value: 1 },
        { label: "The person who started it and left", value: 1 }
      ]
    },
    {
      id: "calendar",
      type: "bar",
      title: "Calendar versus reality",
      subtitle: "Hours I had, and hours I kept.",
      footnote: "Source: a Tuesday that was supposed to be quiet.",
      rows: [
        { label: "Focus time (blocked)", value: 5 },
        { label: "Focus time (survived)", value: 0.6 },
        { label: "\"Quick syncs\"", value: 4.5 },
        { label: "Lunch that was a meeting", value: 1 }
      ]
    },
    {
      id: "demo",
      type: "pie",
      title: "Reasons the demo failed",
      subtitle: "One room, several theories.",
      footnote: "Source: it worked an hour ago.",
      rows: [
        { label: "The environment we did not test", value: 35 },
        { label: "The wifi", value: 22 },
        { label: "A typo in the script", value: 10 },
        { label: "It worked on my machine", value: 33 }
      ]
    },
    {
      id: "mute",
      type: "bar",
      title: "Notifications I meant to mute",
      subtitle: "Count, by the end of the week.",
      footnote: "Source: the badge I stopped seeing.",
      rows: [
        { label: "Email", value: 84 },
        { label: "Chat", value: 131 },
        { label: "Calendar pings", value: 22 },
        { label: "The one I actually needed", value: 1 }
      ]
    },
    {
      id: "sideproject",
      type: "line",
      title: "Enthusiasm for the side project",
      subtitle: "Not to be confused with progress.",
      footnote: "Source: the rewrite in June.",
      rows: [
        { label: "Jan", value: 80 },
        { label: "Feb", value: 54 },
        { label: "Mar", value: 38 },
        { label: "Apr", value: 21 },
        { label: "May", value: 14 },
        { label: "Jun", value: 91 }
      ]
    },
    {
      id: "drafts",
      type: "line",
      title: "Drafts of the same message",
      subtitle: "Words, then fewer words, then regret.",
      footnote: "Source: still unsent, in another window.",
      rows: [
        { label: "Draft 1", value: 86 },
        { label: "Draft 2", value: 54 },
        { label: "Draft 3", value: 21 },
        { label: "Sent", value: 8 },
        { label: "Afterthought", value: 34 }
      ]
    },
    {
      id: "optimized",
      type: "pie",
      title: "What I optimized this week",
      subtitle: "Effort, in no particular order of importance.",
      footnote: "Source: my commits, read charitably.",
      rows: [
        { label: "The wrong thing, thoroughly", value: 44 },
        { label: "The right thing, briefly", value: 16 },
        { label: "Renaming files", value: 24 },
        { label: "Looking at a dashboard", value: 16 }
      ]
    },
    {
      id: "battery",
      type: "bar",
      title: "Things that should last a full day",
      subtitle: "Percent remaining, 3:17pm.",
      footnote: "Source: I brought a charger, eventually.",
      rows: [
        { label: "Laptop", value: 38 },
        { label: "Headphones", value: 12 },
        { label: "Will to attend optional meetings", value: 4 },
        { label: "The warning I ignored", value: 91 }
      ]
    }
  ];

  var measureCtx = document.createElement("canvas").getContext("2d");

  var state = {
    presetId: PRESETS[0].id,
    type: PRESETS[0].type,
    title: PRESETS[0].title,
    subtitle: PRESETS[0].subtitle,
    footnote: PRESETS[0].footnote,
    rows: cloneRows(PRESETS[0].rows)
  };

  var els = {
    figure: document.getElementById("figure"),
    source: document.getElementById("source"),
    types: document.getElementById("types"),
    shuffle: document.getElementById("shuffle"),
    title: document.getElementById("title-input"),
    subtitle: document.getElementById("subtitle-input"),
    footnote: document.getElementById("source-input"),
    rowBody: document.getElementById("row-body"),
    addRow: document.getElementById("add-row"),
    dlSvg: document.getElementById("dl-svg"),
    dlPng: document.getElementById("dl-png"),
    copySvg: document.getElementById("copy-svg"),
    status: document.getElementById("status"),
    share: document.getElementById("share-x")
  };

  /* ---------- helpers ---------- */

  function cloneRows(rows) {
    return rows.map(function (row, i) {
      return {
        label: row.label,
        value: row.value,
        color: row.color || PALETTE[i % PALETTE.length]
      };
    });
  }

  function applyPreset(preset) {
    state.presetId = preset.id;
    state.type = preset.type;
    state.title = preset.title;
    state.subtitle = preset.subtitle;
    state.footnote = preset.footnote;
    state.rows = cloneRows(preset.rows);
  }

  function escapeXml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function measure(text, size, weight, italic) {
    var style = (italic ? "italic " : "") + (weight || 400) + " " + size + "px " + FONT;
    measureCtx.font = style;
    return measureCtx.measureText(String(text)).width;
  }

  function n(value) {
    return Math.round(Number(value) * 100) / 100;
  }

  function formatNumber(value) {
    if (!isFinite(value)) return "0";
    var rounded = Math.round(value * 1000) / 1000;
    if (Object.is(rounded, -0)) rounded = 0;
    return String(rounded);
  }

  function parseNumber(raw) {
    var n = parseFloat(String(raw).replace(/,/g, ""));
    return isFinite(n) ? n : 0;
  }

  function slugify(text) {
    var slug = String(text)
      .toLowerCase()
      .replace(/["']/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug || "useless-chart";
  }

  function wrapText(text, size, maxWidth, weight) {
    var words = String(text).split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    var lines = [];
    var current = words[0];
    for (var i = 1; i < words.length; i++) {
      var trial = current + " " + words[i];
      if (measure(trial, size, weight) <= maxWidth) {
        current = trial;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  }

  function niceNum(range, round) {
    if (range <= 0) return 1;
    var exp = Math.floor(Math.log10(range));
    var f = range / Math.pow(10, exp);
    var nf;
    if (round) {
      if (f < 1.5) nf = 1;
      else if (f < 3) nf = 2;
      else if (f < 7) nf = 5;
      else nf = 10;
    } else {
      if (f <= 1) nf = 1;
      else if (f <= 2) nf = 2;
      else if (f <= 5) nf = 5;
      else nf = 10;
    }
    return nf * Math.pow(10, exp);
  }

  function niceTicks(min, max, count) {
    if (min === max) {
      if (min === 0) max = 1;
      else if (min > 0) {
        min = 0;
      } else {
        max = 0;
      }
    }
    if (min > 0 && min / max < 0.4) min = 0;
    var range = niceNum(max - min, false);
    var step = niceNum(range / (count - 1), true);
    var niceMin = Math.floor(min / step) * step;
    var niceMax = Math.ceil(max / step) * step;
    var ticks = [];
    var n = Math.round((niceMax - niceMin) / step);
    for (var i = 0; i <= n; i++) {
      var v = Math.round((niceMin + i * step) * 1e10) / 1e10;
      ticks.push(v);
    }
    return { min: niceMin, max: niceMax, ticks: ticks };
  }

  function indent(lines, spaces) {
    var pad = new Array(spaces + 1).join(" ");
    return lines.map(function (line) {
      return line === "" ? "" : pad + line;
    });
  }

  function textEl(x, y, content, opts) {
    opts = opts || {};
    var attrs = [
      'x="' + Number(x.toFixed(2)) + '"',
      'y="' + Number(y.toFixed(2)) + '"'
    ];
    if (opts.anchor) attrs.push('text-anchor="' + opts.anchor + '"');
    if (opts.size) attrs.push('font-size="' + opts.size + '"');
    if (opts.weight) attrs.push('font-weight="' + opts.weight + '"');
    if (opts.italic) attrs.push('font-style="italic"');
    if (opts.fill) attrs.push('fill="' + opts.fill + '"');
    if (opts.edit) attrs.push('data-edit="' + escapeXml(opts.edit) + '"');
    return "<text " + attrs.join(" ") + ">" + escapeXml(content) + "</text>";
  }

  function piePercents(rows) {
    var total = 0;
    var values = rows.map(function (row) {
      var v = Math.max(0, row.value);
      total += v;
      return v;
    });
    if (total <= 0) {
      return values.map(function () { return 0; });
    }
    var raw = values.map(function (v) { return (v / total) * 100; });
    var rounded = raw.map(function (v) { return Math.round(v); });
    var diff = 100 - rounded.reduce(function (a, b) { return a + b; }, 0);
    var biggest = 0;
    for (var i = 1; i < raw.length; i++) {
      if (raw[i] > raw[biggest]) biggest = i;
    }
    rounded[biggest] += diff;
    return rounded;
  }

  /* ---------- chart drawing ---------- */

  function chartSize() {
    var isCard = document.body.classList.contains("is-card");
    var width = isCard ? 1068 : 924;
    var height = isCard ? 400 : 430;
    return { width: width, height: height };
  }

  function headerBlock(width) {
    var lines = [];
    var y = 28;
    var titleSize = 20;
    var subSize = 14;
    var titleLines = wrapText(state.title || "Untitled", titleSize, width, 700);
    titleLines.forEach(function (line, i) {
      lines.push(textEl(0, y, line, {
        size: titleSize,
        weight: 700,
        edit: i === 0 ? "title" : null
      }));
      y += 24;
    });
    if (state.subtitle) {
      var subLines = wrapText(state.subtitle, subSize, width, 400);
      subLines.forEach(function (line, i) {
        lines.push(textEl(0, y, line, {
          size: subSize,
          italic: true,
          fill: INK2,
          edit: i === 0 ? "subtitle" : null
        }));
        y += 20;
      });
    }
    return { lines: lines, y: y + 10 };
  }

  function drawGrid(width, height) {
    var lines = [];
    lines.push('<rect width="' + width + '" height="' + height + '" fill="' + PAPER + '"/>');
    var grid = [];
    for (var x = 0; x <= width; x += CELL) {
      grid.push('M' + x + ' 0 V' + height);
    }
    for (var y = 0; y <= height; y += CELL) {
      grid.push('M0 ' + y + ' H' + width);
    }
    lines.push(
      '<path d="' + grid.join(" ") + '" fill="none" stroke="' + RULE + '" stroke-width="0.6"/>'
    );
    return lines;
  }

  function drawBar(width, height) {
    var parts = [];
    var header = headerBlock(width);
    parts = parts.concat(header.lines);

    var rows = state.rows;
    var n = Math.max(rows.length, 1);
    var labelSize = 13;
    var valueSize = 13;
    var footnoteSpace = state.footnote ? 28 : 12;
    var plotTop = n(header.y);
    var plotBottom = n(height - footnoteSpace - 28);
    var plotHeight = Math.max(plotBottom - plotTop, 80);
    var rowH = plotHeight / n;
    var barH = Math.min(28, Math.max(12, rowH * 0.46));

    var labelWidths = rows.map(function (row) {
      return Math.max.apply(null, wrapText(row.label, labelSize, 280, 400).map(function (line) {
        return measure(line, labelSize, 400);
      }).concat([0]));
    });
    var labelCol = Math.min(300, Math.max(120, Math.max.apply(null, labelWidths.concat([80])) + 8));
    var valueCol = 56;
    var plotLeft = n(labelCol + 12);
    var plotRight = n(width - valueCol);
    var plotW = Math.max(40, plotRight - plotLeft);

    var maxVal = 0;
    rows.forEach(function (row) {
      if (row.value > maxVal) maxVal = row.value;
    });
    var scale = niceTicks(0, Math.max(maxVal, 0), 5);
    var ticks = scale.ticks;

    ticks.forEach(function (tick) {
      var x = plotLeft + (tick / (scale.max || 1)) * plotW;
      parts.push(
        '<line x1="' + x.toFixed(2) + '" y1="' + plotTop + '" x2="' + x.toFixed(2) +
        '" y2="' + plotBottom + '" stroke="' + RULE + '" stroke-width="1"/>'
      );
      parts.push(textEl(x, plotBottom + 18, formatNumber(tick), {
        size: 11,
        fill: INK2,
        anchor: "middle"
      }));
    });

    parts.push(
      '<line x1="' + plotLeft + '" y1="' + plotBottom + '" x2="' + plotRight +
      '" y2="' + plotBottom + '" stroke="' + INK + '" stroke-width="1.2"/>'
    );

    rows.forEach(function (row, i) {
      var cy = plotTop + rowH * i + rowH / 2;
      var labelLines = wrapText(row.label, labelSize, labelCol, 400);
      var startY = cy - ((labelLines.length - 1) * 15) / 2 + 4;
      labelLines.forEach(function (line, li) {
        parts.push(textEl(0, startY + li * 15, line, {
          size: labelSize,
          edit: "label:" + i
        }));
      });
      var w = (Math.max(0, row.value) / (scale.max || 1)) * plotW;
      var y = cy - barH / 2;
      parts.push(
        '<rect x="' + n(plotLeft) + '" y="' + y.toFixed(2) + '" width="' +
        Math.max(0, w).toFixed(2) + '" height="' + barH.toFixed(2) + '" fill="' +
        escapeXml(row.color) + '"/>'
      );
      parts.push(textEl(plotRight + 10, cy + 4, formatNumber(row.value), {
        size: valueSize,
        edit: "value:" + i
      }));
    });

    if (state.footnote) {
      parts.push(textEl(0, height - 10, state.footnote, {
        size: 12,
        italic: true,
        fill: INK2,
        edit: "footnote"
      }));
    }
    return parts;
  }

  function drawLine(width, height) {
    var parts = [];
    var header = headerBlock(width);
    parts = parts.concat(header.lines);

    var rows = state.rows;
    var n = Math.max(rows.length, 1);
    var footnoteSpace = state.footnote ? 28 : 12;
    var plotTop = n(header.y + 4);
    var plotBottom = n(height - footnoteSpace - 52);
    var labelSize = 12;

    var yVals = rows.map(function (row) { return row.value; });
    var minVal = yVals.length ? Math.min.apply(null, yVals) : 0;
    var maxVal = yVals.length ? Math.max.apply(null, yVals) : 1;
    var scale = niceTicks(minVal, maxVal, 5);

    var yLabelW = Math.max.apply(null, scale.ticks.map(function (t) {
      return measure(formatNumber(t), 11, 400);
    }).concat([16]));
    var plotLeft = n(yLabelW + 16);
    var plotRight = n(width - 8);
    var plotW = Math.max(40, plotRight - plotLeft);

    scale.ticks.forEach(function (tick) {
      var y = plotBottom - ((tick - scale.min) / (scale.max - scale.min || 1)) * (plotBottom - plotTop);
      parts.push(
        '<line x1="' + plotLeft + '" y1="' + y.toFixed(2) + '" x2="' + plotRight +
        '" y2="' + y.toFixed(2) + '" stroke="' + RULE + '" stroke-width="1"/>'
      );
      parts.push(textEl(plotLeft - 10, y + 4, formatNumber(tick), {
        size: 11,
        fill: INK2,
        anchor: "end"
      }));
    });

    parts.push(
      '<line x1="' + plotLeft + '" y1="' + plotBottom + '" x2="' + plotRight +
      '" y2="' + plotBottom + '" stroke="' + INK + '" stroke-width="1.2"/>'
    );
    parts.push(
      '<line x1="' + plotLeft + '" y1="' + plotTop + '" x2="' + plotLeft +
      '" y2="' + plotBottom + '" stroke="' + INK + '" stroke-width="1.2"/>'
    );

    var coords = rows.map(function (row, i) {
      var x = n === 1 ? (plotLeft + plotW / 2) : plotLeft + (i / (n - 1)) * plotW;
      var y = plotBottom - ((row.value - scale.min) / (scale.max - scale.min || 1)) * (plotBottom - plotTop);
      return { x: x, y: y, row: row, i: i };
    });

    if (coords.length > 1) {
      var d = coords.map(function (c, i) {
        return (i === 0 ? "M" : "L") + c.x.toFixed(2) + " " + c.y.toFixed(2);
      }).join(" ");
      parts.push(
        '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linejoin="miter" stroke-linecap="butt"/>'
      );
    }

    coords.forEach(function (c) {
      var s = 5;
      parts.push(
        '<rect x="' + (c.x - s / 2).toFixed(2) + '" y="' + (c.y - s / 2).toFixed(2) +
        '" width="' + s + '" height="' + s + '" fill="' + escapeXml(c.row.color) +
        '" stroke="' + PAPER + '" stroke-width="1"/>'
      );
      var isFirst = c.i === 0;
      var isLast = c.i === n - 1;
      var anchor = isFirst ? "start" : isLast ? "end" : "middle";
      var slot = plotW / Math.max(n - 1, 1);
      var allowed = Math.max(72, (isFirst || isLast ? slot * 0.95 : slot * 0.9));
      var labelLines = wrapText(c.row.label, labelSize, allowed, 400);
      if (labelLines.length > 2) {
        var rest = labelLines.slice(1).join(" ");
        while (rest.length && measure(rest + "…", labelSize, 400) > allowed) {
          rest = rest.slice(0, -1);
        }
        labelLines = [labelLines[0], rest + "…"];
      }
      labelLines.forEach(function (line, li) {
        parts.push(textEl(c.x, plotBottom + 18 + li * 14, line, {
          size: labelSize,
          anchor: anchor,
          edit: li === 0 ? "label:" + c.i : null
        }));
      });
    });

    if (state.footnote) {
      parts.push(textEl(0, height - 10, state.footnote, {
        size: 12,
        italic: true,
        fill: INK2,
        edit: "footnote"
      }));
    }
    return parts;
  }

  function polar(cx, cy, r, angle) {
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle)
    };
  }

  function arcPath(cx, cy, rOuter, rInner, a0, a1) {
    var large = (a1 - a0) > Math.PI ? 1 : 0;
    var p0 = polar(cx, cy, rOuter, a0);
    var p1 = polar(cx, cy, rOuter, a1);
    var p2 = polar(cx, cy, rInner, a1);
    var p3 = polar(cx, cy, rInner, a0);
    if (a1 - a0 >= Math.PI * 2 - 1e-6) {
      var mid = a0 + Math.PI;
      var pM = polar(cx, cy, rOuter, mid);
      var pMi = polar(cx, cy, rInner, mid);
      return [
        "M", p0.x.toFixed(2), p0.y.toFixed(2),
        "A", rOuter, rOuter, 0, 1, 1, pM.x.toFixed(2), pM.y.toFixed(2),
        "A", rOuter, rOuter, 0, 1, 1, p0.x.toFixed(2), p0.y.toFixed(2),
        "M", p3.x.toFixed(2), p3.y.toFixed(2),
        "A", rInner, rInner, 0, 1, 0, pMi.x.toFixed(2), pMi.y.toFixed(2),
        "A", rInner, rInner, 0, 1, 0, p3.x.toFixed(2), p3.y.toFixed(2)
      ].join(" ");
    }
    return [
      "M", p0.x.toFixed(2), p0.y.toFixed(2),
      "A", rOuter, rOuter, 0, large, 1, p1.x.toFixed(2), p1.y.toFixed(2),
      "L", p2.x.toFixed(2), p2.y.toFixed(2),
      "A", rInner, rInner, 0, large, 0, p3.x.toFixed(2), p3.y.toFixed(2),
      "Z"
    ].join(" ");
  }

  function drawPie(width, height) {
    var parts = [];
    var header = headerBlock(width);
    parts = parts.concat(header.lines);

    var rows = state.rows;
    var footnoteSpace = state.footnote ? 28 : 10;
    var plotTop = n(header.y);
    var plotBottom = n(height - footnoteSpace);
    var midY = n((plotTop + plotBottom) / 2);
    var rOuter = Math.min(150, (plotBottom - plotTop) / 2 - 4);
    var rInner = rOuter * 0.52;
    var cx = Math.min(width * 0.32, 200);
    if (cx + rOuter + 40 > width * 0.55) cx = rOuter + 8;

    var percents = piePercents(rows);
    var total = rows.reduce(function (s, row) { return s + Math.max(0, row.value); }, 0);
    var gap = 0.03;
    var angle = -Math.PI / 2;

    if (total <= 0) {
      parts.push(
        '<circle cx="' + n(cx) + '" cy="' + n(midY) + '" r="' + n(rOuter) +
        '" fill="none" stroke="' + RULE + '" stroke-width="1.2"/>'
      );
      parts.push(
        '<circle cx="' + n(cx) + '" cy="' + n(midY) + '" r="' + n(rInner) +
        '" fill="none" stroke="' + RULE + '" stroke-width="1.2"/>'
      );
    } else {
      rows.forEach(function (row, i) {
        var slice = (Math.max(0, row.value) / total) * Math.PI * 2;
        var a0 = angle + (slice > gap * 2 ? gap / 2 : 0);
        var a1 = angle + slice - (slice > gap * 2 ? gap / 2 : 0);
        if (a1 > a0) {
          parts.push(
            '<path d="' + arcPath(cx, midY, rOuter, rInner, a0, a1) +
            '" fill="' + escapeXml(row.color) + '"/>'
          );
        }
        angle += slice;
      });
    }

    var legendX = cx + rOuter + 36;
    var legendMax = width - legendX - 8;
    var itemH = 28;
    var legendH = rows.length * itemH;
    var ly = midY - legendH / 2 + 14;
    if (ly < plotTop + 10) ly = plotTop + 14;

    rows.forEach(function (row, i) {
      var sw = 12;
      parts.push(
        '<rect x="' + n(legendX) + '" y="' + n(ly - 10) + '" width="' + sw +
        '" height="' + sw + '" fill="' + escapeXml(row.color) + '"/>'
      );
      var pct = percents[i];
      var allowed = Math.max(80, legendMax - 56);
      var labelLines = wrapText(row.label, 13, allowed, 400);
      if (labelLines.length > 2) {
        labelLines = [labelLines[0], labelLines.slice(1).join(" ")];
        if (measure(labelLines[1], 13, 400) > allowed) {
          while (labelLines[1].length && measure(labelLines[1] + "…", 13, 400) > allowed) {
            labelLines[1] = labelLines[1].slice(0, -1);
          }
          labelLines[1] += "…";
        }
      }
      labelLines.forEach(function (line, li) {
        parts.push(textEl(legendX + 20, ly + li * 15, line, {
          size: 13,
          edit: li === 0 ? "label:" + i : null
        }));
      });
      parts.push(textEl(width, ly, pct + "%", {
        size: 13,
        fill: INK2,
        anchor: "end"
      }));
      ly += Math.max(itemH, labelLines.length * 16 + 8);
    });

    if (state.footnote) {
      parts.push(textEl(0, height - 10, state.footnote, {
        size: 12,
        italic: true,
        fill: INK2,
        edit: "footnote"
      }));
    }
    return parts;
  }

  function buildSvgClean(opts) {
    opts = opts || {};
    var padX = 28;
    var padY = 14;
    var size = chartSize();
    var width = size.width;
    var height = size.height;
    var innerW = width - padX * 2;
    var innerH = height - padY * 2;
    var body;
    if (state.type === "line") body = drawLine(innerW, innerH);
    else if (state.type === "pie") body = drawPie(innerW, innerH);
    else body = drawBar(innerW, innerH);

    if (!opts.interactive) {
      body = body.map(function (line) {
        return line.replace(/\sdata-edit="[^"]*"/g, "");
      });
    }

    var styleLines;
    if (opts.embedFont && window.USELESS_CHARTS_FONTS) {
      var fonts = window.USELESS_CHARTS_FONTS;
      styleLines = [
        "  <style>",
        "    @font-face {",
        "      font-family: \"Courier Prime\";",
        "      font-style: normal;",
        "      font-weight: 400;",
        "      src: url(\"" + fonts.regular + "\") format(\"woff\");",
        "    }",
        "    @font-face {",
        "      font-family: \"Courier Prime\";",
        "      font-style: normal;",
        "      font-weight: 700;",
        "      src: url(\"" + fonts.bold + "\") format(\"woff\");",
        "    }",
        "    @font-face {",
        "      font-family: \"Courier Prime\";",
        "      font-style: italic;",
        "      font-weight: 400;",
        "      src: url(\"" + fonts.italic + "\") format(\"woff\");",
        "    }",
        "    text { font-family: " + FONT + "; fill: " + INK + "; }",
        "  </style>"
      ];
    } else {
      styleLines = [
        "  <style>",
        "    text { font-family: " + FONT + "; fill: " + INK + "; }",
        "  </style>"
      ];
    }

    var lines = [];
    lines.push(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + " " + height +
      '" width="' + width + '" height="' + height + '" role="img">'
    );
    lines.push("  <title>" + escapeXml(state.title) + "</title>");
    if (state.subtitle) lines.push("  <desc>" + escapeXml(state.subtitle) + "</desc>");
    lines = lines.concat(styleLines);
    if (opts.standalone) {
      lines = lines.concat(indent(drawGrid(width, height), 2));
    }
    lines.push('  <g transform="translate(' + padX + ", " + padY + ')">');
    lines = lines.concat(indent(body, 4));
    lines.push("  </g>");
    lines.push("</svg>");
    return {
      markup: lines.join("\n") + "\n",
      width: width,
      height: height
    };
  }

  /* ---------- render / edit ---------- */

  function currentSvg(interactive, standalone) {
    return buildSvgClean({
      interactive: interactive,
      embedFont: false,
      standalone: !!standalone
    });
  }

  function renderChart() {
    var built = currentSvg(true, false);
    els.figure.innerHTML = built.markup;
    els.source.textContent = currentSvg(false, true).markup;
    bindChartEdits();
  }

  function renderTypeButtons() {
    var buttons = els.types.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute("data-type") === state.type;
      buttons[i].classList.toggle("is-on", on);
      buttons[i].setAttribute("aria-checked", on ? "true" : "false");
    }
  }

  function renderFields() {
    if (document.activeElement !== els.title) els.title.value = state.title;
    if (document.activeElement !== els.subtitle) els.subtitle.value = state.subtitle;
    if (document.activeElement !== els.footnote) els.footnote.value = state.footnote;
  }

  function renderRows() {
    var active = document.activeElement;
    var activeName = active && active.dataset ? active.dataset.rowField : null;
    var activeIndex = active && active.dataset ? active.dataset.rowIndex : null;
    var selStart = active && active.selectionStart;
    var selEnd = active && active.selectionEnd;

    var html = "";
    state.rows.forEach(function (row, i) {
      html += "<tr>";
      html += "<td><input type=\"text\" data-row-field=\"label\" data-row-index=\"" + i +
        "\" maxlength=\"80\" value=\"" + escapeXml(row.label) + "\" aria-label=\"Label " + (i + 1) + "\"></td>";
      html += "<td><input type=\"number\" data-row-field=\"value\" data-row-index=\"" + i +
        "\" step=\"any\" value=\"" + escapeXml(formatNumber(row.value)) + "\" aria-label=\"Value " + (i + 1) + "\"></td>";
      html += "<td><input type=\"color\" data-row-field=\"color\" data-row-index=\"" + i +
        "\" value=\"" + escapeXml(normalizeColor(row.color)) + "\" aria-label=\"Color " + (i + 1) + "\"></td>";
      html += "<td><button type=\"button\" class=\"text-btn remove-row\" data-remove=\"" + i +
        "\" " + (state.rows.length <= 1 ? "disabled " : "") + "aria-label=\"Remove row " + (i + 1) + "\">×</button></td>";
      html += "</tr>";
    });
    els.rowBody.innerHTML = html;

    if (activeName != null && activeIndex != null) {
      var next = els.rowBody.querySelector(
        '[data-row-field="' + activeName + '"][data-row-index="' + activeIndex + '"]'
      );
      if (next) {
        next.focus();
        try { next.setSelectionRange(selStart, selEnd); } catch (e) {}
      }
    }
  }

  function normalizeColor(color) {
    var m = String(color || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(m)) return m.toLowerCase();
    if (/^#[0-9a-fA-F]{3}$/.test(m)) {
      return ("#" + m[1] + m[1] + m[2] + m[2] + m[3] + m[3]).toLowerCase();
    }
    return PALETTE[0];
  }

  function updateShare() {
    var text = "I made a chart nobody asked for.\n" + SITE_URL;
    els.share.href = "https://x.com/intent/post?text=" + encodeURIComponent(text);
  }

  function renderAll() {
    renderTypeButtons();
    renderFields();
    renderRows();
    renderChart();
    updateShare();
  }

  function bindChartEdits() {
    var nodes = els.figure.querySelectorAll("[data-edit]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].addEventListener("click", onChartTextClick);
    }
  }

  function onChartTextClick(event) {
    event.preventDefault();
    event.stopPropagation();
    var key = event.currentTarget.getAttribute("data-edit");
    var current = getEditValue(key);
    if (current == null) return;

    var existing = els.figure.querySelector(".inline-edit");
    if (existing) existing.remove();

    var svg = els.figure.querySelector("svg");
    var box = event.currentTarget.getBoundingClientRect();
    var host = els.figure.getBoundingClientRect();
    var input = document.createElement("input");
    input.type = "text";
    input.className = "inline-edit";
    input.value = current;
    input.setAttribute("aria-label", "Edit " + key);

    var fontSize = event.currentTarget.getAttribute("font-size") || "14";
    var scale = svg ? (host.width / (svg.viewBox.baseVal.width || chartSize().width)) : 1;
    input.style.left = box.left - host.left - 2 + "px";
    input.style.top = box.top - host.top - 2 + "px";
    input.style.width = Math.max(80, box.width + 24) + "px";
    input.style.fontSize = Math.max(12, Number(fontSize) * scale) + "px";
    if (key === "value" || key.indexOf("value:") === 0) input.style.width = "80px";

    var closed = false;
    function commit() {
      if (closed) return;
      closed = true;
      setEditValue(key, input.value);
      if (input.parentNode) input.remove();
      renderAll();
    }
    function cancel() {
      if (closed) return;
      closed = true;
      if (input.parentNode) input.remove();
    }

    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    });
    input.addEventListener("blur", commit);
    els.figure.appendChild(input);
    input.focus();
    input.select();
  }

  function getEditValue(key) {
    if (key === "title") return state.title;
    if (key === "subtitle") return state.subtitle;
    if (key === "footnote") return state.footnote;
    var parts = key.split(":");
    var index = Number(parts[1]);
    if (parts[0] === "label" && state.rows[index]) return state.rows[index].label;
    if (parts[0] === "value" && state.rows[index]) return formatNumber(state.rows[index].value);
    return null;
  }

  function setEditValue(key, raw) {
    var value = String(raw);
    if (key === "title") state.title = value;
    else if (key === "subtitle") state.subtitle = value;
    else if (key === "footnote") state.footnote = value;
    else {
      var parts = key.split(":");
      var index = Number(parts[1]);
      if (!state.rows[index]) return;
      if (parts[0] === "label") state.rows[index].label = value;
      if (parts[0] === "value") state.rows[index].value = parseNumber(value);
    }
  }

  /* ---------- export ---------- */

  function downloadBlob(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function exportSvg() {
    var built = currentSvg(false, true);
    var blob = new Blob([built.markup], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(slugify(state.title) + ".svg", blob);
    setStatus("Saved the SVG.");
  }

  function exportPng() {
    var built = buildSvgClean({ interactive: false, embedFont: true, standalone: true });
    var svg = built.markup;
    var url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement("canvas");
      canvas.width = built.width * 2;
      canvas.height = built.height * 2;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      if (canvas.toBlob) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            setStatus("Could not build the PNG.");
            return;
          }
          downloadBlob(slugify(state.title) + ".png", blob);
          setStatus("Saved the PNG.");
        }, "image/png");
      } else {
        var a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = slugify(state.title) + ".png";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setStatus("Saved the PNG.");
      }
    };
    img.onerror = function () {
      setStatus("Could not build the PNG.");
    };
    img.src = url;
  }

  function copySvg() {
    var markup = currentSvg(false, true).markup;
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = markup;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove();
      setStatus(ok ? "Copied the SVG." : "Could not copy. The source is below.");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(markup).then(function () {
        setStatus("Copied the SVG.");
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  var statusTimer = null;
  function setStatus(message) {
    els.status.textContent = message || "";
    if (statusTimer) clearTimeout(statusTimer);
    if (message) {
      statusTimer = setTimeout(function () {
        els.status.textContent = "";
      }, 2400);
    }
  }

  /* ---------- events ---------- */

  els.types.addEventListener("click", function (event) {
    var btn = event.target.closest("button[data-type]");
    if (!btn) return;
    state.type = btn.getAttribute("data-type");
    renderTypeButtons();
    renderChart();
  });

  els.shuffle.addEventListener("click", function () {
    var choices = PRESETS.filter(function (preset) {
      return preset.id !== state.presetId;
    });
    var next = choices[Math.floor(Math.random() * choices.length)] || PRESETS[0];
    applyPreset(next);
    renderAll();
  });

  els.title.addEventListener("input", function () {
    state.title = els.title.value;
    renderChart();
  });
  els.subtitle.addEventListener("input", function () {
    state.subtitle = els.subtitle.value;
    renderChart();
  });
  els.footnote.addEventListener("input", function () {
    state.footnote = els.footnote.value;
    renderChart();
  });

  els.rowBody.addEventListener("input", function (event) {
    var input = event.target;
    var index = Number(input.dataset.rowIndex);
    var field = input.dataset.rowField;
    if (!state.rows[index] || !field) return;
    if (field === "label") state.rows[index].label = input.value;
    else if (field === "value") state.rows[index].value = parseNumber(input.value);
    else if (field === "color") state.rows[index].color = normalizeColor(input.value);
    renderChart();
  });

  els.rowBody.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-remove]");
    if (!btn || btn.disabled) return;
    var index = Number(btn.getAttribute("data-remove"));
    if (state.rows.length <= 1) return;
    state.rows.splice(index, 1);
    renderRows();
    renderChart();
  });

  els.addRow.addEventListener("click", function () {
    var i = state.rows.length;
    var last = state.rows[i - 1];
    state.rows.push({
      label: "New item",
      value: last ? last.value : 1,
      color: PALETTE[i % PALETTE.length]
    });
    renderRows();
    renderChart();
    var added = els.rowBody.querySelector('[data-row-field="label"][data-row-index="' + i + '"]');
    if (added) {
      added.focus();
      added.select();
    }
  });

  els.dlSvg.addEventListener("click", exportSvg);
  els.dlPng.addEventListener("click", exportPng);
  els.copySvg.addEventListener("click", copySvg);

  /* ---------- boot ---------- */

  function applyCardMode() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("card") === "1" || params.get("og") === "1") {
      document.body.classList.add("is-card");
    }
    if (params.get("preset")) {
      var found = PRESETS.filter(function (p) { return p.id === params.get("preset"); })[0];
      if (found) applyPreset(found);
    }
    if (params.get("type") && /^(bar|pie|line)$/.test(params.get("type"))) {
      state.type = params.get("type");
    }
  }

  applyCardMode();
  renderAll();
})();
