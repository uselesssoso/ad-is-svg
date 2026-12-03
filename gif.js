/* Tiny GIF89a encoder (written for useless-charts; no libraries).
   UCGif.encode(frames, w, h, delayCs) -> Uint8Array.  frames: ImageData[].
   One shared 256-colour palette built from a 5-bit-per-channel histogram,
   nearest-colour mapping (cached), LZW with variable code size. */
(function (global) {
  "use strict";

  function palette(frames) {
    var counts = new Uint32Array(32768), sr = new Float64Array(32768), sg = new Float64Array(32768), sb = new Float64Array(32768);
    for (var f = 0; f < frames.length; f++) {
      var d = frames[f].data;
      for (var i = 0; i < d.length; i += 20) {   // every 5th pixel
        var k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
        counts[k]++; sr[k] += d[i]; sg[k] += d[i + 1]; sb[k] += d[i + 2];
      }
    }
    var keys = [];
    for (var k2 = 0; k2 < 32768; k2++) if (counts[k2]) keys.push(k2);
    keys.sort(function (a, b) { return counts[b] - counts[a]; });
    var n = Math.min(256, keys.length) || 1;
    var pal = new Uint8Array(256 * 3);
    for (var p = 0; p < n; p++) {
      var kk = keys[p], c = counts[kk];
      pal[p * 3] = Math.round(sr[kk] / c); pal[p * 3 + 1] = Math.round(sg[kk] / c); pal[p * 3 + 2] = Math.round(sb[kk] / c);
    }
    return { pal: pal, n: n };
  }

  function lzw(idx, out) {
    var MIN = 8, clear = 256, eoi = 257;
    var size = MIN + 1, next = eoi + 1;
    var table = new Map();
    var cur = 0, nb = 0, bytes = [];
    function emit(code) {
      cur |= code << nb; nb += size;
      while (nb >= 8) { bytes.push(cur & 255); cur >>>= 8; nb -= 8; }
    }
    emit(clear);
    var prefix = idx[0];
    for (var i = 1; i < idx.length; i++) {
      var k = idx[i], key = (prefix << 8) | k, code = table.get(key);
      if (code === undefined) {
        emit(prefix);
        if (next === 4096) {
          emit(clear); size = MIN + 1; next = eoi + 1; table.clear();
        } else {
          if (next >= (1 << size)) size++;
          table.set(key, next++);
        }
        prefix = k;
      } else prefix = code;
    }
    emit(prefix); emit(eoi);
    if (nb > 0) bytes.push(cur & 255);
    out.push(MIN);
    for (var p = 0; p < bytes.length; p += 255) {
      var len = Math.min(255, bytes.length - p);
      out.push(len);
      for (var q = 0; q < len; q++) out.push(bytes[p + q]);
    }
    out.push(0);
  }

  function encode(frames, w, h, delayCs) {
    var P = palette(frames);
    var near = new Int16Array(32768).fill(-1);
    var out = [];
    function w16(v) { out.push(v & 255, (v >> 8) & 255); }
    var hdr = "GIF89a";
    for (var i = 0; i < 6; i++) out.push(hdr.charCodeAt(i));
    w16(w); w16(h); out.push(0xF7, 0, 0);
    for (var c = 0; c < 768; c++) out.push(P.pal[c]);
    out.push(0x21, 0xFF, 11);
    "NETSCAPE2.0".split("").forEach(function (ch) { out.push(ch.charCodeAt(0)); });
    out.push(3, 1, 0, 0, 0);                       // loop forever
    for (var f = 0; f < frames.length; f++) {
      var d = frames[f].data, idx = new Uint8Array(w * h);
      for (var px = 0, o = 0; px < idx.length; px++, o += 4) {
        var k = ((d[o] >> 3) << 10) | ((d[o + 1] >> 3) << 5) | (d[o + 2] >> 3);
        var m = near[k];
        if (m < 0) {
          var r = ((k >> 10) << 3) + 4, g = (((k >> 5) & 31) << 3) + 4, b = ((k & 31) << 3) + 4, best = 1e9;
          m = 0;
          for (var e = 0; e < P.n; e++) {
            var dr = P.pal[e * 3] - r, dg = P.pal[e * 3 + 1] - g, db = P.pal[e * 3 + 2] - b;
            var dist = dr * dr + dg * dg + db * db;
            if (dist < best) { best = dist; m = e; }
          }
          near[k] = m;
        }
        idx[px] = m;
      }
      out.push(0x21, 0xF9, 4, 0x04); w16(delayCs); out.push(0, 0);
      out.push(0x2C); w16(0); w16(0); w16(w); w16(h); out.push(0);
      lzw(idx, out);
    }
    out.push(0x3B);
    return new Uint8Array(out);
  }

  global.UCGif = { encode: encode };
})(window);
