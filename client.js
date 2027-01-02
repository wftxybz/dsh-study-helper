window.__ModuleLoader__.load({
  id: 'dsh-study-helper',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const Fragment = React.Fragment;
var StudyHelperBundle = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/client.jsx
  var client_exports = {};
  __export(client_exports, {
    apply: () => apply,
    inject: () => inject
  });

  // src/math-text.js
  var SYMBOLS = {
    times: "×",
    cdot: "·",
    div: "÷",
    pm: "±",
    mp: "∓",
    le: "≤",
    leq: "≤",
    ge: "≥",
    geq: "≥",
    ne: "≠",
    neq: "≠",
    approx: "≈",
    equiv: "≡",
    infty: "∞",
    pi: "π",
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    Delta: "Δ",
    epsilon: "ε",
    theta: "θ",
    lambda: "λ",
    mu: "μ",
    rho: "ρ",
    sigma: "σ",
    Sigma: "Σ",
    tau: "τ",
    phi: "φ",
    varphi: "φ",
    omega: "ω",
    Omega: "Ω",
    angle: "∠",
    triangle: "△",
    parallel: "∥",
    perp: "⊥",
    because: "∵",
    therefore: "∴",
    in: "∈",
    notin: "∉",
    subset: "⊂",
    subseteq: "⊆",
    cup: "∪",
    cap: "∩",
    emptyset: "∅",
    rightarrow: "→",
    to: "→",
    leftarrow: "←",
    Rightarrow: "⇒",
    Leftrightarrow: "⇔",
    leftrightarrow: "↔",
    cdots: "⋯",
    ldots: "…",
    dots: "…",
    quad: " ",
    qquad: "  ",
    degree: "°",
    circ: "°",
    prime: "′",
    sum: "∑",
    prod: "∏",
    int: "∫",
    sin: "sin",
    cos: "cos",
    tan: "tan",
    cot: "cot",
    sec: "sec",
    csc: "csc",
    log: "log",
    ln: "ln",
    lg: "lg",
    lim: "lim",
    max: "max",
    min: "min",
    lvert: "|",
    rvert: "|",
    vert: "|",
    Vert: "‖",
    langle: "⟨",
    rangle: "⟩"
  };
  var SUPERSCRIPT = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ", x: "ˣ", y: "ʸ", "°": "°", "′": "′" };
  var SUBSCRIPT = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", "−": "₋", "=": "₌", "(": "₍", ")": "₎", n: "ₙ", i: "ᵢ", x: "ₓ", a: "ₐ", e: "ₑ", o: "ₒ" };
  var COMBINING = { vec: "⃗", overrightarrow: "⃗", bar: "̄", overline: "̅", hat: "̂", tilde: "̃" };
  var BLACKBOARD = { R: "ℝ", N: "ℕ", Z: "ℤ", Q: "ℚ", C: "ℂ" };
  function skipSpaces(input, index) {
    let cursor = index;
    while (cursor < input.length && /\s/.test(input[cursor])) cursor += 1;
    return cursor;
  }
  function readGroup(input, index, opening = "{", closing = "}") {
    let cursor = skipSpaces(input, index);
    if (input[cursor] !== opening) return { value: "", next: cursor };
    cursor += 1;
    const start = cursor;
    let depth = 1;
    while (cursor < input.length) {
      if (input[cursor] === "\\") {
        cursor += 2;
        continue;
      }
      if (input[cursor] === opening) depth += 1;
      else if (input[cursor] === closing) {
        depth -= 1;
        if (depth === 0) return { value: input.slice(start, cursor), next: cursor + 1 };
      }
      cursor += 1;
    }
    return { value: input.slice(start), next: input.length };
  }
  function readCommand(input, index) {
    let cursor = index + 1;
    if (cursor >= input.length) return { name: "", next: cursor };
    if (/[A-Za-z]/.test(input[cursor])) {
      const start = cursor;
      while (cursor < input.length && /[A-Za-z]/.test(input[cursor])) cursor += 1;
      return { name: input.slice(start, cursor), next: cursor };
    }
    return { name: input[cursor], next: cursor + 1 };
  }
  function readArgument(input, index) {
    const cursor = skipSpaces(input, index);
    if (input[cursor] === "{") return readGroup(input, cursor);
    if (input[cursor] === "\\") {
      const command = readCommand(input, cursor);
      return { value: input.slice(cursor, command.next), next: command.next };
    }
    if (cursor < input.length) return { value: input[cursor], next: cursor + 1 };
    return { value: "", next: cursor };
  }
  function simpleAtom(value) {
    const compact = value.trim();
    return /^[A-Za-z0-9]+(?:\.[0-9]+)?$/.test(compact) || /^[α-ωΑ-Ωπ∞√]+$/.test(compact);
  }
  function wrappedAtom(value) {
    const compact = value.trim();
    return simpleAtom(compact) ? compact : `(${compact})`;
  }
  function commandToText(name, input, index, depth) {
    let cursor = index;
    if (name === "frac" || name === "dfrac" || name === "tfrac") {
      const numerator = readArgument(input, cursor);
      const denominator = readArgument(input, numerator.next);
      return {
        text: `${wrappedAtom(convert(numerator.value, depth + 1))}/${wrappedAtom(convert(denominator.value, depth + 1))}`,
        next: denominator.next
      };
    }
    if (name === "sqrt") {
      cursor = skipSpaces(input, cursor);
      let root = "";
      if (input[cursor] === "[") {
        const indexGroup = readGroup(input, cursor, "[", "]");
        root = convert(indexGroup.value, depth + 1);
        cursor = indexGroup.next;
      }
      const radicand = readArgument(input, cursor);
      const prefix = root ? `${root}√` : "√";
      return { text: `${prefix}(${convert(radicand.value, depth + 1)})`, next: radicand.next };
    }
    if (["text", "textrm", "textbf", "textit", "mathrm", "mathbf", "mathit", "mathsf", "operatorname", "mbox"].includes(name)) {
      const group = readArgument(input, cursor);
      return { text: convert(group.value, depth + 1), next: group.next };
    }
    if (name === "mathbb") {
      const group = readArgument(input, cursor);
      const raw = convert(group.value, depth + 1).trim();
      return { text: Array.from(raw).map((char) => BLACKBOARD[char] || char).join(""), next: group.next };
    }
    if (COMBINING[name]) {
      const group = readArgument(input, cursor);
      return { text: `${convert(group.value, depth + 1)}${COMBINING[name]}`, next: group.next };
    }
    if (name === "begin" || name === "end") {
      const group = readArgument(input, cursor);
      return { text: name === "begin" && group.value.trim() === "cases" ? "{ " : "", next: group.next };
    }
    if (name === "left" || name === "right" || name === "big" || name === "Big" || name === "bigg" || name === "Bigg") {
      return { text: "", next: cursor };
    }
    if (name === "\\") return { text: "\n", next: cursor };
    if (["", " ", ",", ";", ":", "!", "displaystyle", "textstyle", "limits", "nolimits", "quad"].includes(name)) {
      return { text: name === " " || name === "quad" ? " " : "", next: cursor };
    }
    if (Object.prototype.hasOwnProperty.call(SYMBOLS, name)) {
      return { text: SYMBOLS[name], next: cursor };
    }
    if (name === "\\") return { text: "\n", next: cursor };
    if (name === "\\[" || name === "\\]" || name === "\\(" || name === "\\)") return { text: "", next: cursor };
    if (name === "{" || name === "}" || name === "%" || name === "$" || name === "&" || name === "_" || name === "#" || name === "|" || name === "‖") {
      return { text: name === "|" ? "‖" : name, next: cursor };
    }
    if (/^[A-Za-z]+$/.test(name)) return { text: name, next: cursor };
    return { text: name, next: cursor };
  }
  function mapScript(value, table, marker) {
    const compact = value.trim();
    if (compact.length > 0 && Array.from(compact).every((char) => Object.prototype.hasOwnProperty.call(table, char))) {
      return Array.from(compact).map((char) => table[char]).join("");
    }
    return `${marker}(${compact})`;
  }
  function convert(input, depth = 0) {
    if (depth > 12) return input;
    let output = "";
    let index = 0;
    while (index < input.length) {
      const char = input[index];
      if (char === "\\") {
        const command = readCommand(input, index);
        const result = commandToText(command.name, input, command.next, depth);
        output += result.text;
        index = result.next;
        continue;
      }
      if (char === "^" || char === "_") {
        const argument = readArgument(input, index + 1);
        const value = convert(argument.value, depth + 1);
        output += char === "^" ? mapScript(value, SUPERSCRIPT, "^") : mapScript(value, SUBSCRIPT, "_");
        index = argument.next;
        continue;
      }
      if (char === "$" || char === "&" || char === "{" || char === "}") {
        index += 1;
        continue;
      }
      if (char === "~") {
        output += " ";
        index += 1;
        continue;
      }
      output += char;
      index += 1;
    }
    return output;
  }
  function readableMath(value) {
    let text = String(value ?? "");
    if (!text) return "";
    text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => `
${math}
`);
    text = text.replace(/\$([^$\n]+)\$/g, (_, math) => math);
    text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => math);
    text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `
${math}
`);
    text = convert(text);
    return text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/__([^_]+)__/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  }

  // src/report-canvas.js
  var W = 1240;
  var H = 1754;
  var M = 96;
  var CONTENT_WIDTH = W - M * 2;
  var FONT = '"Microsoft YaHei", "Segoe UI", "Noto Sans SC", sans-serif';
  var MATH_FONT = '"Cambria Math", "Microsoft YaHei", "Segoe UI", sans-serif';
  var C = {
    paper: "#FFFFFF",
    cover: "#F4F7FC",
    ink: "#172033",
    softInk: "#526078",
    faint: "#8590A3",
    line: "#DDE3ED",
    soft: "#F4F6FA",
    blue: "#2F6FED",
    blueDeep: "#193D86",
    blueSoft: "#EAF2FF",
    gold: "#B9781A",
    goldSoft: "#FFF6E4",
    green: "#18794E",
    greenSoft: "#EAF7F0",
    red: "#B42318",
    redSoft: "#FFF0EE",
    navy: "#14213D"
  };
  var TONE = {
    info: { bg: C.blueSoft, border: C.blue, title: C.blueDeep, text: C.ink },
    warn: { bg: C.goldSoft, border: C.gold, title: C.gold, text: C.ink },
    success: { bg: C.greenSoft, border: C.green, title: C.green, text: C.ink },
    danger: { bg: C.redSoft, border: C.red, title: C.red, text: C.ink }
  };
  function setFont(ctx, size, weight = 400, family = FONT) {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textBaseline = "top";
  }
  function roundRect(ctx, x, y, width, height, radius = 14) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }
  function clean(value, fallback = "") {
    const result = String(value ?? "").trim();
    return result || fallback;
  }
  function readable(value, fallback = "未提供") {
    const result = readableMath(clean(value));
    return result || fallback;
  }
  function formatDate(iso) {
    const date = iso ? new Date(iso) : /* @__PURE__ */ new Date();
    if (Number.isNaN(date.getTime())) return "未知";
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  function uniq(items) {
    return Array.from(new Set((items || []).map((item) => clean(item)).filter(Boolean)));
  }
  function splitTokens(paragraph) {
    return paragraph.match(/[\u3400-\u9fff]|[^\u3400-\u9fff\s]+|\s+/g) || [];
  }
  function wrapLines(ctx, value, maxWidth, size, weight = 400, family = FONT) {
    setFont(ctx, size, weight, family);
    const lines = [];
    const paragraphs = String(value ?? "").replace(/\r\n?/g, "\n").split("\n");
    for (const paragraph of paragraphs) {
      if (paragraph.trim() === "") {
        lines.push("");
        continue;
      }
      const paragraphStart = lines.length;
      const tokens = splitTokens(paragraph.trim());
      let line = "";
      for (let token of tokens) {
        if (/^\s+$/.test(token)) {
          if (line && !line.endsWith(" ")) line += " ";
          continue;
        }
        // Keep closing punctuation with the preceding text even when the
        // tokenizer glued it to following Latin text (for example “；T5”).
        if (line) {
          const leadingPunctuation = /^[，。！？；：、）》」』】…,.!?;:%)”’"']+/.exec(token);
          if (leadingPunctuation) {
            line += leadingPunctuation[0];
            token = token.slice(leadingPunctuation[0].length);
            if (!token) continue;
          }
        }
        if (ctx.measureText(token).width > maxWidth) {
          if (line.trim()) {
            lines.push(line.trimEnd());
            line = "";
          }
          for (const char of Array.from(token)) {
            const candidate2 = line + char;
            if (line && ctx.measureText(candidate2).width > maxWidth) {
              lines.push(line);
              line = char;
            } else {
              line = candidate2;
            }
          }
          continue;
        }
        const needsSpace = line && /[A-Za-z0-9)\]}]$/.test(line) && /^[(A-Za-z0-9√]/.test(token);
        const candidate = line + (needsSpace ? " " : "") + token;
        if (line && ctx.measureText(candidate).width > maxWidth) {
          if (/^[，。！？；：、）》」』】…,.!?;:%)]+$/.test(token)) {
            line = candidate;
          } else {
            lines.push(line.trimEnd());
            line = token;
          }
        } else {
          line = candidate;
        }
      }
      lines.push(line.trimEnd());
      // Never leave an opening quote/bracket at the end of a page line.
      for (let index = paragraphStart; index < lines.length - 1; index += 1) {
        const trailingOpening = /[（【《「『“‘(\[]+$/.exec(lines[index]);
        if (!trailingOpening) continue;
        lines[index] = lines[index].slice(0, -trailingOpening[0].length).trimEnd();
        lines[index + 1] = trailingOpening[0] + lines[index + 1];
      }
    }
    return lines.length ? lines : [""];
  }
  function modelLabel(project) {
    const task = (project.tasks || []).find((entry) => entry.meta?.model);
    return task ? `${task.meta.provider} / ${task.meta.model}` : "未记录";
  }
  var Painter = class {
    constructor(project) {
      this.project = project;
      this.pages = [];
      this.page = null;
      this.ctx = null;
      this.y = 0;
      this.newPage();
    }
    newPage() {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = C.paper;
      ctx.fillRect(0, 0, W, H);
      const page = { canvas, ctx };
      this.pages.push(page);
      this.page = page;
      this.ctx = ctx;
      this.y = 116;
      setFont(ctx, 19, 700);
      ctx.fillStyle = C.blue;
      ctx.fillText("学习助手", M, 55);
      setFont(ctx, 19, 400);
      ctx.fillStyle = C.faint;
      const label = `${clean(this.project.subject, "学习报告")} · 学习报告`;
      const labelWidth = ctx.measureText(label).width;
      ctx.fillText(label, W - M - labelWidth, 55);
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(M, 86);
      ctx.lineTo(W - M, 86);
      ctx.stroke();
    }
    footer() {
      const total = this.pages.length;
      this.pages.forEach((page, index) => {
        const { ctx } = page;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(M, H - 86);
        ctx.lineTo(W - M, H - 86);
        ctx.stroke();
        setFont(ctx, 18, 400);
        ctx.fillStyle = C.faint;
        ctx.fillText("AI 解析仅供参考 · 复杂题和实验题仍需人工复核", M, H - 64);
        const pageLabel = `第 ${index + 1} / ${total} 页`;
        const width = ctx.measureText(pageLabel).width;
        ctx.fillText(pageLabel, W - M - width, H - 64);
      });
    }
    ensureSpace(height) {
      if (this.y + height > H - 118) this.newPage();
    }
    pageBreak() {
      if (this.y > 132) this.newPage();
    }
    paragraph(value, options = {}) {
      const {
        size = 27,
        lineHeight = 45,
        weight = 400,
        color = C.ink,
        family = FONT,
        indent = 0,
        gapAfter = 17,
        background = null,
        border = null,
        padding = 22
      } = options;
      const content = readable(value, "—");
      const width = CONTENT_WIDTH - indent;
      const lines = wrapLines(this.ctx, content, width - (background ? padding * 2 : 0), size, weight, family);
      const textHeight = lines.length * lineHeight;
      const totalHeight = textHeight + (background ? padding * 2 : 0);
      this.ensureSpace(totalHeight + gapAfter);
      const x = M + indent;
      let textX = x;
      let textY = this.y;
      if (background) {
        roundRect(this.ctx, x, this.y, width, totalHeight, 14);
        this.ctx.fillStyle = background;
        this.ctx.fill();
        textX += padding;
        textY += padding;
        if (border) {
          this.ctx.fillStyle = border;
          roundRect(this.ctx, x, this.y, 7, totalHeight, 3.5);
          this.ctx.fill();
          textX += 8;
        }
      }
      setFont(this.ctx, size, weight, family);
      this.ctx.fillStyle = color;
      lines.forEach((line, index) => {
        this.ctx.fillText(line, textX, textY + index * lineHeight);
      });
      this.y += totalHeight + gapAfter;
    }
    heading(text, number = "") {
      this.ensureSpace(280);
      if (number) {
        this.ctx.fillStyle = C.blue;
        roundRect(this.ctx, M, this.y + 4, 48, 42, 10);
        this.ctx.fill();
        setFont(this.ctx, 23, 700);
        this.ctx.fillStyle = "#FFFFFF";
        this.ctx.fillText(String(number).padStart(2, "0"), M + 9, this.y + 14);
      }
      setFont(this.ctx, 39, 700);
      this.ctx.fillStyle = C.ink;
      this.ctx.fillText(readableMath(text), M + (number ? 66 : 0), this.y);
      this.ctx.strokeStyle = C.line;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(M, this.y + 66);
      this.ctx.lineTo(W - M, this.y + 66);
      this.ctx.stroke();
      this.y += 103;
    }
    subheading(text) {
      this.ensureSpace(140);
      this.ctx.fillStyle = C.blue;
      roundRect(this.ctx, M, this.y + 4, 8, 30, 4);
      this.ctx.fill();
      setFont(this.ctx, 30, 700);
      this.ctx.fillStyle = C.ink;
      this.ctx.fillText(readableMath(text), M + 24, this.y);
      this.y += 58;
    }
    smallLabel(text) {
      this.ensureSpace(120);
      setFont(this.ctx, 21, 700);
      this.ctx.fillStyle = C.blue;
      this.ctx.fillText(readableMath(text), M, this.y);
      this.y += 44;
    }
    bullets(items, options = {}) {
      const list = uniq(items);
      if (list.length === 0) {
        this.paragraph(options.empty || "未提取到相关内容。", { color: C.faint, size: options.size || 24, lineHeight: options.lineHeight || 40, gapAfter: options.gapAfter ?? 14 });
        return;
      }
      for (const item of list) {
        this.paragraph(`• ${item}`, {
          size: options.size || 26,
          lineHeight: options.lineHeight || 43,
          color: options.color || C.ink,
          indent: options.indent || 0,
          gapAfter: options.itemGap ?? 7
        });
      }
      this.y += options.gapAfter ?? 13;
    }
    metaGrid(rows) {
      const rowHeights = rows.map(([, value]) => {
        const lines = wrapLines(this.ctx, readable(value, "未提供"), CONTENT_WIDTH - 260, 26, 400);
        return Math.max(66, lines.length * 40 + 22);
      });
      const total = rowHeights.reduce((sum, value) => sum + value, 0) + 16;
      this.ensureSpace(total + 20);
      roundRect(this.ctx, M, this.y, CONTENT_WIDTH, total, 16);
      this.ctx.fillStyle = C.soft;
      this.ctx.fill();
      let rowY = this.y + 8;
      rows.forEach(([label, value], index) => {
        if (index > 0) {
          this.ctx.strokeStyle = C.line;
          this.ctx.lineWidth = 1;
          this.ctx.beginPath();
          this.ctx.moveTo(M + 24, rowY);
          this.ctx.lineTo(W - M - 24, rowY);
          this.ctx.stroke();
        }
        setFont(this.ctx, 21, 400);
        this.ctx.fillStyle = C.faint;
        this.ctx.fillText(label, M + 28, rowY + 17);
        const lines = wrapLines(this.ctx, readable(value, "未提供"), CONTENT_WIDTH - 260, 26, 400);
        setFont(this.ctx, 26, 400);
        this.ctx.fillStyle = C.ink;
        lines.forEach((line, lineIndex) => this.ctx.fillText(line, M + 222, rowY + 12 + lineIndex * 40));
        rowY += rowHeights[index];
      });
      this.y += total + 22;
    }
    callout(title, body, tone = "info") {
      const colors = TONE[tone] || TONE.info;
      const bodyText = readable(body, "");
      const bodyLines = bodyText ? wrapLines(this.ctx, bodyText, CONTENT_WIDTH - 84, 25, 400) : [];
      const height = 70 + bodyLines.length * 42 + (bodyLines.length ? 24 : 0);
      this.ensureSpace(height + 16);
      roundRect(this.ctx, M, this.y, CONTENT_WIDTH, height, 16);
      this.ctx.fillStyle = colors.bg;
      this.ctx.fill();
      this.ctx.fillStyle = colors.border;
      roundRect(this.ctx, M, this.y, 8, height, 4);
      this.ctx.fill();
      roundRect(this.ctx, M + 30, this.y + 26, 8, 28, 4);
      this.ctx.fill();
      setFont(this.ctx, 27, 700);
      this.ctx.fillStyle = colors.title;
      this.ctx.fillText(title, M + 52, this.y + 22);
      setFont(this.ctx, 25, 400);
      this.ctx.fillStyle = colors.text;
      bodyLines.forEach((line, index) => this.ctx.fillText(line, M + 40, this.y + 78 + index * 42));
      this.y += height + 22;
    }
    formulaBlock(formula) {
      const content = readable(formula, "—");
      const lines = wrapLines(this.ctx, content, CONTENT_WIDTH - 86, 28, 400, MATH_FONT);
      const height = lines.length * 46 + 42;
      this.ensureSpace(height + 12);
      roundRect(this.ctx, M, this.y, CONTENT_WIDTH, height, 14);
      this.ctx.fillStyle = C.blueSoft;
      this.ctx.fill();
      this.ctx.fillStyle = C.blue;
      roundRect(this.ctx, M, this.y, 7, height, 3.5);
      this.ctx.fill();
      setFont(this.ctx, 28, 400, MATH_FONT);
      this.ctx.fillStyle = C.blueDeep;
      lines.forEach((line, index) => this.ctx.fillText(line, M + 36, this.y + 21 + index * 46));
      this.y += height + 13;
    }
    step(index, content, reason) {
      const stepText = readable(content, "未提供");
      const reasonText = readable(reason, "未提供").replace(/^依据(?:[:：]\s*)?/, "");
      const contentLines = wrapLines(this.ctx, stepText, CONTENT_WIDTH - 78, 27, 400);
      const reasonLines = wrapLines(this.ctx, `依据：${reasonText}`, CONTENT_WIDTH - 78, 23, 400);
      const height = contentLines.length * 45 + reasonLines.length * 39 + 32;
      this.ensureSpace(Math.min(height, 650));
      const startedOnPage = this.page;
      if (this.y + height > H - 118) {
        this.newPage();
      }
      const x = M;
      const startY = this.y;
      this.ctx.fillStyle = C.blue;
      this.ctx.beginPath();
      this.ctx.arc(x + 23, startY + 28, 23, 0, Math.PI * 2);
      this.ctx.fill();
      setFont(this.ctx, 22, 700);
      this.ctx.fillStyle = "#FFFFFF";
      this.ctx.textAlign = "center";
      this.ctx.fillText(String(index), x + 23, startY + 14);
      this.ctx.textAlign = "left";
      setFont(this.ctx, 27, 400);
      this.ctx.fillStyle = C.ink;
      contentLines.forEach((line, lineIndex) => this.ctx.fillText(line, x + 66, startY + lineIndex * 45));
      let nextY = startY + contentLines.length * 45 + 12;
      setFont(this.ctx, 23, 400);
      this.ctx.fillStyle = C.softInk;
      reasonLines.forEach((line, lineIndex) => this.ctx.fillText(line, x + 66, nextY + lineIndex * 39));
      nextY += reasonLines.length * 39 + 22;
      this.ctx.strokeStyle = C.line;
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(x + 66, nextY - 10);
      this.ctx.lineTo(W - M, nextY - 10);
      this.ctx.stroke();
      this.y = nextY;
      if (this.page !== startedOnPage) {
      }
    }
    finish() {
      this.footer();
      return this.pages.map((page) => ({ dataUrl: page.canvas.toDataURL("image/jpeg", 0.91), width: W, height: H }));
    }
  };
  function normalizePdfOptions(raw) {
    const base = { style: "standard", includeSolution: true, includeKnowledge: true, knowledgeMode: "plain", includeExample: false };
    if (!raw || typeof raw !== "object") return base;
    return {
      style: ["list", "standard", "advanced"].includes(raw.style) ? raw.style : base.style,
      includeSolution: raw.includeSolution !== false,
      includeKnowledge: raw.includeKnowledge !== false,
      knowledgeMode: ["plain", "imagery", "definition"].includes(raw.knowledgeMode) ? raw.knowledgeMode : base.knowledgeMode,
      includeExample: raw.includeExample === true
    };
  }
  function renderStudyReport(project, meta = {}) {
    if (!project || !Array.isArray(project.questions) || project.questions.length === 0) {
      throw new Error("没有可排版的学习报告。");
    }
    const options = normalizePdfOptions(meta.options || project.pdfOptions);
    const listMode = options.style === "list";
    const advanced = options.style === "advanced";
    const knowledgeMode = options.knowledgeMode;
    const explainPoint = (point) => {
      if (knowledgeMode === "definition") {
        return { label: "全定义", text: clean(point.definition, "定义待核实") };
      }
      if (knowledgeMode === "imagery") {
        return { label: "依据定义的形象描述", text: clean(point.imagery || point.intuitive || point.definition, "解释待核实") };
      }
      return { label: "通俗易懂", text: clean(point.plain || point.intuitive || point.definition, "解释待核实") };
    };
    const painter = new Painter(project);
    const pages = [];
    const questions = project.questions;
    const allKnowledge = project.results?.knowledge || {};
    const allSolutions = project.results?.solutions || {};
    const allExamples = project.results?.examples || {};
    const styleName = options.style === "list" ? "简洁清单版" : options.style === "advanced" ? "进阶拓展版" : "普通标准版";
    const sectionHeading = (text) => listMode ? painter.subheading(text) : painter.heading(text);
    const title = `${clean(project.subject, "学习报告")} · ${styleName}`;
    if (listMode) painter.subheading(title); else painter.heading(title);
    painter.paragraph(
      `生成时间：${formatDate(project.generatedAt)} · 模型：${clean(meta.modelLabel, modelLabel(project))} · ${questions.length} 道题`,
      { size: 23, lineHeight: 38, color: C.faint, gapAfter: listMode ? 16 : 26 }
    );
    questions.forEach((question, questionIndex) => {
      const qid = question.question_id || `q${questionIndex + 1}`;
      const knowledge = allKnowledge[qid] || { knowledge_points: [], to_verify: [] };
      const solution = allSolutions[qid]?.solution || {};
      const example = allExamples[qid]?.example || {};
      const points = Array.isArray(knowledge.knowledge_points) ? knowledge.knowledge_points : [];
      const qLabel = `第 ${question.question_number || questionIndex + 1} 题`;
      const sizes = listMode
        ? { stem: 25, stemLine: 42, body: 23, bodyLine: 39, answer: 26, answerLine: 44, answerPad: 20 }
        : { stem: 29, stemLine: 49, body: 26, bodyLine: 43, answer: 30, answerLine: 50, answerPad: 28 };

      // 题目：题干、选项、已知条件与求解目标。
      const stemLines = wrapLines(painter.ctx, readable(clean(question.stem, "题干待确认"), "—"), CONTENT_WIDTH, sizes.stem, 400).length;
      painter.ensureSpace(Math.min((listMode ? 60 : 103) + stemLines * sizes.stemLine + 16 + 50, 1000));
      sectionHeading(`${qLabel} · 题目`);
      painter.paragraph(clean(question.stem, "题干待确认"), { size: sizes.stem, lineHeight: sizes.stemLine, weight: 400, gapAfter: listMode ? 8 : 16 });
      if (Array.isArray(question.options) && question.options.length) {
        if (!listMode) painter.smallLabel("选项");
        painter.bullets(question.options, { size: sizes.body, lineHeight: sizes.bodyLine, gapAfter: listMode ? 4 : 10 });
      }
      if (Array.isArray(question.given) && question.given.length) {
        if (!listMode) painter.smallLabel("已知条件");
        painter.bullets(question.given, { size: sizes.body, lineHeight: sizes.bodyLine, gapAfter: listMode ? 4 : 10 });
      }
      if (clean(question.target)) {
        if (!listMode) painter.smallLabel("求解目标");
        painter.paragraph(question.target, { size: sizes.body, lineHeight: listMode ? 40 : 44, background: C.soft });
      }
      const uncertainFields = (question.uncertain_fields || []).map((field) => clean(field)).filter(Boolean);
      if (uncertainFields.length) {
        painter.paragraph(`待确认：${uncertainFields.join("；")}`, { size: 23, lineHeight: 39, color: C.gold, gapAfter: 10 });
      }

      // 解析
      if (options.includeSolution) {
        const steps = Array.isArray(solution.steps) ? solution.steps : [];
        if (listMode) {
          painter.ensureSpace(140);
          painter.subheading(`${qLabel} · 答案`);
          painter.paragraph(solution.final_answer || "最终答案待确认", { size: 25, lineHeight: 42, weight: 700, background: C.blueSoft, border: C.blue, padding: 18 });
        } else {
          painter.ensureSpace(260);
          sectionHeading(`${qLabel} · 解析`);
          const briefSteps = Array.isArray(solution.brief_steps) ? solution.brief_steps.map((item) => clean(item)).filter(Boolean).slice(0, 4) : [];
          if (briefSteps.length > 0) {
            briefSteps.forEach((line) => painter.paragraph(`• ${line}`, { size: 24, lineHeight: 40, gapAfter: 7 }));
            painter.y += 4;
          } else if (steps.length > 0) {
            steps.forEach((step, index) => {
              painter.paragraph(`${index + 1}. ${clean(step.content, "未提供")}`, { size: 24, lineHeight: 40, gapAfter: 7 });
            });
            painter.y += 4;
          } else {
            painter.paragraph("未生成解题步骤。", { color: C.faint, size: 23, lineHeight: 39 });
          }
          painter.smallLabel("最终答案");
          painter.paragraph(solution.final_answer || "最终答案待确认", { size: sizes.answer, lineHeight: sizes.answerLine, weight: 700, background: C.blueSoft, border: C.blue, padding: sizes.answerPad });
        }
      }

      // 知识点
      if (options.includeKnowledge) {
        if (listMode) {
          painter.ensureSpace(points.length ? 220 : 100);
          painter.subheading(`${qLabel} · 知识点`);
          if (points.length === 0) painter.paragraph("未整理到知识点。", { color: C.faint, size: 23, lineHeight: 39 });
          points.forEach((point, index) => {
            const status = point.status === "待核实" ? "  [待核实]" : "";
            const explanation = explainPoint(point);
            painter.paragraph(`${index + 1}. ${clean(point.name, "未命名知识点")}${status}`, { size: 23, lineHeight: 40, gapAfter: 2 });
            painter.paragraph(`${explanation.label}：${explanation.text}`, { size: 22, lineHeight: 38, color: C.softInk, gapAfter: 3, indent: 20 });
          });
        } else {
          const pointHeights = points.map((point) => {
            const explanation = explainPoint(point);
            const explanationLines = wrapLines(painter.ctx, readable(`${explanation.label}：${explanation.text}`, "—"), CONTENT_WIDTH, 27, 400).length;
            let height = 58 + explanationLines * 46 + 10;
            return height;
          });
          painter.ensureSpace(points.length ? Math.min(103 + pointHeights[0] + 20, 1000) : 240);
          sectionHeading(`${qLabel} · 知识点`);
          if (points.length === 0) painter.paragraph("未整理到知识点。", { color: C.faint });
          points.forEach((point, index) => {
            painter.ensureSpace(Math.min(pointHeights[index] + 20, 900));
            painter.subheading(`${index + 1}. ${clean(point.name, "未命名知识点")}${point.status === "待核实" ? "  [待核实]" : ""}`);
            const explanation = explainPoint(point);
            painter.paragraph(`${explanation.label}：${explanation.text}`, { size: 27, lineHeight: 46, gapAfter: 10 });
          });
        }
      }

      // AI 例题：三种版式都可以按开关加入。
      if (options.includeExample) {
        const exampleStem = clean(example.stem);
        if (!exampleStem) {
          painter.paragraph("AI 例题尚未生成。", { color: C.faint, size: 23, lineHeight: 39 });
        } else {
          const exampleSize = listMode ? 24 : 27;
          const exampleLine = listMode ? 40 : 46;
          painter.ensureSpace(220);
          sectionHeading(`${qLabel} · AI 生成例题`);
          painter.paragraph("以下为 AI 生成的同类练习题，不是教材题、真题或模拟题。", { size: 23, lineHeight: 39, color: C.gold, gapAfter: 10 });
          painter.paragraph(exampleStem.replace(/^[（(]\s*AI\s*生成例题\s*[）)]\s*/i, ""), { size: exampleSize, lineHeight: exampleLine, gapAfter: 10 });
          if (Array.isArray(example.given) && example.given.length) {
            painter.smallLabel("已知条件");
            painter.bullets(example.given, { size: listMode ? 23 : 25, lineHeight: listMode ? 38 : 42, gapAfter: 8 });
          }
          if (clean(example.target)) {
            painter.paragraph(`求解目标：${example.target}`, { size: listMode ? 24 : 25, lineHeight: listMode ? 40 : 42, background: C.soft });
          }
          painter.smallLabel("参考答案");
          painter.paragraph(example.answer, { size: exampleSize, lineHeight: listMode ? 42 : 45, background: C.greenSoft, border: C.green });
          if (clean(example.explanation)) {
            painter.smallLabel("例题解析");
            painter.paragraph(example.explanation, { size: listMode ? 24 : 26, lineHeight: listMode ? 40 : 45 });
          }
        }
      }

      // 进阶拓展：易错点、待核实项。
      if (advanced) {
        const solutionMistakes = Array.isArray(solution.common_mistakes) ? solution.common_mistakes.filter((item) => clean(item)) : [];
        const knowledgeMistakes = options.includeKnowledge ? points.flatMap((point) => Array.isArray(point.common_mistakes) ? point.common_mistakes : []) : [];
        const allMistakes = Array.from(new Set([...solutionMistakes, ...knowledgeMistakes].map((item) => clean(item)).filter(Boolean)));
        if (allMistakes.length) {
          painter.ensureSpace(160);
          painter.heading(`${qLabel} · 易错点`);
          painter.bullets(allMistakes, { size: 25, lineHeight: 42, gapAfter: 10 });
        }
        const pending = [];
        for (const field of question.uncertain_fields || []) pending.push(`原题字段待确认：${field}`);
        for (const item of knowledge.to_verify || []) pending.push(item);
        for (const item of solution.to_verify || []) pending.push(item);
        if (example.status === "待核实") pending.push("AI 生成例题的状态为“待核实”。");
        const uniquePending = Array.from(new Set(pending.map((item) => clean(item)).filter(Boolean)));
        if (uniquePending.length) {
          painter.ensureSpace(160);
          painter.heading(`${qLabel} · 待核实`);
          painter.bullets(uniquePending, { size: 25, lineHeight: 42, gapAfter: 10 });
        }
      }
    });
    pages.push(...painter.finish());
    return pages;
  }
  // src/client.jsx
  var NS = "studyHelper";
  var PANEL_ID = "study-helper";
  var VERSION = "1.21.0";
  var API = "/api/study-helper";
  var PROJECT_KEY = "dsh.study-helper.project.v1";
  var SETTINGS_KEY = "dsh.study-helper.settings.v1";
  var PROXY_KEY_STORAGE = "dsh.study-helper.proxy-key.v1";
  var PROXY_KEY_EVENT = "study-helper:proxy-key-changed";
  var PROXY_MODEL_PATHS = /* @__PURE__ */ new Set(["/models", "/stage", "/verify", "/ocr", "/notes/summarize", "/extract/parse", "/extract/run", "/extract/text/run", "/extract/text/consolidate", "/feedback"]);
  function readProxyKey() {
    try {
      return String(window.localStorage.getItem(PROXY_KEY_STORAGE) || "").trim();
    } catch {
      return "";
    }
  }
  function writeProxyKey(value) {
    try {
      if (value) window.localStorage.setItem(PROXY_KEY_STORAGE, value);
      else window.localStorage.removeItem(PROXY_KEY_STORAGE);
      return true;
    } catch {
      return false;
    }
  }
  function notifyProxyKeyChanged() {
    try {
      window.dispatchEvent(new CustomEvent(PROXY_KEY_EVENT));
    } catch {
    }
  }
  function proxyKeyForPath(path) {
    return PROXY_MODEL_PATHS.has(path) ? readProxyKey() : "";
  }
  var MAX_IMAGES = 4;
  var MAX_QUESTIONS = 12;
  var SUBJECT_OPTIONS = ["待确认", "数学", "物理", "化学", "生物", "语文", "英语", "历史", "地理", "政治", "其他"];
  var DOC_TYPES = ["试卷", "课本", "板书", "未知"];
  var STAGES = ["knowledge", "example", "solution"];
  var TEXT = {
    "nav": ["学习助手", "Study helper"],
    "app.title": ["学习助手", "Study helper"],
    "app.subtitle": ["把题目照片变成可核对、可打印的学习报告", "From question photos to a reviewable study report"],
    "app.singleModel": ["单模型 · v1.19", "Single model · v1.19"],
    "app.model": ["模型", "Model"],
    "app.noModel": ["未发现可用模型", "No model available"],
    "app.modelHint": ["文本任务共用一个 DSH 模型；请在 DSH 中配置模型。", "All text stages share one DSH model. Configure a model in DSH first."],
    "app.restart": ["重新开始", "Start over"],
    "app.restartConfirm": ["确定清空当前任务、识别文字和已生成报告吗？已导出的 PDF 不会被删除。", "Clear this task, recognized text, and generated report? Exported PDFs will not be deleted."],
    "app.locked": ["当前题目已确认并锁定。要修改识别文字或题目，请先解锁；这会清空现有报告并需要重新生成。", "This task is confirmed and locked. Unlocking clears the report and requires regeneration."],
    "app.unlock": ["解锁并修改", "Unlock to edit"],
    "app.unlockConfirm": ["解锁会清空已经生成的知识点、例题、解析和校验结果，需要重新生成。是否继续？", "Unlocking clears generated knowledge points, examples, solutions and checks. Continue?"],
    "hero.title": ["拍下题目，导出解析。", "Photograph it. Export the solution."],
    "hero.body": ["上传题目照片，勾选要解析的题目，导出 PDF。照片会发送给所选模型服务识别文字，结果请核对。", "Upload question photos, tick the questions you want, and export a PDF. Photos are sent to the selected model to recognize text; review the result."],
    "hero.primary": ["上传题目照片", "Upload question photos"],
    "hero.dragHint": ["也可以直接把照片拖到页面任意位置", "You can also drop photos anywhere on this page"],
    "hero.secondary": ["直接粘贴题目文字", "Paste question text instead"],
    "drop.title": ["松开以添加题目照片", "Drop to add question photos"],
    "drop.hint": ["支持 PNG / JPG / WebP，最多 4 张", "PNG / JPG / WebP, up to 4 photos"],
    "hero.privacy": ["照片由所选模型识别", "Recognized by the selected model"],
    "hero.noSource": ["不伪造教材或真题来源", "No invented sources"],
    "hero.uncertain": ["待核实内容始终保留标记", "Uncertainty stays labelled"],
    "step.1": ["上传照片", "Upload photos"],
    "step.2": ["勾选题目", "Select questions"],
    "step.3": ["输出 PDF", "Export PDF"],
    "step.4": ["例题与解析", "Example & solution"],
    "step.5": ["程序校验", "Checks"],
    "step.6": ["学习报告", "Report"],
    "step1.title": ["上传题目照片", "Upload question photos"],
    "step1.desc": ["上传题目照片或粘贴文字，学习助手会用所选模型识别文字并整理成题目。", "Upload question photos or paste text; Study Helper uses the selected model to recognize the text and structure the questions."],
    "step1.add": ["添加照片", "Add photos"],
    "step1.dropTitle": ["点击或拖入题目照片", "Click or drop question photos"],
    "step1.dropHint": ["PNG / JPG / WebP · 最多 4 张 · 建议裁剪到题目区域", "PNG / JPG / WebP · up to 4 photos · crop to the question for best results"],
    "step1.photos": ["题目照片", "Question photos"],
    "step1.ocrTitle": ["识别文字", "Recognized text"],
    "step1.ocrPlaceholder": ["在这里粘贴题目文字，或先上传照片由模型识别；错字、上下标和公式请逐项核对。", "Paste the question text here, or upload a photo for the model to recognize; check characters, subscripts and formulas carefully."],
    "step1.privacy": ["照片会发送给所选模型服务用于识别文字；文本发送前仍会自动移除姓名、学号等标记。识别结果请核对。", "Photos are sent to the selected model to recognize text; names and student IDs are still removed from text before any later model call. Review the result."],
    "step1.extract": ["下一步：勾选题目", "Next: select questions"],
    "step1.extracting": ["正在整理题目…", "Structuring…"],
    "step1.noPhotos": ["还没有照片", "No photos yet"],
    "step1.noPhotosHint": ["上传题目照片，或直接在右侧编辑识别文字。", "Upload photos, or edit the recognized text on the right."],
    "step1.engineNote": ["照片由所选模型识别，可能有误；全部内容都需要你确认。", "The photo is recognized by the selected model and may contain mistakes; everything needs your confirmation."],
    "step1.retry": ["重新识别", "Recognize again"],
    "step1.remove": ["移除照片", "Remove photo"],
    "step1.recognizing": ["识别中…", "Recognizing…"],
    "step1.recognized": ["已识别", "Recognized"],
    "step1.zoom": ["查看原图", "View original"],
    "step1.blurry": ["照片可能偏模糊，建议裁剪到题目区域、保持正向并重拍。", "The photo may be blurry. Crop to the question area, keep it upright, and retake it in good light."],
    "step1.uncertainTitle": ["待核对字符", "Characters to check"],
    "step1.uncertainHint": ["黄色标出的是模型无法确认的字符，请对照原图在文本框里修正。", "Highlighted characters could not be read reliably. Compare them with the original photo and fix them in the text box."],
    "step1.failed": ["识别失败", "Recognition failed"],
    "step1.emptyText": ["未识别到文字", "No text recognized"],
    "step1.emptyHint": ["没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴题目文字。", "No text was recognized. Try a clear, upright photo cropped to the question, or paste the text."],
    "step1.emptyToast": ["“{name}”没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴题目文字。", "“{name}”: no text was recognized. Try a clear, upright photo cropped to the question, or paste the text."],
    "step1.waitHint": ["模型正在识别照片，请稍候…", "The model is recognizing the photo, please wait…"],
    "step1.emptyOcr": ["请先上传照片或粘贴题目文字。", "Upload a photo or paste question text first."],
    "step1.engineBadge": ["模型识别", "Model recognition"],
    "step2.title": ["勾选要解析的题目", "Select questions to solve"],
    "step2.desc": ["勾选需要解析的题目，需要时可点“修改题目内容”核对识别文字。", "Tick the questions you want. Use “Edit question” to check the recognized text if needed."],
    "step2.editQuestion": ["修改题目内容", "Edit question"],
    "step2.count": ["已勾选", "Selected"],
    "step2.lockedTitle": ["题目已确认", "Question confirmed"],
    "step2.lockedBody": ["当前内容已锁定，防止报告生成后发生无提示的变化。如需修改，请解锁；解锁会清空现有报告。", "This content is locked so the report cannot silently drift from it. Unlock to edit; your current report will be cleared."],
    "step2.unlock": ["解锁题目", "Unlock questions"],
    "step2.backOcr": ["返回上传照片", "Back to photos"],
    "step2.document": ["文档与学科", "Document and subject"],
    "step2.success": ["确认并生成", "Confirm and generate"],
    "step2.generating": ["正在启动…", "Starting…"],
    "step2.subjectPlaceholder": ["请选择学科", "Choose a subject"],
    "step2.question": ["第 {n} 题", "Question {n}"],
    "step2.viewOriginal": ["查看原图", "View original photo"],
    "step2.addQuestion": ["添加一题", "Add a question"],
    "step2.removeQuestion": ["删除这题", "Remove question"],
    "step2.number": ["题号", "Question number"],
    "step2.type": ["题型", "Question type"],
    "step2.score": ["分值", "Score"],
    "step2.stem": ["题干", "Question stem"],
    "step2.options": ["选项（每行一个）", "Options (one per line)"],
    "step2.given": ["已知条件（每行一条）", "Given conditions (one per line)"],
    "step2.target": ["求解目标", "Goal"],
    "step2.uncertain": ["待确认字段", "Uncertain fields"],
    "step2.addField": ["添加待确认字段", "Add uncertain field"],
    "step2.rawOcr": ["识别文字摘录（只读）", "Recognized text excerpt (read-only)"],
    "step2.metaNote": ["确认后自动生成解析和对应知识点。", "Solutions and knowledge points are generated after you confirm."],
    "step2.chooseSubject": ["请确认一个学科后再继续。", "Choose a subject before continuing."],
    "step2.needStem": ["已勾选的题目都需要题干。请先补齐空题干，或取消勾选该题。", "Every selected question needs a stem. Fill in empty stems or deselect the question."],
    "step2.pickOne": ["请至少勾选一道题目。", "Select at least one question."],
    "step2.include": ["纳入解析", "Include"],
    "step2.includeHint": ["取消勾选后，这道题不会进入解析和 PDF。", "When unchecked, this question is left out of the solution and PDF."],
    "step2.extractWarnings": ["提取校验提示", "Extraction checks"],
    "step2.viewReport": ["查看学习报告", "View study report"],
    "step2.retry": ["继续未完成任务", "Continue unfinished tasks"],
    "step2.rawOcrEmpty": ["没有保留识别文字片段。", "No recognized text excerpt was preserved."],
    "pipeline.title": ["正在生成 PDF 内容", "Preparing PDF content"],
    "pipeline.desc": ["学习助手正在自动整理每道题的解析和对应知识点，完成后即可导出 PDF。", "Solutions and knowledge points are being prepared. You can export the PDF once this finishes."],
    "pipeline.waiting": ["准备任务…", "Preparing tasks…"],
    "pipeline.errorTitle": ["生成已中断", "Generation stopped"],
    "pipeline.errorBody": ["没有保存不完整的报告。已完成的任务会保留，可以从失败或未完成的任务继续；也可以返回勾选题目。", "No incomplete report was saved. Completed tasks are kept; resume from the failed or unfinished task, or return to the confirmed questions."],
    "pipeline.retry": ["重试", "Retry"],
    "pipeline.back": ["返回上一步", "Back to previous step"],
    "pipeline.progressTitle": ["正在处理题目", "Working on questions"],
    "pipeline.retryHint": ["点击重试即可，已勾选的题目不会丢失。", "Retry — your selected questions are kept."],
    "pipeline.autoHint": ["无需其他操作，生成完成后会显示导出按钮。", "Nothing else to do; the export button appears when ready."],
    "pipeline.rawPreview": ["模型原始输出（部分）", "Raw model output (partial)"],
    "pipeline.progress": ["已完成 {done} / {total} 个任务", "{done} of {total} tasks complete"],
    "pipeline.taskReserved": ["单题内的知识点与解析有先后依赖；不同题目最多 3 题并发生成。独立复核是可选阶段，仅在开启且命中风险条件时调用。", "Within a question, the solution depends on the knowledge points; up to three questions run concurrently. Independent review is optional and only runs for eligible or high-risk questions."],
    "pipeline.runningTask": ["当前任务：{task}", "Current task: {task}"],
    "pipeline.errorCode": ["错误代码：{code}", "Error code: {code}"],
    "report.title": ["学习报告", "Study report"],
    "report.export": ["导出 PDF", "Export PDF"],
    "report.exporting": ["正在排版 PDF…", "Laying out PDF…"],
    "report.exported": ["PDF 已保存", "PDF saved"],
    "report.openFolder": ["打开所在文件夹", "Show in folder"],
    "report.downloadPdf": ["下载 PDF", "Download PDF"],
    "report.showFull": ["查看完整学习报告", "Show full study report"],
    "report.downloadJson": ["导出脱敏项目 JSON", "Export redacted project JSON"],
    "report.copyJson": ["复制任务 JSON", "Copy task JSON"],
    "report.copied": ["已复制", "Copied"],
    "report.questions": ["题目", "Questions"],
    "report.points": ["知识点", "Knowledge points"],
    "report.pending": ["待核实项", "Items to verify"],
    "report.checks": ["程序校验", "Program checks"],
    "report.checkPassed": ["通过", "Passed"],
    "report.checkReview": ["需人工复核", "Review needed"],
    "report.checkFailed": ["未通过", "Failed"],
    "report.checksTitle": ["程序校验明细", "Program check details"],
    "report.scope": ["程序只检查 JSON 结构、明确的 AI 标注、来源字段防护与简单数值等式；不验证学科结论的真实性。", "Programs check JSON shape, explicit AI labelling, source-field guards and simple numeric equalities; they do not verify subject-matter truth."],
    "report.noBlocking": ["没有阻止导出的结构或算式错误；标为“待核实”的内容仍需人工判断。", "No structural or arithmetic error blocks export; items marked “to verify” still need human judgement."],
    "report.blocking": ["程序发现必须修复的问题，当前不能导出。请重试生成或返回勾选题目。", "Program checks found blocking problems, so export is disabled. Retry generation or review the confirmed questions."],
    "report.arithmetic": ["简单等式验算", "Simple equality checks"],
    "report.noArithmetic": ["没有发现可直接验算的简单数值等式；复杂推导仍需人工复核。", "No simple numeric equality was found to evaluate; complex derivations still need human review."],
    "report.notYet": ["报告尚未完整生成。", "The report is not complete yet."],
    "report.taskLog": ["任务记录与扩展接口", "Task log and extension fields"],
    "report.taskLogNote": ["每个任务保留 task_id、agent、module、depends_on、parallel_group、cross_check 与 check。不同题目最多 3 题并发；独立复核仅在开启且命中条件时生成 verification 任务。", "Every task keeps task_id, agent, module, depends_on, parallel_group, cross_check and check. Up to three questions run concurrently; independent review adds verification tasks only when enabled and triggered."],
    "report.copySuccess": ["任务 JSON 已复制。", "Task JSON copied."],
    "report.copyFailed": ["无法写入剪贴板，请手动选择 JSON。", "Could not write to the clipboard; select the JSON manually."],
    "report.exportFailed": ["导出失败：{message}", "Export failed: {message}"],
    "report.generatedBy": ["生成模型：{model} · {time}", "Generated by {model} · {time}"],
    "report.version": ["学习助手 v1.18.0", "Study Helper v1.18.0"],
    "report.disclaimer": ["AI 解析仅供参考。复杂题、证明题和实验题仍需人工复核。", "AI explanations are for study reference only. Complex, proof and experimental questions still need human review."],
    "pdf.setupTitle": ["输出 PDF", "Export PDF"],
    "pdf.styleTag": ["3 种版式", "3 styles"],
    "pdf.styleLabel": ["PDF 版式", "PDF style"],
    "pdf.style.list": ["简洁清单版", "Concise checklist"],
    "pdf.style.listDesc": ["最简：题目、最终答案与知识点（仅所选讲解方式）。", "Minimal: questions, final answers and knowledge points (selected explanation only)."],
    "pdf.style.standard": ["普通标准版", "Standard"],
    "pdf.style.standardDesc": ["题目、精简关键步骤（最多 4 条短句）、最终答案与知识点（仅所选讲解方式）。", "Questions, up to four short key steps, final answers and knowledge points (selected explanation only)."],
    "pdf.style.advanced": ["进阶拓展版", "Advanced"],
    "pdf.style.advancedDesc": ["完整步骤与依据、知识点（仅所选讲解方式），以及易错点与待核实项。", "Full steps with reasons, knowledge points in the selected mode, plus common mistakes and items to verify."],
    "pdf.includeSolution": ["包含解析", "Include solution"],
    "pdf.includeKnowledge": ["包含知识点", "Include knowledge points"],
    "pdf.includeExample": ["包含 AI 例题", "Include AI example"],
    "zoom.close": ["关闭", "Close"],
    "zoom.cropHint": ["放大查看原图；在图上拖动框选看不清的区域，然后点击“重新识别框选区域”。", "Zoom in to inspect the photo. Drag over an unclear area, then select “Recognize selected area”."],
    "zoom.recognizing": ["正在识别框选区域…", "Recognizing the selected area…"],
    "zoom.reRecognize": ["重新识别框选区域", "Recognize selected area"],
    "zoom.result": ["局部识别结果（可编辑后追加）", "Selected-area result (edit before appending)"],
    "zoom.append": ["追加到 OCR 文本", "Append to OCR text"],
    "zoom.lowRes": ["当前项目只保存了缩略图，放大后可能比较模糊；重新上传照片后可查看清晰原图。", "This project only kept a small thumbnail, so zooming in may look blurry. Re-upload the photo to view a sharper original."],
    "pdf.knowledgeMode": ["知识点讲解方式", "Knowledge explanation style"],
    "pdf.knowledge.plain": ["通俗易懂", "Plain language"],
    "pdf.knowledge.imagery": ["依据定义的形象描述", "Vivid description based on the definition"],
    "pdf.knowledge.definition": ["全定义", "Full definition"],
    "pdf.setupHint": ["选择版式和内容后，点击下方“导出 PDF”。", "Choose a style and content, then use “Export PDF” below."],
    "review.title": ["独立复核", "Independent review"],
    "review.auto": ["自动（仅高风险）", "Auto (risk-gated)"],
    "review.strict": ["严格（逐题）", "Strict (every question)"],
    "review.off": ["关闭", "Off"],
    "review.hint": ["自动模式只复核失败或高风险的题，最多 3 题；严格模式逐题复核，会增加一次模型调用。关闭后只用程序校验。", "Auto reviews only failed or high-risk questions, up to three. Strict reviews every question and adds one model call each. Off uses programmatic checks only."],
    "task.verification": ["独立复核", "Independent review"],
    "report.original": ["原题", "Original question"],
    "report.options": ["选项", "Options"],
    "report.given": ["已知条件", "Given"],
    "report.target": ["求解目标", "Goal"],
    "report.uncertain": ["待确认", "To confirm"],
    "report.ocrExcerpt": ["识别文字摘录", "Recognized text excerpt"],
    "report.knowledge": ["相关知识点", "Related knowledge"],
    "report.noKnowledge": ["没有生成知识点。", "No knowledge points were generated."],
    "report.intuitive": ["通俗理解", "Plain-language explanation"],
    "report.plain": ["通俗易懂", "Easy to understand"],
    "report.imagery": ["依据定义的形象描述", "Vivid description based on the definition"],
    "report.formula": ["公式 / 定理", "Formula / theorem"],
    "report.conditions": ["适用条件", "Conditions of use"],
    "report.role": ["在本题中的作用", "Role in this question"],
    "report.mistakes": ["常见错误", "Common mistakes"],
    "report.source": ["来源", "Source"],
    "report.formulas": ["公式、定理及适用条件", "Formulas, theorems and conditions"],
    "report.noFormula": ["没有需要单独列出的公式或定理。", "No formula or theorem needs a separate entry."],
    "report.example": ["例题", "Example"],
    "report.aiBadge": ["AI 生成例题", "AI-generated example"],
    "report.aiNote": ["本题由 AI 根据原题知识点生成，不是教材题、真题或模拟题，仅作迁移练习。", "This is generated by AI from the question’s knowledge points. It is not a textbook, exam or mock-paper question and is for transfer practice only."],
    "report.exampleAnswer": ["参考答案", "Reference answer"],
    "report.exampleExplanation": ["解析过程", "Explanation"],
    "report.examplePending": ["这道例题的状态是“待核实”。", "This example is marked “to verify”."],
    "report.solution": ["原题完整解析", "Full solution to the original question"],
    "report.solutionKps": ["用到的知识点", "Knowledge points used"],
    "report.solutionFormulas": ["用到的公式与定理", "Formulas and theorems used"],
    "report.steps": ["解题步骤", "Solution steps"],
    "report.basis": ["依据", "Reason"],
    "report.finalAnswer": ["最终答案", "Final answer"],
    "report.unverified": ["待核实内容", "Items to verify"],
    "report.unverifiedEmpty": ["没有额外列出的待核实项；AI 推导仍需人工复核。", "No additional items to verify were listed; the AI derivation still needs human review."],
    "report.sources": ["来源", "Sources"],
    "report.sourcesEmpty": ["没有外部来源条目。", "No external sources are listed."],
    "report.sourcesNote": ["本版本没有联网检索。知识点来源未在用户输入中核实时保持“待核实”；AI 例题不对应任何教材、真题或模拟题来源。", "This version does not search the web. Knowledge sources not present in your input stay “to verify”; the AI example corresponds to no textbook, exam or mock-paper source."],
    "report.exportDir": ["保存位置：{path}", "Saved to {path}"],
    "report.exportPages": ["共 {n} 页", "{n} pages"],
    "report.errorDetails": ["模型返回与校验详情", "Model output and validation details"],
    "report.needConfirm": ["请先确认学科并开始生成报告。", "Confirm a subject and generate the report first."],
    "report.regenerate": ["重新生成报告", "Regenerate report"],
    "report.freeText": ["请参考上方校验明细；当前版本不直接编辑模型输出。", "Use the check details above; this version does not edit model output in place."],
    "modules.label": ["学习助手模块", "Study helper modules"],
    "modules.questions": ["题目解析", "Question solving"],
    "modules.notes": ["板书知识点", "Board knowledge"],
    "modules.extract": ["文本信息提取", "Text extraction"]
  };
  var CSS = `
.sh-page{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.5;font-variant-numeric:tabular-nums}
.sh-page *{box-sizing:border-box}
.sh-page button,.sh-page input,.sh-page textarea,.sh-page select{font:inherit}
.sh-topbar{flex:0 0 auto;min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:10px 26px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);z-index:4}
.sh-brand{display:flex;align-items:center;gap:11px;min-width:0}
.sh-brand-mark{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border-radius:11px;color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-1));border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,var(--dsw-alias-border-l1))}
.sh-brand-text{min-width:0}
.sh-title-row{display:flex;align-items:center;gap:8px}
.sh-title{font-size:15px;font-weight:700;letter-spacing:-.01em;white-space:nowrap}
.sh-version{font-size:10.5px;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);padding:2px 7px;border-radius:999px;white-space:nowrap}
.sh-topbar-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:420px}
.sh-topbar-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap;justify-content:flex-end}
.sh-model-picker{display:flex;align-items:center;gap:7px}
.sh-model-label{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.sh-select{height:34px;max-width:360px;min-width:150px;padding:0 28px 0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);outline:none}
.sh-select:focus-visible,.sh-input:focus-visible,.sh-textarea:focus-visible,.sh-chip-input:focus-within{outline:none;border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}
.sh-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;font-weight:550;cursor:pointer;white-space:nowrap;text-decoration:none;transition:background .15s,border-color .15s,transform .15s}
.sh-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1))}
.sh-btn:active:not(:disabled){transform:translateY(1px)}
.sh-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.sh-btn.primary{background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font-weight:650}
.sh-btn.primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 88%,var(--dsw-alias-bg-base));border-color:var(--dsw-alias-label-primary)}
.sh-btn.ghost{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary);padding:0 9px}
.sh-btn.ghost:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);border-color:transparent;color:var(--dsw-alias-label-primary)}
.sh-btn.danger{color:var(--dsw-alias-state-error-primary)}
.sh-btn.small{height:28px;padding:0 9px;font-size:11.5px;border-radius:8px}
.sh-btn.block{width:100%}
.sh-btn:disabled{opacity:.45;cursor:not-allowed}
.sh-main-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 24px 60px;scrollbar-gutter:stable}
.sh-content{max-width:1180px;margin:0 auto;padding-top:20px}
.sh-hero-wrap{max-width:1180px;margin:0 auto;padding:clamp(22px,4vw,50px) 0 50px}
.sh-drop-overlay{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-bg-base) 82%,transparent);border:2px dashed var(--dsw-alias-brand-primary);border-radius:18px;pointer-events:none}
.sh-drop-overlay-card{display:flex;flex-direction:column;align-items:center;gap:10px;padding:30px 44px;border-radius:20px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 24px 70px -34px color-mix(in srgb,var(--dsw-alias-label-primary) 42%,transparent);color:var(--dsw-alias-brand-primary)}
.sh-drop-overlay-title{font-size:17px;font-weight:700;color:var(--dsw-alias-label-primary)}
.sh-drop-overlay-hint{font-size:12px;color:var(--dsw-alias-label-secondary)}
.sh-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:minmax(0,1.08fr) minmax(300px,.92fr);gap:24px;align-items:stretch;border:1px solid var(--dsw-alias-border-l1);border-radius:24px;background:radial-gradient(circle at 83% 15%,color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent),transparent 43%),var(--dsw-alias-bg-layer-1);box-shadow:0 24px 70px -46px color-mix(in srgb,var(--dsw-alias-label-primary) 38%,transparent)}
.sh-hero-copy{padding:clamp(24px,4.2vw,52px);display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:16px}
.sh-eyebrow{display:inline-flex;align-items:center;gap:6px;min-height:25px;padding:3px 9px;border-radius:999px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 24%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);font-size:11px;font-weight:650;letter-spacing:.02em}
.sh-hero h1{margin:0;font-size:clamp(34px,3.4vw,50px);line-height:1.1;letter-spacing:-.035em;font-weight:700;max-width:100%;white-space:normal;word-break:keep-all}
.sh-hero p{margin:0;color:var(--dsw-alias-label-secondary);font-size:14.5px;line-height:1.78;max-width:58ch}
.sh-hero-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:4px}
.sh-hero-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}
.sh-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.4}
.sh-chip svg{flex:0 0 auto;color:var(--dsw-alias-state-success-primary)}
.sh-hero-art{position:relative;display:flex;align-items:center;justify-content:center;padding:28px 28px 28px 0;min-height:300px}
.sh-hero-art svg{width:min(100%,430px);height:auto;filter:drop-shadow(0 24px 32px color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,transparent))}
.sh-art-ring{stroke:var(--dsw-alias-border-l1);fill:var(--dsw-alias-bg-layer-2)}
.sh-art-paper{fill:var(--dsw-alias-bg-layer-1);stroke:var(--dsw-alias-border-l2)}
.sh-art-page-left{fill:var(--dsw-alias-brand-primary)}
.sh-art-page-right{fill:color-mix(in srgb,var(--dsw-alias-brand-primary) 52%,var(--dsw-alias-bg-layer-1))}
.sh-art-line{stroke:var(--dsw-alias-bg-base);stroke-opacity:.75}
.sh-art-spine{stroke:var(--dsw-alias-brand-primary);stroke-width:4;stroke-linecap:round;opacity:.55}
.sh-art-scan{fill:none;stroke:var(--dsw-alias-state-success-primary);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sh-art-math{fill:var(--dsw-alias-label-primary);font-size:25px;font-weight:700;font-family:"Cambria Math","Microsoft YaHei",serif}
.sh-feature-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px}
.sh-feature{padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1)}
.sh-feature-title{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:650;margin-bottom:5px}
.sh-feature-title svg{color:var(--dsw-alias-brand-primary)}
.sh-feature p{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.65}
.sh-steps{position:relative;max-width:1180px;margin:20px auto 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:8px 10px 6px;border:0;border-radius:0;background:transparent}
.sh-stepper-line{position:absolute;top:29px;left:8.5%;right:8.5%;height:2px;background:var(--dsw-alias-border-l1);z-index:0}
.sh-step{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:7px;min-width:0;padding:3px 4px 5px;border:0;border-radius:12px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.sh-step:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.sh-step:disabled{cursor:default;opacity:.72}
.sh-step:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.sh-step-circle{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--dsw-alias-bg-layer-1);border:2px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:700;transition:background .2s,border-color .2s,color .2s}
.sh-step.active .sh-step-circle{background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)}
.sh-step.completed .sh-step-circle{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l1));color:var(--dsw-alias-brand-primary)}
.sh-step.warn .sh-step-circle{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,var(--dsw-alias-bg-layer-1));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 36%,var(--dsw-alias-border-l1));color:var(--dsw-alias-state-warn-primary)}
.sh-step-label{font-size:11.5px;line-height:1.25;text-align:center;overflow-wrap:anywhere;max-width:100%}
.sh-step.active .sh-step-label{color:var(--dsw-alias-label-primary);font-weight:650}
.sh-step.completed .sh-step-label{color:var(--dsw-alias-label-secondary)}
.sh-step.warn .sh-step-label{color:var(--dsw-alias-state-warn-primary)}
.sh-page-head{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:18px}
.sh-page-head h1{margin:7px 0 5px;font-size:27px;line-height:1.2;letter-spacing:-.025em;font-weight:700}
.sh-page-head p{margin:0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.7;max-width:78ch}
.sh-head-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.sh-card{padding:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}
.sh-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.sh-card-title{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:650;min-width:0}
.sh-card-title svg{color:var(--dsw-alias-brand-primary);flex:0 0 auto}
.sh-muted{color:var(--dsw-alias-label-secondary)}
.sh-hint{margin:7px 0 0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.65}
.sh-ocr-grid{display:grid;grid-template-columns:minmax(260px,338px) minmax(0,1fr);gap:16px;align-items:start}
.sh-dropzone{display:flex;align-items:center;gap:11px;width:100%;padding:15px 14px;border:1.5px dashed color-mix(in srgb,var(--dsw-alias-brand-primary) 32%,var(--dsw-alias-border-l2));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 4%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer;transition:background .15s,border-color .15s}
.sh-dropzone:hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1))}
.sh-dropzone:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.sh-dropzone.disabled{opacity:.58;pointer-events:none}
.sh-drop-icon{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border-radius:11px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary)}
.sh-drop-title{display:block;font-size:12.5px;font-weight:650}
.sh-drop-hint{display:block;font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px;line-height:1.5}
.sh-photo-list{display:flex;flex-direction:column;gap:8px;margin-top:11px}
.sh-photo{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:9px;align-items:center;padding:7px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);min-width:0}
.sh-photo img{width:54px;height:58px;object-fit:cover;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);display:block}
.sh-photo-placeholder{width:54px;height:58px;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);display:grid;place-items:center;color:var(--dsw-alias-label-secondary)}
.sh-photo-name{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sh-photo-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:3px}
.sh-photo-actions{display:flex;gap:2px;align-items:center}
.sh-status{display:inline-flex;align-items:center;gap:4px;min-height:21px;padding:1px 7px;border-radius:999px;font-size:10px;line-height:1.4;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.sh-status.ready{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 11%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-success-primary)}
.sh-status.failed{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 11%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary)}
.sh-status.running{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary)}
.sh-empty{padding:24px 12px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.7;border:1px dashed var(--dsw-alias-border-l1);border-radius:12px;margin-top:10px}
.sh-empty strong{display:block;color:var(--dsw-alias-label-primary);font-size:12.5px;margin-bottom:3px}
.sh-textarea,.sh-input{width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:11px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:10px 12px;outline:none;font-size:13px;line-height:1.75}
.sh-textarea{min-height:380px;resize:vertical;white-space:pre-wrap}
.sh-textarea.small{min-height:92px}
.sh-textarea:read-only,.sh-input:disabled{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);cursor:default}
.sh-privacy-note{display:flex;align-items:flex-start;gap:8px;margin:11px 0 0;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.65}
.sh-privacy-note svg{flex:0 0 auto;color:var(--dsw-alias-brand-primary);margin-top:1px}
.sh-actionbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px}
.sh-lock-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:15px;padding:11px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 26%,var(--dsw-alias-border-l1));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-bg-layer-1));font-size:12px;line-height:1.65}
.sh-lock-copy{display:flex;align-items:flex-start;gap:8px;flex:1 1 340px;min-width:0}
.sh-lock-copy svg{flex:0 0 auto;color:var(--dsw-alias-state-warn-primary);margin-top:1px}
.sh-lock-title{font-weight:650;display:block;margin-bottom:1px}
.sh-meta-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.sh-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.sh-field.full{grid-column:1/-1}
.sh-field label{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-weight:550}
.sh-field .sh-input,.sh-field .sh-select{max-width:none;min-width:0;height:37px}
.sh-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.sh-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.sh-question-card{padding:18px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);margin-top:13px}
.sh-question-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:13px}
.sh-qcheck{display:inline-flex;align-items:center;gap:8px;flex:1;min-width:0;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;user-select:none}
.sh-qcheck>input{flex:0 0 auto;width:16px;height:16px;accent-color:var(--dsw-alias-brand-primary)}
.sh-qcheck .sh-question-title{color:var(--dsw-alias-label-primary);min-width:0;flex-wrap:wrap}
.sh-q-preview{margin:0;color:var(--dsw-alias-label-primary);font-size:13.5px;line-height:1.75;white-space:pre-wrap;word-break:break-word;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.sh-q-edit{margin-top:12px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1)}
.sh-q-edit[open]>summary{margin-bottom:8px}
.sh-pdf-setup{margin-bottom:16px}
.sh-pdf-styles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:6px}
.sh-pdf-style{display:flex;flex-direction:column;gap:5px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer}
.sh-pdf-style:hover{border-color:var(--dsw-alias-brand-primary)}
.sh-pdf-style.active{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-1));box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}
.sh-pdf-style-name{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:650}
.sh-pdf-radio{width:14px;height:14px;border-radius:50%;border:1.5px solid var(--dsw-alias-border-l2);flex:0 0 auto}
.sh-pdf-style.active .sh-pdf-radio{border-color:var(--dsw-alias-brand-primary);background:radial-gradient(circle,var(--dsw-alias-brand-primary) 0 42%,transparent 46%)}
.sh-pdf-style-desc{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.sh-pdf-toggles{display:flex;gap:18px;flex-wrap:wrap;margin-top:12px}
.sh-pdf-toggle{display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:var(--dsw-alias-label-primary);cursor:pointer;user-select:none}
.sh-pdf-toggle input{width:15px;height:15px;accent-color:var(--dsw-alias-brand-primary)}
.sh-pdf-knowledge{margin-top:14px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}
.sh-pdf-knowledge-label{font-size:12px;font-weight:650;color:var(--dsw-alias-label-primary);margin-bottom:8px}
.sh-pdf-modes{display:flex;flex-wrap:wrap;gap:8px}
.sh-pdf-mode{height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;cursor:pointer;transition:background .15s,border-color .15s}
.sh-pdf-mode:hover{border-color:var(--dsw-alias-brand-primary)}
.sh-pdf-mode.active{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);font-weight:650}
.sh-minimal-home{min-height:calc(100vh - 300px);display:flex;align-items:center;justify-content:center;padding:56px 24px}
.sh-minimal-copy{max-width:640px;display:flex;flex-direction:column;gap:20px}
.sh-minimal-copy h1{margin:0;font-size:clamp(30px,4vw,46px);line-height:1.15;letter-spacing:-.03em;font-weight:650}
.sh-minimal-copy p{margin:0;color:var(--dsw-alias-label-secondary);font-size:14.5px;line-height:1.8}
.sh-minimal-copy .sh-hero-actions{margin-top:6px}
.sh-minimal-hint{font-size:12px!important}
.sh-minimal-report{padding-top:24px;display:flex;flex-direction:column;gap:16px}
.sh-minimal-head h1{margin:0;font-size:26px;letter-spacing:-.02em;font-weight:650}
.sh-minimal-head p{margin:6px 0 0}
.sh-minimal-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.sh-minimal-saved{border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:12px 14px;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.7;word-break:break-all}
.sh-minimal-report .sh-card.sh-pdf-setup{margin-bottom:0}
.sh-card.sh-pdf-setup{background:transparent;border:0;border-bottom:1px solid var(--dsw-alias-border-l1);border-radius:0;padding:0 0 16px;margin-bottom:20px}
.sh-card.sh-pdf-setup .sh-pdf-style{border-radius:10px;background:transparent}
.sh-card.sh-pdf-setup .sh-pdf-style.active{background:var(--dsw-alias-bg-layer-1);box-shadow:none}
@media (max-width:720px){.sh-pdf-styles{grid-template-columns:1fr}}
.sh-question-title{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700}
.sh-qid{font-size:10px;font-weight:600;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:1px 7px}
.sh-stack{display:flex;flex-direction:column;gap:12px}
.sh-chip-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.sh-chip-input{display:inline-flex;align-items:center;height:28px;padding:0 3px 0 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-base);min-width:108px;max-width:100%}
.sh-chip-input input{width:104px;min-width:60px;border:0;background:transparent;color:var(--dsw-alias-label-primary);outline:none;font-size:11.5px;padding:0}
.sh-chip-input button{width:22px;height:22px;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;display:grid;place-items:center;padding:0}
.sh-chip-input button:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.sh-add-chip{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 9px;border:1px dashed var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:11px;cursor:pointer}
.sh-add-chip:hover{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.sh-details{margin-top:7px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.sh-details summary{cursor:pointer;font-weight:550;outline:none}
.sh-details summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:6px}
.sh-code{margin:8px 0 0;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;font-family:"Cambria Math","Microsoft YaHei",monospace;font-size:11.5px;line-height:1.65;max-height:270px;overflow:auto}
.sh-confirm-bar{position:static;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:16px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}
.sh-confirm-note{display:flex;align-items:flex-start;gap:8px;flex:1 1 360px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.6}
.sh-confirm-note svg{flex:0 0 auto;color:var(--dsw-alias-brand-primary);margin-top:1px}
.sh-pipeline{max-width:920px;margin:0 auto;padding-top:26px}
.sh-progress{height:8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden;margin:12px 0 6px}
.sh-progress>span{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary);transition:width .3s ease}
.sh-task-list{display:flex;flex-direction:column;gap:8px;margin-top:15px}
.sh-task{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.sh-task-icon{width:28px;height:28px;display:grid;place-items:center;border-radius:9px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}
.sh-task.running .sh-task-icon{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-1))}
.sh-task.done .sh-task-icon{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,var(--dsw-alias-bg-layer-1))}
.sh-task.error .sh-task-icon{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,var(--dsw-alias-bg-layer-1))}
.sh-task-title{font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.sh-task-meta{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:2px;overflow-wrap:anywhere}
.sh-error-card{margin-top:14px;padding:16px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,var(--dsw-alias-border-l1));border-radius:16px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 6%,var(--dsw-alias-bg-layer-1))}
.sh-error-head{display:flex;align-items:center;gap:8px;color:var(--dsw-alias-state-error-primary);font-size:13px;font-weight:700;margin-bottom:5px}
.sh-error-card p{margin:0 0 9px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.7}
.sh-report{max-width:1180px;margin:0 auto;padding-top:22px}
.sh-report-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:14px}
.sh-report-head h1{margin:6px 0 4px;font-size:27px;line-height:1.2;letter-spacing:-.025em}
.sh-report-head p{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6}
.sh-report-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.sh-stat-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}
.sh-stat{padding:13px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1);min-width:0}
.sh-stat-label{font-size:11px;color:var(--dsw-alias-label-secondary);margin-bottom:5px}
.sh-stat-value{font-size:21px;line-height:1.2;font-weight:700;letter-spacing:-.02em}
.sh-stat-note{font-size:10.5px;color:var(--dsw-alias-label-secondary);margin-top:4px}
.sh-q-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:15px 0 12px}
.sh-q-tab{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:4px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:600;cursor:pointer}
.sh-q-tab:hover{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.sh-q-tab.active{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 42%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary)}
.sh-section{margin-bottom:11px;padding:17px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}
.sh-section-head{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.sh-section-icon{width:28px;height:28px;flex:0 0 28px;display:grid;place-items:center;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary)}
.sh-section-title{font-size:13.5px;font-weight:700;letter-spacing:-.005em}
.sh-section-badge{margin-left:auto}
.sh-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13.5px;line-height:1.82;color:var(--dsw-alias-label-primary)}
.sh-text.small{font-size:12px;line-height:1.7;color:var(--dsw-alias-label-secondary)}
.sh-text.lead{font-size:14.5px;line-height:1.85}
.sh-formula{margin:7px 0;padding:9px 12px;border-left:3px solid var(--dsw-alias-brand-primary);border-radius:0 10px 10px 0;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-family:"Cambria Math","Microsoft YaHei",monospace;font-size:12.5px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;overflow-x:auto}
.sh-kp{padding-top:12px;margin-top:12px;border-top:1px solid var(--dsw-alias-border-l1)}
.sh-kp:first-child{padding-top:0;margin-top:0;border-top:0}
.sh-kp-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:5px}
.sh-kp-name{font-size:13px;font-weight:700}
.sh-sub-label{display:flex;align-items:center;gap:6px;margin-top:10px;font-size:11.5px;font-weight:650;color:var(--dsw-alias-label-secondary)}
.sh-list{margin:6px 0 0;padding-left:18px;font-size:12.5px;line-height:1.78;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.sh-list li+li{margin-top:3px}
.sh-badge{display:inline-flex;align-items:center;gap:4px;min-height:21px;padding:1px 8px;border-radius:999px;font-size:10.5px;font-weight:600;line-height:1.4;white-space:nowrap;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border:1px solid transparent}
.sh-badge.brand{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,var(--dsw-alias-border-l1))}
.sh-badge.success{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 18%,var(--dsw-alias-border-l1))}
.sh-badge.warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 20%,var(--dsw-alias-border-l1))}
.sh-badge.error{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 20%,var(--dsw-alias-border-l1))}
.sh-example-note{display:flex;align-items:flex-start;gap:8px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 24%,var(--dsw-alias-border-l1));border-radius:11px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.65;margin-bottom:10px}
.sh-example-note svg{flex:0 0 auto;color:var(--dsw-alias-state-warn-primary);margin-top:1px}
.sh-answer{margin-top:8px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 20%,var(--dsw-alias-border-l1));border-radius:11px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 7%,var(--dsw-alias-bg-layer-1));font-size:13.5px;font-weight:600;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}
.sh-sol-step{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;padding:10px 0;border-top:1px solid var(--dsw-alias-border-l1)}
.sh-sol-step:first-child{border-top:0;padding-top:2px}
.sh-sol-num{width:26px;height:26px;display:grid;place-items:center;border-radius:50%;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font-size:11px;font-weight:700}
.sh-sol-content{font-size:13px;line-height:1.78;white-space:pre-wrap;overflow-wrap:anywhere}
.sh-sol-reason{margin-top:5px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
.sh-audit-card{padding:16px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1);margin-bottom:12px}
.sh-audit-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.sh-audit-title{font-size:13px;font-weight:700;margin-right:auto}
.sh-audit-item{display:flex;align-items:flex-start;gap:7px;padding:4px 0;font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.sh-audit-item svg{flex:0 0 auto;margin-top:2px}
.sh-audit-item.error{color:var(--dsw-alias-state-error-primary)}
.sh-audit-item.warning{color:var(--dsw-alias-state-warn-primary)}
.sh-audit-item.success{color:var(--dsw-alias-state-success-primary)}
.sh-audit-meta{font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary);margin:7px 0 0}
.sh-saved-box{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 24%,var(--dsw-alias-border-l1));border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 6%,var(--dsw-alias-bg-layer-1))}
.sh-saved-title{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:650;color:var(--dsw-alias-state-success-primary)}
.sh-saved-path{font-size:11px;color:var(--dsw-alias-label-secondary);margin-top:3px;overflow-wrap:anywhere}
.sh-export-blocked{margin-bottom:12px;padding:11px 13px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 26%,var(--dsw-alias-border-l1));border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 6%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.65}
.sh-tasklog{margin-top:16px;padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}
.sh-tasklog summary{cursor:pointer;font-size:12.5px;font-weight:650;outline:none}
.sh-tasklog summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;border-radius:6px}
.sh-tasklog p{margin:8px 0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.65}
.sh-tasklog-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}
.sh-report-footer{margin:24px 0 4px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.7}
.sh-footer-row{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
.sh-toast{position:absolute;right:24px;bottom:20px;z-index:30;display:flex;align-items:flex-start;gap:8px;max-width:min(560px,calc(100% - 32px));padding:11px 13px;border:1px solid var(--dsw-alias-border-l2);border-left-width:3px;border-radius:12px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 20px 46px -22px color-mix(in srgb,var(--dsw-alias-label-primary) 42%,transparent);font-size:12px;line-height:1.65;animation:sh-toast-in .18s ease}
.sh-toast svg{flex:0 0 auto;margin-top:1px}
.sh-toast.success{border-left-color:var(--dsw-alias-state-success-primary)}
.sh-toast.success svg{color:var(--dsw-alias-state-success-primary)}
.sh-toast.error{border-left-color:var(--dsw-alias-state-error-primary)}
.sh-toast.error svg{color:var(--dsw-alias-state-error-primary)}
.sh-toast.warn{border-left-color:var(--dsw-alias-state-warn-primary)}
.sh-toast.warn svg{color:var(--dsw-alias-state-warn-primary)}
.sh-toast.info{border-left-color:var(--dsw-alias-brand-primary)}
.sh-toast.info svg{color:var(--dsw-alias-brand-primary)}
.sh-module-tabs{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;padding:3px;border:1px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-2)}
.sh-module-tab{height:28px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
.sh-module-tab:hover{color:var(--dsw-alias-label-primary)}
.sh-module-tab.active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent)}
.sh-module-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.sh-topbar-center{display:flex;align-items:center;justify-content:center;gap:10px;flex:1 1 auto;min-width:0;flex-wrap:wrap}
.sh-proxy-key-trigger{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
.sh-proxy-key-trigger:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.sh-proxy-key-trigger:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.sh-proxy-key-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-tertiary);flex:0 0 auto}
.sh-proxy-key-trigger.has-key .sh-proxy-key-dot{background:var(--dsw-alias-state-success-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-success-primary) 16%,transparent)}
.sh-proxy-key-modal-backdrop{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(8,14,10,.42);backdrop-filter:blur(2px)}
.sh-proxy-key-modal{width:min(460px,100%);padding:22px;border:1px solid var(--dsw-alias-border-l1);border-radius:18px;background:var(--dsw-alias-bg-base);box-shadow:0 24px 80px -24px rgba(0,0,0,.55);color:var(--dsw-alias-label-primary)}
.sh-proxy-key-modal h2{margin:0 0 6px;font-size:17px;letter-spacing:-.01em}
.sh-proxy-key-modal p{margin:0 0 14px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.7}
.sh-proxy-key-input{width:100%;height:40px;padding:0 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.sh-proxy-key-input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}
.sh-proxy-key-status{min-height:1.6em;margin:9px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary)}
.sh-proxy-key-status.error{color:var(--dsw-alias-state-error-primary)}
.sh-proxy-key-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;flex-wrap:wrap}
.sh-proxy-key-actions .sh-btn{margin:0}
.sh-spin{animation:sh-spin 1s linear infinite}
@keyframes sh-spin{to{transform:rotate(360deg)}}
@keyframes sh-toast-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
.sh-hidden{display:none!important}
@media (max-width:1080px){
  .sh-hero{grid-template-columns:1fr}
  .sh-hero-art{padding:0 28px 32px;min-height:0}
  .sh-hero-art svg{max-width:330px}
  .sh-hero h1{max-width:16ch}
  .sh-feature-grid{grid-template-columns:1fr}
  .sh-ocr-grid{grid-template-columns:1fr}
  .sh-textarea{min-height:300px}
}
@media (max-width:760px){
  .sh-topbar{padding:10px 14px;align-items:flex-start;gap:10px}
  .sh-topbar-sub{display:none}
  .sh-version{display:none}
  .sh-model-label{display:none}
  .sh-select{max-width:170px;min-width:118px;height:32px;font-size:11.5px}
  .sh-topbar-actions{gap:6px}
  .sh-topbar-center{justify-content:flex-start;gap:6px}
  .sh-proxy-key-trigger{height:32px;padding:0 9px;font-size:11.5px}
  .sh-btn{height:32px;padding:0 10px}
  .sh-main-scroll{padding:0 13px 44px}
  .sh-hero-wrap{padding-top:16px}
  .sh-hero{border-radius:18px}
  .sh-hero-copy{padding:22px 20px}
  .sh-hero h1{font-size:34px}
  .sh-hero-art{padding:0 20px 26px}
  .sh-steps{padding:11px 4px 8px;gap:0}
  .sh-step-label{font-size:9.5px}
  .sh-step-circle{width:27px;height:27px;font-size:10.5px}
  .sh-stepper-line{top:25px}
  .sh-page-head,.sh-report-head{flex-direction:column}
  .sh-head-actions,.sh-report-actions{justify-content:flex-start}
  .sh-page-head h1,.sh-report-head h1{font-size:24px}
  .sh-card,.sh-question-card,.sh-section{padding:14px}
  .sh-meta-grid,.sh-grid-3,.sh-grid-2{grid-template-columns:1fr}
  .sh-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .sh-confirm-bar{bottom:6px;padding:10px}
  .sh-textarea{min-height:260px}
  .sh-toast{right:12px;bottom:12px}
}
.sh-photo-zoom{padding:0;border:0;background:none;border-radius:8px;display:block;cursor:zoom-in;line-height:0}
.sh-photo-zoom:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.sh-q-zoom{margin-top:8px}
.sh-uncertain-preview{margin-top:10px;padding:11px 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-bg-base))}
.sh-uncertain-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.sh-uncertain-text{margin:0;max-height:220px;overflow:auto;white-space:pre-wrap;word-break:break-word;font-family:inherit;font-size:12.5px;line-height:1.7;color:var(--dsw-alias-label-primary)}
.sh-uncertain-text mark{background:#ffe58a;color:#3a2a00;border-radius:3px;padding:0 2px;font-weight:700}
.sh-zoom-backdrop{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,20,30,.62)}
.sh-zoom-panel{width:min(980px,100%);max-height:calc(100vh - 40px);display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);box-shadow:0 24px 60px rgba(0,0,0,.35);overflow:hidden}
.sh-zoom-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.sh-zoom-title{font-size:13px;font-weight:700;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-zoom-actions{display:flex;align-items:center;gap:6px;flex:none}
.sh-zoom-hint{margin:0}
.sh-zoom-body{flex:1;min-height:0;overflow:auto;padding:8px;border-radius:12px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2)}
.sh-zoom-stage{position:relative;margin:0 auto;cursor:crosshair;user-select:none}
.sh-zoom-selection{position:absolute;border:2px solid var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent);pointer-events:none}
.sh-zoom-footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.sh-zoom-result{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.sh-zoom-result .sh-textarea{width:100%;min-height:92px}
@media (max-width:640px){.sh-zoom-backdrop{padding:8px}.sh-zoom-panel{padding:12px;max-height:calc(100vh - 16px)}}
@media (prefers-reduced-motion:reduce){.sh-spin{animation:none}.sh-toast{animation:none}.sh-btn,.sh-progress>span,.sh-step-circle{transition:none}}
`;
  var ICON_PATHS = {
    book: ["M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z", "M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5v-16Z", "M8 8h1.5M8 12h1.5M14.5 8H16M14.5 12H16"],
    upload: ["M12 16V4", "m7 9 5-5 5 5", "M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"],
    camera: ["M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z", "M12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"],
    check: ["m5 12 4.2 4.2L19 6.5"],
    refresh: ["M20 7v5h-5", "M4 17v-5h5", "M6.2 8.3A7 7 0 0 1 19 10", "M17.8 15.7A7 7 0 0 1 5 14"],
    alert: ["M12 3 2.8 19h18.4L12 3Z", "M12 9v5", "M12 17.3v.1"],
    info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 11v5", "M12 7.5v.1"],
    shield: ["M12 3 5 6v5c0 4.4 2.8 8 7 10 4.2-2 7-5.6 7-10V6l-7-3Z", "m9 12 2 2 4-4.2"],
    image: ["M4 5h16v14H4z", "m4 16 4.5-4.5 3.2 3.2 2.2-2.2L20 18.7", "M15.5 9.5h.1"],
    sparkles: ["m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z", "m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z", "m5 14 .6 1.6L7 16.2l-1.4.6L5 18.4l-.6-1.6L3 16.2l1.4-.6L5 14Z"],
    arrowRight: ["M5 12h14", "m13 6 6 6-6 6"],
    arrowLeft: ["M19 12H5", "m11 6-6 6 6 6"],
    trash: ["M4 7h16", "M9 7V4h6v3", "m6 7 .8 13h10.4L18 7", "M10 11v5M14 11v5"],
    download: ["M12 3v12", "m7 10 5 5 5-5", "M4 19h16"],
    folder: ["M3 7a1 1 0 0 1 1-1h6l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Z"],
    copy: ["M8 8h12v12H8z", "M16 8V4H4v12h4"],
    x: ["m6 6 12 12M18 6 6 18"],
    chevronDown: ["m6 9 6 6 6-6"],
    plus: ["M12 5v14M5 12h14"],
    lock: ["M6 10h12v10H6z", "M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"],
    unlock: ["M6 10h12v10H6z", "M8.5 10V7.5a3.5 3.5 0 0 1 6.7-1.4"],
    model: ["M8 8h8v8H8z", "M4 9h4M4 15h4M16 9h4M16 15h4", "M9 4v4M15 4v4M9 16v4M15 16v4"],
    file: ["M6 3h8l4 4v14H6z", "M14 3v5h4", "M9 12h6M9 16h6"],
    list: ["M8 6h12M8 12h12M8 18h12", "M4 6h.1M4 12h.1M4 18h.1"],
    wrench: ["M14.5 6.5a4 4 0 0 0-5.2 5.2L3 18l3 3 6.3-6.3a4 4 0 0 0 5.2-5.2l-2.4 2.4-3-3 2.4-2.4Z"],
    clipboard: ["M8 5h8v16H8z", "M10 3h4v4h-4z", "M10 11h4M10 15h4"],
    formula: ["M5 5h7M8.5 5 5 19M5 12h5", "M14 9h5M14 15h5M16.5 9v6"]
  };
  function Icon({ name, size = 18, className = "" }) {
    const paths = ICON_PATHS[name] || ICON_PATHS.info;
    return /* @__PURE__ */ h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", className }, paths.map((d, index) => /* @__PURE__ */ h("path", { key: index, d })));
  }
  function SidebarIcon({ size = 18 }) {
    return /* @__PURE__ */ h("svg", { width: size, height: size, viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", style: { display: "block", flex: "0 0 auto" } }, /* @__PURE__ */ h("path", { d: "M4.5 9.2c3.5-1.5 7.2-1.6 11 .1v18.4c-3.3-1.5-6.9-1.5-11-.1V9.2Z", stroke: "currentColor", strokeWidth: "2.1", strokeLinejoin: "round" }), /* @__PURE__ */ h("path", { d: "M31.5 9.2c-3.5-1.5-7.2-1.6-11 .1v18.4c3.3-1.5 6.9-1.5 11-.1V9.2Z", stroke: "currentColor", strokeWidth: "2.1", strokeLinejoin: "round" }), /* @__PURE__ */ h("path", { d: "M18 9.7v18.3", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }), /* @__PURE__ */ h("path", { d: "M8.8 14.1h3.5M8.8 18.3h3.5M23.7 14.1h3.5M23.7 18.3h3.5", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", opacity: ".62" }), /* @__PURE__ */ h("circle", { cx: "27.2", cy: "6.3", r: "2.2", fill: "var(--dsw-alias-brand-primary)" }));
  }
  function Badge({ tone = "", children }) {
    return /* @__PURE__ */ h("span", { className: `sh-badge ${tone}` }, children);
  }
  function Section({ icon, title, badge, children }) {
    return /* @__PURE__ */ h("section", { className: "sh-section" }, /* @__PURE__ */ h("div", { className: "sh-section-head" }, /* @__PURE__ */ h("span", { className: "sh-section-icon" }, /* @__PURE__ */ h(Icon, { name: icon, size: 16 })), /* @__PURE__ */ h("span", { className: "sh-section-title" }, title), badge ? /* @__PURE__ */ h("span", { className: "sh-section-badge" }, badge) : null), children);
  }
  function HeroArt() {
    return /* @__PURE__ */ h("svg", { viewBox: "0 0 440 370", fill: "none", role: "img", "aria-label": "一张被扫描的题目纸和一支笔" }, /* @__PURE__ */ h("ellipse", { className: "sh-art-ring", cx: "225", cy: "185", rx: "183", ry: "155" }), /* @__PURE__ */ h("g", { transform: "rotate(-5 220 185)" }, /* @__PURE__ */ h("rect", { className: "sh-art-paper", x: "108", y: "49", width: "246", height: "284", rx: "18", strokeWidth: "2" }), /* @__PURE__ */ h("path", { d: "M139 87c46-9 88 1 126 21v190c-36-19-77-27-126-15V87Z", className: "sh-art-page-left" }), /* @__PURE__ */ h("path", { d: "M265 108c20-9 40-12 62-10v190c-22-2-42 0-62 10V108Z", className: "sh-art-page-right" }), /* @__PURE__ */ h("path", { d: "M265 108v200", className: "sh-art-spine" }), /* @__PURE__ */ h("path", { d: "M154 120h63M154 144h63M154 168h47", stroke: "var(--dsw-alias-bg-base)", strokeWidth: "4", strokeLinecap: "round", opacity: ".72" }), /* @__PURE__ */ h("path", { d: "M281 134h27M281 158h27M281 182h20", stroke: "var(--dsw-alias-bg-base)", strokeWidth: "4", strokeLinecap: "round", opacity: ".72" }), /* @__PURE__ */ h("text", { className: "sh-art-math", x: "147", y: "235" }, "a² + b²"), /* @__PURE__ */ h("text", { className: "sh-art-math", x: "167", y: "266" }, "= c²"), /* @__PURE__ */ h("path", { className: "sh-art-scan", d: "M93 105V76h31M378 105V76h-31M93 292v29h31M378 292v29h-31" }), /* @__PURE__ */ h("path", { d: "M226 48l8 21 22 3-16 15 4 22-18-10-18 10 4-22-16-15 22-3 8-21Z", fill: "var(--dsw-alias-brand-primary)", opacity: ".22" })), /* @__PURE__ */ h("g", { transform: "rotate(18 352 286)" }, /* @__PURE__ */ h("rect", { x: "330", y: "252", width: "18", height: "92", rx: "6", fill: "var(--dsw-alias-state-warn-primary)", opacity: ".85" }), /* @__PURE__ */ h("path", { d: "m330 344 9 19 9-19h-18Z", fill: "var(--dsw-alias-label-primary)" }), /* @__PURE__ */ h("path", { d: "M333 269h12", stroke: "var(--dsw-alias-bg-base)", strokeWidth: "2.4", opacity: ".7" })));
  }
  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }
  function nowIso() {
    return (/* @__PURE__ */ new Date()).toISOString();
  }
  var STUDY_PIPELINE = { active: false, cancelled: false, project: null, listeners: /* @__PURE__ */ new Set() };
  function notifyStudyPipeline(project, active) {
    STUDY_PIPELINE.active = active;
    STUDY_PIPELINE.project = active ? project : null;
    for (const listener of Array.from(STUDY_PIPELINE.listeners)) {
      try {
        listener(project, active);
      } catch {
      }
    }
  }
  function emptyResults() {
    return { knowledge: {}, examples: {}, solutions: {} };
  }
  function isIncompleteQuestion(question) {
    const compact = String(question?.stem || "").replace(/\s+/g, "");
    if (!compact) return true;
    if (/^[\d一二三四五六七八九十百]+[.、．]?$/.test(compact)) return true;
    return /^(?:待补充|待确认|未识别|无法识别|略|\.{2,}|…+)$/.test(compact);
  }
  function freshProject() {
    const time = nowIso();
    return {
      version: 1,
      id: uid("study"),
      createdAt: time,
      updatedAt: time,
      generatedAt: null,
      images: [],
      ocrText: "",
      extraction: null,
      subject: "待确认",
      documentType: "未知",
      questions: [],
      confirmed: false,
      stage: 1,
      viewStep: 1,
      results: emptyResults(),
      tasks: [],
      audit: null,
      pipelineError: null,
      exportInfo: null,
      reviewMode: "auto",
      pdfOptions: normalizePdfOptions(null)
    };
  }
  function stripEmptyOcrBlocks(value) {
    return String(value || "")
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter((block) => {
        const marker = /^(?:--- .+ ---|【.+】)\s*\n?([\s\S]*)$/.exec(block);
        return !marker || marker[1].trim() !== "";
      })
      .join("\n\n")
      .trim();
  }
  function normalizeProject(raw) {
    const base = freshProject();
    if (!raw || typeof raw !== "object" || raw.version !== 1) return base;
    const questions = Array.isArray(raw.questions) ? raw.questions.slice(0, MAX_QUESTIONS).map((question, index) => ({
      ...question,
      question_id: typeof question?.question_id === "string" && question.question_id ? question.question_id : `q${index + 1}`,
      selected: question?.selected !== false,
      options: Array.isArray(question?.options) ? question.options.map(String) : [],
      given: Array.isArray(question?.given) ? question.given.map(String) : [],
      uncertain_fields: Array.isArray(question?.uncertain_fields) ? question.uncertain_fields.map(String) : []
    })) : [];
    const results = {
      knowledge: raw.results?.knowledge && typeof raw.results.knowledge === "object" ? raw.results.knowledge : {},
      examples: raw.results?.examples && typeof raw.results.examples === "object" ? raw.results.examples : {},
      solutions: raw.results?.solutions && typeof raw.results.solutions === "object" ? raw.results.solutions : {}
    };
    const images = Array.isArray(raw.images) ? raw.images.slice(0, MAX_IMAGES).map((image) => ({
      ...image,
      ocr: image?.ocr?.status === "running" ? { ...image.ocr || {}, status: "error", error: "页面关闭时识别被中断，请重新上传并识别。" } : image?.ocr || { status: "error", error: "没有识别结果。" }
    })) : [];
    let tasks = Array.isArray(raw.tasks) ? raw.tasks : [];
    let pipelineError = raw.pipelineError || null;
    const interrupted = !STUDY_PIPELINE.active && tasks.some((task) => task?.status === "running");
    if (interrupted) {
      tasks = tasks.map((task) => task?.status === "running" ? { ...task, status: "error", updated_at: nowIso(), check: { ...task.check || {}, status: "failed", errors: ["页面或应用在任务运行期间中断。请重试生成。"], warnings: [] } } : task);
      pipelineError = pipelineError || { code: "INTERRUPTED", message: "任务在页面或应用关闭时中断，请重试生成。", details: null };
    }
    return {
      ...base,
      ...raw,
      version: 1,
      reviewMode: ["auto", "strict", "off"].includes(raw.reviewMode) ? raw.reviewMode : "auto",
      pdfOptions: normalizePdfOptions(raw.pdfOptions),
      ocrText: stripEmptyOcrBlocks(raw.ocrText),
      images,
      questions,
      results,
      tasks,
      pipelineError,
      audit: raw.audit && typeof raw.audit === "object" ? raw.audit : null,
      exportInfo: null,
      viewStep: [1, 2, 3, 4, 5, 6].includes(Number(raw.viewStep)) ? Number(raw.viewStep) : 1,
      stage: [1, 2, 3, 4, 5, 6].includes(Number(raw.stage)) ? Number(raw.stage) : 1
    };
  }
  function loadProject() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(PROJECT_KEY) || "null");
      return normalizeProject(raw);
    } catch {
      return freshProject();
    }
  }
  function loadSettings() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) || "null");
      return {
        provider: typeof raw?.provider === "string" ? raw.provider : "",
        model: typeof raw?.model === "string" ? raw.model : ""
      };
    } catch {
      return { provider: "", model: "" };
    }
  }
  function storeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
    }
  }
  async function apiFetch(path, options = {}) {
    const { method = "GET", body } = options;
    const headers = { "x-study-helper": "1" };
    const proxyKey = proxyKeyForPath(path);
    if (proxyKey) headers["x-study-proxy-key"] = proxyKey;
    if (body !== void 0) headers["content-type"] = "application/json";
    let response;
    try {
      response = await window.fetch(`${API}${path}`, {
        method,
        headers,
        credentials: "same-origin",
        ...body !== void 0 ? { body: JSON.stringify(body) } : {}
      });
    } catch (error) {
      const failure = new Error("无法连接学习助手的本地接口。请确认插件已启用并刷新页面。");
      failure.code = "NETWORK";
      throw failure;
    }
    let payload = null;
    try {
      payload = await response.json();
    } catch {
    }
    if (!response.ok || payload?.ok === false) {
      const failure = new Error(payload?.error?.message || `请求失败（HTTP ${response.status}）。`);
      failure.code = payload?.error?.code || `HTTP_${response.status}`;
      failure.details = payload?.error?.details || null;
      throw failure;
    }
    return payload;
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function formatTime(value) {
    const date = value ? new Date(value) : /* @__PURE__ */ new Date();
    if (Number.isNaN(date.getTime())) return "未知";
    const pad = (number) => String(number).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  function formatBytes(bytes) {
    const value = Number(bytes) || 0;
    if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
    if (value >= 1024) return `${Math.round(value / 1024)} KB`;
    return `${value} B`;
  }
  function md(value, fallback = "未提供") {
    const result = readableMath(String(value ?? "").trim());
    return result || fallback;
  }
  function uniqueStrings(items) {
    return Array.from(new Set((items || []).map((item) => String(item ?? "").trim()).filter(Boolean)));
  }
  function cleanLines(value) {
    return String(value ?? "").replace(/\r\n?/g, "\n").split("\n");
  }
  function splitUncertainText(value) {
    const text = String(value ?? "");
    const pattern = /[□�◻▢▣]|\?{2,}|？{2,}/g;
    const parts = [];
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      if (match.index > last) parts.push({ text: text.slice(last, match.index), mark: false });
      parts.push({ text: match[0], mark: true });
      last = match.index + match[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), mark: false });
    return parts;
  }
  function taskModuleLabel(module, t) {
    if (module === "knowledge") return t("task.knowledge", "知识点整理");
    if (module === "example") return t("task.example", "AI 例题生成");
    if (module === "solution") return t("task.solution", "原题解析");
    if (module === "check") return t("task.check", "程序校验");
    if (module === "verification") return t("task.verification", "独立复核");
    if (module === "extract") return t("task.extract", "题目提取");
    return module || "任务";
  }
  function taskStatusLabel(status, t) {
    if (status === "running") return t("task.running", "进行中");
    if (status === "done") return t("task.done", "已完成");
    if (status === "error") return t("task.error", "失败");
    return t("task.pending", "等待中");
  }
  function allKnowledgeDone(project) {
    return (project.questions || []).every((question) => Boolean(project.results?.knowledge?.[question.question_id]));
  }
  function allSolutionsDone(project) {
    return (project.questions || []).every((question) => Boolean(project.results?.solutions?.[question.question_id]));
  }
  function reportComplete(project) {
    return Boolean(
      project.questions?.length && project.questions.every((question) => project.results?.knowledge?.[question.question_id] && project.results?.solutions?.[question.question_id]) && project.audit
    );
  }
  function maxTaskNumber(tasks) {
    return (tasks || []).reduce((max, task) => {
      const match = /^task_(\d+)$/.exec(String(task?.task_id || ""));
      return match ? Math.max(max, Number(match[1])) : max;
    }, 0);
  }
  function taskEnvelope(overrides) {
    const time = nowIso();
    return {
      task_id: overrides.task_id,
      question_id: overrides.question_id,
      agent: overrides.agent,
      module: overrides.module,
      input: overrides.input || {},
      output: overrides.output || {},
      status: overrides.status || "pending",
      depends_on: overrides.depends_on || [],
      parallel_group: overrides.parallel_group ?? null,
      cross_check: overrides.cross_check || [],
      created_at: overrides.created_at || time,
      updated_at: time,
      check: overrides.check || { status: "pending", errors: [], warnings: [], arithmetic: "pending" },
      meta: overrides.meta || null
    };
  }
  function buildGenerationTasks(project) {
    const kept = (project.tasks || []).filter((task) => task.module === "extract");
    let next = maxTaskNumber(kept) + 1;
    const tasks = [];
    const solutionByQuestion = {};
    for (const question of project.questions) {
      const qid = question.question_id;
      const knowledgeId = `task_${String(next++).padStart(3, "0")}`;
      const solutionId = `task_${String(next++).padStart(3, "0")}`;
      solutionByQuestion[qid] = solutionId;
      tasks.push(taskEnvelope({
        task_id: knowledgeId,
        question_id: qid,
        agent: "knowledge_agent",
        module: "knowledge",
        input: { subject: project.subject, document_type: project.documentType, question },
        parallel_group: "knowledge_and_example"
      }));
      tasks.push(taskEnvelope({
        task_id: solutionId,
        question_id: qid,
        agent: "solution_agent",
        module: "solution",
        input: { subject: project.subject, document_type: project.documentType, question },
        depends_on: [knowledgeId]
      }));
    }
    const checkId = `task_${String(next++).padStart(3, "0")}`;
    tasks.push(taskEnvelope({
      task_id: checkId,
      question_id: "document",
      agent: "program_checker",
      module: "check",
      input: { questions: project.questions.map((question) => question.question_id) },
      depends_on: Object.values(solutionByQuestion)
    }));
    return [...kept, ...tasks];
  }
  function cleanProjectForAudit(project) {
    return {
      subject: project.subject,
      documentType: project.documentType,
      questions: project.questions,
      knowledge: project.results.knowledge,
      examples: project.results.examples,
      solutions: project.results.solutions
    };
  }
  function mergeVerificationAudit(audit, verification) {
    const issues = Array.isArray(audit?.issues) ? [...audit.issues] : [];
    if (verification?.error) {
      issues.push({ level: "warning", scope: "独立复核", message: `独立复核未能运行：${verification.error}` });
    }
    for (const [qid, result] of Object.entries(verification?.results || {})) {
      if (result?.error) {
        issues.push({ level: "warning", scope: `${qid} 独立复核`, message: `独立复核未完成：${result.error}` });
        continue;
      }
      const resultIssues = Array.isArray(result?.issues) ? result.issues : [];
      for (const issue of resultIssues) {
        issues.push({ level: issue?.severity === "error" ? "error" : "warning", scope: `${qid} 独立复核`, message: String(issue?.message || "复核提示") });
      }
      if (result?.verdict === "revise" && resultIssues.length === 0) {
        issues.push({ level: "warning", scope: `${qid} 独立复核`, message: result.summary || "独立复核建议人工检查该题解析。" });
      }
      if (result?.verdict === "reject" && !resultIssues.some((issue) => issue?.severity === "error")) {
        issues.push({ level: "error", scope: `${qid} 独立复核`, message: result.summary || "独立复核判定该题解析存在实质问题。" });
      }
    }
    const errors = issues.filter((issue) => issue.level === "error");
    const warnings = issues.filter((issue) => issue.level === "warning");
    const previousPending = audit?.status === "needs_review" || Number(audit?.stats?.pending_items) > 0;
    return {
      ...audit,
      issues,
      status: errors.length > 0 ? "failed" : (warnings.length > 0 || previousPending) ? "needs_review" : "passed",
      blocking: errors.length > 0,
      verification: verification || null,
      stats: {
        ...audit?.stats || {},
        verification_calls: Number(verification?.calls) || 0,
        verification_checked: Object.keys(verification?.results || {}).length,
      }
    };
  }
  function addVerificationTasks(project, verification) {
    const entries = Object.entries(verification?.results || {});
    if (entries.length === 0) return project;
    let next = maxTaskNumber(project.tasks || []) + 1;
    const extra = entries.map(([qid, result]) => {
      const solutionTask = (project.tasks || []).find((task) => task.question_id === qid && task.module === "solution");
      const issues = Array.isArray(result?.issues) ? result.issues : [];
      const errors = issues.filter((issue) => issue?.severity === "error").map((issue) => String(issue.message || ""));
      const warnings = issues.filter((issue) => issue?.severity === "warning").map((issue) => String(issue.message || ""));
      if (result?.error) errors.unshift(String(result.error));
      return taskEnvelope({
        task_id: `task_${String(next++).padStart(3, "0")}`,
        question_id: qid,
        agent: "verification_agent",
        module: "verification",
        input: { question_id: qid, mode: verification.mode },
        output: result || {},
        status: result?.error ? "error" : "done",
        depends_on: solutionTask ? [solutionTask.task_id] : [],
        cross_check: ["solution_agent"],
        check: {
          status: result?.error ? "failed" : result?.verdict === "pass" ? "passed" : result?.verdict === "reject" ? "failed" : "warning",
          errors,
          warnings,
          arithmetic: "not_applicable"
        },
        meta: result?.meta || null
      });
    });
    return { ...project, tasks: [...(project.tasks || []), ...extra] };
  }
  async function prepareImageFile(file) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      throw new Error("仅支持 PNG、JPG 或 WebP 图片。");
    }
    if (file.size > 25 * 1024 * 1024) throw new Error("单张照片不能超过 25 MB，请先压缩或裁剪。");
    let source = null;
    let release = null;
    let width = 0;
    let height = 0;
    if (typeof window.createImageBitmap === "function") {
      try {
        source = await window.createImageBitmap(file, { imageOrientation: "from-image" });
        width = source.width;
        height = source.height;
        release = () => {
          try {
            source.close?.();
          } catch {
          }
        };
      } catch {
        source = null;
      }
    }
    if (!source) {
      const objectUrl = URL.createObjectURL(file);
      try {
        source = await new Promise((resolve, reject) => {
          const image = new window.Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("图片无法解码，请换一张照片。"));
          image.src = objectUrl;
        });
        width = source.naturalWidth || source.width;
        height = source.naturalHeight || source.height;
        release = () => URL.revokeObjectURL(objectUrl);
      } catch (error) {
        URL.revokeObjectURL(objectUrl);
        throw error;
      }
    }
    try {
      if (!width || !height) throw new Error("图片尺寸无效。");
      const render = (maxSide, quality, filter) => {
        const scale = Math.min(1, maxSide / Math.max(width, height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        if (filter && "filter" in context) context.filter = filter;
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        if (filter && "filter" in context) context.filter = "none";
        return canvas.toDataURL("image/jpeg", quality);
      };
      const enhancement = "contrast(1.12) brightness(1.03) saturate(0.92)";
      const dataUrl = render(2600, 0.92, enhancement);
      const preview = render(1200, 0.8, enhancement);
      const thumb = render(360, 0.72, "");
      let blurScore = 0;
      let blurry = false;
      try {
        const sampleScale = Math.min(1, 320 / Math.max(width, height));
        const sample = document.createElement("canvas");
        sample.width = Math.max(1, Math.round(width * sampleScale));
        sample.height = Math.max(1, Math.round(height * sampleScale));
        const sampleContext = sample.getContext("2d");
        sampleContext.drawImage(source, 0, 0, sample.width, sample.height);
        const pixels = sampleContext.getImageData(0, 0, sample.width, sample.height).data;
        const w = sample.width;
        const h = sample.height;
        const grayAt = (offset) => 0.299 * pixels[offset] + 0.587 * pixels[offset + 1] + 0.114 * pixels[offset + 2];
        let sum = 0;
        let count = 0;
        for (let y = 1; y < h - 1; y += 1) {
          for (let x = 1; x < w - 1; x += 1) {
            const offset = (y * w + x) * 4;
            const lap = 4 * grayAt(offset) - grayAt(offset - 4) - grayAt(offset + 4) - grayAt(offset - w * 4) - grayAt(offset + w * 4);
            sum += lap * lap;
            count += 1;
          }
        }
        blurScore = count > 0 ? Math.round(sum / count) : 0;
        blurry = blurScore > 0 && blurScore < 55;
      } catch { /* quality detection is best-effort */ }
      return { dataUrl, preview, thumb, width, height, quality: { blurScore, blurry } };
    } finally {
      release?.();
    }
  }

  function redactProjectText(value) {
    return String(value ?? "").replace(/((?:姓名|学生姓名|考生姓名|Name)\s*[:：]\s*)[^\n，,;；]{1,32}/gi, "$1[已移除]").replace(/((?:学号|考号|准考证号|考生号|Student\s*ID|Student\s*Number)\s*[:：]?\s*)[A-Za-z0-9_-]{4,}/gi, "$1[已移除]").replace(/((?:班级|年级|学校|所在学校|School|Class)\s*[:：]\s*)[^\n，,;；]{1,48}/gi, "$1[已移除]").replace(/((?:电话|手机号|联系方式|Tel|Phone)\s*[:：]\s*)[+\d][\d\s-]{5,}/gi, "$1[已移除]");
  }
  function buildRedactedProject(project) {
    const clone = JSON.parse(JSON.stringify(project));
    if (Array.isArray(clone.images)) {
      clone.images = clone.images.map((image, index) => {
        const result = { ...image, name: `题目照片-${index + 1}` };
        delete result.thumb;
        if (result.ocr) {
          result.ocr = { ...result.ocr, raw: "[已移除：原始识别文字不随脱敏项目导出]", text: "[已移除：识别文字不随脱敏项目导出]" };
        }
        return result;
      });
    }
    const walk = (value) => {
      if (typeof value === "string") return redactProjectText(value);
      if (Array.isArray(value)) return value.map(walk);
      if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, walk(entry)]));
      return value;
    };
    return walk(clone);
  }
  var StudyErrorBoundary = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
      return { error };
    }
    render() {
      if (this.state.error) {
        return /* @__PURE__ */ h("div", { className: "sh-page" }, /* @__PURE__ */ h("style", null, CSS), /* @__PURE__ */ h("div", { className: "sh-main-scroll" }, /* @__PURE__ */ h("div", { className: "sh-content" }, /* @__PURE__ */ h("div", { className: "sh-error-card", role: "alert" }, /* @__PURE__ */ h("div", { className: "sh-error-head" }, /* @__PURE__ */ h(Icon, { name: "alert", size: 17 }), "学习助手界面出现错误"), /* @__PURE__ */ h("p", null, "当前草稿仍保存在浏览器本地存储中。请刷新页面或重新打开左侧栏“学习助手”；如果问题持续，请复制下面的错误信息。"), /* @__PURE__ */ h("pre", { className: "sh-code" }, String(this.state.error?.stack || this.state.error))))));
      }
      return this.props.children;
    }
  };
  var StudyPage = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = {
        project: loadProject(),
        settings: loadSettings(),
        catalog: { loading: true, available: false, providers: [], default: null, reason: null },
        busy: "",
        pdfBusy: false,
        showEditor: false,
        toast: null,
        selectedQuestionId: null,
        copiedTasks: false,
        dragOver: false,
        ocrElapsed: 0,
        showReport: false,
        zoom: null
      };
      this.imagePayloads = /* @__PURE__ */ new Map();
      this.projectRef = this.state.project;
      this.fileInput = React.createRef();
      this.scrollRef = React.createRef();
      this.ocrInput = React.createRef();
      this.toastTimer = null;
      this.copyTimer = null;
      this.ocrTimer = null;
      this.refreshModelsAfterProxyChange = () => {
        this.refreshModels();
      };
      this.mounted = false;
      this.pipelineListener = (project, active) => {
        this.projectRef = project;
        if (!this.mounted) return;
        this.setState({ project, busy: active ? "pipeline" : this.state.busy === "pipeline" ? "" : this.state.busy });
      };
      STUDY_PIPELINE.listeners.add(this.pipelineListener);
      if (STUDY_PIPELINE.active && STUDY_PIPELINE.project) {
        this.projectRef = STUDY_PIPELINE.project;
        this.state.project = STUDY_PIPELINE.project;
        this.state.busy = "pipeline";
      }
    }
    get projectState() {
      return this.projectRef || this.state.project;
    }
    componentDidUpdate(prevProps, prevState) {
      const before = prevState.project;
      const after = this.state.project;
      if (before.viewStep !== after.viewStep || before.questions.length !== after.questions.length || (!before.confirmed && after.confirmed)) {
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      }
    }
    componentDidMount() {
      this.mounted = true;
      window.addEventListener?.(PROXY_KEY_EVENT, this.refreshModelsAfterProxyChange);
      this.refreshModels();
    }
    componentWillUnmount() {
      this.mounted = false;
      window.removeEventListener?.(PROXY_KEY_EVENT, this.refreshModelsAfterProxyChange);
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      if (this.copyTimer) window.clearTimeout(this.copyTimer);
      if (this.ocrTimer) window.clearInterval(this.ocrTimer);
      STUDY_PIPELINE.listeners.delete(this.pipelineListener);
    }
    startOcrTimer() {
      if (this.ocrTimer) window.clearInterval(this.ocrTimer);
      const started = Date.now();
      this.setState({ ocrElapsed: 0 });
      this.ocrTimer = window.setInterval(() => {
        if (this.mounted) this.setState({ ocrElapsed: Math.floor((Date.now() - started) / 1000) });
      }, 1000);
    }
    stopOcrTimer() {
      if (this.ocrTimer) {
        window.clearInterval(this.ocrTimer);
        this.ocrTimer = null;
      }
      if (this.mounted) this.setState({ ocrElapsed: 0 });
    }
    t(key, fallback) {
      try {
        const value = this.props.t?.(key);
        if (typeof value === "string" && value && value !== key) return value;
      } catch {
      }
      return TEXT[key]?.[0] || fallback || key;
    }
    toast(message, tone = "success") {
      if (!this.mounted) return;
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.setState({ toast: { message, tone } });
      this.toastTimer = window.setTimeout(() => {
        if (this.mounted) this.setState({ toast: null });
      }, 5200);
    }
    persist(project, extra = {}) {
      this.projectRef = project;
      try {
        window.localStorage.setItem(PROJECT_KEY, JSON.stringify(project));
      } catch {
        this.toast("浏览器本地存储已满，当前内容仍在页面中；请导出脱敏项目 JSON 保存。", "warn");
      }
      if (STUDY_PIPELINE.active) {
        STUDY_PIPELINE.project = project;
        for (const listener of Array.from(STUDY_PIPELINE.listeners)) {
          if (listener === this.pipelineListener) continue;
          try {
            listener(project, true);
          } catch {
          }
        }
      }
      if (this.mounted) this.setState({ project, ...extra });
    }
    commit(project, extra = {}) {
      this.persist(project, extra);
    }
    async refreshModels() {
      if (this.mounted) this.setState((state) => ({ catalog: { ...state.catalog, loading: true } }));
      try {
        const result = await apiFetch("/models");
        if (!this.mounted) return;
        this.setState({
          catalog: {
            loading: false,
            available: Boolean(result.available),
            providers: Array.isArray(result.providers) ? result.providers : [],
            default: result.default || null,
            reason: result.reason || null
          }
        });
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ catalog: { loading: false, available: false, providers: [], default: null, reason: error.message } });
      }
    }
    modelList() {
      return (this.state.catalog.providers || []).flatMap((provider) => (provider.models || []).map((model) => ({
        provider: provider.id,
        providerName: provider.name || provider.id,
        model: model.id,
        modelName: model.name || model.id,
        inputModalities: model.inputModalities
      })));
    }
    currentModel() {
      const list = this.modelList();
      const { settings, catalog } = this.state;
      const chosen = list.find((entry) => entry.provider === settings.provider && entry.model === settings.model);
      if (chosen) return { provider: chosen.provider, model: chosen.model };
      if (catalog.default?.provider && catalog.default?.model) return catalog.default;
      if (list[0]) return { provider: list[0].provider, model: list[0].model };
      if (settings.provider && settings.model) return settings;
      return null;
    }
    modelDisplayName(provider, model) {
      const entry = this.modelList().find((item) => item.provider === provider && item.model === model);
      return entry ? `${entry.providerName} / ${entry.modelName}` : `${provider || "模型"} / ${model || "未知"}`;
    }
    handleModelChange(event) {
      const value = String(event.target.value || "");
      const separator = value.indexOf("::");
      if (separator < 0) return;
      const next = { provider: value.slice(0, separator), model: value.slice(separator + 2) };
      try {
        storeJson(SETTINGS_KEY, next);
      } catch {
      }
      this.setState({ settings: next });
      this.toast(`后续文本任务将使用：${this.modelDisplayName(next.provider, next.model)}`, "info");
    }
    canEditBase() {
      return !this.state.busy && !this.state.pdfBusy && !this.projectState.confirmed;
    }
    viewIsReport() {
      return this.projectState.viewStep >= 3 && reportComplete(this.projectState);
    }
    async openEditorAndFocus() {
      if (this.projectState.confirmed) {
        this.toast(this.t("app.locked", "当前题目已确认并锁定，请先解锁再修改。"), "warn");
        return;
      }
      this.setState({ showEditor: true }, () => {
        window.setTimeout(() => {
          try {
            this.ocrInput.current?.focus();
          } catch {
          }
        }, 30);
      });
    }
    openImageZoom(src, title, imageId = null) {
      if (!src) {
        this.toast("原图数据已失效，请重新上传照片。", "warn");
        return;
      }
      const image = imageId ? (this.projectState.images || []).find((entry) => entry.id === imageId) : null;
      const lowRes = Boolean(imageId) && !this.imagePayloads.get(imageId) && !image?.preview;
      this.setState({ zoom: { src, title: title || "题目原图", imageId, scale: 1, selection: null, result: "", busy: false, message: "", lowRes } });
    }
    openImageForQuestion(question) {
      const images = this.projectState.images || [];
      if (images.length === 0) {
        this.toast("没有可查看的照片。", "info");
        return;
      }
      const compact = (value) => String(value || "").replace(/\s+/g, "");
      const needle = compact(question?.raw_ocr).slice(0, 80);
      let image = needle ? images.find((entry) => compact(entry.ocr?.text).includes(needle)) : null;
      if (!image) image = images.find((entry) => needle && compact(entry.ocr?.raw).includes(needle)) || images[0];
      const src = this.imagePayloads.get(image.id) || image.preview || image.thumb;
      this.openImageZoom(src, image.name || "题目原图", image.id);
    }
    closeImageZoom() {
      this.setState({ zoom: null });
    }
    changeZoomScale(delta) {
      this.setState((state) => state.zoom ? { zoom: { ...state.zoom, scale: Math.min(3, Math.max(1, Math.round((state.zoom.scale + delta) * 100) / 100)) } } : {});
    }
    zoomPoint(event) {
      const rect = event.currentTarget.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(100, (event.clientX - rect.left) / rect.width * 100)),
        y: Math.max(0, Math.min(100, (event.clientY - rect.top) / rect.height * 100))
      };
    }
    beginZoomSelect(event) {
      if (event.button !== 0 || !this.state.zoom) return;
      event.preventDefault();
      const point = this.zoomPoint(event);
      this.setState({ zoom: { ...this.state.zoom, selection: { x1: point.x, y1: point.y, x2: point.x, y2: point.y } } });
    }
    moveZoomSelect(event) {
      if (!this.state.zoom?.selection || !(event.buttons & 1)) return;
      const point = this.zoomPoint(event);
      this.setState({ zoom: { ...this.state.zoom, selection: { ...this.state.zoom.selection, x2: point.x, y2: point.y } } });
    }
    endZoomSelect() {
      if (!this.state.zoom?.selection) return;
      const selection = this.state.zoom.selection;
      if (Math.abs(selection.x2 - selection.x1) < 3 || Math.abs(selection.y2 - selection.y1) < 3) {
        this.setState({ zoom: { ...this.state.zoom, selection: null } });
      }
    }
    async recognizeZoomSelection() {
      const zoom = this.state.zoom;
      const selection = zoom?.selection;
      if (!zoom || !selection) {
        if (zoom) this.setState({ zoom: { ...zoom, message: "请先在图片上拖动框选要重新识别的区域。" } });
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("app.modelHint", "当前没有可用模型，请先在 DSH 中配置模型。"), "error");
        return;
      }
      const sourceUrl = this.imagePayloads.get(zoom.imageId) || zoom.src;
      this.setState({ zoom: { ...zoom, busy: true, message: "", result: "" } });
      try {
        const image = await new Promise((resolve, reject) => {
          const img = new window.Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("原图加载失败，请重新上传。"));
          img.src = sourceUrl;
        });
        const x1 = Math.min(selection.x1, selection.x2);
        const x2 = Math.max(selection.x1, selection.x2);
        const y1 = Math.min(selection.y1, selection.y2);
        const y2 = Math.max(selection.y1, selection.y2);
        const sx = Math.max(0, Math.round(x1 / 100 * image.naturalWidth));
        const sy = Math.max(0, Math.round(y1 / 100 * image.naturalHeight));
        const sw = Math.max(1, Math.min(image.naturalWidth - sx, Math.round((x2 - x1) / 100 * image.naturalWidth)));
        const sh = Math.max(1, Math.min(image.naturalHeight - sy, Math.round((y2 - y1) / 100 * image.naturalHeight)));
        const canvas = document.createElement("canvas");
        canvas.width = sw;
        canvas.height = sh;
        canvas.getContext("2d").drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
        const result = await apiFetch("/ocr", {
          method: "POST",
          body: { name: `${zoom.title || "region"}-region.jpg`, dataUrl, provider: model.provider, model: model.model, mode: "question" }
        });
        const text = String(result.text || "").trim();
        const current = this.state.zoom;
        if (!current) return;
        this.setState({ zoom: { ...current, busy: false, result: text, message: text ? "" : "该区域没有识别到文字，请调整框选范围后再试。" } });
      } catch (error) {
        const current = this.state.zoom;
        if (current) this.setState({ zoom: { ...current, busy: false, message: `局部识别失败：${error.message}` } });
      }
    }
    appendZoomResult() {
      const zoom = this.state.zoom;
      if (!zoom?.result) return;
      const project = this.projectState;
      let ocrText = project.ocrText || "";
      if (ocrText.trim()) ocrText += "\n\n";
      ocrText += `--- 局部重识别 ---\n${zoom.result}`;
      this.commit({ ...project, ocrText });
      this.toast("局部识别结果已追加到识别文字末尾，请合并或删除重复内容。", "success");
      this.setState({ zoom: { ...zoom, result: "" } });
    }
    renderZoomModal() {
      const zoom = this.state.zoom;
      if (!zoom) return null;
      const selection = zoom.selection;
      const boxStyle = selection ? {
        left: `${Math.min(selection.x1, selection.x2)}%`,
        top: `${Math.min(selection.y1, selection.y2)}%`,
        width: `${Math.abs(selection.x2 - selection.x1)}%`,
        height: `${Math.abs(selection.y2 - selection.y1)}%`
      } : null;
      return h("div", {
        className: "sh-zoom-backdrop",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": zoom.title || "题目原图",
        onClick: (event) => { if (event.target === event.currentTarget) this.closeImageZoom(); }
      },
        h("div", { className: "sh-zoom-panel" },
          h("div", { className: "sh-zoom-head" },
            h("span", { className: "sh-zoom-title" }, zoom.title || "题目原图"),
            h("div", { className: "sh-zoom-actions" },
              h("button", { type: "button", className: "sh-btn small", onClick: () => this.changeZoomScale(-0.25), "aria-label": "缩小" }, "−"),
              h("button", { type: "button", className: "sh-btn small", onClick: () => this.changeZoomScale(0.25), "aria-label": "放大" }, "+"),
              h("button", { type: "button", className: "sh-btn small", onClick: () => this.closeImageZoom() }, this.t("zoom.close", "关闭"))
            )
          ),
          h("p", { className: "sh-hint sh-zoom-hint" }, this.t("zoom.cropHint", "放大查看原图；在图上拖动框选看不清的区域，然后点击“重新识别框选区域”。"), zoom.lowRes ? " " + this.t("zoom.lowRes", "当前项目只保存了缩略图，放大后可能比较模糊；重新上传照片后可查看清晰原图。") : ""),
          h("div", { className: "sh-zoom-body" },
            h("div", {
              className: "sh-zoom-stage",
              style: { width: `${zoom.scale * 100}%` },
              onMouseDown: (event) => this.beginZoomSelect(event),
              onMouseMove: (event) => this.moveZoomSelect(event),
              onMouseUp: () => this.endZoomSelect(),
              onMouseLeave: () => this.endZoomSelect()
            },
              h("img", { src: zoom.src, alt: zoom.title || "题目原图", draggable: false, style: { width: "100%", height: "auto", display: "block", userSelect: "none" } }),
              boxStyle ? h("div", { className: "sh-zoom-selection", style: boxStyle }) : null
            )
          ),
          h("div", { className: "sh-zoom-footer" },
            h("button", { type: "button", className: "sh-btn primary", disabled: zoom.busy, onClick: () => this.recognizeZoomSelection() }, zoom.busy ? this.t("zoom.recognizing", "正在识别框选区域…") : this.t("zoom.reRecognize", "重新识别框选区域")),
            zoom.message ? h("span", { className: "sh-hint" }, zoom.message) : null
          ),
          zoom.result ? h("div", { className: "sh-zoom-result" },
            h("div", { className: "sh-sub-label" }, this.t("zoom.result", "局部识别结果（可编辑后追加）")),
            h("textarea", { className: "sh-textarea small", rows: 3, value: zoom.result, onChange: (event) => this.setState({ zoom: { ...this.state.zoom, result: event.target.value } }) }),
            h("button", { type: "button", className: "sh-btn small", onClick: () => this.appendZoomResult() }, this.t("zoom.append", "追加到 OCR 文本"))
          ) : null
        )
      );
    }
    openFilePicker() {
      if (this.projectState.confirmed) {
        this.toast(this.t("app.locked", "当前题目已确认并锁定，请先解锁再修改。"), "warn");
        return;
      }
      if (this.state.busy) return;
      this.fileInput.current?.click();
    }
    async handleFileInput(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      await this.addFiles(files);
    }
    async handleDrop(event) {
      event.preventDefault();
      if (!this.canEditBase()) return;
      await this.addFiles(Array.from(event.dataTransfer?.files || []));
    }
    homeDragOver(event) {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
      if (this.state.busy || this.state.pdfBusy) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      if (!this.state.dragOver) this.setState({ dragOver: true });
    }
    homeDragLeave(event) {
      if (event.currentTarget?.contains?.(event.relatedTarget)) return;
      if (this.state.dragOver) this.setState({ dragOver: false });
    }
    async homeDrop(event) {
      event.preventDefault();
      if (this.state.dragOver) this.setState({ dragOver: false });
      await this.handleDrop(event);
    }
    renderDropOverlay(title, hint) {
      return h("div", { className: "sh-drop-overlay" }, h("div", { className: "sh-drop-overlay-card" }, h(Icon, { name: "upload", size: 34 }), h("div", { className: "sh-drop-overlay-title" }, title), h("div", { className: "sh-drop-overlay-hint" }, hint)));
    }
    async addFiles(files) {
      if (!files.length || this.state.busy || this.state.pdfBusy) return;
      if (this.projectState.confirmed) {
        this.toast(this.t("app.locked", "当前题目已确认并锁定，请先解锁再修改。"), "warn");
        return;
      }
      const room = MAX_IMAGES - this.projectState.images.length;
      if (room <= 0) {
        this.toast(`最多上传 ${MAX_IMAGES} 张照片。请先移除一张。`, "warn");
        return;
      }
      const batch = files.slice(0, room);
      if (files.length > room) this.toast(`最多保留 ${MAX_IMAGES} 张照片，已只处理前 ${room} 张。`, "warn");
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("app.modelHint", "当前没有可用模型，请先在 DSH 中配置模型。"), "error");
        return;
      }
      this.setState({ busy: "ocr" });
      this.startOcrTimer();
      for (const file of batch) {
        const id = uid("img");
        const name = file.name || `照片-${this.projectState.images.length + 1}`;
        let project = this.projectState;
          project = {
            ...project,
            images: [...project.images, { id, name, size: file.size, thumb: "", preview: "", quality: null, ocr: { status: "running", engine: "windows-ocr", language: "" } }],
          viewStep: 1
        };
        this.commit(project);
        try {
          const prepared = await prepareImageFile(file);
          this.imagePayloads.set(id, prepared.dataUrl);
          project = this.projectState;
          project = {
            ...project,
            images: project.images.map((image) => image.id === id ? { ...image, thumb: prepared.thumb, preview: prepared.preview, width: prepared.width, height: prepared.height, quality: prepared.quality } : image)
          };
          this.commit(project);
          if (prepared.quality?.blurry) this.toast("照片可能偏模糊。建议裁剪到题目区域、保持正向并在光线充足处重拍。", "warn");
          const result = await apiFetch("/ocr", { method: "POST", body: { name, dataUrl: prepared.dataUrl, provider: model.provider, model: model.model, mode: "question" } });
          project = this.projectState;
          const recognized = String(result.text || "").trim();
          let ocrText = project.ocrText || "";
          if (recognized) {
            if (ocrText.trim()) ocrText += "\n\n";
            ocrText += `--- ${name} ---
${recognized}`;
          }
          project = {
            ...project,
            ocrText,
            images: project.images.map((image) => image.id === id ? {
              ...image,
              ocr: {
                status: "done",
                engine: result.engine,
                language: result.language,
                warnings: result.warnings || [],
                raw: result.rawText,
                text: result.text,
                confidence: result.confidence,
                note: result.note
              }
            } : image)
          };
          this.commit(project);
          if (!recognized) this.toast(this.t("step1.emptyToast", "“{name}”没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴题目文字。").replace("{name}", name), "warn");
        } catch (error) {
          this.imagePayloads.delete(id);
          project = this.projectState;
          project = {
            ...project,
            images: project.images.map((image) => image.id === id ? {
              ...image,
              ocr: { status: "error", engine: "windows-ocr", language: "", error: error.message }
            } : image)
          };
          this.commit(project);
          this.toast(`“${name}”识别失败：${error.message}`, "error");
        }
      }
      this.stopOcrTimer();
      if (this.mounted) this.setState({ busy: "" });
    }
    async retryOcr(id) {
      if (!this.canEditBase() || this.state.busy) return;
      const image = this.projectState.images.find((entry) => entry.id === id);
      if (!image) return;
      const dataUrl = this.imagePayloads.get(id);
      if (!dataUrl) {
        this.toast("页面重新打开后没有保留原始压缩照片。请移除这张照片并重新上传。", "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("app.modelHint", "当前没有可用模型，请先在 DSH 中配置模型。"), "error");
        return;
      }
      this.setState({ busy: "ocr" });
      this.startOcrTimer();
      let project = this.projectState;
      project = { ...project, images: project.images.map((entry) => entry.id === id ? { ...entry, ocr: { status: "running", engine: "windows-ocr", language: "" } } : entry) };
      this.commit(project);
      try {
        const result = await apiFetch("/ocr", { method: "POST", body: { name: image.name, dataUrl, provider: model.provider, model: model.model, mode: "question" } });
        project = this.projectState;
        const recognized = String(result.text || "").trim();
        const previous = image.ocr?.text || "";
        let ocrText = project.ocrText || "";
        if (recognized && previous && ocrText.includes(previous)) ocrText = ocrText.split(previous).join(recognized);
        else if (recognized) {
          if (ocrText.trim()) ocrText += "\n\n";
          ocrText += `--- ${image.name} ---
${recognized}`;
        }
        project = {
          ...project,
          ocrText,
          images: project.images.map((entry) => entry.id === id ? {
            ...entry,
            ocr: { status: "done", engine: result.engine, language: result.language, warnings: result.warnings || [], raw: result.rawText, text: result.text, confidence: result.confidence, note: result.note }
          } : entry)
        };
        this.commit(project);
        if (!recognized) this.toast(this.t("step1.emptyToast", "“{name}”没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴题目文字。").replace("{name}", image.name), "warn");
      } catch (error) {
        project = this.projectState;
        project = { ...project, images: project.images.map((entry) => entry.id === id ? { ...entry, ocr: { status: "error", engine: "windows-ocr", language: "", error: error.message } } : entry) };
        this.commit(project);
        this.toast(`重新识别失败：${error.message}`, "error");
      }
      this.stopOcrTimer();
      if (this.mounted) this.setState({ busy: "" });
    }
    removeImage(id) {
      if (!this.canEditBase()) return;
      this.imagePayloads.delete(id);
      const project = { ...this.projectState, images: this.projectState.images.filter((image) => image.id !== id) };
      this.commit(project);
      this.toast("照片已移除；识别文字文本框中的内容仍保留，供你继续编辑或删除。", "info");
    }
    updateOcrText(value) {
      if (!this.canEditBase()) return;
      const project = { ...this.projectState, ocrText: value, viewStep: 1 };
      this.commit(project);
    }
    async handleOcrToQuestions() {
      if (this.state.busy || this.state.pdfBusy) return;
      if (this.projectState.confirmed) return;
      const rawText = this.projectState.ocrText || "";
      if (rawText.trim().length < 2) {
        this.toast(this.t("step1.emptyOcr", "请先上传照片或粘贴题目文字。"), "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("app.modelHint", "当前没有可用模型，请先在 DSH 中配置模型。"), "error");
        return;
      }
      this.setState({ busy: "extract" });
      try {
        const sanitized = await apiFetch("/sanitize", { method: "POST", body: { text: rawText } });
        let ocrText = rawText;
        if (sanitized.text !== rawText.replace(/\r\n?/g, "\n")) {
          ocrText = sanitized.text;
          this.commit({ ...this.projectState, ocrText, viewStep: 1 });
          this.toast("已自动移除姓名、学号等标记；请在文本框中复核后再继续。", "info");
        }
        const result = await apiFetch("/stage", { method: "POST", body: { stage: "extract", provider: model.provider, model: model.model, payload: { ocrText } } });
        const output = result.output;
        const timestamp = nowIso();
        const extractTask = taskEnvelope({
          task_id: "task_001",
          question_id: "document",
          agent: "question_extractor",
          module: "extract",
          input: { source: this.projectState.images.length ? "local-ocr" : "manual-text", text_length: ocrText.length },
          output,
          status: "done",
          check: {
            status: result.check?.warnings?.length ? "warning" : "passed",
            errors: result.check?.errors || [],
            warnings: result.check?.warnings || [],
            arithmetic: "not_applicable"
          },
          meta: result.meta || null,
          created_at: timestamp
        });
        const project = {
          ...this.projectState,
          ocrText,
          extraction: output,
          subject: output.subject || "待确认",
          documentType: output.document_type || "未知",
          questions: Array.isArray(output.questions) ? output.questions.map((question) => ({ ...question, selected: true })) : [],
          confirmed: false,
          stage: 2,
          viewStep: 2,
          results: emptyResults(),
          tasks: [extractTask],
          audit: null,
          pipelineError: null,
          generatedAt: null,
          exportInfo: null
        };
        this.commit(project, { busy: "", selectedQuestionId: null });
        this.toast("题目已整理为结构化字段，请逐题核对后再确认。", "success");
      } catch (error) {
        if (this.mounted) this.setState({ busy: "" });
        this.toast(`题目整理失败：${error.message}`, "error");
      }
    }
    updateSubject(value) {
      if (!this.canEditBase() || this.state.busy) return;
      this.commit({ ...this.projectState, subject: value });
    }
    updateDocumentType(value) {
      if (!this.canEditBase() || this.state.busy) return;
      this.commit({ ...this.projectState, documentType: value });
    }
    updateQuestion(qid, updater) {
      if (!this.canEditBase() || this.state.busy) return;
      const questions = this.projectState.questions.map((question) => question.question_id === qid ? updater(question) : question);
      this.commit({ ...this.projectState, questions });
    }
    removeQuestion(qid) {
      if (!this.canEditBase() || this.state.busy) return;
      if (this.projectState.questions.length <= 1) {
        this.toast("至少保留一道题。", "warn");
        return;
      }
      this.commit({ ...this.projectState, questions: this.projectState.questions.filter((question) => question.question_id !== qid) });
    }
    addQuestion() {
      if (!this.canEditBase() || this.state.busy) return;
      if (this.projectState.questions.length >= MAX_QUESTIONS) {
        this.toast(`一次最多整理 ${MAX_QUESTIONS} 道题。`, "warn");
        return;
      }
      const used = new Set(this.projectState.questions.map((question2) => question2.question_id));
      let index = this.projectState.questions.length + 1;
      while (used.has(`q${index}`)) index += 1;
      const qid = `q${index}`;
      const question = {
        question_id: qid,
        question_number: "",
        question_type: "",
        stem: "",
        options: [],
        given: [],
        target: "",
        score: null,
        uncertain_fields: [],
        raw_ocr: "",
        selected: true
      };
      this.commit({ ...this.projectState, questions: [...this.projectState.questions, question] });
      this.setState({ selectedQuestionId: qid });
    }
    async unlockBase(targetView) {
      if (this.state.busy || this.state.pdfBusy) return;
      if (!this.projectState.confirmed) {
        this.commit({ ...this.projectState, viewStep: targetView || 2, stage: Math.max(2, targetView || 2) });
        return;
      }
      const ok = window.confirm(this.t("app.unlockConfirm", "解锁会清空已经生成的知识点、例题、解析和校验结果，需要重新生成。是否继续？"));
      if (!ok) return;
      const project = {
        ...this.projectState,
        confirmed: false,
        stage: 2,
        viewStep: targetView || 2,
        results: emptyResults(),
        tasks: (this.projectState.tasks || []).filter((task) => task.module === "extract"),
        audit: null,
        pipelineError: null,
        generatedAt: null,
        exportInfo: null
      };
      this.commit(project, { selectedQuestionId: null, copiedTasks: false, showReport: false });
      this.toast("已解锁。修改完成后需要重新生成报告。", "info");
    }
    resetProject() {
      if (this.state.busy || this.state.pdfBusy) return;
      const hasContent = this.projectState.questions.length || this.projectState.ocrText || this.projectState.images.length || reportComplete(this.projectState);
      if (hasContent && !window.confirm(this.t("app.restartConfirm", "确定清空当前任务、识别文字和已生成报告吗？已导出的 PDF 不会被删除。"))) return;
      this.imagePayloads.clear();
      this.commit(freshProject(), { showEditor: false, selectedQuestionId: null, toast: null, copiedTasks: false, showReport: false });
    }
    goStep(step) {
      if (this.state.busy || this.state.pdfBusy) return;
      const project = this.projectState;
      const report = reportComplete(project);
      let target = step;
      if (report && step >= 3) target = 6;
      if (!report && step > 2) target = Math.min(step, project.confirmed ? Math.max(3, project.viewStep) : 2);
      if (target === 6 && !report) {
        this.toast(this.t("report.notYet", "报告尚未完整生成。"), "warn");
        return;
      }
      if (step === 1 && !project.images.length && !project.ocrText && !project.confirmed && !this.state.showEditor) {
        this.setState({ showEditor: true });
      }
      this.commit({ ...project, viewStep: target });
    }
    generateTasksAndProject(project) {
      return { ...project, tasks: buildGenerationTasks(project) };
    }
    cancelPipelineAndBack() {
      STUDY_PIPELINE.cancelled = true;
      STUDY_PIPELINE.active = false;
      STUDY_PIPELINE.project = null;
      const project = this.projectState;
      if (!project.confirmed) {
        this.commit({ ...project, pipelineError: null, pipelineNotice: null, viewStep: 2, stage: 2 }, { busy: "" });
        return;
      }
      const ok = window.confirm(this.t("app.unlockConfirm", "解锁会清空已经生成的知识点、例题、解析和校验结果，需要重新生成。是否继续？"));
      if (!ok) {
        this.commit({ ...project, pipelineError: null, pipelineNotice: null, viewStep: 2 }, { busy: "", showReport: false });
        return;
      }
      const next = {
        ...project,
        confirmed: false,
        stage: 2,
        viewStep: 2,
        results: emptyResults(),
        tasks: (project.tasks || []).filter((task) => task.module === "extract"),
        audit: null,
        pipelineError: null,
        pipelineNotice: null,
        generatedAt: null,
        exportInfo: null
      };
      this.commit(next, { busy: "", selectedQuestionId: null, copiedTasks: false, showReport: false });
      this.toast("已取消自动重试并返回勾选题目；修改后需要重新生成。", "info");
    }
    async retryPipeline() {
      if (this.state.busy || this.state.pdfBusy) return;
      const project = this.projectState;
      if (!project.confirmed || !project.questions.length) return;
      const hasGenerationTasks = (project.tasks || []).some((task) => task.module !== "extract");
      await this.runPipeline({
        ...project,
        audit: null,
        pipelineError: null,
        generatedAt: null,
        exportInfo: null,
        stage: 3,
        viewStep: 3
      }, { resume: hasGenerationTasks });
    }
    async handleConfirmAndGenerate() {
      if (this.state.busy || this.state.pdfBusy) return;
      const project = this.projectState;
      if (!project.subject || project.subject === "待确认") {
        this.toast(this.t("step2.chooseSubject", "请确认一个学科后再继续。"), "warn");
        return;
      }
      const picked = project.questions.filter((question) => question.selected !== false);
      if (!picked.length) {
        this.toast(this.t("step2.pickOne", "请至少勾选一道题目。"), "warn");
        return;
      }
      if (picked.some((question) => !String(question.stem || "").trim())) {
        this.toast(this.t("step2.needStem", "已勾选的题目都需要题干。请先补齐空题干，或取消勾选该题。"), "warn");
        return;
      }
      const questions = picked.map((question) => ({
        ...question,
        stem: String(question.stem || "").trim(),
        options: (question.options || []).map((item) => String(item).trim()).filter((item) => item && !/^[A-HＡ-Ｈ]\s*[.．、:：]?\s*(?:\.{2,}|…+|待补充|待定|略)\s*$/i.test(item)),
        given: (question.given || []).map((item) => String(item).trim()).filter(Boolean),
        target: String(question.target || "").trim(),
        uncertain_fields: (question.uncertain_fields || []).map((item) => String(item).trim()).filter(Boolean)
      }));
      await this.runPipeline({
        ...project,
        questions,
        confirmed: true,
        stage: 3,
        viewStep: 3,
        results: emptyResults(),
        tasks: (project.tasks || []).filter((task) => task.module === "extract"),
        audit: null,
        pipelineError: null,
        generatedAt: null,
        exportInfo: null
      });
    }
    async runPipeline(initialProject, options = {}) {
      STUDY_PIPELINE.cancelled = false;
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("app.modelHint", "当前没有可用模型，请先在 DSH 中配置模型。"), "error");
        return;
      }
      let startingProject = initialProject;
      const skipped = (startingProject.questions || []).filter(isIncompleteQuestion);
      if (skipped.length) {
        const skippedIds = new Set(skipped.map((item) => item.question_id));
        startingProject = {
          ...startingProject,
          questions: startingProject.questions.filter((item) => !skippedIds.has(item.question_id)),
          tasks: (startingProject.tasks || []).filter((task) => task.module === "extract" || task.module === "check" || task.question_id === "document" || !skippedIds.has(task.question_id))
        };
        this.toast(`第 ${skipped.map((item) => item.question_number || item.question_id).join("、")} 题题干只有编号或信息不完整，已自动跳过。`, "warn");
      }
      startingProject = {
        ...startingProject,
        tasks: (startingProject.tasks || []).filter((task) => task.module !== "example")
      };
      if (!startingProject.questions.length) {
        this.toast("已勾选的题目题干都不完整，请返回补全或重新识别。", "warn");
        return;
      }
      this.setState({ busy: "pipeline", selectedQuestionId: null });
      const resume = options.resume === true && (startingProject.tasks || []).some((task) => task.module !== "extract");
      let project = resume ? { ...startingProject, tasks: startingProject.tasks } : this.generateTasksAndProject(startingProject);
      this.commit(project);
      notifyStudyPipeline(project, true);
      const resultKeyFor = (stage) => stage === "knowledge" ? "knowledge" : stage === "example" ? "examples" : "solutions";

      const executeStage = async (qid, stage) => {
        if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
        let projectNow = this.projectState;
        const task = projectNow.tasks.find((entry) => entry.question_id === qid && entry.module === stage);
        if (!task) throw new Error(`找不到 ${qid} 的 ${stage} 任务。`);
        const resultKey = resultKeyFor(stage);
        if (resume && task.status === "done" && projectNow.results[resultKey]?.[qid]) return;
        projectNow = {
          ...projectNow,
          tasks: projectNow.tasks.map((entry) => entry.task_id === task.task_id ? {
            ...entry,
            status: "running",
            updated_at: nowIso(),
            check: { status: "running", errors: [], warnings: [], arithmetic: "pending" }
          } : entry)
        };
        this.commit(projectNow);
        const question = projectNow.questions.find((item) => item.question_id === qid);
        const payload = { subject: projectNow.subject, documentType: projectNow.documentType, question };
        if (stage !== "knowledge") payload.knowledge = projectNow.results.knowledge[qid] || {};
        let result;
        let attempt = 0;
        while (true) {
          if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
          try {
            result = await apiFetch("/stage", {
              method: "POST",
              body: { stage, provider: model.provider, model: model.model, payload }
            });
            break;
          } catch (error) {
            if (STUDY_PIPELINE.cancelled) throw Object.assign(error, { cancelled: true });
            attempt += 1;
            const nonRetryable = ["MODEL_JSON_INVALID", "MODEL_EMPTY", "MODEL_UNAVAILABLE", "MODEL_TRUNCATED", "EMPTY_OCR", "EMPTY_STEM", "INVALID_PAYLOAD", "INVALID_STAGE", "FORBIDDEN", "PROXY_KEY_MISSING", "PROXY_KEY_INVALID", "PROXY_BUDGET", "PROXY_CHANNEL_CLOSED"];
            if (nonRetryable.includes(error?.code)) {
              error.taskId = task.task_id;
              throw error;
            }
            if (attempt > 1) {
              error.taskId = task.task_id;
              throw error;
            }
            const reason = error?.message || "未知错误";
            const noticeProject = this.projectState;
            this.commit({
              ...noticeProject,
              pipelineNotice: `第 ${qid} 题${stage === "knowledge" ? "知识点" : stage === "example" ? "例题" : "解析"}失败，正在自动重试（第 ${attempt} 次）：${reason}`,
              tasks: noticeProject.tasks.map((entry) => entry.task_id === task.task_id ? {
                ...entry,
                check: { ...entry.check || {}, status: "running", errors: [], warnings: [reason] }
              } : entry)
            });
            const waitMs = Math.min(12000, 1500 * Math.pow(1.5, attempt - 1));
            await new Promise((resolve) => window.setTimeout(resolve, waitMs));
          }
        }
        if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
        const output = result.output;
        projectNow = this.projectState;
        projectNow = {
          ...projectNow,
          pipelineNotice: null,
          results: {
            ...projectNow.results,
            [resultKey]: { ...projectNow.results[resultKey], [qid]: output }
          },
          tasks: projectNow.tasks.map((entry) => entry.task_id === task.task_id ? {
            ...entry,
            output,
            status: "done",
            updated_at: nowIso(),
            check: {
              status: result.check?.ok === false ? "failed" : result.check?.warnings?.length ? "warning" : "passed",
              errors: result.check?.errors || [],
              warnings: result.check?.warnings || [],
              arithmetic: result.check?.arithmetic || "checked_simple_equalties"
            },
            meta: result.meta || null
          } : entry)
        };
        const knowledgeDone = allKnowledgeDone(projectNow);
        const solutionsDone = allSolutionsDone(projectNow);
        projectNow = {
          ...projectNow,
          stage: solutionsDone ? 5 : knowledgeDone ? 4 : 3,
          viewStep: solutionsDone ? 5 : knowledgeDone ? 4 : 3
        };
        this.commit(projectNow);
      };

      const runQuestion = async (question) => {
        if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
        const qid = question.question_id;
        await executeStage(qid, "knowledge");
        await executeStage(qid, "solution");
      };

      try {
        const queue = this.projectState.questions.slice();
        const workerCount = Math.min(3, Math.max(1, queue.length));
        const workers = Array.from({ length: workerCount }, async () => {
          while (queue.length > 0) {
            if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
            const question = queue.shift();
            if (!question) break;
            await runQuestion(question);
          }
        });
        const settled = await Promise.allSettled(workers);
        const failed = settled.find((item) => item.status === "rejected");
        if (failed) throw failed.reason;

        let projectNow = this.projectState;
        const resumedStage = allSolutionsDone(projectNow) ? 5 : allKnowledgeDone(projectNow) ? 4 : 3;
        projectNow = { ...projectNow, stage: resumedStage, viewStep: resumedStage };
        this.commit(projectNow);
        const checkTask = projectNow.tasks.find((entry) => entry.module === "check");
        if (!checkTask) throw new Error("找不到程序校验任务。");
        projectNow = {
          ...projectNow,
          stage: 5,
          viewStep: 5,
          tasks: projectNow.tasks.map((entry) => entry.task_id === checkTask.task_id ? {
            ...entry,
            status: "running",
            updated_at: nowIso(),
            check: { status: "running", errors: [], warnings: [], arithmetic: "pending" }
          } : entry)
        };
        this.commit(projectNow);
        const auditResult = await apiFetch("/audit", { method: "POST", body: { project: cleanProjectForAudit(projectNow) } });
        let audit = auditResult.audit;
        let verification = null;
        const reviewMode = this.projectState.reviewMode || "auto";
        if (reviewMode !== "off") {
          try {
            const reviewResult = await apiFetch("/verify", {
              method: "POST",
              body: {
                mode: reviewMode,
                provider: model.provider,
                model: model.model,
                project: cleanProjectForAudit(projectNow),
                audit
              }
            });
            verification = reviewResult.verification || null;
          } catch (error) {
            if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
            verification = { mode: reviewMode, results: {}, skipped: [], calls: 0, error: error.message, requestedAt: nowIso() };
            this.toast(`独立复核未完成，已保留程序校验结果：${error.message}`, "warn");
          }
          if (STUDY_PIPELINE.cancelled) throw Object.assign(new Error("已取消"), { cancelled: true });
        }
        if (verification) {
          audit = mergeVerificationAudit(audit, verification);
          projectNow = addVerificationTasks(projectNow, verification);
        }
        const errors = (audit.issues || []).filter((issue) => issue.level === "error").map((issue) => issue.message);
        const warnings = (audit.issues || []).filter((issue) => issue.level === "warning").map((issue) => issue.message);
        projectNow = {
          ...projectNow,
          audit,
          verification,
          generatedAt: nowIso(),
          stage: 6,
          viewStep: 6,
          pipelineError: null,
          tasks: projectNow.tasks.map((entry) => entry.task_id === checkTask.task_id ? {
            ...entry,
            output: audit,
            status: "done",
            updated_at: nowIso(),
            check: {
              status: audit.status,
              errors,
              warnings,
              arithmetic: audit.stats?.arithmetic_failed ? "failed" : audit.stats?.arithmetic_checked ? "passed" : "not_applicable"
            }
          } : entry)
        };
        this.commit(projectNow, { busy: "" });
        notifyStudyPipeline(projectNow, false);
        this.toast(audit.blocking ? "报告已生成，但程序校验发现必须修复的问题；请查看校验明细。" : "学习报告已生成。请查看校验摘要后导出 PDF。", audit.blocking ? "warn" : "success");
      } catch (error) {
        if (STUDY_PIPELINE.cancelled || error?.cancelled) {
          STUDY_PIPELINE.active = false;
          STUDY_PIPELINE.project = null;
          if (this.mounted) this.setState({ busy: "" });
          return;
        }
        const projectNow = this.projectState;
        const failedTaskId = error.taskId || (projectNow.tasks || []).find((entry) => entry.status === "running")?.task_id || null;
        const next = {
          ...projectNow,
          pipelineError: {
            taskId: failedTaskId,
            code: error.code || "PIPELINE_ERROR",
            message: error.message,
            details: error.details || null
          },
          tasks: (projectNow.tasks || []).map((entry) => entry.status === "running" || entry.task_id === failedTaskId ? {
            ...entry,
            status: "error",
            updated_at: nowIso(),
            check: {
              ...entry.check || {},
              status: "failed",
              errors: [error.message, ...Array.isArray(error.details?.validationErrors) ? error.details.validationErrors : []],
              warnings: Array.isArray(error.details?.warnings) ? error.details.warnings : []
            }
          } : entry)
        };
        this.commit(next, { busy: "" });
        notifyStudyPipeline(next, false);
        this.toast(`生成中断：${error.message}`, "error");
      }
    }
    async ensureExamples() {
      if (this.examplesPromise) return this.examplesPromise;
      const model = this.currentModel();
      if (!model) return;
      const pending = this.projectState.questions.filter((question) => !this.projectState.results?.examples?.[question.question_id]);
      if (pending.length === 0) return;
      this.examplesPromise = (async () => {
        let cursor = 0;
        const worker = async () => {
          while (cursor < pending.length) {
            const question = pending[cursor++];
            const qid = question.question_id;
            let done = false;
            for (let attempt = 0; attempt < 2 && !done; attempt += 1) {
              try {
                const result = await apiFetch("/stage", {
                  method: "POST",
                  body: {
                    stage: "example",
                    provider: model.provider,
                    model: model.model,
                    payload: {
                      subject: this.projectState.subject,
                      documentType: this.projectState.documentType,
                      question,
                      knowledge: this.projectState.results.knowledge[qid] || {}
                    }
                  }
                });
                const current = this.projectState;
                this.commit({ ...current, results: { ...current.results, examples: { ...current.results.examples, [qid]: result.output } } });
                done = true;
              } catch (error) {
                if (["PROXY_KEY_MISSING", "PROXY_KEY_INVALID", "PROXY_BUDGET", "PROXY_CHANNEL_CLOSED"].includes(error?.code)) {
                  if (this.mounted) this.toast(`第 ${question.question_number || qid} 题的 AI 例题生成失败：${error.message}`, "warn");
                  break;
                }
                if (attempt === 1 && this.mounted) this.toast(`第 ${question.question_number || qid} 题的 AI 例题生成失败：${error.message}`, "warn");
              }
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(2, pending.length) }, worker));
      })();
      try {
        await this.examplesPromise;
      } finally {
        this.examplesPromise = null;
      }
      const current = this.projectState;
      if (current.audit) {
        try {
          const auditResult = await apiFetch("/audit", { method: "POST", body: { project: cleanProjectForAudit(current) } });
          const latest = this.projectState;
          const mergedAudit = latest.verification
            ? mergeVerificationAudit(auditResult.audit, latest.verification)
            : auditResult.audit;
          this.commit({ ...latest, audit: mergedAudit, generatedAt: nowIso() });
        } catch { /* example generation is optional */ }
      }
    }
    async handleExportPdf() {
      if (this.state.busy || this.state.pdfBusy) return;
      let project = this.projectState;
      if (!reportComplete(project)) {
        this.toast(this.t("report.notYet", "报告尚未完整生成。"), "warn");
        return;
      }
      if (project.audit?.blocking) {
        this.toast(this.t("report.blocking", "程序发现必须修复的问题，当前不能导出。请重试生成或返回勾选题目。"), "error");
        return;
      }
      if (normalizePdfOptions(project.pdfOptions).includeExample) {
        const needsExamples = project.questions.some((question) => !project.results?.examples?.[question.question_id]);
        if (needsExamples) {
          this.toast("正在生成 AI 例题…", "info");
          await this.ensureExamples();
          project = this.projectState;
        }
      }
      this.setState({ pdfBusy: true });
      this.toast("正在排版并写入 PDF…", "info");
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 50));
        const pages = renderStudyReport(project, { version: VERSION, modelLabel: this.modelDisplayName(project.tasks?.find((task) => task.meta?.model)?.meta?.provider, project.tasks?.find((task) => task.meta?.model)?.meta?.model), options: normalizePdfOptions(project.pdfOptions) });
        const result = await apiFetch("/export", { method: "POST", body: { title: `${project.subject} 学习报告`, subject: project.subject, pages } });
        const next = { ...this.projectState, exportInfo: result.export };
        this.commit(next, { pdfBusy: false });
        this.toast(`PDF 已保存（${result.export.pages} 页）：${result.export.path}`, "success");
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ pdfBusy: false });
        this.toast(this.t("report.exportFailed", "导出失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleRevealExport() {
      const info = this.projectState.exportInfo;
      if (!info) return;
      try {
        await apiFetch("/export/reveal", { method: "POST", body: { id: info.id } });
        this.toast("已在文件资源管理器中选中 PDF。", "success");
      } catch (error) {
        this.toast(`无法打开文件夹：${error.message}`, "error");
      }
    }
    async handleDownloadExport() {
      const info = this.projectState.exportInfo;
      if (!info) return;
      try {
        const response = await window.fetch(`${API}/export/${info.id}/file`, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        downloadBlob(await response.blob(), info.name);
      } catch (error) {
        this.toast(`下载失败：${error.message}`, "error");
      }
    }
    handleDownloadProject() {
      const project = buildRedactedProject(this.projectState);
      const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 16).replace(/[-:T]/g, "");
      downloadBlob(new Blob([JSON.stringify(project, null, 2)], { type: "application/json;charset=utf-8" }), `学习助手-脱敏项目-${stamp}.json`);
      this.toast("已导出脱敏项目 JSON：不含原始识别文字、照片缩略图或按标签识别的个人信息。", "success");
    }
    async handleCopyTasks() {
      const text = JSON.stringify(this.projectState.tasks || [], null, 2);
      try {
        await navigator.clipboard.writeText(text);
        if (this.mounted) this.setState({ copiedTasks: true });
        if (this.copyTimer) window.clearTimeout(this.copyTimer);
        this.copyTimer = window.setTimeout(() => {
          if (this.mounted) this.setState({ copiedTasks: false });
        }, 2400);
        this.toast(this.t("report.copySuccess", "任务 JSON 已复制。"), "success");
      } catch {
        this.toast(this.t("report.copyFailed", "无法写入剪贴板，请手动选择 JSON。"), "warn");
      }
    }
    renderHeader() {
      const project = this.projectState;
      const model = this.currentModel();
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      const available = this.modelList();
      const options = [...available];
      if (model && !options.some((entry) => entry.provider === model.provider && entry.model === model.model)) {
        options.unshift({ provider: model.provider, providerName: model.provider || "当前模型", model: model.model, modelName: model.model });
      }
      const selectedValue = model ? `${model.provider}::${model.model}` : "";
      const hasContent = project.images.length > 0 || project.ocrText.trim() !== "" || project.questions.length > 0 || reportComplete(project);
      return /* @__PURE__ */ h("header", { className: "sh-topbar" }, /* @__PURE__ */ h("div", { className: "sh-brand" }, /* @__PURE__ */ h("span", { className: "sh-brand-mark" }, /* @__PURE__ */ h(SidebarIcon, { size: 21 })), /* @__PURE__ */ h("div", { className: "sh-brand-text" }, /* @__PURE__ */ h("div", { className: "sh-title-row" }, /* @__PURE__ */ h("span", { className: "sh-title" }, this.t("app.title", "学习助手")), /* @__PURE__ */ h("span", { className: "sh-version" }, this.t("app.singleModel", "单模型 · v1.17"))), /* @__PURE__ */ h("div", { className: "sh-topbar-sub" }, this.t("app.subtitle", "把题目照片变成可核对、可打印的学习报告")))), this.props.moduleTabs ? this.props.moduleTabs() : null, this.props.proxyKeyControl ? this.props.proxyKeyControl() : null, /* @__PURE__ */ h("div", { className: "sh-topbar-actions" }, /* @__PURE__ */ h("div", { className: "sh-model-picker" }, /* @__PURE__ */ h("span", { className: "sh-model-label" }, this.t("app.model", "模型")), /* @__PURE__ */ h(
        "select",
        {
          className: "sh-select",
          "aria-label": this.t("app.model", "模型"),
          value: selectedValue,
          onChange: (event) => this.handleModelChange(event),
          disabled: busy || this.state.catalog.loading || options.length === 0,
          title: this.state.catalog.reason || this.t("app.modelHint", "文本任务共用一个 DSH 模型；请在 DSH 中配置模型。")
        },
        options.length === 0 ? /* @__PURE__ */ h("option", { value: "" }, this.t("app.noModel", "未发现可用模型")) : null,
        options.map((entry) => /* @__PURE__ */ h("option", { key: `${entry.provider}::${entry.model}`, value: `${entry.provider}::${entry.model}` }, `${entry.providerName} / ${entry.modelName}`))
      )), /* @__PURE__ */ h(
        "button",
        {
          type: "button",
          className: "sh-btn ghost",
          onClick: () => this.resetProject(),
          disabled: !hasContent || busy,
          title: this.t("app.restart", "重新开始")
        },
        /* @__PURE__ */ h(Icon, { name: "refresh", size: 15 }),
        /* @__PURE__ */ h("span", null, this.t("app.restart", "重新开始"))
      )));
    }
    goVisibleStep(number) {
      if (number === 1) return this.goStep(1);
      if (number === 2) return this.goStep(2);
      const project = this.projectState;
      if (reportComplete(project)) return this.goStep(6);
      if (project.confirmed) return this.goStep(Math.max(3, Math.min(5, project.viewStep || 3)));
    }
    renderStepper() {
      const project = this.projectState;
      const report = reportComplete(project);
      const activeStep = project.viewStep <= 1 ? 1 : project.viewStep === 2 ? 2 : 3;
      const maxStep = report || project.confirmed ? 3 : project.questions.length ? 2 : 1;
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      const labels = {
        1: this.t("step.1", "上传照片"),
        2: this.t("step.2", "勾选题目"),
        3: this.t("step.3", "输出 PDF")
      };
      return /* @__PURE__ */ h("nav", { className: "sh-steps", "aria-label": "学习助手流程" }, /* @__PURE__ */ h("span", { className: "sh-stepper-line", "aria-hidden": "true" }), [1, 2, 3].map((number) => {
        const active = number === activeStep;
        const completed = number < activeStep;
        return /* @__PURE__ */ h(
          "button",
          {
            key: number,
            type: "button",
            className: `sh-step${active ? " active" : ""}${completed ? " completed" : ""}`,
            onClick: () => this.goVisibleStep(number),
            disabled: busy || number > maxStep,
            "aria-current": active ? "step" : void 0,
            "aria-label": `${number}. ${labels[number]}`
          },
          /* @__PURE__ */ h("span", { className: "sh-step-circle" }, completed ? /* @__PURE__ */ h(Icon, { name: "check", size: 14 }) : number),
          /* @__PURE__ */ h("span", { className: "sh-step-label" }, labels[number])
        );
      }));
    }
    renderHero() {
      return h("div", { className: "sh-hero-wrap sh-minimal-home" },
        h("div", { className: "sh-minimal-copy" },
          h("h1", null, this.t("hero.title", "拍下题目，导出解析。")),
          h("p", null, this.t("hero.body", "上传题目照片，勾选要解析的题目，导出 PDF。照片会发送给所选模型服务识别文字，结果请核对。")),
          h("div", { className: "sh-hero-actions" },
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.openFilePicker() }, h(Icon, { name: "upload", size: 16 }), this.t("hero.primary", "上传题目照片")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.openEditorAndFocus() }, h(Icon, { name: "file", size: 15 }), this.t("hero.secondary", "直接粘贴题目文字"))
          ),
          h("p", { className: "sh-hint sh-minimal-hint" }, this.t("hero.dragHint", "也可以直接把照片拖到页面任意位置"))
        )
      );
    }
    renderLockBanner(targetStep, title, body) {
      return /* @__PURE__ */ h("div", { className: "sh-lock-banner" }, /* @__PURE__ */ h("div", { className: "sh-lock-copy" }, /* @__PURE__ */ h(Icon, { name: "lock", size: 16 }), /* @__PURE__ */ h("div", null, /* @__PURE__ */ h("span", { className: "sh-lock-title" }, title), /* @__PURE__ */ h("span", null, body))), /* @__PURE__ */ h("button", { type: "button", className: "sh-btn small", onClick: () => this.unlockBase(targetStep), disabled: Boolean(this.state.busy) || this.state.pdfBusy }, /* @__PURE__ */ h(Icon, { name: "unlock", size: 14 }), this.t("app.unlock", "解锁并修改")));
    }
    renderStep1() {
      const project = this.projectState;
      const locked = project.confirmed;
      const canEdit = this.canEditBase();
      const busy = Boolean(this.state.busy);
      const extracting = this.state.busy === "extract";
      const images = project.images || [];
      const uncertainParts = splitUncertainText(project.ocrText || "");
      const uncertainCount = uncertainParts.filter((part) => part.mark).length;
      return /* @__PURE__ */ h("div", { className: "sh-content" }, /* @__PURE__ */ h("div", { className: "sh-page-head" }, /* @__PURE__ */ h("div", null, /* @__PURE__ */ h("span", { className: "sh-eyebrow" }, "STEP 01 / 03"), /* @__PURE__ */ h("h1", null, this.t("step1.title", "上传题目照片")), /* @__PURE__ */ h("p", null, this.t("step1.desc", "上传题目照片或粘贴文字，学习助手会用所选模型识别文字并整理成题目。"))), /* @__PURE__ */ h("div", { className: "sh-head-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "sh-btn", onClick: () => this.openFilePicker(), disabled: !canEdit || busy }, /* @__PURE__ */ h(Icon, { name: "plus", size: 15 }), this.t("step1.add", "添加照片")))), locked ? this.renderLockBanner(1, this.t("app.locked", "当前题目已确认并锁定。要修改识别文字或题目，请先解锁；这会清空现有报告并需要重新生成。").split("。")[0], this.t("step2.lockedBody", "当前内容已锁定，防止报告生成后发生无提示的变化。如需修改，请解锁；解锁会清空现有报告。")) : null, /* @__PURE__ */ h("div", { className: "sh-ocr-grid" }, /* @__PURE__ */ h("div", { className: "sh-card" }, /* @__PURE__ */ h("div", { className: "sh-card-head" }, /* @__PURE__ */ h("div", { className: "sh-card-title" }, /* @__PURE__ */ h(Icon, { name: "image", size: 16 }), this.t("step1.photos", "题目照片")), /* @__PURE__ */ h(Badge, { tone: "brand" }, images.length, " / ", MAX_IMAGES)), /* @__PURE__ */ h(
        "div",
        {
          className: `sh-dropzone${!canEdit || busy ? " disabled" : ""}`,
          role: "button",
          tabIndex: 0,
          onClick: () => this.openFilePicker(),
          onKeyDown: (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              this.openFilePicker();
            }
          },
          onDragOver: (event) => event.preventDefault(),
          onDrop: (event) => this.handleDrop(event),
          "aria-label": this.t("step1.dropTitle", "点击或拖入题目照片")
        },
        /* @__PURE__ */ h("span", { className: "sh-drop-icon" }, /* @__PURE__ */ h(Icon, { name: "upload", size: 19 })),
        /* @__PURE__ */ h("span", null, /* @__PURE__ */ h("span", { className: "sh-drop-title" }, this.state.busy === "ocr" ? this.t("step1.recognizing", "识别中…") : this.t("step1.dropTitle", "点击或拖入题目照片")), /* @__PURE__ */ h("span", { className: "sh-drop-hint" }, this.t("step1.dropHint", "PNG / JPG / WebP · 最多 4 张 · 建议裁剪到题目区域")))
      ), images.length === 0 ? /* @__PURE__ */ h("div", { className: "sh-empty" }, /* @__PURE__ */ h("strong", null, this.t("step1.noPhotos", "还没有照片")), this.t("step1.noPhotosHint", "上传题目照片，或直接在右侧编辑识别文字。")) : /* @__PURE__ */ h("div", { className: "sh-photo-list" }, images.map((image) => {
        const status = image.ocr?.status || "error";
        const emptyText = status === "done" && !String(image.ocr?.text || "").trim();
        const tone = status === "done" && !emptyText ? "ready" : status === "running" ? "running" : "failed";
        const label = status === "done" ? (emptyText ? this.t("step1.emptyText", "未识别到文字") : this.t("step1.recognized", "已识别")) : status === "running" ? this.t("step1.recognizing", "识别中…") + (this.state.ocrElapsed ? " " + this.state.ocrElapsed + "s" : "") : this.t("step1.failed", "识别失败");
        const warnings = Array.isArray(image.ocr?.warnings) ? image.ocr.warnings : [];
        const hint = status === "error" ? (image.ocr?.error || "请重新识别或手动粘贴文本。") : status === "done" ? (emptyText ? [this.t("step1.emptyHint", "没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴题目文字。"), ...warnings].join(" ") : String(warnings[0] || "")) : "";
        return /* @__PURE__ */ h("div", { className: "sh-photo", key: image.id }, image.thumb ? /* @__PURE__ */ h("button", { type: "button", className: "sh-photo-zoom", onClick: () => this.openImageZoom(this.imagePayloads.get(image.id) || image.preview || image.thumb, image.name || "题目照片", image.id), title: this.t("step1.zoom", "查看原图"), "aria-label": `${this.t("step1.zoom", "查看原图")} ${image.name || ""}` }, /* @__PURE__ */ h("img", { src: image.thumb, alt: image.name || "题目照片" })) : /* @__PURE__ */ h("span", { className: "sh-photo-placeholder" }, /* @__PURE__ */ h(Icon, { name: status === "running" ? "refresh" : "image", size: 18, className: status === "running" ? "sh-spin" : "" })), /* @__PURE__ */ h("div", { style: { minWidth: 0 } }, /* @__PURE__ */ h("div", { className: "sh-photo-name", title: image.name }, image.name || "题目照片"), /* @__PURE__ */ h("div", { className: "sh-photo-meta" }, /* @__PURE__ */ h("span", { className: `sh-status ${tone}` }, label), /* @__PURE__ */ h("span", null, formatBytes(image.size))), hint ? /* @__PURE__ */ h("div", { className: "sh-hint", title: hint, style: { marginTop: 3 } }, hint) : null, image.quality?.blurry ? /* @__PURE__ */ h("div", { className: "sh-hint", style: { marginTop: 3, color: "var(--dsw-alias-state-warn-primary)" } }, this.t("step1.blurry", "照片可能偏模糊，建议裁剪到题目区域、保持正向并重拍。")) : null), /* @__PURE__ */ h("div", { className: "sh-photo-actions" }, canEdit && !busy ? /* @__PURE__ */ h("button", { type: "button", className: "sh-btn ghost small", onClick: () => this.retryOcr(image.id), title: this.t("step1.retry", "重新识别"), "aria-label": `${this.t("step1.retry", "重新识别")} ${image.name || ""}` }, /* @__PURE__ */ h(Icon, { name: "refresh", size: 14 })) : null, canEdit && !busy ? /* @__PURE__ */ h("button", { type: "button", className: "sh-btn ghost small danger", onClick: () => this.removeImage(image.id), title: this.t("step1.remove", "移除照片"), "aria-label": `${this.t("step1.remove", "移除照片")} ${image.name || ""}` }, /* @__PURE__ */ h(Icon, { name: "trash", size: 14 })) : null));
      })), /* @__PURE__ */ h("p", { className: "sh-hint" }, this.state.busy === "ocr" ? this.t("step1.waitHint", "模型正在识别照片，请稍候…") + (this.state.ocrElapsed ? " " + this.state.ocrElapsed + " 秒" : "") : this.t("step1.engineNote", "照片由所选模型识别，可能有误；全部内容都需要你确认。"))), /* @__PURE__ */ h("div", { className: "sh-card" }, /* @__PURE__ */ h("div", { className: "sh-card-head" }, /* @__PURE__ */ h("div", { className: "sh-card-title" }, /* @__PURE__ */ h(Icon, { name: "file", size: 16 }), this.t("step1.ocrTitle", "识别文字")), /* @__PURE__ */ h(Badge, { tone: "brand" }, this.t("step1.engineBadge", "模型识别"))), /* @__PURE__ */ h(
        "textarea",
        {
          ref: this.ocrInput,
          className: "sh-textarea",
          value: project.ocrText || "",
          onChange: (event) => this.updateOcrText(event.target.value),
          readOnly: !canEdit || locked,
          placeholder: this.t("step1.ocrPlaceholder", "在这里粘贴题目文字，或先上传照片由模型识别；错字、上下标和公式请逐项核对。"),
          "aria-label": this.t("step1.ocrTitle", "识别文字")
        }
      ), uncertainCount ? /* @__PURE__ */ h("div", { className: "sh-uncertain-preview" }, /* @__PURE__ */ h("div", { className: "sh-uncertain-head" }, /* @__PURE__ */ h(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ h(Badge, { tone: "warn" }, this.t("step1.uncertainTitle", "待核对字符") + " " + uncertainCount), /* @__PURE__ */ h("span", { className: "sh-hint" }, this.t("step1.uncertainHint", "黄色标出的是模型无法确认的字符，请对照原图在文本框里修正。"))), /* @__PURE__ */ h("pre", { className: "sh-uncertain-text" }, uncertainParts.map((part, partIndex) => part.mark ? /* @__PURE__ */ h("mark", { key: partIndex }, part.text) : part.text))) : null, /* @__PURE__ */ h("div", { className: "sh-privacy-note" }, /* @__PURE__ */ h(Icon, { name: "shield", size: 15 }), /* @__PURE__ */ h("span", null, this.t("step1.privacy", "照片会发送给所选模型服务用于识别文字；文本发送前仍会自动移除姓名、学号等标记。识别结果请核对。"))), /* @__PURE__ */ h("div", { className: "sh-actionbar" }, /* @__PURE__ */ h("span", { className: "sh-hint", style: { margin: 0 } }, this.state.busy === "ocr" ? this.t("step1.recognizing", "识别中…") + (this.state.ocrElapsed ? " " + this.state.ocrElapsed + "s" : "") : this.t("step1.engineNote", "照片由所选模型识别，可能有误；全部内容都需要你确认。")), /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleOcrToQuestions(), disabled: locked || busy || !String(project.ocrText || "").trim() }, extracting ? /* @__PURE__ */ h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : /* @__PURE__ */ h(Icon, { name: "sparkles", size: 15 }), extracting ? this.t("step1.extracting", "正在整理题目…") : this.t("step1.extract", "下一步：勾选题目"), extracting ? null : /* @__PURE__ */ h(Icon, { name: "arrowRight", size: 15 }))))));
    }
    renderStep2() {
      const project = this.projectState;
      const locked = project.confirmed;
      const canEdit = this.canEditBase();
      const busy = Boolean(this.state.busy);
      const report = reportComplete(project);
      const subjects = Array.from(new Set([...SUBJECT_OPTIONS, project.subject || "待确认"]));
      const selectedCount = project.questions.filter((question) => question.selected !== false).length;
      const extractTask = (project.tasks || []).find((task) => task.module === "extract");
      const extractWarnings = Array.isArray(extractTask?.check?.warnings) ? extractTask.check.warnings.filter(Boolean) : [];

      const renderEditor = (question, qid) => h("details", { className: "sh-details sh-q-edit" },
        h("summary", null, this.t("step2.editQuestion", "修改题目内容")),
        h("div", { className: "sh-stack" },
          h("div", { className: "sh-grid-3" },
            h("div", { className: "sh-field" },
              h("label", null, this.t("step2.number", "题号")),
              h("input", { className: "sh-input", value: question.question_number || "", onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, question_number: event.target.value })), disabled: !canEdit, placeholder: "如 12" })
            ),
            h("div", { className: "sh-field" },
              h("label", null, this.t("step2.type", "题型")),
              h("input", { className: "sh-input", value: question.question_type || "", onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, question_type: event.target.value })), disabled: !canEdit, placeholder: "如 单选题 / 解答题" })
            ),
            h("div", { className: "sh-field" },
              h("label", null, this.t("step2.score", "分值")),
              h("input", { className: "sh-input", type: "number", min: "0", step: "0.5", value: question.score == null ? "" : question.score, onChange: (event) => { const raw = event.target.value; this.updateQuestion(qid, (item) => ({ ...item, score: raw === "" ? null : Number.isFinite(Number(raw)) ? Number(raw) : null })); }, disabled: !canEdit, placeholder: "未标注" })
            )
          ),
          h("div", { className: "sh-field full" },
            h("label", null, this.t("step2.stem", "题干")),
            h("textarea", { className: "sh-textarea small", rows: 5, value: question.stem || "", onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, stem: event.target.value })), disabled: !canEdit, placeholder: "请核对题干、公式、上下标和必要的图形文字描述。" })
          ),
          h("div", { className: "sh-grid-2" },
            h("div", { className: "sh-field" },
              h("label", null, this.t("step2.options", "选项（每行一个）")),
              h("textarea", { className: "sh-textarea small", rows: 4, value: (question.options || []).join("\n"), onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, options: cleanLines(event.target.value) })), disabled: !canEdit, placeholder: "A. …\nB. …" })
            ),
            h("div", { className: "sh-field" },
              h("label", null, this.t("step2.given", "已知条件（每行一条）")),
              h("textarea", { className: "sh-textarea small", rows: 4, value: (question.given || []).join("\n"), onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, given: cleanLines(event.target.value) })), disabled: !canEdit, placeholder: "如：a = 3，b = 4" })
            )
          ),
          h("div", { className: "sh-field full" },
            h("label", null, this.t("step2.target", "求解目标")),
            h("textarea", { className: "sh-textarea small", rows: 2, value: question.target || "", onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, target: event.target.value })), disabled: !canEdit, placeholder: "如：求 c 的长度。" })
          ),
          h("div", { className: "sh-field full" },
            h("label", null, this.t("step2.uncertain", "待确认字段")),
            h("div", { className: "sh-chip-row" },
              (question.uncertain_fields || []).map((field, fieldIndex) => h("span", { className: "sh-chip-input", key: fieldIndex },
                h("input", { value: field, onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, uncertain_fields: item.uncertain_fields.map((entry, entryIndex) => entryIndex === fieldIndex ? event.target.value : entry) })), disabled: !canEdit, "aria-label": `${this.t("step2.uncertain", "待确认字段")} ${fieldIndex + 1}`, placeholder: "字段名或说明" }),
                canEdit ? h("button", { type: "button", onClick: () => this.updateQuestion(qid, (item) => ({ ...item, uncertain_fields: item.uncertain_fields.filter((_, entryIndex) => entryIndex !== fieldIndex) })), "aria-label": "移除这个待确认字段" }, h(Icon, { name: "x", size: 12 })) : null
              )),
              canEdit ? h("button", { type: "button", className: "sh-add-chip", onClick: () => this.updateQuestion(qid, (item) => ({ ...item, uncertain_fields: [...item.uncertain_fields || [], ""] })) }, h(Icon, { name: "plus", size: 12 }), this.t("step2.addField", "添加待确认字段")) : null
            )
          ),
          h("details", { className: "sh-details" },
            h("summary", null, this.t("step2.rawOcr", "识别文字摘录（只读）")),
            h("pre", { className: "sh-code" }, question.raw_ocr || this.t("step2.rawOcrEmpty", "没有保留识别文字片段。"))
          )
        )
      );

      return /* @__PURE__ */ h("div", { className: "sh-content" },
        /* @__PURE__ */ h("div", { className: "sh-page-head" },
          /* @__PURE__ */ h("div", null,
            /* @__PURE__ */ h("span", { className: "sh-eyebrow" }, "STEP 02 / 03"),
            /* @__PURE__ */ h("h1", null, this.t("step2.title", "勾选要解析的题目")),
            /* @__PURE__ */ h("p", null, this.t("step2.desc", "勾选需要解析的题目，确认后自动生成解析和对应知识点。"))
          ),
          /* @__PURE__ */ h("div", { className: "sh-head-actions" },
            /* @__PURE__ */ h("button", { type: "button", className: "sh-btn", onClick: () => this.goStep(1), disabled: busy || this.state.pdfBusy }, /* @__PURE__ */ h(Icon, { name: "arrowLeft", size: 15 }), this.t("step2.backOcr", "返回上传照片"))
          )
        ),
        extractWarnings.length ? /* @__PURE__ */ h("div", { className: "sh-error-card", role: "alert", style: { marginBottom: 14 } }, /* @__PURE__ */ h("div", { className: "sh-error-head" }, /* @__PURE__ */ h(Icon, { name: "alert", size: 17 }), this.t("step2.extractWarnings", "提取校验提示")), /* @__PURE__ */ h("ul", { className: "sh-list", style: { marginTop: 6 } }, extractWarnings.slice(0, 6).map((item, index) => /* @__PURE__ */ h("li", { key: index }, String(item))))) : null,
        locked ? this.renderLockBanner(2, this.t("step2.lockedTitle", "题目已确认"), this.t("step2.lockedBody", "当前内容已锁定，防止报告生成后发生无提示的变化。如需修改，请解锁；解锁会清空现有报告。")) : null,
        /* @__PURE__ */ h("div", { className: "sh-card" },
          /* @__PURE__ */ h("div", { className: "sh-card-head" },
            /* @__PURE__ */ h("div", { className: "sh-card-title" }, /* @__PURE__ */ h(Icon, { name: "clipboard", size: 16 }), this.t("step2.document", "文档与学科")),
            /* @__PURE__ */ h(Badge, { tone: "brand" }, selectedCount, " / ", project.questions.length, " ", this.t("report.questions", "题目"))
          ),
          /* @__PURE__ */ h("div", { className: "sh-meta-grid" },
            /* @__PURE__ */ h("div", { className: "sh-field" },
              /* @__PURE__ */ h("label", { htmlFor: "sh-subject" }, this.t("step2.subject", "学科")),
              /* @__PURE__ */ h("select", { id: "sh-subject", className: "sh-select", value: project.subject || "待确认", onChange: (event) => this.updateSubject(event.target.value), disabled: !canEdit }, subjects.map((subject) => /* @__PURE__ */ h("option", { key: subject, value: subject }, subject)))
            ),
            /* @__PURE__ */ h("div", { className: "sh-field" },
              /* @__PURE__ */ h("label", { htmlFor: "sh-doc-type" }, this.t("step2.docType", "文档类型")),
              /* @__PURE__ */ h("select", { id: "sh-doc-type", className: "sh-select", value: project.documentType || "未知", onChange: (event) => this.updateDocumentType(event.target.value), disabled: !canEdit }, DOC_TYPES.map((type) => /* @__PURE__ */ h("option", { key: type, value: type }, type)))
            ),
            /* @__PURE__ */ h("div", { className: "sh-field" },
              /* @__PURE__ */ h("label", null, this.t("step2.count", "已勾选")),
              /* @__PURE__ */ h("div", { className: "sh-text small", style: { paddingTop: 9 } }, selectedCount, " / ", project.questions.length, " ", this.t("report.questions", "题目"))
            )
          )
        ),
        project.questions.length === 0 ? /* @__PURE__ */ h("div", { className: "sh-empty" }, /* @__PURE__ */ h("strong", null, "没有可确认的题目"), "请返回上一步调整识别文字后重新整理。") : null,
        project.questions.map((question, index) => {
          const qid = question.question_id;
          const uncertain = (question.uncertain_fields || []).filter((field) => String(field || "").trim());
          return /* @__PURE__ */ h("div", { className: "sh-question-card", key: qid },
            /* @__PURE__ */ h("div", { className: "sh-question-head" },
              /* @__PURE__ */ h("label", { className: "sh-qcheck", title: this.t("step2.includeHint", "取消勾选后，这道题不会进入解析和 PDF。") },
                /* @__PURE__ */ h("input", { type: "checkbox", checked: question.selected !== false, onChange: (event) => this.updateQuestion(qid, (item) => ({ ...item, selected: event.target.checked })), disabled: !canEdit }),
                /* @__PURE__ */ h("span", { className: "sh-question-title" },
                  /* @__PURE__ */ h("span", { className: "sh-qid" }, qid),
                  this.t("step2.question", "第 {n} 题").replace("{n}", index + 1),
                  question.question_number ? ` · ${question.question_number}` : "",
                  question.question_type ? ` · ${question.question_type}` : ""
                )
              ),
              canEdit && project.questions.length > 1 ? /* @__PURE__ */ h("button", { type: "button", className: "sh-btn ghost small danger", onClick: () => this.removeQuestion(qid), title: this.t("step2.removeQuestion", "删除这题") }, /* @__PURE__ */ h(Icon, { name: "trash", size: 14 })) : null
            ),
            /* @__PURE__ */ h("p", { className: "sh-q-preview" }, clean(question.stem, "（空题干）")),
            /* @__PURE__ */ h("button", { type: "button", className: "sh-btn ghost small sh-q-zoom", onClick: () => this.openImageForQuestion(question) }, /* @__PURE__ */ h(Icon, { name: "image", size: 13 }), this.t("step2.viewOriginal", "查看原图")),
            uncertain.length ? /* @__PURE__ */ h("div", { className: "sh-chip-row", style: { marginTop: 8 } }, uncertain.map((field, fieldIndex) => /* @__PURE__ */ h(Badge, { tone: "warn", key: fieldIndex }, field))) : null,
            canEdit ? renderEditor(question, qid) : null
          );
        }),
        canEdit && project.questions.length < MAX_QUESTIONS ? /* @__PURE__ */ h("div", { style: { display: "flex", justifyContent: "center", marginTop: 10 } }, /* @__PURE__ */ h("button", { type: "button", className: "sh-btn", onClick: () => this.addQuestion() }, /* @__PURE__ */ h(Icon, { name: "plus", size: 15 }), this.t("step2.addQuestion", "添加一题"))) : null,
        /* @__PURE__ */ h("div", { className: "sh-confirm-bar" },
          /* @__PURE__ */ h("div", { className: "sh-confirm-note" },
            /* @__PURE__ */ h(Icon, { name: "shield", size: 15 }),
            /* @__PURE__ */ h("span", null, locked ? this.t("step2.lockedBody", "当前内容已锁定，防止报告生成后发生无提示的变化。如需修改，请解锁；解锁会清空现有报告。") : this.t("step2.metaNote", "确认后自动生成解析和对应知识点。"))
          ),
          /* @__PURE__ */ h("div", { className: "sh-head-actions" },
            locked ? /* @__PURE__ */ h(Fragment, null,
              report ? /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", onClick: () => this.goStep(6) }, /* @__PURE__ */ h(Icon, { name: "book", size: 15 }), this.t("step2.viewReport", "查看学习报告"))
                : busy ? /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", disabled: true }, /* @__PURE__ */ h(Icon, { name: "refresh", size: 15, className: "sh-spin" }), this.t("step2.generating", "正在启动…"))
                  : /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", onClick: () => this.retryPipeline() }, /* @__PURE__ */ h(Icon, { name: "refresh", size: 15 }), this.t("step2.retry", "继续未完成任务"))
            ) : /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleConfirmAndGenerate(), disabled: busy || this.state.pdfBusy || !project.subject || project.subject === "待确认" || !project.questions.some((question) => question.selected !== false) }, /* @__PURE__ */ h(Icon, { name: "sparkles", size: 15 }), this.t("step2.success", "确认并生成"), /* @__PURE__ */ h(Icon, { name: "arrowRight", size: 15 }))
          )
        )
      );
    }
    renderTaskRow(task) {
      const project = this.projectState;
      const questionIndex = project.questions.findIndex((question) => question.question_id === task.question_id);
      const questionLabel = questionIndex >= 0 ? `第 ${questionIndex + 1} 题` : task.question_id;
      const iconName = task.status === "error" ? "alert" : task.status === "done" ? "check" : task.status === "running" ? "refresh" : "list";
      const badgeTone = task.status === "error" ? "error" : task.status === "done" ? "success" : task.status === "running" ? "brand" : "";
      const warnings = task.check?.warnings?.length || 0;
      const errors = task.check?.errors?.length || 0;
      return /* @__PURE__ */ h("div", { className: `sh-task ${task.status || "pending"}`, key: task.task_id }, /* @__PURE__ */ h("span", { className: "sh-task-icon" }, /* @__PURE__ */ h(Icon, { name: iconName, size: 15, className: task.status === "running" ? "sh-spin" : "" })), /* @__PURE__ */ h("div", { style: { minWidth: 0 } }, /* @__PURE__ */ h("div", { className: "sh-task-title" }, taskModuleLabel(task.module, this.t.bind(this)), /* @__PURE__ */ h("span", { className: "sh-muted", style: { fontWeight: 400 } }, questionLabel), warnings > 0 ? /* @__PURE__ */ h(Badge, { tone: "warn" }, warnings, " 条提示") : null, errors > 0 ? /* @__PURE__ */ h(Badge, { tone: "error" }, errors, " 条错误") : null), /* @__PURE__ */ h("div", { className: "sh-task-meta" }, task.agent, " · ", task.task_id, " · ", taskStatusLabel(task.status, this.t.bind(this)), task.meta?.durationMs ? ` · ${(task.meta.durationMs / 1e3).toFixed(1)}s` : "")), /* @__PURE__ */ h(Badge, { tone: badgeTone }, taskStatusLabel(task.status, this.t.bind(this))));
    }
    renderPipeline() {
      const project = this.projectState;
      const busy = this.state.busy === "pipeline";
      const tasks = (project.tasks || []).filter((task) => task.module !== "extract");
      const done = tasks.filter((task) => task.status === "done").length;
      const settled = tasks.filter((task) => task.status === "done" || task.status === "error").length;
      const percent = Math.min(100, Math.round(settled / Math.max(1, tasks.length) * 100));
      const error = project.pipelineError;
      return h("div", { className: "sh-pipeline", "aria-live": "polite" },
        h("div", { className: "sh-content" },
          h("div", { className: "sh-page-head" },
            h("div", null,
              h("span", { className: "sh-eyebrow" }, "STEP 03 / 03"),
              h("h1", null, error ? this.t("pipeline.errorTitle", "生成中断") : this.t("pipeline.title", "正在生成 PDF 内容")),
              h("p", null, this.t("pipeline.desc", "学习助手正在自动整理每道题的解析和对应知识点，完成后即可导出 PDF。"))
            ),
            h("div", { className: "sh-head-actions" },
              h("button", { type: "button", className: "sh-btn", onClick: () => this.cancelPipelineAndBack() }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("pipeline.back", "返回上一步"))
            )
          ),
          h("div", { className: "sh-card" },
            h("div", { className: "sh-card-head" },
              h("div", { className: "sh-card-title" }, h(Icon, { name: error ? "alert" : "sparkles", size: 16 }), this.t("pipeline.progressTitle", "正在处理题目")),
              h(Badge, { tone: error ? "error" : busy ? "brand" : "success" }, this.t("pipeline.progress", "已完成 {done} / {total}").replace("{done}", String(done)).replace("{total}", String(tasks.length)))
            ),
            h("div", { className: "sh-progress", role: "progressbar", "aria-label": "生成进度", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": percent, "aria-valuetext": String(percent) + "%" },
              h("span", { style: { width: `${Math.max(percent, busy && percent === 0 ? 4 : percent)}%` } })
            ),
            h("p", { className: "sh-hint", style: { marginTop: 8 } }, error ? this.t("pipeline.retryHint", "点击重试即可，已勾选的题目不会丢失。") : project.pipelineNotice || this.t("pipeline.autoHint", "无需其他操作，生成完成后会显示导出按钮。"))
          ),
          error ? h("div", { className: "sh-error-card", role: "alert" },
            h("div", { className: "sh-error-head" }, h(Icon, { name: "alert", size: 17 }), this.t("pipeline.errorTitle", "生成中断")),
            h("p", null, error.message),
            Array.isArray(error.details?.validationErrors) && error.details.validationErrors.length ? h("ul", { className: "sh-list", style: { marginTop: 6 } }, error.details.validationErrors.slice(0, 8).map((item, index) => h("li", { key: index }, String(item)))) : null,
            error.details?.rawPreview ? h("details", { className: "sh-details" }, h("summary", null, this.t("pipeline.rawPreview", "模型原始输出（部分）")), h("pre", { className: "sh-code", style: { maxHeight: 260, overflow: "auto" } }, String(error.details.rawPreview))) : null,
            h("div", { className: "sh-head-actions", style: { marginTop: 12, justifyContent: "flex-start" } },
              h("button", { type: "button", className: "sh-btn primary", onClick: () => this.retryPipeline() }, h(Icon, { name: "refresh", size: 15 }), this.t("pipeline.retry", "重试")),
              h("button", { type: "button", className: "sh-btn", onClick: () => this.cancelPipelineAndBack() }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("pipeline.back", "返回上一步"))
            )
          ) : null
        )
      );
    }
    renderIssueList(issues, limit = 7) {
      if (!Array.isArray(issues) || issues.length === 0) {
        return /* @__PURE__ */ h("div", { className: "sh-audit-item success" }, /* @__PURE__ */ h(Icon, { name: "check", size: 15 }), /* @__PURE__ */ h("span", null, "没有需要显示的校验问题。"));
      }
      const item = (issue, index) => /* @__PURE__ */ h("div", { className: `sh-audit-item ${issue.level || "info"}`, key: `${issue.scope || "issue"}-${index}` }, /* @__PURE__ */ h(Icon, { name: issue.level === "error" ? "alert" : issue.level === "warning" ? "alert" : "info", size: 15 }), /* @__PURE__ */ h("span", null, issue.scope ? /* @__PURE__ */ h("strong", null, issue.scope, " · ") : null, md(issue.message)));
      return /* @__PURE__ */ h(Fragment, null, issues.slice(0, limit).map(item), issues.length > limit ? /* @__PURE__ */ h("details", { className: "sh-details" }, /* @__PURE__ */ h("summary", null, "查看全部 ", issues.length, " 条校验信息"), issues.slice(limit).map((issue, index) => item(issue, index + limit))) : null);
    }
    renderQuestionSections(question, knowledge, example, solution) {
      const t = this.t.bind(this);
      const points = Array.isArray(knowledge.knowledge_points) ? knowledge.knowledge_points : [];
      const sol = solution.solution || {};
      const solutionPoints = uniqueStrings(sol.knowledge_points);
      const usedPoints = solutionPoints.length > 0 ? solutionPoints : uniqueStrings(points.map((point) => point.name));
      const solutionFormulas = uniqueStrings(sol.formulas);
      const formulas = solutionFormulas.length > 0 ? solutionFormulas : uniqueStrings(points.map((point) => point.formula));
      const steps = Array.isArray(sol.steps) ? sol.steps : [];
      const solutionMistakes = uniqueStrings(sol.common_mistakes);
      const mistakes = solutionMistakes.length > 0 ? solutionMistakes : uniqueStrings(points.flatMap((point) => point.common_mistakes || []));
      const pending = uniqueStrings([
        ...(question.uncertain_fields || []).map((field) => `原题字段待确认：${field}`),
        ...knowledge.to_verify || [],
        ...sol.to_verify || [],
        ...example.status === "待核实" ? ["AI 生成例题的状态为“待核实”。"] : []
      ]);
      const sources = points.map((point) => {
        const source = md(point.source, "待核实");
        const status = point.status || "待核实";
        const suffix = source === status ? "" : `（${status === "confirmed" ? "已确认" : status}）`;
        return `${md(point.name, "未命名知识点")}：${source}${suffix}`;
      });
      const formulaPoints = points.filter((point) => String(point.formula || "").trim() || String(point.conditions || "").trim());
      const questionBadge = /* @__PURE__ */ h(Badge, { tone: "brand" }, question.question_type || "题型未标注");
      return /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h(Section, { icon: "book", title: t("report.original", "原题"), badge: questionBadge }, /* @__PURE__ */ h("p", { className: "sh-text lead" }, md(question.stem, "题干待确认")), Array.isArray(question.options) && question.options.length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.options", "选项")), /* @__PURE__ */ h("ul", { className: "sh-list" }, question.options.map((option, index) => /* @__PURE__ */ h("li", { key: index }, md(option))))) : null, Array.isArray(question.given) && question.given.length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.given", "已知条件")), /* @__PURE__ */ h("ul", { className: "sh-list" }, question.given.map((item, index) => /* @__PURE__ */ h("li", { key: index }, md(item))))) : null, String(question.target || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.target", "求解目标")), /* @__PURE__ */ h("p", { className: "sh-text" }, md(question.target))) : null, Array.isArray(question.uncertain_fields) && question.uncertain_fields.filter((field) => String(field || "").trim()).length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.uncertain", "待确认")), /* @__PURE__ */ h("div", { className: "sh-chip-row" }, question.uncertain_fields.filter((field) => String(field || "").trim()).map((field, index) => /* @__PURE__ */ h(Badge, { tone: "warn", key: index }, field)))) : null, String(question.raw_ocr || "").trim() ? /* @__PURE__ */ h("details", { className: "sh-details" }, /* @__PURE__ */ h("summary", null, t("report.ocrExcerpt", "识别文字摘录")), /* @__PURE__ */ h("pre", { className: "sh-code" }, question.raw_ocr)) : null), /* @__PURE__ */ h(Section, { icon: "list", title: t("report.knowledge", "相关知识点"), badge: /* @__PURE__ */ h(Badge, null, points.length, " 个") }, points.length === 0 ? /* @__PURE__ */ h("p", { className: "sh-text small" }, t("report.noKnowledge", "没有生成知识点。")) : points.map((point, index) => /* @__PURE__ */ h("div", { className: "sh-kp", key: `${point.name || "kp"}-${index}` }, /* @__PURE__ */ h("div", { className: "sh-kp-head" }, /* @__PURE__ */ h("span", { className: "sh-kp-name" }, md(point.name, "未命名知识点")), /* @__PURE__ */ h(Badge, { tone: point.status === "待核实" ? "warn" : "success" }, point.status === "待核实" ? t("report.statusPending", "待核实") : t("report.statusConfirmed", "已确认"))), /* @__PURE__ */ h("p", { className: "sh-text" }, md(point.definition)), String(point.plain || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.plain", "通俗易懂")), /* @__PURE__ */ h("p", { className: "sh-text small" }, md(point.plain))) : null, String(point.imagery || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.imagery", "依据定义的形象描述")), /* @__PURE__ */ h("p", { className: "sh-text small" }, md(point.imagery))) : null, (!String(point.plain || "").trim() && !String(point.imagery || "").trim() && String(point.intuitive || "").trim()) ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.intuitive", "通俗理解")), /* @__PURE__ */ h("p", { className: "sh-text small" }, md(point.intuitive))) : null, String(point.formula || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, /* @__PURE__ */ h(Icon, { name: "formula", size: 13 }), t("report.formula", "公式 / 定理")), /* @__PURE__ */ h("pre", { className: "sh-formula" }, md(point.formula))) : null, String(point.conditions || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.conditions", "适用条件")), /* @__PURE__ */ h("p", { className: "sh-text small" }, md(point.conditions))) : null, String(point.role_in_question || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.role", "在本题中的作用")), /* @__PURE__ */ h("p", { className: "sh-text small" }, md(point.role_in_question))) : null, Array.isArray(point.common_mistakes) && point.common_mistakes.length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.mistakes", "常见错误")), /* @__PURE__ */ h("ul", { className: "sh-list" }, point.common_mistakes.map((item, mistakesIndex) => /* @__PURE__ */ h("li", { key: mistakesIndex }, md(item))))) : null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.source", "来源"), "：", md(point.source, "待核实"))))), /* @__PURE__ */ h(Section, { icon: "formula", title: t("report.formulas", "公式、定理及适用条件"), badge: /* @__PURE__ */ h(Badge, null, formulaPoints.length, " 条") }, formulaPoints.length === 0 ? /* @__PURE__ */ h("p", { className: "sh-text small" }, t("report.noFormula", "没有需要单独列出的公式或定理。")) : formulaPoints.map((point, index) => /* @__PURE__ */ h("div", { className: "sh-kp", key: `formula-${point.name || index}-${index}` }, /* @__PURE__ */ h("div", { className: "sh-kp-name" }, md(point.name, "公式")), String(point.formula || "").trim() ? /* @__PURE__ */ h("pre", { className: "sh-formula" }, md(point.formula)) : null, String(point.conditions || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.conditions", "适用条件")), /* @__PURE__ */ h("p", { className: "sh-text small" }, md(point.conditions))) : null))), /* @__PURE__ */ h(Section, { icon: "sparkles", title: t("report.example", "例题"), badge: /* @__PURE__ */ h(Badge, { tone: "warn" }, t("report.aiBadge", "AI 生成例题")) }, /* @__PURE__ */ h("div", { className: "sh-example-note" }, /* @__PURE__ */ h(Icon, { name: "shield", size: 15 }), /* @__PURE__ */ h("span", null, t("report.aiNote", "本题由 AI 根据原题知识点生成，不是教材题、真题或模拟题，仅作迁移练习。"))), /* @__PURE__ */ h("p", { className: "sh-text lead", style: { fontWeight: 700 } }, md(String(example.stem || "").replace(/^[（(]\s*AI\s*生成例题\s*[）)]\s*/i, ""), "AI 例题未生成（选择进阶拓展版后自动生成）")), Array.isArray(example.given) && example.given.length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.given", "已知条件")), /* @__PURE__ */ h("ul", { className: "sh-list" }, example.given.map((item, index) => /* @__PURE__ */ h("li", { key: index }, md(item))))) : null, String(example.target || "").trim() ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.target", "求解目标")), /* @__PURE__ */ h("p", { className: "sh-text" }, md(example.target))) : null, example.status === "待核实" ? /* @__PURE__ */ h("p", { className: "sh-hint" }, t("report.examplePending", "这道例题的状态是“待核实”。")) : null), /* @__PURE__ */ h(Section, { icon: "list", title: t("report.exampleExplanation", "例题解析"), badge: /* @__PURE__ */ h(Badge, { tone: "warn" }, "AI") }, /* @__PURE__ */ h("div", { className: "sh-sub-label", style: { marginTop: 0 } }, t("report.exampleAnswer", "参考答案")), /* @__PURE__ */ h("div", { className: "sh-answer" }, md(example.answer, "参考答案待核实")), /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.exampleExplanation", "解析过程")), /* @__PURE__ */ h("p", { className: "sh-text" }, md(example.explanation, "例题解析待核实"))), /* @__PURE__ */ h(Section, { icon: "list", title: t("report.solution", "原题完整解析"), badge: /* @__PURE__ */ h(Badge, null, question.question_type || "题型未标注") }, usedPoints.length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label", style: { marginTop: 0 } }, t("report.solutionKps", "用到的知识点")), /* @__PURE__ */ h("ul", { className: "sh-list" }, usedPoints.map((item, index) => /* @__PURE__ */ h("li", { key: index }, md(item))))) : null, formulas.length ? /* @__PURE__ */ h(Fragment, null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.solutionFormulas", "用到的公式与定理")), formulas.map((formula, index) => /* @__PURE__ */ h("pre", { className: "sh-formula", key: index }, md(formula)))) : null, /* @__PURE__ */ h("div", { className: "sh-sub-label" }, t("report.steps", "解题步骤")), steps.length === 0 ? /* @__PURE__ */ h("p", { className: "sh-text small" }, t("report.freeText", "请参考上方校验明细；当前版本不直接编辑模型输出。")) : steps.map((step, index) => /* @__PURE__ */ h("div", { className: "sh-sol-step", key: index }, /* @__PURE__ */ h("span", { className: "sh-sol-num" }, step.step || index + 1), /* @__PURE__ */ h("div", null, /* @__PURE__ */ h("div", { className: "sh-sol-content" }, md(step.content, "步骤内容待核实")), /* @__PURE__ */ h("div", { className: "sh-sol-reason" }, /* @__PURE__ */ h("strong", null, t("report.basis", "依据"), "："), md(String(step.reason || "").replace(/^依据(?:[:：]\s*)?/, ""), "依据待核实")))))), /* @__PURE__ */ h(Section, { icon: "check", title: t("report.finalAnswer", "最终答案") }, /* @__PURE__ */ h("div", { className: "sh-answer" }, md(sol.final_answer, "最终答案待确认"))), /* @__PURE__ */ h(Section, { icon: "alert", title: t("report.mistakes", "易错点") }, mistakes.length ? /* @__PURE__ */ h("ul", { className: "sh-list", style: { marginTop: 0 } }, mistakes.map((item, index) => /* @__PURE__ */ h("li", { key: index }, md(item)))) : /* @__PURE__ */ h("p", { className: "sh-text small" }, "没有额外整理到易错点，请结合解题步骤人工核对。")), /* @__PURE__ */ h(Section, { icon: "alert", title: t("report.unverified", "待核实内容"), badge: pending.length ? /* @__PURE__ */ h(Badge, { tone: "warn" }, pending.length, " 项") : null }, pending.length ? /* @__PURE__ */ h("ul", { className: "sh-list", style: { marginTop: 0 } }, pending.map((item, index) => /* @__PURE__ */ h("li", { key: index }, md(item)))) : /* @__PURE__ */ h("p", { className: "sh-text small" }, t("report.unverifiedEmpty", "没有额外列出的待核实项；AI 推导仍需人工复核。"))), /* @__PURE__ */ h(Section, { icon: "file", title: t("report.sources", "来源"), badge: /* @__PURE__ */ h(Badge, null, sources.length, " 项") }, sources.length ? /* @__PURE__ */ h("ul", { className: "sh-list", style: { marginTop: 0 } }, sources.map((item, index) => /* @__PURE__ */ h("li", { key: index }, md(item)))) : /* @__PURE__ */ h("p", { className: "sh-text small" }, t("report.sourcesEmpty", "没有外部来源条目。")), /* @__PURE__ */ h("p", { className: "sh-text small", style: { marginTop: 10 } }, t("report.sourcesNote", "本版本没有联网检索。知识点来源未在用户输入中核实时保持“待核实”；AI 例题不对应任何教材、真题或模拟题来源。"))));
    }
    setPdfOption(key, value) {
      if (this.state.busy || this.state.pdfBusy) return;
      const pdfOptions = { ...normalizePdfOptions(this.projectState.pdfOptions), [key]: value };
      this.commit({ ...this.projectState, pdfOptions, exportInfo: null });
      if (key === "includeExample" && value === true) this.ensureExamples();
    }
    async setReviewMode(value) {
      if (this.state.busy || this.state.pdfBusy) return;
      const mode = ["auto", "strict", "off"].includes(value) ? value : "auto";
      const project = this.projectState;
      const changed = project.reviewMode !== mode;
      this.commit({ ...project, reviewMode: mode });
      if (!changed || !project.audit) return;
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("app.modelHint", "当前没有可用模型，请先在 DSH 中配置模型。"), "error");
        return;
      }
      this.setState({ busy: "verification" });
      try {
        const current = this.projectState;
        const baseAudit = await apiFetch("/audit", { method: "POST", body: { project: cleanProjectForAudit(current) } });
        let audit = baseAudit.audit;
        let verification = null;
        if (mode !== "off") {
          const reviewResult = await apiFetch("/verify", {
            method: "POST",
            body: { mode, provider: model.provider, model: model.model, project: cleanProjectForAudit(current), audit }
          });
          verification = reviewResult.verification || null;
          if (verification) audit = mergeVerificationAudit(audit, verification);
        }
        let next = { ...current, audit, verification, generatedAt: nowIso(), exportInfo: null };
        next.tasks = (next.tasks || []).filter((task) => task.module !== "verification");
        next.tasks = next.tasks.map((task) => task.module === "check" ? {
          ...task,
          output: audit,
          updated_at: nowIso(),
          check: {
            status: audit.status,
            errors: (audit.issues || []).filter((issue) => issue.level === "error").map((issue) => issue.message),
            warnings: (audit.issues || []).filter((issue) => issue.level === "warning").map((issue) => issue.message),
            arithmetic: audit.stats?.arithmetic_failed ? "failed" : audit.stats?.arithmetic_checked ? "passed" : "not_applicable"
          }
        } : task);
        if (verification) next = addVerificationTasks(next, verification);
        this.commit(next, { busy: "" });
        if (mode === "off") {
          this.toast("独立复核已关闭；当前只保留程序校验。", "info");
        } else if (verification?.calls > 0) {
          this.toast(`独立复核完成：检查了 ${Object.keys(verification.results || {}).length} 题。`, "success");
        } else {
          this.toast("独立复核未触发：当前题目不满足自动条件。", "info");
        }
      } catch (error) {
        if (this.mounted) this.setState({ busy: "" });
        this.toast(`独立复核未完成：${error.message}`, "warn");
      }
    }
    renderPdfOnly() {
      const project = this.projectState;
      const audit = project.audit || {};
      const exportInfo = project.exportInfo;
      const exportDisabled = Boolean(this.state.busy) || this.state.pdfBusy || Boolean(audit.blocking);
      const statusText = audit.status === "passed"
        ? this.t("report.checkPassed", "通过")
        : audit.blocking ? this.t("report.checkFailed", "未通过") : this.t("report.checkReview", "需人工复核");
      return h("div", { className: "sh-content sh-minimal-report" },
        h("div", { className: "sh-minimal-head" },
          h("h1", null, project.subject, " · ", this.t("report.title", "学习报告")),
          h("p", { className: "sh-hint" }, `${(project.questions || []).length} ${this.t("report.questions", "题目")} · ${this.t("report.checks", "程序校验")}：${statusText}`)
        ),
        this.renderPdfSetup(),
        h("div", { className: "sh-minimal-actions" },
          h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportPdf(), disabled: exportDisabled }, h(Icon, { name: "download", size: 15 }), this.t("report.export", "导出 PDF")),
          h("button", { type: "button", className: "sh-btn", onClick: () => this.handleDownloadProject() }, h(Icon, { name: "download", size: 15 }), this.t("report.downloadJson", "导出脱敏项目 JSON")),
          h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.setState({ showReport: true }) }, this.t("report.showFull", "查看完整学习报告"), h(Icon, { name: "arrowRight", size: 15 }))
        ),
        exportInfo ? h("div", { className: "sh-minimal-saved" }, `${this.t("report.exported", "PDF 已保存")} · ${exportInfo.name || ""} · ${this.t("report.exportDir", "保存位置：{path}").replace("{path}", exportInfo.path || "")}`) : null,
        audit.blocking ? h("div", { className: "sh-error-card", role: "alert" }, h("p", null, this.t("report.blocking", "程序发现必须修复的问题，当前不能导出。请重试生成或返回勾选题目。"))) : null,
        h("p", { className: "sh-hint" }, this.t("report.disclaimer", "AI 解析仅供参考。复杂题、证明题和实验题仍需人工复核。"))
      );
    }
    renderPdfSetup() {
      const options = normalizePdfOptions(this.projectState.pdfOptions);
      const styles = [
        {
          id: "list",
          name: this.t("pdf.style.list", "简洁清单版"),
          desc: this.t("pdf.style.listDesc", "最简：题目、最终答案与知识点（仅所选讲解方式）。")
        },
        {
          id: "standard",
          name: this.t("pdf.style.standard", "普通标准版"),
          desc: this.t("pdf.style.standardDesc", "题目、精简关键步骤（最多 4 条短句）、最终答案与知识点（仅所选讲解方式）。")
        },
        {
          id: "advanced",
          name: this.t("pdf.style.advanced", "进阶拓展版"),
          desc: this.t("pdf.style.advancedDesc", "完整步骤与依据、知识点（仅所选讲解方式），以及易错点与待核实项。")
        }
      ];
      const modes = [
        { id: "plain", name: this.t("pdf.knowledge.plain", "通俗易懂") },
        { id: "imagery", name: this.t("pdf.knowledge.imagery", "依据定义的形象描述") },
        { id: "definition", name: this.t("pdf.knowledge.definition", "全定义") }
      ];
      return h("section", { className: "sh-card sh-pdf-setup" },
        h("div", { className: "sh-card-head" },
          h("div", { className: "sh-card-title" }, h(Icon, { name: "file", size: 16 }), this.t("pdf.setupTitle", "输出 PDF")),
          h(Badge, { tone: "brand" }, this.t("pdf.styleTag", "3 种版式"))
        ),
        h("div", { className: "sh-pdf-styles", role: "radiogroup", "aria-label": this.t("pdf.styleLabel", "PDF 版式") },
          styles.map((style) => {
            const active = options.style === style.id;
            return h("button", {
              key: style.id,
              type: "button",
              role: "radio",
              "aria-checked": active,
              className: `sh-pdf-style${active ? " active" : ""}`,
              onClick: () => this.setPdfOption("style", style.id)
            },
              h("span", { className: "sh-pdf-style-name" }, h("span", { className: "sh-pdf-radio", "aria-hidden": "true" }), style.name),
              h("span", { className: "sh-pdf-style-desc" }, style.desc)
            );
          })
        ),
        h("div", { className: "sh-pdf-knowledge" },
          h("div", { className: "sh-pdf-knowledge-label" }, this.t("pdf.knowledgeMode", "知识点讲解方式")),
          h("div", { className: "sh-pdf-modes", role: "radiogroup", "aria-label": this.t("pdf.knowledgeMode", "知识点讲解方式") },
            modes.map((mode) => {
              const active = options.knowledgeMode === mode.id;
              return h("button", {
                key: mode.id,
                type: "button",
                role: "radio",
                "aria-checked": active,
                className: `sh-pdf-mode${active ? " active" : ""}`,
                onClick: () => this.setPdfOption("knowledgeMode", mode.id)
              }, mode.name);
            })
          )
        ),
        h("div", { className: "sh-pdf-toggles" },
          h("label", { className: "sh-pdf-toggle" },
            h("input", { type: "checkbox", checked: options.includeSolution, onChange: (event) => this.setPdfOption("includeSolution", event.target.checked) }),
            this.t("pdf.includeSolution", "包含解析")
          ),
          h("label", { className: "sh-pdf-toggle" },
            h("input", { type: "checkbox", checked: options.includeKnowledge, onChange: (event) => this.setPdfOption("includeKnowledge", event.target.checked) }),
            this.t("pdf.includeKnowledge", "包含知识点")
          ),
          h("label", { className: "sh-pdf-toggle" },
            h("input", { type: "checkbox", checked: options.includeExample, onChange: (event) => this.setPdfOption("includeExample", event.target.checked) }),
            this.t("pdf.includeExample", "包含 AI 例题")
          )
        ),
        h("div", { className: "sh-pdf-knowledge" },
          h("div", { className: "sh-pdf-knowledge-label" }, this.t("review.title", "独立复核")),
          h("div", { className: "sh-pdf-modes", role: "radiogroup", "aria-label": this.t("review.title", "独立复核") },
            ["auto", "strict", "off"].map((mode) => {
              const active = (this.projectState.reviewMode || "auto") === mode;
              return h("button", {
                key: mode,
                type: "button",
                role: "radio",
                "aria-checked": active,
                disabled: Boolean(this.state.busy) || this.state.pdfBusy,
                className: `sh-pdf-mode${active ? " active" : ""}`,
                onClick: () => this.setReviewMode(mode)
              }, this.t(`review.${mode}`, mode === "auto" ? "自动（仅高风险）" : mode === "strict" ? "严格（逐题）" : "关闭"));
            })
          ),
          h("p", { className: "sh-hint", style: { margin: "6px 0 0" } }, this.t("review.hint", "自动模式只复核失败或高风险的题，最多 3 题；严格模式逐题复核，会增加一次模型调用。关闭后只用程序校验。"))
        ),
        h("p", { className: "sh-hint", style: { margin: "8px 0 0" } }, this.t("pdf.setupHint", "选择版式和内容后，点击下方“导出 PDF”。"))
      );
    }
    renderReport() {
      const project = this.projectState;
      const audit = project.audit || { status: "failed", blocking: true, issues: [], stats: {}, calculations: [] };
      const questions = project.questions || [];
      const selected = questions.find((question) => question.question_id === this.state.selectedQuestionId) || questions[0];
      if (!selected) {
        return /* @__PURE__ */ h("div", { className: "sh-content" }, /* @__PURE__ */ h("div", { className: "sh-empty" }, /* @__PURE__ */ h("strong", null, this.t("report.notYet", "报告尚未完整生成。"))));
      }
      const qid = selected.question_id;
      const knowledge = project.results.knowledge[qid] || { question_id: qid, knowledge_points: [], to_verify: [] };
      const example = project.results.examples[qid]?.example || {};
      const solution = project.results.solutions[qid] || { question_id: qid, solution: {} };
      const issues = Array.isArray(audit.issues) ? audit.issues : [];
      const errors = issues.filter((issue) => issue.level === "error");
      const warnings = issues.filter((issue) => issue.level === "warning");
      const auditLabel = audit.status === "passed" ? this.t("report.checkPassed", "通过") : audit.status === "failed" ? this.t("report.checkFailed", "未通过") : this.t("report.checkReview", "需人工复核");
      const auditTone = audit.status === "passed" ? "success" : audit.status === "failed" ? "error" : "warn";
      const modelTask = (project.tasks || []).find((task) => task.meta?.model);
      const modelLabel2 = modelTask ? this.modelDisplayName(modelTask.meta.provider, modelTask.meta.model) : "未记录";
      const stats = audit.stats || { questions: questions.length, knowledge_points: 0, pending_items: 0, arithmetic_checked: 0, arithmetic_failed: 0 };
      const exportInfo = project.exportInfo;
      const calculations = Array.isArray(audit.calculations) ? audit.calculations : [];
      const exportDisabled = Boolean(this.state.busy) || this.state.pdfBusy || audit.blocking;
      return /* @__PURE__ */ h("div", { className: "sh-report" }, this.renderPdfSetup(), /* @__PURE__ */ h("div", { className: "sh-report-head" }, /* @__PURE__ */ h("div", null, /* @__PURE__ */ h("span", { className: "sh-eyebrow" }, "STEP 03 / 03 · 输出 PDF"), /* @__PURE__ */ h("h1", null, project.subject, " · ", this.t("report.title", "学习报告")), /* @__PURE__ */ h("p", null, project.documentType, " · ", questions.length, " ", this.t("report.questions", "题目"), " · ", this.t("report.generatedBy", "生成模型：{model} · {time}").replace("{model}", modelLabel2).replace("{time}", formatTime(project.generatedAt)))), /* @__PURE__ */ h("div", { className: "sh-report-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "sh-btn", onClick: () => this.handleDownloadProject() }, /* @__PURE__ */ h(Icon, { name: "download", size: 15 }), this.t("report.downloadJson", "导出脱敏项目 JSON")), /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportPdf(), disabled: exportDisabled, title: audit.blocking ? this.t("report.blocking", "程序发现必须修复的问题，当前不能导出。请重试生成或返回勾选题目。") : "" }, this.state.pdfBusy ? /* @__PURE__ */ h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : /* @__PURE__ */ h(Icon, { name: "download", size: 15 }), this.state.pdfBusy ? this.t("report.exporting", "正在排版 PDF…") : this.t("report.export", "导出 PDF")))), exportInfo ? /* @__PURE__ */ h("div", { className: "sh-saved-box" }, /* @__PURE__ */ h("div", null, /* @__PURE__ */ h("div", { className: "sh-saved-title" }, /* @__PURE__ */ h(Icon, { name: "check", size: 15 }), this.t("report.exported", "PDF 已保存"), " · ", this.t("report.exportPages", "共 {n} 页").replace("{n}", String(exportInfo.pages || 0))), /* @__PURE__ */ h("div", { className: "sh-saved-path" }, this.t("report.exportDir", "保存位置：{path}").replace("{path}", exportInfo.path || ""))), /* @__PURE__ */ h("div", { className: "sh-head-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleRevealExport() }, /* @__PURE__ */ h(Icon, { name: "folder", size: 14 }), this.t("report.openFolder", "打开所在文件夹")), /* @__PURE__ */ h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleDownloadExport() }, /* @__PURE__ */ h(Icon, { name: "download", size: 14 }), this.t("report.downloadPdf", "下载 PDF")))) : null, audit.blocking ? /* @__PURE__ */ h("div", { className: "sh-export-blocked", role: "alert" }, this.t("report.blocking", "程序发现必须修复的问题，当前不能导出。请重试生成或返回勾选题目。")) : null, /* @__PURE__ */ h("div", { className: "sh-stat-grid" }, /* @__PURE__ */ h("div", { className: "sh-stat" }, /* @__PURE__ */ h("div", { className: "sh-stat-label" }, this.t("report.questions", "题目")), /* @__PURE__ */ h("div", { className: "sh-stat-value" }, stats.questions ?? questions.length), /* @__PURE__ */ h("div", { className: "sh-stat-note" }, project.documentType, " · ", project.subject)), /* @__PURE__ */ h("div", { className: "sh-stat" }, /* @__PURE__ */ h("div", { className: "sh-stat-label" }, this.t("report.points", "知识点")), /* @__PURE__ */ h("div", { className: "sh-stat-value" }, stats.knowledge_points ?? 0), /* @__PURE__ */ h("div", { className: "sh-stat-note" }, "已合并公式与适用条件")), /* @__PURE__ */ h("div", { className: "sh-stat" }, /* @__PURE__ */ h("div", { className: "sh-stat-label" }, this.t("report.pending", "待核实项")), /* @__PURE__ */ h("div", { className: "sh-stat-value" }, stats.pending_items ?? 0), /* @__PURE__ */ h("div", { className: "sh-stat-note" }, "来源与条件仍需人工核对")), /* @__PURE__ */ h("div", { className: "sh-stat" }, /* @__PURE__ */ h("div", { className: "sh-stat-label" }, this.t("report.checks", "程序校验")), /* @__PURE__ */ h("div", { className: "sh-stat-value" }, /* @__PURE__ */ h("span", { style: { color: `var(--dsw-alias-state-${audit.status === "passed" ? "success" : audit.status === "failed" ? "error" : "warn"}-primary)` } }, auditLabel)), /* @__PURE__ */ h("div", { className: "sh-stat-note" }, errors.length, " 错误 · ", warnings.length, " 提示"))), /* @__PURE__ */ h("div", { className: "sh-audit-card" }, /* @__PURE__ */ h("div", { className: "sh-audit-head" }, /* @__PURE__ */ h("span", { className: "sh-audit-title" }, this.t("report.checksTitle", "程序校验明细")), /* @__PURE__ */ h(Badge, { tone: auditTone }, auditLabel)), /* @__PURE__ */ h("p", { className: "sh-audit-meta" }, this.t("report.scope", "程序只检查 JSON 结构、明确的 AI 标注、来源字段防护与简单数值等式；不验证学科结论的真实性。")), /* @__PURE__ */ h("p", { className: "sh-audit-meta" }, audit.blocking ? this.t("report.blocking", "程序发现必须修复的问题，当前不能导出。请重试生成或返回勾选题目。") : this.t("report.noBlocking", "没有阻止导出的结构或算式错误；标为“待核实”的内容仍需人工判断。")), /* @__PURE__ */ h("div", { style: { marginTop: 8 } }, this.renderIssueList(issues)), /* @__PURE__ */ h("details", { className: "sh-details" }, /* @__PURE__ */ h("summary", null, this.t("report.arithmetic", "简单等式验算"), "（", calculations.length, "）"), calculations.length === 0 ? /* @__PURE__ */ h("p", { className: "sh-audit-meta" }, this.t("report.noArithmetic", "没有发现可直接验算的简单数值等式；复杂推导仍需人工复核。")) : calculations.map((entry, index) => /* @__PURE__ */ h("div", { className: `sh-audit-item ${entry.ok ? "success" : "error"}`, key: index }, /* @__PURE__ */ h(Icon, { name: entry.ok ? "check" : "alert", size: 15 }), /* @__PURE__ */ h("span", null, entry.question_id ? `${entry.question_id} · ` : "", entry.equation, "：", entry.ok ? `成立（${entry.left} = ${entry.right}）` : `不成立（左边 ${entry.left}，右边 ${entry.right}）`))))), /* @__PURE__ */ h("div", { className: "sh-q-tabs", role: "tablist", "aria-label": "选择题目" }, questions.map((question, index) => /* @__PURE__ */ h(
        "button",
        {
          type: "button",
          role: "tab",
          "aria-selected": question.question_id === qid,
          "aria-pressed": question.question_id === qid,
          className: `sh-q-tab${question.question_id === qid ? " active" : ""}`,
          key: question.question_id,
          onClick: () => this.setState({ selectedQuestionId: question.question_id })
        },
        /* @__PURE__ */ h("span", null, "第 ", index + 1, " 题"),
        question.question_type ? /* @__PURE__ */ h("span", { className: "sh-muted", style: { fontWeight: 400, fontSize: 11 } }, question.question_type) : null
      ))), this.renderQuestionSections(selected, knowledge, example, solution), /* @__PURE__ */ h("details", { className: "sh-tasklog" }, /* @__PURE__ */ h("summary", null, this.t("report.taskLog", "任务记录与扩展接口")), /* @__PURE__ */ h("p", null, this.t("report.taskLogNote", "每个任务保留 task_id、agent、module、depends_on、parallel_group、cross_check 与 check。不同题目最多 3 题并发；独立复核仅在开启且命中条件时生成 verification 任务。")), /* @__PURE__ */ h("div", { className: "sh-tasklog-actions" }, /* @__PURE__ */ h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleCopyTasks() }, /* @__PURE__ */ h(Icon, { name: this.state.copiedTasks ? "check" : "copy", size: 14 }), this.state.copiedTasks ? this.t("report.copied", "已复制") : this.t("report.copyJson", "复制任务 JSON")), /* @__PURE__ */ h(Badge, null, (project.tasks || []).length, " 个任务对象")), /* @__PURE__ */ h("pre", { className: "sh-code", style: { maxHeight: 430 } }, JSON.stringify(project.tasks || [], null, 2))), /* @__PURE__ */ h("div", { className: "sh-report-footer" }, /* @__PURE__ */ h("div", { className: "sh-footer-row" }, /* @__PURE__ */ h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportPdf(), disabled: exportDisabled }, this.state.pdfBusy ? /* @__PURE__ */ h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : /* @__PURE__ */ h(Icon, { name: "download", size: 15 }), this.state.pdfBusy ? this.t("report.exporting", "正在排版 PDF…") : this.t("report.export", "导出 PDF")), /* @__PURE__ */ h("button", { type: "button", className: "sh-btn", onClick: () => this.unlockBase(2), disabled: Boolean(this.state.busy) || this.state.pdfBusy }, /* @__PURE__ */ h(Icon, { name: "arrowLeft", size: 15 }), "返回勾选题目")), /* @__PURE__ */ h("div", { style: { marginTop: 12 } }, this.t("report.disclaimer", "AI 解析仅供参考。复杂题、证明题和实验题仍需人工复核。")), /* @__PURE__ */ h("div", null, this.t("report.version", "学习助手 v1.0.0"), " · DSH")));
    }
    render() {
      const project = this.projectState;
      const hasInput = project.images.length > 0 || String(project.ocrText || "").trim() !== "" || project.questions.length > 0 || project.confirmed || this.state.showEditor;
      let body;
      if (!hasInput) body = this.renderHero();
      else if (this.viewIsReport()) body = this.state.showReport ? this.renderReport() : this.renderPdfOnly();
      else if (project.viewStep === 1) body = this.renderStep1();
      else if (project.viewStep === 2) body = this.renderStep2();
      else body = this.renderPipeline();
      const toastTone = this.state.toast?.tone || "info";
      const homeDrop = !hasInput;
      return /* @__PURE__ */ h(
        "div",
        {
          className: "sh-page",
          ...(homeDrop ? {
            onDragOver: (event) => this.homeDragOver(event),
            onDragLeave: (event) => this.homeDragLeave(event),
            onDrop: (event) => this.homeDrop(event)
          } : {})
        },
        /* @__PURE__ */ h("style", null, CSS),
        this.renderHeader(),
        /* @__PURE__ */ h("input", {
          ref: this.fileInput,
          className: "sh-hidden",
          type: "file",
          accept: "image/png,image/jpeg,image/webp",
          multiple: true,
          tabIndex: -1,
          onChange: (event) => this.handleFileInput(event)
        }),
        /* @__PURE__ */ h("div", { className: "sh-main-scroll", ref: this.scrollRef }, hasInput ? this.renderStepper() : null, body),
        this.state.toast ? /* @__PURE__ */ h("div", { className: `sh-toast ${toastTone}`, role: "status", "aria-live": "polite" }, /* @__PURE__ */ h(Icon, { name: toastTone === "error" || toastTone === "warn" ? "alert" : toastTone === "success" ? "check" : "info", size: 16 }), /* @__PURE__ */ h("span", null, this.state.toast.message)) : null,
        homeDrop && this.state.dragOver ? this.renderDropOverlay(
          this.t("drop.title", "松开以添加题目照片"),
          this.t("drop.hint", "支持 PNG / JPG / WebP，最多 4 张")
        ) : null,
        this.renderZoomModal()
      );
    }

  };
  // ---- Classroom-notes module ("课堂总结") ----------------
  // This module is intentionally self-contained: it registers its own sidebar
  // entry and main panel and never touches StudyPage (the question pipeline).
  var NOTES_NS = "studyNotes";
  var NOTES_PANEL_ID = "study-notes";
  var NOTES_KEY = "dsh.study-helper.notes.v1";
  var NOTES_MAX_IMAGES = 8;
  var NOTES_MAX_CHARS = 20000;
  var NOTES_VERSION = "1.1.0";
  var NOTES_SOURCE_TYPES = ["板书", "PPT", "文本", "混合"];
  var NOTES_TEXT = {
    "nav": ["板书知识点", "Board knowledge"],
    "title": ["板书知识点", "Board knowledge"],
    "subtitle": ["把板书、PPT 与课堂文字整理成可复习的知识点与 PDF", "Turn blackboard, PPT and class text into reviewable knowledge points and a PDF"],
    "model": ["模型", "Model"],
    "noModel": ["未发现可用模型", "No model available"],
    "modelHint": ["文本任务使用同一个 DSH 模型；请在 DSH 中配置模型。", "Text tasks share one DSH model. Configure a model in DSH first."],
    "restart": ["重新开始", "Start over"],
    "restartConfirm": ["确定清空当前课堂总结的材料、原文和报告吗？已导出的 PDF 不会被删除。", "Clear the current class material, text and report? Exported PDFs are not deleted."],
    "modelChanged": ["后续文本任务将使用：{model}", "Later text tasks will use {model}"],
    "hero.eyebrow": ["STEP 01 · 课堂材料", "STEP 01 · Class material"],
    "hero.title": ["把一节课，整理成一页能复习的知识点。", "Turn one lesson into reviewable knowledge points."],
    "hero.body": ["上传板书或 PPT 照片，或直接粘贴课堂文字，整理成知识点和一道 AI 原创例题并可保存为 PDF。这里只处理知识类内容；通知、作业要求等，请使用独立的“文本信息提取”。", "Upload blackboard or PPT photos, or paste class text to get knowledge points plus one original AI example and a PDF. This module handles knowledge content only; use the separate Text extraction tab for notices, homework requirements and other documents."],
    "typeTitle": ["材料类型与学科", "Material type and subject"],
    "sourceType": ["材料来源", "Source type"],
    "sourceType.板书": ["板书", "Blackboard"],
    "sourceType.PPT": ["PPT", "PPT"],
    "sourceType.文本": ["文本", "Text"],
    "sourceType.混合": ["混合", "Mixed"],
    "subject": ["学科（可选）", "Subject (optional)"],
    "subjectPlaceholder": ["留空则自动判断", "Leave blank to detect"],
    "photos": ["照片（板书 / PPT）", "Photos (blackboard / PPT)"],
    "dropTitle": ["点击或拖入板书 / PPT 照片", "Click or drop blackboard / PPT photos"],
    "dropHint": ["PNG / JPG / WebP · 最多 8 张 · 模型识别，可编辑", "PNG / JPG / WebP · up to 8 photos · model recognition, editable"],
    "noPhotos": ["还没有照片", "No photos yet"],
    "noPhotosHint": ["也可以直接在右侧粘贴课堂文字。", "Or paste class text on the right."],
    "recognizing": ["识别中…", "Recognizing…"],
    "recognized": ["已识别", "Recognized"],
    "emptyText": ["未识别到文字", "No text recognized"],
    "emptyToast": ["“{name}”没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴课堂文字。", "“{name}”: no text was recognized. Try a clear, upright photo cropped to the material, or paste the text."],
    "ocrFailed": ["识别失败", "Recognition failed"],
    "retryOcr": ["重新识别", "Recognize again"],
    "removePhoto": ["移除照片", "Remove photo"],
    "textLabel": ["课堂文字（可编辑）", "Class text (editable)"],
    "textPlaceholder": ["在这里粘贴课堂文字、PPT 内容或老师讲的重点；也可以先上传照片由模型识别。识别得到的错字、符号和公式请逐项核对。", "Paste class text, PPT content or the teacher's key points here, or upload photos for the model to recognize. Check characters, symbols and formulas carefully."],
    "privacy": ["照片会发送给所选模型服务用于识别文字；文本发送前会自动移除姓名、学号等标记。模型识别可能有误，请核对后再生成。", "Photos are sent to the selected model to recognize text. Labels such as names and student IDs are removed from text before later model calls. Review the recognized text first."],
    "hint": ["生成时自动整理内容并检查准确性；AI 内容仅供参考。", "Content is organized and checked automatically; AI output is for reference only."],
    "generate": ["生成知识点", "Generate knowledge points"],
    "generating": ["正在整理课堂内容…", "Organizing class content…"],
    "needText": ["请先上传照片识别或粘贴课堂文字。", "Upload a photo or paste class text first."],
    "tooLong": ["内容超过 {max} 字，请精简后再试。", "Content exceeds {max} characters; shorten it and try again."],
    "generateFailed": ["生成失败：{message}", "Generation failed: {message}"],
    "result.eyebrow": ["板书知识点 · 已整理", "Board knowledge · organized"],
    "result.title": ["板书知识点", "Board knowledge"],
    "result.knowledgePoints": ["个知识点", "knowledge points"],
    "result.knowledgePointsTitle": ["知识点", "Knowledge points"],
    "result.export": ["保存 PDF", "Save PDF"],
    "result.exporting": ["正在排版 PDF…", "Laying out PDF…"],
    "result.exported": ["PDF 已保存", "PDF saved"],
    "result.exportPages": ["共 {n} 页", "{n} pages"],
    "result.exportDir": ["保存位置：{path}", "Saved to {path}"],
    "result.openFolder": ["打开所在文件夹", "Show in folder"],
    "result.downloadPdf": ["下载 PDF", "Download PDF"],
    "result.keyPoints": ["关键要点", "Key points"],
    "result.formula": ["公式 / 定理", "Formula / theorem"],
    "result.conditions": ["适用条件", "Conditions of use"],
    "result.mistakes": ["常见错误", "Common mistakes"],
    "result.definition": ["定义 / 核心解释", "Definition / core idea"],
    "result.example": ["例题", "Example"],
    "result.aiBadge": ["AI 生成例题", "AI-generated example"],
    "result.exampleNote": ["这道例题由 AI 根据上面的知识点原创生成，不是教材题、真题或模拟题，仅作巩固练习。", "This example is generated by AI from the knowledge points above. It is not a textbook, exam or mock question; use it for practice only."],
    "result.steps": ["解题步骤", "Solution steps"],
    "result.basis": ["依据", "Reason"],
    "result.answer": ["参考答案", "Reference answer"],
    "result.given": ["已知条件", "Given"],
    "result.target": ["求解目标", "Goal"],
    "result.unnamed": ["未命名知识点", "Untitled knowledge point"],
    "result.backToEdit": ["返回修改材料", "Back to material"],
    "result.disclaimer": ["AI 内容仅供学习参考，请结合课堂笔记和教材核对。", "AI content is for study reference only; check it against class notes and textbooks."],
    "result.version": ["课堂总结 · 学习助手 v{version}", "Class notes · Study Helper v{version}"],
    "result.notYet": ["报告尚未生成。", "The report is not ready yet."],
    "exportFailed": ["导出失败：{message}", "Export failed: {message}"],
    "ask.eyebrow": ["内容判断", "Content check"],
    "ask.title": ["这段内容不属于知识类", "This does not look like knowledge content"],
    "ask.intro": ["“板书知识点”只整理概念、定义、公式、方法等知识类内容。通知、作业要求、日程等请改用独立的“文本信息提取”模块，先确认原文，再按字段契约定向提取。", "Board knowledge only organizes concepts, definitions, formulas and methods. For notices, homework requirements or schedules, switch to the independent Text extraction tab, confirm the source and extract against a field contract."],
    "ask.reason": ["判断依据：{reason}", "Why: {reason}"],
    "ask.label": ["你想从这段文本中提取什么信息？", "What information do you want extracted from this text?"],
    "ask.placeholder": ["例如：提取作业内容、截止时间和提交要求；或整理考试时间、地点和范围。", "For example: extract homework, deadlines and submission rules; or list exam times, rooms and scope."],
    "ask.examples": ["示例：提取作业要求和截止日期 · 整理考试安排 · 列出通知里的时间、地点和参与人", "Examples: homework and deadlines · exam schedule · times, places and people in a notice"],
    "ask.back": ["返回修改原文", "Back to edit"],
    "ask.submit": ["前往文本信息提取", "Open Text extraction"],
    "ask.submitting": ["正在提取…", "Extracting…"],
    "ask.needRequest": ["请先填写你想提取的信息。", "Type what you want extracted first."],
    "ask.done": ["已按你的要求提取完成。", "Extraction complete."],
    "ask.failed": ["提取失败：{message}", "Extraction failed: {message}"],
    "extract.eyebrow": ["信息提取结果", "Extraction result"],
    "extract.title": ["信息提取", "Information extraction"],
    "extract.request": ["你的要求：{request}", "Your request: {request}"],
    "extract.unavailable": ["原文未提及", "Not mentioned in the source"],
    "extract.askAgain": ["换个要求重新提取", "Ask for something else"],
    "extract.disclaimer": ["以上内容均来自你提供的文本；原文未提及的信息不会补写。", "All of this comes from the text you provided; missing information is not filled in."],
    "extract.done": ["提取完成，可保存为 PDF。", "Extraction complete; ready to save as PDF."],
    "extract.needRequest": ["请先填写你想提取的信息。", "Type what you want extracted first."],
    "extract.failed": ["提取失败：{message}", "Extraction failed: {message}"],
    "hero.cta.photo": ["上传板书 / PPT 照片", "Upload blackboard / PPT photos"],
    "hero.cta.text": ["直接粘贴课堂文字", "Paste class text instead"],
    "hero.dragHint": ["也可以直接把照片拖到页面任意位置", "You can also drop photos anywhere on this page"],
    "drop.title": ["松开以添加板书 / PPT 照片", "Drop to add blackboard / PPT photos"],
    "drop.hint": ["支持 PNG / JPG / WebP，最多 8 张", "PNG / JPG / WebP, up to 8 photos"],
    "hero.chip1": ["照片由所选模型识别", "Recognized by the selected model"],
    "hero.chip2": ["知识类 / 非知识类自动区分", "Knowledge vs. other content"],
    "hero.chip3": ["AI 例题始终带标记", "AI examples always labelled"],
    "hero.feature1.title": ["先分类型，再整理", "Classify first, then organize"],
    "hero.feature1.body": ["知识类内容整理成知识点和一道 AI 例题；不属于知识类时，先询问你想从文本中提取什么。", "Knowledge becomes points and an AI example; other content asks what you want extracted."],
    "hero.feature2.title": ["不混淆来源与生成内容", "Sources stay distinct from generated content"],
    "hero.feature2.body": ["AI 例题固定标注“AI 生成例题”，不冒充教材题、真题或模拟题；原文没写的内容不补写。", "AI examples are always labelled; nothing absent from your material is filled in."],
    "hero.feature3.title": ["带走一份总结", "Take away a summary"],
    "hero.feature3.body": ["知识点、例题或提取结果都可保存为 PDF；非知识类按需提取也可以导出。", "Knowledge points, the example or extracted information can all be saved as a PDF."],
    "input.eyebrow": ["STEP 02 · 编辑材料", "STEP 02 · Edit material"],
    "input.title": ["整理课堂材料", "Prepare the class material"],
    "input.body": ["上传板书或 PPT 照片，或直接粘贴课堂文字。识别结果会写入文本框，核对和修改后再生成总结。", "Upload blackboard or PPT photos, or paste class text. Recognition results go into the editable box; check them before generating."],
    "input.home": ["返回首页", "Home"]
  };
  var notesZhDict = {};
  var notesEnDict = {};
  for (const [key, pair] of Object.entries(NOTES_TEXT)) {
    notesZhDict[key] = pair[0];
    notesEnDict[key] = pair[1];
  }
  var NOTES_CSS = `
.sh-page .shn-grid{display:grid;grid-template-columns:minmax(280px,340px) minmax(0,1fr);gap:16px;align-items:start}
.sh-page .shn-count{font-size:11px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.sh-page .shn-title-block{margin-bottom:6px}
.sh-page .shn-quote{margin:8px 0 0;padding:9px 12px;border-left:3px solid var(--dsw-alias-brand-primary);border-radius:0 10px 10px 0;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}
.sh-page .shn-kv{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px}
@media (max-width:1080px){.sh-page .shn-grid{grid-template-columns:1fr}}
`;
  function notesFreshProject() {
    const time = nowIso();
    return {
      version: 1,
      id: uid("notes"),
      createdAt: time,
      updatedAt: time,
      sourceText: "",
      sourceType: "文本",
      subject: "待确认",
      images: [],
      document: null,
      meta: null,
      classification: null,
      request: "",
      exportInfo: null,
      view: "home"
    };
  }
  function notesNormalizeProject(raw) {
    const base = notesFreshProject();
    if (!raw || typeof raw !== "object" || raw.version !== 1) return base;
    const images = Array.isArray(raw.images) ? raw.images.slice(0, NOTES_MAX_IMAGES).map((image) => ({
      ...image,
      ocr: image?.ocr?.status === "running"
        ? { ...image.ocr || {}, status: "error", error: "页面关闭时识别被中断，请重新上传并识别。" }
        : image?.ocr || { status: "error", error: "没有识别结果。" }
    })) : [];
    const document2 = raw.document && typeof raw.document === "object" && ["knowledge", "custom", "not_knowledge"].includes(raw.document.kind) ? raw.document : null;
    const hasMaterial = (Array.isArray(raw.images) && raw.images.length > 0) || (typeof raw.sourceText === "string" && raw.sourceText.trim() !== "") || Boolean(document2);
    const editorOrHome = hasMaterial ? "input" : "home";
    let view = ["home", "input", "result", "ask", "extracted"].includes(raw.view) ? raw.view : editorOrHome;
    // An empty draft left on the editor should land on the hero home page again.
    if (!hasMaterial && (view === "input" || view === "home")) view = "home";
    if (view === "result" && !(document2 && document2.kind === "knowledge")) view = editorOrHome;
    if (view === "extracted" && !(document2 && document2.kind === "custom")) view = document2 && document2.kind === "not_knowledge" ? "ask" : editorOrHome;
    if (view === "ask" && !(document2 && document2.kind === "not_knowledge")) view = editorOrHome;
    return {
      ...base,
      ...raw,
      version: 1,
      sourceText: typeof raw.sourceText === "string" ? stripEmptyOcrBlocks(raw.sourceText) : "",
      sourceType: NOTES_SOURCE_TYPES.includes(raw.sourceType) ? raw.sourceType : "文本",
      subject: typeof raw.subject === "string" && raw.subject ? raw.subject : "待确认",
      images,
      document: document2,
      meta: raw.meta && typeof raw.meta === "object" ? raw.meta : null,
      classification: raw.classification && typeof raw.classification === "object" ? raw.classification : null,
      request: typeof raw.request === "string" ? raw.request : "",
      exportInfo: null,
      view
    };
  }
  function notesLoadProject() {
    try {
      return notesNormalizeProject(JSON.parse(window.localStorage.getItem(NOTES_KEY) || "null"));
    } catch {
      return notesFreshProject();
    }
  }
  function NotesSidebarIcon({ size = 18 }) {
    return h("svg", { width: size, height: size, viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", style: { display: "block", flex: "0 0 auto" } },
      h("rect", { x: "4.5", y: "7", width: "27", height: "18", rx: "3", stroke: "currentColor", strokeWidth: "2.1" }),
      h("path", { d: "M9 23.5 7 29M27 23.5 29 29", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }),
      h("path", { d: "M11 13h14M11 17h9", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", opacity: ".75" }),
      h("path", { d: "m25 10.5 1.1 2.6 2.6 1.1-2.6 1.1L25 17.9l-1.1-2.6-2.6-1.1 2.6-1.1 1.1-2.6Z", fill: "var(--dsw-alias-brand-primary)" })
    );
  }
  function NotesHeroArt() {
    const chalk = "var(--dsw-alias-bg-base)";
    return h("svg", { viewBox: "0 0 440 370", fill: "none", role: "img", "aria-label": "黑板、幻灯片和笔记卡片" },
      h("ellipse", { className: "sh-art-ring", cx: "225", cy: "185", rx: "183", ry: "155" }),
      h("g", { transform: "rotate(-3 220 150)" },
        h("rect", { className: "sh-art-page-left", x: "66", y: "58", width: "308", height: "206", rx: "18" }),
        h("rect", { x: "80", y: "72", width: "280", height: "178", rx: "10", stroke: chalk, strokeOpacity: "0.45", strokeWidth: "2" }),
        h("path", { d: "M108 112h78M108 138h52M108 164h64", stroke: chalk, strokeWidth: "5", strokeLinecap: "round", opacity: ".8" }),
        h("text", { x: "204", y: "128", fill: chalk, style: { fontFamily: "'Cambria Math','Microsoft YaHei',serif", fontSize: "30", fontWeight: "700" } }, "y = kx + b"),
        h("text", { x: "204", y: "168", fill: chalk, opacity: ".86", style: { fontFamily: "'Cambria Math','Microsoft YaHei',serif", fontSize: "23", fontWeight: "600" } }, "ax² + bx + c"),
        h("path", { d: "M204 196h112M204 214h72", stroke: chalk, strokeWidth: "4", strokeLinecap: "round", opacity: ".6" })
      ),
      h("path", { d: "M118 262h206", stroke: "var(--dsw-alias-border-l2)", strokeWidth: "8", strokeLinecap: "round" }),
      h("g", { transform: "rotate(6 339 286)" },
        h("rect", { className: "sh-art-paper", x: "278", y: "240", width: "122", height: "92", rx: "12", strokeWidth: "2" }),
        h("rect", { x: "292", y: "256", width: "44", height: "7", rx: "3.5", fill: "var(--dsw-alias-brand-primary)", opacity: ".8" }),
        h("rect", { x: "292", y: "274", width: "94", height: "5", rx: "2.5", fill: "var(--dsw-alias-label-primary)", opacity: ".22" }),
        h("rect", { x: "292", y: "288", width: "72", height: "5", rx: "2.5", fill: "var(--dsw-alias-label-primary)", opacity: ".22" }),
        h("rect", { x: "292", y: "306", width: "28", height: "14", rx: "4", fill: "var(--dsw-alias-state-warn-primary)", opacity: ".8" })
      ),
      h("g", { transform: "rotate(-8 105 292)" },
        h("rect", { x: "62", y: "252", width: "86", height: "78", rx: "10", fill: "var(--dsw-alias-state-success-primary)", opacity: ".16" }),
        h("path", { d: "M82 282l12 12 22-26", stroke: "var(--dsw-alias-state-success-primary)", strokeWidth: "5", strokeLinecap: "round", strokeLinejoin: "round" })
      ),
      h("path", { d: "M374 48l6 15 15 6-15 6-6 15-6-15-15-6 15-6 6-15Z", fill: "var(--dsw-alias-brand-primary)", opacity: ".28" }),
      h("circle", { cx: "46", cy: "52", r: "5", fill: "var(--dsw-alias-brand-primary)", opacity: ".4" })
    );
  }
  var NotesErrorBoundary = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
      return { error };
    }
    render() {
      if (this.state.error) {
        return h("div", { className: "sh-page" }, h("style", null, CSS + NOTES_CSS), h("div", { className: "sh-main-scroll" }, h("div", { className: "sh-content" }, h("div", { className: "sh-error-card", role: "alert" }, h("div", { className: "sh-error-head" }, h(Icon, { name: "alert", size: 17 }), "课堂总结界面出现错误"), h("p", null, "当前草稿仍保存在浏览器本地存储中。请刷新页面或重新打开左侧栏“课堂总结”；如果问题持续，请复制下面的错误信息。"), h("pre", { className: "sh-code" }, String(this.state.error?.stack || this.state.error))))));
      }
      return this.props.children;
    }
  };
  // ---- PDF layout for the notes report (canvas pages, same A4 pipeline) ----
  var NotesPainter = class {
    constructor(meta) {
      this.meta = meta || {};
      this.pages = [];
      this.page = null;
      this.ctx = null;
      this.y = 0;
      this.newPage();
    }
    newPage() {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = C.paper;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.blue;
      ctx.fillRect(0, 0, W, 14);
      setFont(ctx, 19, 700);
      ctx.fillStyle = C.blue;
      ctx.fillText("学习助手 · 课堂总结", M, 55);
      setFont(ctx, 19, 400);
      ctx.fillStyle = C.faint;
      const label = `${clean(this.meta.subject, "课堂")} · ${clean(this.meta.kindLabel, "课堂总结")}`;
      ctx.fillText(label, W - M - ctx.measureText(label).width, 55);
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(M, 86);
      ctx.lineTo(W - M, 86);
      ctx.stroke();
      this.page = { canvas, ctx };
      this.pages.push(this.page);
      this.ctx = ctx;
      this.y = 118;
    }
    footer() {
      const total = this.pages.length;
      this.pages.forEach((page, index) => {
        const ctx = page.ctx;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(M, H - 86);
        ctx.lineTo(W - M, H - 86);
        ctx.stroke();
        setFont(ctx, 18, 400);
        ctx.fillStyle = C.faint;
        ctx.fillText("AI 内容仅供学习参考，请结合课堂笔记和教材核对。", M, H - 64);
        const pageLabel = `第 ${index + 1} / ${total} 页`;
        ctx.fillText(pageLabel, W - M - ctx.measureText(pageLabel).width, H - 64);
      });
    }
    ensureSpace(height) {
      if (this.y + height > H - 118) this.newPage();
    }
    paragraph(value, options = {}) {
      const {
        size = 27, lineHeight = 45, weight = 400, color = C.ink, family = FONT,
        indent = 0, gapAfter = 17, background = null, border = null, padding = 22
      } = options;
      const content = readable(value, "—");
      const width = CONTENT_WIDTH - indent;
      const lines = wrapLines(this.ctx, content, width - (background ? padding * 2 : 0), size, weight, family);
      const textHeight = lines.length * lineHeight;
      const totalHeight = textHeight + (background ? padding * 2 : 0);
      this.ensureSpace(totalHeight + gapAfter);
      const x = M + indent;
      let textX = x;
      let textY = this.y;
      if (background) {
        roundRect(this.ctx, x, this.y, width, totalHeight, 14);
        this.ctx.fillStyle = background;
        this.ctx.fill();
        textX += padding;
        textY += padding;
        if (border) {
          this.ctx.fillStyle = border;
          roundRect(this.ctx, x, this.y, 7, totalHeight, 3.5);
          this.ctx.fill();
          textX += 8;
        }
      }
      setFont(this.ctx, size, weight, family);
      this.ctx.fillStyle = color;
      lines.forEach((line, index) => this.ctx.fillText(line, textX, textY + index * lineHeight));
      this.y += totalHeight + gapAfter;
    }
    heading(text2) {
      this.ensureSpace(170);
      this.ctx.fillStyle = C.blue;
      roundRect(this.ctx, M, this.y + 4, 8, 34, 4);
      this.ctx.fill();
      setFont(this.ctx, 40, 700);
      this.ctx.fillStyle = C.ink;
      this.ctx.fillText(readableMath(text2), M + 24, this.y);
      this.ctx.strokeStyle = C.line;
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(M, this.y + 64);
      this.ctx.lineTo(W - M, this.y + 64);
      this.ctx.stroke();
      this.y += 92;
    }
    subheading(text2) {
      this.ensureSpace(140);
      this.ctx.fillStyle = C.blue;
      roundRect(this.ctx, M, this.y + 4, 8, 30, 4);
      this.ctx.fill();
      setFont(this.ctx, 30, 700);
      this.ctx.fillStyle = C.ink;
      this.ctx.fillText(readableMath(text2), M + 24, this.y);
      this.y += 58;
    }
    smallLabel(text2) {
      this.ensureSpace(120);
      setFont(this.ctx, 21, 700);
      this.ctx.fillStyle = C.blue;
      this.ctx.fillText(readableMath(text2), M, this.y);
      this.y += 44;
    }
    bullets(items, options = {}) {
      const list = uniq(items);
      if (list.length === 0) {
        this.paragraph(options.empty || "未提取到相关内容。", { color: C.faint, size: options.size || 24, lineHeight: options.lineHeight || 40, gapAfter: options.gapAfter ?? 14 });
        return;
      }
      for (const item of list) {
        this.paragraph(`• ${item}`, { size: options.size || 26, lineHeight: options.lineHeight || 43, color: options.color || C.ink, indent: options.indent || 0, gapAfter: options.itemGap ?? 7 });
      }
      this.y += options.gapAfter ?? 13;
    }
    callout(title, body, tone = "info") {
      const colors = TONE[tone] || TONE.info;
      const bodyText = readable(body, "");
      const bodyLines = bodyText ? wrapLines(this.ctx, bodyText, CONTENT_WIDTH - 84, 25, 400) : [];
      const height = 70 + bodyLines.length * 42 + (bodyLines.length ? 24 : 0);
      this.ensureSpace(height + 16);
      roundRect(this.ctx, M, this.y, CONTENT_WIDTH, height, 16);
      this.ctx.fillStyle = colors.bg;
      this.ctx.fill();
      this.ctx.fillStyle = colors.border;
      roundRect(this.ctx, M, this.y, 8, height, 4);
      this.ctx.fill();
      roundRect(this.ctx, M + 30, this.y + 26, 8, 28, 4);
      this.ctx.fill();
      setFont(this.ctx, 27, 700);
      this.ctx.fillStyle = colors.title;
      this.ctx.fillText(title, M + 52, this.y + 22);
      setFont(this.ctx, 25, 400);
      this.ctx.fillStyle = colors.text;
      bodyLines.forEach((line, index) => this.ctx.fillText(line, M + 40, this.y + 78 + index * 42));
      this.y += height + 22;
    }
    formulaBlock(formula) {
      const content = readable(formula, "—");
      const lines = wrapLines(this.ctx, content, CONTENT_WIDTH - 86, 28, 400, MATH_FONT);
      const height = lines.length * 46 + 42;
      this.ensureSpace(height + 12);
      roundRect(this.ctx, M, this.y, CONTENT_WIDTH, height, 14);
      this.ctx.fillStyle = C.blueSoft;
      this.ctx.fill();
      this.ctx.fillStyle = C.blue;
      roundRect(this.ctx, M, this.y, 7, height, 3.5);
      this.ctx.fill();
      setFont(this.ctx, 28, 400, MATH_FONT);
      this.ctx.fillStyle = C.blueDeep;
      lines.forEach((line, index) => this.ctx.fillText(line, M + 36, this.y + 21 + index * 46));
      this.y += height + 13;
    }
    step(index, content, reason) {
      const stepText = readable(content, "未提供");
      const reasonText = readable(reason, "未提供").replace(/^依据(?:[:：]\s*)?/, "");
      const contentLines = wrapLines(this.ctx, stepText, CONTENT_WIDTH - 78, 27, 400);
      const reasonLines = wrapLines(this.ctx, `依据：${reasonText}`, CONTENT_WIDTH - 78, 23, 400);
      const height = contentLines.length * 45 + reasonLines.length * 39 + 32;
      this.ensureSpace(Math.min(height, 650));
      if (this.y + height > H - 118) this.newPage();
      const startY = this.y;
      this.ctx.fillStyle = C.blue;
      this.ctx.beginPath();
      this.ctx.arc(M + 23, startY + 28, 23, 0, Math.PI * 2);
      this.ctx.fill();
      setFont(this.ctx, 22, 700);
      this.ctx.fillStyle = "#FFFFFF";
      this.ctx.textAlign = "center";
      this.ctx.fillText(String(index), M + 23, startY + 14);
      this.ctx.textAlign = "left";
      setFont(this.ctx, 27, 400);
      this.ctx.fillStyle = C.ink;
      contentLines.forEach((line, lineIndex) => this.ctx.fillText(line, M + 66, startY + lineIndex * 45));
      let nextY = startY + contentLines.length * 45 + 12;
      setFont(this.ctx, 23, 400);
      this.ctx.fillStyle = C.softInk;
      reasonLines.forEach((line, lineIndex) => this.ctx.fillText(line, M + 66, nextY + lineIndex * 39));
      nextY += reasonLines.length * 39 + 22;
      this.ctx.strokeStyle = C.line;
      this.ctx.lineWidth = 1.5;
      this.ctx.beginPath();
      this.ctx.moveTo(M + 66, nextY - 10);
      this.ctx.lineTo(W - M, nextY - 10);
      this.ctx.stroke();
      this.y = nextY;
    }
    finish() {
      this.footer();
      return this.pages.map((page) => ({ dataUrl: page.canvas.toDataURL("image/jpeg", 0.91), width: W, height: H }));
    }
  };
  function renderNotesReport(doc, meta = {}) {
    if (!doc || (doc.kind !== "knowledge" && doc.kind !== "custom")) throw new Error("没有可排版的课堂总结。");
    const kindLabel = doc.kind === "custom" ? "信息提取" : "课堂总结";
    const painter = new NotesPainter({ subject: clean(doc.subject, "课堂"), kindLabel });
    const modelText = clean(meta.modelLabel, "未记录");
    const when = formatDate(meta.generatedAt);
    painter.paragraph(kindLabel, { size: 50, lineHeight: 66, weight: 700, gapAfter: 4 });
    painter.paragraph(clean(doc.title, "课堂总结"), { size: 36, lineHeight: 50, weight: 700, color: C.blueDeep, gapAfter: 12 });
    painter.paragraph(`学科：${clean(doc.subject, "待确认")} · 来源：${clean(meta.sourceType, "文本")} · 生成时间：${when} · 模型：${modelText}`, { size: 22, lineHeight: 36, color: C.faint, gapAfter: 18 });
    if (doc.kind === "knowledge") {
      painter.callout("使用说明", "本总结依据你提供的课堂材料整理；AI 例题为原创练习，不是教材题、真题或模拟题。请结合课堂笔记与教材核对。", "info");
      painter.heading("知识点");
      const points = Array.isArray(doc.knowledge_points) ? doc.knowledge_points : [];
      points.forEach((point, index) => {
        painter.ensureSpace(180);
        painter.subheading(`${index + 1}. ${point.name || "未命名知识点"}`);
        painter.paragraph(point.definition, { size: 27, lineHeight: 46, gapAfter: 8 });
        if (Array.isArray(point.key_points) && point.key_points.length) {
          painter.smallLabel("关键要点");
          painter.bullets(point.key_points, { size: 25, lineHeight: 42, gapAfter: 6 });
        }
        if (clean(point.formula)) {
          painter.smallLabel("公式 / 定理");
          painter.formulaBlock(point.formula);
        }
        if (clean(point.conditions)) {
          painter.paragraph(`适用条件：${point.conditions}`, { size: 25, lineHeight: 42, color: C.softInk, gapAfter: 8 });
        }
        if (Array.isArray(point.common_mistakes) && point.common_mistakes.length) {
          painter.smallLabel("常见错误");
          painter.bullets(point.common_mistakes, { size: 24, lineHeight: 40, gapAfter: 8 });
        }
        painter.y += 6;
      });
      painter.heading("AI 生成例题");
      painter.callout("AI 生成例题", "以下例题由 AI 根据上述知识点原创生成，不是教材题、真题或模拟题，仅作巩固练习。", "warn");
      const example = doc.example || {};
      painter.paragraph(clean(example.stem, "—"), { size: 28, lineHeight: 47, gapAfter: 10 });
      if (Array.isArray(example.given) && example.given.length) {
        painter.smallLabel("已知条件");
        painter.bullets(example.given, { size: 25, lineHeight: 42, gapAfter: 6 });
      }
      if (clean(example.target)) {
        painter.paragraph(`求解目标：${example.target}`, { size: 25, lineHeight: 42, color: C.softInk, gapAfter: 8 });
      }
      painter.smallLabel("解题步骤");
      (Array.isArray(example.steps) ? example.steps : []).forEach((step, index) => painter.step(index + 1, step.content, step.reason || "未提供"));
      painter.callout("参考答案", clean(example.answer, "—"), "success");
    } else {
      painter.callout("使用说明", "本报告只依据你提供的课堂文本提取信息；原文没有写明的内容不会补写。", "info");
      if (clean(doc.request)) painter.callout("提取要求", doc.request, "warn");
      if (clean(doc.summary)) painter.paragraph(doc.summary, { size: 28, lineHeight: 47, gapAfter: 14 });
      (Array.isArray(doc.sections) ? doc.sections : []).forEach((section) => {
        painter.ensureSpace(160);
        painter.subheading(clean(section.heading, "—"));
        if (clean(section.content)) painter.paragraph(section.content, { size: 27, lineHeight: 46, gapAfter: 8 });
        if (Array.isArray(section.bullets) && section.bullets.length) {
          painter.bullets(section.bullets, { size: 25, lineHeight: 42, gapAfter: 8 });
        }
        painter.y += 6;
      });
      if (Array.isArray(doc.unavailable) && doc.unavailable.length) {
        painter.smallLabel("原文未提及");
        painter.bullets(doc.unavailable, { size: 25, lineHeight: 42, gapAfter: 8 });
      }
    }
    return painter.finish();
  }
  var NotesPage = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = {
        project: notesLoadProject(),
        settings: loadSettings(),
        catalog: { loading: true, available: false, providers: [], default: null, reason: null },
        busy: "",
        pdfBusy: false,
        toast: null,
        dragOver: false,
        ocrElapsed: 0
      };
      this.imagePayloads = /* @__PURE__ */ new Map();
      this.projectRef = this.state.project;
      this.fileInput = React.createRef();
      this.scrollRef = React.createRef();
      this.textInput = React.createRef();
      this.toastTimer = null;
      this.ocrTimer = null;
      this.refreshModelsAfterProxyChange = () => {
        this.refreshModels();
      };
      this.mounted = false;
    }
    get projectState() {
      return this.projectRef || this.state.project;
    }
    componentDidMount() {
      this.mounted = true;
      window.addEventListener?.(PROXY_KEY_EVENT, this.refreshModelsAfterProxyChange);
      this.refreshModels();
    }
    componentWillUnmount() {
      this.mounted = false;
      window.removeEventListener?.(PROXY_KEY_EVENT, this.refreshModelsAfterProxyChange);
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      if (this.ocrTimer) window.clearInterval(this.ocrTimer);
    }
    startOcrTimer() {
      if (this.ocrTimer) window.clearInterval(this.ocrTimer);
      const started = Date.now();
      this.setState({ ocrElapsed: 0 });
      this.ocrTimer = window.setInterval(() => {
        if (this.mounted) this.setState({ ocrElapsed: Math.floor((Date.now() - started) / 1000) });
      }, 1000);
    }
    stopOcrTimer() {
      if (this.ocrTimer) {
        window.clearInterval(this.ocrTimer);
        this.ocrTimer = null;
      }
      if (this.mounted) this.setState({ ocrElapsed: 0 });
    }
    t(key, fallback) {
      try {
        const value = this.props.t?.(key);
        if (typeof value === "string" && value && value !== key) return value;
      } catch {
      }
      return NOTES_TEXT[key]?.[0] || fallback || key;
    }
    toast(message, tone = "success") {
      if (!this.mounted) return;
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.setState({ toast: { message, tone } });
      this.toastTimer = window.setTimeout(() => {
        if (this.mounted) this.setState({ toast: null });
      }, 5600);
    }
    persist(project, extra = {}) {
      this.projectRef = project;
      try {
        window.localStorage.setItem(NOTES_KEY, JSON.stringify(project));
      } catch {
        this.toast("浏览器本地存储已满，当前内容仍在页面中；请先保存 PDF。", "warn");
      }
      if (this.mounted) this.setState({ project, ...extra });
    }
    async refreshModels() {
      if (this.mounted) this.setState((state) => ({ catalog: { ...state.catalog, loading: true } }));
      try {
        const result = await apiFetch("/models");
        if (!this.mounted) return;
        this.setState({
          catalog: {
            loading: false,
            available: Boolean(result.available),
            providers: Array.isArray(result.providers) ? result.providers : [],
            default: result.default || null,
            reason: result.reason || null
          }
        });
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ catalog: { loading: false, available: false, providers: [], default: null, reason: error.message } });
      }
    }
    modelList() {
      return (this.state.catalog.providers || []).flatMap((provider) => (provider.models || []).map((model) => ({
        provider: provider.id,
        providerName: provider.name || provider.id,
        model: model.id,
        modelName: model.name || model.id
      })));
    }
    currentModel() {
      const list = this.modelList();
      const { settings, catalog } = this.state;
      const chosen = list.find((entry) => entry.provider === settings.provider && entry.model === settings.model);
      if (chosen) return { provider: chosen.provider, model: chosen.model };
      if (catalog.default?.provider && catalog.default?.model) return catalog.default;
      if (list[0]) return { provider: list[0].provider, model: list[0].model };
      if (settings.provider && settings.model) return settings;
      return null;
    }
    modelDisplayName(provider, model) {
      const entry = this.modelList().find((item) => item.provider === provider && item.model === model);
      return entry ? `${entry.providerName} / ${entry.modelName}` : `${provider || "模型"} / ${model || "未知"}`;
    }
    handleModelChange(event) {
      const value = String(event.target.value || "");
      const separator = value.indexOf("::");
      if (separator < 0) return;
      const next = { provider: value.slice(0, separator), model: value.slice(separator + 2) };
      try {
        storeJson(SETTINGS_KEY, next);
      } catch {
      }
      this.setState({ settings: next });
      this.toast(this.t("modelChanged", "后续文本任务将使用：{model}").replace("{model}", this.modelDisplayName(next.provider, next.model)), "info");
    }
    updateField(key, value) {
      // Keep the current view: editing the follow-up request or the source text
      // must not navigate away from the page the user is working on.
      this.persist({ ...this.projectState, [key]: value });
    }
    openFilePicker() {
      if (this.state.busy || this.state.pdfBusy) return;
      this.fileInput.current?.click();
    }
    openEditor() {
      if (this.state.busy || this.state.pdfBusy) return;
      this.goView("input");
      window.setTimeout(() => {
        try { this.textInput.current?.focus(); } catch { /* optional */ }
      }, 80);
    }
    async handleFileInput(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      await this.addFiles(files);
    }
    async handleDrop(event) {
      event.preventDefault();
      if (this.state.busy || this.state.pdfBusy) return;
      await this.addFiles(Array.from(event.dataTransfer?.files || []));
    }
    homeDragOver(event) {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files")) return;
      if (this.state.busy || this.state.pdfBusy) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      if (!this.state.dragOver) this.setState({ dragOver: true });
    }
    homeDragLeave(event) {
      if (event.currentTarget?.contains?.(event.relatedTarget)) return;
      if (this.state.dragOver) this.setState({ dragOver: false });
    }
    async homeDrop(event) {
      event.preventDefault();
      if (this.state.dragOver) this.setState({ dragOver: false });
      await this.handleDrop(event);
    }
    renderDropOverlay(title, hint) {
      return h("div", { className: "sh-drop-overlay" }, h("div", { className: "sh-drop-overlay-card" }, h(Icon, { name: "upload", size: 34 }), h("div", { className: "sh-drop-overlay-title" }, title), h("div", { className: "sh-drop-overlay-hint" }, hint)));
    }
    async addFiles(files) {
      if (!files.length || this.state.busy || this.state.pdfBusy) return;
      const room = NOTES_MAX_IMAGES - this.projectState.images.length;
      if (room <= 0) {
        this.toast("最多上传 8 张照片，请先移除一张。", "warn");
        return;
      }
      const batch = files.slice(0, room);
      if (files.length > room) this.toast(`最多保留 ${NOTES_MAX_IMAGES} 张照片，已只处理前 ${room} 张。`, "warn");
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("modelHint", "文本任务使用同一个 DSH 模型；请在 DSH 中配置模型。"), "error");
        return;
      }
      this.setState({ busy: "ocr" });
      this.startOcrTimer();
      this.persist({ ...this.projectState, view: "input" });
      for (const file of batch) {
        const id = uid("nimg");
        const name = file.name || `照片-${this.projectState.images.length + 1}`;
        let project = this.projectState;
        project = { ...project, images: [...project.images, { id, name, size: file.size, thumb: "", ocr: { status: "running", language: "" } }] };
        this.persist(project);
        try {
          const prepared = await prepareImageFile(file);
          this.imagePayloads.set(id, prepared.dataUrl);
          project = this.projectState;
          project = { ...project, images: project.images.map((image) => image.id === id ? { ...image, thumb: prepared.thumb, width: prepared.width, height: prepared.height } : image) };
          this.persist(project);
          const result = await apiFetch("/ocr", { method: "POST", body: { name, dataUrl: prepared.dataUrl, provider: model.provider, model: model.model, mode: "notes" } });
          project = this.projectState;
          const recognized = String(result.text || "").trim();
          let sourceText = project.sourceText || "";
          if (recognized) {
            sourceText += `${sourceText.trim() ? "\n\n" : ""}【${name}】\n${recognized}`;
            if (sourceText.length > 60000) {
              sourceText = sourceText.slice(0, 60000);
              this.toast("识别文字较多，已截断到 60000 字；请删减到 20000 字以内再生成。", "warn");
            }
          }
          project = {
            ...project,
            sourceText,
            images: project.images.map((image) => image.id === id ? { ...image, ocr: { status: "done", language: result.language || "", warnings: Array.isArray(result.warnings) ? result.warnings : [], text: result.text || "" } } : image)
          };
          this.persist(project);
          if (!recognized) this.toast(this.t("emptyToast", "“{name}”没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴课堂文字。").replace("{name}", name), "warn");
        } catch (error) {
          this.imagePayloads.delete(id);
          project = this.projectState;
          project = { ...project, images: project.images.map((image) => image.id === id ? { ...image, ocr: { status: "error", language: "", error: error.message } } : image) };
          this.persist(project);
          this.toast(`“${name}”识别失败：${error.message}`, "error");
        }
      }
      this.stopOcrTimer();
      if (this.mounted) this.setState({ busy: "" });
    }
    async retryOcr(id) {
      if (this.state.busy || this.state.pdfBusy) return;
      const payload = this.imagePayloads.get(id);
      const image = this.projectState.images.find((item) => item.id === id);
      if (!payload || !image) {
        this.toast("照片数据已失效，请移除后重新上传。", "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("modelHint", "文本任务使用同一个 DSH 模型；请在 DSH 中配置模型。"), "error");
        return;
      }
      this.setState({ busy: "ocr" });
      this.startOcrTimer();
      let project = this.projectState;
      project = { ...project, images: project.images.map((item) => item.id === id ? { ...item, ocr: { status: "running", language: "" } } : item) };
      this.persist(project);
      try {
        const result = await apiFetch("/ocr", { method: "POST", body: { name: image.name, dataUrl: payload, provider: model.provider, model: model.model, mode: "notes" } });
        project = this.projectState;
        const recognized = String(result.text || "").trim();
        let sourceText = project.sourceText || "";
        if (recognized) {
          sourceText += `${sourceText.trim() ? "\n\n" : ""}【${image.name}】\n${recognized}`;
          if (sourceText.length > 60000) {
            sourceText = sourceText.slice(0, 60000);
            this.toast("识别文字较多，已截断到 60000 字；请删减到 20000 字以内再生成。", "warn");
          }
        }
        project = { ...project, sourceText, images: project.images.map((item) => item.id === id ? { ...item, ocr: { status: "done", language: result.language || "", warnings: Array.isArray(result.warnings) ? result.warnings : [], text: result.text || "" } } : item) };
        this.persist(project);
        if (!recognized) this.toast(this.t("emptyToast", "“{name}”没有识别到文字。请换一张清晰、正向、裁剪到题目的照片，或直接粘贴课堂文字。").replace("{name}", image.name), "warn");
      } catch (error) {
        project = this.projectState;
        project = { ...project, images: project.images.map((item) => item.id === id ? { ...item, ocr: { status: "error", language: "", error: error.message } } : item) };
        this.persist(project);
        this.toast(`“${image.name}”识别失败：${error.message}`, "error");
      } finally {
        this.stopOcrTimer();
        if (this.mounted) this.setState({ busy: "" });
      }
    }
    removeImage(id) {
      if (this.state.busy || this.state.pdfBusy) return;
      this.imagePayloads.delete(id);
      this.persist({ ...this.projectState, images: this.projectState.images.filter((image) => image.id !== id) });
    }
    resetProject() {
      const project = this.projectState;
      const hasContent = project.images.length > 0 || String(project.sourceText || "").trim() !== "" || Boolean(project.document);
      if (!hasContent) return;
      if (!window.confirm(this.t("restartConfirm", "确定清空当前课堂总结的材料、原文和报告吗？已导出的 PDF 不会被删除。"))) return;
      this.imagePayloads.clear();
      this.persist(notesFreshProject(), { toast: null });
    }
    goView(view) {
      if (this.state.busy || this.state.pdfBusy) return;
      if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      this.persist({ ...this.projectState, view });
    }
    async handleGenerate() {
      if (this.state.busy || this.state.pdfBusy) return;
      const project = this.projectState;
      const sourceText = String(project.sourceText || "").trim();
      if (sourceText.length < 2) {
        this.toast(this.t("needText", "请先上传照片识别或粘贴课堂文字。"), "warn");
        return;
      }
      if (sourceText.length > NOTES_MAX_CHARS) {
        this.toast(this.t("tooLong", "内容超过 {max} 字，请精简后再试。").replace("{max}", String(NOTES_MAX_CHARS)), "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("noModel", "未发现可用模型，请先在 DSH 中配置模型。"), "warn");
        return;
      }
      this.setState({ busy: "generate" });
      try {
        const result = await apiFetch("/notes/summarize", { method: "POST", body: { sourceText, sourceType: project.sourceType, subject: project.subject, provider: model.provider, model: model.model } });
        const doc = result.document;
        const next = {
          ...this.projectState,
          document: doc,
          meta: result.meta || null,
          classification: doc.kind === "not_knowledge" ? { reason: doc.classification_reason || "", subject: doc.subject || "待确认" } : null,
          request: "",
          exportInfo: null,
          view: doc.kind === "knowledge" ? "result" : "ask",
          updatedAt: nowIso()
        };
        this.persist(next, { busy: "" });
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "" });
        this.toast(this.t("generateFailed", "生成失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleExtract() {
      if (this.state.busy || this.state.pdfBusy) return;
      const project = this.projectState;
      const request = String(project.request || "").trim();
      if (!request) {
        this.toast(this.t("ask.needRequest", "请先填写你想提取的信息。"), "warn");
        return;
      }
      const sourceText = String(project.sourceText || "").trim();
      if (sourceText.length < 2) {
        this.toast(this.t("needText", "请先上传照片识别或粘贴课堂文字。"), "warn");
        return;
      }
      if (sourceText.length > NOTES_MAX_CHARS) {
        this.toast(this.t("tooLong", "内容超过 {max} 字，请精简后再试。").replace("{max}", String(NOTES_MAX_CHARS)), "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("noModel", "未发现可用模型，请先在 DSH 中配置模型。"), "warn");
        return;
      }
      this.setState({ busy: "extract" });
      try {
        const result = await apiFetch("/notes/extract", { method: "POST", body: { sourceText, sourceType: project.sourceType, subject: project.subject, request, provider: model.provider, model: model.model } });
        const next = { ...this.projectState, document: result.document, meta: result.meta || null, exportInfo: null, view: "extracted", updatedAt: nowIso() };
        this.persist(next, { busy: "" });
        this.toast(this.t("extract.done", "提取完成，可保存为 PDF。"), "success");
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "" });
        this.toast(this.t("extract.failed", "提取失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleExportPdf() {
      if (this.state.busy || this.state.pdfBusy) return;
      const project = this.projectState;
      const doc = project.document;
      if (!doc || (doc.kind !== "knowledge" && doc.kind !== "custom")) {
        this.toast(this.t("result.notYet", "报告尚未生成。"), "warn");
        return;
      }
      this.setState({ pdfBusy: true });
      this.toast(this.t("result.exporting", "正在排版 PDF…"), "info");
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 50));
        const meta = project.meta || {};
        const pages = renderNotesReport(doc, {
          modelLabel: meta.provider ? this.modelDisplayName(meta.provider, meta.model) : "未记录",
          generatedAt: meta.generatedAt || project.updatedAt,
          sourceType: project.sourceType,
          version: NOTES_VERSION
        });
        const fileSubject = doc.subject && doc.subject !== "待确认" ? doc.subject : doc.kind === "custom" ? "课堂信息" : "课堂总结";
        const result = await apiFetch("/notes/export", { method: "POST", body: { pages, title: `${fileSubject} · ${doc.title || "课堂总结"}`, subject: fileSubject, mode: doc.kind === "custom" ? "custom" : "knowledge" } });
        const next = { ...this.projectState, exportInfo: result.export };
        this.persist(next, { pdfBusy: false });
        this.toast(`${this.t("result.exported", "PDF 已保存")}（${result.export.pages} 页）：${result.export.path}`, "success");
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ pdfBusy: false });
        this.toast(this.t("exportFailed", "导出失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleRevealExport() {
      const info = this.projectState.exportInfo;
      if (!info) return;
      try {
        await apiFetch("/export/reveal", { method: "POST", body: { id: info.id } });
        this.toast("已在文件资源管理器中选中 PDF。", "success");
      } catch (error) {
        this.toast(`无法打开文件夹：${error.message}`, "error");
      }
    }
    async handleDownloadExport() {
      const info = this.projectState.exportInfo;
      if (!info) return;
      try {
        const response = await window.fetch(`${API}/export/${info.id}/file`, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        downloadBlob(await response.blob(), info.name);
      } catch (error) {
        this.toast(`下载失败：${error.message}`, "error");
      }
    }
    renderHeader() {
      const model = this.currentModel();
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      const available = this.modelList();
      const options = [...available];
      if (model && !options.some((entry) => entry.provider === model.provider && entry.model === model.model)) {
        options.unshift({ provider: model.provider, providerName: model.provider || "当前模型", model: model.model, modelName: model.model });
      }
      const selectedValue = model ? `${model.provider}::${model.model}` : "";
      const project = this.projectState;
      const hasContent = project.images.length > 0 || String(project.sourceText || "").trim() !== "" || Boolean(project.document);
      return h("header", { className: "sh-topbar" },
        h("div", { className: "sh-brand" },
          h("span", { className: "sh-brand-mark" }, h(NotesSidebarIcon, { size: 21 })),
          h("div", { className: "sh-brand-text" },
            h("div", { className: "sh-title-row" }, h("span", { className: "sh-title" }, this.t("title", "课堂总结")), h("span", { className: "sh-version" }, this.t("badge", "板书 · PPT · 文本"))),
            h("div", { className: "sh-topbar-sub" }, this.t("subtitle", "把板书、PPT 与文本整理成可复习的知识点与 PDF"))
          )
        ),
        this.props.moduleTabs ? this.props.moduleTabs() : null,
        this.props.proxyKeyControl ? this.props.proxyKeyControl() : null,
        h("div", { className: "sh-topbar-actions" },
          h("div", { className: "sh-model-picker" },
            h("span", { className: "sh-model-label" }, this.t("model", "模型")),
            h("select", {
              className: "sh-select",
              "aria-label": this.t("model", "模型"),
              value: selectedValue,
              onChange: (event) => this.handleModelChange(event),
              disabled: busy || this.state.catalog.loading || options.length === 0,
              title: this.state.catalog.reason || this.t("modelHint", "文本任务使用同一个 DSH 模型；请在 DSH 中配置模型。")
            },
              options.length === 0 ? h("option", { value: "" }, this.t("noModel", "未发现可用模型")) : null,
              options.map((entry) => h("option", { key: `${entry.provider}::${entry.model}`, value: `${entry.provider}::${entry.model}` }, `${entry.providerName} / ${entry.modelName}`))
            )
          ),
          h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.resetProject(), disabled: !hasContent || busy, title: this.t("restart", "重新开始") },
            h(Icon, { name: "refresh", size: 15 }),
            h("span", null, this.t("restart", "重新开始"))
          )
        )
      );
    }
    renderSavedBox() {
      const info = this.projectState.exportInfo;
      if (!info) return null;
      return h("div", { className: "sh-saved-box" },
        h("div", null,
          h("div", { className: "sh-saved-title" }, h(Icon, { name: "check", size: 15 }), this.t("result.exported", "PDF 已保存"), " · ", this.t("result.exportPages", "共 {n} 页").replace("{n}", String(info.pages || 0))),
          h("div", { className: "sh-saved-path" }, this.t("result.exportDir", "保存位置：{path}").replace("{path}", info.path || ""))
        ),
        h("div", { className: "sh-head-actions" },
          h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleRevealExport() }, h(Icon, { name: "folder", size: 14 }), this.t("result.openFolder", "打开所在文件夹")),
          h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleDownloadExport() }, h(Icon, { name: "download", size: 14 }), this.t("result.downloadPdf", "下载 PDF"))
        )
      );
    }
    renderHome() {
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      return h("div", { className: "sh-hero-wrap sh-minimal-home" },
        h("div", { className: "sh-minimal-copy" },
          h("h1", null, this.t("hero.title", "把一节课，整理成一页能复习的总结。")),
          h("p", null, this.t("hero.body", "上传板书或 PPT 照片，或直接粘贴课堂文字。知识类内容会整理成知识点和一道 AI 例题；不属于知识类的内容，会先询问你想提取什么信息。")),
          h("div", { className: "sh-hero-actions" },
            h("button", { type: "button", className: "sh-btn primary", disabled: busy, onClick: () => this.openFilePicker() }, h(Icon, { name: "upload", size: 16 }), this.t("hero.cta.photo", "上传板书 / PPT 照片")),
            h("button", { type: "button", className: "sh-btn", disabled: busy, onClick: () => this.openEditor() }, h(Icon, { name: "file", size: 15 }), this.t("hero.cta.text", "直接粘贴课堂文字"))
          ),
          h("p", { className: "sh-hint sh-minimal-hint" }, this.t("hero.dragHint", "也可以直接把照片拖到页面任意位置"))
        )
      );
    }
    renderInput() {
      const project = this.projectState;
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      const ocrBusy = this.state.busy === "ocr";
      const count = String(project.sourceText || "").length;
      const over = count > NOTES_MAX_CHARS;
      const hasContent = project.images.length > 0 || count > 0 || Boolean(project.document);
      return h("div", { className: "sh-content" },
        h("div", { className: "sh-page-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("input.eyebrow", "STEP 02 · 编辑材料")),
            h("h1", null, this.t("input.title", "整理课堂材料")),
            h("p", null, this.t("input.body", "上传板书或 PPT 照片，或直接粘贴课堂文字。识别结果会写入文本框，核对和修改后再生成总结。"))
          ),
          h("div", { className: "sh-head-actions" },
            h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.goView("home"), disabled: busy, title: this.t("input.home", "返回首页") },
              h(Icon, { name: "arrowLeft", size: 15 }),
              this.t("input.home", "返回首页")
            ),
            h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.resetProject(), disabled: !hasContent || busy },
              h(Icon, { name: "refresh", size: 15 }),
              this.t("restart", "重新开始")
            )
          )
        ),
        h("div", { className: "shn-grid" },
          h("div", { className: "sh-stack" },
            h("div", { className: "sh-card" },
              h("div", { className: "sh-card-head" },
                h("div", { className: "sh-card-title" }, h(Icon, { name: "clipboard", size: 16 }), this.t("typeTitle", "材料类型与学科"))
              ),
              h("div", { className: "sh-grid-2" },
                h("div", { className: "sh-field" },
                  h("label", { htmlFor: "shn-source-type" }, this.t("sourceType", "材料来源")),
                  h("select", { id: "shn-source-type", className: "sh-select", value: project.sourceType, disabled: busy, onChange: (event) => this.updateField("sourceType", event.target.value) },
                    NOTES_SOURCE_TYPES.map((value) => h("option", { key: value, value }, this.t(`sourceType.${value}`, value)))
                  )
                ),
                h("div", { className: "sh-field" },
                  h("label", { htmlFor: "shn-subject" }, this.t("subject", "学科（可选）")),
                  h("input", { id: "shn-subject", className: "sh-input", list: "shn-subject-list", value: project.subject === "待确认" ? "" : project.subject, placeholder: this.t("subjectPlaceholder", "留空则自动判断"), disabled: busy, onChange: (event) => this.updateField("subject", event.target.value.trim() || "待确认") }),
                  h("datalist", { id: "shn-subject-list" }, SUBJECT_OPTIONS.filter((item) => item !== "待确认").map((item) => h("option", { key: item, value: item })))
                )
              )
            ),
            h("div", { className: "sh-card" },
              h("div", { className: "sh-card-head" },
                h("div", { className: "sh-card-title" }, h(Icon, { name: "image", size: 16 }), this.t("photos", "照片（板书 / PPT）")),
                h(Badge, null, `${project.images.length} / ${NOTES_MAX_IMAGES}`)
              ),
              h("button", {
                type: "button",
                className: `sh-dropzone${busy ? " disabled" : ""}`,
                onClick: () => this.openFilePicker(),
                onDragOver: (event) => event.preventDefault(),
                onDrop: (event) => this.handleDrop(event),
                disabled: busy
              },
                h("span", { className: "sh-drop-icon" }, ocrBusy ? h(Icon, { name: "refresh", size: 18, className: "sh-spin" }) : h(Icon, { name: "upload", size: 18 })),
                h("span", null,
                  h("span", { className: "sh-drop-title" }, ocrBusy ? this.t("recognizing", "识别中…") + (this.state.ocrElapsed ? " " + this.state.ocrElapsed + "s" : "") : this.t("dropTitle", "点击或拖入板书 / PPT 照片")),
                  h("span", { className: "sh-drop-hint" }, this.t("dropHint", "PNG / JPG / WebP · 最多 8 张 · 模型识别，可编辑"))
                )
              ),
              project.images.length
                ? h("div", { className: "sh-photo-list" }, project.images.map((image, index) => h("div", { className: "sh-photo", key: image.id },
                    image.thumb ? h("img", { src: image.thumb, alt: image.name || "照片" }) : h("span", { className: "sh-photo-placeholder" }, h(Icon, { name: "image", size: 18 })),
                    h("div", { style: { minWidth: 0 } },
                      h("div", { className: "sh-photo-name", title: image.name }, image.name || `照片 ${index + 1}`),
                      h("div", { className: "sh-photo-meta" },
                        image.ocr?.status === "running"
                          ? h("span", { className: "sh-status running" }, h(Icon, { name: "refresh", size: 11, className: "sh-spin" }), this.t("recognizing", "识别中…") + (this.state.ocrElapsed ? " " + this.state.ocrElapsed + "s" : ""))
                          : image.ocr?.status === "done"
                            ? (String(image.ocr?.text || "").trim()
                              ? h("span", { className: "sh-status ready" }, h(Icon, { name: "check", size: 11 }), `${this.t("recognized", "已识别")}${image.ocr.language ? ` · ${image.ocr.language}` : ""}`)
                              : h("span", { className: "sh-status failed" }, h(Icon, { name: "alert", size: 11 }), this.t("emptyText", "未识别到文字")))
                            : h("span", { className: "sh-status failed" }, h(Icon, { name: "alert", size: 11 }), `${this.t("ocrFailed", "识别失败")}${image.ocr?.error ? `：${image.ocr.error}` : ""}`),
                        image.ocr?.warnings?.length ? h("span", { className: "sh-status", title: image.ocr.warnings.join("\n") }, h(Icon, { name: "alert", size: 11 }), String(image.ocr.warnings[0] || "").slice(0, 42)) : null
                      )
                    ),
                    h("div", { className: "sh-photo-actions" },
                      image.ocr?.status === "error"
                        ? h("button", { type: "button", className: "sh-btn small ghost", title: this.t("retryOcr", "重新识别"), disabled: busy, onClick: () => this.retryOcr(image.id) }, h(Icon, { name: "refresh", size: 13 }))
                        : null,
                      h("button", { type: "button", className: "sh-btn small ghost", title: this.t("removePhoto", "移除照片"), disabled: busy, onClick: () => this.removeImage(image.id) }, h(Icon, { name: "x", size: 13 }))
                    )
                  )))
                : h("div", { className: "sh-empty" }, h("strong", null, this.t("noPhotos", "还没有照片")), this.t("noPhotosHint", "也可以直接在右侧粘贴课堂文字。"))
            )
          ),
          h("div", { className: "sh-card" },
            h("div", { className: "sh-card-head" },
              h("div", { className: "sh-card-title" }, h(Icon, { name: "file", size: 16 }), this.t("textLabel", "课堂文字（可编辑）")),
              h("span", { className: "shn-count", style: over ? { color: "var(--dsw-alias-state-error-primary)" } : undefined }, `${count} / ${NOTES_MAX_CHARS}`)
            ),
            h("textarea", {
              className: "sh-textarea",
              ref: this.textInput,
              style: { minHeight: 400 },
              value: project.sourceText || "",
              placeholder: this.t("textPlaceholder", "在这里粘贴课堂文字、PPT 内容或老师讲的重点；也可以先上传照片由模型识别。识别得到的错字、符号和公式请逐项核对。"),
              "aria-label": this.t("textLabel", "课堂文字（可编辑）"),
              disabled: busy,
              onChange: (event) => this.updateField("sourceText", event.target.value)
            }),
            h("div", { className: "sh-privacy-note" }, h(Icon, { name: "shield", size: 15 }), h("span", null, this.t("privacy", "照片会发送给所选模型服务用于识别文字；文本发送前会自动移除姓名、学号等标记。模型识别可能有误，请核对后再生成。"))),
            h("div", { className: "sh-actionbar" },
              h("span", { className: "sh-muted", style: { fontSize: 12 } }, this.t("hint", "生成时自动整理内容并检查准确性；AI 内容仅供参考。")),
              h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleGenerate(), disabled: busy || count < 2 || over || !this.currentModel() },
                this.state.busy === "generate" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "sparkles", size: 15 }),
                this.state.busy === "generate" ? this.t("generating", "正在整理课堂内容…") : this.t("generate", "生成总结")
              )
            )
          )
        )
      );
    }
    renderKnowledgeReport() {
      const project = this.projectState;
      const doc = project.document || {};
      const meta = project.meta || {};
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      const points = Array.isArray(doc.knowledge_points) ? doc.knowledge_points : [];
      const example = doc.example || {};
      const exportButton = (labelClass) => h("button", { type: "button", className: `sh-btn primary${labelClass || ""}`, onClick: () => this.handleExportPdf(), disabled: busy },
        this.state.pdfBusy ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "download", size: 15 }),
        this.state.pdfBusy ? this.t("result.exporting", "正在排版 PDF…") : this.t("result.export", "保存 PDF")
      );
      return h("div", { className: "sh-report" },
        h("div", { className: "sh-report-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("result.eyebrow", "课堂总结 · 已整理")),
            h("h1", null, doc.title || this.t("result.title", "课堂总结")),
            h("p", null, [clean(doc.subject, "待确认"), this.t(`sourceType.${project.sourceType}`, project.sourceType), `${points.length} ${this.t("result.knowledgePoints", "个知识点")}`, meta.provider ? `${meta.provider} / ${meta.model}` : "未记录", formatTime(meta.generatedAt || project.updatedAt)].join(" · "))
          ),
          h("div", { className: "sh-report-actions" },
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("input"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("result.backToEdit", "返回修改材料")),
            exportButton("")
          )
        ),
        this.renderSavedBox(),
        h("div", { className: "sh-stack" },
          h("section", { className: "sh-section" },
            h("div", { className: "sh-section-head" },
              h("span", { className: "sh-section-icon" }, h(Icon, { name: "book", size: 16 })),
              h("span", { className: "sh-section-title" }, this.t("result.knowledgePointsTitle", "知识点")),
              h("span", { className: "sh-section-badge" }, h(Badge, { tone: "brand" }, points.length))
            ),
            points.map((point, index) => h("div", { className: "sh-kp", key: index },
              h("div", { className: "sh-kp-head" }, h("span", { className: "sh-kp-name" }, `${index + 1}. ${point.name || this.t("result.unnamed", "未命名知识点")}`)),
              point.definition ? h("p", { className: "sh-text" }, md(point.definition)) : null,
              Array.isArray(point.key_points) && point.key_points.length ? h("div", null,
                h("div", { className: "sh-sub-label" }, h(Icon, { name: "list", size: 13 }), this.t("result.keyPoints", "关键要点")),
                h("ul", { className: "sh-list" }, point.key_points.map((item, i) => h("li", { key: i }, md(item))))
              ) : null,
              point.formula ? h("div", null,
                h("div", { className: "sh-sub-label" }, h(Icon, { name: "formula", size: 13 }), this.t("result.formula", "公式 / 定理")),
                h("div", { className: "sh-formula" }, md(point.formula))
              ) : null,
              point.conditions ? h("div", null,
                h("div", { className: "sh-sub-label" }, this.t("result.conditions", "适用条件")),
                h("p", { className: "sh-text" }, md(point.conditions))
              ) : null,
              Array.isArray(point.common_mistakes) && point.common_mistakes.length ? h("div", null,
                h("div", { className: "sh-sub-label" }, h(Icon, { name: "alert", size: 13 }), this.t("result.mistakes", "常见错误")),
                h("ul", { className: "sh-list" }, point.common_mistakes.map((item, i) => h("li", { key: i }, md(item))))
              ) : null
            ))
          ),
          h("section", { className: "sh-section" },
            h("div", { className: "sh-section-head" },
              h("span", { className: "sh-section-icon" }, h(Icon, { name: "sparkles", size: 16 })),
              h("span", { className: "sh-section-title" }, this.t("result.example", "例题")),
              h("span", { className: "sh-section-badge" }, h(Badge, { tone: "warn" }, this.t("result.aiBadge", "AI 生成例题")))
            ),
            h("div", { className: "sh-example-note" }, h(Icon, { name: "alert", size: 15 }), h("span", null, this.t("result.exampleNote", "这道例题由 AI 根据上面的知识点原创生成，不是教材题、真题或模拟题，仅作巩固练习。"))),
            h("p", { className: "sh-text lead" }, md(example.stem)),
            Array.isArray(example.given) && example.given.length ? h("div", null,
              h("div", { className: "sh-sub-label" }, this.t("result.given", "已知条件")),
              h("ul", { className: "sh-list" }, example.given.map((item, i) => h("li", { key: i }, md(item))))
            ) : null,
            example.target ? h("div", null,
              h("div", { className: "sh-sub-label" }, this.t("result.target", "求解目标")),
              h("p", { className: "sh-text" }, md(example.target))
            ) : null,
            h("div", { className: "sh-sub-label" }, this.t("result.steps", "解题步骤")),
            (Array.isArray(example.steps) ? example.steps : []).map((step, index) => h("div", { className: "sh-sol-step", key: index },
              h("span", { className: "sh-sol-num" }, index + 1),
              h("div", null,
                h("div", { className: "sh-sol-content" }, md(step.content)),
                step.reason ? h("div", { className: "sh-sol-reason" }, `${this.t("result.basis", "依据")}：${md(step.reason)}`) : null
              )
            )),
            h("div", { className: "sh-answer" }, `${this.t("result.answer", "参考答案")}：${md(example.answer)}`)
          )
        ),
        h("div", { className: "sh-report-footer" },
          h("div", { className: "sh-footer-row" },
            exportButton(""),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("input"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("result.backToEdit", "返回修改材料"))
          ),
          h("div", { style: { marginTop: 12 } }, this.t("result.disclaimer", "AI 内容仅供学习参考，请结合课堂笔记和教材核对。")),
          h("div", null, this.t("result.version", "课堂总结 · 学习助手 v{version}").replace("{version}", NOTES_VERSION), " · DSH")
        )
      );
    }
    renderAsk() {
      const project = this.projectState;
      const doc = project.document || {};
      const reason = project.classification?.reason || doc.classification_reason || "";
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      return h("div", { className: "sh-content" },
        h("div", { className: "sh-page-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("ask.eyebrow", "内容判断")),
            h("h1", null, this.t("ask.title", "这段内容不属于知识类")),
            h("p", null, this.t("ask.intro", "“板书知识点”只整理概念、定义、公式、方法等知识类内容。通知、作业要求、日程等请改用独立的“文本信息提取”模块，先确认原文，再按字段契约定向提取。"))
          )
        ),
        h("div", { className: "sh-card" },
          reason ? h("div", { className: "sh-example-note" }, h(Icon, { name: "info", size: 15 }), h("span", null, this.t("ask.reason", "判断依据：{reason}").replace("{reason}", reason))) : null,
          h("div", { className: "sh-hint" }, "本次没有生成知识点、例题或 PDF；这段材料不会被自动送去提取，也不会覆盖“文本信息提取”中的项目。"),
          h("div", { className: "sh-actionbar" },
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("input"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("ask.back", "返回修改原文")),
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.props.onOpenExtract?.(), disabled: busy || !this.props.onOpenExtract },
              h(Icon, { name: "file", size: 15 }),
              this.t("ask.submit", "前往文本信息提取")
            )
          )
        )
      );
    }
    renderExtracted() {
      const project = this.projectState;
      const doc = project.document || {};
      const meta = project.meta || {};
      const busy = Boolean(this.state.busy) || this.state.pdfBusy;
      const sections = Array.isArray(doc.sections) ? doc.sections : [];
      const unavailable = Array.isArray(doc.unavailable) ? doc.unavailable : [];
      const exportButton = () => h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportPdf(), disabled: busy },
        this.state.pdfBusy ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "download", size: 15 }),
        this.state.pdfBusy ? this.t("result.exporting", "正在排版 PDF…") : this.t("result.export", "保存 PDF")
      );
      return h("div", { className: "sh-report" },
        h("div", { className: "sh-report-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("extract.eyebrow", "信息提取结果")),
            h("h1", null, doc.title || this.t("extract.title", "信息提取")),
            h("p", null, [clean(doc.subject, "待确认"), formatTime(meta.generatedAt || project.updatedAt), meta.provider ? `${meta.provider} / ${meta.model}` : "未记录"].join(" · "))
          ),
          h("div", { className: "sh-report-actions" },
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("ask"), disabled: busy }, h(Icon, { name: "refresh", size: 15 }), this.t("extract.askAgain", "换个要求重新提取")),
            exportButton()
          )
        ),
        this.renderSavedBox(),
        doc.request ? h("div", { className: "sh-example-note" }, h(Icon, { name: "info", size: 15 }), h("span", null, this.t("extract.request", "你的要求：{request}").replace("{request}", doc.request))) : null,
        doc.summary ? h("div", { className: "sh-card", style: { marginBottom: 12 } }, h("p", { className: "sh-text lead", style: { margin: 0 } }, md(doc.summary))) : null,
        h("div", { className: "sh-stack" },
          sections.map((section, index) => h("section", { className: "sh-section", key: index },
            h("div", { className: "sh-section-head" }, h("span", { className: "sh-section-icon" }, h(Icon, { name: "list", size: 16 })), h("span", { className: "sh-section-title" }, md(section.heading))),
            section.content ? h("p", { className: "sh-text" }, md(section.content)) : null,
            Array.isArray(section.bullets) && section.bullets.length ? h("ul", { className: "sh-list" }, section.bullets.map((item, i) => h("li", { key: i }, md(item)))) : null
          )),
          unavailable.length ? h("section", { className: "sh-section" },
            h("div", { className: "sh-section-head" }, h("span", { className: "sh-section-icon" }, h(Icon, { name: "alert", size: 16 })), h("span", { className: "sh-section-title" }, this.t("extract.unavailable", "原文未提及"))),
            h("ul", { className: "sh-list" }, unavailable.map((item, i) => h("li", { key: i }, md(item))))
          ) : null
        ),
        h("div", { className: "sh-report-footer" },
          h("div", { className: "sh-footer-row" },
            exportButton(),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("ask"), disabled: busy }, h(Icon, { name: "refresh", size: 15 }), this.t("extract.askAgain", "换个要求重新提取")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("input"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("result.backToEdit", "返回修改材料"))
          ),
          h("div", { style: { marginTop: 12 } }, this.t("extract.disclaimer", "以上内容均来自你提供的文本；原文未提及的信息不会补写。")),
          h("div", null, this.t("result.version", "课堂总结 · 学习助手 v{version}").replace("{version}", NOTES_VERSION), " · DSH")
        )
      );
    }
    render() {
      const project = this.projectState;
      let body;
      if (project.view === "home") body = this.renderHome();
      else if (project.view === "result" && project.document?.kind === "knowledge") body = this.renderKnowledgeReport();
      else if (project.view === "ask") body = this.renderAsk();
      else if (project.view === "extracted" && project.document?.kind === "custom") body = this.renderExtracted();
      else body = this.renderInput();
      const toastTone = this.state.toast?.tone || "info";
      const homeDrop = project.view === "home";
      return h("div", {
        className: "sh-page",
        ...(homeDrop ? {
          onDragOver: (event) => this.homeDragOver(event),
          onDragLeave: (event) => this.homeDragLeave(event),
          onDrop: (event) => this.homeDrop(event)
        } : {})
      },
        h("style", null, CSS + NOTES_CSS),
        this.renderHeader(),
        h("input", {
          ref: this.fileInput,
          className: "sh-hidden",
          type: "file",
          accept: "image/png,image/jpeg,image/webp",
          multiple: true,
          tabIndex: -1,
          onChange: (event) => this.handleFileInput(event)
        }),
        h("div", { className: "sh-main-scroll", ref: this.scrollRef }, body),
        this.state.toast ? h("div", { className: `sh-toast ${toastTone}`, role: "status", "aria-live": "polite" },
          h(Icon, { name: toastTone === "error" || toastTone === "warn" ? "alert" : toastTone === "success" ? "check" : "info", size: 16 }),
          h("span", null, this.state.toast.message)
        ) : null,
        homeDrop && this.state.dragOver ? this.renderDropOverlay(
          this.t("drop.title", "松开以添加板书 / PPT 照片"),
          this.t("drop.hint", "支持 PNG / JPG / WebP，最多 8 张")
        ) : null
      );
    }
  };
  function NotesRoot(props) {
    return h(NotesErrorBoundary, null, h(NotesPage, { ...props }));
  }
  // ---- Text information extraction: independent first-class module --------
  var EXTRACT_NS = "studyExtract";
  var EXTRACT_KEY = "dsh.study-helper.extract.v1";
  var EXTRACT_VERSION = "1.0.0";
  var EXTRACT_TEXT_DEFAULT_DOC_TYPE = "J";
  var EXTRACT_TEXT_DEFAULT_TARGET = "提取论文的研究问题、理论框架、方法、数据样本、核心发现、结论局限与可引用原句";
  // Bootstrap only, so a saved project renders before the server table loads.
  // The server mapping (server/extract-doctypes.js) is authoritative.
  var EXTRACT_TEXT_FALLBACK_DOC_TYPES = [
    { code: "J", label: "期刊论文(J)", defaultTarget: EXTRACT_TEXT_DEFAULT_TARGET, fieldSchema: "", fields: [] },
    { code: "G", label: "通用文本/自定义", defaultTarget: "", fieldSchema: "", fields: [] }
  ];
  var EXTRACT_FALLBACK_TEMPLATES = [
    {
      id: "paper_brief", label: "论文粗加工卡片", description: "从论文中定向抽取标题、研究问题、方法、数据、主要发现与局限，适合先做人工核对。",
      goal: "从论文中定向抽取研究设计、数据与主要结论，供人工核对。", granularity: "document", output_format: "records",
      fields: [
        { id: "paper_title", label: "论文标题", type: "text", required: true, description: "论文标题原文。", unit: "" },
        { id: "authors", label: "作者", type: "list", required: false, description: "作者姓名列表；只写原文署名。", unit: "" },
        { id: "publication_date", label: "发表日期", type: "date", required: false, description: "原文写明的发表日期；只有年份时写年份，不要推测月日。", unit: "" },
        { id: "research_question", label: "研究问题", type: "text", required: true, description: "论文直接陈述的研究问题或目标。", unit: "" },
        { id: "research_method", label: "研究方法", type: "text", required: true, description: "研究设计或方法名称及必要说明。", unit: "" },
        { id: "data_or_sample", label: "数据或样本", type: "text", required: true, description: "数据来源、样本量、研究对象和时间范围。", unit: "" },
        { id: "main_findings", label: "主要发现", type: "list", required: true, description: "原文明确陈述的主要结果或结论，逐条列出。", unit: "" },
        { id: "limitations", label: "研究局限", type: "list", required: false, description: "作者明确承认的局限；原文没有则视为未提及。", unit: "" }
      ]
    },
    {
      id: "report_brief", label: "研报要点粗加工", description: "抽取研报的来源、研究对象、核心观点、关键数据与风险提示，不做投资建议或推断。",
      goal: "从研报中定向抽取来源、核心观点、关键数据与风险提示，供人工核对。", granularity: "document", output_format: "records",
      fields: [
        { id: "report_title", label: "报告标题", type: "text", required: true, description: "研报标题原文。", unit: "" },
        { id: "publisher", label: "发布机构", type: "text", required: true, description: "署名机构或作者团队。", unit: "" },
        { id: "publish_date", label: "发布日期", type: "date", required: true, description: "原文写明的发布日期。", unit: "" },
        { id: "covered_entity", label: "研究对象", type: "text", required: true, description: "报告覆盖的公司、行业或主题。", unit: "" },
        { id: "core_view", label: "核心观点", type: "text", required: true, description: "报告直接给出的核心判断，不做二次推断。", unit: "" },
        { id: "key_figures", label: "关键数据", type: "list", required: false, description: "包含数值、单位及对应指标名称的数据点。", unit: "" },
        { id: "risks", label: "风险提示", type: "list", required: false, description: "报告列出的风险因素。", unit: "" }
      ]
    },
    {
      id: "paper_key_fields", label: "论文关键信息（含样本量）", description: "面向论文摘要与结果粗加工，额外抽取有效样本量、主要发现、局限和资助信息；用于可核对的数值型摘要卡片。",
      goal: "从论文摘要与结果中定向抽取研究问题、方法、样本量、主要发现和局限，供人工核对。", granularity: "document", output_format: "records",
      fields: [
        { id: "paper_title", label: "论文标题", type: "text", required: true, description: "论文标题原文。", unit: "" },
        { id: "authors", label: "作者", type: "list", required: false, description: "原文署名作者；未署名则不要补写。", unit: "" },
        { id: "publication_date", label: "发表日期", type: "date", required: true, description: "原文写明的发表日期。", unit: "" },
        { id: "research_question", label: "研究问题", type: "text", required: true, description: "论文直接陈述的研究问题。", unit: "" },
        { id: "research_method", label: "研究方法", type: "text", required: true, description: "研究设计或方法。", unit: "" },
        { id: "sample_size", label: "有效样本量", type: "number", required: true, description: "有效样本数量；没有写明时不得推算。", unit: "人" },
        { id: "main_findings", label: "主要发现", type: "list", required: true, description: "论文明确给出的主要结果，每项尽量为原文连续片段。", unit: "" },
        { id: "limitations", label: "研究局限", type: "list", required: false, description: "作者明确承认的局限。", unit: "" },
        { id: "funding", label: "资助信息", type: "text", required: false, description: "原文明确写出的资助情况；没写则 not_mentioned。", unit: "" }
      ]
    },
    {
      id: "custom", label: "自定义字段契约", description: "自行定义目标、字段类型、必填项和条目粒度；没有明确目标时不会开始提取。",
      goal: "", granularity: "document", output_format: "records",
      fields: [{ id: "field_1", label: "", type: "text", required: true, description: "", unit: "" }]
    }
  ];
  var EXTRACT_FIELD_TYPES = ["text", "number", "date", "enum", "list", "boolean"];
  var EXTRACT_GRANULARITIES = ["document", "section", "item"];
  var EXTRACT_OUTPUT_FORMATS = ["records", "matrix"];
  var EXTRACT_TEMPLATE_TAGS = {
    paper_brief: ["论文基础信息", "Basic paper fields"],
    report_brief: ["研报观点与风险", "Report views and risks"],
    paper_key_fields: ["论文 + 样本量", "Paper + sample size"],
    custom: ["自己定义字段", "Define your own fields"]
  };
  var EXTRACT_TEXT = {
    "nav": ["文本信息提取", "Text extraction"],
    "title": ["文本信息提取", "Text extraction"],
    "subtitle": ["按文献类型动态套字段，输出带依据的轻结构纯文本", "One plain-text extractor with document-type field templates"],
    "badge": ["文档 · 类型 · 依据", "Documents · types · evidence"],
    "model": ["模型", "Model"],
    "noModel": ["未发现可用模型", "No model available"],
    "modelHint": ["文本提取阶段使用所选 DSH 模型；图片和扫描 PDF 还需要模型支持读图。", "Text extraction uses the selected DSH model; images and scanned PDFs also require image input support."],
    "modelChanged": ["后续提取将使用：{model}", "Later extraction calls will use {model}"],
    "restart": ["重新开始", "Start over"],
    "restartConfirm": ["确定清空当前文档、字段契约、提取结果和导出信息吗？已导出的文件不会被删除。", "Clear the current document, contract, results and export info? Already exported files are not deleted."],
    "hero.eyebrow": ["独立模块 · 先确认原文，再按文献类型提取", "Independent module · confirm the source, then choose a document type"],
    "hero.title": ["把文档，提取成带原文依据的轻结构文本。", "Turn a document into lightweight plain text with source evidence."],
    "hero.body": ["选择 TXT、Markdown、DOCX、PDF 文本层或图片，先预览并确认解析文本；再选择文献类型（默认期刊论文 J）和提取目标，按内置字段模板输出轻结构纯文本。找不到写“未找到”，模糊处标 [待确认]；长文自动分块后合并，导出 PDF 不重跑模型。", "Choose a TXT, Markdown, DOCX, text-layer PDF or image, preview and confirm the parsed text, then pick a document type (journal paper J by default) and a goal. Built-in field templates produce lightweight plain text; missing items become 未找到 and uncertain items keep [待确认]. Long documents are chunked and merged; PDF export never calls the model again."],
    "hero.upload": ["选择文档或图片", "Choose document or image"],
    "hero.dragHint": ["也可以把文件或图片拖到页面任意位置", "You can also drop a file or image anywhere on this page"],
    "hero.privacy": ["文档正文和图片会发送给所选模型服务用于解析/提取。本模块为保留作者、机构等字段，不会自动改写原文中的姓名；上传前请自行移除不希望发送的敏感信息。", "Document text and images are sent to the selected model for parsing/extraction. To preserve authors and organizations, this module does not rewrite names in the source; remove sensitive information before uploading."],
    "hero.limit": ["当前面向论文、学位论文、会议论文、报告/年鉴、报纸、标准、专利和通用文本的轻量提取；不承诺扫描件精度、复杂表格、公式、跨文档结论或预测。", "Designed for lightweight extraction from papers, theses, conference papers, reports/yearbooks, newspapers, standards, patents and general text. It does not promise scanned-document accuracy, complex tables, formulas, cross-document conclusions or predictions."],
    "hero.formats": ["支持 TXT / MD / DOCX / PDF 文本层 / PNG / JPG / WebP · 单文件最大 25 MB", "TXT / MD / DOCX / text-layer PDF / PNG / JPG / WebP · up to 25 MB per file"],
    "hero.supported": ["解析后可编辑确认", "Editable before confirmation"],
    "parse.eyebrow": ["STEP 01 · 解析预览", "STEP 01 · Parsed preview"],
    "parse.title": ["先核对解析文本，再开始提取。", "Check the parsed text before extraction."],
    "parse.body": ["左侧是保留章节、段落、表格与页码/定位的结构化预览；右侧是可编辑文本。你在这里修改并确认的文本，才会成为后续提取的原文。", "The left side previews headings, paragraphs, tables and page/paragraph locators. The right side is editable. Only the text you confirm here becomes the source for extraction."],
    "parse.source": ["解析来源", "Parsed from"],
    "parse.stats": ["{chars} 字 · {blocks} 块 · {sections} 个章节 · {tables} 张表", "{chars} chars · {blocks} blocks · {sections} sections · {tables} tables"],
    "parse.editable": ["解析文本（可编辑）", "Parsed text (editable)"],
    "parse.editHint": ["可修改识别错的字、删去无关页眉或修正表格。点击“保存修改并重新解析”后才会更新左侧预览与定位。", "Fix recognition mistakes, remove headers or repair tables. Click Save and reparse to update the preview and locators."],
    "parse.reparse": ["保存修改并重新解析", "Save and reparse"],
    "parse.confirm": ["确认解析文本，下一步", "Confirm text and continue"],
    "parse.confirming": ["正在确认…", "Confirming…"],
    "parse.back": ["换一份文件", "Choose another file"],
    "parse.preview": ["结构化预览", "Structured preview"],
    "parse.scanned": ["扫描/图片提示", "Scanned/image notice"],
    "parse.limitations": ["解析限制与提示", "Parsing limits and warnings"],
    "parse.needText": ["解析文本为空或过短，无法确认。", "Parsed text is empty or too short to confirm."],
    "parse.edited": ["文本已修改，请保存并重新解析后再确认。", "The text changed. Save and reparse before confirming."],
    "parse.more": ["仅预览前 240 块，完整内容见右侧文本。", "Showing the first 240 blocks; the complete text is on the right."],
    "parse.table": ["表格 {n} · {cols} 列", "Table {n} · {cols} columns"],
    "parse.page": ["第 {n} 页", "Page {n}"],
    "parse.paragraph": ["第 {n} 段", "Paragraph {n}"],
    "contract.eyebrow": ["STEP 02 · 字段契约", "STEP 02 · Field contract"],
    "contract.title": ["明确要抽什么、怎么抽、抽成什么粒度。", "Define what to extract, how, and at what granularity."],
    "contract.body": ["没有明确目标不会开始生成。模板只是起点，可以修改任何字段；必填项和选填项都会参与核对，原文没有的字段会进入 not_mentioned，不会补写。", "Extraction does not start without an explicit goal. Templates are only a starting point. Required and optional fields are both checked; fields absent from the source become not_mentioned, never invented."],
    "contract.setupTitle": ["设置提取内容", "Set up extraction"],
    "contract.setupBody": ["选一个模板，确认提取目标，就可以开始；字段细节和高级选项按需展开。", "Pick a template and check the goal to start; open field details and advanced options only when needed."],
    "contract.templateShort": ["选择模板", "Choose a template"],
    "contract.templateHint": ["模板只决定初始字段，下面可以随时调整。", "A template only sets the starting fields; you can adjust them below."],
    "contract.goalShort": ["提取目标", "Extraction goal"],
    "contract.fieldsShort": ["提取字段", "Fields"],
    "contract.fieldsHint": ["勾选“必填”；需要修改时再点“详情”。", "Tick Required where needed; open Details only when you want to change a field."],
    "contract.details": ["详情", "Details"],
    "contract.collapse": ["收起", "Collapse"],
    "contract.advanced": ["高级选项", "Advanced options"],
    "contract.advancedHint": ["条目粒度、输出格式与补充要求", "Granularity, output format and extra instructions"],
    "contract.startShort": ["开始提取", "Start extraction"],
    "contract.requiredShort": ["必填", "Required"],
    "contract.fieldName": ["名称", "Name"],
    "contract.fieldType": ["类型", "Type"],
    "contract.fieldDescription": ["说明（可选）", "Description (optional)"],
    "contract.fieldUnit": ["单位", "Unit"],
    "contract.fieldOptions": ["枚举值", "Allowed values"],
    "contract.ready": ["原文已确认，准备就绪", "Source confirmed and ready"],
    "contract.blocked": ["先补全必填设置", "Complete the required settings first"],
    "contract.templateTag.paper_brief": ["论文基础信息", "Basic paper fields"],
    "contract.templateTag.report_brief": ["研报观点与风险", "Report views and risks"],
    "contract.templateTag.paper_key_fields": ["论文 + 样本量", "Paper + sample size"],
    "contract.templateTag.custom": ["自己定义字段", "Define your own fields"],
    "contract.template": ["模板", "Template"],
    "contract.goal": ["提取目标（必填）", "Extraction goal (required)"],
    "contract.goalPlaceholder": ["例如：从论文中抽取研究问题、方法、数据与主要结论，供人工核对。", "For example: extract the research question, method, data and main findings for human review."],
    "contract.goalRequired": ["请先明确提取目标；无明确目标不生成。", "Enter an explicit extraction goal first; extraction is blocked without one."],
    "contract.granularity": ["条目粒度", "Record granularity"],
    "contract.granularity.document": ["整篇文档一条记录", "One record for the whole document"],
    "contract.granularity.section": ["按章节逐条记录", "One record per section"],
    "contract.granularity.item": ["按原文独立条目逐条记录", "One record per independent item"],
    "contract.output": ["输出格式", "Output format"],
    "contract.output.records": ["条目卡片", "Record cards"],
    "contract.output.matrix": ["字段对照表", "Field matrix"],
    "contract.fields": ["字段契约", "Field contract"],
    "contract.add": ["添加字段", "Add field"],
    "contract.label": ["字段名称", "Field label"],
    "contract.type": ["类型", "Type"],
    "contract.required": ["必填", "Required"],
    "contract.optional": ["可选", "Optional"],
    "contract.desc": ["字段说明（可选）", "Field description (optional)"],
    "contract.unit": ["数值单位", "Number unit"],
    "contract.options": ["枚举值（用顿号或逗号分隔）", "Allowed values (comma separated)"],
    "contract.remove": ["删除字段", "Remove field"],
    "contract.supplement": ["补充要求（可选）", "Additional instruction (optional)"],
    "contract.supplementPlaceholder": ["只能进一步限定提取（例如“只关注 2024 年之后的数据，不要概括”）；不得要求编造或放宽原文依据。", "Can only narrow extraction (for example: only data after 2024; do not summarize). It cannot ask for invention or relax evidence rules."],
    "contract.back": ["返回解析预览", "Back to parsed text"],
    "contract.run": ["开始定向提取", "Start extraction"],
    "contract.running": ["正在分块提取与比对…", "Extracting chunks and verifying quotes…"],
    "contract.needField": ["至少保留一个字段；每个字段都需要名称。", "Keep at least one field; every field needs a label."],
    "contract.needModel": ["请先在 DSH 中配置可用模型。", "Configure an available model in DSH first."],
    "contract.needConfirm": ["请先确认解析文本。", "Confirm the parsed text first."],
    "result.eyebrow": ["STEP 03 · 人工核对", "STEP 03 · Human review"],
    "result.title": ["提取结果", "Extraction result"],
    "result.goal": ["提取目标：{goal}", "Goal: {goal}"],
    "result.reviewPassed": ["程序校验通过，可以人工确认。", "Program checks passed; ready for human confirmation."],
    "result.reviewFailed": ["复核未通过，暂不可导出：{n} 个阻断问题。", "Review failed; export is blocked by {n} blocking issues."],
    "result.revalidate": ["重新校验", "Revalidate"],
    "result.revalidated": ["已按最新规则重新校验，当前结果通过。", "Revalidated with the latest rules; the result passed."],
    "result.revalidateStillFailed": ["已重新校验，仍有 {n} 个阻断问题需要处理。", "Revalidated; {n} blocking issues still need attention."],
    "result.confirmed": ["已人工确认，可以导出。", "Human-confirmed and ready to export."],
    "result.needsConfirm": ["请逐条核对；修改任何字段后都需要重新确认。", "Check every field; editing any field requires confirmation again."],
    "result.confirm": ["确认结果可导出", "Confirm result for export"],
    "result.confirmedToast": ["已确认当前结果，可以导出 JSON 或 PDF。", "Result confirmed; JSON and PDF export are now available."],
    "result.issues": ["校验提示", "Check results"],
    "result.errors": ["阻断问题", "Blocking issues"],
    "result.warnings": ["提醒", "Warnings"],
    "result.none": ["没有校验问题。", "No issues."],
    "result.computed": ["程序计算", "Program-computed values"],
    "result.computedNote": ["仅使用已核实（found）的数值条目；未提及、冲突、未核实项不参与。", "Only verified found numeric values are included; not-mentioned, conflicting or unverified items are excluded."],
    "result.records": ["提取条目", "Extracted records"],
    "result.field": ["字段", "Field"],
    "result.status.found": ["已核实", "Verified"],
    "result.status.not_mentioned": ["原文未提及", "Not mentioned"],
    "result.status.conflict": ["待核实 · 来源冲突", "Pending · conflicting sources"],
    "result.status.unverified": ["依据待核实", "Evidence unverified"],
    "result.status.invalid": ["格式无效", "Invalid format"],
    "result.status.partial": ["已核实（含待核实来源）", "Verified with a pending source"],
    "result.evidence": ["原文依据", "Source quote"],
    "result.location": ["位置", "Location"],
    "result.edit": ["编辑", "Edit"],
    "result.save": ["保存并重新校验", "Save and revalidate"],
    "result.cancel": ["取消", "Cancel"],
    "result.delete": ["删除记录", "Delete record"],
    "result.markMissing": ["设为未提及", "Mark as not mentioned"],
    "result.value": ["字段值", "Field value"],
    "result.quote": ["原文引用 source_quote", "Source quote"],
    "result.listHint": ["列表字段每行一个值", "One list item per line"],
    "result.select": ["选择合并", "Select for merge"],
    "result.merge": ["合并选中条目", "Merge selected"],
    "result.mergeHint": ["合并后保留两组依据；同一字段值不同会标为“待核实”，不会自动覆盖。", "Both sets of evidence are preserved. Different values for one field become pending, not overwritten."],
    "result.merged": ["已合并；请核对合并后的冲突项。", "Merged; check any resulting conflicts."],
    "result.needMerge": ["请至少选择两条记录。", "Select at least two records to merge."],
    "result.rerunTitle": ["补充要求后重新提取", "Extract again with an extra instruction"],
    "result.rerunHint": ["补充要求只能进一步限定目标；重跑会替换当前结果并清除人工确认，请先导出需要保留的内容。", "The extra instruction can only narrow the goal. Re-running replaces the current result and clears confirmation; export anything you want to keep first."],
    "result.rerun": ["补充要求并重跑", "Apply instruction and rerun"],
    "result.rerunConfirm": ["重跑会替换当前提取结果和人工修改，是否继续？", "Re-running replaces the current result and manual edits. Continue?"],
    "result.exportJson": ["导出 JSON", "Export JSON"],
    "result.exportPdf": ["保存 PDF", "Save PDF"],
    "result.exporting": ["正在排版 PDF…", "Laying out PDF…"],
    "result.backContract": ["返回调整目标", "Back to goal and fields"],
    "result.exportBlocked": ["请先通过校验并点击“确认结果可导出”。", "Pass the checks and confirm the result for export first."],
    "result.jsonDone": ["JSON 已下载：{name}", "JSON downloaded: {name}"],
    "result.pdfDone": ["PDF 已保存（{pages} 页）：{path}", "PDF saved ({pages} pages): {path}"],
    "result.matrixEmpty": ["没有可展示的条目。", "No records to display."],
    "result.unverifiedQuote": ["模型给出的引用在原文中找不到完全一致的文本；必须修正引用或设为未提及。", "The model quote cannot be found verbatim in the source; fix the quote or mark the field as not mentioned."],
    "result.record": ["记录", "Record"],
    "result.notMentionedSummary": ["原文未提及项", "Not mentioned in the source"],
    "result.noRecords": ["没有生成任何记录。请返回调整字段契约后重试。", "No records were generated. Adjust the contract and try again."],
    "result.target": ["AI 提取，需人工核对", "AI extraction — verify manually"],
    "result.version": ["文本信息提取 · 学习助手 v{version}", "Text extraction · Study Helper v{version}"],
    "result.paragraph": ["原文第 {n} 段", "Source paragraph {n}"],
    "result.page": ["第 {n} 页", "Page {n}"],
    "result.block": ["块 {id}", "Block {id}"],
    "result.noLocation": ["位置未记录", "Location not recorded"],
    "result.openFolder": ["打开所在文件夹", "Show in folder"],
    "result.downloadPdf": ["下载 PDF", "Download PDF"],
    "result.savedDir": ["保存位置：{path}", "Saved to {path}"],
    "result.fieldCount": ["{found} 已核实 · {missing} 未提及 · {pending} 待核实 / 冲突", "{found} verified · {missing} not mentioned · {pending} pending / conflicting"],
    "result.citationRate": ["引用可验证率 {rate}", "Quote verifiability {rate}"],
    "toast.parsed": ["解析完成，请先核对解析文本。", "Parsed. Review the text first."],
    "toast.reparsed": ["已按修改后的文本重新解析。", "Reparsed from your edited text."],
    "toast.reviewUpdated": ["已保存修改并重新校验。", "Saved and revalidated."],
    "toast.readFailed": ["读取文件失败：{message}", "Could not read the file: {message}"],
    "toast.fileTooLarge": ["文件超过 25 MB，请先压缩或拆分。", "The file exceeds 25 MB; compress or split it first."],
    "toast.unsupported": ["首版仅支持 TXT、MD、DOCX、PDF、PNG、JPG、JPEG、WebP。", "The first version supports TXT, MD, DOCX, PDF, PNG, JPG, JPEG and WebP."],
    "toast.parseFailed": ["解析失败：{message}", "Parsing failed: {message}"],
    "toast.extractFailed": ["提取失败：{message}", "Extraction failed: {message}"],
    "toast.done": ["提取完成。请逐条核对原文依据，再确认导出。", "Extraction complete. Check every quote, then confirm before export."],
    "toast.deleted": ["已删除记录并重新校验。", "Record deleted and checks rerun."],
    "toast.lastRecord": ["至少保留一条记录；可将字段设为未提及，或重新开始。", "Keep at least one record; mark fields as not mentioned or start over."],
    "toast.exportJsonFailed": ["JSON 导出失败：{message}", "JSON export failed: {message}"],
    "toast.exportPdfFailed": ["PDF 导出失败：{message}", "PDF export failed: {message}"],
    "docType.eyebrow": ["STEP 02 · 文献类型", "STEP 02 · Document type"],
    "docType.title": ["选择文献类型和提取目标", "Choose a document type and extraction goal"],
    "docType.body": ["同一个 extract_text 入口会按文献类型动态套字段模板。默认期刊论文(J)；没有合适类型时选“通用文本/自定义”，再自己写提取目标。", "One extract_text entry applies a field template by document type. Journal paper (J) is the default; choose General/Custom when no type fits and write your own goal."],
    "docType.typeShort": ["文献类型", "Document type"],
    "docType.typeHint": ["切换类型会同步替换默认提取目标和字段模板；字段模板只读，不会另存一份配置。", "Changing the type replaces the default goal and field template. The template is read-only and is not duplicated here."],
    "docType.targetShort": ["提取目标", "Extraction goal"],
    "docType.targetHint": ["目标决定本次关注什么；字段模板决定输出哪些项。通用/自定义必须填写目标。", "The goal defines what to focus on; the field template defines the output items. General/Custom requires a goal."],
    "docType.targetPlaceholder": ["例如：提取访谈对象、访谈主题、关键观点和原文依据。", "For example: extract interviewees, interview themes, key views and source evidence."],
    "docType.fieldsShort": ["字段模板（只读）", "Field template (read-only)"],
    "docType.fieldsHint": ["以下字段会原样拼进统一提示词；输出按这个顺序排列。", "These fields are inserted into the single prompt and returned in this order."],
    "docType.loading": ["正在加载类型模板…", "Loading document types…"],
    "docType.loadFailed": ["类型模板加载失败：{message}", "Could not load document types: {message}"],
    "docType.retry": ["重试", "Retry"],
    "docType.noFields": ["类型字段尚未载入。仍可开始提取，服务端会使用同一张权威映射表；也可以先重试加载。", "Field metadata has not loaded yet. You can still start; the server uses the authoritative mapping. You can also retry loading."],
    "docType.ready": ["原文已确认，将按“{type}”的 {n} 项字段提取", "Source confirmed; extracting with {n} fields for {type}"],
    "docType.needTarget": ["请填写提取目标。", "Enter an extraction goal."],
    "docType.needCustomTarget": ["通用文本/自定义需要填写提取目标。", "General/Custom requires an extraction goal."],
    "docType.changeConfirm": ["重新提取会替换当前文本结果和手动修改，是否继续？", "Re-running replaces the current text result and manual edits. Continue?"],
    "docType.done": ["提取完成。请核对“未找到”和 [待确认] 项；可复制文本或保存 PDF。", "Extraction complete. Review 未找到 and [待确认] items, then copy the text or save a PDF."],
    "docType.failed": ["提取失败：{message}", "Extraction failed: {message}"],
    "textResult.eyebrow": ["STEP 03 · 文本结果", "STEP 03 · Plain-text result"],
    "textResult.goal": ["文献类型：{type} · 提取目标：{target}", "Type: {type} · Goal: {target}"],
    "textResult.back": ["返回调整类型和目标", "Back to type and goal"],
    "textResult.copy": ["复制文本", "Copy text"],
    "textResult.copied": ["已复制当前提取文本。", "Current extraction text copied."],
    "textResult.copyFailed": ["无法写入剪贴板，请手动选择文本。", "Could not write to the clipboard; select the text manually."],
    "textResult.editLabel": ["提取文本（可编辑）", "Extraction text (editable)"],
    "textResult.editHint": ["可直接修改文本；复制和保存 PDF 都以当前文本框为准，不会重新调用模型。", "You can edit this text directly. Copy and PDF export both use the current box and never call the model again."],
    "textResult.edited": ["文本已手动修改；导出以当前文本框为准，不会重新调用模型。", "Text has been edited; exports use the current box and do not call the model again."],
    "textResult.fields": ["字段 {total} · 有值 {found} · 未找到 {missing}", "{total} fields · {found} found · {missing} not found"],
    "textResult.disclaimer": ["结果只来自已确认的解析文本；程序不会外补知识，也不做语义判断。请人工核对 [待确认] 与原件。", "Results come only from the confirmed source. The program adds no external knowledge and does not judge semantics. Verify [待确认] items and the original manually."],
    "textResult.empty": ["当前提取文本为空，无法保存 PDF。", "The current extraction text is empty; it cannot be saved as PDF."],
    "textResult.incomplete": ["输入可能不完整", "Input may be incomplete"],
    "textResult.consolidateTitle": ["长文结果还没有最终合并", "This long-document result has not been finally consolidated"],
    "textResult.consolidateHint": ["这份长文结果仍是按分块拼接。整理只读取当前文本框，再调用 1 次模型合并去重，不重跑分块；会替换当前文本框，手动修改请先复制。PDF 导出本身不调用模型。", "This long-document result is still concatenated from chunks. Consolidation reads only the current box and makes one model call to merge duplicates; it does not re-run chunk extraction. It replaces the current box, so copy manual edits first. PDF export itself never calls the model."],
    "textResult.consolidate": ["整理当前结果（再调用 1 次模型）", "Consolidate current result (one more model call)"],
    "textResult.consolidating": ["正在合并整理…", "Consolidating…"],
    "textResult.consolidateConfirm": ["整理会用一份合并后的结果替换当前文本框，并再调用 1 次模型；手动修改不会保留。继续吗？", "Consolidation replaces the current box with one merged result and makes one more model call. Manual edits will be lost. Continue?"],
    "textResult.consolidated": ["已整理为一份精简结果；没有重跑分块提取。", "Consolidated into one clean result; chunk extraction was not re-run."],
    "textResult.consolidateFailed": ["整理失败：{message}，当前文本框未被替换。", "Consolidation failed: {message}. The current text was not replaced."],
    "toast.needDocument": ["请先上传并确认一份文档。", "Upload and confirm a document first."],
    "toast.confirmRequired": ["请先通过校验并确认结果。", "Pass the checks and confirm the result first."]
  };
  var extractZhDict = {};
  var extractEnDict = {};
  for (const [key, pair] of Object.entries(EXTRACT_TEXT)) {
    extractZhDict[key] = pair[0];
    extractEnDict[key] = pair[1];
  }
  var EXTRACT_CSS = `
.sh-page .shx-home{max-width:980px;margin:0 auto;padding:42px 24px 64px}
.sh-page .shx-home h1{font-size:clamp(28px,3.2vw,40px);line-height:1.25;letter-spacing:-.02em;margin:12px 0 14px}
.sh-page .shx-home p{max-width:780px;line-height:1.85;color:var(--dsw-alias-label-secondary)}
.sh-page .shx-dropzone{display:flex;align-items:center;gap:16px;width:100%;margin:24px 0 14px;padding:22px 24px;border:1.5px dashed var(--dsw-alias-border-l2);border-radius:18px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer}
.sh-page .shx-dropzone:hover,.sh-page .shx-dropzone.drag{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1))}
.sh-page .shx-dropzone.disabled{opacity:.58;cursor:wait}
.sh-page .shx-dropzone strong{display:block;font-size:16px;margin-bottom:5px}
.sh-page .shx-dropzone span{display:block;font-size:12.5px;color:var(--dsw-alias-label-secondary);line-height:1.6}
.sh-page .shx-home-note{display:flex;gap:10px;align-items:flex-start;margin-top:16px;padding:13px 16px;border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.75}
.sh-page .shx-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 6px}
.sh-page .shx-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5}
.sh-page .shx-chip.ok{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);color:var(--dsw-alias-state-success-primary)}
.sh-page .shx-chip.warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent);color:var(--dsw-alias-state-warn-primary)}
.sh-page .shx-chip.err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);color:var(--dsw-alias-state-error-primary)}
.sh-page .shx-chip.brand{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);color:var(--dsw-alias-brand-primary)}
.sh-page .shx-alert{display:flex;gap:10px;align-items:flex-start;margin:10px 0;padding:13px 15px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);font-size:12.5px;line-height:1.75;color:var(--dsw-alias-label-primary)}
.sh-page .shx-alert.error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-1))}
.sh-page .shx-alert.warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-layer-1))}
.sh-page .shx-alert.ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 38%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,var(--dsw-alias-bg-layer-1))}
.sh-page .shx-alert ul{margin:5px 0 0;padding-left:18px}
.sh-page .shx-split{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:16px;align-items:start}
@media (max-width:1100px){.sh-page .shx-split{grid-template-columns:1fr}}
.sh-page .shx-preview-scroll{max-height:610px;overflow:auto;padding:4px 6px 4px 2px}
.sh-page .shx-block{margin:0 0 13px;padding:0 0 12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.sh-page .shx-block:last-child{border-bottom:0}
.sh-page .shx-block h3,.sh-page .shx-block h4{margin:0 0 6px;font-size:15px;line-height:1.45}
.sh-page .shx-block h4{padding-left:10px;font-size:14px}
.sh-page .shx-block p{margin:0;white-space:pre-wrap;line-height:1.8;font-size:13px;color:var(--dsw-alias-label-primary)}
.sh-page .shx-block-meta{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px}
.sh-page .shx-table-wrap{overflow:auto;border:1px solid var(--dsw-alias-border-l2);border-radius:10px}
.sh-page .shx-table{border-collapse:collapse;width:100%;font-size:12.5px;line-height:1.6}
.sh-page .shx-table th,.sh-page .shx-table td{padding:7px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);border-right:1px solid var(--dsw-alias-border-l1);text-align:left;vertical-align:top;min-width:78px}
.sh-page .shx-table th{background:var(--dsw-alias-bg-layer-2);font-weight:650}
.sh-page .shx-table tr:last-child td{border-bottom:0}
.sh-page .shx-table th:last-child,.sh-page .shx-table td:last-child{border-right:0}
.sh-page .shx-contract-head{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:10px}
.sh-page .shx-field-card{margin-bottom:10px;padding:13px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:13px;background:var(--dsw-alias-bg-layer-1)}
.sh-page .shx-field-grid{display:grid;grid-template-columns:minmax(130px,1.1fr) 122px 78px minmax(160px,1.4fr) 96px 34px;gap:8px;align-items:end}
@media (max-width:1120px){.sh-page .shx-field-grid{grid-template-columns:1fr 1fr 1fr}}
@media (max-width:680px){.sh-page .shx-field-grid{grid-template-columns:1fr}}
.sh-page .shx-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.sh-page .shx-field label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.sh-page .shx-check{display:flex;align-items:center;gap:6px;height:36px;font-size:12.5px;white-space:nowrap}
.sh-page .shx-textarea{min-height:92px}
.sh-page .shx-textarea.tall{min-height:380px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12.5px;line-height:1.7}
.sh-page .shx-review{margin:12px 0}
.sh-page .shx-record{margin-bottom:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
.sh-page .shx-record-head{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 15px;background:var(--dsw-alias-bg-layer-2);border-bottom:1px solid var(--dsw-alias-border-l1)}
.sh-page .shx-record-title{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:650;min-width:0}
.sh-page .shx-record-title span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-page .shx-xfield{padding:13px 15px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.sh-page .shx-xfield:last-child{border-bottom:0}
.sh-page .shx-xfield-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:7px}
.sh-page .shx-xfield-label{font-size:12.5px;font-weight:650;color:var(--dsw-alias-label-primary)}
.sh-page .shx-xfield-actions{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}
.sh-page .shx-xvalue{font-size:13.5px;line-height:1.75;color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere}
.sh-page .shx-xvalue.missing{color:var(--dsw-alias-label-secondary);font-style:italic}
.sh-page .shx-quote{margin:8px 0 0;padding:8px 11px;border-left:3px solid var(--dsw-alias-brand-primary);border-radius:0 9px 9px 0;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,var(--dsw-alias-bg-layer-1));font-size:12.5px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}
.sh-page .shx-location{margin-top:4px;font-size:11px;color:var(--dsw-alias-label-secondary)}
.sh-page .shx-candidate{margin-top:8px;padding:9px 11px;border:1px dashed var(--dsw-alias-border-l2);border-radius:10px}
.sh-page .shx-more-sources{margin-top:7px;color:var(--dsw-alias-label-secondary);font-size:11.5px}
.sh-page .shx-more-sources summary{width:max-content;max-width:100%;cursor:pointer;color:var(--dsw-alias-label-secondary);line-height:1.7}
.sh-page .shx-more-sources summary:hover{color:var(--dsw-alias-label-primary)}
.sh-page .shx-more-sources .shx-quote{margin-top:6px}
.sh-page .shx-matrix{border:1px solid var(--dsw-alias-border-l2);border-radius:14px;overflow:auto;background:var(--dsw-alias-bg-layer-1)}
.sh-page .shx-matrix table{border-collapse:collapse;width:100%;min-width:680px;font-size:12.5px;line-height:1.65}
.sh-page .shx-matrix th,.sh-page .shx-matrix td{padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);border-right:1px solid var(--dsw-alias-border-l1);text-align:left;vertical-align:top}
.sh-page .shx-matrix th{position:sticky;top:0;background:var(--dsw-alias-bg-layer-2);font-weight:650}
.sh-page .shx-summary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}
.sh-page .shx-summary{padding:11px 13px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.sh-page .shx-summary strong{display:block;font-size:17px;margin-bottom:3px}
.sh-page .shx-summary span{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.sh-page .shx-setup{display:flex;flex-direction:column;gap:12px;max-width:1080px}
.sh-page .shx-docstrip{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:2px 2px 4px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6}
.sh-page .shx-docstrip strong{color:var(--dsw-alias-label-primary);font-weight:600;overflow-wrap:anywhere}
.sh-page .shx-panel{padding:17px 19px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-bg-layer-1)}
.sh-page .shx-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:11px}
.sh-page .shx-panel-title{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;color:var(--dsw-alias-label-primary)}
.sh-page .shx-stepnum{display:inline-flex;align-items:center;justify-content:center;width:21px;height:21px;border-radius:7px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 11%,transparent);color:var(--dsw-alias-brand-primary);font-size:11px;font-weight:700}
.sh-page .shx-panel-note{margin:-3px 0 11px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.6}
.sh-page .shx-template-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
@media (max-width:1100px){.sh-page .shx-template-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:640px){.sh-page .shx-template-grid{grid-template-columns:1fr}}
.sh-page .shx-template-option{display:flex;flex-direction:column;gap:4px;min-width:0;padding:11px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
.sh-page .shx-template-option:hover{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,var(--dsw-alias-border-l2))}
.sh-page .shx-template-option.active{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-layer-1));box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary)}
.sh-page .shx-template-option strong{font-size:12.5px;line-height:1.45;font-weight:650;overflow-wrap:anywhere}
.sh-page .shx-template-option span{font-size:11px;color:var(--dsw-alias-label-secondary);line-height:1.5}
.sh-page .shx-goal{min-height:72px!important;resize:vertical}
.sh-page .shx-inline-error{margin-top:8px;color:var(--dsw-alias-state-warn-primary);font-size:11.5px;line-height:1.6}
.sh-page .shx-field-list{border-top:1px solid var(--dsw-alias-border-l1)}
.sh-page .shx-field-row{border-bottom:1px solid var(--dsw-alias-border-l1)}
.sh-page .shx-field-row:last-child{border-bottom:0}
.sh-page .shx-field-row-main{display:flex;align-items:center;gap:9px;min-height:45px;padding:5px 1px}
.sh-page .shx-required-toggle{display:inline-flex;align-items:center;gap:4px;flex:none;color:var(--dsw-alias-label-secondary);font-size:11px;cursor:pointer;user-select:none}
.sh-page .shx-required-toggle input{margin:0;accent-color:var(--dsw-alias-brand-primary)}
.sh-page .shx-field-row-label{flex:1;min-width:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-page .shx-field-row-label.empty{color:var(--dsw-alias-label-secondary);font-weight:400}
.sh-page .shx-type-pill{flex:none;padding:2px 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10.5px;line-height:1.55}
.sh-page .shx-row-btn{flex:none;padding:4px 7px;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:1.4;cursor:pointer}
.sh-page .shx-row-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.sh-page .shx-row-btn:disabled{opacity:.4;cursor:default}
.sh-page .shx-row-btn.danger:hover:not(:disabled){color:var(--dsw-alias-state-error-primary)}
.sh-page .shx-row-btn:focus-visible,.sh-page .shx-template-option:focus-visible,.sh-page .shx-advanced-toggle:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.sh-page .shx-field-details{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;align-items:end;padding:2px 1px 14px}
.sh-page .shx-field-details .shx-field label{font-size:10.5px}
.sh-page .shx-field-details .sh-input,.sh-page .shx-field-details .sh-select{height:34px;font-size:12.5px}
.sh-page .shx-advanced-toggle{display:flex;width:100%;align-items:center;gap:8px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.sh-page .shx-advanced-toggle strong{font-size:12.5px}
.sh-page .shx-advanced-summary{margin-left:auto;color:var(--dsw-alias-label-secondary);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-page .shx-advanced-arrow{flex:none;color:var(--dsw-alias-label-secondary);transition:transform .15s}
.sh-page .shx-advanced-toggle.open .shx-advanced-arrow{transform:rotate(180deg)}
.sh-page .shx-advanced-body{display:grid;gap:12px;margin-top:13px;padding-top:13px;border-top:1px solid var(--dsw-alias-border-l1)}
.sh-page .shx-runbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 15px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1)}
.sh-page .shx-runbar-status{display:flex;align-items:center;gap:7px;min-width:0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.5}
.sh-page .shx-runbar-status.ready{color:var(--dsw-alias-state-success-primary)}
.sh-page .shx-runbar-status.blocked{color:var(--dsw-alias-state-warn-primary)}
.sh-page .shx-doctype-select{width:100%;max-width:440px}
.sh-page .shx-field-template{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:10px 0 0;padding:0;list-style:none}
.sh-page .shx-field-template li{display:flex;flex-direction:column;gap:3px;min-width:0;padding:9px 11px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-base)}
.sh-page .shx-field-template strong{font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.sh-page .shx-field-template span{font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.sh-page .shx-text-result{min-height:520px!important;resize:vertical;font-family:inherit!important;font-size:13.5px!important;line-height:1.9!important}
.sh-page .shx-text-result-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:9px}
.sh-page .shx-text-result-meta .shx-chip{max-width:100%;white-space:normal;overflow-wrap:anywhere}
@media (max-width:640px){.sh-page .shx-panel{padding:14px}.sh-page .shx-runbar{align-items:stretch;flex-direction:column}.sh-page .shx-runbar .sh-btn{width:100%;justify-content:center}.sh-page .shx-field-row-main{gap:6px}.sh-page .shx-type-pill{display:none}}
`;
  function extractClone(value) {
    return JSON.parse(JSON.stringify(value));
  }
  function extractTemplateById(id, templates) {
    return (templates || EXTRACT_FALLBACK_TEMPLATES).find((item) => item.id === id) || EXTRACT_FALLBACK_TEMPLATES[0];
  }
  function extractContractFromTemplate(template) {
    const copy = extractClone(template);
    return {
      version: 1,
      template_id: copy.id,
      goal: copy.goal || "",
      granularity: copy.granularity || "document",
      output_format: copy.output_format || "records",
      fields: (copy.fields || []).map((field) => ({ id: field.id, label: field.label || "", type: field.type || "text", required: Boolean(field.required), description: field.description || "", ...(field.unit ? { unit: field.unit } : {}), ...(field.options ? { options: field.options } : {}) })),
      supplement: ""
    };
  }
  function extractFreshProject() {
    const time = nowIso();
    return {
      version: 1,
      id: uid("extract"),
      createdAt: time,
      updatedAt: time,
      document: null,
      editableText: "",
      editDirty: false,
      extractMode: "text",
      docType: EXTRACT_TEXT_DEFAULT_DOC_TYPE,
      target: EXTRACT_TEXT_DEFAULT_TARGET,
      selectedTemplate: "paper_brief",
      contract: extractContractFromTemplate(EXTRACT_FALLBACK_TEMPLATES[0]),
      draft: null,
      textResult: null,
      meta: null,
      exportInfo: null,
      jsonExportInfo: null,
      view: "home"
    };
  }
  function extractNormalizeProject(raw) {
    const base = extractFreshProject();
    if (!raw || typeof raw !== "object" || raw.version !== 1) return base;
    const document = raw.document && typeof raw.document === "object" && Array.isArray(raw.document.blocks) ? raw.document : null;
    const draft = raw.draft && typeof raw.draft === "object" && Array.isArray(raw.draft.records) ? raw.draft : null;
    const textResult = raw.textResult && typeof raw.textResult === "object" && typeof raw.textResult.text === "string" ? raw.textResult : null;
    const extractMode = raw.extractMode === "structured" || raw.extractMode === "text"
      ? raw.extractMode
      : (draft ? "structured" : "text");
    let view = ["home", "preview", "contract", "result"].includes(raw.view) ? raw.view : document ? "preview" : "home";
    if (view === "home" && document) view = "preview";
    if (!document && view !== "home") view = "home";
    if (view === "contract" && !(document && document.confirmed_at)) view = "preview";
    if (view === "result" && !draft && !textResult) view = document && document.confirmed_at ? "contract" : "preview";
    return {
      ...base,
      ...raw,
      version: 1,
      document,
      editableText: typeof raw.editableText === "string" ? raw.editableText : document?.editable_text || "",
      editDirty: Boolean(raw.editDirty),
      extractMode,
      docType: typeof raw.docType === "string" && raw.docType.trim() ? raw.docType.trim() : base.docType,
      target: typeof raw.target === "string" ? raw.target : base.target,
      contract: raw.contract && typeof raw.contract === "object" && Array.isArray(raw.contract.fields) ? raw.contract : base.contract,
      draft,
      textResult,
      meta: raw.meta && typeof raw.meta === "object" ? raw.meta : null,
      exportInfo: null,
      jsonExportInfo: null,
      view
    };
  }
  function extractLoadProject() {
    try {
      return extractNormalizeProject(JSON.parse(window.localStorage.getItem(EXTRACT_KEY) || "null"));
    } catch {
      return extractFreshProject();
    }
  }
  function ExtractBrandIcon({ size = 18 }) {
    return h("svg", { width: size, height: size, viewBox: "0 0 36 36", fill: "none", "aria-hidden": "true", style: { display: "block", flex: "0 0 auto" } },
      h("path", { d: "M8 5h14l7 7v19H8V5Z", stroke: "currentColor", strokeWidth: "2.1", strokeLinejoin: "round" }),
      h("path", { d: "M22 5v7h7", stroke: "currentColor", strokeWidth: "1.9", strokeLinejoin: "round" }),
      h("path", { d: "M12.5 17h11M12.5 21h11M12.5 25h6", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", opacity: ".78" }),
      h("path", { d: "M25.5 17.2v11.2M22.8 20l2.7-2.8 2.7 2.8", stroke: "var(--dsw-alias-brand-primary)", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" })
    );
  }
  function exTypeLabel(type) {
    return { text: "文本", number: "数值", date: "日期", enum: "枚举", list: "列表", boolean: "是 / 否" }[type] || type;
  }
  function exValueText(field, value) {
    if (value == null || value === "") return "—";
    if (field.type === "list" && Array.isArray(value)) return value.map((item) => String(item).replace(/[。；;]+$/, "")).join("；");
    if (field.type === "boolean") return value ? "是" : "否";
    return String(value);
  }
  function exEditValue(field, value) {
    if (value == null) return "";
    if (field.type === "list" && Array.isArray(value)) return value.join("\n");
    if (field.type === "boolean") return value ? "是" : "否";
    return String(value);
  }
  function exParseEditValue(field, text) {
    if (field.type === "list") return String(text || "").split(/\n+/).map((item) => item.replace(/^[-*•]\s*/, "").trim()).filter(Boolean);
    if (field.type === "number") {
      const trimmed = String(text || "").trim();
      return trimmed === "" ? "" : Number.isFinite(Number(trimmed)) ? Number(trimmed) : trimmed;
    }
    if (field.type === "boolean") {
      const lower = String(text || "").trim().toLowerCase();
      if (["true", "是", "yes", "1"].includes(lower)) return true;
      if (["false", "否", "no", "0"].includes(lower)) return false;
    }
    return String(text || "").trim();
  }
  function exLocationText(loc) {
    if (!loc) return "位置未记录";
    const parts = [];
    if (loc.page != null) parts.push(`第 ${loc.page} 页`);
    if (loc.paragraph != null) parts.push(`第 ${loc.paragraph} 段`);
    if (loc.section) parts.push(loc.section);
    if (loc.block_id) parts.push(`块 ${loc.block_id}`);
    return parts.join(" · ") || "位置未记录";
  }
  var ExtractErrorBoundary = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
      return { error };
    }
    render() {
      if (this.state.error) {
        return h("div", { className: "sh-page" }, h("style", null, CSS + NOTES_CSS + EXTRACT_CSS),
          h("div", { className: "sh-main-scroll" }, h("div", { className: "sh-content" },
            h("div", { className: "sh-error-card", role: "alert" },
              h("div", { className: "sh-error-head" }, h(Icon, { name: "alert", size: 17 }), "文本信息提取界面出现错误"),
              h("p", null, "当前草稿仍保存在浏览器本地存储中。请刷新页面或重新打开左侧栏“学习助手”；如果问题持续，请复制下面的错误信息。"),
              h("pre", { className: "sh-code" }, String(this.state.error?.stack || this.state.error))
            )
          ))
        );
      }
      return this.props.children;
    }
  }
  var ExtractionPainter = class extends NotesPainter {
    // Extraction fields are often one long paragraph. Drawing a whole field as
    // one atomic block either leaves its heading orphaned at the bottom of a
    // page (the whole paragraph jumps to the next page) or overflows the page
    // for very long fields. Break only between wrapped lines and keep the
    // existing type, colours, spacing and single-column layout unchanged.
    paragraph(value, options = {}) {
      if (options.background) {
        super.paragraph(value, options);
        return;
      }
      const {
        size = 27, lineHeight = 45, weight = 400, color = C.ink, family = FONT,
        indent = 0, gapAfter = 17
      } = options;
      const content = readable(value, "—");
      const width = CONTENT_WIDTH - indent;
      const lines = wrapLines(this.ctx, content, width, size, weight, family);
      if (!lines.length) return;
      let index = 0;
      while (index < lines.length) {
        const fit = Math.floor((H - 118 - this.y) / lineHeight);
        if (fit < 1) {
          this.newPage();
          continue;
        }
        // newPage() leaves the page-header font/colour active. Reapply the
        // paragraph's own style before drawing every continuation slice.
        setFont(this.ctx, size, weight, family);
        this.ctx.fillStyle = color;
        const take = Math.min(fit, lines.length - index);
        for (let lineIndex = 0; lineIndex < take; lineIndex += 1) {
          this.ctx.fillText(lines[index + lineIndex], M + indent, this.y + lineIndex * lineHeight);
        }
        index += take;
        this.y += take * lineHeight;
        if (index < lines.length) this.newPage();
      }
      this.y += gapAfter;
    }
    newPage() {
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = C.paper;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = C.blue;
      ctx.fillRect(0, 0, W, 14);
      setFont(ctx, 19, 700);
      ctx.fillStyle = C.blue;
      ctx.fillText("学习助手 · 文本信息提取", M, 55);
      setFont(ctx, 18, 700);
      ctx.fillStyle = C.gold;
      const label = "AI 提取，需人工核对";
      ctx.fillText(label, W - M - ctx.measureText(label).width, 55);
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(M, 86);
      ctx.lineTo(W - M, 86);
      ctx.stroke();
      this.page = { canvas, ctx };
      this.pages.push(this.page);
      this.ctx = ctx;
      this.y = 118;
    }
    footer() {
      const total = this.pages.length;
      this.pages.forEach((page, index) => {
        const ctx = page.ctx;
        ctx.strokeStyle = C.line;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(M, H - 86);
        ctx.lineTo(W - M, H - 86);
        ctx.stroke();
        setFont(ctx, 18, 700);
        ctx.fillStyle = C.softInk || C.ink;
        ctx.fillText("AI 提取，需人工核对。原文依据由程序比对，内容仍须逐项核对原件。", M, H - 64);
        setFont(ctx, 18, 400);
        ctx.fillStyle = C.faint;
        const pageLabel = `第 ${index + 1} / ${total} 页`;
        ctx.fillText(pageLabel, W - M - ctx.measureText(pageLabel).width, H - 64);
      });
    }
  };
  function exPaintValue(painter, field, item, recordLabel) {
    if (item.status === "not_mentioned") {
      painter.paragraph(`${field.label}：原文未提及（not_mentioned）`, { size: 25, lineHeight: 42, color: C.faint, gapAfter: 8 });
      return;
    }
    if (item.status === "conflict") {
      painter.paragraph(`${field.label}：待核实（来源冲突，未自动覆盖）`, { size: 27, lineHeight: 46, gapAfter: 6 });
      painter.paragraph("以下为程序归并后的不同候选值，同一值的多段来源列在该候选下。", { size: 21, lineHeight: 35, color: C.faint, gapAfter: 8 });
      (item.candidates || []).forEach((candidate, candidateIndex) => {
        painter.paragraph(`候选 ${candidateIndex + 1}：${exValueText(field, candidate.value)}`, { size: 26, lineHeight: 44, weight: 700, color: C.ink, indent: 10, gapAfter: 4 });
        const sources = Array.isArray(candidate.sources) && candidate.sources.length ? candidate.sources : [candidate];
        sources.forEach((source, sourceIndex) => {
          const prefix = sources.length > 1 ? `来源 ${sourceIndex + 1}` : "原文依据";
          painter.paragraph(`${prefix}：“${source.source_quote || "—"}”`, { size: 23, lineHeight: 39, color: C.softInk, indent: 22, gapAfter: 3 });
          painter.paragraph(`位置：${exLocationText(source.source_location)} · ${source.citation_status === "verified" ? "已程序比对" : "待核实"}`, { size: 20, lineHeight: 34, color: C.faint, indent: 36, gapAfter: 8 });
        });
        painter.y += 4;
      });
      painter.y += 6;
      return;
    }
    painter.paragraph(`${field.label}：${exValueText(field, item.value)}`, { size: 27, lineHeight: 46, gapAfter: 6 });
    const status = item.status === "unverified" ? "依据待核实" : item.status === "invalid" ? "格式无效（阻断）" : item.citation_status === "partial" ? "已核实（含待核实来源）" : "已核实";
    painter.paragraph(`状态：${status}`, { size: 21, lineHeight: 35, color: item.status === "found" && item.citation_status === "verified" ? C.green : C.gold, gapAfter: 5 });
    const evidence = item.sources && item.sources.length ? item.sources : [{ source_quote: item.source_quote, source_location: item.source_location, citation_status: item.citation_status }];
    evidence.forEach((source, index) => {
      const prefix = evidence.length > 1 ? `依据 ${index + 1}` : "原文依据";
      painter.paragraph(`${prefix}：“${source.source_quote || "—"}”`, { size: 23, lineHeight: 39, color: C.softInk || C.ink, indent: 10, gapAfter: 3 });
      painter.paragraph(`位置：${exLocationText(source.source_location)} · ${source.citation_status === "verified" ? "已程序比对" : "待核实"}`, { size: 20, lineHeight: 34, color: C.faint, indent: 24, gapAfter: 10 });
    });
    painter.y += 6;
  }
  function renderExtractReport(project, draft, meta = {}) {
    if (!draft || !Array.isArray(draft.records)) throw new Error("没有可排版的信息提取结果。");
    const doc = project.document || {};
    const contract = draft.contract || project.contract || {};
    const painter = new ExtractionPainter({});
    painter.paragraph("文本信息提取", { size: 48, lineHeight: 64, weight: 700, gapAfter: 4 });
    painter.paragraph(clean(doc.name, "未命名文档"), { size: 32, lineHeight: 46, weight: 700, color: C.blueDeep, gapAfter: 10 });
    painter.paragraph(`文档类型：${doc.kind || "未知"} · 来源：${doc.source_mode || "未知"} · 记录数：${draft.records.length} · 生成时间：${formatDate(meta.generatedAt || draft.meta?.generatedAt)} · 模型：${clean(meta.modelLabel, "未记录")}`, { size: 21, lineHeight: 35, color: C.faint, gapAfter: 14 });
    painter.callout("AI 提取，需人工核对", "本报告只按用户字段契约从已确认的解析文本中定向提取；原文依据已由程序做连续文本比对，但程序不判断语义是否充分支持字段值。请逐项核对原件。", "warn");
    painter.callout("提取目标", contract.goal || "—", "info");
    painter.paragraph(`条目粒度：${contract.granularity === "section" ? "按章节" : contract.granularity === "item" ? "按独立条目" : "整篇文档一条"} · 输出格式：${contract.output_format === "matrix" ? "字段对照表" : "条目卡片"} · 强制原文依据：是 · 无明确目标不生成`, { size: 22, lineHeight: 38, color: C.softInk || C.ink, gapAfter: 12 });
    const records = draft.records;
    const fields = Array.isArray(contract.fields) ? contract.fields : [];
    if (records.length === 0) {
      painter.paragraph("没有生成任何记录。", { size: 27, lineHeight: 46, color: C.faint });
      return painter.finish();
    }
    if (contract.output_format === "matrix") {
      painter.heading("字段对照表");
      fields.forEach((field, fieldIndex) => {
        painter.subheading(`${fieldIndex + 1}. ${field.label}${field.required ? "（必填）" : "（可选）"}`);
        records.forEach((record, recordIndex) => {
          const item = record.fields?.[field.id] || { status: "not_mentioned" };
          painter.paragraph(`记录 ${recordIndex + 1} · ${record.label || record.record_key}`, { size: 22, lineHeight: 36, weight: 700, color: C.blueDeep, gapAfter: 4 });
          exPaintValue(painter, field, item, record.label);
        });
      });
    } else {
      painter.heading("提取条目");
      records.forEach((record, recordIndex) => {
        painter.ensureSpace(160);
        painter.subheading(`记录 ${recordIndex + 1} · ${record.label || record.record_key || "未命名记录"}`);
        fields.forEach((field) => exPaintValue(painter, field, record.fields?.[field.id] || { status: "not_mentioned" }, record.label));
        painter.y += 10;
      });
    }
    if (Array.isArray(draft.computed) && draft.computed.length) {
      painter.heading("程序计算");
      draft.computed.forEach((item) => {
        painter.paragraph(`${item.label}：共 ${item.count} 条，合计 ${item.sum}${item.unit ? " " + item.unit : ""}，平均 ${item.average}${item.unit ? " " + item.unit : ""}，最小 ${item.min}，最大 ${item.max}`, { size: 26, lineHeight: 44, gapAfter: 8 });
      });
      painter.paragraph("仅使用已核实（found）的数值条目；未提及、冲突、未核实项不参与。", { size: 21, lineHeight: 35, color: C.faint, gapAfter: 12 });
    }
    const missing = Array.isArray(draft.not_mentioned) ? draft.not_mentioned : [];
    painter.heading("原文未提及");
    if (missing.length === 0) painter.paragraph("没有未提及字段。", { size: 26, lineHeight: 44, color: C.faint, gapAfter: 10 });
    else missing.forEach((item) => painter.paragraph(`• ${item.record_label} · ${item.label}：原文未提及`, { size: 24, lineHeight: 41, color: C.softInk || C.ink, gapAfter: 5 }));
    const issues = Array.isArray(draft.issues) ? draft.issues : [];
    painter.heading("校验与待核对提示");
    if (issues.length === 0) painter.paragraph("程序校验通过，没有阻断或提醒项。", { size: 26, lineHeight: 44, color: C.faint, gapAfter: 10 });
    else issues.forEach((item) => painter.paragraph(`• [${item.severity === "error" ? "阻断" : "提醒"}] ${item.record_label ? item.record_label + " · " : ""}${item.message}`, { size: 23, lineHeight: 40, color: item.severity === "error" ? C.red : C.softInk, gapAfter: 6 }));
    painter.paragraph(`人工确认：${draft.human_confirmed ? "已完成" : "未完成"} · ${draft.review?.passed ? "程序复核通过" : "程序复核未通过"} · 引用可验证率 ${Math.round((draft.review?.citations?.rate ?? 0) * 100)}% · 学习助手 v${EXTRACT_VERSION}`, { size: 21, lineHeight: 36, color: C.faint, gapAfter: 6 });
    return painter.finish();
  }
  function renderExtractTextReport(project, result, meta = {}) {
    if (!result || typeof result.text !== "string") throw new Error("没有可排版的轻结构文本。");
    const doc = project.document || {};
    const painter = new ExtractionPainter({});
    painter.paragraph("文本信息提取", { size: 44, lineHeight: 60, weight: 700, gapAfter: 2 });
    painter.paragraph(clean(doc.name, "未命名文档"), { size: 28, lineHeight: 42, weight: 700, color: C.blueDeep, gapAfter: 8 });
    painter.paragraph(`文献类型：${clean(result.docTypeLabel, "未记录")} · 生成时间：${formatDate(meta.generatedAt || result.meta?.generatedAt)} · 模型：${clean(meta.modelLabel, "未记录")}${result.edited ? " · 文本已手动修改" : ""}`, { size: 20, lineHeight: 34, color: C.faint, gapAfter: 12 });
    painter.paragraph("AI 提取，需人工核对。结果只来自已确认的解析文本；未找到不补写，[待确认] 请对照原件。", { size: 22, lineHeight: 37, color: C.ink, background: C.goldSoft, border: C.gold, padding: 15, gapAfter: 13 });
    painter.paragraph(`提取目标：${result.target || "—"}`, { size: 24, lineHeight: 41, color: C.softInk || C.ink, gapAfter: 18 });
    const lines = String(result.text || "").split(/\r?\n/);
    if (!String(result.text || "").trim()) {
      painter.paragraph("当前没有可排版的提取文本。", { size: 27, lineHeight: 46, color: C.faint });
      return painter.finish();
    }
    for (const rawLine of lines) {
      const line = rawLine.replace(/\s+$/, "");
      if (!line.trim()) {
        painter.y += 7;
        continue;
      }
      const field = /^- ([^：\n]+)：(.*)$/.exec(line);
      if (field) {
        painter.subheading(field[1]);
        if (field[2].trim()) painter.paragraph(field[2], { size: 24, lineHeight: 42, indent: 18, gapAfter: 10 });
        else painter.y += 4;
        continue;
      }
      if (/^\s+/.test(line)) {
        painter.paragraph(line.trim(), { size: 23, lineHeight: 39, indent: 24, gapAfter: 3 });
        continue;
      }
      painter.paragraph(line.trim(), { size: 21, lineHeight: 35, color: C.gold, gapAfter: 8 });
    }
    return painter.finish();
  }
  function extractReadFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("浏览器无法读取这个文件。"));
      reader.readAsDataURL(file);
    });
  }
  var ExtractPage = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = {
        project: extractLoadProject(),
        settings: loadSettings(),
        catalog: { loading: true, available: false, providers: [], default: null, reason: null },
        templates: EXTRACT_FALLBACK_TEMPLATES,
        docTypes: [],
        docTypesBusy: true,
        docTypeError: "",
        busy: "",
        pdfBusy: false,
        toast: null,
        dragOver: false,
        error: "",
        editing: null,
        editValue: "",
        editQuote: "",
        selectedRecords: [],
        supplement: "",
        expandedField: null,
        showAdvanced: false
      };
      this.projectRef = this.state.project;
      this.fileInput = React.createRef();
      this.scrollRef = React.createRef();
      this.toastTimer = null;
      this.refreshModelsAfterProxyChange = () => {
        this.refreshModels();
      };
      this.mounted = false;
    }
    get projectState() {
      return this.projectRef || this.state.project;
    }
    componentDidMount() {
      this.mounted = true;
      window.addEventListener?.(PROXY_KEY_EVENT, this.refreshModelsAfterProxyChange);
      this.refreshModels();
      this.refreshTemplates();
      this.refreshDocTypes();
    }
    componentWillUnmount() {
      this.mounted = false;
      window.removeEventListener?.(PROXY_KEY_EVENT, this.refreshModelsAfterProxyChange);
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
    }
    t(key, fallback) {
      try {
        const value = this.props.t?.(key);
        if (typeof value === "string" && value && value !== key) return value;
      } catch {
      }
      return EXTRACT_TEXT[key]?.[0] || fallback || key;
    }
    toast(message, tone = "success") {
      if (!this.mounted) return;
      if (this.toastTimer) window.clearTimeout(this.toastTimer);
      this.setState({ toast: { message, tone } });
      this.toastTimer = window.setTimeout(() => {
        if (this.mounted) this.setState({ toast: null });
      }, 6200);
    }
    persist(project, extra = {}) {
      const next = { ...project, updatedAt: nowIso() };
      this.projectRef = next;
      try {
        window.localStorage.setItem(EXTRACT_KEY, JSON.stringify(next));
      } catch {
        this.toast("浏览器本地存储已满，当前内容仍在页面中；请先导出或移出部分文本。", "warn");
      }
      if (this.mounted) this.setState({ project: next, ...extra });
    }
    async refreshModels() {
      if (this.mounted) this.setState((state) => ({ catalog: { ...state.catalog, loading: true } }));
      try {
        const result = await apiFetch("/models");
        if (!this.mounted) return;
        this.setState({ catalog: { loading: false, available: Boolean(result.available), providers: Array.isArray(result.providers) ? result.providers : [], default: result.default || null, reason: result.reason || null } });
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ catalog: { loading: false, available: false, providers: [], default: null, reason: error.message } });
      }
    }
    async refreshTemplates() {
      try {
        const result = await apiFetch("/extract/templates");
        if (!this.mounted || !Array.isArray(result.templates) || result.templates.length === 0) return;
        this.setState({ templates: result.templates });
      } catch {
      }
    }
    async refreshDocTypes() {
      if (this.mounted) this.setState({ docTypesBusy: true, docTypeError: "" });
      try {
        const result = await apiFetch("/extract/text/doctypes");
        if (!this.mounted) return;
        const docTypes = Array.isArray(result.docTypes) ? result.docTypes.filter((entry) => entry && typeof entry.code === "string") : [];
        this.setState({ docTypes, docTypesBusy: false, docTypeError: docTypes.length ? "" : "服务端没有返回文献类型配置。" });
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ docTypesBusy: false, docTypeError: error.message });
      }
    }
    docTypeList() {
      return this.state.docTypes.length ? this.state.docTypes : EXTRACT_TEXT_FALLBACK_DOC_TYPES;
    }
    docTypeEntry(code) {
      const list = this.docTypeList();
      return list.find((entry) => entry.code === code) || list.find((entry) => entry.code === EXTRACT_TEXT_DEFAULT_DOC_TYPE) || list[0];
    }
    modelList() {
      return (this.state.catalog.providers || []).flatMap((provider) => (provider.models || []).map((model) => ({ provider: provider.id, providerName: provider.name || provider.id, model: model.id, modelName: model.name || model.id })));
    }
    currentModel() {
      const list = this.modelList();
      const { settings, catalog } = this.state;
      const chosen = list.find((entry) => entry.provider === settings.provider && entry.model === settings.model);
      if (chosen) return { provider: chosen.provider, model: chosen.model };
      if (catalog.default?.provider && catalog.default?.model) return catalog.default;
      if (list[0]) return { provider: list[0].provider, model: list[0].model };
      if (settings.provider && settings.model) return settings;
      return null;
    }
    modelDisplayName(provider, model) {
      const entry = this.modelList().find((item) => item.provider === provider && item.model === model);
      return entry ? `${entry.providerName} / ${entry.modelName}` : `${provider || "模型"} / ${model || "未知"}`;
    }
    handleModelChange(event) {
      const value = String(event.target.value || "");
      const separator = value.indexOf("::");
      if (separator < 0) return;
      const next = { provider: value.slice(0, separator), model: value.slice(separator + 2) };
      try { storeJson(SETTINGS_KEY, next); } catch { }
      this.setState({ settings: next });
      this.toast(this.t("modelChanged", "后续提取将使用：{model}").replace("{model}", this.modelDisplayName(next.provider, next.model)), "info");
    }
    isBusy() {
      return Boolean(this.state.busy) || this.state.pdfBusy;
    }
    openFilePicker() {
      if (this.isBusy()) return;
      this.fileInput.current?.click();
    }
    async handleFileInput(event) {
      const files = Array.from(event.target.files || []);
      event.target.value = "";
      if (files[0]) await this.handleFile(files[0]);
    }
    async handleFile(file) {
      if (!file || this.isBusy()) return;
      const ext = String(file.name || "").toLowerCase().split(".").pop() || "";
      const allowed = ["txt", "md", "markdown", "docx", "pdf", "png", "jpg", "jpeg", "webp"];
      if (!allowed.includes(ext) && !String(file.type || "").startsWith("text/")) {
        this.toast(this.t("toast.unsupported", "首版仅支持 TXT、MD、DOCX、PDF、PNG、JPG、JPEG、WebP。"), "warn");
        return;
      }
      if (file.size > 25 * 1024 * 1024) {
        this.toast(this.t("toast.fileTooLarge", "文件超过 25 MB，请先压缩或拆分。"), "warn");
        return;
      }
      const image = ["png", "jpg", "jpeg", "webp"].includes(ext) || String(file.type || "").startsWith("image/");
      const model = this.currentModel();
      if (image && !model) {
        this.toast(this.t("toast.parseFailed", "解析失败：{message}").replace("{message}", "图片和扫描 PDF 需要支持图片输入的 DSH 模型；请先配置并选择视觉模型。"), "error");
        return;
      }
      this.setState({ busy: "parse", error: "" });
      try {
        const dataUrl = await extractReadFile(file);
        const result = await apiFetch("/extract/parse", { method: "POST", body: { name: file.name || "未命名文档", mimeType: file.type || "", dataBase64: dataUrl, ...(model ? { provider: model.provider, model: model.model } : {}) } });
        const doc = result.document;
        const project = { ...this.projectState, document: doc, editableText: doc.editable_text || "", editDirty: false, extractMode: "text", draft: null, textResult: null, meta: null, exportInfo: null, jsonExportInfo: null, view: "preview" };
        this.persist(project, { busy: "", error: "", editing: null, selectedRecords: [], supplement: "" });
        this.toast(this.t("toast.parsed", "解析完成，请先核对解析文本。"), "success");
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "", error: error.message });
        this.toast(this.t("toast.parseFailed", "解析失败：{message}").replace("{message}", error.message), "error");
      }
    }
    handleDrop(event) {
      event.preventDefault();
      if (this.state.dragOver) this.setState({ dragOver: false });
      const files = Array.from(event.dataTransfer?.files || []);
      if (files[0]) return this.handleFile(files[0]);
    }
    homeDragOver(event) {
      if (!Array.from(event.dataTransfer?.types || []).includes("Files") || this.isBusy()) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      if (!this.state.dragOver) this.setState({ dragOver: true });
    }
    homeDragLeave(event) {
      if (event.currentTarget?.contains?.(event.relatedTarget)) return;
      if (this.state.dragOver) this.setState({ dragOver: false });
    }
    renderDropOverlay(title, hint) {
      return h("div", { className: "sh-drop-overlay" }, h("div", { className: "sh-drop-overlay-card" }, h(Icon, { name: "upload", size: 34 }), h("div", { className: "sh-drop-overlay-title" }, title), h("div", { className: "sh-drop-overlay-hint" }, hint)));
    }
    updateEditableText(value) {
      this.persist({ ...this.projectState, editableText: value, editDirty: value !== (this.projectState.document?.editable_text || ""), draft: null, textResult: null });
    }
    async reparseText(advance = false) {
      if (this.isBusy()) return;
      const project = this.projectState;
      const text = String(project.editableText || "").trim();
      if (text.length < 2) {
        this.toast(this.t("parse.needText", "解析文本为空或过短，无法确认。"), "warn");
        return;
      }
      this.setState({ busy: advance ? "confirm" : "reparse", error: "" });
      try {
        const result = await apiFetch("/extract/parse-text", { method: "POST", body: { text: project.editableText, name: project.document?.name || "未命名文档", kind: project.document?.kind || "txt", mediaType: project.document?.media_type || "", title: project.document?.title || "" } });
        const doc = result.document;
        if (advance) doc.confirmed_at = nowIso();
        const next = { ...this.projectState, document: doc, editableText: doc.editable_text || "", editDirty: false, extractMode: "text", draft: null, textResult: null, meta: null, exportInfo: null, jsonExportInfo: null, view: advance ? "contract" : "preview" };
        this.persist(next, { busy: "" });
        this.toast(advance ? "已确认解析文本，请设置提取目标。" : this.t("toast.reparsed", "已按修改后的文本重新解析。"), "success");
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "", error: error.message });
        this.toast(this.t("toast.parseFailed", "解析失败：{message}").replace("{message}", error.message), "error");
      }
    }
    confirmPreview() {
      const project = this.projectState;
      if (String(project.editableText || "").trim().length < 2) {
        this.toast(this.t("parse.needText", "解析文本为空或过短，无法确认。"), "warn");
        return;
      }
      if (this.state.editDirty || project.editDirty || project.editableText !== (project.document?.editable_text || "")) return this.reparseText(true);
      const doc = { ...(project.document || {}), confirmed_at: nowIso() };
      this.persist({ ...project, document: doc, extractMode: "text", draft: null, textResult: null, meta: null, exportInfo: null, jsonExportInfo: null, view: "contract" }, { error: "" });
      if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
    }
    backToPreview() {
      if (this.isBusy()) return;
      const project = this.projectState;
      if (project.document) delete project.document.confirmed_at;
      this.persist({ ...project, view: "preview" });
    }
    applyTemplate(id) {
      if (this.isBusy()) return;
      const template = extractTemplateById(id, this.state.templates);
      this.persist({ ...this.projectState, selectedTemplate: template.id, contract: extractContractFromTemplate(template), draft: null, meta: null, exportInfo: null, jsonExportInfo: null }, { editing: null, selectedRecords: [], expandedField: null, showAdvanced: false });
    }
    updateContract(patch) {
      const project = this.projectState;
      this.persist({ ...project, contract: { ...project.contract, ...patch }, draft: null, meta: null, exportInfo: null, jsonExportInfo: null });
    }
    updateField(index, patch) {
      const contract = this.projectState.contract;
      const fields = (contract.fields || []).map((field, i) => i === index ? { ...field, ...patch } : field);
      this.updateContract({ fields });
    }
    addField() {
      const contract = this.projectState.contract;
      const existing = new Set((contract.fields || []).map((field) => field.id));
      let number = (contract.fields || []).length + 1;
      let id = `field_${number}`;
      while (existing.has(id)) { number += 1; id = `field_${number}`; }
      this.updateContract({ fields: [...(contract.fields || []), { id, label: `字段 ${number}`, type: "text", required: false, description: "", unit: "" }] });
      this.setState({ expandedField: id });
    }
    removeField(index) {
      const contract = this.projectState.contract;
      const fields = contract.fields || [];
      if (fields.length <= 1) {
        this.toast(this.t("contract.needField", "至少保留一个字段；每个字段都需要名称。"), "warn");
        return;
      }
      const removed = fields[index];
      this.updateContract({ fields: fields.filter((_, i) => i !== index) });
      if (this.state.expandedField === removed?.id) this.setState({ expandedField: null });
    }
    contractProblem(contract) {
      if (!String(contract?.goal || "").trim()) return this.t("contract.goalRequired", "请先明确提取目标；无明确目标不生成。");
      const fields = Array.isArray(contract?.fields) ? contract.fields : [];
      if (fields.length === 0 || fields.some((field) => !String(field.label || "").trim())) return this.t("contract.needField", "至少保留一个字段；每个字段都需要名称。");
      if (fields.some((field) => field.type === "enum" && (!Array.isArray(field.options) || field.options.length === 0))) return "枚举字段至少需要一个允许值。";
      return "";
    }
    async handleRun(isRerun = false) {
      if (this.isBusy()) return;
      const project = this.projectState;
      if (!project.document?.confirmed_at) {
        this.toast(this.t("contract.needConfirm", "请先确认解析文本。"), "warn");
        return;
      }
      const contract = isRerun ? { ...project.contract, supplement: String(this.state.supplement || "").trim() } : project.contract;
      const problem = this.contractProblem(contract);
      if (problem) {
        this.toast(problem, "warn");
        return;
      }
      if (isRerun && project.draft && !window.confirm(this.t("result.rerunConfirm", "重跑会替换当前提取结果和人工修改，是否继续？"))) return;
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("contract.needModel", "请先在 DSH 中配置可用模型。"), "error");
        return;
      }
      this.setState({ busy: "extract", error: "" });
      try {
        const result = await apiFetch("/extract/run", { method: "POST", body: { document: project.document, contract, provider: model.provider, model: model.model } });
        const next = { ...this.projectState, contract: result.draft?.contract || contract, draft: result.draft, meta: result.draft?.meta || result.meta || null, exportInfo: null, jsonExportInfo: null, view: "result" };
        this.persist(next, { busy: "", error: "", editing: null, selectedRecords: [], supplement: "" });
        this.toast(this.t("toast.done", "提取完成。请逐条核对原文依据，再确认导出。"), "success");
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "", error: error.message });
        this.toast(this.t("toast.extractFailed", "提取失败：{message}").replace("{message}", error.message), "error");
      }
    }
    applyDocType(code) {
      if (this.isBusy()) return;
      const entry = this.docTypeEntry(String(code || ""));
      const project = this.projectState;
      if (!entry || project.docType === entry.code) return;
      this.persist({
        ...project,
        docType: entry.code,
        target: entry.defaultTarget || "",
        textResult: null,
        meta: null,
        exportInfo: null,
        jsonExportInfo: null
      }, { error: "", editing: null, selectedRecords: [] });
    }
    updateTextTarget(value) {
      if (this.isBusy()) return;
      const project = this.projectState;
      this.persist({
        ...project,
        target: String(value || "").slice(0, 500),
        textResult: null,
        meta: null,
        exportInfo: null,
        jsonExportInfo: null
      }, { error: "" });
    }
    async handleRunText() {
      if (this.isBusy()) return;
      const project = this.projectState;
      if (!project.document?.confirmed_at) {
        this.toast(this.t("contract.needConfirm", "请先确认解析文本。"), "warn");
        return;
      }
      const target = String(project.target || "").trim();
      if (!target) {
        this.toast(project.docType === "G"
          ? this.t("docType.needCustomTarget", "通用文本/自定义需要填写提取目标。")
          : this.t("docType.needTarget", "请填写提取目标。"), "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("contract.needModel", "请先在 DSH 中配置可用模型。"), "error");
        return;
      }
      if (project.textResult && !window.confirm(this.t("docType.changeConfirm", "重新提取会替换当前文本结果和手动修改，是否继续？"))) return;
      this.setState({ busy: "extractText", error: "" });
      try {
        const response = await apiFetch("/extract/text/run", {
          method: "POST",
          body: {
            document: project.document,
            docType: project.docType || EXTRACT_TEXT_DEFAULT_DOC_TYPE,
            target,
            provider: model.provider,
            model: model.model
          }
        });
        const result = response?.result;
        if (!result || typeof result.text !== "string") throw new Error("服务端没有返回有效的提取文本。");
        const next = {
          ...this.projectState,
          extractMode: "text",
          docType: result.docType || project.docType || EXTRACT_TEXT_DEFAULT_DOC_TYPE,
          target: result.target || target,
          draft: null,
          textResult: result,
          meta: response.meta || result.meta || null,
          exportInfo: null,
          jsonExportInfo: null,
          view: "result"
        };
        this.persist(next, { busy: "", error: "", editing: null, selectedRecords: [], supplement: "" });
        this.toast(this.t("docType.done", "提取完成。请核对“未找到”和 [待确认] 项；可复制文本或保存 PDF。"), "success");
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "", error: error.message });
        this.toast(this.t("docType.failed", "提取失败：{message}").replace("{message}", error.message), "error");
      }
    }
    handleTextResultChange(value) {
      const project = this.projectState;
      if (!project.textResult) return;
      this.persist({
        ...project,
        textResult: { ...project.textResult, text: value, edited: true },
        exportInfo: null
      });
    }
    async handleConsolidateText() {
      if (this.isBusy()) return;
      const project = this.projectState;
      const result = project.textResult;
      const text = String(result?.text || "").trim();
      if (!result || !text) {
        this.toast(this.t("textResult.empty", "当前提取文本为空，无法保存 PDF。"), "warn");
        return;
      }
      const model = this.currentModel();
      if (!model) {
        this.toast(this.t("contract.needModel", "请先在 DSH 中配置可用模型。"), "error");
        return;
      }
      if (!window.confirm(this.t("textResult.consolidateConfirm", "整理会用一份合并后的结果替换当前文本框，并再调用 1 次模型；手动修改不会保留。继续吗？"))) return;
      this.setState({ busy: "consolidate", error: "" });
      try {
        const response = await apiFetch("/extract/text/consolidate", {
          method: "POST",
          body: {
            text,
            docType: result.docType || project.docType || EXTRACT_TEXT_DEFAULT_DOC_TYPE,
            target: result.target || project.target || "",
            provider: model.provider,
            model: model.model
          }
        });
        const consolidated = response?.result;
        if (!consolidated || typeof consolidated.text !== "string") throw new Error("服务端没有返回整理后的文本。");
        const previousMeta = result.meta || project.meta || {};
        const nextMeta = response.meta || consolidated.meta || {};
        const mergeCalls = Number(nextMeta.calls) || 0;
        const combinedMeta = {
          ...previousMeta,
          ...nextMeta,
          chunks: Number(previousMeta.chunks) || 0,
          chunkCalls: Number(previousMeta.chunkCalls ?? previousMeta.chunks ?? 0),
          calls: (Number(previousMeta.calls) || 0) + mergeCalls,
          mergeCalls: (Number(previousMeta.mergeCalls) || 0) + mergeCalls,
          retries: (Number(previousMeta.retries) || 0) + (Number(nextMeta.retries) || 0),
          durationMs: (Number(previousMeta.durationMs) || 0) + (Number(nextMeta.durationMs) || 0),
          merge: nextMeta.merge || { attempted: true, applied: true, skipped: "", calls: mergeCalls },
          mergeOnly: false
        };
        const nextResult = {
          ...result,
          ...consolidated,
          document: result.document,
          meta: combinedMeta,
          edited: false
        };
        this.persist({ ...project, textResult: nextResult, meta: combinedMeta, exportInfo: null, jsonExportInfo: null }, { busy: "", error: "", editing: null, selectedRecords: [], supplement: "" });
        this.toast(this.t("textResult.consolidated", "已整理为一份精简结果；没有重跑分块提取。"), "success");
        if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "", error: error.message });
        this.toast(this.t("textResult.consolidateFailed", "整理失败：{message}，当前文本框未被替换。").replace("{message}", error.message), "error");
      }
    }
    async handleCopyText() {
      const text = String(this.projectState.textResult?.text || "");
      if (!text.trim()) {
        this.toast(this.t("textResult.empty", "当前提取文本为空，无法保存 PDF。"), "warn");
        return;
      }
      try {
        if (window.navigator?.clipboard?.writeText) {
          await window.navigator.clipboard.writeText(text);
        } else if (document?.body) {
          const area = document.createElement("textarea");
          area.value = text;
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          const copied = document.execCommand("copy");
          area.remove();
          if (!copied) throw new Error("copy command was rejected");
        } else {
          throw new Error("clipboard is unavailable");
        }
        this.toast(this.t("textResult.copied", "已复制当前提取文本。"), "success");
      } catch {
        this.toast(this.t("textResult.copyFailed", "无法写入剪贴板，请手动选择文本。"), "warn");
      }
    }
    async handleExportTextPdf() {
      if (this.isBusy()) return;
      const project = this.projectState;
      const result = project.textResult;
      const text = String(result?.text || "");
      if (!result || !text.trim()) {
        this.toast(this.t("textResult.empty", "当前提取文本为空，无法保存 PDF。"), "warn");
        return;
      }
      this.setState({ pdfBusy: true });
      this.toast(this.t("result.exporting", "正在排版 PDF…"), "info");
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 50));
        const pages = renderExtractTextReport(project, result, {
          modelLabel: result.meta?.provider ? this.modelDisplayName(result.meta.provider, result.meta.model) : "未记录",
          generatedAt: result.meta?.generatedAt || project.updatedAt
        });
        const name = project.document?.name || "信息提取";
        const response = await apiFetch("/extract/text/export/pdf", {
          method: "POST",
          body: { text, pages, title: `${name} · 信息提取`, subject: name }
        });
        this.persist({ ...this.projectState, exportInfo: response.export }, { pdfBusy: false });
        this.toast(this.t("result.pdfDone", "PDF 已保存（{pages} 页）：{path}").replace("{pages}", String(response.export.pages || 0)).replace("{path}", response.export.path || ""), "success");
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ pdfBusy: false });
        this.toast(this.t("toast.exportPdfFailed", "PDF 导出失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async applyReviewedDraft(draft) {
      this.persist({ ...this.projectState, draft, exportInfo: null, jsonExportInfo: null }, { editing: null, selectedRecords: [], error: "" });
      if (draft.review?.passed) this.toast(this.t("toast.reviewUpdated", "已保存修改并重新校验。"), "success");
      else this.toast(this.t("result.reviewFailed", "复核未通过，暂不可导出：{n} 个阻断问题。").replace("{n}", String(draft.review?.errors || 0)), "warn");
    }
    async runReview(records) {
      if (this.isBusy()) return;
      const project = this.projectState;
      this.setState({ busy: "review" });
      try {
        const result = await apiFetch("/extract/review", { method: "POST", body: { document: project.document, contract: project.contract, draft: { ...project.draft, records, human_confirmed: false, confirmed_at: null } } });
        await this.applyReviewedDraft(result.draft);
      } catch (error) {
        if (this.mounted) this.toast(this.t("toast.extractFailed", "提取失败：{message}").replace("{message}", error.message), "error");
      } finally {
        if (this.mounted) this.setState({ busy: "" });
      }
    }
    startEdit(record, field) {
      if (this.isBusy()) return;
      this.setState({ editing: { recordId: record.record_id, fieldId: field.id }, editValue: exEditValue(field, field.value), editQuote: field.source_quote || (field.candidates?.[0]?.source_quote || "") });
    }
    cancelEdit() {
      this.setState({ editing: null, editValue: "", editQuote: "" });
    }
    async saveEdit(recordId, fieldId) {
      const project = this.projectState;
      const record = project.draft?.records?.find((item) => item.record_id === recordId);
      const field = record?.fields?.[fieldId];
      if (!field) return;
      const value = exParseEditValue(field, this.state.editValue);
      const quote = String(this.state.editQuote || "").trim();
      const nextField = {
        ...field,
        status: "found",
        value,
        source_quote: quote,
        sources: [{ value, source_quote: quote, source_location: field.source_location }],
        citation_status: "unverified"
      };
      delete nextField.candidates;
      const records = project.draft.records.map((item) => item.record_id !== recordId ? item : { ...item, fields: { ...item.fields, [fieldId]: nextField } });
      this.setState({ busy: "review" });
      try {
        const result = await apiFetch("/extract/review", { method: "POST", body: { document: project.document, contract: project.contract, draft: { ...project.draft, records, human_confirmed: false, confirmed_at: null } } });
        await this.applyReviewedDraft(result.draft);
      } catch (error) {
        if (this.mounted) this.toast(this.t("toast.extractFailed", "提取失败：{message}").replace("{message}", error.message), "error");
      } finally {
        if (this.mounted) this.setState({ busy: "" });
      }
    }
    async useCandidate(recordId, fieldId, candidate) {
      if (this.isBusy()) return;
      const project = this.projectState;
      const records = project.draft.records.map((record) => {
        if (record.record_id !== recordId) return record;
        const field = record.fields[fieldId];
        const candidateSources = Array.isArray(candidate.sources) && candidate.sources.length
          ? candidate.sources.map((source) => ({ ...source, value: candidate.value }))
          : [{ value: candidate.value, source_quote: candidate.source_quote, source_location: candidate.source_location, citation_status: candidate.citation_status }];
        return { ...record, fields: { ...record.fields, [fieldId]: { ...field, status: "found", value: candidate.value, source_quote: candidate.source_quote, source_location: candidate.source_location, candidates: undefined, sources: candidateSources, citation_status: candidate.citation_status } } };
      });
      await this.runReview(records);
    }
    async markNotMentioned(recordId, fieldId) {
      if (this.isBusy()) return;
      const project = this.projectState;
      const records = project.draft.records.map((record) => {
        if (record.record_id !== recordId) return record;
        const field = record.fields[fieldId];
        const missing = { id: field.id, label: field.label, type: field.type, required: field.required, status: "not_mentioned", value: null, source_quote: null, source_location: null, citation_status: "not_applicable", sources: [] };
        return { ...record, fields: { ...record.fields, [fieldId]: missing } };
      });
      await this.runReview(records);
    }
    async deleteRecord(recordId) {
      if (this.isBusy()) return;
      const project = this.projectState;
      const records = project.draft?.records || [];
      if (records.length <= 1) {
        this.toast(this.t("toast.lastRecord", "至少保留一条记录；可将字段设为未提及，或重新开始。"), "warn");
        return;
      }
      await this.runReview(records.filter((record) => record.record_id !== recordId));
      this.toast(this.t("toast.deleted", "已删除记录并重新校验。"), "success");
    }
    toggleSelected(recordId) {
      if (this.isBusy()) return;
      const selected = this.state.selectedRecords.includes(recordId) ? this.state.selectedRecords.filter((id) => id !== recordId) : [...this.state.selectedRecords, recordId];
      this.setState({ selectedRecords: selected });
    }
    async mergeSelected() {
      if (this.isBusy()) return;
      if (this.state.selectedRecords.length < 2) {
        this.toast(this.t("result.needMerge", "请至少选择两条记录。"), "warn");
        return;
      }
      const project = this.projectState;
      this.setState({ busy: "merge" });
      try {
        const result = await apiFetch("/extract/merge", { method: "POST", body: { document: project.document, contract: project.contract, draft: project.draft, record_ids: this.state.selectedRecords } });
        await this.applyReviewedDraft(result.draft);
        this.toast(this.t("result.merged", "已合并；请核对合并后的冲突项。"), "success");
      } catch (error) {
        if (this.mounted) this.toast(this.t("toast.extractFailed", "提取失败：{message}").replace("{message}", error.message), "error");
      } finally {
        if (this.mounted) this.setState({ busy: "" });
      }
    }
    confirmResult() {
      if (this.isBusy()) return;
      const draft = this.projectState.draft;
      if (!draft?.review?.passed) {
        this.toast(this.t("result.reviewFailed", "复核未通过，暂不可导出：{n} 个阻断问题。").replace("{n}", String(draft?.review?.errors || 0)), "error");
        return;
      }
      const next = { ...draft, human_confirmed: true, confirmed_at: nowIso() };
      this.persist({ ...this.projectState, draft: next });
      this.toast(this.t("result.confirmedToast", "已确认当前结果，可以导出 JSON 或 PDF。"), "success");
    }
    async handleRevalidate() {
      if (this.isBusy()) return;
      const project = this.projectState;
      if (!project.draft?.records) {
        this.toast(this.t("result.notYet", "报告尚未生成。"), "warn");
        return;
      }
      this.setState({ busy: "review", error: "" });
      try {
        const result = await apiFetch("/extract/review", { method: "POST", body: { document: project.document, contract: project.draft.contract || project.contract, draft: project.draft } });
        this.persist({ ...project, draft: result.draft, exportInfo: null, jsonExportInfo: null }, { busy: "", editing: null, selectedRecords: [], error: "" });
        const errors = result.draft.review?.errors || 0;
        if (result.draft.review?.passed) this.toast(this.t("result.revalidated", "已按最新规则重新校验，当前结果通过。"), "success");
        else this.toast(this.t("result.revalidateStillFailed", "已重新校验，仍有 {n} 个阻断问题需要处理。").replace("{n}", String(errors)), "warn");
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "", error: error.message });
        this.toast(this.t("toast.extractFailed", "提取失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleExportJson() {
      if (this.isBusy()) return;
      const project = this.projectState;
      const draft = project.draft;
      if (!draft?.human_confirmed || !draft?.review?.passed) {
        this.toast(this.t("result.exportBlocked", "请先通过校验并点击“确认结果可导出”。"), "warn");
        return;
      }
      this.setState({ busy: "json" });
      try {
        const result = await apiFetch("/extract/export/json", { method: "POST", body: { document: project.document, contract: project.contract, draft } });
        const blob = new Blob([JSON.stringify(result.content, null, 2)], { type: "application/json;charset=utf-8" });
        downloadBlob(blob, result.name);
        this.persist({ ...this.projectState, jsonExportInfo: { name: result.name, exportedAt: nowIso() } }, { busy: "" });
        this.toast(this.t("result.jsonDone", "JSON 已下载：{name}").replace("{name}", result.name), "success");
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ busy: "" });
        this.toast(this.t("toast.exportJsonFailed", "JSON 导出失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleExportPdf() {
      if (this.isBusy()) return;
      const project = this.projectState;
      const draft = project.draft;
      if (!draft?.human_confirmed || !draft?.review?.passed) {
        this.toast(this.t("result.exportBlocked", "请先通过校验并点击“确认结果可导出”。"), "warn");
        return;
      }
      this.setState({ pdfBusy: true });
      this.toast(this.t("result.exporting", "正在排版 PDF…"), "info");
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 50));
        const pages = renderExtractReport(project, draft, { modelLabel: draft.meta?.provider ? this.modelDisplayName(draft.meta.provider, draft.meta.model) : "未记录", generatedAt: draft.meta?.generatedAt || project.updatedAt });
        const name = project.document?.name || "信息提取";
        const result = await apiFetch("/extract/export/pdf", { method: "POST", body: { document: project.document, contract: project.contract, draft, pages, title: `${name} · 信息提取`, subject: name } });
        this.persist({ ...this.projectState, exportInfo: result.export }, { pdfBusy: false });
        this.toast(this.t("result.pdfDone", "PDF 已保存（{pages} 页）：{path}").replace("{pages}", String(result.export.pages || 0)).replace("{path}", result.export.path || ""), "success");
      } catch (error) {
        if (!this.mounted) return;
        this.setState({ pdfBusy: false });
        this.toast(this.t("toast.exportPdfFailed", "PDF 导出失败：{message}").replace("{message}", error.message), "error");
      }
    }
    async handleRevealExport() {
      const info = this.projectState.exportInfo;
      if (!info) return;
      try {
        await apiFetch("/export/reveal", { method: "POST", body: { id: info.id } });
        this.toast("已在文件资源管理器中选中 PDF。", "success");
      } catch (error) {
        this.toast(`无法打开文件夹：${error.message}`, "error");
      }
    }
    async handleDownloadExport() {
      const info = this.projectState.exportInfo;
      if (!info) return;
      try {
        const response = await window.fetch(`${API}/export/${info.id}/file`, { credentials: "same-origin" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        downloadBlob(await response.blob(), info.name);
      } catch (error) {
        this.toast(`下载失败：${error.message}`, "error");
      }
    }
    resetProject() {
      const project = this.projectState;
      if (!project.document && !project.draft && project.view === "home") return;
      if (!window.confirm(this.t("restartConfirm", "确定清空当前文档、字段契约、提取结果和导出信息吗？已导出的文件不会被删除。"))) return;
      this.persist(extractFreshProject(), { toast: null, error: "", editing: null, editValue: "", editQuote: "", selectedRecords: [], supplement: "", busy: "", pdfBusy: false });
    }
    goView(view) {
      if (this.isBusy()) return;
      this.persist({ ...this.projectState, view }, { error: "", editing: null, selectedRecords: [] });
      if (this.scrollRef.current) this.scrollRef.current.scrollTop = 0;
    }
    renderHeader() {
      const model = this.currentModel();
      const busy = this.isBusy();
      const available = this.modelList();
      const options = [...available];
      if (model && !options.some((entry) => entry.provider === model.provider && entry.model === model.model)) options.unshift({ provider: model.provider, providerName: model.provider || "当前模型", model: model.model, modelName: model.model });
      const selectedValue = model ? `${model.provider}::${model.model}` : "";
      const project = this.projectState;
      const hasContent = Boolean(project.document || project.draft || project.textResult);
      return h("header", { className: "sh-topbar" },
        h("div", { className: "sh-brand" },
          h("span", { className: "sh-brand-mark" }, h(ExtractBrandIcon, { size: 21 })),
          h("div", { className: "sh-brand-text" },
            h("div", { className: "sh-title-row" }, h("span", { className: "sh-title" }, this.t("title", "文本信息提取")), h("span", { className: "sh-version" }, this.t("badge", "文档 · 字段 · 依据"))),
            h("div", { className: "sh-topbar-sub" }, this.t("subtitle", "按字段契约做定向粗加工，逐条回到原文核对"))
          )
        ),
        this.props.moduleTabs ? this.props.moduleTabs() : null,
        this.props.proxyKeyControl ? this.props.proxyKeyControl() : null,
        h("div", { className: "sh-topbar-actions" },
          h("div", { className: "sh-model-picker" },
            h("span", { className: "sh-model-label" }, this.t("model", "模型")),
            h("select", { className: "sh-select", "aria-label": this.t("model", "模型"), value: selectedValue, onChange: (event) => this.handleModelChange(event), disabled: busy || this.state.catalog.loading || options.length === 0, title: this.state.catalog.reason || this.t("modelHint", "文本提取阶段使用所选 DSH 模型；图片和扫描 PDF 还需要模型支持读图。") },
              options.length === 0 ? h("option", { value: "" }, this.t("noModel", "未发现可用模型")) : null,
              options.map((entry) => h("option", { key: `${entry.provider}::${entry.model}`, value: `${entry.provider}::${entry.model}` }, `${entry.providerName} / ${entry.modelName}`))
            )
          ),
          h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.resetProject(), disabled: !hasContent || busy, title: this.t("restart", "重新开始") },
            h(Icon, { name: "refresh", size: 15 }),
            h("span", null, this.t("restart", "重新开始"))
          )
        )
      );
    }
    renderHome() {
      const busy = this.isBusy();
      return h("div", { className: "shx-home" },
        h("span", { className: "sh-eyebrow" }, this.t("hero.eyebrow", "独立模块 · 先确认原文，再按文献类型提取")),
        h("h1", null, this.t("hero.title", "把文档，提取成带原文依据的轻结构文本。")),
        h("p", null, this.t("hero.body", "选择 TXT、Markdown、DOCX、PDF 文本层或图片，先预览并确认解析文本；再选择文献类型（默认期刊论文 J）和提取目标，按内置字段模板输出轻结构纯文本。找不到写“未找到”，模糊处标 [待确认]；长文自动分块后合并，导出 PDF 不重跑模型。")),
        h("button", {
          type: "button", className: `shx-dropzone${busy ? " disabled" : ""}${this.state.dragOver ? " drag" : ""}`, disabled: busy,
          onClick: () => this.openFilePicker(),
          onDragOver: (event) => { event.preventDefault(); event.stopPropagation(); if (!this.state.dragOver) this.setState({ dragOver: true }); },
          onDragLeave: () => { if (this.state.dragOver) this.setState({ dragOver: false }); },
          onDrop: (event) => { event.stopPropagation(); this.handleDrop(event); }
        },
          h("span", { style: { color: "var(--dsw-alias-brand-primary)" } }, this.state.busy === "parse" ? h(Icon, { name: "refresh", size: 30, className: "sh-spin" }) : h(Icon, { name: "upload", size: 30 })),
          h("span", null,
            h("strong", null, this.state.busy === "parse" ? "正在解析文档…" : this.t("hero.upload", "选择文档或图片")),
            h("span", null, this.t("hero.formats", "支持 TXT / MD / DOCX / PDF 文本层 / PNG / JPG / WebP · 单文件最大 25 MB"))
          )
        ),
        h("div", { className: "shx-chips" },
          h("span", { className: "shx-chip brand" }, h(Icon, { name: "check", size: 12 }), this.t("hero.supported", "解析后可编辑确认")),
          h("span", { className: "shx-chip" }, "先确认文本"),
          h("span", { className: "shx-chip" }, "默认期刊论文(J)"),
          h("span", { className: "shx-chip" }, "按类型切字段"),
          h("span", { className: "shx-chip" }, "找不到写未找到"),
          h("span", { className: "shx-chip" }, "模糊标 [待确认]"),
          h("span", { className: "shx-chip" }, "PDF 不重跑模型")
        ),
        h("p", { className: "sh-hint" }, this.t("hero.dragHint", "也可以把文件或图片拖到页面任意位置")),
        this.state.error ? h("div", { className: "shx-alert error", role: "alert" }, h(Icon, { name: "alert", size: 16 }), h("span", null, this.state.error)) : null,
        h("div", { className: "shx-home-note" }, h(Icon, { name: "shield", size: 16 }), h("span", null, this.t("hero.privacy", "文档正文和图片会发送给所选模型服务用于解析/提取。本模块为保留作者、机构等字段，不会自动改写原文中的姓名；上传前请自行移除不希望发送的敏感信息。"))),
        h("div", { className: "shx-home-note" }, h(Icon, { name: "info", size: 16 }), h("span", null, this.t("hero.limit", "首版聚焦论文、研报等干净文本的定向粗加工；不承诺扫描件精度、复杂表格、公式、跨文档结论或预测。")))
      );
    }
    renderBlock(block, index) {
      const meta = [];
      if (block.page != null) meta.push(this.t("parse.page", "第 {n} 页").replace("{n}", String(block.page)));
      if (block.paragraph != null) meta.push(this.t("parse.paragraph", "第 {n} 段").replace("{n}", String(block.paragraph)));
      meta.push(`块 ${block.id}`);
      if (block.section) meta.push(block.section);
      if (block.type === "heading") {
        return h("div", { className: "shx-block", key: block.id || index },
          h("div", { className: "shx-block-meta" }, meta.map((item, i) => h("span", { className: "shx-chip", key: i }, item))),
          h(block.level === 1 ? "h3" : "h4", null, block.text)
        );
      }
      if (block.type === "table") {
        const rows = Array.isArray(block.rows) ? block.rows : [];
        return h("div", { className: "shx-block", key: block.id || index },
          h("div", { className: "shx-block-meta" }, meta.map((item, i) => h("span", { className: "shx-chip", key: i }, item)), h("span", { className: "shx-chip brand" }, `表格 · ${block.column_count || rows[0]?.length || 0} 列`)),
          h("div", { className: "shx-table-wrap" },
            h("table", { className: "shx-table" },
              h("thead", null, h("tr", null, (rows[0] || []).map((cell, i) => h("th", { key: i }, cell)))),
              h("tbody", null, rows.slice(1).map((row, r) => h("tr", { key: r }, row.map((cell, c) => h("td", { key: c }, cell)))))
            )
          )
        );
      }
      return h("div", { className: "shx-block", key: block.id || index },
        h("div", { className: "shx-block-meta" }, meta.map((item, i) => h("span", { className: "shx-chip", key: i }, item))),
        h("p", null, block.text)
      );
    }
    renderPreview() {
      const project = this.projectState;
      const doc = project.document || {};
      const busy = this.isBusy();
      const stats = doc.stats || {};
      const blocks = Array.isArray(doc.blocks) ? doc.blocks : [];
      const warnings = Array.isArray(doc.warnings) ? doc.warnings : [];
      const limitations = Array.isArray(doc.limitations) ? doc.limitations : [];
      const count = String(project.editableText || "").length;
      const kindLabel = { txt: "TXT 文本", md: "Markdown", docx: "DOCX", pdf: "PDF", image: "图片" }[doc.kind] || doc.kind || "文档";
      const sourceLabel = { "text-layer": "PDF 文本层", vision: "视觉模型识别", mixed: "文本层 + 视觉识别", docx: "DOCX 段落/表格", "plain-text": "纯文本", markdown: "Markdown", edited: "人工编辑后重新解析" }[doc.source_mode] || doc.source_mode || "未知";
      return h("div", { className: "sh-content" },
        h("div", { className: "sh-page-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("parse.eyebrow", "STEP 01 · 解析预览")),
            h("h1", null, this.t("parse.title", "先核对解析文本，再开始提取。")),
            h("p", null, this.t("parse.body", "左侧是保留章节、段落、表格与页码/定位的结构化预览；右侧是可编辑文本。你在这里修改并确认的文本，才会成为后续引用校验的原文。"))
          ),
          h("div", { className: "sh-head-actions" },
            h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.openFilePicker(), disabled: busy }, h(Icon, { name: "upload", size: 15 }), this.t("parse.back", "换一份文件"))
          )
        ),
        h("div", { className: "shx-chips" },
          h("span", { className: "shx-chip brand" }, kindLabel),
          h("span", { className: "shx-chip" }, `${this.t("parse.source", "解析来源")}：${sourceLabel}`),
          h("span", { className: "shx-chip" }, this.t("parse.stats", "{chars} 字 · {blocks} 块 · {sections} 个章节 · {tables} 张表").replace("{chars}", String(stats.characters || count)).replace("{blocks}", String(stats.blocks || blocks.length)).replace("{sections}", String(stats.sections || 0)).replace("{tables}", String(stats.tables || 0))),
          doc.source_mode === "vision" || doc.source_mode === "mixed" ? h("span", { className: "shx-chip warn" }, this.t("parse.scanned", "扫描/图片提示")) : null
        ),
        warnings.length ? h("div", { className: "shx-alert warn", role: "status" }, h(Icon, { name: "alert", size: 16 }), h("div", null, h("strong", null, this.t("parse.scanned", "扫描/图片提示")), h("ul", null, warnings.map((item, i) => h("li", { key: i }, item))))) : null,
        limitations.length ? h("div", { className: "shx-alert" }, h(Icon, { name: "info", size: 16 }), h("div", null, h("strong", null, this.t("parse.limitations", "解析限制与提示")), h("ul", null, limitations.map((item, i) => h("li", { key: i }, item))))) : null,
        this.state.error ? h("div", { className: "shx-alert error", role: "alert" }, h(Icon, { name: "alert", size: 16 }), h("span", null, this.state.error)) : null,
        h("div", { className: "shx-split" },
          h("div", { className: "sh-card" },
            h("div", { className: "sh-card-head" },
              h("div", { className: "sh-card-title" }, h(Icon, { name: "file", size: 16 }), this.t("parse.preview", "结构化预览")),
              h("span", { className: "shx-chip" }, `${blocks.length} 块`)
            ),
            h("div", { className: "shx-preview-scroll" },
              blocks.slice(0, 240).map((block, index) => this.renderBlock(block, index)),
              blocks.length > 240 ? h("div", { className: "sh-hint" }, this.t("parse.more", "仅预览前 240 块，完整内容见右侧文本。")) : null
            )
          ),
          h("div", { className: "sh-card" },
            h("div", { className: "sh-card-head" },
              h("div", { className: "sh-card-title" }, h(Icon, { name: "file", size: 16 }), this.t("parse.editable", "解析文本（可编辑）")),
              h("span", { className: "shx-chip" }, `${count} 字`)
            ),
            h("div", { className: "sh-hint", style: { marginBottom: 8 } }, this.t("parse.editHint", "可修改识别错的字、删去无关页眉或修正表格。点击“保存修改并重新解析”后才会更新左侧预览与定位。")),
            h("textarea", {
              className: "sh-textarea shx-textarea tall",
              value: project.editableText || "",
              "aria-label": this.t("parse.editable", "解析文本（可编辑）"),
              disabled: busy,
              spellCheck: false,
              onChange: (event) => this.updateEditableText(event.target.value)
            }),
            h("div", { className: "sh-hint", style: { margin: "8px 0" } }, project.editDirty ? this.t("parse.edited", "文本已修改，请保存并重新解析后再确认。") : "文本与结构化预览一致。确认后才会进入字段契约，后续引用以确认文本为准。"),
            h("div", { className: "sh-actionbar" },
              h("button", { type: "button", className: "sh-btn", onClick: () => this.reparseText(false), disabled: busy || count < 2 || !project.editDirty }, this.state.busy === "reparse" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "refresh", size: 15 }), this.t("parse.reparse", "保存修改并重新解析")),
              h("button", { type: "button", className: "sh-btn primary", onClick: () => this.confirmPreview(), disabled: busy || count < 2 }, this.state.busy === "confirm" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "check", size: 15 }), this.state.busy === "confirm" ? this.t("parse.confirming", "正在确认…") : this.t("parse.confirm", "确认解析文本，下一步"))
            )
          )
        )
      );
    }
    renderTextSetup() {
      const project = this.projectState;
      const busy = this.isBusy();
      const types = this.docTypeList();
      const current = this.docTypeEntry(project.docType || EXTRACT_TEXT_DEFAULT_DOC_TYPE);
      const fields = Array.isArray(current.fields) ? current.fields : [];
      const target = String(project.target || "");
      const model = this.currentModel();
      let problem = "";
      if (!project.document?.confirmed_at) problem = this.t("contract.needConfirm", "请先确认解析文本。");
      else if (!target.trim()) problem = current.code === "G"
        ? this.t("docType.needCustomTarget", "通用文本/自定义需要填写提取目标。")
        : this.t("docType.needTarget", "请填写提取目标。");
      else if (!model) problem = this.t("contract.needModel", "请先在 DSH 中配置可用模型。");
      const step = (number, label) => h("div", { className: "shx-panel-title" }, h("span", { className: "shx-stepnum" }, String(number)), label);
      return h("div", { className: "sh-content" },
        h("div", { className: "sh-page-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("docType.eyebrow", "STEP 02 · 文献类型")),
            h("h1", null, this.t("docType.title", "选择文献类型和提取目标")),
            h("p", null, this.t("docType.body", "同一个 extract_text 入口会按文献类型动态套字段模板。默认期刊论文(J)；没有合适类型时选“通用文本/自定义”，再自己写提取目标。"))
          ),
          h("div", { className: "sh-head-actions" },
            h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.goView("preview"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("contract.back", "返回解析预览"))
          )
        ),
        h("div", { className: "shx-setup" },
          h("div", { className: "shx-docstrip" },
            h(Icon, { name: "file", size: 14 }),
            h("span", null, "已确认原文"),
            h("strong", null, project.document?.name || "未命名文档"),
            h("span", null, `· ${project.document?.stats?.characters || 0} 字 · ${project.document?.stats?.blocks || 0} 块`)
          ),
          this.state.error ? h("div", { className: "shx-alert error", role: "alert" }, h(Icon, { name: "alert", size: 16 }), h("span", null, this.state.error)) : null,
          this.state.docTypeError ? h("div", { className: "shx-alert error", role: "alert" },
            h(Icon, { name: "alert", size: 16 }),
            h("div", null,
              h("strong", null, this.t("docType.loadFailed", "类型模板加载失败：{message}").replace("{message}", this.state.docTypeError)),
              h("div", { style: { marginTop: 7 } },
                h("button", { type: "button", className: "sh-btn small", onClick: () => this.refreshDocTypes(), disabled: busy || this.state.docTypesBusy },
                  this.state.docTypesBusy ? h(Icon, { name: "refresh", size: 13, className: "sh-spin" }) : h(Icon, { name: "refresh", size: 13 }),
                  this.t("docType.retry", "重试")
                )
              )
            )
          ) : null,
          h("section", { className: "shx-panel", "aria-label": this.t("docType.typeShort", "文献类型") },
            step(1, this.t("docType.typeShort", "文献类型")),
            h("div", { className: "shx-panel-note", style: { marginTop: 7 } }, this.t("docType.typeHint", "切换类型会同步替换默认提取目标和字段模板；字段模板只读，不会另存一份配置。")),
            h("select", {
              className: "sh-select shx-doctype-select",
              value: current.code,
              disabled: busy,
              "aria-label": this.t("docType.typeShort", "文献类型"),
              onChange: (event) => this.applyDocType(event.target.value)
            }, types.map((entry) => h("option", { key: entry.code, value: entry.code }, entry.label)))
          ),
          h("section", { className: "shx-panel", "aria-label": this.t("docType.targetShort", "提取目标") },
            step(2, this.t("docType.targetShort", "提取目标")),
            h("div", { className: "shx-panel-note", style: { marginTop: 7 } }, this.t("docType.targetHint", "目标决定本次关注什么；字段模板决定输出哪些项。通用/自定义必须填写目标。")),
            h("textarea", {
              className: "sh-textarea shx-textarea shx-goal",
              style: { marginTop: 4 },
              value: target,
              maxLength: 500,
              disabled: busy,
              placeholder: this.t("docType.targetPlaceholder", "例如：提取访谈对象、访谈主题、关键观点和原文依据。"),
              "aria-label": this.t("docType.targetShort", "提取目标"),
              onChange: (event) => this.updateTextTarget(event.target.value)
            }),
            !target.trim() && project.document?.confirmed_at ? h("div", { className: "shx-inline-error", role: "status" },
              current.code === "G"
                ? this.t("docType.needCustomTarget", "通用文本/自定义需要填写提取目标。")
                : this.t("docType.needTarget", "请填写提取目标。")
            ) : null
          ),
          h("section", { className: "shx-panel", "aria-label": this.t("docType.fieldsShort", "字段模板（只读）") },
            h("div", { className: "shx-panel-head", style: { marginBottom: 2 } },
              step(3, this.t("docType.fieldsShort", "字段模板（只读）")),
              h("span", { className: "shx-chip" }, String(fields.length))
            ),
            h("div", { className: "shx-panel-note", style: { marginTop: 5 } }, this.t("docType.fieldsHint", "以下字段会原样拼进统一提示词；输出按这个顺序排列。")),
            fields.length ? h("ul", { className: "shx-field-template" },
              fields.map((field, index) => h("li", { key: `${field.label}-${index}` },
                h("strong", null, field.label),
                h("span", null, field.instruction || "")
              ))
            ) : h("div", { className: "shx-panel-note", style: { marginBottom: 0 } },
              this.state.docTypesBusy
                ? this.t("docType.loading", "正在加载类型模板…")
                : this.t("docType.noFields", "类型字段尚未载入。仍可开始提取，服务端会使用同一张权威映射表；也可以先重试加载。")
            )
          ),
          h("div", { className: "shx-runbar" },
            h("div", { className: `shx-runbar-status ${problem ? "blocked" : "ready"}` },
              h(Icon, { name: problem ? "alert" : "check", size: 15 }),
              h("span", null, problem || (fields.length
                ? this.t("docType.ready", "原文已确认，将按“{type}”的 {n} 项字段提取").replace("{type}", current.label).replace("{n}", String(fields.length))
                : this.t("contract.ready", "原文已确认，准备就绪")))
            ),
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleRunText(), disabled: busy || Boolean(problem) || !model },
              this.state.busy === "extractText" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "sparkles", size: 15 }),
              this.state.busy === "extractText" ? this.t("docType.running", "正在分块提取…") : this.t("contract.startShort", "开始提取")
            )
          )
        )
      );
    }
    renderTextResult() {
      const project = this.projectState;
      const result = project.textResult || {};
      const busy = this.isBusy();
      const sections = Array.isArray(result.sections) ? result.sections : [];
      const found = sections.filter((section) => section.status !== "not_found").length;
      const missing = sections.length - found;
      const meta = result.meta || project.meta || {};
      const text = String(result.text || "");
      const typeLabel = result.docTypeLabel || this.docTypeEntry(result.docType || project.docType).label || "未记录";
      const modelLabel = meta.provider ? this.modelDisplayName(meta.provider, meta.model) : "未记录";
      const skippedMerge = meta.merge?.skipped || "";
      const needsConsolidation = Number(meta.chunks) > 1 && meta.merge?.applied !== true && found > 0
        && skippedMerge !== "ONLY_ONE_CONTENT_CHUNK" && skippedMerge !== "MERGE_INPUT_TOO_LONG";
      return h("div", { className: "sh-report" },
        h("div", { className: "sh-report-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("textResult.eyebrow", "STEP 03 · 文本结果")),
            h("h1", null, this.t("result.title", "提取结果")),
            h("p", null, this.t("textResult.goal", "文献类型：{type} · 提取目标：{target}").replace("{type}", typeLabel).replace("{target}", result.target || "—"))
          ),
          h("div", { className: "sh-report-actions" },
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("contract"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("textResult.back", "返回调整类型和目标")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.handleCopyText(), disabled: busy || !text.trim() }, h(Icon, { name: "copy", size: 15 }), this.t("textResult.copy", "复制文本")),
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportTextPdf(), disabled: busy || !text.trim() },
              this.state.pdfBusy ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "download", size: 15 }),
              this.state.pdfBusy ? this.t("result.exporting", "正在排版 PDF…") : this.t("result.exportPdf", "保存 PDF")
            )
          )
        ),
        this.renderSavedBox(),
        h("div", { className: "shx-chips", style: { marginBottom: 8 } },
          h("span", { className: "shx-chip brand" }, `文档：${project.document?.name || "未命名文档"}`),
          h("span", { className: "shx-chip brand" }, typeLabel),
          h("span", { className: "shx-chip" }, `模型：${modelLabel}`),
          h("span", { className: "shx-chip" }, `${meta.chunks || 0} 个分块 · ${meta.calls || 0} 次模型调用`),
          h("span", { className: "shx-chip" }, this.t("textResult.fields", "字段 {total} · 有值 {found} · 未找到 {missing}").replace("{total}", String(sections.length)).replace("{found}", String(found)).replace("{missing}", String(missing)))
        ),
        h("div", { className: "shx-alert warn" }, h(Icon, { name: "alert", size: 16 }), h("div", null,
          h("strong", null, this.t("result.target", "AI 提取，需人工核对")),
          h("div", null, this.t("textResult.disclaimer", "结果只来自已确认的解析文本；程序不会外补知识，也不做语义判断。请人工核对 [待确认] 与原件。"))
        )),
        this.state.error ? h("div", { className: "shx-alert error", role: "alert" }, h(Icon, { name: "alert", size: 16 }), h("span", null, this.state.error)) : null,
        needsConsolidation ? h("div", { className: "shx-alert", role: "status" },
          h(Icon, { name: "info", size: 16 }),
          h("div", { style: { flex: 1 } },
            h("strong", null, this.t("textResult.consolidateTitle", "长文结果还没有最终合并")),
            h("div", { style: { marginTop: 3 } }, this.t("textResult.consolidateHint", "这份长文结果仍是按分块拼接。整理只读取当前文本框，再调用 1 次模型合并去重，不重跑分块；会替换当前文本框，手动修改请先复制。PDF 导出本身不调用模型。")),
            h("div", { style: { marginTop: 8 } },
              h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleConsolidateText(), disabled: busy || !text.trim() },
                this.state.busy === "consolidate" ? h(Icon, { name: "refresh", size: 13, className: "sh-spin" }) : h(Icon, { name: "sparkles", size: 13 }),
                this.state.busy === "consolidate" ? this.t("textResult.consolidating", "正在合并整理…") : this.t("textResult.consolidate", "整理当前结果（再调用 1 次模型）")
              )
            )
          )
        ) : null,
        result.edited ? h("div", { className: "shx-alert", role: "status" }, h(Icon, { name: "info", size: 16 }), h("span", null, this.t("textResult.edited", "文本已手动修改；导出以当前文本框为准，不会重新调用模型。"))) : null,
        h("section", { className: "shx-panel" },
          h("div", { className: "shx-text-result-meta" },
            h("div", { className: "shx-panel-title" }, h(Icon, { name: "file", size: 16 }), this.t("textResult.editLabel", "提取文本（可编辑）")),
            h("span", { className: "shx-chip" }, `${text.length} 字`)
          ),
          h("div", { className: "sh-hint", style: { marginBottom: 8 } }, this.t("textResult.editHint", "可直接修改文本；复制和保存 PDF 都以当前文本框为准，不会重新调用模型。")),
          h("textarea", {
            className: "sh-textarea shx-textarea tall shx-text-result",
            value: text,
            disabled: busy,
            spellCheck: false,
            "aria-label": this.t("textResult.editLabel", "提取文本（可编辑）"),
            onChange: (event) => this.handleTextResultChange(event.target.value)
          })
        ),
        h("div", { className: "sh-report-footer" },
          h("div", { className: "sh-footer-row" },
            h("button", { type: "button", className: "sh-btn", onClick: () => this.handleCopyText(), disabled: busy || !text.trim() }, h(Icon, { name: "copy", size: 15 }), this.t("textResult.copy", "复制文本")),
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportTextPdf(), disabled: busy || !text.trim() },
              this.state.pdfBusy ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "download", size: 15 }),
              this.state.pdfBusy ? this.t("result.exporting", "正在排版 PDF…") : this.t("result.exportPdf", "保存 PDF")
            )
          ),
          h("div", { style: { marginTop: 12 } }, "AI 提取，需人工核对。未找到不补写；[待确认] 需人工核对。"),
          h("div", null, this.t("result.version", "文本信息提取 · 学习助手 v{version}").replace("{version}", EXTRACT_VERSION), " · DSH")
        )
      );
    }
    renderContractField(field, index, busy, fieldCount) {
      const key = field.id || `field_${index}`;
      const expanded = this.state.expandedField === key;
      const label = String(field.label || "").trim();
      const type = field.type || "text";
      return h("div", { className: "shx-field-row", key },
        h("div", { className: "shx-field-row-main" },
          h("label", { className: "shx-required-toggle", title: this.t("contract.requiredShort", "必填") },
            h("input", { type: "checkbox", checked: Boolean(field.required), disabled: busy, onChange: (event) => this.updateField(index, { required: event.target.checked }) }),
            this.t("contract.requiredShort", "必填")
          ),
          h("span", { className: `shx-field-row-label${label ? "" : " empty"}`, title: field.description || label }, label || "未命名字段"),
          h("span", { className: "shx-type-pill" }, exTypeLabel(type)),
          h("button", { type: "button", className: "shx-row-btn", "aria-expanded": expanded, disabled: busy, onClick: () => this.setState({ expandedField: expanded ? null : key }) }, expanded ? this.t("contract.collapse", "收起") : this.t("contract.details", "详情")),
          h("button", { type: "button", className: "shx-row-btn danger", title: this.t("contract.remove", "删除字段"), "aria-label": `${this.t("contract.remove", "删除字段")} ${label}`, disabled: busy || fieldCount <= 1, onClick: () => this.removeField(index) }, h(Icon, { name: "trash", size: 13 }))
        ),
        expanded ? h("div", { className: "shx-field-details" },
          h("div", { className: "shx-field" },
            h("label", null, this.t("contract.fieldName", "名称")),
            h("input", { className: "sh-input", value: field.label || "", disabled: busy, placeholder: "例如：主要发现", onChange: (event) => this.updateField(index, { label: event.target.value }) })
          ),
          h("div", { className: "shx-field" },
            h("label", null, this.t("contract.fieldType", "类型")),
            h("select", { className: "sh-select", value: type, disabled: busy, onChange: (event) => {
              const nextType = event.target.value;
              const patch = { type: nextType };
              if (nextType === "enum" && (!Array.isArray(field.options) || field.options.length === 0)) patch.options = ["选项一", "选项二"];
              if (nextType !== "number") patch.unit = "";
              this.updateField(index, patch);
            } },
              EXTRACT_FIELD_TYPES.map((value) => h("option", { key: value, value }, exTypeLabel(value)))
            )
          ),
          type === "number" ? h("div", { className: "shx-field" },
            h("label", null, this.t("contract.fieldUnit", "单位")),
            h("input", { className: "sh-input", value: field.unit || "", disabled: busy, maxLength: 30, placeholder: "% / 亿元", onChange: (event) => this.updateField(index, { unit: event.target.value }) })
          ) : type === "enum" ? h("div", { className: "shx-field" },
            h("label", null, this.t("contract.fieldOptions", "枚举值")),
            h("input", { className: "sh-input", value: (field.options || []).join("、"), disabled: busy, placeholder: "用顿号或逗号分隔", onChange: (event) => this.updateField(index, { options: event.target.value.split(/[、,，\n]+/).map((item) => item.trim()).filter(Boolean) }) })
          ) : null,
          h("div", { className: "shx-field" },
            h("label", null, this.t("contract.fieldDescription", "说明（可选）")),
            h("input", { className: "sh-input", value: field.description || "", disabled: busy, maxLength: 300, onChange: (event) => this.updateField(index, { description: event.target.value }) })
          )
        ) : null
      );
    }
    renderContract() {
      const project = this.projectState;
      const contract = project.contract || {};
      const fields = Array.isArray(contract.fields) ? contract.fields : [];
      const busy = this.isBusy();
      const templates = this.state.templates || EXTRACT_FALLBACK_TEMPLATES;
      const currentTemplate = extractTemplateById(contract.template_id || project.selectedTemplate || "paper_brief", templates);
      const problem = this.contractProblem(contract);
      const granularity = contract.granularity || "document";
      const outputFormat = contract.output_format || "records";
      const advancedSummary = `${this.t(`contract.granularity.${granularity}`, granularity)} · ${this.t(`contract.output.${outputFormat}`, outputFormat)}${String(contract.supplement || "").trim() ? " · " + this.t("contract.supplement", "补充要求（可选）") : ""}`;
      const step = (number, label) => h("div", { className: "shx-panel-title" }, h("span", { className: "shx-stepnum" }, String(number)), label);
      return h("div", { className: "sh-content" },
        h("div", { className: "sh-page-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("contract.eyebrow", "STEP 02 · 字段契约")),
            h("h1", null, this.t("contract.setupTitle", "设置提取内容")),
            h("p", null, this.t("contract.setupBody", "选一个模板，确认提取目标，就可以开始；字段细节和高级选项按需展开。"))
          ),
          h("div", { className: "sh-head-actions" },
            h("button", { type: "button", className: "sh-btn ghost", onClick: () => this.goView("preview"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("contract.back", "返回解析预览"))
          )
        ),
        h("div", { className: "shx-setup" },
          h("div", { className: "shx-docstrip" },
            h(Icon, { name: "file", size: 14 }),
            h("span", null, "已确认原文"),
            h("strong", null, project.document?.name || "未命名文档"),
            h("span", null, `· ${project.document?.stats?.characters || 0} 字 · ${project.document?.stats?.blocks || 0} 块`)
          ),
          this.state.error ? h("div", { className: "shx-alert error", role: "alert" }, h(Icon, { name: "alert", size: 16 }), h("span", null, this.state.error)) : null,
          h("section", { className: "shx-panel", "aria-label": this.t("contract.templateShort", "选择模板") },
            step(1, this.t("contract.templateShort", "选择模板")),
            h("div", { className: "shx-panel-note", style: { marginTop: 6 } }, this.t("contract.templateHint", "模板只决定初始字段，下面可以随时调整。")),
            h("div", { className: "shx-template-grid", role: "radiogroup", "aria-label": this.t("contract.template", "模板") },
              templates.map((template) => {
                const tag = EXTRACT_TEMPLATE_TAGS[template.id] || [template.description || "", template.description || ""];
                return h("button", {
                  key: template.id, type: "button", role: "radio", "aria-checked": template.id === currentTemplate.id,
                  className: `shx-template-option${template.id === currentTemplate.id ? " active" : ""}`, disabled: busy,
                  onClick: () => this.applyTemplate(template.id)
                }, h("strong", null, template.label), h("span", null, this.t(`contract.templateTag.${template.id}`, tag[0])));
              })
            )
          ),
          h("section", { className: "shx-panel", "aria-label": this.t("contract.goalShort", "提取目标") },
            step(2, this.t("contract.goalShort", "提取目标")),
            h("textarea", { className: "sh-textarea shx-textarea shx-goal", style: { marginTop: 9 }, value: contract.goal || "", placeholder: this.t("contract.goalPlaceholder", "例如：从论文中抽取研究问题、方法、数据与主要结论，供人工核对。"), disabled: busy, maxLength: 300, "aria-label": this.t("contract.goal", "提取目标（必填）"), onChange: (event) => this.updateContract({ goal: event.target.value }) }),
            !String(contract.goal || "").trim() ? h("div", { className: "shx-inline-error", role: "status" }, this.t("contract.goalRequired", "请先明确提取目标；无明确目标不生成。")) : null
          ),
          h("section", { className: "shx-panel", "aria-label": this.t("contract.fieldsShort", "提取字段") },
            h("div", { className: "shx-panel-head", style: { marginBottom: 4 } },
              h("div", { className: "shx-panel-title" }, h("span", { className: "shx-stepnum" }, "3"), this.t("contract.fieldsShort", "提取字段"), h("span", { className: "shx-chip" }, String(fields.length))),
              h("button", { type: "button", className: "sh-btn small", onClick: () => this.addField(), disabled: busy }, h(Icon, { name: "plus", size: 13 }), this.t("contract.add", "添加字段"))
            ),
            h("div", { className: "shx-panel-note" }, this.t("contract.fieldsHint", "勾选“必填”；需要修改时再点“详情”。")),
            h("div", { className: "shx-field-list" }, fields.map((field, index) => this.renderContractField(field, index, busy, fields.length)))
          ),
          h("section", { className: "shx-panel" },
            h("button", { type: "button", className: `shx-advanced-toggle${this.state.showAdvanced ? " open" : ""}`, "aria-expanded": Boolean(this.state.showAdvanced), onClick: () => this.setState({ showAdvanced: !this.state.showAdvanced }) },
              h(Icon, { name: "wrench", size: 14 }),
              h("strong", null, this.t("contract.advanced", "高级选项")),
              h("span", { className: "shx-advanced-summary" }, advancedSummary),
              h(Icon, { name: "chevronDown", size: 14, className: "shx-advanced-arrow" })
            ),
            this.state.showAdvanced ? h("div", { className: "shx-advanced-body" },
              h("div", { className: "sh-grid-2" },
                h("div", { className: "shx-field" },
                  h("label", { htmlFor: "shx-granularity" }, this.t("contract.granularity", "条目粒度")),
                  h("select", { id: "shx-granularity", className: "sh-select", value: granularity, disabled: busy, onChange: (event) => this.updateContract({ granularity: event.target.value }) },
                    EXTRACT_GRANULARITIES.map((value) => h("option", { key: value, value }, this.t(`contract.granularity.${value}`, value)))
                  )
                ),
                h("div", { className: "shx-field" },
                  h("label", { htmlFor: "shx-format" }, this.t("contract.output", "输出格式")),
                  h("select", { id: "shx-format", className: "sh-select", value: outputFormat, disabled: busy, onChange: (event) => this.updateContract({ output_format: event.target.value }) },
                    EXTRACT_OUTPUT_FORMATS.map((value) => h("option", { key: value, value }, this.t(`contract.output.${value}`, value)))
                  )
                )
              ),
              h("div", { className: "shx-field" },
                h("label", { htmlFor: "shx-supplement" }, this.t("contract.supplement", "补充要求（可选）")),
                h("textarea", { id: "shx-supplement", className: "sh-textarea shx-textarea", style: { minHeight: 78 }, value: contract.supplement || "", placeholder: this.t("contract.supplementPlaceholder", "只能进一步限定提取（例如“只关注 2024 年之后的数据，不要概括”）；不得要求编造或放宽原文依据。"), disabled: busy, maxLength: 500, onChange: (event) => this.updateContract({ supplement: event.target.value }) })
              )
            ) : null
          ),
          h("div", { className: "shx-runbar" },
            h("div", { className: `shx-runbar-status ${problem ? "blocked" : "ready"}` },
              h(Icon, { name: problem ? "alert" : "check", size: 15 }),
              h("span", null, problem || `${this.t("contract.ready", "原文已确认，准备就绪")} · ${fields.filter((field) => field.required).length} 个必填字段`)
            ),
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleRun(false), disabled: busy || Boolean(problem) || !this.currentModel() },
              this.state.busy === "extract" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "sparkles", size: 15 }),
              this.state.busy === "extract" ? this.t("contract.running", "正在分块提取与比对…") : this.t("contract.startShort", "开始提取")
            )
          )
        )
      );
    }
    statusChip(field) {
      const status = field.status || "not_mentioned";
      const partial = status === "found" && field.citation_status === "partial";
      const label = partial ? this.t("result.status.partial", "已核实（含待核实来源）") : this.t(`result.status.${status}`, status);
      const tone = status === "found" && field.citation_status === "verified" ? "ok" : status === "not_mentioned" ? "" : status === "conflict" || partial ? "warn" : "err";
      return h("span", { className: `shx-chip ${tone}` }, label);
    }
    renderField(record, field) {
      const busy = this.isBusy();
      const editing = this.state.editing?.recordId === record.record_id && this.state.editing?.fieldId === field.id;
      const candidates = Array.isArray(field.candidates) ? field.candidates : [];
      const sources = Array.isArray(field.sources) && field.sources.length ? field.sources : field.source_quote ? [{ value: field.value, source_quote: field.source_quote, source_location: field.source_location, citation_status: field.citation_status }] : [];
      return h("div", { className: "shx-xfield", key: field.id },
        h("div", { className: "shx-xfield-head" },
          h("span", { className: "shx-xfield-label" }, field.label),
          h("span", { className: "shx-chip" }, field.required ? this.t("contract.required", "必填") : this.t("contract.optional", "可选")),
          this.statusChip(field),
          h("span", { className: "shx-xfield-actions" },
            editing ? null : h("button", { type: "button", className: "sh-btn small ghost", disabled: busy, onClick: () => this.startEdit(record, field) }, h(Icon, { name: "file", size: 12 }), this.t("result.edit", "编辑")),
            editing ? null : field.status !== "not_mentioned" ? h("button", { type: "button", className: "sh-btn small ghost", disabled: busy, onClick: () => this.markNotMentioned(record.record_id, field.id) }, this.t("result.markMissing", "设为未提及")) : null
          )
        ),
        editing ? h("div", null,
          h("div", { className: "shx-field" },
            h("label", null, this.t("result.value", "字段值")),
            h("textarea", { className: "sh-textarea shx-textarea", value: this.state.editValue, disabled: busy, onChange: (event) => this.setState({ editValue: event.target.value }) })
          ),
          field.type === "list" ? h("div", { className: "sh-hint" }, this.t("result.listHint", "列表字段每行一个值")) : null,
          h("div", { className: "shx-field", style: { marginTop: 8 } },
            h("label", null, this.t("result.quote", "原文引用 source_quote")),
            h("textarea", { className: "sh-textarea shx-textarea", value: this.state.editQuote, disabled: busy, onChange: (event) => this.setState({ editQuote: event.target.value }) })
          ),
          h("div", { className: "sh-hint", style: { marginTop: 6 } }, "保存后程序会回到已确认原文逐字比对引用；找不到就标为“依据待核实”并阻止导出。"),
          h("div", { className: "sh-actionbar" },
            h("button", { type: "button", className: "sh-btn small", onClick: () => this.cancelEdit(), disabled: busy }, this.t("result.cancel", "取消")),
            h("button", { type: "button", className: "sh-btn small primary", onClick: () => this.saveEdit(record.record_id, field.id), disabled: busy }, this.t("result.save", "保存并重新校验"))
          )
        ) : field.status === "not_mentioned" ? h("div", { className: "shx-xvalue missing" }, "原文没有写明这个字段；结果保留为 not_mentioned，不推断补写。") : field.status === "conflict" ? h("div", null,
          h("div", { className: "shx-xvalue" }, "同一字段存在多个不同值，程序没有自动覆盖。请核对以下来源，并编辑或采用其中一个候选。"),
          candidates.map((candidate, index) => {
            const candidateSources = Array.isArray(candidate.sources) && candidate.sources.length ? candidate.sources : [candidate];
            const primarySource = candidateSources[0] || candidate;
            const partial = candidate.citation_status === "partial";
            const tone = candidate.citation_status === "verified" ? "ok" : partial ? "warn" : "err";
            const statusLabel = candidate.citation_status === "verified" ? "引用已核实" : partial ? "含待核实来源" : "依据待核实";
            return h("div", { className: "shx-candidate", key: index },
              h("div", { className: "shx-xfield-head" },
                h("span", { className: "shx-xfield-label" }, `候选 ${index + 1}`),
                h("span", { className: `shx-chip ${tone}` }, statusLabel),
                h("span", { className: "shx-chip" }, `${candidateSources.length} 条一致来源`),
                h("span", { className: "shx-xfield-actions" }, h("button", { type: "button", className: "sh-btn small ghost", disabled: busy, onClick: () => this.useCandidate(record.record_id, field.id, candidate) }, "采用此候选"))
              ),
              h("div", { className: "shx-xvalue" }, exValueText(field, candidate.value)),
              h("div", { className: "shx-quote" }, `“${primarySource.source_quote || candidate.source_quote || "—"}”`),
              h("div", { className: "shx-location" }, `${this.t("result.location", "位置")}：${exLocationText(primarySource.source_location || candidate.source_location)}`),
              candidateSources.length > 1 ? h("details", { className: "shx-more-sources" },
                h("summary", null, `查看其余 ${candidateSources.length - 1} 条相同值的来源`),
                candidateSources.slice(1).map((source, sourceIndex) => h("div", { key: sourceIndex },
                  h("div", { className: "shx-quote" }, `“${source.source_quote || "—"}”`),
                  h("div", { className: "shx-location" }, `${this.t("result.location", "位置")}：${exLocationText(source.source_location)} · ${source.citation_status === "verified" ? "已程序比对" : "待核实"}`)
                ))
              ) : null
            );
          })
        ) : h("div", null,
          h("div", { className: `shx-xvalue${field.status === "invalid" ? " missing" : ""}` }, exValueText(field, field.value)),
          field.status === "unverified" ? h("div", { className: "shx-alert error" }, h(Icon, { name: "alert", size: 14 }), h("span", null, this.t("result.unverifiedQuote", "模型给出的引用在原文中找不到完全一致的文本；必须修正引用或设为未提及。"))) : null,
          sources.length ? sources.map((source, index) => h("div", { key: index },
            h("div", { className: "shx-quote" }, `${sources.length > 1 ? `依据 ${index + 1}` : this.t("result.evidence", "原文依据")}：“${source.source_quote || "—"}”`),
            h("div", { className: "shx-location" }, `${this.t("result.location", "位置")}：${exLocationText(source.source_location)} · ${source.citation_status === "verified" ? "已程序比对" : "待核实"}`)
          )) : h("div", { className: "shx-location" }, "没有留下引用；请编辑或设为未提及。")
        )
      );
    }
    renderRecords(draft) {
      const busy = this.isBusy();
      const records = Array.isArray(draft.records) ? draft.records : [];
      if (records.length === 0) return h("div", { className: "shx-alert warn" }, h(Icon, { name: "alert", size: 15 }), h("span", null, this.t("result.noRecords", "没有生成任何记录。请返回调整字段契约后重试。")));
      return h("div", null,
        records.length > 1 ? h("div", { className: "shx-alert" },
          h(Icon, { name: "info", size: 15 }),
          h("div", { style: { flex: 1 } },
            h("div", null, `已选 ${this.state.selectedRecords.length} 条 · ${this.t("result.mergeHint", "合并后保留两组依据；同一字段值不同会标为“待核实”，不会自动覆盖。")}`),
            this.state.selectedRecords.length ? h("div", { style: { marginTop: 6 } }, h("button", { type: "button", className: "sh-btn small", disabled: busy || this.state.selectedRecords.length < 2, onClick: () => this.mergeSelected() }, h(Icon, { name: "copy", size: 13 }), this.t("result.merge", "合并选中条目"))) : null
          )
        ) : null,
        records.map((record, index) => h("div", { className: "shx-record", key: record.record_id || index },
          h("div", { className: "shx-record-head" },
            h("div", { className: "shx-record-title" },
              records.length > 1 ? h("input", { type: "checkbox", checked: this.state.selectedRecords.includes(record.record_id), disabled: busy, "aria-label": this.t("result.select", "选择合并"), onChange: () => this.toggleSelected(record.record_id) }) : null,
              h("span", null, `${this.t("result.record", "记录")} ${index + 1} · ${record.label || record.record_key || "未命名记录"}`)
            ),
            h("button", { type: "button", className: "sh-btn small ghost", disabled: busy || records.length <= 1, onClick: () => this.deleteRecord(record.record_id), title: this.t("result.delete", "删除记录") }, h(Icon, { name: "trash", size: 13 }), this.t("result.delete", "删除记录"))
          ),
          (draft.contract?.fields || []).map((fieldDef) => this.renderField(record, record.fields?.[fieldDef.id] || { ...fieldDef, status: "not_mentioned", value: null, source_quote: null, source_location: null, citation_status: "not_applicable", sources: [] }))
        ))
      );
    }
    renderMatrix(draft) {
      if (draft.contract?.output_format !== "matrix") return null;
      const fields = draft.contract?.fields || [];
      const records = draft.records || [];
      if (!records.length) return null;
      return h("div", { className: "shx-matrix", style: { marginBottom: 14 } },
        h("table", null,
          h("thead", null, h("tr", null, h("th", null, this.t("result.field", "字段")), records.map((record, index) => h("th", { key: record.record_id || index }, `${this.t("result.record", "记录")} ${index + 1} · ${record.label || record.record_key}`)))),
          h("tbody", null, fields.map((field) => h("tr", { key: field.id },
            h("th", null, field.label),
            records.map((record) => {
              const item = record.fields?.[field.id] || { status: "not_mentioned" };
              const evidence = item.status === "found" || item.status === "unverified" ? (item.sources?.[0]?.source_quote || item.source_quote) : item.status === "conflict" ? (item.candidates || []).map((candidate) => candidate.value).join(" / ") : "";
              return h("td", { key: record.record_id },
                h("div", null, exValueText(field, item.value)),
                h("div", { style: { margin: "4px 0" } }, this.statusChip(item)),
                evidence ? h("div", { className: "shx-location" }, `“${evidence}”`) : null
              );
            })
          )))
        )
      );
    }
    renderReview(draft) {
      const issues = Array.isArray(draft.issues) ? draft.issues : [];
      const errors = issues.filter((item) => item.severity === "error");
      const warnings = issues.filter((item) => item.severity !== "error");
      const confirmed = draft.human_confirmed === true;
      const passed = draft.review?.passed === true;
      const className = `shx-alert shx-review ${passed && confirmed ? "ok" : passed ? "warn" : "error"}`;
      const title = !passed ? this.t("result.reviewFailed", "复核未通过，暂不可导出：{n} 个阻断问题。").replace("{n}", String(draft.review?.errors || errors.length)) : confirmed ? this.t("result.confirmed", "已人工确认，可以导出。") : this.t("result.reviewPassed", "程序校验通过，可以人工确认。");
      return h("div", { className }, h(Icon, { name: passed && confirmed ? "check" : "alert", size: 16 }),
        h("div", { style: { flex: 1 } },
          h("strong", null, title),
          h("div", { style: { marginTop: 3 } }, confirmed ? "当前结果已确认。" : this.t("result.needsConfirm", "请逐条核对；修改任何字段后都需要重新确认。")),
          errors.length ? h("div", null, h("strong", { style: { display: "block", marginTop: 8 } }, `${this.t("result.errors", "阻断问题")}（${errors.length}）`), h("ul", null, errors.map((item, index) => h("li", { key: index }, `${item.record_label ? item.record_label + " · " : ""}${item.message}`)))) : null,
          warnings.length ? h("div", null, h("strong", { style: { display: "block", marginTop: 8 } }, `${this.t("result.warnings", "提醒")}（${warnings.length}）`), h("ul", null, warnings.map((item, index) => h("li", { key: index }, `${item.record_label ? item.record_label + " · " : ""}${item.message}`)))) : null,
          !errors.length && !warnings.length ? h("div", null, this.t("result.none", "没有校验问题。")) : null
        )
      );
    }
    renderSavedBox() {
      const info = this.projectState.exportInfo;
      if (!info) return null;
      return h("div", { className: "sh-saved-box" },
        h("div", null,
          h("div", { className: "sh-saved-title" }, h(Icon, { name: "check", size: 15 }), `PDF 已保存 · 共 ${info.pages || 0} 页`),
          h("div", { className: "sh-saved-path" }, this.t("result.savedDir", "保存位置：{path}").replace("{path}", info.path || ""))
        ),
        h("div", { className: "sh-head-actions" },
          h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleRevealExport() }, h(Icon, { name: "folder", size: 14 }), this.t("result.openFolder", "打开所在文件夹")),
          h("button", { type: "button", className: "sh-btn small", onClick: () => this.handleDownloadExport() }, h(Icon, { name: "download", size: 14 }), this.t("result.downloadPdf", "下载 PDF"))
        )
      );
    }
    renderResult() {
      const project = this.projectState;
      const draft = project.draft || {};
      const contract = draft.contract || project.contract || {};
      const busy = this.isBusy();
      const confirmed = draft.human_confirmed === true;
      const passed = draft.review?.passed === true;
      const canExport = passed && confirmed && !busy;
      const stats = draft.review?.stats || {};
      const citations = draft.review?.citations || {};
      const pendingCount = (stats.conflict || 0) + (stats.unverified || 0) + (stats.invalid || 0);
      const computed = Array.isArray(draft.computed) ? draft.computed : [];
      const missing = Array.isArray(draft.not_mentioned) ? draft.not_mentioned : [];
      const meta = draft.meta || project.meta || {};
      return h("div", { className: "sh-report" },
        h("div", { className: "sh-report-head" },
          h("div", null,
            h("span", { className: "sh-eyebrow" }, this.t("result.eyebrow", "STEP 03 · 人工核对")),
            h("h1", null, this.t("result.title", "提取结果")),
            h("p", null, this.t("result.goal", "提取目标：{goal}").replace("{goal}", contract.goal || "—"))
          ),
          h("div", { className: "sh-report-actions" },
            h("button", { type: "button", className: "sh-btn", onClick: () => this.goView("contract"), disabled: busy }, h(Icon, { name: "arrowLeft", size: 15 }), this.t("result.backContract", "返回调整目标")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.handleRevalidate(), disabled: busy }, this.state.busy === "review" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "refresh", size: 15 }), this.t("result.revalidate", "重新校验")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.handleExportJson(), disabled: !canExport }, this.state.busy === "json" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "download", size: 15 }), this.t("result.exportJson", "导出 JSON")),
            h("button", { type: "button", className: "sh-btn primary", onClick: () => this.handleExportPdf(), disabled: !canExport }, this.state.pdfBusy ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "download", size: 15 }), this.state.pdfBusy ? this.t("result.exporting", "正在排版 PDF…") : this.t("result.exportPdf", "保存 PDF"))
          )
        ),
        this.renderSavedBox(),
        h("div", { className: "shx-chips", style: { marginBottom: 8 } },
          h("span", { className: "shx-chip brand" }, `文档：${project.document?.name || "未命名文档"}`),
          h("span", { className: "shx-chip" }, `模型：${meta.provider ? this.modelDisplayName(meta.provider, meta.model) : "未记录"}`),
          h("span", { className: "shx-chip" }, `${meta.chunks || 0} 个分块 · ${meta.calls || 0} 次模型调用`),
          h("span", { className: "shx-chip" }, this.t("result.citationRate", "引用可验证率 {rate}").replace("{rate}", `${Math.round((citations.rate ?? 0) * 100)}%（${citations.verified || 0}/${citations.total || 0}）`)),
          h("span", { className: "shx-chip" }, contract.granularity === "section" ? "按章节" : contract.granularity === "item" ? "按条目" : "整篇一条"),
          h("span", { className: "shx-chip" }, contract.output_format === "matrix" ? "字段对照表" : "条目卡片")
        ),
        h("div", { className: "shx-alert warn" }, h(Icon, { name: "alert", size: 16 }), h("div", null, h("strong", null, this.t("result.target", "AI 提取，需人工核对")), h("div", null, "结果只来自已确认的解析文本；程序比对引用是否逐字存在、字段类型和单位格式，但不判断引用是否在语义上充分支持字段值。"))),
        this.state.error ? h("div", { className: "shx-alert error", role: "alert" }, h(Icon, { name: "alert", size: 16 }), h("span", null, this.state.error)) : null,
        this.renderReview(draft),
        h("div", { className: "shx-summary-grid" },
          h("div", { className: "shx-summary" }, h("strong", null, `${draft.records?.length || 0}`), h("span", null, "提取条目")),
          h("div", { className: "shx-summary" }, h("strong", null, `${stats.found || 0}`), h("span", null, "已核实字段")),
          h("div", { className: "shx-summary" }, h("strong", null, `${stats.not_mentioned || 0}`), h("span", null, "原文未提及")),
          h("div", { className: "shx-summary" }, h("strong", null, `${pendingCount}`), h("span", null, "冲突 / 待核实 / 无效"))
        ),
        computed.length ? h("section", { className: "sh-section" },
          h("div", { className: "sh-section-head" }, h("span", { className: "sh-section-icon" }, h(Icon, { name: "formula", size: 16 })), h("span", { className: "sh-section-title" }, this.t("result.computed", "程序计算"))),
          computed.map((item) => h("div", { className: "shx-alert", key: item.field_id },
            h(Icon, { name: "check", size: 15 }),
            h("span", null, `${item.label}：共 ${item.count} 条 · 合计 ${item.sum}${item.unit ? " " + item.unit : ""} · 平均 ${item.average}${item.unit ? " " + item.unit : ""} · 最小 ${item.min} · 最大 ${item.max}`)
          )),
          h("div", { className: "sh-hint" }, this.t("result.computedNote", "仅使用已核实（found）的数值条目；未提及、冲突、未核实项不参与。"))
        ) : null,
        h("section", { className: "sh-section" },
          h("div", { className: "sh-section-head" },
            h("span", { className: "sh-section-icon" }, h(Icon, { name: "list", size: 16 })),
            h("span", { className: "sh-section-title" }, this.t("result.records", "提取条目")),
            h("span", { className: "sh-section-badge" }, h(Badge, { tone: "brand" }, draft.records?.length || 0))
          ),
          this.renderMatrix(draft),
          this.renderRecords(draft)
        ),
        missing.length ? h("section", { className: "sh-section" },
          h("div", { className: "sh-section-head" }, h("span", { className: "sh-section-icon" }, h(Icon, { name: "alert", size: 16 })), h("span", { className: "sh-section-title" }, this.t("result.notMentionedSummary", "原文未提及项"))),
          h("ul", { className: "sh-list" }, missing.map((item, index) => h("li", { key: index }, `${item.record_label} · ${item.label}（not_mentioned）`)))
        ) : null,
        h("section", { className: "sh-section" },
          h("div", { className: "sh-section-head" }, h("span", { className: "sh-section-icon" }, h(Icon, { name: "refresh", size: 16 })), h("span", { className: "sh-section-title" }, this.t("result.rerunTitle", "补充要求后重新提取"))),
          h("div", { className: "sh-hint" }, this.t("result.rerunHint", "补充要求只能进一步限定目标；重跑会替换当前结果并清除人工确认，请先导出需要保留的内容。")),
          h("textarea", { className: "sh-textarea shx-textarea", value: this.state.supplement, disabled: busy, maxLength: 500, placeholder: "例如：只抽取 2024 年之后的数据；主要发现只保留与成绩有关的两条。", onChange: (event) => this.setState({ supplement: event.target.value }) }),
          h("div", { className: "sh-actionbar" },
            h("span", { className: "sh-hint" }, "重跑仍使用同一文档、同一字段契约；补充要求会随契约发送给模型，但不得放宽原文依据规则。"),
            h("button", { type: "button", className: "sh-btn", disabled: busy, onClick: () => this.handleRun(true) }, this.state.busy === "extract" ? h(Icon, { name: "refresh", size: 15, className: "sh-spin" }) : h(Icon, { name: "sparkles", size: 15 }), this.t("result.rerun", "补充要求并重跑"))
          )
        ),
        h("div", { className: "sh-report-footer" },
          h("div", { className: "sh-footer-row" },
            h("button", { type: "button", className: "sh-btn primary", disabled: busy || !passed || confirmed, onClick: () => this.confirmResult() }, h(Icon, { name: "check", size: 15 }), confirmed ? this.t("result.confirmed", "已人工确认，可以导出。") : this.t("result.confirm", "确认结果可导出")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.handleExportJson(), disabled: !canExport }, h(Icon, { name: "download", size: 15 }), this.t("result.exportJson", "导出 JSON")),
            h("button", { type: "button", className: "sh-btn", onClick: () => this.handleExportPdf(), disabled: !canExport }, h(Icon, { name: "download", size: 15 }), this.t("result.exportPdf", "保存 PDF"))
          ),
          h("div", { style: { marginTop: 12 } }, "AI 提取，需人工核对。原文没有写明的内容以 not_mentioned 保留；冲突项保留多来源且不会自动覆盖。"),
          h("div", null, this.t("result.version", "文本信息提取 · 学习助手 v{version}").replace("{version}", EXTRACT_VERSION), " · DSH")
        )
      );
    }
    render() {
      const project = this.projectState;
      let body;
      if (project.view === "preview" && project.document) body = this.renderPreview();
      else if (project.view === "result" && project.textResult) body = this.renderTextResult();
      else if (project.view === "result" && project.draft) body = this.renderResult();
      else if (project.view === "contract" && project.document && project.extractMode === "structured") body = this.renderContract();
      else if (project.view === "contract" && project.document) body = this.renderTextSetup();
      else body = this.renderHome();
      const toastTone = this.state.toast?.tone || "info";
      const homeDrop = project.view === "home";
      return h("div", {
        className: "sh-page",
        ...(homeDrop ? { onDragOver: (event) => this.homeDragOver(event), onDragLeave: (event) => this.homeDragLeave(event), onDrop: (event) => this.handleDrop(event) } : {})
      },
        h("style", null, CSS + NOTES_CSS + EXTRACT_CSS),
        this.renderHeader(),
        h("input", { ref: this.fileInput, className: "sh-hidden", type: "file", accept: ".txt,.md,.markdown,.docx,.pdf,.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp,application/pdf,text/plain,text/markdown", tabIndex: -1, onChange: (event) => this.handleFileInput(event) }),
        h("div", { className: "sh-main-scroll", ref: this.scrollRef }, body),
        this.state.toast ? h("div", { className: `sh-toast ${toastTone}`, role: "status", "aria-live": "polite" },
          h(Icon, { name: toastTone === "error" || toastTone === "warn" ? "alert" : toastTone === "success" ? "check" : "info", size: 16 }),
          h("span", null, this.state.toast.message)
        ) : null,
        homeDrop && this.state.dragOver ? this.renderDropOverlay("松开以解析这个文件", "TXT / MD / DOCX / PDF / PNG / JPG / WebP") : null
      );
    }
  };
  function ExtractRoot(props) {
    return h(ExtractErrorBoundary, null, h(ExtractPage, { ...props }));
  }
  // ---- One sidebar entry, several modules ---------------------------------
  var STUDY_MODULE_KEY = "dsh.study-helper.active-module.v1";
  function loadStudyModule() {
    try {
      const saved = window.localStorage.getItem(STUDY_MODULE_KEY);
      return ["questions", "notes", "extract"].includes(saved) ? saved : "questions";
    } catch {
      return "questions";
    }
  }
  var ProxyKeyControl = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = { open: false, value: "", hasKey: Boolean(readProxyKey()), error: "", status: "" };
      this.inputRef = React.createRef();
      this.openDialog = this.openDialog.bind(this);
      this.closeDialog = this.closeDialog.bind(this);
      this.saveKey = this.saveKey.bind(this);
      this.clearKey = this.clearKey.bind(this);
    }
    openDialog() {
      this.setState({ open: true, value: "", error: "", status: "" }, () => {
        window.setTimeout(() => {
          try { this.inputRef.current?.focus(); } catch { /* optional focus */ }
        }, 30);
      });
    }
    closeDialog() {
      this.setState({ open: false, value: "", error: "", status: "" });
    }
    saveKey() {
      const value = this.state.value.trim();
      if (!value) {
        this.setState({ error: "请先输入代理密钥。", status: "" });
        return;
      }
      if (value.length > 300) {
        this.setState({ error: "代理密钥过长，请检查是否粘贴正确。", status: "" });
        return;
      }
      if (!writeProxyKey(value)) {
        this.setState({ error: "浏览器本地存储不可用，密钥未保存。", status: "" });
        return;
      }
      notifyProxyKeyChanged();
      this.setState({ value: "", hasKey: true, error: "", status: "已保存，本机已生效；旧密钥不会再显示。" });
    }
    clearKey() {
      if (!writeProxyKey("")) {
        this.setState({ error: "浏览器本地存储不可用，密钥未清除。", status: "" });
        return;
      }
      notifyProxyKeyChanged();
      this.setState({ value: "", hasKey: false, error: "", status: "已清除，之后不再向测试代理发请求，改用原 DSH 模型路径。" });
    }
    render() {
      const hasKey = this.state.hasKey;
      const trigger = h("button", {
        type: "button",
        className: `sh-proxy-key-trigger${hasKey ? " has-key" : ""}`,
        onClick: this.openDialog,
        title: "配置临时测试通道的代理密钥；留空不启用。",
        "aria-haspopup": "dialog",
        "aria-expanded": this.state.open ? "true" : "false"
      },
        h("span", { className: "sh-proxy-key-dot", "aria-hidden": "true" }),
        h("span", null, "代理密钥")
      );
      if (!this.state.open) return trigger;
      return h(Fragment, null,
        trigger,
        h("div", { className: "sh-proxy-key-modal-backdrop", role: "presentation", onClick: this.closeDialog },
          h("div", {
            className: "sh-proxy-key-modal",
            role: "dialog",
            "aria-modal": "true",
            "aria-label": "代理密钥",
            onClick: (event) => event.stopPropagation()
          },
            h("h2", null, "代理密钥"),
            h("p", null, "用于内测测试通道，只保存在本机浏览器，不会写进导出文件、反馈或日志。留空或清除后，不会向测试代理发请求。"),
            h("input", {
              ref: this.inputRef,
              className: "sh-proxy-key-input",
              type: "password",
              autoComplete: "new-password",
              spellCheck: false,
              placeholder: hasKey ? "已保存。重新输入可替换，不会显示旧密钥。" : "输入代理密钥",
              value: this.state.value,
              onChange: (event) => this.setState({ value: event.target.value, error: "" }),
              onKeyDown: (event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  this.saveKey();
                } else if (event.key === "Escape") {
                  this.closeDialog();
                }
              }
            }),
            h("p", { className: `sh-proxy-key-status${this.state.error ? " error" : ""}` },
              this.state.error || this.state.status || (hasKey ? "当前状态：已配置，模型请求走测试代理。" : "当前状态：未配置，使用原 DSH 模型路径。")
            ),
            h("div", { className: "sh-proxy-key-actions" },
              hasKey ? h("button", { type: "button", className: "sh-btn ghost", onClick: this.clearKey }, "清除已保存") : null,
              h("button", { type: "button", className: "sh-btn", onClick: this.closeDialog }, "关闭"),
              h("button", { type: "button", className: "sh-btn primary", onClick: this.saveKey, disabled: !this.state.value.trim() }, "保存")
            )
          )
        )
      );
    }
  };
  var StudyUnifiedShell = class extends React.Component {
    constructor(props) {
      super(props);
      this.state = { module: loadStudyModule() };
    }
    switchModule(module) {
      if (this.state.module === module) return;
      try {
        window.localStorage.setItem(STUDY_MODULE_KEY, module);
      } catch {
      }
      this.setState({ module });
    }
    label(key, fallback) {
      try {
        const value = this.props.t?.(key);
        if (typeof value === "string" && value && value !== key) return value;
      } catch {
      }
      return fallback || key;
    }
    renderTabs() {
      const module = this.state.module;
      return h("div", { className: "sh-module-tabs", role: "tablist", "aria-label": this.label("modules.label", "学习助手模块") },
        h("button", {
          type: "button", role: "tab", "aria-selected": module === "questions",
          className: `sh-module-tab${module === "questions" ? " active" : ""}`,
          onClick: () => this.switchModule("questions")
        }, this.label("modules.questions", "题目解析")),
        h("button", {
          type: "button", role: "tab", "aria-selected": module === "notes",
          className: `sh-module-tab${module === "notes" ? " active" : ""}`,
          onClick: () => this.switchModule("notes")
        }, this.label("modules.notes", "板书知识点")),
        h("button", {
          type: "button", role: "tab", "aria-selected": module === "extract",
          className: `sh-module-tab${module === "extract" ? " active" : ""}`,
          onClick: () => this.switchModule("extract")
        }, this.label("modules.extract", "文本信息提取"))
      );
    }
    render() {
      const tabs = () => this.renderTabs();
      const proxyKeyControl = () => h(ProxyKeyControl);
      if (this.state.module === "notes") {
        return h(NotesRoot, { ...this.props, t: this.props.notesT || this.props.t, moduleTabs: tabs, proxyKeyControl, onOpenExtract: () => this.switchModule("extract") });
      }
      if (this.state.module === "extract") {
        return h(ExtractRoot, { ...this.props, t: this.props.extractT || this.props.t, moduleTabs: tabs, proxyKeyControl });
      }
      return h(StudyRoot, { ...this.props, moduleTabs: tabs, proxyKeyControl });
    }
  };
  function StudyRoot(props) {
    return /* @__PURE__ */ h(StudyErrorBoundary, { t: props.t }, /* @__PURE__ */ h(StudyPage, { ...props }));
  }
  var zhDict = {};
  var enDict = {};
  for (const [key, pair] of Object.entries(TEXT)) {
    zhDict[key] = pair[0];
    enDict[key] = pair[1];
  }
  function apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, { zh: zhDict, en: enDict }), "study-helper: dictionaries");
    ctx.effect(() => ctx.locale.register(NOTES_NS, { zh: notesZhDict, en: notesEnDict }), "study-helper: notes dictionaries");
    ctx.effect(() => ctx.locale.register(EXTRACT_NS, { zh: extractZhDict, en: extractEnDict }), "study-helper: extract dictionaries");
    const t = ctx.locale.bind(NS);
    const notesT = ctx.locale.bind(NOTES_NS);
    const extractT = ctx.locale.bind(EXTRACT_NS);
    const label = () => {
      try {
        const value = t("nav");
        return typeof value === "string" && value && value !== "nav" ? value : "学习助手";
      } catch {
        return "学习助手";
      }
    };
    ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
      name: "sidebar.panellist",
      id: PANEL_ID,
      order: -5,
      label
    }, SidebarIcon));
    ctx.slots.inject("main", () => ctx.slots.register({
      name: "main",
      key: PANEL_ID,
      locale: NS
    }, (props) => h(StudyUnifiedShell, { ...props, notesT, extractT })));
  }
  var inject = ["slots", "locale"];
  return __toCommonJS(client_exports);
})();

    return StudyHelperBundle;
  },
});
