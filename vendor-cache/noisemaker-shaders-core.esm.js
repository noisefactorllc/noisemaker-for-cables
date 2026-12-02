/**
 * Noisemaker Shaders - Core Runtime
 * Includes: CanvasRenderer + UIController + EffectSelect
 * Copyright (c) 2017-2026 Noise Factor LLC. https://noisefactor.io/
 * SPDX-License-Identifier: MIT
 * Build: fbe0ff3f (stable subset from 478f94ea)
 * Date: 2026-12-02T21:12:00.000Z
 */
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);

// shaders/src/geometry/geometry.js
var geometry_exports = {};
__export(geometry_exports, {
  Geometry: () => Geometry,
  meshTextureSize: () => meshTextureSize
});
function meshTextureSize(vertexCount) {
  if (!(vertexCount > 0)) return { texWidth: 1, texHeight: 1 };
  const texWidth = Math.ceil(Math.sqrt(vertexCount));
  const texHeight = Math.ceil(vertexCount / texWidth);
  return { texWidth, texHeight };
}
var Geometry;
var init_geometry = __esm({
  "shaders/src/geometry/geometry.js"() {
    Geometry = class {
      /**
       * @param {object} attrs
       * @param {ArrayLike<number>} attrs.positions - xyz per vertex
       * @param {ArrayLike<number>} attrs.normals - xyz per vertex
       * @param {ArrayLike<number>} [attrs.uvs] - uv per vertex; omitted means a
       *   zeroed uv per vertex, because deindex() reading past a missing uv array
       *   would write undefined (NaN) into the packed uv texture.
       * @param {ArrayLike<number>} attrs.indices
       */
      constructor({ positions, normals, uvs, indices }) {
        this.positions = positions instanceof Float32Array ? positions : new Float32Array(positions);
        this.normals = normals instanceof Float32Array ? normals : new Float32Array(normals);
        this.uvs = uvs?.length ? uvs instanceof Float32Array ? uvs : new Float32Array(uvs) : new Float32Array(this.positions.length / 3 * 2);
        this.indices = indices instanceof Uint32Array ? indices : new Uint32Array(indices);
      }
      get vertexCount() {
        return this.positions.length / 3;
      }
      get triangleCount() {
        return this.indices.length / 3;
      }
      /**
       * Expand indexed attributes into flat triangle-soup arrays.
       * The backends draw meshes with drawArrays, so the GPU-side data is always
       * de-indexed.
       * @returns {{
       *   positions: Float32Array,  // xyz per vertex
       *   normals: Float32Array,    // xyz per vertex
       *   uvs: Float32Array,        // uv per vertex
       *   vertexCount: number
       * }}
       */
      deindex() {
        const { positions, normals, uvs, indices } = this;
        const vertexCount = indices.length;
        const expandedPos = new Float32Array(vertexCount * 3);
        const expandedNorm = new Float32Array(vertexCount * 3);
        const expandedUv = new Float32Array(vertexCount * 2);
        for (let i = 0; i < vertexCount; i++) {
          const idx = indices[i];
          expandedPos[i * 3] = positions[idx * 3];
          expandedPos[i * 3 + 1] = positions[idx * 3 + 1];
          expandedPos[i * 3 + 2] = positions[idx * 3 + 2];
          expandedNorm[i * 3] = normals[idx * 3];
          expandedNorm[i * 3 + 1] = normals[idx * 3 + 1];
          expandedNorm[i * 3 + 2] = normals[idx * 3 + 2];
          expandedUv[i * 2] = uvs[idx * 2];
          expandedUv[i * 2 + 1] = uvs[idx * 2 + 1];
        }
        return {
          positions: expandedPos,
          normals: expandedNorm,
          uvs: expandedUv,
          vertexCount
        };
      }
      /**
       * Pack this geometry into texture-sized arrays for GPU upload.
       * Mesh textures store vertex data in a 2D grid where each texel is one
       * vertex; texels past the vertex count are left zeroed and their position w
       * marks them invalid.
       *
       * @param {number} texWidth - Mesh texture width (e.g., 256)
       * @param {number} texHeight - Mesh texture height (e.g., 256)
       * @returns {{
       *   positionData: Float32Array,  // RGBA32F: xyz, w=1 for valid vertex
       *   normalData: Float32Array,    // RGBA16F: xyz, w=0
       *   uvData: Float32Array,        // RGBA16F: uv, zw=0
       *   vertexCount: number
       * }}
       */
      toPackedTextures(texWidth, texHeight) {
        const { positions, normals, uvs, vertexCount } = this.deindex();
        const pixelCount = texWidth * texHeight;
        if (vertexCount > pixelCount) {
          console.warn(`[Geometry] Mesh has ${vertexCount} vertices, but texture can only hold ${pixelCount}. Truncating.`);
        }
        const usedVertices = Math.min(vertexCount, pixelCount);
        const positionData = new Float32Array(pixelCount * 4);
        const normalData = new Float32Array(pixelCount * 4);
        const uvData = new Float32Array(pixelCount * 4);
        for (let i = 0; i < usedVertices; i++) {
          const pi = i * 4;
          const vi3 = i * 3;
          const vi2 = i * 2;
          positionData[pi] = positions[vi3];
          positionData[pi + 1] = positions[vi3 + 1];
          positionData[pi + 2] = positions[vi3 + 2];
          positionData[pi + 3] = 1;
          normalData[pi] = normals[vi3];
          normalData[pi + 1] = normals[vi3 + 1];
          normalData[pi + 2] = normals[vi3 + 2];
          uvData[pi] = uvs[vi2];
          uvData[pi + 1] = uvs[vi2 + 1];
        }
        return {
          positionData,
          normalData,
          uvData,
          vertexCount: usedVertices
        };
      }
    };
  }
});


// shaders/src/runtime/obj-parser.js
var obj_parser_exports = {};
__export(obj_parser_exports, {
  loadOBJ: () => loadOBJ,
  parseOBJ: () => parseOBJ
});
function parseOBJ(objText) {
  const rawPositions = [];
  const rawNormals = [];
  const rawUVs = [];
  const positions = [];
  const normals = [];
  const uvs = [];
  const lines = objText.split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) continue;
    const parts = line.split(/\s+/);
    const cmd = parts[0];
    switch (cmd) {
      case "v": {
        const x = parseFloat(parts[1]) || 0;
        const y = parseFloat(parts[2]) || 0;
        const z = parseFloat(parts[3]) || 0;
        rawPositions.push([x, y, z]);
        break;
      }
      case "vn": {
        const x = parseFloat(parts[1]) || 0;
        const y = parseFloat(parts[2]) || 0;
        const z = parseFloat(parts[3]) || 0;
        rawNormals.push([x, y, z]);
        break;
      }
      case "vt": {
        const u = parseFloat(parts[1]) || 0;
        const v = parseFloat(parts[2]) || 0;
        rawUVs.push([u, v]);
        break;
      }
      case "f": {
        const faceVerts = [];
        for (let i = 1; i < parts.length; i++) {
          const indices2 = parts[i].split("/");
          const vIdx = parseInt(indices2[0], 10) - 1;
          const vtIdx = indices2[1] ? parseInt(indices2[1], 10) - 1 : -1;
          const vnIdx = indices2[2] ? parseInt(indices2[2], 10) - 1 : -1;
          faceVerts.push({ vIdx, vtIdx, vnIdx });
        }
        for (let i = 1; i < faceVerts.length - 1; i++) {
          const v0 = faceVerts[0];
          const v1 = faceVerts[i];
          const v2 = faceVerts[i + 1];
          addVertex(v0);
          addVertex(v2);
          addVertex(v1);
        }
        break;
      }
    }
  }
  function addVertex(v) {
    if (v.vIdx >= 0 && v.vIdx < rawPositions.length) {
      positions.push(...rawPositions[v.vIdx]);
    } else {
      positions.push(0, 0, 0);
    }
    if (v.vnIdx >= 0 && v.vnIdx < rawNormals.length) {
      normals.push(...rawNormals[v.vnIdx]);
    } else {
      normals.push(0, 0, 1);
    }
    if (v.vtIdx >= 0 && v.vtIdx < rawUVs.length) {
      uvs.push(...rawUVs[v.vtIdx]);
    } else {
      uvs.push(0, 0);
    }
  }
  const vertexCount = positions.length / 3;
  if (rawNormals.length === 0 && vertexCount > 0) {
    computeFaceNormals(positions, normals);
  }
  const indices = new Uint32Array(vertexCount);
  for (let i = 0; i < vertexCount; i++) indices[i] = i;
  return new Geometry({
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices
  });
}
function computeFaceNormals(positions, normals) {
  const vertexCount = positions.length / 3;
  const triangleCount = vertexCount / 3;
  const faceNormals = new Float32Array(triangleCount * 3);
  for (let tri = 0; tri < triangleCount; tri++) {
    const i0 = tri * 9;
    const i1 = i0 + 3;
    const i2 = i0 + 6;
    const ax = positions[i0], ay = positions[i0 + 1], az = positions[i0 + 2];
    const bx = positions[i1], by = positions[i1 + 1], bz = positions[i1 + 2];
    const cx = positions[i2], cy = positions[i2 + 1], cz = positions[i2 + 2];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (len > 1e-4) {
      nx /= len;
      ny /= len;
      nz /= len;
    } else {
      nx = 0;
      ny = 0;
      nz = 1;
    }
    faceNormals[tri * 3] = nx;
    faceNormals[tri * 3 + 1] = ny;
    faceNormals[tri * 3 + 2] = nz;
  }
  const posToNormal = /* @__PURE__ */ new Map();
  const round = (v) => Math.round(v * 1e4) / 1e4;
  for (let v = 0; v < vertexCount; v++) {
    const px = positions[v * 3];
    const py = positions[v * 3 + 1];
    const pz = positions[v * 3 + 2];
    const key = `${round(px)},${round(py)},${round(pz)}`;
    const triIdx = Math.floor(v / 3);
    const fnx = faceNormals[triIdx * 3];
    const fny = faceNormals[triIdx * 3 + 1];
    const fnz = faceNormals[triIdx * 3 + 2];
    if (!posToNormal.has(key)) {
      posToNormal.set(key, { nx: 0, ny: 0, nz: 0, count: 0 });
    }
    const acc = posToNormal.get(key);
    acc.nx += fnx;
    acc.ny += fny;
    acc.nz += fnz;
    acc.count++;
  }
  for (const acc of posToNormal.values()) {
    const len = Math.sqrt(acc.nx * acc.nx + acc.ny * acc.ny + acc.nz * acc.nz);
    if (len > 1e-4) {
      acc.nx /= len;
      acc.ny /= len;
      acc.nz /= len;
    } else {
      acc.nx = 0;
      acc.ny = 0;
      acc.nz = 1;
    }
  }
  for (let v = 0; v < vertexCount; v++) {
    const px = positions[v * 3];
    const py = positions[v * 3 + 1];
    const pz = positions[v * 3 + 2];
    const key = `${round(px)},${round(py)},${round(pz)}`;
    const acc = posToNormal.get(key);
    normals[v * 3] = acc.nx;
    normals[v * 3 + 1] = acc.ny;
    normals[v * 3 + 2] = acc.nz;
  }
}
async function loadOBJ(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load OBJ: ${response.status} ${response.statusText}`);
  }
  const text = await response.text();
  return parseOBJ(text);
}
var init_obj_parser = __esm({
  "shaders/src/runtime/obj-parser.js"() {
    init_geometry();
  }
});

// shaders/src/lang/diagnostics.js
var diagnostics = {
  L001: { stage: "lexer", severity: "error", message: "Unexpected character" },
  L002: { stage: "lexer", severity: "error", message: "Unterminated string literal" },
  L003: { stage: "lexer", severity: "error", message: "Unterminated comment" },
  L004: { stage: "lexer", severity: "error", message: "Output surface reference out of range" },
  P001: { stage: "parser", severity: "error", message: "Unexpected token" },
  P002: { stage: "parser", severity: "error", message: "Expected closing parenthesis" },
  P003: { stage: "parser", severity: "error", message: "Invalid automation arguments" },
  P004: { stage: "parser", severity: "error", message: "Invalid search directive" },
  P005: { stage: "parser", severity: "error", message: "Invalid output operation" },
  P006: { stage: "parser", severity: "error", message: "Invalid subchain" },
  P007: { stage: "parser", severity: "error", message: "Invalid call expression" },
  P008: { stage: "parser", severity: "warning", message: "Unknown subchain argument key" },
  P009: { stage: "parser", severity: "warning", message: "Duplicate subchain argument key" },
  P010: { stage: "parser", severity: "warning", message: "Missing ',' between subchain arguments" },
  S001: { stage: "semantic", severity: "error", message: "Unknown identifier" },
  S002: { stage: "semantic", severity: "warning", message: "Argument out of range" },
  S003: { stage: "semantic", severity: "error", message: "Variable used before assignment" },
  S004: { stage: "semantic", severity: "error", message: "Cannot assign null or undefined" },
  S005: { stage: "semantic", severity: "error", message: "Illegal chain structure" },
  S006: { stage: "semantic", severity: "error", message: "Starter chain missing write() call" },
  S007: { stage: "semantic", severity: "warning", message: "Deprecated parameter alias" },
  S008: { stage: "semantic", severity: "warning", message: "Deprecated effect" },
  S009: { stage: "semantic", severity: "warning", message: "Too many positional arguments" },
  R001: { stage: "runtime", severity: "error", message: "Runtime error" }
};
var diagnostics_default = diagnostics;

// shaders/src/lang/lexer.js
var RESERVED_KEYWORDS = Object.freeze({
  let: "LET",
  render: "RENDER",
  write: "WRITE",
  write3d: "WRITE3D",
  true: "TRUE",
  false: "FALSE",
  if: "IF",
  elif: "ELIF",
  else: "ELSE",
  break: "BREAK",
  continue: "CONTINUE",
  return: "RETURN",
  search: "SEARCH",
  subchain: "SUBCHAIN"
});
function lex(src) {
  const tokens = [];
  let i = 0;
  let line = 1;
  let col = 1;
  let srcLine = 1;
  let srcCol = 1;
  let anchor = 0;
  function add(type, lexeme, line2, col2, end) {
    for (let offset = anchor; offset < i; offset++) {
      if (src[offset] === "\n") {
        srcLine++;
        srcCol = 1;
      } else {
        srcCol++;
      }
    }
    const startLine = srcLine;
    const startColumn = srcCol;
    for (let offset = i; offset < end; offset++) {
      if (src[offset] === "\n") {
        srcLine++;
        srcCol = 1;
      } else {
        srcCol++;
      }
    }
    anchor = end;
    const token = { type, lexeme, line: line2, col: col2 };
    Object.defineProperty(token, "position", {
      value: { line: startLine, column: startColumn, start: i, end },
      enumerable: false
    });
    tokens.push(token);
  }
  function fail(code, message, start, end) {
    let errorLine = 1;
    let column = 1;
    for (let offset = 0; offset < start; offset++) {
      if (src[offset] === "\n") {
        errorLine++;
        column = 1;
      } else {
        column++;
      }
    }
    const error = new SyntaxError(message);
    Object.defineProperty(error, "diagnostic", {
      value: {
        code,
        stage: diagnostics_default[code].stage,
        severity: diagnostics_default[code].severity,
        message,
        location: { line: errorLine, column },
        span: { start, end }
      }
    });
    throw error;
  }
  const isDigit = (c) => c >= "0" && c <= "9";
  const isLetter = (c) => c >= "a" && c <= "z" || c >= "A" && c <= "Z";
  const keywords = RESERVED_KEYWORDS;
  while (i < src.length) {
    let ch = src[i];
    if (ch === " " || ch === "	" || ch === "\r") {
      i++;
      col++;
      continue;
    }
    if (ch === "\n") {
      i++;
      line++;
      col = 1;
      continue;
    }
    const startLine = line;
    const startCol = col;
    if (ch === "/" && src[i + 1] === "/") {
      let j = i + 2;
      while (j < src.length && src[j] !== "\n") j++;
      const text = src.slice(i, j);
      add("COMMENT", text, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      let j = i + 2;
      let endLine = line;
      let endCol = col + 2;
      while (j < src.length && !(src[j] === "*" && src[j + 1] === "/")) {
        if (src[j] === "\n") {
          endLine++;
          endCol = 1;
        } else {
          endCol++;
        }
        j++;
      }
      if (j >= src.length) fail("L003", `Unterminated comment at line ${startLine} col ${startCol}`, i, src.length);
      j += 2;
      const text = src.slice(i, j);
      add("COMMENT", text, startLine, startCol, j);
      line = endLine;
      col = endCol + 2;
      i = j;
      continue;
    }
    if ((ch === "o" || ch === "s") && isDigit(src[i + 1])) {
      let j = i + 1;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      const tokenType = ch === "o" ? "OUTPUT_REF" : "SOURCE_REF";
      const isMemberSegment = tokens[tokens.length - 1]?.type === "DOT";
      if (tokenType === "OUTPUT_REF" && !isMemberSegment && !/^o[0-7]$/.test(lexeme)) {
        fail("L004", `Output surface reference '${lexeme}' is out of range; expected o0-o7 at line ${startLine} col ${startCol}`, i, j);
      }
      add(tokenType, lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "v" && src[i + 1] === "o" && src[i + 2] === "l" && isDigit(src[i + 3])) {
      let j = i + 3;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("VOL_REF", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "g" && src[i + 1] === "e" && src[i + 2] === "o" && isDigit(src[i + 3])) {
      let j = i + 3;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("GEO_REF", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "x" && src[i + 1] === "y" && src[i + 2] === "z" && isDigit(src[i + 3])) {
      let j = i + 3;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("XYZ_REF", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "v" && src[i + 1] === "e" && src[i + 2] === "l" && isDigit(src[i + 3])) {
      let j = i + 3;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("VEL_REF", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "r" && src[i + 1] === "g" && src[i + 2] === "b" && src[i + 3] === "a" && isDigit(src[i + 4])) {
      let j = i + 4;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("RGBA_REF", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "m" && src[i + 1] === "e" && src[i + 2] === "s" && src[i + 3] === "h" && isDigit(src[i + 4])) {
      let j = i + 4;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("MESH_REF", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === "#") {
      let j = i + 1;
      while (j < src.length && /[0-9a-fA-F]/.test(src[j])) j++;
      const len = j - i;
      if (len === 4 || len === 7 || len === 9) {
        const lexeme = src.slice(i, j);
        add("HEX", lexeme, startLine, startCol, j);
        col += len;
        i = j;
        continue;
      }
    }
    if (ch === "(" && src[i + 1] === ")") {
      let j = i + 2;
      while (j < src.length && (src[j] === " " || src[j] === "	")) j++;
      if (src[j] === "=" && src[j + 1] === ">") {
        j += 2;
        while (j < src.length && (src[j] === " " || src[j] === "	")) j++;
        let depth = 0;
        const exprStart = j;
        while (j < src.length) {
          const c = src[j];
          if (c === "(") depth++;
          else if (c === ")") {
            if (depth === 0) break;
            depth--;
          } else if (depth === 0) {
            if (c === "," || c === ";" || c === "\n" || c === "}") break;
          }
          j++;
        }
        const expr = src.slice(exprStart, j).trim();
        add("FUNC", expr, startLine, startCol, j);
        col += j - i;
        i = j;
        continue;
      }
    }
    if (ch === "." && isDigit(src[i + 1])) {
      let j = i + 1;
      while (j < src.length && isDigit(src[j])) j++;
      const lexeme = src.slice(i, j);
      add("NUMBER", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (ch === ".") {
      add("DOT", ".", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "(") {
      add("LPAREN", "(", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === ")") {
      add("RPAREN", ")", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "{") {
      add("LBRACE", "{", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "}") {
      add("RBRACE", "}", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "[") {
      add("LBRACKET", "[", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "]") {
      add("RBRACKET", "]", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === ",") {
      add("COMMA", ",", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === ":") {
      add("COLON", ":", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "=") {
      add("EQUAL", "=", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === ";") {
      add("SEMICOLON", ";", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "+") {
      add("PLUS", "+", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "-") {
      add("MINUS", "-", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "*") {
      add("STAR", "*", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === "/") {
      add("SLASH", "/", startLine, startCol, i + 1);
      i++;
      col++;
      continue;
    }
    if (ch === '"' && src[i + 1] === '"' && src[i + 2] === '"') {
      let j = i + 3;
      while (j < src.length - 2) {
        if (src[j] === '"' && src[j + 1] === '"' && src[j + 2] === '"') {
          break;
        }
        if (src[j] === "\n") {
          line++;
          col = 0;
        }
        j++;
      }
      if (j >= src.length - 2 || !(src[j] === '"' && src[j + 1] === '"' && src[j + 2] === '"')) {
        fail("L002", `Unterminated triple-quoted string at line ${startLine} col ${startCol}`, i, src.length);
      }
      const content = src.slice(i + 3, j);
      add("STRING", content, startLine, startCol, j + 3);
      const lines = content.split("\n");
      if (lines.length > 1) {
        col = lines[lines.length - 1].length + 4;
      } else {
        col += j - i + 3;
      }
      i = j + 3;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < src.length && src[j] !== quote && src[j] !== "\n") {
        if (src[j] === "\\" && j + 1 < src.length) {
          j += 2;
        } else {
          j++;
        }
      }
      if (j >= src.length || src[j] === "\n") {
        fail("L002", `Unterminated string literal at line ${line} col ${col}`, i, j);
      }
      const content = src.slice(i + 1, j);
      add("STRING", content, startLine, startCol, j + 1);
      col += j - i + 1;
      i = j + 1;
      continue;
    }
    if (isDigit(ch)) {
      let j = i;
      while (j < src.length && isDigit(src[j])) j++;
      if (src[j] === "." && isDigit(src[j + 1])) {
        j++;
        while (j < src.length && isDigit(src[j])) j++;
      }
      const lexeme = src.slice(i, j);
      add("NUMBER", lexeme, startLine, startCol, j);
      col += j - i;
      i = j;
      continue;
    }
    if (isLetter(ch) || ch === "_") {
      let j = i;
      while (j < src.length && (isLetter(src[j]) || isDigit(src[j]) || src[j] === "_")) j++;
      const lexeme = src.slice(i, j);
      if (Object.hasOwn(keywords, lexeme)) {
        add(keywords[lexeme], lexeme, startLine, startCol, j);
      } else {
        add("IDENT", lexeme, startLine, startCol, j);
      }
      col += j - i;
      i = j;
      continue;
    }
    fail("L001", `Unexpected character '${ch}' at line ${line} col ${col}`, i, i + 1);
  }
  add("EOF", "", line, col, src.length);
  return tokens;
}

// shaders/src/runtime/tags.js
var TAG_DEFINITIONS = Object.freeze({
  color: {
    id: "color",
    description: "Color manipulation"
  },
  distort: {
    id: "distort",
    description: "Input distortion"
  },
  edges: {
    id: "edges",
    description: "Accentuate or isolate texture edges"
  },
  geometric: {
    id: "geometric",
    description: "Shapes"
  },
  lens: {
    id: "lens",
    description: "Emulated camera lens effects"
  },
  noise: {
    id: "noise",
    description: "Very noisy"
  },
  transform: {
    id: "transform",
    description: "Moves stuff around"
  },
  util: {
    id: "util",
    description: "Utility function"
  },
  sim: {
    id: "sim",
    description: "Simulations with temporal state"
  },
  "3d": {
    id: "3d",
    description: "3D volumetric effects"
  },
  audio: {
    id: "audio",
    description: "Audio-reactive effects"
  },
  agents: {
    id: "agents",
    description: "Particle and agent-based systems"
  },
  antialiasing: {
    id: "antialiasing",
    description: "Edge smoothing and antialiasing"
  },
  artist: {
    id: "artist",
    description: "Artistic media emulation"
  },
  blend: {
    id: "blend",
    description: "Compositing and blend modes"
  },
  blur: {
    id: "blur",
    description: "Blur and softening"
  },
  fractal: {
    id: "fractal",
    description: "Fractal patterns"
  },
  geometry: {
    id: "geometry",
    description: "3D mesh geometry"
  },
  glitch: {
    id: "glitch",
    description: "Glitch and corruption effects"
  },
  image: {
    id: "image",
    description: "Image-input effects"
  },
  mesh: {
    id: "mesh",
    description: "3D mesh rendering"
  },
  midi: {
    id: "midi",
    description: "MIDI-reactive effects"
  },
  palette: {
    id: "palette",
    description: "Color palette mapping"
  },
  pattern: {
    id: "pattern",
    description: "Repeating or structured patterns"
  },
  pixel: {
    id: "pixel",
    description: "Pixelation and pixel-level effects"
  },
  text: {
    id: "text",
    description: "Text rendering"
  },
  tiling: {
    id: "tiling",
    description: "Seamless tiling"
  },
  video: {
    id: "video",
    description: "Video-input effects"
  }
});
var VALID_TAGS = Object.freeze(Object.keys(TAG_DEFINITIONS));
var _builtinDescriptors = [
  { id: "io", description: "Pipeline I/O functions (built-in, no search required)" },
  { id: "classicNoisedeck", description: "Complex shaders ported from the original noisedeck.app pipeline" },
  { id: "synth", description: "Generator effects" },
  { id: "mixer", description: "Blend two sources from A to B" },
  { id: "filter", description: "Apply special effects to 2D input" },
  { id: "render", description: "Rendering utilities and feedback loops" },
  { id: "points", description: "Particle and agent-based simulations" },
  { id: "synth3d", description: "3D volumetric generators" },
  { id: "filter3d", description: "3D volumetric processors" },
  { id: "user", description: "User-defined effects" }
];
var _namespaces = new Map(
  _builtinDescriptors.map((d) => [d.id, Object.freeze({ id: d.id, description: d.description })])
);
var _builtinIds = new Set(_namespaces.keys());
var _RESERVED_FUNCTION_NAMES = ["from", "osc", "midi", "audio", "null", "undefined"];
var _ID_PATTERN = /^[a-z][a-zA-Z0-9]*$/;
function _lexesAsIdentifier(id) {
  let tokens;
  try {
    tokens = lex(id);
  } catch {
    return false;
  }
  return tokens.length === 2 && tokens[0].type === "IDENT" && tokens[0].lexeme === id;
}
var NAMESPACE_DESCRIPTIONS = new Proxy({}, {
  get(target, key, receiver) {
    if (typeof key === "string" && _namespaces.has(key)) {
      return _namespaces.get(key);
    }
    return Reflect.get(target, key, receiver);
  },
  has(target, key) {
    if (typeof key === "string" && _namespaces.has(key)) return true;
    return Reflect.has(target, key);
  },
  ownKeys() {
    return [..._namespaces.keys()];
  },
  getOwnPropertyDescriptor(_, key) {
    if (typeof key === "string" && _namespaces.has(key)) {
      return { enumerable: true, configurable: true, value: _namespaces.get(key) };
    }
    return void 0;
  },
  set(_, key) {
    throw new TypeError(`Cannot mutate NAMESPACE_DESCRIPTIONS directly; use registerNamespace() to add namespace '${String(key)}'`);
  },
  deleteProperty(_, key) {
    if (typeof key === "string" && _namespaces.has(key)) {
      throw new TypeError(`Cannot delete from NAMESPACE_DESCRIPTIONS directly; use unregisterNamespace() to remove namespace '${key}'`);
    }
    return true;
  }
});
var BUILTIN_NAMESPACE = "io";
var IO_FUNCTIONS = Object.freeze([
  "read",
  // Read from 2D surface
  "write",
  // Write to 2D surface
  "read3d",
  // Read from 3D volume/geometry
  "write3d",
  // Write to 3D volume/geometry
  "render",
  // Set render output (special directive)
  "render3d"
  // Render 3D volume to 2D
]);
var VALID_NAMESPACES = [..._namespaces.keys()];
function isValidTag(tagId) {
  return VALID_TAGS.includes(tagId);
}
function isValidNamespace(namespaceId) {
  return _namespaces.has(namespaceId);
}
function getTagDefinition(tagId) {
  return TAG_DEFINITIONS[tagId] || null;
}
function getNamespaceDescription(namespaceId) {
  return _namespaces.get(namespaceId) ?? null;
}
function registerNamespace(id, descriptor) {
  if (typeof id !== "string" || id.length === 0) {
    throw new Error(`Invalid namespace id: must be a non-empty string`);
  }
  if (!_ID_PATTERN.test(id)) {
    throw new Error(`Invalid namespace id '${id}': must match ${_ID_PATTERN}`);
  }
  if (Object.prototype.hasOwnProperty.call(RESERVED_KEYWORDS, id)) {
    throw new Error(`Cannot register namespace '${id}': reserved DSL keyword`);
  }
  if (!_lexesAsIdentifier(id)) {
    throw new Error(`Cannot register namespace '${id}': the DSL reads it as a surface reference`);
  }
  if (IO_FUNCTIONS.includes(id)) {
    throw new Error(`Cannot register namespace '${id}': reserved IO function name`);
  }
  if (_RESERVED_FUNCTION_NAMES.includes(id)) {
    throw new Error(`Cannot register namespace '${id}': reserved function name`);
  }
  if (_builtinIds.has(id)) {
    throw new Error(`Cannot register namespace '${id}': built-in namespace`);
  }
  if (descriptor === null || typeof descriptor !== "object") {
    throw new Error(`Invalid descriptor for namespace '${id}': must be an object`);
  }
  if (typeof descriptor.description !== "string" || descriptor.description.length === 0) {
    throw new Error(`Invalid descriptor for namespace '${id}': 'description' must be a non-empty string`);
  }
  const existing = _namespaces.get(id);
  if (existing) {
    if (existing.description !== descriptor.description) {
      throw new Error(`Cannot re-register namespace '${id}' with a different description`);
    }
    return existing;
  }
  const frozen = Object.freeze({ id, description: descriptor.description });
  _namespaces.set(id, frozen);
  VALID_NAMESPACES.push(id);
  return frozen;
}
function unregisterNamespace(id) {
  if (_builtinIds.has(id)) {
    throw new Error(`Cannot unregister namespace '${id}': built-in namespace`);
  }
  if (!_namespaces.has(id)) return false;
  _namespaces.delete(id);
  const i = VALID_NAMESPACES.indexOf(id);
  if (i >= 0) VALID_NAMESPACES.splice(i, 1);
  return true;
}
function validateTags(tags) {
  if (!Array.isArray(tags)) {
    return { valid: false, invalidTags: [] };
  }
  const invalidTags = tags.filter((tag) => !isValidTag(tag));
  return {
    valid: invalidTags.length === 0,
    invalidTags
  };
}
function isIOFunction(funcName) {
  return IO_FUNCTIONS.includes(funcName);
}

// shaders/src/lang/parser.js
function parse(tokens, options = {}) {
  let current = 0;
  const strictSubchainArguments = options.subchainArguments === "strict";
  let programSearchOrder = null;
  const programNamespace = {
    imports: [],
    default: null
  };
  const peek = () => tokens[current];
  const advance = () => tokens[current++];
  const parserError = (code, message, token, severityOverride) => {
    const error = new SyntaxError(message);
    const position = token && typeof token === "object" ? token.position : null;
    const hasPosition = position && Number.isInteger(position.line) && position.line > 0 && Number.isInteger(position.column) && position.column > 0 && Number.isInteger(position.start) && position.start >= 0 && Number.isInteger(position.end) && position.end >= position.start;
    const hasLocation = Number.isInteger(token?.line) && token.line > 0 && Number.isInteger(token?.col) && token.col > 0;
    Object.defineProperty(error, "diagnostic", {
      value: {
        code,
        stage: diagnostics_default[code].stage,
        severity: severityOverride ?? diagnostics_default[code].severity,
        message: error.message,
        location: hasPosition ? { line: position.line, column: position.column } : hasLocation ? { line: token.line, column: token.col } : null,
        span: hasPosition ? { start: position.start, end: position.end } : null
      }
    });
    return error;
  };
  const expect = (type, msg) => {
    const token = peek();
    if (token.type === type) return advance();
    throw parserError(
      type === "RPAREN" ? "P002" : "P001",
      `${msg} at line ${token.line} col ${token.col}`,
      token
    );
  };
  function collectComments() {
    const comments = [];
    while (peek()?.type === "COMMENT") {
      comments.push(advance().lexeme);
    }
    return comments;
  }
  function skipComments() {
    while (peek()?.type === "COMMENT") advance();
  }
  const exprStartTokens = /* @__PURE__ */ new Set([
    "PLUS",
    "MINUS",
    "NUMBER",
    "HEX",
    "FUNC",
    "STRING",
    "IDENT",
    "OUTPUT_REF",
    "SOURCE_REF",
    "VOL_REF",
    "GEO_REF",
    "MESH_REF",
    "XYZ_REF",
    "VEL_REF",
    "RGBA_REF",
    "LPAREN",
    "LBRACKET",
    "TRUE",
    "FALSE"
  ]);
  const memberTokenTypes = /* @__PURE__ */ new Set([
    "IDENT",
    "SOURCE_REF",
    "OUTPUT_REF",
    "VOL_REF",
    "GEO_REF",
    "MESH_REF",
    "XYZ_REF",
    "VEL_REF",
    "RGBA_REF",
    "LET",
    "RENDER",
    "TRUE",
    "FALSE",
    "IF",
    "ELIF",
    "ELSE",
    "BREAK",
    "CONTINUE",
    "RETURN",
    "WRITE",
    "WRITE3D",
    "SUBCHAIN"
  ]);
  const cloneNamespaceMeta = (meta) => {
    if (!meta || typeof meta !== "object") {
      return null;
    }
    try {
      if (typeof structuredClone === "function") {
        return structuredClone(meta);
      }
    } catch {
    }
    try {
      return JSON.parse(JSON.stringify(meta));
    } catch {
      return null;
    }
  };
  function transformOscInvocation(call, nameToken) {
    const args = Array.isArray(call.args) ? call.args : [];
    const kwargs = call.kwargs || {};
    const paramOrder = ["type", "min", "max", "speed", "offset", "seed"];
    const validParams = new Set(paramOrder);
    const defaults = {
      type: { type: "Member", path: ["oscKind", "sine"] },
      min: { type: "Number", value: 0 },
      max: { type: "Number", value: 1 },
      speed: { type: "Number", value: 1 },
      offset: { type: "Number", value: 0 },
      seed: { type: "Number", value: 1 }
    };
    for (const key of Object.keys(kwargs)) {
      if (!validParams.has(key)) {
        throw parserError("P003", `osc() unknown parameter '${key}' at line ${nameToken.line} col ${nameToken.col}. Valid: ${paramOrder.join(", ")}`, nameToken);
      }
    }
    const resolved = {};
    for (let i = 0; i < paramOrder.length; i++) {
      const paramName = paramOrder[i];
      if (kwargs[paramName] !== void 0) {
        resolved[paramName] = kwargs[paramName];
      } else if (i < args.length) {
        resolved[paramName] = args[i];
      } else if (defaults[paramName] !== void 0) {
        resolved[paramName] = defaults[paramName];
      }
    }
    const typeNode = resolved.type;
    return {
      type: "Oscillator",
      oscType: typeNode,
      min: resolved.min,
      max: resolved.max,
      speed: resolved.speed,
      offset: resolved.offset,
      seed: resolved.seed,
      loc: { line: nameToken.line, col: nameToken.col }
    };
  }
  function transformMidiInvocation(call, nameToken) {
    const args = Array.isArray(call.args) ? call.args : [];
    const kwargs = call.kwargs || {};
    const paramOrder = ["channel", "mode", "min", "max", "sensitivity"];
    const keywordOnlyParams = ["name", "id", "cc", "nrpn", "zone", "members"];
    const validParams = [...paramOrder, ...keywordOnlyParams];
    if (args.length > paramOrder.length) {
      throw parserError("P003", `midi() name, id, cc, nrpn, zone and members are keyword-only at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    for (const key of Object.keys(kwargs)) {
      if (!validParams.includes(key)) {
        throw parserError("P003", `midi() unknown parameter '${key}' at line ${nameToken.line} col ${nameToken.col}. Valid: ${validParams.join(", ")}`, nameToken);
      }
    }
    const defaults = {
      mode: { type: "Member", path: ["midiMode", "velocity"] },
      min: { type: "Number", value: 0 },
      max: { type: "Number", value: 1 },
      sensitivity: { type: "Number", value: 1 }
    };
    const resolved = {};
    let posCursor = 0;
    for (let i = 0; i < paramOrder.length; i++) {
      const paramName = paramOrder[i];
      if (kwargs[paramName] !== void 0) {
        resolved[paramName] = kwargs[paramName];
      } else if (posCursor < args.length) {
        resolved[paramName] = args[posCursor];
        posCursor++;
      } else if (defaults[paramName] !== void 0) {
        resolved[paramName] = defaults[paramName];
      }
    }
    if (posCursor < args.length) {
      throw parserError("P003", `midi() has an excess positional argument at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (!resolved.channel && kwargs.zone === void 0) {
      throw parserError("P003", `midi() requires 'channel' or 'zone' argument at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (resolved.channel && kwargs.zone !== void 0) {
      throw parserError("P003", `midi() 'channel' and 'zone' are mutually exclusive at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (kwargs.members !== void 0 && kwargs.zone === void 0) {
      throw parserError("P003", `midi() 'members' requires 'zone' at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (kwargs.id !== void 0 && kwargs.name === void 0) {
      throw parserError("P003", `midi() 'id' requires readable 'name' at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    for (const paramName of ["name", "id"]) {
      const value = kwargs[paramName];
      if (value === void 0) continue;
      if (value.type !== "String") {
        throw parserError("P003", `midi() '${paramName}' requires a quoted string at line ${nameToken.line} col ${nameToken.col}`, nameToken);
      }
      if (value.value.length === 0) {
        throw parserError("P003", `midi() '${paramName}' must not be empty at line ${nameToken.line} col ${nameToken.col}`, nameToken);
      }
    }
    return {
      type: "Midi",
      channel: resolved.channel,
      mode: resolved.mode,
      min: resolved.min,
      max: resolved.max,
      sensitivity: resolved.sensitivity,
      cc: kwargs.cc,
      nrpn: kwargs.nrpn,
      zone: kwargs.zone,
      members: kwargs.members,
      name: kwargs.name,
      id: kwargs.id,
      loc: { line: nameToken.line, col: nameToken.col }
    };
  }
  function transformAudioInvocation(call, nameToken) {
    const args = Array.isArray(call.args) ? call.args : [];
    const kwargs = call.kwargs || {};
    const paramOrder = ["band", "min", "max"];
    const keywordOnlyParams = ["channel", "name", "id"];
    const validParams = [...paramOrder, ...keywordOnlyParams];
    if (args.length > paramOrder.length) {
      throw parserError("P003", `audio() channel, name and id are keyword-only at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    for (const key of Object.keys(kwargs)) {
      if (!validParams.includes(key)) {
        throw parserError("P003", `audio() unknown parameter '${key}' at line ${nameToken.line} col ${nameToken.col}. Valid: ${validParams.join(", ")}`, nameToken);
      }
    }
    const defaults = {
      min: { type: "Number", value: 0 },
      max: { type: "Number", value: 1 }
    };
    const resolved = {};
    let posCursor = 0;
    for (let i = 0; i < paramOrder.length; i++) {
      const paramName = paramOrder[i];
      if (kwargs[paramName] !== void 0) {
        resolved[paramName] = kwargs[paramName];
      } else if (posCursor < args.length) {
        resolved[paramName] = args[posCursor];
        posCursor++;
      } else if (defaults[paramName] !== void 0) {
        resolved[paramName] = defaults[paramName];
      }
    }
    if (posCursor < args.length) {
      throw parserError("P003", `audio() has an excess positional argument at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (!resolved.band) {
      throw parserError("P003", `audio() requires 'band' argument at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (kwargs.id !== void 0 && kwargs.name === void 0) {
      throw parserError("P003", `audio() 'id' requires readable 'name' at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    if (kwargs.name !== void 0 && kwargs.channel === void 0) {
      throw parserError("P003", `audio() selected device requires both 'name' and 'channel' at line ${nameToken.line} col ${nameToken.col}`, nameToken);
    }
    for (const paramName of ["name", "id"]) {
      const value = kwargs[paramName];
      if (value === void 0) continue;
      if (value.type !== "String") {
        throw parserError("P003", `audio() '${paramName}' requires a quoted string at line ${nameToken.line} col ${nameToken.col}`, nameToken);
      }
      if (value.value.length === 0) {
        throw parserError("P003", `audio() '${paramName}' must not be empty at line ${nameToken.line} col ${nameToken.col}`, nameToken);
      }
    }
    return {
      type: "Audio",
      band: resolved.band,
      min: resolved.min,
      max: resolved.max,
      channel: kwargs.channel,
      name: kwargs.name,
      id: kwargs.id,
      loc: { line: nameToken.line, col: nameToken.col }
    };
  }
  function transformFromInvocation(call, nameToken) {
    const fail = (message) => {
      if (nameToken && typeof nameToken.line === "number" && typeof nameToken.col === "number") {
        throw parserError("P007", `${message} at line ${nameToken.line} col ${nameToken.col}`, nameToken);
      }
      throw parserError("P007", message, nameToken);
    };
    if (call.kwargs && Object.keys(call.kwargs).length) {
      fail("'from' does not support named arguments");
    }
    const args = Array.isArray(call.args) ? call.args : [];
    if (args.length !== 2) {
      fail("'from' requires exactly two arguments (namespace, call)");
    }
    const [namespaceArg, targetArg] = args;
    if (!namespaceArg || namespaceArg.type !== "Ident" && namespaceArg.type !== "Member") {
      fail("'from' namespace argument must be an identifier");
    }
    const namespaceName = namespaceArg.type === "Member" ? namespaceArg.path.join(".") : namespaceArg.name;
    if (!namespaceName) {
      fail("'from' namespace argument must be non-empty");
    }
    let targetCall = null;
    if (targetArg && targetArg.type === "Call") {
      targetCall = targetArg;
    } else if (targetArg && targetArg.type === "Chain" && Array.isArray(targetArg.chain) && targetArg.chain.length === 1) {
      const head = targetArg.chain[0];
      if (head && head.type === "Call") {
        targetCall = head;
      }
    }
    if (!targetCall) {
      fail("'from' second argument must be a call expression");
    }
    const replacement = {
      ...targetCall,
      args: Array.isArray(targetCall.args) ? targetCall.args.map((arg) => arg) : []
    };
    if (targetCall.kwargs) {
      replacement.kwargs = { ...targetCall.kwargs };
    }
    const overrideNamespace = {
      name: namespaceName,
      path: [namespaceName],
      explicit: true,
      source: "from",
      resolved: namespaceName,
      searchOrder: [namespaceName],
      fromOverride: true
    };
    replacement.namespace = overrideNamespace;
    return replacement;
  }
  function hasCallAfterDot(index) {
    let i = index + 1;
    if (tokens[i]?.type !== "DOT") {
      return false;
    }
    while (tokens[i]?.type === "DOT") {
      const segToken = tokens[i + 1];
      if (!segToken || !memberTokenTypes.has(segToken.type)) {
        return false;
      }
      i += 2;
    }
    return tokens[i]?.type === "LPAREN";
  }
  function parseRenderDirective() {
    advance();
    expect("LPAREN", "Expect '('");
    if (peek().type !== "OUTPUT_REF") {
      throw parserError("P005", "Expected output reference in render()", peek());
    }
    const out = { type: "OutputRef", name: advance().lexeme };
    expect("RPAREN", "Expect ')'");
    return out;
  }
  function parseProgram() {
    const plans = [];
    const vars = [];
    let render = null;
    const trailingComments = [];
    const appendStatement = (stmt) => {
      if (!stmt || typeof stmt !== "object") {
        return;
      }
      if (stmt.type === "VarAssign") {
        Object.defineProperty(stmt, "planIndex", { value: plans.length, enumerable: false });
        vars.push(stmt);
      } else {
        plans.push(stmt);
      }
    };
    const consumeRender = () => {
      if (render) {
        const t = peek();
        throw parserError("P005", `Duplicate render() directive at line ${t.line} col ${t.col}`, t);
      }
      render = parseRenderDirective();
      while (peek().type === "SEMICOLON") advance();
    };
    const namespaceTokenTypes = /* @__PURE__ */ new Set([
      "IDENT",
      "RENDER",
      "WRITE",
      "WRITE3D",
      "TRUE",
      "FALSE",
      "IF",
      "ELIF",
      "ELSE",
      "BREAK",
      "CONTINUE",
      "RETURN"
    ]);
    function parseSearchDirective() {
      if (programSearchOrder !== null) {
        const t = peek();
        throw parserError("P004", `Only one search directive is allowed per program at line ${t.line} col ${t.col}`, t);
      }
      advance();
      const namespaces = [];
      function validateNamespace(token) {
        const ns = token.lexeme;
        if (!isValidNamespace(ns)) {
          throw parserError("P004", `Invalid namespace '${ns}' at line ${token.line} col ${token.col}. Valid namespaces: ${VALID_NAMESPACES.join(", ")}`, token);
        }
      }
      const firstToken = peek();
      if (!namespaceTokenTypes.has(firstToken.type)) {
        throw parserError("P004", `Expected namespace identifier after search at line ${firstToken.line} col ${firstToken.col}`, firstToken);
      }
      advance();
      validateNamespace(firstToken);
      namespaces.push(firstToken.lexeme);
      while (peek().type === "COMMA") {
        advance();
        const nsToken = peek();
        if (!namespaceTokenTypes.has(nsToken.type)) {
          throw parserError("P004", `Expected namespace identifier after comma at line ${nsToken.line} col ${nsToken.col}`, nsToken);
        }
        advance();
        validateNamespace(nsToken);
        namespaces.push(nsToken.lexeme);
      }
      programSearchOrder = namespaces;
      programNamespace.imports = namespaces.map((name) => ({
        name,
        source: "search",
        explicit: true
      }));
      programNamespace.default = { name: namespaces[0], source: "search", explicit: true };
      while (peek().type === "SEMICOLON") advance();
    }
    while (peek().type !== "EOF") {
      if (peek().type === "SEMICOLON") {
        advance();
        continue;
      }
      const leadingComments = collectComments();
      if (peek().type === "EOF") {
        if (leadingComments.length > 0) {
          trailingComments.push(...leadingComments);
        }
        break;
      }
      if (peek().type === "SEMICOLON") {
        continue;
      }
      if (peek().type === "SEARCH") {
        if (plans.length || vars.length || render) {
          const t = peek();
          throw parserError("P004", `'search' directive must appear before other statements at line ${t.line} col ${t.col}`, t);
        }
        parseSearchDirective();
        continue;
      }
      if (peek().type === "RENDER") {
        consumeRender();
        if (leadingComments.length > 0 && render) {
          render.leadingComments = leadingComments;
        }
        const trailing = collectComments();
        if (trailing.length > 0) {
          trailingComments.push(...trailing);
        }
        break;
      }
      const stmt = parseStatement();
      if (leadingComments.length > 0 && stmt) {
        stmt.leadingComments = leadingComments;
      }
      appendStatement(stmt);
      while (peek().type === "SEMICOLON") advance();
    }
    const eof = expect("EOF", "Expected end of input");
    if (!programSearchOrder || programSearchOrder.length === 0) {
      throw parserError("P004", "Missing required 'search' directive. Every program must start with 'search <namespace>, ...' to specify namespace search order.", eof);
    }
    const program = { type: "Program", plans, render };
    if (vars.length) {
      program.vars = vars;
    }
    if (trailingComments.length) {
      program.trailingComments = trailingComments;
    }
    const searchOrder = programSearchOrder.slice();
    let namespaceMeta = cloneNamespaceMeta({
      imports: programNamespace.imports,
      default: programNamespace.default,
      searchOrder
    });
    if (!namespaceMeta) {
      const importsClone = programNamespace.imports.map((entry) => ({ ...entry }));
      const defaultClone = programNamespace.default ? { ...programNamespace.default } : null;
      namespaceMeta = { imports: importsClone, default: defaultClone, searchOrder: searchOrder.slice() };
    }
    program.namespace = namespaceMeta;
    return program;
  }
  function parseBlock() {
    expect("LBRACE", "Expect '{'");
    const body = [];
    while (true) {
      const leadingComments = collectComments();
      if (peek().type === "RBRACE") {
        if (leadingComments.length > 0) {
          Object.defineProperty(body, "trailingComments", { value: leadingComments, enumerable: false });
        }
        break;
      }
      const stmt = parseStatement();
      if (leadingComments.length > 0) {
        stmt.leadingComments = leadingComments;
      }
      body.push(stmt);
      while (peek().type === "SEMICOLON") advance();
    }
    expect("RBRACE", "Expect '}'");
    return body;
  }
  function parseStatement() {
    if (peek().type === "SEARCH") {
      const t = peek();
      throw parserError("P004", `'search' directive is only allowed at the start of the program at line ${t.line} col ${t.col}`, t);
    }
    if (peek().type === "LET") {
      advance();
      const name = expect("IDENT", "Expected identifier").lexeme;
      expect("EQUAL", "Expect '='");
      if (!exprStartTokens.has(peek().type)) {
        const t = peek();
        throw parserError("P001", `Expected expression after '=' at line ${t.line} col ${t.col}`, t);
      }
      const expr = parseAdditive();
      return { type: "VarAssign", name, expr };
    }
    switch (peek().type) {
      case "IF": {
        advance();
        expect("LPAREN", "Expect '('");
        const condition = parseAdditive();
        expect("RPAREN", "Expect ')'");
        const then = parseBlock();
        const elif = [];
        while (peek().type === "ELIF") {
          advance();
          expect("LPAREN", "Expect '('");
          const ec = parseAdditive();
          expect("RPAREN", "Expect ')'");
          const body = parseBlock();
          elif.push({ condition: ec, then: body });
        }
        let elseBranch = null;
        if (peek().type === "ELSE") {
          advance();
          elseBranch = parseBlock();
        }
        return { type: "IfStmt", condition, then, elif, else: elseBranch };
      }
      case "BREAK": {
        advance();
        return { type: "Break" };
      }
      case "CONTINUE": {
        advance();
        return { type: "Continue" };
      }
      case "RETURN": {
        advance();
        if (exprStartTokens.has(peek().type)) {
          const value = parseAdditive();
          return { type: "Return", value };
        }
        return { type: "Return" };
      }
    }
    const chain = parseChain();
    let write = null;
    let write3d = null;
    if (chain.length > 0) {
      const lastNode = chain[chain.length - 1];
      if (lastNode.type === "Write") {
        write = lastNode.surface;
      } else if (lastNode.type === "Write3D") {
        write3d = { tex3d: lastNode.tex3d, geo: lastNode.geo };
      }
    }
    return { chain, write, write3d };
  }
  function parseChain(context = "statement") {
    const firstCall = parseCall();
    const calls = [firstCall];
    while (true) {
      const savedPos = current;
      const leadingComments = collectComments();
      if (peek().type !== "DOT") {
        current = savedPos;
        break;
      }
      advance();
      const postDotComments = collectComments();
      const allComments = [...leadingComments, ...postDotComments];
      const nextType = peek().type;
      if (nextType === "WRITE" || nextType === "WRITE3D") {
        if (context === "expression") {
          const t = peek();
          throw parserError("P005", `'.write()' is only allowed in statement context at line ${t.line} col ${t.col}`, t);
        }
        const writeNode = parseWriteCall();
        if (allComments.length > 0) {
          writeNode.leadingComments = allComments;
        }
        calls.push(writeNode);
        continue;
      }
      if (nextType === "SUBCHAIN") {
        const subchainNode = parseSubchainCall();
        if (allComments.length > 0) {
          subchainNode.leadingComments = allComments;
        }
        calls.push(subchainNode);
        continue;
      }
      const call = parseCall();
      if (allComments.length > 0) {
        call.leadingComments = allComments;
      }
      calls.push(call);
    }
    return calls;
  }
  function parseWriteCall() {
    const tokenType = peek().type;
    const tokenLine = peek().line;
    const tokenCol = peek().col;
    if (tokenType === "WRITE") {
      advance();
      expect("LPAREN", "Expect '('");
      let surface = null;
      if (peek().type === "OUTPUT_REF") {
        surface = { type: "OutputRef", name: advance().lexeme };
      } else if (peek().type === "XYZ_REF") {
        surface = { type: "XyzRef", name: advance().lexeme };
      } else if (peek().type === "VEL_REF") {
        surface = { type: "VelRef", name: advance().lexeme };
      } else if (peek().type === "RGBA_REF") {
        surface = { type: "RgbaRef", name: advance().lexeme };
      } else if (peek().type === "MESH_REF") {
        surface = { type: "MeshRef", name: advance().lexeme };
      } else if (peek().type === "IDENT" && peek().lexeme === "none") {
        surface = { type: "OutputRef", name: advance().lexeme };
      } else {
        throw parserError("P005", `write() requires an explicit surface reference (e.g., o0, o1, xyz0, vel0, rgba0, mesh0, none) at line ${peek().line} col ${peek().col}`, peek());
      }
      const id = parseWriteId();
      expect("RPAREN", "Expect ')'");
      const node = {
        type: "Write",
        surface,
        loc: { line: tokenLine, col: tokenCol }
      };
      if (id !== void 0) node._id = id;
      return node;
    } else if (tokenType === "WRITE3D") {
      advance();
      expect("LPAREN", "Expect '('");
      let tex3d = null;
      if (peek().type === "IDENT" || peek().type === "OUTPUT_REF" || peek().type === "VOL_REF") {
        const tokType = peek().type;
        tex3d = tokType === "OUTPUT_REF" ? { type: "OutputRef", name: advance().lexeme } : tokType === "VOL_REF" ? { type: "VolRef", name: advance().lexeme } : { type: "Ident", name: advance().lexeme };
      } else {
        throw parserError("P005", `Expected tex3d reference in write3d() at line ${peek().line} col ${peek().col}`, peek());
      }
      expect("COMMA", "Expect ',' between tex3d and geo in write3d()");
      let geo = null;
      if (peek().type === "IDENT" || peek().type === "OUTPUT_REF" || peek().type === "GEO_REF") {
        const tokType = peek().type;
        geo = tokType === "OUTPUT_REF" ? { type: "OutputRef", name: advance().lexeme } : tokType === "GEO_REF" ? { type: "GeoRef", name: advance().lexeme } : { type: "Ident", name: advance().lexeme };
      } else {
        throw parserError("P005", `Expected geo reference in write3d() at line ${peek().line} col ${peek().col}`, peek());
      }
      const id = parseWriteId();
      expect("RPAREN", "Expect ')'");
      const node = {
        type: "Write3D",
        tex3d,
        geo,
        loc: { line: tokenLine, col: tokenCol }
      };
      if (id !== void 0) node._id = id;
      return node;
    }
    throw parserError("P005", `Expected write or write3d at line ${tokenLine} col ${tokenCol}`, { line: tokenLine, col: tokenCol });
  }
  function parseWriteId() {
    const key = tokens[current + 1];
    if (peek().type !== "COMMA" || key?.type !== "IDENT" || key.lexeme !== "_id" || tokens[current + 2]?.type !== "COLON") {
      return void 0;
    }
    advance();
    const kwargs = {};
    parseKwarg(kwargs);
    return kwargs._id;
  }
  const SUBCHAIN_KEYS = ["name", "id"];
  function parseSubchainCall() {
    const nameToken = peek();
    const tokenLine = nameToken.line;
    const tokenCol = nameToken.col;
    advance();
    expect("LPAREN", "Expect '(' after subchain");
    const argDiagnostics = [];
    const reportArgIssue = (code, message, token) => {
      if (strictSubchainArguments) {
        throw parserError(code, message, token, "error");
      }
      const position = token && typeof token === "object" ? token.position : null;
      const hasPosition = position && Number.isInteger(position.line) && position.line > 0 && Number.isInteger(position.column) && position.column > 0 && Number.isInteger(position.start) && position.start >= 0 && Number.isInteger(position.end) && position.end >= position.start;
      const hasLocation = Number.isInteger(token?.line) && token.line > 0 && Number.isInteger(token?.col) && token.col > 0;
      argDiagnostics.push({
        code,
        message,
        severity: diagnostics_default[code].severity,
        ...hasPosition ? {
          location: { line: position.line, column: position.column },
          span: { start: position.start, end: position.end }
        } : hasLocation ? { location: { line: token.line, column: token.col } } : {}
      });
    };
    const kwargs = {};
    if (peek().type !== "RPAREN") {
      if (peek().type === "STRING") {
        kwargs.name = { type: "String", value: advance().lexeme };
      } else if (peek().type === "IDENT" && tokens[current + 1]?.type === "COLON") {
        while (peek().type === "IDENT" && tokens[current + 1]?.type === "COLON") {
          const keyToken = advance();
          const key = keyToken.lexeme;
          advance();
          if (peek().type !== "STRING") {
            throw parserError("P006", `Expected string value for subchain ${key} at line ${peek().line} col ${peek().col}`, peek());
          }
          const value = advance().lexeme;
          if (!SUBCHAIN_KEYS.includes(key)) {
            reportArgIssue("P008", `Unknown subchain argument '${key}' at line ${keyToken.line} col ${keyToken.col}. Valid keys: name, id. The value is discarded.`, keyToken);
          } else if (Object.hasOwn(kwargs, key)) {
            reportArgIssue("P009", `Duplicate subchain argument '${key}' at line ${keyToken.line} col ${keyToken.col}. The last value wins.`, keyToken);
          }
          kwargs[key] = { type: "String", value };
          if (peek().type === "COMMA") {
            advance();
          } else if (peek().type === "IDENT" && tokens[current + 1]?.type === "COLON") {
            reportArgIssue("P010", `Missing ',' between subchain arguments at line ${peek().line} col ${peek().col}`, peek());
          }
        }
      }
    }
    expect("RPAREN", "Expect ')' after subchain arguments");
    expect("LBRACE", "Expect '{' to start subchain body");
    const body = [];
    while (peek().type !== "RBRACE") {
      const leadingComments = collectComments();
      if (peek().type === "RBRACE") break;
      if (peek().type !== "DOT") {
        throw parserError("P006", `Expected '.' before chain element in subchain body at line ${peek().line} col ${peek().col}`, peek());
      }
      advance();
      const postDotComments = collectComments();
      const allComments = [...leadingComments, ...postDotComments];
      const call = parseCall();
      if (allComments.length > 0) {
        call.leadingComments = allComments;
      }
      body.push(call);
    }
    expect("RBRACE", "Expect '}' to end subchain body");
    if (body.length === 0) {
      throw parserError("P006", `Subchain body cannot be empty at line ${tokenLine} col ${tokenCol}`, nameToken);
    }
    const node = {
      type: "Subchain",
      name: kwargs.name?.value || null,
      id: kwargs.id?.value || null,
      body,
      loc: { line: tokenLine, col: tokenCol }
    };
    if (argDiagnostics.length > 0) {
      Object.defineProperty(node, "subchainArgumentDiagnostics", {
        value: argDiagnostics,
        enumerable: false
      });
    }
    return node;
  }
  function parseCall() {
    const nameToken = expect("IDENT", "Expected identifier");
    if (peek().type === "DOT") {
      const next = tokens[current + 1];
      if (next && next.type === "IDENT") {
        const after = tokens[current + 2];
        if (after?.type === "LPAREN") {
          throw parserError(
            "P007",
            `Inline namespace syntax '${nameToken.lexeme}.${next.lexeme}()' is not allowed. Use 'search ${nameToken.lexeme}' at the start of the program instead, at line ${nameToken.line} col ${nameToken.col}`,
            nameToken
          );
        }
      }
    }
    expect("LPAREN", "Expect '('");
    const args = [];
    const kwargs = {};
    let keyword = false;
    let positional = false;
    const allowMixed = nameToken.lexeme === "midi" || nameToken.lexeme === "audio";
    skipComments();
    if (peek().type !== "RPAREN") {
      while (true) {
        skipComments();
        if (peek().type === "IDENT" && tokens[current + 1]?.type === "COLON") {
          if (positional && !allowMixed) {
            const t = peek();
            throw parserError("P007", `Cannot mix positional and keyword arguments at line ${t.line} col ${t.col}`, t);
          }
          keyword = true;
          parseKwarg(kwargs);
        } else {
          if (keyword && !allowMixed) {
            const t = peek();
            throw parserError("P007", `Cannot mix positional and keyword arguments at line ${t.line} col ${t.col}`, t);
          }
          positional = true;
          args.push(parseArg());
        }
        skipComments();
        if (peek().type !== "COMMA") break;
        advance();
        skipComments();
        if (peek().type === "RPAREN") break;
      }
    }
    expect("RPAREN", "Expect ')'");
    const call = { type: "Call", name: nameToken.lexeme, args, loc: { line: nameToken.line, col: nameToken.col } };
    if (keyword) call.kwargs = kwargs;
    if (nameToken.lexeme === "from") {
      return transformFromInvocation(call, nameToken);
    }
    if (nameToken.lexeme === "osc") {
      const oscKwargs = /* @__PURE__ */ new Set(["type", "min", "max", "speed", "offset", "seed"]);
      const hasTypeKwarg = kwargs && "type" in kwargs;
      const firstArgIsOscKind = args.length > 0 && args[0] && args[0].type === "Member" && args[0].path && args[0].path[0] === "oscKind";
      const isBareOsc = args.length === 0 && (!kwargs || Object.keys(kwargs).length === 0);
      const hasOnlyOscKwargs = kwargs && Object.keys(kwargs).length > 0 && Object.keys(kwargs).every((k) => oscKwargs.has(k));
      if (hasTypeKwarg || firstArgIsOscKind || isBareOsc || hasOnlyOscKwargs) {
        return transformOscInvocation(call, nameToken);
      }
    }
    if (nameToken.lexeme === "midi") {
      return transformMidiInvocation(call, nameToken);
    }
    if (nameToken.lexeme === "audio") {
      return transformAudioInvocation(call, nameToken);
    }
    if (nameToken.lexeme === "read") {
      let surface = args[0] || kwargs.tex || kwargs.surface;
      const node = {
        type: "Read",
        surface,
        loc: { line: nameToken.line, col: nameToken.col }
      };
      if (kwargs._skip?.type === "Boolean" && kwargs._skip.value === true) {
        node._skip = true;
      }
      if (kwargs._id !== void 0) node._id = kwargs._id;
      return node;
    }
    if (nameToken.lexeme === "read3d") {
      let tex3d = args[0] || kwargs.tex3d;
      let geo = args[1] || kwargs.geo;
      const node = {
        type: "Read3D",
        tex3d,
        geo: geo || null,
        // null for single-arg form
        loc: { line: nameToken.line, col: nameToken.col }
      };
      if (kwargs._skip?.type === "Boolean" && kwargs._skip.value === true) {
        node._skip = true;
      }
      if (kwargs._id !== void 0) node._id = kwargs._id;
      return node;
    }
    return call;
  }
  function locOf2(token) {
    return { line: token.line, col: token.col };
  }
  function parseArg() {
    return parseAdditive();
  }
  function parseAdditive() {
    let node = parseMultiplicative();
    while (peek().type === "PLUS" || peek().type === "MINUS") {
      const op = advance().type;
      const right = parseMultiplicative();
      const l = toNumber(node);
      const r = toNumber(right);
      node = { type: "Number", value: op === "PLUS" ? l + r : l - r, loc: node.loc };
    }
    return node;
  }
  function parseMultiplicative() {
    let node = parseUnary();
    while (peek().type === "STAR" || peek().type === "SLASH") {
      const op = advance().type;
      const right = parseUnary();
      const l = toNumber(node);
      const r = toNumber(right);
      node = { type: "Number", value: op === "STAR" ? l * r : l / r, loc: node.loc };
    }
    return node;
  }
  function parseUnary() {
    if (peek().type === "PLUS") {
      advance();
      return parseUnary();
    }
    if (peek().type === "MINUS") {
      advance();
      const val = parseUnary();
      return { type: "Number", value: -toNumber(val), loc: val.loc };
    }
    return parsePrimary();
  }
  function parsePrimary() {
    const token = peek();
    switch (token.type) {
      case "NUMBER":
        advance();
        return { type: "Number", value: parseFloat(token.lexeme), loc: locOf2(token) };
      case "STRING":
        advance();
        return { type: "String", value: token.lexeme, loc: locOf2(token) };
      case "HEX": {
        advance();
        const hex = token.lexeme.slice(1);
        let r, g, b, a = 1;
        if (hex.length === 3) {
          r = parseInt(hex[0] + hex[0], 16);
          g = parseInt(hex[1] + hex[1], 16);
          b = parseInt(hex[2] + hex[2], 16);
        } else if (hex.length === 6) {
          r = parseInt(hex.slice(0, 2), 16);
          g = parseInt(hex.slice(2, 4), 16);
          b = parseInt(hex.slice(4, 6), 16);
        } else if (hex.length === 8) {
          r = parseInt(hex.slice(0, 2), 16);
          g = parseInt(hex.slice(2, 4), 16);
          b = parseInt(hex.slice(4, 6), 16);
          a = parseInt(hex.slice(6, 8), 16) / 255;
        }
        return { type: "Color", value: [r / 255, g / 255, b / 255, a], loc: locOf2(token) };
      }
      case "LBRACKET": {
        const startLine = token.line;
        const startCol = token.col;
        const bracketPosition = token.position;
        advance();
        const elements = [];
        skipComments();
        if (peek().type !== "RBRACKET") {
          elements.push(parseArg());
          skipComments();
          while (peek().type === "COMMA") {
            advance();
            skipComments();
            if (peek().type === "RBRACKET") break;
            elements.push(parseArg());
            skipComments();
          }
        }
        if (peek().type !== "RBRACKET") {
          const t = peek();
          throw parserError("P001", `Expected ']' at line ${t.line} col ${t.col}`, t);
        }
        advance();
        const arrayNode = { type: "ArrayLiteral", elements, loc: { line: startLine, col: startCol } };
        if (bracketPosition) {
          Object.defineProperty(arrayNode, "position", {
            value: {
              line: bracketPosition.line,
              column: bracketPosition.column,
              start: bracketPosition.start,
              end: bracketPosition.end
            },
            enumerable: false
          });
        }
        return arrayNode;
      }
      case "FUNC":
        advance();
        return { type: "Func", src: token.lexeme };
      case "TRUE":
        advance();
        return { type: "Boolean", value: true, loc: locOf2(token) };
      case "FALSE":
        advance();
        return { type: "Boolean", value: false, loc: locOf2(token) };
      case "IDENT": {
        if (token.lexeme === "Math" && tokens[current + 1]?.type === "DOT" && tokens[current + 2]?.type === "IDENT" && tokens[current + 2].lexeme === "PI") {
          advance();
          advance();
          advance();
          return { type: "Number", value: Math.PI, loc: locOf2(token) };
        }
        if (tokens[current + 1]?.type === "LPAREN" || hasCallAfterDot(current)) {
          const chain = parseChain("expression");
          return chain.length === 1 ? chain[0] : { type: "Chain", chain };
        }
        advance();
        const path = [token.lexeme];
        while (peek().type === "DOT") {
          const next = tokens[current + 1];
          if (!next) break;
          if (tokens[current + 2]?.type === "LPAREN") break;
          if (!memberTokenTypes.has(next.type)) {
            throw parserError("P001", `Expected identifier after '.' at line ${next.line} col ${next.col}`, next);
          }
          advance();
          advance();
          path.push(next.lexeme);
        }
        if (path.length > 1) {
          return { type: "Member", path };
        }
        const ident = { type: "Ident", name: path[0] };
        if (token.position) {
          Object.defineProperty(ident, "position", {
            value: { line: token.position.line, column: token.position.column, start: token.position.start, end: token.position.end },
            enumerable: false
          });
        }
        return ident;
      }
      case "OUTPUT_REF":
        advance();
        return { type: "OutputRef", name: token.lexeme };
      case "SOURCE_REF":
        advance();
        return { type: "SourceRef", name: token.lexeme };
      case "VOL_REF":
        advance();
        return { type: "VolRef", name: token.lexeme };
      case "GEO_REF":
        advance();
        return { type: "GeoRef", name: token.lexeme };
      case "XYZ_REF":
        advance();
        return { type: "XyzRef", name: token.lexeme };
      case "VEL_REF":
        advance();
        return { type: "VelRef", name: token.lexeme };
      case "RGBA_REF":
        advance();
        return { type: "RgbaRef", name: token.lexeme };
      case "MESH_REF":
        advance();
        return { type: "MeshRef", name: token.lexeme };
      case "LPAREN": {
        advance();
        const expr = parseAdditive();
        expect("RPAREN", "Expect ')'");
        return expr;
      }
      default:
        throw parserError("P001", `Unexpected token ${token.type} at line ${token.line} col ${token.col}`, token);
    }
  }
  function toNumber(node) {
    if (node.type !== "Number") {
      throw parserError("P001", "Expected number", {
        position: node.position,
        line: node.loc?.line,
        col: node.loc?.col
      });
    }
    return node.value;
  }
  function parseKwarg(obj) {
    const key = expect("IDENT", "Expected identifier").lexeme;
    expect("COLON", "Expect ':'");
    skipComments();
    if (!exprStartTokens.has(peek().type)) {
      const t = peek();
      throw parserError("P001", `Expected expression after '=' at line ${t.line} col ${t.col}`, t);
    }
    obj[key] = parseArg();
  }
  return parseProgram();
}

// shaders/src/lang/enums.js
var legacyEnums = {};
var mutableEnums = legacyEnums;
var frozenEnums = null;
function deepMerge(target, source) {
  if (!source || typeof source !== "object") return target;
  for (const key of Object.keys(source)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const sourceVal = source[key];
    const targetVal = target[key];
    if (sourceVal && typeof sourceVal === "object" && !Array.isArray(sourceVal) && targetVal && typeof targetVal === "object" && !Array.isArray(targetVal) && !("type" in sourceVal)) {
      if (Object.isFrozen(targetVal)) {
        target[key] = deepMerge({ ...targetVal }, sourceVal);
      } else {
        deepMerge(targetVal, sourceVal);
      }
    } else {
      target[key] = sourceVal;
    }
  }
  return target;
}
function deepClone(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(deepClone);
  const clone = {};
  for (const key of Object.keys(obj)) {
    clone[key] = deepClone(obj[key]);
  }
  return clone;
}
function cloneEnumTree(source, mergeEnumsFn) {
  if (!mergeEnumsFn) return deepClone(source);
  const clone = {};
  mergeEnumsFn(clone, source);
  return clone;
}
function deepFreezeEnumTree(node) {
  if (!node || typeof node !== "object" || Object.isFrozen(node)) {
    return node;
  }
  Object.freeze(node);
  for (const child of Object.values(node)) {
    if (child && typeof child === "object") {
      deepFreezeEnumTree(child);
    }
  }
  return node;
}
function rebuildFrozenEnums(mergeEnumsFn) {
  const clone = cloneEnumTree(mutableEnums, mergeEnumsFn);
  frozenEnums = deepFreezeEnumTree(clone);
}
async function mergeIntoEnums(source, mergeEnumsFn) {
  if (!source || typeof source !== "object") {
    return frozenEnums;
  }
  if (mergeEnumsFn) {
    mergeEnumsFn(mutableEnums, source);
  } else {
    deepMerge(mutableEnums, source);
  }
  rebuildFrozenEnums(mergeEnumsFn);
  return frozenEnums;
}
rebuildFrozenEnums();

// share/palettes.json
var palettes_default = {
  none: { mode: "none", amp: [0.5, 0.5, 0.5], freq: [2, 2, 2], offset: [0.5, 0.5, 0.5], phase: [1, 1, 1] },
  seventiesShirt: { mode: "rgb", amp: [0.76, 0.88, 0.37], freq: [1, 1, 1], offset: [0.93, 0.97, 0.52], phase: [0.21, 0.41, 0.56] },
  fiveG: { mode: "rgb", amp: [0.56851584, 0.7740668, 0.23485267], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.727029, 0.08039695, 0.10427457] },
  afterimage: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.3, 0.2, 0.2] },
  barstow: { mode: "rgb", amp: [0.45, 0.2, 0.1], freq: [1, 1, 1], offset: [0.7, 0.2, 0.2], phase: [0.5, 0.4, 0] },
  bloob: { mode: "rgb", amp: [0.09, 0.59, 0.48], freq: [1, 1, 1], offset: [0.2, 0.31, 0.98], phase: [0.88, 0.4, 0.33] },
  blueSkies: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.1, 0.4, 0.7], phase: [0.1, 0.1, 0.1] },
  brushedMetal: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0, 0.1, 0.2] },
  burningSky: { mode: "rgb", amp: [0.7259015, 0.7004237, 0.9494409], freq: [1, 1, 1], offset: [0.63290054, 0.37883538, 0.29405284], phase: [0, 0.1, 0.2] },
  california: { mode: "rgb", amp: [0.94, 0.33, 0.27], freq: [1, 1, 1], offset: [0.74, 0.37, 0.73], phase: [0.44, 0.17, 0.88] },
  columbia: { mode: "rgb", amp: [1, 0.7, 1], freq: [1, 1, 1], offset: [1, 0.4, 0.9], phase: [0.4, 0.5, 0.6] },
  cottonCandy: { mode: "rgb", amp: [0.51, 0.39, 0.41], freq: [1, 1, 1], offset: [0.59, 0.53, 0.94], phase: [0.15, 0.41, 0.46] },
  darkSatin: { mode: "hsv", amp: [0, 0, 0.51], freq: [1, 1, 1], offset: [0, 0, 0.43], phase: [0, 0, 0.36] },
  dealerHat: { mode: "rgb", amp: [0.83, 0.45, 0.19], freq: [1, 1, 1], offset: [0.79, 0.45, 0.35], phase: [0.28, 0.91, 0.61] },
  dreamy: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0, 0.2, 0.25] },
  eventHorizon: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.22, 0.48, 0.62], phase: [0.1, 0.3, 0.2] },
  ghostly: { mode: "hsv", amp: [0.02, 0.92, 0.76], freq: [1, 1, 1], offset: [0.51, 0.49, 0.51], phase: [0.71, 0.23, 0.66] },
  grayscale: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [2, 2, 2], offset: [0.5, 0.5, 0.5], phase: [1, 1, 1] },
  hazySunset: { mode: "rgb", amp: [0.79, 0.56, 0.22], freq: [1, 1, 1], offset: [0.96, 0.5, 0.49], phase: [0.15, 0.98, 0.87] },
  heatmap: { mode: "rgb", amp: [0.75804377, 0.62868536, 0.2227562], freq: [1, 1, 1], offset: [0.35536355, 0.12935615, 0.17060602], phase: [0, 0.25, 0.5] },
  hypercolor: { mode: "rgb", amp: [0.79, 0.5, 0.23], freq: [1, 1, 1], offset: [0.75, 0.47, 0.45], phase: [0.08, 0.84, 0.16] },
  jester: { mode: "rgb", amp: [0.7, 0.81, 0.73], freq: [1, 1, 1], offset: [0.1, 0.22, 0.27], phase: [0.99, 0.12, 0.94] },
  justBlue: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [0, 0, 1], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5] },
  justCyan: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [0, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5] },
  justGreen: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [0, 1, 0], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5] },
  justPurple: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 0, 1], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5] },
  justRed: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 0, 0], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5] },
  justYellow: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 0], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5] },
  mars: { mode: "rgb", amp: [0.74, 0.33, 0.09], freq: [1, 1, 1], offset: [0.62, 0.2, 0.2], phase: [0.2, 0.1, 0] },
  modesto: { mode: "rgb", amp: [0.56, 0.68, 0.39], freq: [1, 1, 1], offset: [0.72, 0.07, 0.62], phase: [0.25, 0.4, 0.41] },
  moss: { mode: "rgb", amp: [0.78, 0.39, 0.07], freq: [1, 1, 1], offset: [0, 0.53, 0.33], phase: [0.94, 0.92, 0.9] },
  neptune: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.2, 0.64, 0.62], phase: [0.15, 0.2, 0.3] },
  netOfGems: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.64, 0.12, 0.84], phase: [0.1, 0.25, 0.15] },
  organic: { mode: "rgb", amp: [0.42, 0.42, 0.04], freq: [1, 1, 1], offset: [0.47, 0.27, 0.27], phase: [0.41, 0.14, 0.11] },
  papaya: { mode: "rgb", amp: [0.65, 0.4, 0.11], freq: [1, 1, 1], offset: [0.72, 0.45, 0.08], phase: [0.71, 0.8, 0.84] },
  radioactive: { mode: "rgb", amp: [0.62, 0.79, 0.11], freq: [1, 1, 1], offset: [0.22, 0.56, 0.17], phase: [0.15, 0.1, 0.25] },
  royal: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.41, 0.22, 0.67], phase: [0.2, 0.25, 0.2] },
  santaCruz: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.25, 0.5, 0.75] },
  sherbet: { mode: "rgb", amp: [0.6059281, 0.17591387, 0.17166573], freq: [1, 1, 1], offset: [0.5224456, 0.3864609, 0.36020845], phase: [0, 0.25, 0.5] },
  sherbetDouble: { mode: "rgb", amp: [0.6059281, 0.17591387, 0.17166573], freq: [2, 2, 2], offset: [0.5224456, 0.3864609, 0.36020845], phase: [0, 0.25, 0.5] },
  silvermane: { mode: "oklab", amp: [0.42, 0, 0], freq: [2, 2, 2], offset: [0.45, 0.5, 0.42], phase: [0.63, 1, 1] },
  skykissed: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.83, 0.6, 0.63], phase: [0.3, 0.1, 0] },
  solaris: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.6, 0.4, 0.1], phase: [0.3, 0.2, 0.1] },
  spooky: { mode: "oklab", amp: [0.46, 0.73, 0.19], freq: [1, 1, 1], offset: [0.27, 0.79, 0.78], phase: [0.27, 0.16, 0.04] },
  springtime: { mode: "rgb", amp: [0.67, 0.25, 0.27], freq: [1, 1, 1], offset: [0.74, 0.48, 0.46], phase: [0.07, 0.79, 0.39] },
  sproingtime: { mode: "rgb", amp: [0.9, 0.43, 0.34], freq: [1, 1, 1], offset: [0.56, 0.69, 0.32], phase: [0.03, 0.8, 0.4] },
  sulphur: { mode: "rgb", amp: [0.73, 0.36, 0.52], freq: [1, 1, 1], offset: [0.78, 0.68, 0.15], phase: [0.74, 0.93, 0.28] },
  summoning: { mode: "rgb", amp: [1, 0, 0.8], freq: [1, 1, 1], offset: [0, 0, 0], phase: [0, 0.5, 0.1] },
  superhero: { mode: "rgb", amp: [1, 0.25, 0.5], freq: [0.5, 0.5, 0.5], offset: [0, 0, 0.25], phase: [0.5, 0, 0] },
  toxic: { mode: "rgb", amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.26, 0.57, 0.03], phase: [0, 0.1, 0.3] },
  tropicalia: { mode: "oklab", amp: [0.28, 0.08, 0.65], freq: [1, 1, 1], offset: [0.48, 0.6, 0.03], phase: [0.1, 0.15, 0.3] },
  tungsten: { mode: "rgb", amp: [0.65, 0.93, 0.73], freq: [1, 1, 1], offset: [0.31, 0.21, 0.27], phase: [0.43, 0.45, 0.48] },
  vaporwave: { mode: "rgb", amp: [0.9, 0.76, 0.63], freq: [1, 1, 1], offset: [0, 0.19, 0.68], phase: [0.43, 0.23, 0.32] },
  vibrant: { mode: "rgb", amp: [0.78, 0.63, 0.68], freq: [1, 1, 1], offset: [0.41, 0.03, 0.16], phase: [0.81, 0.61, 0.06] },
  vintage: { mode: "rgb", amp: [0.97, 0.74, 0.23], freq: [1, 1, 1], offset: [0.97, 0.38, 0.35], phase: [0.34, 0.41, 0.44] },
  vintagePhoto: { mode: "rgb", amp: [0.68, 0.79, 0.57], freq: [1, 1, 1], offset: [0.56, 0.35, 0.14], phase: [0.73, 0.9, 0.99] }
};

// shaders/src/palettes.js
var TAU = Math.PI * 2;
var PALETTES = palettes_default;
var palettes_default2 = PALETTES;

// shaders/src/lang/std_enums.js
var paletteEnum = {};
Object.keys(palettes_default2).forEach((name, index) => {
  paletteEnum[name] = { type: "Number", value: index };
});
var oscKindEnum = {
  sine: { type: "Number", value: 0 },
  // 0 -> 1 -> 0
  tri: { type: "Number", value: 1 },
  // 0 -> 1 -> 0 (linear)
  saw: { type: "Number", value: 2 },
  // 0 -> 1
  sawInv: { type: "Number", value: 3 },
  // 1 -> 0
  square: { type: "Number", value: 4 },
  // on/off
  noise: { type: "Number", value: 5 },
  // periodic noise (alias for noise1d)
  noise1d: { type: "Number", value: 5 },
  // scrolling periodic noise
  noise2d: { type: "Number", value: 6 }
  // two-stage periodic noise
};
var midiModeEnum = {
  noteChange: { type: "Number", value: 0 },
  // value from note regardless of gate
  gateNote: { type: "Number", value: 1 },
  // value from note only while gate on
  gateVelocity: { type: "Number", value: 2 },
  // value from velocity only while gate on
  triggerNote: { type: "Number", value: 3 },
  // note value with time-based falloff
  velocity: { type: "Number", value: 4 },
  // velocity with time-based falloff (default)
  cc: { type: "Number", value: 5 },
  // 7-bit control change
  cc14: { type: "Number", value: 6 },
  // paired 14-bit control change
  nrpn: { type: "Number", value: 7 },
  pitchBend: { type: "Number", value: 8 },
  pressure: { type: "Number", value: 9 },
  polyPressure: { type: "Number", value: 10 }
};
var audioBandEnum = {
  low: { type: "Number", value: 0 },
  // Low frequency band (~0-200Hz)
  mid: { type: "Number", value: 1 },
  // Mid frequency band (~200-2000Hz)
  high: { type: "Number", value: 2 },
  // High frequency band (~2000Hz+)
  vol: { type: "Number", value: 3 },
  // Overall volume (average)
  raw: { type: "Number", value: 4 }
  // Bipolar time-domain/DC signal (-1 to 1)
};
var stdEnums = {
  channel: {
    r: { type: "Number", value: 0 },
    g: { type: "Number", value: 1 },
    b: { type: "Number", value: 2 },
    a: { type: "Number", value: 3 }
  },
  color: {
    mono: { type: "Number", value: 0 },
    rgb: { type: "Number", value: 1 },
    hsv: { type: "Number", value: 2 }
  },
  oscType: {
    sine: { type: "Number", value: 0 },
    linear: { type: "Number", value: 1 },
    sawtooth: { type: "Number", value: 2 },
    sawtoothInv: { type: "Number", value: 3 },
    square: { type: "Number", value: 4 },
    noise1d: { type: "Number", value: 5 },
    noise2d: { type: "Number", value: 6 }
  },
  oscKind: oscKindEnum,
  midiMode: midiModeEnum,
  midiZone: { lower: { type: "Number", value: 0 }, upper: { type: "Number", value: 1 } },
  audioBand: audioBandEnum,
  palette: paletteEnum
};

// shaders/src/lang/ops.js
var ops = {};
function registerOp(name, spec) {
  ops[name] = spec;
}

// shaders/src/lang/enumPaths.js
function normalizeMemberPath(value) {
  if (!value) {
    return null;
  }
  if (Array.isArray(value)) {
    const parts = value.filter((seg) => typeof seg === "string" && seg.length);
    return parts.length ? parts : null;
  }
  if (typeof value === "string") {
    const parts = value.split(".").map((seg) => seg.trim()).filter(Boolean);
    return parts.length ? parts : null;
  }
  if (typeof value === "number") {
    return [String(value)];
  }
  return null;
}
function pathStartsWith(path, prefix) {
  if (!Array.isArray(prefix) || !prefix.length) {
    return true;
  }
  if (!Array.isArray(path) || path.length < prefix.length) {
    return false;
  }
  for (let i = 0; i < prefix.length; i++) {
    if (path[i] !== prefix[i]) {
      return false;
    }
  }
  return true;
}
function applyEnumPrefix(path, prefix) {
  if (!Array.isArray(path) || !path.length) {
    return path;
  }
  if (!Array.isArray(prefix) || !prefix.length) {
    return path.slice ? path.slice() : path;
  }
  if (pathStartsWith(path, prefix)) {
    return path.slice();
  }
  for (let i = 1; i < prefix.length; i++) {
    const suffix = prefix.slice(i);
    if (pathStartsWith(path, suffix)) {
      return prefix.slice(0, i).concat(path);
    }
  }
  return prefix.concat(path);
}

// shaders/src/lang/paramAliases.js
var ALIAS_EOL_DATE = "2027-06-01";
var registry = /* @__PURE__ */ Object.create(null);
function registerParamAliases(opName, aliases) {
  if (!registry[opName]) {
    registry[opName] = /* @__PURE__ */ Object.create(null);
  }
  Object.assign(registry[opName], aliases);
}
function getParamAliases(opName) {
  const aliases = registry[opName];
  return aliases ? { ...aliases } : {};
}
function resolveParamAliases(opName, kwargs) {
  const warnings = [];
  const aliases = registry[opName];
  if (!aliases) return warnings;
  for (const oldName in aliases) {
    if (!(oldName in kwargs)) continue;
    const newName = aliases[oldName];
    if (!(newName in kwargs)) {
      kwargs[newName] = kwargs[oldName];
    }
    delete kwargs[oldName];
    warnings.push(
      `param '${oldName}' is deprecated, use '${newName}' instead. Aliases will be removed on ${ALIAS_EOL_DATE}.`
    );
  }
  return warnings;
}

// shaders/src/lang/effectAliases.js
var registry2 = /* @__PURE__ */ Object.create(null);
function registerEffectAlias(oldOpName, newName) {
  registry2[oldOpName] = newName;
}
function checkEffectAlias(opName) {
  const newName = registry2[opName];
  if (!newName) return null;
  const oldName = opName.includes(".") ? opName.split(".").pop() : opName;
  return `effect '${oldName}' is deprecated, use '${newName}' instead.`;
}

// shaders/src/lang/stringLiterals.js
function decodeJsonStringLiteralContent(raw) {
  try {
    return JSON.parse(`"${raw}"`);
  } catch {
    let decoded = "";
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] !== "\\" || i + 1 >= raw.length) {
        decoded += raw[i];
        continue;
      }
      const next = raw[++i];
      const escapes = {
        "'": "'",
        '"': '"',
        "\\": "\\",
        n: "\n",
        r: "\r",
        t: "	",
        b: "\b",
        f: "\f",
        v: "\v",
        0: "\0"
      };
      if (Object.prototype.hasOwnProperty.call(escapes, next)) {
        decoded += escapes[next];
      } else {
        decoded += `\\${next}`;
      }
    }
    return decoded;
  }
}

// shaders/src/lang/validator.js
var ALLOWED_STRING_PARAMS = /* @__PURE__ */ new Set([
  "text.text",
  // Text content for text overlay effect
  "text.font",
  // Font family for text overlay effect
  "text.justify",
  // Text justification (left/center/right)
  // Named cut within the family ("Bold Italic", or "Argon Medium Italic" for
  // a family bundling several typefaces). Same category as text.font above:
  // the valid values are whatever the host's installed font bundle provides,
  // so this cannot be an enum or a choices map. It has to reach the DSL or
  // the unparser drops it and every recompile reverts the text to the
  // family's first cut.
  "text.style",
  // MIDI input identity mirrors the Web MIDI MIDIPort surface. These are
  // descriptor fields rather than effect parameters, but remain here so
  // every accepted free-form string has one auditable allowlist.
  "midi.name",
  "midi.id",
  // Audio input identity mirrors MediaDeviceInfo. As with MIDI, these are
  // descriptor fields and the only audio strings permitted through the DSL.
  "audio.name",
  "audio.id"
]);
var stateSurfaces = /* @__PURE__ */ new Set(["time", "frame", "mouse", "resolution", "seed", "a"]);
var stateValues = /* @__PURE__ */ new Set(["time", "frame", "mouse", "resolution", "seed", "a", "u1", "u2", "u3", "u4", "s1", "s2", "b1", "b2", "a1", "a2", "deltaTime"]);
var STARTER_OPS = /* @__PURE__ */ new Set();
var SURFACE_PASSTHROUGH_CALLS = /* @__PURE__ */ new Set(["read"]);
var validatorHooks = {};
var AUTOMATION_FIELDS = {
  Oscillator: ["oscType", "min", "max", "speed", "offset", "seed"],
  Midi: ["channel", "mode", "min", "max", "sensitivity", "name", "id", "cc", "nrpn", "zone", "members"],
  Audio: ["band", "min", "max", "channel", "name", "id"]
};
var MAX_AUTOMATION_DEPTH = 8;
function registerValidatorHook(name, hook) {
  if (typeof name === "string" && typeof hook === "function") {
    validatorHooks[name] = hook;
  }
}
function registerStarterOps(names = []) {
  if (!Array.isArray(names)) {
    return;
  }
  names.forEach((name) => {
    if (typeof name === "string" && name) {
      STARTER_OPS.add(name);
    }
  });
}
function isStarterOp(name) {
  if (typeof name !== "string") {
    return false;
  }
  if (name === "particles" || name === "render.particles") return false;
  if (STARTER_OPS.has(name)) {
    return true;
  }
  const parts = name.split(".");
  if (parts.length > 1) {
    const canonical = parts[parts.length - 1];
    if (STARTER_OPS.has(canonical)) {
      for (const op of STARTER_OPS) {
        if (op.endsWith("." + canonical)) {
          return false;
        }
      }
      return true;
    }
  }
  return false;
}
function clamp(value, min, max) {
  if (typeof min === "number" && value < min) return min;
  if (typeof max === "number" && value > max) return max;
  return value;
}
function toBoolean(value) {
  return typeof value === "number" ? value !== 0 : !!value;
}
function toSurface(arg) {
  if (!arg) return null;
  if (arg.type === "OutputRef") return { kind: "output", name: arg.name };
  if (arg.type === "SourceRef") return { kind: "source", name: arg.name };
  if (arg.type === "XyzRef") return { kind: "xyz", name: arg.name };
  if (arg.type === "VelRef") return { kind: "vel", name: arg.name };
  if (arg.type === "RgbaRef") return { kind: "rgba", name: arg.name };
  if (arg.type === "MeshRef") return { kind: "mesh", name: arg.name };
  if (arg.type === "Ident" && arg.name === "none") return { kind: "output", name: "none" };
  if (arg.type === "Ident" && stateSurfaces.has(arg.name)) return { kind: "state", name: arg.name };
  return null;
}
function callToSurface(node) {
  if (!node || typeof node !== "object") {
    return null;
  }
  if (node.type === "Chain" && Array.isArray(node.chain) && node.chain.length === 1) {
    return callToSurface(node.chain[0]);
  }
  if (node.type !== "Call" || !SURFACE_PASSTHROUGH_CALLS.has(node.name)) {
    return null;
  }
  let target = null;
  if (Array.isArray(node.args) && node.args.length) {
    target = node.args[0];
  }
  if (!target && node.kwargs && typeof node.kwargs === "object") {
    target = node.kwargs.tex;
  }
  if (!target) {
    return null;
  }
  return toSurface(target);
}
function validate(ast) {
  const diagnosticsList = [];
  const readsBeforeLet = /* @__PURE__ */ new WeakSet();
  function pushDiag(code, node, message = diagnostics_default[code].message) {
    if (node && typeof node === "object" && readsBeforeLet.has(node)) return;
    let enrichedMessage = message;
    const identName = extractIdentifierName(node);
    if (identName && !message.includes(identName) && !message.includes("'")) {
      enrichedMessage = `${message}: '${identName}'`;
    }
    let location = null;
    if (node?.loc) {
      location = { line: node.loc.line, column: node.loc.column ?? node.loc.col };
    }
    diagnosticsList.push({
      code,
      message: enrichedMessage,
      severity: diagnostics_default[code].severity,
      nodeId: node?.id,
      ...location && { location },
      ...identName && { identifier: identName }
    });
  }
  function extractIdentifierName(node) {
    if (!node) return null;
    if (node.type === "Ident") return node.name;
    if (node.type === "Member" && Array.isArray(node.path)) return node.path.join(".");
    if (node.type === "Call") return node.name;
    if (node.type === "Func" && node.src) return `{${node.src.slice(0, 30)}${node.src.length > 30 ? "..." : ""}}`;
    if (node.name) return node.name;
    if (node.value) return String(node.value);
    return `[${node.type || "unknown"}]`;
  }
  const plans = [];
  const render = ast.render ? ast.render.name : null;
  let tempIndex = 0;
  const ELEMENT_ID = /^[A-Za-z][A-Za-z0-9_]*$/;
  function keepElementId(idNode, args) {
    if (idNode?.type === "String" && idNode._varRef === void 0 && ELEMENT_ID.test(idNode.value)) {
      args._id = idNode.value;
    }
  }
  const programSearchOrder = ast.namespace?.searchOrder;
  if (!programSearchOrder || programSearchOrder.length === 0) {
    throw new Error("Missing required 'search' directive. Every program must start with 'search <namespace>, ...' to specify namespace search order.");
  }
  const symbols = /* @__PURE__ */ new Map();
  function resolveEnum(path) {
    if (!Array.isArray(path) || path.length === 0) return void 0;
    let [head, ...rest] = path;
    let cur;
    if (symbols.has(head)) {
      cur = symbols.get(head);
      if (cur && (cur.type === "Number" || cur.type === "Boolean")) cur = cur.value;
    } else if (Object.prototype.hasOwnProperty.call(frozenEnums, head)) {
      cur = frozenEnums[head];
    } else if (Object.prototype.hasOwnProperty.call(stdEnums, head)) {
      cur = stdEnums[head];
    } else {
      return void 0;
    }
    for (const part of rest) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, part)) {
        cur = cur[part];
      } else {
        return void 0;
      }
    }
    if (cur && (cur.type === "Number" || cur.type === "Boolean")) return cur.value;
    return cur;
  }
  function isOwnChoice(def, name) {
    if (def.choices && typeof def.choices[name] === "number") return true;
    const enumPath = def.enumPath || def.enum;
    if (!enumPath) return false;
    const resolved = resolveEnum(applyEnumPrefix([name], normalizeMemberPath(enumPath)));
    return typeof resolved === "number";
  }
  function clone(node) {
    return node && typeof node === "object" ? JSON.parse(JSON.stringify(node)) : node;
  }
  function canResolveOpName(name) {
    for (const ns of programSearchOrder) {
      if (ops[`${ns}.${name}`]) return true;
    }
    return false;
  }
  function isWrittenMixed(call) {
    if (call.positionalsByIndex) return false;
    return !!(call.args && call.args.length > 0 && call.kwargs && Object.keys(call.kwargs).length > 0);
  }
  function resolveCall(call) {
    if (symbols.has(call.name)) {
      const val = symbols.get(call.name);
      if (val.type === "Ident") {
        return { ...call, name: val.name };
      }
      if (val.type === "Call") {
        const mergedArgs = val.args ? val.args.slice() : [];
        const callArgs = call.args || [];
        for (let i = 0; i < callArgs.length; i++) {
          mergedArgs.push(callArgs[i]);
        }
        let mergedKw = val.kwargs ? { ...val.kwargs } : void 0;
        if (call.kwargs) {
          mergedKw = mergedKw || {};
          for (const [k, v] of Object.entries(call.kwargs)) mergedKw[k] = v;
        }
        const merged = { type: "Call", name: val.name, args: mergedArgs };
        if (mergedKw && mergedArgs.length > 0 && !isWrittenMixed(val) && !isWrittenMixed(call)) {
          const hasBoundKeyword = Object.keys(val.kwargs || {}).some((key) => key !== "_skip" && key !== "_id");
          merged.positionalsByIndex = {
            colorSplatLimit: hasBoundKeyword ? val.positionalsByIndex?.colorSplatLimit ?? val.args.length : mergedArgs.length
          };
        }
        const loc = call.loc ?? val.loc;
        if (loc) merged.loc = loc;
        if (mergedKw) merged.kwargs = mergedKw;
        if (call.namespace) {
          merged.namespace = { ...call.namespace };
        } else if (val.namespace) {
          merged.namespace = { ...val.namespace };
        }
        return merged;
      }
    }
    return call;
  }
  function firstChainCall(node) {
    if (!node || typeof node !== "object") return null;
    if (node.type === "Call") return node;
    if (node.type === "Chain") {
      const head = node.chain && node.chain[0];
      return head && head.type === "Call" ? head : null;
    }
    return null;
  }
  function getStarterInfo(node) {
    if (!node || typeof node !== "object") return null;
    if (node.type === "Call") {
      let name = node.name;
      if (node.namespace && node.namespace.resolved) {
        name = `${node.namespace.resolved}.${node.name}`;
      }
      return isStarterOp(name) ? { call: node, index: 0 } : null;
    }
    if (node.type === "Chain" && Array.isArray(node.chain)) {
      for (let i = 0; i < node.chain.length; i++) {
        const entry = node.chain[i];
        if (entry && entry.type === "Call") {
          let name = entry.name;
          if (entry.namespace && entry.namespace.resolved) {
            name = `${entry.namespace.resolved}.${entry.name}`;
          }
          if (isStarterOp(name)) {
            return { call: entry, index: i };
          }
        }
      }
    }
    return null;
  }
  function isStarterChain(node) {
    if (!node || node.type !== "Chain") return false;
    const starter = getStarterInfo(node);
    return !!(starter && starter.index === 0);
  }
  const reportedAutomationCycles = /* @__PURE__ */ new Set();
  function substitute(node, resolving = []) {
    if (!node) return node;
    if (node.type === "Ident" && resolving.includes(node.name)) {
      const cycleStart = resolving.indexOf(node.name);
      const cycle = [...resolving.slice(cycleStart), node.name];
      const cycleKey = cycle.join(" -> ");
      if (!reportedAutomationCycles.has(cycleKey)) {
        reportedAutomationCycles.add(cycleKey);
        pushDiag("S001", node, `Automation cycle detected: ${cycleKey}`);
      }
      return { type: "Number", value: 0, _automationInvalid: true };
    }
    if (node.type === "Ident" && symbols.has(node.name)) {
      const result2 = substitute(clone(symbols.get(node.name)), [...resolving, node.name]);
      if (result2 && typeof result2 === "object") {
        result2._varRef = node.name;
      }
      return result2;
    }
    if (AUTOMATION_FIELDS[node.type]) {
      const mapped = { ...node };
      for (const field of AUTOMATION_FIELDS[node.type]) {
        if (node[field] !== void 0) {
          mapped[field] = substitute(node[field], resolving);
        }
      }
      return mapped;
    }
    if (node.type === "Chain") {
      return { type: "Chain", chain: node.chain.map((entry) => substitute(entry, resolving)) };
    }
    if (node.type === "Call") {
      const mappedArgs = node.args.map((a) => substitute(a, resolving));
      let mappedCall = { type: "Call", name: node.name, args: mappedArgs };
      if (node.loc) mappedCall.loc = node.loc;
      if (node.positionalsByIndex) mappedCall.positionalsByIndex = node.positionalsByIndex;
      if (node.kwargs) {
        const kw = {};
        for (const [k, v] of Object.entries(node.kwargs)) kw[k] = substitute(v, resolving);
        mappedCall.kwargs = kw;
      }
      return resolveCall(mappedCall);
    }
    return node;
  }
  function declareVar(v) {
    const expr = substitute(clone(v.expr), [v.name]);
    if (expr && isStarterChain(expr)) {
      const head = firstChainCall(expr);
      if (head) pushDiag("S006", head);
    }
    if (expr == null || expr.type === "Ident" && (expr.name === "null" || expr.name === "undefined")) {
      pushDiag("S004", v);
      return;
    }
    if (expr.type === "Ident" && !symbols.has(expr.name) && !stateValues.has(expr.name) && !ops[expr.name] && !canResolveOpName(expr.name)) {
      pushDiag("S003", expr);
      return;
    }
    if (expr.type === "Chain" && expr.chain.length === 1) {
      symbols.set(v.name, expr.chain[0]);
    } else if (expr.type === "Member") {
      const resolved = resolveEnum(expr.path);
      if (typeof resolved === "number") {
        symbols.set(v.name, { type: "Number", value: resolved });
      } else if (resolved !== void 0) {
        symbols.set(v.name, resolved);
      } else {
        symbols.set(v.name, expr);
      }
    } else {
      symbols.set(v.name, expr);
    }
  }
  const topLevelVars = Array.isArray(ast.vars) ? ast.vars : [];
  let nextVar = 0;
  let pendingLets = /* @__PURE__ */ new Set();
  function declareVarsBefore(planIndex) {
    while (nextVar < topLevelVars.length && (topLevelVars[nextVar].planIndex ?? 0) <= planIndex) {
      declareVar(topLevelVars[nextVar++]);
    }
    pendingLets = new Set(topLevelVars.slice(nextVar).map((v) => v.name));
  }
  function reportReadsBeforeLet(node) {
    if (pendingLets.size === 0 || !node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) reportReadsBeforeLet(item);
      return;
    }
    if (node.type === "Ident" && pendingLets.has(node.name) && !symbols.has(node.name)) {
      if (!readsBeforeLet.has(node)) {
        const position = node.position;
        pushDiag("S003", position ? { type: "Ident", name: node.name, loc: { line: position.line, column: position.column } } : { type: "Ident", name: node.name });
        readsBeforeLet.add(node);
      }
      return;
    }
    for (const value of Object.values(node)) reportReadsBeforeLet(value);
  }
  function evalExpr(node) {
    const expr = substitute(clone(node));
    if (expr && isStarterChain(expr)) {
      const head = firstChainCall(expr);
      if (head) pushDiag("S006", head);
    }
    if (expr && expr.type === "Member") {
      const resolved = resolveEnum(expr.path);
      if (typeof resolved === "number") return { type: "Number", value: resolved };
      if (resolved !== void 0) return resolved;
    }
    return expr;
  }
  function resolveAutomationEnum(node, enumName, fallback, validValues, descriptorName, fieldName) {
    let resolved;
    if (node?.type === "Number") {
      resolved = node.value;
    } else if (node?.type === "Member") {
      resolved = resolveEnum(node.path);
    } else if (node?.type === "Ident") {
      resolved = resolveEnum([enumName, node.name]);
    }
    if (resolved && resolved.type === "Number") resolved = resolved.value;
    if (typeof resolved === "number" && validValues.has(resolved)) return resolved;
    if (node?.type === "String") {
      pushDiag(
        "S001",
        node,
        `String literal not allowed for ${descriptorName}() ${fieldName}`
      );
    } else {
      const message = descriptorName === "audio" && fieldName === "band" ? `audio() band must resolve to an integer from 0 to 4 (got ${resolved})` : `${descriptorName}() ${fieldName} must resolve to a supported enum value`;
      pushDiag("S002", node, message);
    }
    return fallback;
  }
  function resolveAutomationString(node, descriptorName, fieldName) {
    if (!node) return void 0;
    const allowlistKey = `${descriptorName}.${fieldName}`;
    if (!ALLOWED_STRING_PARAMS.has(allowlistKey)) {
      pushDiag("S001", node, `String parameter '${allowlistKey}' is not allowlisted`);
      return void 0;
    }
    if (node.type !== "String") {
      pushDiag("S001", node, `${descriptorName}() ${fieldName} requires a quoted string`);
      return void 0;
    }
    if (node.value.length === 0) {
      pushDiag("S001", node, `${descriptorName}() ${fieldName} must not be empty`);
      return void 0;
    }
    return decodeJsonStringLiteralContent(node.value);
  }
  function resolveAutomationNumber(node, descriptorName, fieldName, fallback, options = {}, depth = 0) {
    if (!node) return fallback;
    const reject = (code, message) => {
      options.onInvalid?.();
      pushDiag(code, node, message);
      return fallback;
    };
    let value;
    if (node.type === "Number") {
      value = node.value;
    } else if (options.allowBoolean && node.type === "Boolean") {
      value = node.value ? 1 : 0;
    } else if (node.type === "Member" && options.allowMember !== false) {
      const resolved = resolveEnum(node.path);
      value = resolved && resolved.type === "Number" ? resolved.value : resolved;
    } else if (AUTOMATION_FIELDS[node.type] && options.allowAutomation) {
      const compiled = compileAutomationDescriptor(node, depth + 1);
      if (compiled?._invalid) options.onInvalid?.();
      return compiled;
    } else if (node.type === "String") {
      return reject("S001", `String literal not allowed for ${descriptorName}() ${fieldName}`);
    } else if (node.type === "Ident") {
      return reject(
        "S003",
        `Undefined automation source '${node.name}' for ${descriptorName}() ${fieldName}`
      );
    } else {
      return reject(
        "S002",
        `${descriptorName}() ${fieldName} must be a number${options.allowAutomation ? " or automation source" : ""}`
      );
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return reject("S002", `${descriptorName}() ${fieldName} must resolve to a finite number`);
    }
    if (options.integer && !Number.isInteger(value)) {
      return reject("S002", `${descriptorName}() ${fieldName} must be an integer`);
    }
    if (options.min !== void 0 && value < options.min) {
      return reject(
        "S002",
        `${descriptorName}() ${fieldName} must be at least ${options.min} (got ${value})`
      );
    }
    if (options.max !== void 0 && value > options.max) {
      return reject(
        "S002",
        `${descriptorName}() ${fieldName} must be at most ${options.max} (got ${value})`
      );
    }
    if (options.clamp01) return Math.max(0, Math.min(1, value));
    return value;
  }
  function compileAutomationDescriptor(node, depth = 0) {
    if (depth > MAX_AUTOMATION_DEPTH) {
      pushDiag(
        "S001",
        node,
        `Automation nesting exceeds the maximum depth of ${MAX_AUTOMATION_DEPTH}`
      );
      return 0;
    }
    if (node.type === "Oscillator") {
      const value = {
        type: "Oscillator",
        oscType: resolveAutomationEnum(
          node.oscType,
          "oscKind",
          0,
          /* @__PURE__ */ new Set([0, 1, 2, 3, 4, 5, 6]),
          "osc",
          "type"
        ),
        min: resolveAutomationNumber(
          node.min,
          "osc",
          "min",
          0,
          { allowBoolean: true, allowAutomation: true, clamp01: true },
          depth
        ),
        max: resolveAutomationNumber(
          node.max,
          "osc",
          "max",
          1,
          { allowBoolean: true, allowAutomation: true, clamp01: true },
          depth
        ),
        speed: resolveAutomationNumber(
          node.speed,
          "osc",
          "speed",
          1,
          { allowBoolean: true, allowAutomation: true },
          depth
        ),
        offset: resolveAutomationNumber(
          node.offset,
          "osc",
          "offset",
          0,
          { allowBoolean: true, allowAutomation: true },
          depth
        ),
        seed: resolveAutomationNumber(
          node.seed,
          "osc",
          "seed",
          1,
          { allowBoolean: true, allowAutomation: true },
          depth
        ),
        _ast: node,
        ...node._varRef && { _varRef: node._varRef }
      };
      return value;
    }
    if (node.type === "Midi") {
      const mode = resolveAutomationEnum(
        node.mode,
        "midiMode",
        4,
        /* @__PURE__ */ new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
        "midi",
        "mode"
      );
      const hasZone = node.zone !== void 0;
      const zone = hasZone ? resolveAutomationEnum(node.zone, "midiZone", void 0, /* @__PURE__ */ new Set([0, 1]), "midi", "zone") : void 0;
      let validSelection = !hasZone || zone !== void 0;
      let members;
      if (node.members !== void 0) {
        members = resolveAutomationNumber(
          node.members,
          "midi",
          "members",
          void 0,
          {
            integer: true,
            min: 1,
            max: 15,
            allowMember: false,
            onInvalid: () => {
              validSelection = false;
            }
          },
          depth
        );
        if (!hasZone) validSelection = false;
      }
      if (hasZone && node.channel !== void 0) validSelection = false;
      let validChannel = true;
      const channel = hasZone ? void 0 : resolveAutomationNumber(
        node.channel,
        "midi",
        "channel",
        1,
        {
          integer: true,
          min: 1,
          max: 16,
          allowMember: false,
          onInvalid: () => {
            validChannel = false;
          }
        },
        depth
      );
      let validCc = true;
      const cc = node.cc !== void 0 || mode === 5 || mode === 6 ? resolveAutomationNumber(
        node.cc,
        "midi",
        "cc",
        1,
        {
          integer: true,
          min: 0,
          max: mode === 6 ? 31 : 127,
          allowMember: false,
          onInvalid: () => {
            validCc = false;
          }
        },
        depth
      ) : void 0;
      let nrpn;
      if (node.nrpn !== void 0 || mode === 7) {
        if (node.nrpn === void 0) {
          pushDiag("S002", node, "midi() nrpn mode requires a parameter number");
          validSelection = false;
        }
        nrpn = resolveAutomationNumber(
          node.nrpn,
          "midi",
          "nrpn",
          void 0,
          {
            integer: true,
            min: 0,
            max: 16382,
            allowMember: false,
            onInvalid: () => {
              validSelection = false;
            }
          },
          depth
        );
      }
      return {
        type: "Midi",
        channel,
        mode,
        ...cc !== void 0 && { cc },
        ...nrpn !== void 0 && { nrpn },
        ...hasZone && { zone },
        ...node.members !== void 0 && { members },
        ...(!validCc || !validChannel || !validSelection) && { _invalid: true },
        min: resolveAutomationNumber(
          node.min,
          "midi",
          "min",
          0,
          { allowBoolean: true, allowAutomation: true, clamp01: true },
          depth
        ),
        max: resolveAutomationNumber(
          node.max,
          "midi",
          "max",
          1,
          { allowBoolean: true, allowAutomation: true, clamp01: true },
          depth
        ),
        sensitivity: resolveAutomationNumber(
          node.sensitivity,
          "midi",
          "sensitivity",
          1,
          { allowBoolean: true, allowAutomation: true },
          depth
        ),
        name: resolveAutomationString(node.name, "midi", "name"),
        id: resolveAutomationString(node.id, "midi", "id"),
        _ast: node,
        ...node._varRef && { _varRef: node._varRef }
      };
    }
    if (node.type === "Audio") {
      const band = resolveAutomationEnum(
        node.band,
        "audioBand",
        void 0,
        /* @__PURE__ */ new Set([0, 1, 2, 3, 4]),
        "audio",
        "band"
      );
      let validMin = true;
      let validMax = true;
      const min = resolveAutomationNumber(
        node.min,
        "audio",
        "min",
        0,
        {
          allowAutomation: true,
          allowMember: false,
          clamp01: true,
          onInvalid: () => {
            validMin = false;
          }
        },
        depth
      );
      const max = resolveAutomationNumber(
        node.max,
        "audio",
        "max",
        1,
        {
          allowAutomation: true,
          allowMember: false,
          clamp01: true,
          onInvalid: () => {
            validMax = false;
          }
        },
        depth
      );
      let channel;
      let validChannel = true;
      if (node.channel !== void 0) {
        if (node.channel.type === "Number" && Number.isInteger(node.channel.value) && node.channel.value >= 1 && node.channel.value <= 32) {
          channel = node.channel.value;
        } else {
          validChannel = false;
          if (node.channel.type === "String") {
            pushDiag(
              "S001",
              node.channel,
              "String literal not allowed for audio() channel"
            );
          } else {
            pushDiag(
              "S002",
              node.channel,
              `audio() channel must be a positive integer from 1 to 32 (got ${node.channel.value ?? node.channel.name ?? node.channel.type})`
            );
          }
        }
      }
      const name = resolveAutomationString(node.name, "audio", "name");
      const id = resolveAutomationString(node.id, "audio", "id");
      const validName = node.name === void 0 || name !== void 0;
      const validId = node.id === void 0 || id !== void 0;
      return {
        type: "Audio",
        band,
        min,
        max,
        channel,
        name,
        id,
        _invalid: band === void 0 || !validMin || !validMax || !validName || !validId || !validChannel,
        _ast: node,
        ...node._varRef && { _varRef: node._varRef }
      };
    }
    return 0;
  }
  function evalCondition(node) {
    const expr = evalExpr(node);
    if (!expr) return false;
    if (expr.type === "Number") return toBoolean(expr.value);
    if (expr.type === "Boolean") return !!expr.value;
    if (expr.type === "Func") {
      try {
        const fn = new Function("state", `with(state){ return ${expr.src}; }`);
        return { fn: (state) => toBoolean(fn(state)) };
      } catch {
        pushDiag("S001", expr, `Invalid function expression: '${expr.src?.slice(0, 50) || "unknown"}'`);
        return false;
      }
    }
    if (expr.type === "Ident") {
      if (symbols.has(expr.name)) return evalCondition(symbols.get(expr.name));
      if (stateValues.has(expr.name)) {
        const key = expr.name;
        return { fn: (state) => toBoolean(state[key]) };
      }
      pushDiag("S003", expr);
      return false;
    }
    if (expr.type === "Member") {
      const cur = resolveEnum(expr.path);
      if (typeof cur === "number") return toBoolean(cur);
      if (cur !== void 0) return toBoolean(cur);
      pushDiag("S001", expr, `Unknown enum path: '${expr.path?.join(".") || "unknown"}'`);
      return false;
    }
    return false;
  }
  function buildNamespaceSnapshot(callNamespace) {
    if (!callNamespace || typeof callNamespace !== "object") {
      return null;
    }
    const snapshot = {
      call: {
        name: typeof callNamespace.name === "string" ? callNamespace.name : null,
        resolved: typeof callNamespace.resolved === "string" ? callNamespace.resolved : null,
        explicit: !!callNamespace.explicit,
        source: typeof callNamespace.source === "string" ? callNamespace.source : null
      }
    };
    if (Array.isArray(callNamespace.searchOrder)) {
      snapshot.call.searchOrder = Object.freeze(callNamespace.searchOrder.slice());
    }
    if (callNamespace.fromOverride) {
      snapshot.call.fromOverride = true;
    }
    if (callNamespace.resolved) {
      snapshot.resolved = callNamespace.resolved;
    }
    return Object.freeze(snapshot);
  }
  function compileChainStatement(stmt) {
    const chain = [];
    reportReadsBeforeLet(stmt.chain);
    const chainNode = { type: "Chain", chain: stmt.chain };
    const hasWrite = stmt.write || stmt.write3d;
    if (!hasWrite && isStarterChain(chainNode)) {
      pushDiag("S006", stmt.chain[0]);
    }
    if (!hasWrite) {
      pushDiag("S001", stmt.chain[0], "Chain must have explicit write() or write3d() target");
      return null;
    }
    const writeName = stmt.write ? stmt.write.name : null;
    const write3dTarget = stmt.write3d ? {
      tex3d: { kind: "vol", name: stmt.write3d.tex3d?.name || stmt.write3d.tex3d },
      geo: { kind: "geo", name: stmt.write3d.geo?.name || stmt.write3d.geo }
    } : null;
    const states = [];
    function processChain(calls, input, options = {}) {
      const allowStarterless = options.allowStarterless === true;
      let current = input;
      for (const original of calls) {
        if (original.type === "Read") {
          if (current !== null) {
            pushDiag("S001", original, "read() is a starter node and cannot be chained inline. Use standalone read() to start a new chain.");
            continue;
          }
          const surface = toSurface(original.surface);
          if (!surface) {
            pushDiag("S001", original, "read() requires a valid surface reference");
            continue;
          }
          const idx2 = tempIndex++;
          const stepArgs = { tex: surface };
          if (original._skip === true) {
            stepArgs._skip = true;
          }
          keepElementId(original._id, stepArgs);
          const step2 = {
            op: "_read",
            args: stepArgs,
            from: null,
            temp: idx2,
            builtin: true
          };
          if (original.leadingComments) {
            step2.leadingComments = original.leadingComments;
          }
          chain.push(step2);
          current = idx2;
          continue;
        }
        if (original.type === "Read3D" && original.geo) {
          if (current !== null) {
            pushDiag("S001", original, "read3d() is a starter node and cannot be chained inline. Use standalone read3d() to start a new chain.");
            continue;
          }
          const tex3d = original.tex3d?.name ? {
            kind: original.tex3d.type === "VolRef" ? "vol" : "tex3d",
            name: original.tex3d.name
          } : null;
          const geo = original.geo?.name ? {
            kind: original.geo.type === "GeoRef" ? "geo" : "geo",
            name: original.geo.name
          } : null;
          if (!tex3d || !geo) {
            pushDiag("S001", original, "read3d() as starter requires tex3d and geo references");
            continue;
          }
          const idx2 = tempIndex++;
          const stepArgs = { tex3d, geo };
          if (original._skip === true) {
            stepArgs._skip = true;
          }
          keepElementId(original._id, stepArgs);
          const step2 = {
            op: "_read3d",
            args: stepArgs,
            from: null,
            temp: idx2,
            builtin: true
          };
          if (original.leadingComments) {
            step2.leadingComments = original.leadingComments;
          }
          chain.push(step2);
          current = idx2;
          continue;
        }
        if (original.type === "Write") {
          const surface = toSurface(original.surface);
          if (!surface) {
            pushDiag("S001", original, "write() requires a valid surface reference");
            continue;
          }
          if (current === null) {
            pushDiag("S005", original, "write() requires an input - cannot be first in chain");
            continue;
          }
          const idx2 = tempIndex++;
          const writeArgs = { tex: surface };
          keepElementId(original._id, writeArgs);
          const step2 = {
            op: "_write",
            args: writeArgs,
            from: current,
            temp: idx2,
            builtin: true
          };
          if (original.leadingComments) {
            step2.leadingComments = original.leadingComments;
          }
          chain.push(step2);
          current = idx2;
          continue;
        }
        if (original.type === "Write3D") {
          const tex3d = original.tex3d?.name ? {
            kind: original.tex3d.type === "VolRef" ? "vol" : "tex3d",
            name: original.tex3d.name
          } : null;
          const geo = original.geo?.name ? {
            kind: original.geo.type === "GeoRef" ? "geo" : "geo",
            name: original.geo.name
          } : null;
          if (!tex3d || !geo) {
            pushDiag("S001", original, "write3d() requires tex3d and geo references");
            continue;
          }
          if (current === null) {
            pushDiag("S005", original, "write3d() requires an input - cannot be first in chain");
            continue;
          }
          const idx2 = tempIndex++;
          const write3dArgs = { tex3d, geo };
          keepElementId(original._id, write3dArgs);
          const step2 = {
            op: "_write3d",
            args: write3dArgs,
            from: current,
            temp: idx2,
            builtin: true
          };
          if (original.leadingComments) {
            step2.leadingComments = original.leadingComments;
          }
          chain.push(step2);
          current = idx2;
          continue;
        }
        if (original.type === "Subchain") {
          const argDiagnostics = original.subchainArgumentDiagnostics;
          if (Array.isArray(argDiagnostics)) {
            for (const report of argDiagnostics) {
              diagnosticsList.push({
                code: report.code,
                message: report.message,
                severity: report.severity,
                nodeId: original?.id,
                ...report.location && { location: report.location }
              });
            }
          }
          if (current === null) {
            pushDiag("S005", original, "subchain() requires an input - cannot be first in chain");
            continue;
          }
          const beginIdx = tempIndex++;
          const beginStep = {
            op: "_subchain_begin",
            args: {
              name: original.name || null,
              id: original.id || null
            },
            from: current,
            temp: beginIdx,
            builtin: true
          };
          if (original.leadingComments) {
            beginStep.leadingComments = original.leadingComments;
          }
          chain.push(beginStep);
          current = beginIdx;
          current = processChain(original.body, current);
          const endIdx = tempIndex++;
          const endStep = {
            op: "_subchain_end",
            args: {
              name: original.name || null,
              id: original.id || null
            },
            from: current,
            temp: endIdx,
            builtin: true
          };
          chain.push(endStep);
          current = endIdx;
          continue;
        }
        const call = resolveCall({ ...original });
        const effectiveNamespace = call.namespace || { searchOrder: programSearchOrder };
        let opName = null;
        let spec = null;
        const candidateNames = [];
        if (call.namespace && call.namespace.resolved) {
          candidateNames.push(`${call.namespace.resolved}.${call.name}`);
        }
        const searchOrder = effectiveNamespace.searchOrder;
        if (Array.isArray(searchOrder)) {
          for (const ns of searchOrder) {
            candidateNames.push(`${ns}.${call.name}`);
          }
        }
        for (const candidate of candidateNames) {
          if (candidate && ops[candidate]) {
            opName = candidate;
            spec = ops[candidate];
            break;
          }
        }
        if (!spec) {
          pushDiag("S001", original, `Unknown effect: '${call.name}'`);
          continue;
        }
        const effectAliasWarning = checkEffectAlias(opName);
        if (effectAliasWarning) {
          pushDiag("S008", original, effectAliasWarning);
        }
        if (opName === "prev") {
          const idx2 = tempIndex++;
          const args2 = { tex: { kind: "output", name: writeName } };
          const namespaceSnapshot2 = buildNamespaceSnapshot(call.namespace);
          const step2 = { op: opName, args: args2, from: current, temp: idx2 };
          if (namespaceSnapshot2) {
            step2.namespace = namespaceSnapshot2;
          }
          if (original.leadingComments) {
            step2.leadingComments = original.leadingComments;
          }
          chain.push(step2);
          current = idx2;
          continue;
        }
        const isStarter = isStarterOp(opName);
        const starterlessRoot = current === null;
        const allowPassthroughRoot = allowStarterless && SURFACE_PASSTHROUGH_CALLS.has(opName);
        if (starterlessRoot && !isStarter && !allowPassthroughRoot) {
          pushDiag("S005", original);
          continue;
        }
        const starterHasInput = !!(isStarter && current !== null);
        const fromInput = starterHasInput ? null : current;
        if (starterHasInput) {
          pushDiag("S005", original);
        }
        const args = {};
        let argSources = null;
        const kw = call.kwargs;
        if (kw) {
          const aliasWarnings = resolveParamAliases(opName, kw);
          for (const w of aliasWarnings) {
            pushDiag("S007", call, w);
          }
        }
        const seen = /* @__PURE__ */ new Set();
        const specArgs = spec.args || [];
        let posCursor = 0;
        const byIndex = !kw || !!call.positionalsByIndex;
        const colorSplatLimit = call.positionalsByIndex?.colorSplatLimit ?? Infinity;
        let splatValues = null;
        for (let i = 0; i < specArgs.length; i++) {
          const def = specArgs[i];
          if (byIndex) posCursor = i;
          const fromKeyword = kw && kw[def.name] !== void 0;
          if (posCursor < colorSplatLimit && def.type !== "color" && def.name === "r" && specArgs[i + 1]?.name === "g" && specArgs[i + 2]?.name === "b") {
            const positional = substitute(call.args[posCursor]);
            if (positional && positional.type === "Color") {
              posCursor++;
              const [r, g, b] = positional.value;
              splatValues = {
                [def.name]: r,
                [specArgs[i + 1].name]: g,
                [specArgs[i + 2].name]: b
              };
            }
          }
          if (!fromKeyword && splatValues && splatValues[def.name] !== void 0) {
            args[def.name] = splatValues[def.name];
            continue;
          }
          let node;
          if (fromKeyword) {
            node = kw[def.name];
          } else if (posCursor < call.args.length) {
            node = call.args[posCursor];
            posCursor++;
          }
          node = substitute(node);
          const argKey = def.name;
          if (kw && kw[def.name] !== void 0) seen.add(def.name);
          if (node?.type === "Chain" && node.chain.some((entry) => entry.type !== "Call")) {
            pushDiag("S001", node.chain[0], `Chain for argument '${def.name}' in ${call.name}() may contain only effect calls`);
            args[argKey] = null;
            continue;
          }
          if (node && node.type === "ArrayLiteral") {
            const value = [];
            for (const el of node.elements) {
              if (el.type === "Number") {
                value.push(el.value);
              } else {
                pushDiag("S002", el, `Array element must be a number for '${def.name}' in ${call.name}()`);
                value.push(0);
              }
            }
            args[argKey] = value;
            argSources = argSources || {};
            argSources[argKey] = "array";
            continue;
          }
          if (def.type === "surface") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for surface parameter '${def.name}'`);
              args[argKey] = def.default ? toSurface({ type: "Ident", name: def.default }) : null;
              continue;
            }
            let surf = null;
            let invalidStarterChain = false;
            const starter = node ? getStarterInfo(node) : null;
            if (node && node.type === "Read" && node.surface) {
              surf = toSurface(node.surface);
            }
            const inlineSurface = surf || callToSurface(node);
            if (inlineSurface) {
              surf = inlineSurface;
            } else if (node && node.type === "Chain") {
              const idx2 = processChain(node.chain, null, { allowStarterless: true });
              if (idx2 !== null && idx2 !== void 0) {
                surf = { kind: "temp", index: idx2 };
              }
            } else if (node && node.type === "Call") {
              const idx2 = processChain([node], null, { allowStarterless: true });
              if (idx2 !== null && idx2 !== void 0) {
                surf = { kind: "temp", index: idx2 };
              }
            } else if (starter) {
              pushDiag("S005", starter.call);
              invalidStarterChain = true;
            } else {
              surf = toSurface(node);
            }
            if (!surf) {
              if (invalidStarterChain) {
                args[argKey] = surf;
                continue;
              }
              if (!def.default) {
                if (!node) {
                  pushDiag("S001", call, `Missing required surface argument '${def.name}' for ${call.name}()`);
                } else if (node.type === "Ident" && !symbols.has(node.name)) {
                  pushDiag("S003", node, `Undefined variable '${node.name}' for '${def.name}' in ${call.name}()`);
                } else {
                  const nodeName = node.name || node.path?.join(".") || node.value || node.type || "invalid";
                  pushDiag("S001", node, `Invalid surface reference '${nodeName}' for '${def.name}' in ${call.name}()`);
                }
              }
              if (def.default) {
                surf = toSurface({ type: "Ident", name: def.default }) || { kind: "pipeline", name: def.default };
              }
            }
            args[argKey] = surf;
          } else if (node && node.type === "Call" && node.args?.length === (node.name === "vec2" ? 2 : node.name === "vec3" ? 3 : 4) && (def.type === "vec2" && node.name === "vec2" || def.type === "color" && !node.kwargs && (node.name === "vec3" || node.name === "vec4"))) {
            args[argKey] = node.args.map((arg) => {
              if (arg.type === "Number") return arg.value;
              pushDiag("S002", arg, `Argument out of range for '${def.name}' in ${call.name}()`);
              return 0;
            });
          } else if (def.type === "color") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for color parameter '${def.name}'`);
              args[argKey] = def.default;
              continue;
            }
            let value;
            if (node && node.type === "Color") {
              value = node.hex || node.value;
            } else {
              if (node && node.type && node.type !== "Ident") {
                pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}()`);
              }
              value = def.default;
            }
            args[argKey] = value;
          } else if (def.type === "vec3") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for vec3 parameter '${def.name}'`);
              args[argKey] = def.default ? def.default.slice() : [0, 0, 0];
              continue;
            }
            let value;
            if (node && node.type === "Call" && node.name === "vec3" && node.args && node.args.length === 3) {
              value = [];
              for (const arg of node.args) {
                if (arg.type === "Number") {
                  value.push(arg.value);
                } else {
                  pushDiag("S002", arg, `Argument out of range for '${def.name}' in ${call.name}()`);
                  value.push(0);
                }
              }
            } else if (node && node.type === "Color") {
              value = node.value.slice(0, 3);
            } else {
              if (node && node.type && node.type !== "Ident") {
                pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}()`);
              }
              value = def.default ? def.default.slice() : [0, 0, 0];
            }
            args[argKey] = value;
          } else if (def.type === "vec4") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for vec4 parameter '${def.name}'`);
              args[argKey] = def.default ? def.default.slice() : [0, 0, 0, 1];
              continue;
            }
            let value;
            if (node && node.type === "Call" && node.name === "vec4" && node.args && node.args.length === 4) {
              value = [];
              for (const arg of node.args) {
                if (arg.type === "Number") {
                  value.push(arg.value);
                } else {
                  pushDiag("S002", arg, `Argument out of range for '${def.name}' in ${call.name}()`);
                  value.push(0);
                }
              }
            } else if (node && node.type === "Color") {
              value = node.value.slice();
            } else {
              if (node && node.type && node.type !== "Ident") {
                pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}()`);
              }
              value = def.default ? def.default.slice() : [0, 0, 0, 1];
            }
            args[argKey] = value;
          } else if (def.type === "boolean") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for boolean parameter '${def.name}'`);
              args[argKey] = def.default !== void 0 ? !!def.default : false;
              continue;
            }
            let value;
            if (node && node.type === "Boolean") {
              value = !!node.value;
            } else if (node && node.type === "Number") {
              value = node.value !== 0;
            } else if (node && node.type === "Func") {
              try {
                const fn = new Function("state", `with(state){ return ${node.src}; }`);
                value = { fn: (state) => !!fn(state), _ast: node };
              } catch {
                pushDiag("S001", node, `Invalid function for '${def.name}': '${node.src?.slice(0, 50) || "unknown"}'`);
                value = def.default !== void 0 ? !!def.default : false;
              }
            } else if (node && node.type === "Ident" && stateValues.has(node.name)) {
              const key = node.name;
              value = { fn: (state) => !!state[key] };
            } else {
              if (node && node.type === "Ident" && !stateValues.has(node.name)) {
                pushDiag("S003", node);
              } else if (node && node.type && node.type !== "Ident") {
                pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}()`);
              }
              value = def.default !== void 0 ? !!def.default : false;
            }
            args[argKey] = value;
          } else if (def.type === "member") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for member/enum parameter '${def.name}'`);
              args[argKey] = def.default;
              continue;
            }
            const prefix = normalizeMemberPath(def.enumPath || def.enum);
            let path = null;
            if (node && node.type === "Member") {
              path = normalizeMemberPath(node.path);
            } else if (node && (node.type === "Number" || node.type === "Boolean")) {
              args[argKey] = node.type === "Boolean" ? node.value ? 1 : 0 : node.value;
              continue;
            } else if (node && node.type === "Ident" && stateValues.has(node.name) && !isOwnChoice(def, node.name)) {
              const key = node.name;
              args[argKey] = { fn: (state) => state[key] };
              continue;
            } else if (node && node.type === "Ident") {
              path = [node.name];
            }
            if (!path) {
              path = normalizeMemberPath(def.default);
            }
            let resolved = path ? resolveEnum(path) : void 0;
            if (resolved && resolved.type === "Number") {
              resolved = resolved.value;
            }
            if (resolved && resolved.type === "Boolean") {
              resolved = resolved.value ? 1 : 0;
            }
            if (typeof resolved !== "number") {
              path = applyEnumPrefix(path || [], prefix);
              if (prefix && path && !pathStartsWith(path, prefix)) {
                pushDiag("S001", node || call, `Invalid enum value for '${def.name}': expected path starting with '${prefix.join(".")}'`);
                path = prefix.slice();
              }
              resolved = path ? resolveEnum(path) : void 0;
              if (resolved && resolved.type === "Number") {
                resolved = resolved.value;
              }
              if (resolved && resolved.type === "Boolean") {
                resolved = resolved.value ? 1 : 0;
              }
            }
            if (typeof resolved !== "number") {
              const fallback = normalizeMemberPath(def.default);
              let fallbackValue = fallback ? resolveEnum(fallback) : void 0;
              if (fallbackValue && fallbackValue.type === "Number") {
                fallbackValue = fallbackValue.value;
              }
              if (fallbackValue && fallbackValue.type === "Boolean") {
                fallbackValue = fallbackValue.value ? 1 : 0;
              }
              if (typeof fallbackValue === "number") {
                resolved = fallbackValue;
              } else {
                resolved = 0;
              }
            }
            args[argKey] = resolved;
            if (node && node.type === "Member" && path) {
              node.path = path.slice();
            }
          } else if (def.type === "volume") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for volume parameter '${def.name}'`);
              args[argKey] = def.default ? { kind: "vol", name: def.default } : null;
              continue;
            }
            let value = null;
            if (node && node.type === "Read3D" && node.tex3d && !node.geo) {
              const volName = node.tex3d.name;
              if (/^vol[0-7]$/.test(volName)) {
                value = { kind: "vol", name: volName };
              } else {
                pushDiag("S001", node, `Invalid volume reference '${volName}' in read3d() for '${def.name}' - expected vol0-vol7`);
                value = def.default ? { kind: "vol", name: def.default } : null;
              }
            } else if (node && node.type === "VolRef") {
              value = { kind: "vol", name: node.name };
            } else if (node && node.type === "Ident") {
              if (node.name === "none") {
                value = { kind: "vol", name: "none" };
              } else if (/^vol[0-7]$/.test(node.name)) {
                value = { kind: "vol", name: node.name };
              } else {
                pushDiag("S001", node, `Invalid volume reference '${node.name}' for '${def.name}' - expected vol0-vol7 or none`);
                value = def.default ? { kind: "vol", name: def.default } : null;
              }
            } else if (!node && def.default) {
              value = { kind: "vol", name: def.default };
            }
            args[argKey] = value;
          } else if (def.type === "geometry") {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for geometry parameter '${def.name}'`);
              args[argKey] = def.default ? { kind: "geo", name: def.default } : null;
              continue;
            }
            let value = null;
            if (node && node.type === "Read3D" && node.tex3d && !node.geo) {
              const geoName = node.tex3d.name;
              if (/^geo[0-7]$/.test(geoName)) {
                value = { kind: "geo", name: geoName };
              } else {
                pushDiag("S001", node, `Invalid geometry reference '${geoName}' in read3d() for '${def.name}' - expected geo0-geo7`);
                value = def.default ? { kind: "geo", name: def.default } : null;
              }
            } else if (node && node.type === "GeoRef") {
              value = { kind: "geo", name: node.name };
            } else if (node && node.type === "Ident") {
              if (node.name === "none") {
                value = { kind: "geo", name: "none" };
              } else if (/^geo[0-7]$/.test(node.name)) {
                value = { kind: "geo", name: node.name };
              } else {
                pushDiag("S001", node, `Invalid geometry reference '${node.name}' for '${def.name}' - expected geo0-geo7 or none`);
                value = def.default ? { kind: "geo", name: def.default } : null;
              }
            } else if (!node && def.default) {
              value = { kind: "geo", name: def.default };
            }
            args[argKey] = value;
          } else if (def.type === "string") {
            const funcName = opName.includes(".") ? opName.split(".").pop() : opName;
            const allowlistKey = `${funcName}.${def.name}`;
            if (!ALLOWED_STRING_PARAMS.has(allowlistKey)) {
              pushDiag("S001", node || original, `String parameter '${def.name}' on effect '${funcName}' is NOT in the allowed string params list. String params are strictly controlled - use enums or choices instead.`);
              args[argKey] = def.default;
              continue;
            }
            let value;
            if (node && node.type === "String") {
              value = node.value;
            } else if (node && node.type === "Ident" && def.choices) {
              if (def.choices[node.name] !== void 0) {
                value = def.choices[node.name];
              } else {
                pushDiag("S001", node, `Invalid choice '${node.name}' for string parameter '${def.name}'`);
                value = def.default;
              }
            } else if (node) {
              pushDiag("S001", node, `String parameter '${def.name}' requires a quoted string literal, got ${node.type}`);
              value = def.default;
            } else {
              value = def.default;
            }
            args[argKey] = value;
          } else {
            if (node && node.type === "String") {
              pushDiag("S001", node, `String literal not allowed for numeric parameter '${def.name}' - strings are only valid for type: "string" parameters`);
              args[argKey] = def.default;
              continue;
            }
            let value;
            if (node && (node.type === "Number" || node.type === "Boolean")) {
              value = node.type === "Boolean" ? node.value ? 1 : 0 : node.value;
              const clamped = clamp(value, def.min, def.max);
              if (clamped !== value) {
                pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}() (got ${value}, clamped to ${clamped})`);
              }
              value = clamped;
              if (node._varRef) {
                value = { _varRef: node._varRef, value };
              }
            } else if (node && node.type === "Func") {
              try {
                const fn = new Function("state", `with(state){ return ${node.src}; }`);
                value = { fn, min: def.min, max: def.max, _ast: node };
              } catch {
                pushDiag("S001", node, `Invalid function for '${def.name}': '${node.src?.slice(0, 50) || "unknown"}'`);
                value = def.default;
              }
            } else if (node && node.type === "Oscillator") {
              value = compileAutomationDescriptor(node);
            } else if (node && node.type === "Midi") {
              value = compileAutomationDescriptor(node);
            } else if (node && node.type === "Audio") {
              value = compileAutomationDescriptor(node);
            } else if (node && node.type === "Member") {
              const cur = resolveEnum(node.path);
              if (typeof cur === "number") {
                value = clamp(cur, def.min, def.max);
                if (value !== cur) {
                  pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}() (got ${cur}, clamped to ${value})`);
                }
              } else if (typeof cur === "boolean") {
                const num = cur ? 1 : 0;
                value = clamp(num, def.min, def.max);
                if (value !== num) {
                  pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}() (got ${num}, clamped to ${value})`);
                }
              } else {
                pushDiag("S001", node, `Cannot resolve enum value for '${def.name}': '${node?.path?.join(".") || node?.name || "unknown"}'`);
                value = def.default;
              }
            } else if (node && node.type === "Ident" && stateValues.has(node.name) && !isOwnChoice(def, node.name)) {
              const key = node.name;
              value = { fn: (state) => state[key], min: def.min, max: def.max, _ast: node };
            } else if (node && node.type === "Ident" && def.enum) {
              const prefix = normalizeMemberPath(def.enum);
              const path = prefix ? prefix.concat([node.name]) : [node.name];
              const resolved = resolveEnum(path);
              if (typeof resolved === "number") {
                value = clamp(resolved, def.min, def.max);
              } else if (resolved && resolved.type === "Number") {
                value = clamp(resolved.value, def.min, def.max);
              } else {
                pushDiag("S003", node);
                value = def.default;
              }
            } else if (node && node.type === "Ident" && def.choices) {
              const choiceVal = def.choices[node.name];
              if (typeof choiceVal === "number") {
                value = clamp(choiceVal, def.min, def.max);
              } else {
                pushDiag("S003", node);
                value = def.default;
              }
            } else {
              if (node && node.type === "Ident" && !stateValues.has(node.name)) {
                pushDiag("S003", node);
              } else if (node && node.type && node.type !== "Ident") {
                pushDiag("S002", node, `Argument out of range for '${def.name}' in ${call.name}()`);
              }
              if (def.defaultFrom) {
                const ref = spec.args.find((d) => d.name === def.defaultFrom);
                const refKey = ref ? ref.name : def.defaultFrom;
                if (args[refKey] !== void 0) {
                  value = args[refKey];
                } else {
                  value = def.default;
                }
              } else {
                value = def.default;
              }
            }
            args[argKey] = value;
          }
        }
        if (kw && kw._id !== void 0) {
          keepElementId(kw._id, args);
          seen.add("_id");
        }
        if (kw && kw._skip !== void 0) {
          const skipNode = kw._skip;
          if (skipNode && skipNode.type === "Boolean") {
            args._skip = skipNode.value;
          } else {
            args._skip = false;
          }
          seen.add("_skip");
        }
        if (kw) {
          for (const key of Object.keys(kw)) {
            if (!seen.has(key)) {
              pushDiag("S001", kw[key], `Unknown argument '${key}' for ${call.name}()`);
            }
          }
        }
        if (call.args.length > specArgs.length) {
          const extra = call.args[specArgs.length];
          pushDiag("S009", extra || call, `Too many positional arguments for ${call.name}(): '${call.name}' takes ${specArgs.length}`);
        }
        const hook = typeof call.name === "string" ? validatorHooks[call.name] : null;
        if (typeof hook === "function") {
          const starterInfo = getStarterInfo(original);
          const hookResult = hook({
            call,
            originalCall: original,
            args,
            writeName,
            from: fromInput,
            allocateTemp: () => tempIndex++,
            addStep: (step2) => {
              if (step2 && typeof step2 === "object") {
                chain.push(step2);
              }
            },
            addState: (state) => {
              if (state && typeof state === "object") {
                states.push(state);
              }
            },
            pushDiagnostic: pushDiag,
            states,
            starter: starterInfo
          });
          if (hookResult && hookResult.handled) {
            if (hookResult.current !== void 0 && hookResult.current !== null) {
              current = hookResult.current;
            }
            continue;
          }
        }
        const idx = tempIndex++;
        const namespaceSnapshot = buildNamespaceSnapshot(call.namespace);
        const step = { op: opName, args, from: fromInput, temp: idx };
        if (namespaceSnapshot) {
          step.namespace = namespaceSnapshot;
        }
        if (original.leadingComments) {
          step.leadingComments = original.leadingComments;
        }
        if (original.kwargs && Object.keys(original.kwargs).length > 0) {
          step.rawKwargs = original.kwargs;
        }
        if (argSources) {
          step.argSources = argSources;
        }
        chain.push(step);
        current = idx;
      }
      return current;
    }
    const finalIndex = processChain(stmt.chain, null);
    let writeSurf = null;
    if (stmt.write) {
      writeSurf = { kind: "output", name: stmt.write.name };
    }
    const plan = { chain, write: writeSurf, write3d: write3dTarget, final: finalIndex, states };
    if (stmt.leadingComments) {
      plan.leadingComments = stmt.leadingComments;
    }
    return plan;
  }
  function compileBlock(body) {
    const result2 = [];
    const shadowed = /* @__PURE__ */ new Map();
    for (const s of body || []) {
      if (s.type === "VarAssign") {
        if (!shadowed.has(s.name)) {
          shadowed.set(s.name, symbols.has(s.name) ? { value: symbols.get(s.name) } : null);
        }
        declareVar(s);
        result2.push(s);
        continue;
      }
      const compiled = compileStmt(s);
      if (compiled) result2.push(compiled);
    }
    for (const [name, previous] of shadowed) {
      if (previous) symbols.set(name, previous.value);
      else symbols.delete(name);
    }
    return result2;
  }
  function withSource(plan, stmt) {
    Object.defineProperty(plan, "source", { value: stmt, enumerable: false });
    return plan;
  }
  function compileStmt(stmt) {
    if (stmt.type === "IfStmt") {
      reportReadsBeforeLet(stmt.condition);
      const cond = evalCondition(stmt.condition);
      const thenBranch = compileBlock(stmt.then);
      const elif = [];
      for (const e of stmt.elif || []) {
        reportReadsBeforeLet(e.condition);
        elif.push({ cond: evalCondition(e.condition), then: compileBlock(e.then) });
      }
      const elseBranch = compileBlock(stmt.else);
      return withSource({ type: "Branch", cond, then: thenBranch, elif, else: elseBranch }, stmt);
    }
    if (stmt.type === "Break") {
      return withSource({ type: "Break" }, stmt);
    }
    if (stmt.type === "Continue") {
      return withSource({ type: "Continue" }, stmt);
    }
    if (stmt.type === "Return") {
      const node = { type: "Return" };
      if (stmt.value) {
        reportReadsBeforeLet(stmt.value);
        node.value = evalExpr(stmt.value);
      }
      return withSource(node, stmt);
    }
    return compileChainStatement(stmt);
  }
  const statements = ast.plans || [];
  for (let index = 0; index < statements.length; index++) {
    declareVarsBefore(index);
    const compiled = compileStmt(statements[index]);
    if (compiled) plans.push(compiled);
  }
  declareVarsBefore(Infinity);
  const vars = ast.vars || [];
  const searchNamespaces = programSearchOrder || [];
  const result = { plans, diagnostics: diagnosticsList, render, vars, searchNamespaces };
  if (ast.trailingComments) {
    result.trailingComments = ast.trailingComments;
  }
  Object.defineProperty(result, "planOrder", { value: plans.slice(), enumerable: false });
  return result;
}

// shaders/src/lang/unparser.js
var oscKindNames = ["sine", "tri", "saw", "sawInv", "square", "noise1d", "noise2d"];
var midiModeNames = ["noteChange", "gateNote", "gateVelocity", "triggerNote", "velocity", "cc", "cc14", "nrpn", "pitchBend", "pressure", "polyPressure"];
var audioBandNames = ["low", "mid", "high", "vol", "raw"];
function formatOscillator(osc) {
  if (osc._ast?.type === "Oscillator") {
    return formatLetExpr(osc._ast);
  }
  const typeName = oscKindNames[osc.oscType] || "sine";
  const parts = [`type: oscKind.${typeName}`];
  if (osc.min !== 0) {
    parts.push(`min: ${formatNumberText(osc.min)}`);
  }
  if (osc.max !== 1) {
    parts.push(`max: ${formatNumberText(osc.max)}`);
  }
  if (osc.speed !== 1) {
    parts.push(`speed: ${formatNumberText(osc.speed)}`);
  }
  if (osc.offset !== 0) {
    parts.push(`offset: ${formatNumberText(osc.offset)}`);
  }
  if (osc.seed !== 1 && (osc.oscType === 5 || osc.oscType === 6)) {
    parts.push(`seed: ${formatNumberText(osc.seed)}`);
  }
  return `osc(${parts.join(", ")})`;
}
function formatArrayAst(node) {
  if (node === null || node === void 0) return "null";
  if (typeof node._varRef === "string") return node._varRef;
  switch (node.type) {
    case "Call": {
      const positionals = node.args ?? [];
      const keywords = Object.entries(node.kwargs ?? {});
      const parts = positionals.map((arg) => formatArrayAst(arg));
      for (const [key, value] of keywords) {
        parts.push(`${key}: ${formatArrayAst(value)}`);
      }
      return `${node.name}(${parts.join(", ")})`;
    }
    case "Chain":
      return (node.chain ?? []).map((el) => formatArrayAst(el)).join(".");
    case "ArrayLiteral":
      return `[${(node.elements ?? []).map(formatArrayAst).join(", ")}]`;
    case "Oscillator": {
      const parts = [];
      if (node.oscType !== void 0) parts.push(`type: ${formatArrayAst(node.oscType)}`);
      for (const key of ["min", "max", "speed", "offset", "seed"]) {
        if (node[key] !== void 0) parts.push(`${key}: ${formatArrayAst(node[key])}`);
      }
      return `osc(${parts.join(", ")})`;
    }
    case "Audio": {
      const parts = [];
      for (const key of ["band", "min", "max", "channel", "name", "id"]) {
        if (node[key] !== void 0) parts.push(`${key}: ${formatArrayAst(node[key])}`);
      }
      return `audio(${parts.join(", ")})`;
    }
    case "Midi": {
      const parts = [];
      for (const key of ["channel", "mode", "min", "max", "sensitivity", "cc", "nrpn", "zone", "members", "name", "id"]) {
        if (node[key] !== void 0) parts.push(`${key}: ${formatArrayAst(node[key])}`);
      }
      return `midi(${parts.join(", ")})`;
    }
    case "Member":
      return (node.path ?? []).join(".");
    case "Ident":
      return node.name;
    case "OutputRef":
    case "VolRef":
    case "GeoRef":
    case "SourceRef":
    case "MeshRef":
    case "RgbaRef":
    case "VelRef":
    case "XyzRef":
      return node.name;
    case "String":
      return `"${node.value}"`;
    case "Boolean":
      return node.value ? "true" : "false";
    case "Number":
      return formatNumber(node.value);
    case "Color":
      return formatColorLiteral(node.value);
    default:
      throw new Error(`unparse: no scene emitter for AST node type '${node.type}'`);
  }
}
function formatNumber(value) {
  if (!Number.isFinite(value)) return "0";
  const shortest = Number.isInteger(value) ? value : parseFloat(value.toPrecision(10));
  return toPlainDecimal(shortest);
}
function toPlainDecimal(value) {
  const text = String(value);
  if (!/[eE]/.test(text)) return text;
  const negative = text.startsWith("-");
  const [mantissa, exponentText] = (negative ? text.slice(1) : text).split(/[eE]/);
  const exponent = Number(exponentText);
  const [intPart, fracPart = ""] = mantissa.split(".");
  const digits = intPart + fracPart;
  const point = intPart.length + exponent;
  let out;
  if (point <= 0) {
    out = `0.${"0".repeat(-point)}${digits}`;
  } else if (point >= digits.length) {
    out = digits + "0".repeat(point - digits.length);
  } else {
    out = `${digits.slice(0, point)}.${digits.slice(point)}`;
  }
  if (out.includes(".")) out = out.replace(/0+$/, "").replace(/\.$/, "");
  return negative ? `-${out}` : out;
}
function formatColorLiteral(components) {
  const hex = (v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, "0");
  const [r, g, b, a = 1] = components;
  const base = `#${hex(r)}${hex(g)}${hex(b)}`;
  return a >= 1 ? base : `${base}${hex(a)}`;
}
function formatMidi(midi) {
  if (midi.channel && typeof midi.channel === "object" || midi.zone && typeof midi.zone === "object") return formatLetExpr(midi);
  if (midi._ast?.type === "Midi") {
    return formatLetExpr(midi._ast);
  }
  const parts = midi.zone !== void 0 ? [`zone: midiZone.${midi.zone === 0 ? "lower" : "upper"}`] : [`channel: ${midi.channel}`];
  if (midi.members !== void 0) parts.push(`members: ${midi.members}`);
  const modeName = midiModeNames[midi.mode] || "velocity";
  if (modeName !== "velocity") {
    parts.push(`mode: midiMode.${modeName}`);
  }
  if (midi.cc !== void 0) parts.push(`cc: ${midi.cc}`);
  if (midi.nrpn !== void 0) parts.push(`nrpn: ${midi.nrpn}`);
  if (midi.min !== 0) {
    parts.push(`min: ${formatNumberText(midi.min)}`);
  }
  if (midi.max !== 1) {
    parts.push(`max: ${formatNumberText(midi.max)}`);
  }
  if (midi.sensitivity !== 1) {
    parts.push(`sensitivity: ${formatNumberText(midi.sensitivity)}`);
  }
  if (typeof midi.name === "string" && midi.name.length > 0) {
    parts.push(`name: ${JSON.stringify(midi.name)}`);
  }
  if (typeof midi.id === "string" && midi.id.length > 0) {
    parts.push(`id: ${JSON.stringify(midi.id)}`);
  }
  return `midi(${parts.join(", ")})`;
}
function formatAudio(audio) {
  if (audio.band && typeof audio.band === "object") return formatLetExpr(audio);
  if (audio._ast?.type === "Audio") {
    return formatLetExpr(audio._ast);
  }
  const bandName = audioBandNames[audio.band] || "low";
  const parts = [`band: audioBand.${bandName}`];
  if (audio.min !== 0) {
    parts.push(`min: ${formatNumberText(audio.min)}`);
  }
  if (audio.max !== 1) {
    parts.push(`max: ${formatNumberText(audio.max)}`);
  }
  if (Number.isInteger(audio.channel) && audio.channel >= 1) {
    parts.push(`channel: ${audio.channel}`);
  }
  if (typeof audio.name === "string" && audio.name.length > 0) {
    parts.push(`name: ${JSON.stringify(audio.name)}`);
  }
  if (typeof audio.id === "string" && audio.id.length > 0) {
    parts.push(`id: ${JSON.stringify(audio.id)}`);
  }
  return `audio(${parts.join(", ")})`;
}
function formatEnumName(name) {
  if (name.endsWith("Enum")) {
    return name.slice(0, -4);
  }
  return name;
}
function formatLosslessNumber(value) {
  if (Number.isNaN(value)) return "0 / 0";
  if (value === Infinity) return "1 / 0";
  if (value === -Infinity) return "-1 / 0";
  const text = String(value);
  if (!/[eE]/.test(text)) return text;
  const [coefficient, exponentText] = text.toLowerCase().split("e");
  const exponent = Number(exponentText);
  const negative = coefficient.startsWith("-");
  const unsigned = negative ? coefficient.slice(1) : coefficient;
  const [integerPart, fractionPart = ""] = unsigned.split(".");
  const digits = integerPart + fractionPart;
  const decimalIndex = integerPart.length + exponent;
  const sign = negative ? "-" : "";
  if (decimalIndex <= 0) {
    return `${sign}0.${"0".repeat(-decimalIndex)}${digits}`;
  }
  if (decimalIndex >= digits.length) {
    return `${sign}${digits}${"0".repeat(decimalIndex - digits.length)}`;
  }
  return `${sign}${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
}
function formatNumberText(value) {
  return typeof value === "number" ? formatLosslessNumber(value) : String(value);
}
function quotedScanEndsAtClose(value, quote) {
  const text = value + quote;
  let i = 0;
  while (i < text.length && text[i] !== quote && text[i] !== "\n") {
    i += text[i] === "\\" && i + 1 < text.length ? 2 : 1;
  }
  return i === value.length;
}
function stringQuoteFor(value) {
  const forms = value.includes("\n") ? ['"""', '"', "'"] : ['"', "'", '"""'];
  return forms.find((form) => form === '"""' ? (value + '"""').indexOf('"""') === value.length : quotedScanEndsAtClose(value, form)) ?? null;
}
function formatStringLiteral(value) {
  let content = value;
  if (!stringQuoteFor(content)) {
    content = "";
    for (let i = 0; i < value.length; i++) {
      const char = value[i];
      if (char === "\\") {
        content += i + 1 < value.length ? char + value[++i] : "\\\\";
      } else {
        content += char === '"' || char === "\n" ? `\\${char}` : char;
      }
    }
  }
  const quote = stringQuoteFor(content);
  return `${quote}${content}${quote}`;
}
function formatValue(value, spec, options = {}, sourceForm) {
  if (value?.kind === "temp" && options.formatTemp) {
    return options.formatTemp(value.index);
  }
  const { customFormatter, enums = {} } = typeof options === "function" ? { customFormatter: options } : options;
  if (customFormatter) {
    const custom = customFormatter(value, spec);
    if (custom !== null && custom !== void 0) {
      return custom;
    }
  }
  if (value === null || value === void 0) {
    return "null";
  }
  const isLosslessVector = spec?.type === "vec4" && spec?.ui?.format === "vector" && (Array.isArray(value) || ArrayBuffer.isView(value)) && value.length === 4 && Array.from(value).every(Number.isFinite);
  if (isLosslessVector) {
    return `[${Array.from(value).map(formatLosslessNumber).join(", ")}]`;
  }
  if (sourceForm === "array" && (Array.isArray(value) || ArrayBuffer.isView(value))) {
    const arr = Array.isArray(value) ? value : Array.from(value);
    return `[${arr.map((v) => formatValue(v, null, options)).join(", ")}]`;
  }
  if (value && typeof value === "object" && value._varRef) {
    return value._varRef;
  }
  if (value?._ast?.type === "Ident") {
    return value._ast.name;
  }
  if (value?._ast?.type === "Func") {
    return formatLetExpr(value._ast, options);
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  const type = spec?.type;
  if (spec?.choices && typeof value === "number") {
    for (const [name, val] of Object.entries(spec.choices)) {
      if (name.endsWith(":")) continue;
      if (val === value) {
        return formatEnumName(name);
      }
    }
  }
  if (spec?.enum && typeof value === "number") {
    const enumPath = spec.enum;
    const parts = enumPath.split(".");
    let node = enums;
    for (const part of parts) {
      if (node && node[part]) {
        node = node[part];
      } else {
        node = null;
        break;
      }
    }
    if (node && typeof node === "object") {
      for (const [name, val] of Object.entries(node)) {
        const numVal = val && typeof val === "object" && "value" in val ? val.value : val;
        if (numVal === value) {
          return name;
        }
      }
    }
  }
  if (spec?.enum && typeof value === "string") {
    const prefix = spec.enum + ".";
    if (value.startsWith(prefix)) {
      return value.slice(prefix.length);
    }
  }
  if (type === "surface") {
    if (value && typeof value === "object" && value.name) {
      if (value.name === "none") {
        return "none";
      }
      return `read(${value.name})`;
    }
    if (typeof value !== "string" || value.length === 0) {
      const defaultSurface = spec?.default || "inputTex";
      if (defaultSurface === "none") {
        return "none";
      }
      return `read(${defaultSurface})`;
    }
    if (value === "none") {
      return "none";
    }
    if (value.includes("(")) {
      return value;
    }
    return `read(${value})`;
  }
  if (type === "volume") {
    if (value && typeof value === "object" && value.name) {
      return value.name;
    }
    if (typeof value !== "string" || value.length === 0) {
      return spec?.default || "vol0";
    }
    return value;
  }
  if (type === "geometry") {
    if (value && typeof value === "object" && value.name) {
      return value.name;
    }
    if (typeof value !== "string" || value.length === 0) {
      return spec?.default;
    }
    return value;
  }
  if (type === "member") {
    return value;
  }
  if (type === "palette") {
    return value;
  }
  if (value && typeof value === "object") {
    if (value.type === "Oscillator" || value.oscillator === true) {
      return formatOscillator(value);
    }
    if (value.type === "Midi") {
      return formatMidi(value);
    }
    if (value.type === "Audio") {
      return formatAudio(value);
    }
  }
  if (typeof value === "number") {
    return formatLosslessNumber(value);
  }
  if (typeof value === "string") {
    if (value.startsWith("#")) {
      return value;
    }
    const isValidIdentifier2 = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value);
    const isEnumPath = /^[a-zA-Z_][a-zA-Z0-9_]*(\.[a-zA-Z_][a-zA-Z0-9_]*)+$/.test(value);
    const needsQuoting = type === "string" || !isValidIdentifier2 && !isEnumPath;
    if (needsQuoting) {
      return formatStringLiteral(value);
    }
    return value;
  }
  const isArrayLike = Array.isArray(value) || ArrayBuffer.isView(value);
  if (isArrayLike) {
    const arr = Array.isArray(value) ? value : Array.from(value);
    if (type === "vec2" && arr.length === 2 && arr.every((v) => typeof v === "number")) {
      return `vec2(${arr.map((v) => formatValue(v, null, options)).join(", ")})`;
    }
    const isColorControl = spec?.type === "color";
    if (type === "vec3" && arr.length === 3 && arr.every((v) => typeof v === "number")) {
      if (isColorControl) {
        const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
        return `#${toHex(arr[0])}${toHex(arr[1])}${toHex(arr[2])}`;
      }
      return `vec3(${arr.map((v) => formatValue(v, null, options)).join(", ")})`;
    }
    if (type === "vec4" && arr.length === 4 && arr.every((v) => typeof v === "number")) {
      const toHex = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
      return `#${toHex(arr[0])}${toHex(arr[1])}${toHex(arr[2])}${toHex(arr[3])}`;
    }
    if (arr.every((v) => typeof v === "number")) {
      if (arr.length === 2) {
        return `vec2(${arr.map((v) => formatValue(v, null, options)).join(", ")})`;
      }
      if (arr.length === 3) {
        if (isColorControl) {
          const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
          return `#${toHex(arr[0])}${toHex(arr[1])}${toHex(arr[2])}`;
        }
        return `vec3(${arr.map((v) => formatValue(v, null, options)).join(", ")})`;
      }
      if (arr.length === 4) {
        const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
        return `#${toHex(arr[0])}${toHex(arr[1])}${toHex(arr[2])}${toHex(arr[3])}`;
      }
    }
    if (isColorControl && arr.length >= 3) {
      const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
      return `#${toHex(arr[0])}${toHex(arr[1])}${toHex(arr[2])}`;
    }
    return `vec3(${arr.slice(0, 3).map((v) => formatValue(v, null, options)).join(", ")})`;
  }
  if (typeof value === "object") {
    if (value.type === "String") {
      return formatStringLiteral(value.value);
    }
    if (value.type === "Oscillator") {
      return formatOscillator(value);
    }
    if (value._ast && value._ast.type === "Oscillator") {
      return formatOscillator(value);
    }
    if (value.type === "Midi" && (typeof value.channel === "number" || typeof value.zone === "number")) {
      return formatMidi(value);
    }
    if (value._ast && value._ast.type === "Midi") {
      return formatMidi(value);
    }
    if (value.type === "Audio" && typeof value.band === "number") {
      return formatAudio(value);
    }
    if (value._ast && value._ast.type === "Audio") {
      return formatAudio(value);
    }
    if (value.type === "Oscillator") {
      const typePath = value.oscType;
      let typeName = "sine";
      if (typePath && typePath.type === "Member" && typePath.path) {
        typeName = typePath.path[typePath.path.length - 1];
      } else if (typePath && typePath.type === "Ident") {
        typeName = typePath.name;
      }
      const parts = [`type: oscKind.${typeName}`];
      if (value.min && value.min.type === "Number" && value.min.value !== 0) {
        parts.push(`min: ${formatLosslessNumber(value.min.value)}`);
      }
      if (value.max && value.max.type === "Number" && value.max.value !== 1) {
        parts.push(`max: ${formatLosslessNumber(value.max.value)}`);
      }
      if (value.speed && value.speed.type === "Number" && value.speed.value !== 1) {
        parts.push(`speed: ${formatLosslessNumber(value.speed.value)}`);
      }
      if (value.offset && value.offset.type === "Number" && value.offset.value !== 0) {
        parts.push(`offset: ${formatLosslessNumber(value.offset.value)}`);
      }
      if (value.seed && value.seed.type === "Number" && value.seed.value !== 1) {
        parts.push(`seed: ${formatLosslessNumber(value.seed.value)}`);
      }
      return `osc(${parts.join(", ")})`;
    }
    if (value.type === "Midi") {
      const parts = [];
      if (value.channel && value.channel.type === "Number") {
        parts.push(`channel: ${value.channel.value}`);
      }
      const modePath = value.mode;
      let modeName = "velocity";
      if (modePath && modePath.type === "Member" && modePath.path) {
        modeName = modePath.path[modePath.path.length - 1];
      } else if (modePath && modePath.type === "Ident") {
        modeName = modePath.name;
      }
      if (modeName !== "velocity") {
        parts.push(`mode: midiMode.${modeName}`);
      }
      if (value.cc !== void 0) parts.push(`cc: ${formatLetExpr(value.cc, options)}`);
      for (const field of ["nrpn", "zone", "members"]) {
        if (value[field] !== void 0) parts.push(`${field}: ${formatLetExpr(value[field], options)}`);
      }
      if (value.min && value.min.type === "Number" && value.min.value !== 0) {
        parts.push(`min: ${formatLosslessNumber(value.min.value)}`);
      }
      if (value.max && value.max.type === "Number" && value.max.value !== 1) {
        parts.push(`max: ${formatLosslessNumber(value.max.value)}`);
      }
      if (value.sensitivity && value.sensitivity.type === "Number" && value.sensitivity.value !== 1) {
        parts.push(`sensitivity: ${formatLosslessNumber(value.sensitivity.value)}`);
      }
      return `midi(${parts.join(", ")})`;
    }
    if (value.type === "Audio") {
      const bandPath = value.band;
      let bandStr = "audioBand.low";
      if (bandPath && bandPath.type === "Member" && bandPath.path) {
        bandStr = `audioBand.${bandPath.path[bandPath.path.length - 1]}`;
      } else if (bandPath && bandPath.type === "Ident") {
        bandStr = bandPath.name;
      } else if (bandPath && bandPath.type === "Number") {
        bandStr = String(bandPath.value);
      }
      const parts = [`band: ${bandStr}`];
      if (value.min && value.min.type === "Number" && value.min.value !== 0) {
        parts.push(`min: ${formatLosslessNumber(value.min.value)}`);
      }
      if (value.max && value.max.type === "Number" && value.max.value !== 1) {
        parts.push(`max: ${formatLosslessNumber(value.max.value)}`);
      }
      if (value.channel?.type === "Number") parts.push(`channel: ${value.channel.value}`);
      if (value.name?.type === "String") {
        parts.push(`name: ${JSON.stringify(decodeJsonStringLiteralContent(value.name.value))}`);
      }
      if (value.id?.type === "String") {
        parts.push(`id: ${JSON.stringify(decodeJsonStringLiteralContent(value.id.value))}`);
      }
      return `audio(${parts.join(", ")})`;
    }
    if (value.type === "Read") {
      const surfaceName = value.surface?.name || value.surface;
      const id = elementIdValue(value._id);
      return id !== void 0 ? `read(_id: ${formatStringLiteral(id)}, surface: ${surfaceName})` : `read(${surfaceName})`;
    }
    if (value.type === "Read3D") {
      const tex3dName = value.tex3d?.name || value.tex3d;
      const id = elementIdValue(value._id);
      const idPart = id !== void 0 ? `_id: ${formatStringLiteral(id)}, ` : "";
      if (value.geo) {
        const geoName = value.geo?.name || value.geo;
        return id !== void 0 ? `read3d(${idPart}tex3d: ${tex3dName}, geo: ${geoName})` : `read3d(${tex3dName}, ${geoName})`;
      } else {
        return id !== void 0 ? `read3d(${idPart}tex3d: ${tex3dName})` : `read3d(${tex3dName})`;
      }
    }
    if (value.type === "OutputRef") {
      return value.name;
    }
    if (value.type === "SourceRef") {
      return value.name;
    }
    if (value.type === "VolRef") {
      return value.name;
    }
    if (value.type === "GeoRef") {
      return value.name;
    }
    if (value.type === "Member") {
      return value.path.join(".");
    }
    if (value.type === "Number") {
      return formatValue(value.value, spec, options);
    }
    if (value.type === "Boolean") {
      return value.value ? "true" : "false";
    }
    if (value.kind === "output" || value.kind === "feedback" || value.kind === "source") {
      if (spec && spec.type === "surface") {
        return `read(${value.name})`;
      }
      return value.name;
    }
  }
  if (value && typeof value === "object" && typeof value.length === "number") {
    const arr = Array.from(value);
    const isColorControl = spec?.type === "color";
    if (arr.length >= 2 && arr.length <= 4 && arr.every((v) => typeof v === "number")) {
      if (arr.length === 2) return `vec2(${arr.join(", ")})`;
      if (arr.length === 3) {
        if (isColorControl) {
          const toHex2 = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
          return `#${toHex2(arr[0])}${toHex2(arr[1])}${toHex2(arr[2])}`;
        }
        return `vec3(${arr.join(", ")})`;
      }
      const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
      return `#${toHex(arr[0])}${toHex(arr[1])}${toHex(arr[2])}${toHex(arr[3])}`;
    }
  }
  return String(value);
}
function builtinIdPart(step, override) {
  const id = override && Object.hasOwn(override, "_id") ? override._id : step.args?._id;
  return typeof id === "string" ? `_id: ${formatStringLiteral(id)}` : null;
}
function elementIdValue(value) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && value.type === "String" && typeof value.value === "string") return value.value;
  return void 0;
}
function unparseCall(call, options = {}) {
  const name = call.name;
  const parts = [];
  const specs = options.specs || {};
  const multilineKwargs = options.multilineKwargs !== false;
  const baseIndent = Number.isFinite(options.indent) ? options.indent : 0;
  const parentIndent = " ".repeat(Math.max(0, baseIndent));
  const childIndent = " ".repeat(Math.max(0, baseIndent + 2));
  const formatArgument = (value, spec, sourceForm) => {
    if (options.letArguments && value?.type) {
      if (value.type === "Color") return formatColorLiteral(value.value);
      return formatLetExpr(value, options);
    }
    return formatValue(value, spec, options, sourceForm);
  };
  const elementId = elementIdValue(call.kwargs?._id);
  if (elementId !== void 0) {
    parts.push(`_id: ${formatStringLiteral(elementId)}`);
  }
  if (call.kwargs && Object.keys(call.kwargs).length > 0) {
    for (const [key, value] of Object.entries(call.kwargs)) {
      if (key === "_id" && (elementId !== void 0 || value === null || value === void 0)) continue;
      if (key === "_skip" && value === false) continue;
      const spec = specs[key] || null;
      const defaultSpec = spec || options.schemaSpecs?.[key] || null;
      const sourceForm = call.argSources?.[key];
      if (defaultSpec && defaultSpec.default !== void 0) {
        const formattedValue = formatArgument(value, spec, sourceForm);
        const formattedDefault = formatValue(defaultSpec.default, spec, options);
        const isExplicitNone = spec?.type === "surface" && formattedValue === "none" && formattedDefault !== "none";
        if (formattedValue === formattedDefault && !isExplicitNone) {
          continue;
        }
      }
      parts.push(`${key}: ${formatArgument(value, spec, sourceForm)}`);
    }
  }
  if (call.args && call.args.length > 0) {
    for (const arg of call.args) {
      parts.push(formatArgument(arg, null));
    }
  }
  const hasKwargs = call.kwargs && Object.keys(call.kwargs).length > 0 && parts.length > 0;
  if (multilineKwargs && hasKwargs && parts.length > 2) {
    return `${name}(
${parts.map((p) => `${childIndent}${p}`).join(",\n")}
${parentIndent})`;
  }
  return `${name}(${parts.join(", ")})`;
}
function unparseChain(chain, options = {}) {
  const parts = chain.map((call, idx) => unparseCall(call, { ...options, indent: idx === 0 ? 0 : 2 }));
  return parts.join("\n  .");
}
function formatLetBinding(expr, options) {
  const calls = expr?.type === "Chain" ? expr.chain : [expr];
  const isExpression = (arg) => arg?.type === "Call" || arg?.type === "Chain" || arg?.type === "Ident";
  const hasExpression = calls.some((call) => call?.type === "Call" && (call.args?.some(isExpression) || Object.values(call.kwargs || {}).some(isExpression)));
  return formatLetExpr(expr, hasExpression ? { ...options, letArguments: true } : options);
}
function formatLetExpr(expr, options = {}) {
  if (!expr) return "null";
  if (expr._varRef) return expr._varRef;
  const numVal = (node) => node && node.type === "Number" ? node.value : void 0;
  switch (expr.type) {
    case "Number":
      return formatLosslessNumber(expr.value);
    case "String":
      return formatStringLiteral(expr.value);
    case "Boolean":
      return expr.value ? "true" : "false";
    case "Ident":
      return expr.name;
    case "Member":
      return expr.path.join(".");
    case "ArrayLiteral":
      return formatArrayAst(expr);
    case "Oscillator": {
      let typeStr = "oscKind.sine";
      if (expr.oscType?.type === "Member" && expr.oscType.path) {
        const name = expr.oscType.path[expr.oscType.path.length - 1];
        typeStr = Object.prototype.hasOwnProperty.call(stdEnums.oscKind, name) ? `oscKind.${name}` : expr.oscType.path.join(".");
      } else if (expr.oscType?.type === "Ident") {
        typeStr = expr.oscType.name;
      } else if (expr.oscType?.type === "Number" && Number.isInteger(expr.oscType.value) && expr.oscType.value >= 0 && expr.oscType.value < oscKindNames.length) {
        typeStr = `oscKind.${oscKindNames[expr.oscType.value]}`;
      }
      const parts = [`type: ${typeStr}`];
      const pushIfNonDefault = (name, node, def) => {
        if (!node) return;
        const v = numVal(node);
        if (v !== void 0 && v === def) return;
        parts.push(`${name}: ${formatLetExpr(node, options)}`);
      };
      pushIfNonDefault("min", expr.min, 0);
      pushIfNonDefault("max", expr.max, 1);
      pushIfNonDefault("speed", expr.speed, 1);
      pushIfNonDefault("offset", expr.offset, 0);
      pushIfNonDefault("seed", expr.seed, 1);
      return `osc(${parts.join(", ")})`;
    }
    case "Midi": {
      const parts = [];
      if (expr.channel) parts.push(`channel: ${formatLetExpr(expr.channel, options)}`);
      let modeStr = null;
      if (expr.mode?.type === "Member" && expr.mode.path) {
        const name = expr.mode.path[expr.mode.path.length - 1];
        if (name !== "velocity") modeStr = `midiMode.${name}`;
      } else if (expr.mode?.type === "Ident") {
        modeStr = expr.mode.name;
      } else if (expr.mode?.type === "Number" && expr.mode.value !== 4) {
        modeStr = String(expr.mode.value);
      }
      if (modeStr) parts.push(`mode: ${modeStr}`);
      const pushMidiField = (name, node, def) => {
        if (!node) return;
        const v = numVal(node);
        if (v !== void 0 && v === def) return;
        parts.push(`${name}: ${formatLetExpr(node, options)}`);
      };
      pushMidiField("min", expr.min, 0);
      pushMidiField("max", expr.max, 1);
      pushMidiField("sensitivity", expr.sensitivity, 1);
      pushMidiField("cc", expr.cc, void 0);
      pushMidiField("nrpn", expr.nrpn, void 0);
      pushMidiField("zone", expr.zone, void 0);
      pushMidiField("members", expr.members, void 0);
      if (expr.name?.type === "String") {
        parts.push(`name: ${JSON.stringify(decodeJsonStringLiteralContent(expr.name.value))}`);
      }
      if (expr.id?.type === "String") {
        parts.push(`id: ${JSON.stringify(decodeJsonStringLiteralContent(expr.id.value))}`);
      }
      return `midi(${parts.join(", ")})`;
    }
    case "Audio": {
      const formatAudioField = (node) => node?.type === "String" ? JSON.stringify(decodeJsonStringLiteralContent(node.value)) : formatLetExpr(node, options);
      const bandStr = expr.band ? formatAudioField(expr.band) : "audioBand.low";
      const parts = [`band: ${bandStr}`];
      const pushAudioField = (name, node, defaultValue) => {
        if (!node) return;
        const numeric = numVal(node);
        if (numeric !== void 0 && numeric === defaultValue) return;
        parts.push(`${name}: ${formatAudioField(node)}`);
      };
      pushAudioField("min", expr.min, 0);
      pushAudioField("max", expr.max, 1);
      pushAudioField("channel", expr.channel, void 0);
      if (expr.name?.type === "String") {
        parts.push(`name: ${formatAudioField(expr.name)}`);
      }
      if (expr.id?.type === "String") {
        parts.push(`id: ${formatAudioField(expr.id)}`);
      }
      return `audio(${parts.join(", ")})`;
    }
    case "Call":
      return unparseCall(expr, options);
    case "Chain":
      return unparseChain(expr.chain, options);
    case "Func":
      return `() => ${expr.src}`;
    default:
      return formatValue(expr, null, options);
  }
}
function unparseControlFlow(plan, searchNamespaces, options) {
  const source = plan.source;
  const block = (plans, body) => {
    const text2 = unparse(
      { searchNamespaces, plans, trailingComments: body?.trailingComments },
      {},
      { ...options, omitSearchDirective: true }
    );
    return text2 ? `${text2}
` : "";
  };
  let text;
  if (plan.type === "Branch") {
    const condition = (node) => node ? formatLetExpr(node, options) : formatValue(plan.cond, null, options);
    text = `if (${condition(source?.condition)}) {
${block(plan.then || [], source?.then)}}`;
    const elif = plan.elif || [];
    for (let index = 0; index < elif.length; index++) {
      const elifSource = source?.elif?.[index];
      const elifCondition = elifSource ? formatLetExpr(elifSource.condition, options) : formatValue(elif[index].cond, null, options);
      text += ` elif (${elifCondition}) {
${block(elif[index].then || [], elifSource?.then)}}`;
    }
    if (source ? source.else : plan.else?.length > 0) {
      text += ` else {
${block(plan.else || [], source?.else)}}`;
    }
  } else if (plan.type === "Break") {
    text = "break";
  } else if (plan.type === "Continue") {
    text = "continue";
  } else if (plan.type === "Return") {
    const value = source ? source.value : plan.value;
    text = value ? `return ${formatLetExpr(value, options)}` : "return";
  } else if (plan.type === "VarAssign") {
    text = `let ${plan.name} = ${formatLetBinding(plan.expr, options)}`;
  } else {
    return null;
  }
  return [...(source || plan).leadingComments || [], text].join("\n");
}
function unparse(compiled, overrides = {}, options = {}) {
  options = options.enums ? options : { ...options, enums: stdEnums };
  const lines = [];
  const getEffectDef = options.getEffectDef || null;
  const searchNamespaces = compiled.searchNamespaces || [];
  if (searchNamespaces.length > 0 && !options.omitSearchDirective) {
    lines.push(`search ${searchNamespaces.join(", ")}`);
    lines.push("");
  }
  const plans = compiled.plans || [];
  const planOrder = compiled.planOrder || plans;
  const remaining = new Set(plans);
  const varsBefore = /* @__PURE__ */ new Map();
  for (const v of compiled.vars || []) {
    let at = plans.length;
    for (let k = v.planIndex ?? 0; k < planOrder.length; k++) {
      if (remaining.has(planOrder[k])) {
        at = plans.indexOf(planOrder[k]);
        break;
      }
    }
    if (plans.length === 0) at = 0;
    if (!varsBefore.has(at)) varsBefore.set(at, []);
    varsBefore.get(at).push(v);
  }
  const emitVars = (at) => {
    const group = varsBefore.get(at);
    if (!group) return;
    if (lines.length > 0 && lines[lines.length - 1] !== "") lines.push("");
    for (const v of group) {
      if (v.leadingComments && v.leadingComments.length > 0) {
        for (const c of v.leadingComments) {
          lines.push(c);
        }
      }
      const exprStr = formatLetBinding(v.expr, options);
      lines.push(`let ${v.name} = ${exprStr}`);
    }
    if (at < plans.length || plans.length === 0) lines.push("");
  };
  emitVars(0);
  let globalStepIndex = 0;
  for (let planIndex = 0; planIndex < plans.length; planIndex++) {
    let joinChainWithComments = function(chain) {
      const parts = [];
      let inSubchain2 = false;
      for (let i = 0; i < chain.length; i++) {
        const elem = chain[i];
        const isFirst = i === 0;
        const baseIndent = inSubchain2 ? "    " : "  ";
        if (elem.leadingComments && elem.leadingComments.length > 0) {
          for (const comment of elem.leadingComments) {
            if (isFirst) {
              parts.push(comment);
            } else {
              parts.push(`${baseIndent}${comment}`);
            }
          }
        }
        if (elem.isSubchainBegin) {
          if (isFirst) {
            parts.push(elem.code);
          } else {
            parts.push(`  .${elem.code}`);
          }
          inSubchain2 = true;
          continue;
        }
        if (elem.isSubchainEnd) {
          parts.push(`  ${elem.code}`);
          inSubchain2 = false;
          continue;
        }
        if (isFirst) {
          parts.push(elem.code);
        } else if (inSubchain2) {
          parts.push(`    .${elem.code}`);
        } else {
          parts.push(`  .${elem.code}`);
        }
      }
      return parts.join("\n");
    };
    const plan = plans[planIndex];
    if (planIndex > 0) emitVars(planIndex);
    if (!plan.chain) {
      const statement = unparseControlFlow(plan, searchNamespaces, options);
      if (statement !== null) {
        lines.push(statement);
        if (planIndex < plans.length - 1) lines.push("");
      }
      continue;
    }
    if (plan.chain.length === 0) continue;
    const stepsByTemp = new Map(plan.chain.map((step, index) => [step.temp, {
      step,
      override: overrides[globalStepIndex + index] || {}
    }]));
    const collectDependencies = (index, collected) => {
      if (collected.has(index)) return;
      const entry = stepsByTemp.get(index);
      if (!entry) return;
      collected.add(index);
      if (entry.step.from !== null && entry.step.from !== void 0) {
        collectDependencies(entry.step.from, collected);
      }
      for (const value of Object.values({ ...entry.step.args, ...entry.override })) {
        if (value?.kind === "temp") collectDependencies(value.index, collected);
      }
    };
    const inlineTemps = /* @__PURE__ */ new Set();
    for (const { step, override } of stepsByTemp.values()) {
      for (const value of [...Object.values(step.args || {}), ...Object.values(override)]) {
        if (value?.kind === "temp") collectDependencies(value.index, inlineTemps);
      }
    }
    const inlineCode = /* @__PURE__ */ new Map();
    const planOptions = { ...options, formatTemp: (index) => {
      if (!inlineCode.has(index)) {
        const dependencies = /* @__PURE__ */ new Set();
        collectDependencies(index, dependencies);
        const chain = [];
        const nestedOverrides = {};
        for (const [temp, entry] of stepsByTemp) {
          if (!dependencies.has(temp)) continue;
          nestedOverrides[chain.length] = entry.override;
          chain.push(entry.step);
        }
        inlineCode.set(index, unparse(
          { searchNamespaces, plans: [{ chain }] },
          nestedOverrides,
          { ...options, multilineKwargs: false, omitSearchDirective: true }
        ));
      }
      return inlineCode.get(index);
    } };
    if (plan.leadingComments && plan.leadingComments.length > 0) {
      for (const comment of plan.leadingComments) {
        lines.push(comment);
      }
    }
    const chains = [];
    let currentChain = [];
    let inSubchain = false;
    for (const step of plan.chain) {
      if (inlineTemps.has(step.temp)) {
        globalStepIndex++;
        continue;
      }
      const makeChainElement = (code) => {
        const elem = { code };
        if (step.leadingComments && step.leadingComments.length > 0) {
          elem.leadingComments = step.leadingComments;
        }
        return elem;
      };
      if (step.builtin && step.op === "_read") {
        if (currentChain.length > 0) {
          chains.push(currentChain);
          currentChain = [];
        }
        const texName = step.args?.tex?.name || step.args?.tex;
        const hasOverride = overrides[globalStepIndex]?._skip !== void 0;
        const isSkipped = hasOverride ? overrides[globalStepIndex]._skip === true : step.args?._skip === true;
        const idPart = builtinIdPart(step, overrides[globalStepIndex]);
        let readCode;
        if (isSkipped || idPart) {
          readCode = `read(${idPart ? `${idPart}, ` : ""}surface: ${texName}${isSkipped ? ", _skip: true" : ""})`;
        } else {
          readCode = `read(${texName})`;
        }
        currentChain.push(makeChainElement(readCode));
        globalStepIndex++;
        continue;
      }
      if (step.builtin && step.op === "_read3d") {
        if (currentChain.length > 0) {
          chains.push(currentChain);
          currentChain = [];
        }
        const tex3d = step.args?.tex3d?.name || step.args?.tex3d;
        const geo = step.args?.geo?.name || step.args?.geo;
        const hasOverride = overrides[globalStepIndex]?._skip !== void 0;
        const isSkipped = hasOverride ? overrides[globalStepIndex]._skip === true : step.args?._skip === true;
        const idPart = builtinIdPart(step, overrides[globalStepIndex]);
        let read3dCode;
        if (isSkipped || idPart) {
          read3dCode = `read3d(${idPart ? `${idPart}, ` : ""}tex3d: ${tex3d}, geo: ${geo}${isSkipped ? ", _skip: true" : ""})`;
        } else {
          read3dCode = `read3d(${tex3d}, ${geo})`;
        }
        currentChain.push(makeChainElement(read3dCode));
        globalStepIndex++;
        continue;
      }
      if (step.builtin && step.op === "_write") {
        const texName = step.args?.tex?.name || step.args?.tex;
        const idPart = builtinIdPart(step, overrides[globalStepIndex]);
        currentChain.push(makeChainElement(`write(${texName}${idPart ? `, ${idPart}` : ""})`));
        globalStepIndex++;
        continue;
      }
      if (step.builtin && step.op === "_write3d") {
        const tex3dName = step.args?.tex3d?.name || step.args?.tex3d;
        const geoName = step.args?.geo?.name || step.args?.geo;
        const idPart = builtinIdPart(step, overrides[globalStepIndex]);
        currentChain.push(makeChainElement(`write3d(${tex3dName}, ${geoName}${idPart ? `, ${idPart}` : ""})`));
        globalStepIndex++;
        continue;
      }
      if (step.builtin && step.op === "_subchain_begin") {
        const name = step.args?.name;
        const id = step.args?.id;
        const parts = [];
        if (name) parts.push(`name: ${formatStringLiteral(name)}`);
        if (id) parts.push(`id: ${formatStringLiteral(id)}`);
        const argsStr = parts.length > 0 ? parts.join(", ") : "";
        const elem = { code: `subchain(${argsStr}) {`, isSubchainBegin: true };
        if (step.leadingComments && step.leadingComments.length > 0) {
          elem.leadingComments = step.leadingComments;
        }
        currentChain.push(elem);
        inSubchain = true;
        globalStepIndex++;
        continue;
      }
      if (step.builtin && step.op === "_subchain_end") {
        currentChain.push({ code: "}", isSubchainEnd: true });
        inSubchain = false;
        globalStepIndex++;
        continue;
      }
      const stepOverrides = overrides[globalStepIndex] || {};
      let effectDef = null;
      if (getEffectDef) {
        const namespace = step.namespace?.namespace || step.namespace?.resolved || null;
        effectDef = getEffectDef(step.op, namespace);
      }
      let callName = step.op;
      const nsInfo = step.namespace?.call || step.namespace;
      const isFromOverride = nsInfo?.fromOverride === true;
      const fromNamespace = isFromOverride ? nsInfo?.resolved || nsInfo?.name || step.namespace?.resolved : null;
      for (const ns of searchNamespaces) {
        const prefix = `${ns}.`;
        if (callName.startsWith(prefix)) {
          callName = callName.slice(prefix.length);
          break;
        }
      }
      if (isFromOverride && fromNamespace) {
        const fromPrefix = `${fromNamespace}.`;
        if (callName.startsWith(fromPrefix)) {
          callName = callName.slice(fromPrefix.length);
        }
      }
      const call = {
        name: callName,
        kwargs: {},
        args: []
      };
      if (step.argSources) call.argSources = step.argSources;
      if (step.args) {
        for (const [key, value] of Object.entries(step.args)) {
          if (key === "from" || key === "temp") continue;
          if (key === "_skip" && value !== true) continue;
          if (value && typeof value === "object" && value.kind && value.kind !== "temp") {
            call.kwargs[key] = value.name;
          } else {
            call.kwargs[key] = value;
          }
        }
      }
      const specs = effectDef?.globals || {};
      const schemaSpecs = {};
      if (!effectDef) {
        const opSpec = ops[step.op];
        if (opSpec?.args) {
          for (const arg of opSpec.args) {
            if (arg?.name && specs[arg.name] === void 0) {
              schemaSpecs[arg.name] = arg;
            }
          }
        }
      }
      for (const [key, value] of Object.entries(stepOverrides)) {
        if (key.startsWith("_")) {
          call.kwargs[key] = value;
        } else if (effectDef) {
          if (specs[key] !== void 0) {
            call.kwargs[key] = value;
          }
        } else {
          call.kwargs[key] = value;
        }
      }
      if (call.kwargs.volumeSize !== void 0 && specs.volumeSize?.ui?.control === false) {
        delete call.kwargs.volumeSize;
      }
      const callIndent = currentChain.length === 0 ? 0 : inSubchain ? 4 : 2;
      let callCode = unparseCall(call, { ...planOptions, specs, schemaSpecs, indent: callIndent });
      if (isFromOverride && fromNamespace) {
        callCode = `from(${fromNamespace}, ${callCode})`;
      }
      currentChain.push(makeChainElement(callCode));
      globalStepIndex++;
    }
    if (currentChain.length > 0) {
      chains.push(currentChain);
    }
    let line = chains.map(joinChainWithComments).join("\n\n");
    const lastStep = plan.chain[plan.chain.length - 1];
    const chainEndsWithWrite = lastStep && lastStep.builtin && lastStep.op === "_write";
    const chainEndsWithWrite3d = lastStep && lastStep.builtin && lastStep.op === "_write3d";
    if (plan.write && !chainEndsWithWrite) {
      const writeName = typeof plan.write === "string" ? plan.write : plan.write.name;
      line += `
  .write(${writeName})`;
    }
    if (plan.write3d && !chainEndsWithWrite3d) {
      const tex3d = plan.write3d.tex3d?.name || plan.write3d.tex3d;
      const geo = plan.write3d.geo?.name || plan.write3d.geo;
      line += `
  .write3d(${tex3d}, ${geo})`;
    }
    lines.push(line);
    if (planIndex < plans.length - 1) {
      lines.push("");
    }
  }
  if (plans.length > 0) emitVars(plans.length);
  if (compiled.render) {
    lines.push("");
    lines.push(`render(${compiled.render})`);
  }
  if (compiled.trailingComments && compiled.trailingComments.length > 0) {
    for (const comment of compiled.trailingComments) {
      lines.push(comment);
    }
  }
  return lines.join("\n");
}
function applyParameterUpdates(originalDsl, compileFn, parameterUpdates) {
  const compiled = compileFn(originalDsl);
  if (!compiled || !compiled.plans) {
    return originalDsl;
  }
  const searchMatch = originalDsl.match(/^search\s+(\S.*?)$/m);
  if (searchMatch) {
    compiled.searchNamespaces = searchMatch[1].split(/\s*,\s*/);
  }
  return unparse(compiled, parameterUpdates, {});
}

// shaders/src/runtime/registry.js
var effects = /* @__PURE__ */ new Map();
function registerEffect(name, definition) {
  effects.set(name, definition);
}
function unregisterEffect(name) {
  return effects.delete(name);
}
function getEffect(name) {
  return effects.get(name);
}
function getAllEffects() {
  return effects;
}

// shaders/src/lang/transform.js
function deepClone2(obj, clones = /* @__PURE__ */ new WeakMap()) {
  if (obj === null || typeof obj !== "object") {
    return obj;
  }
  if (clones.has(obj)) return clones.get(obj);
  const cloned = Array.isArray(obj) ? [] : {};
  clones.set(obj, cloned);
  for (const key of Reflect.ownKeys(obj)) {
    const descriptor = Object.getOwnPropertyDescriptor(obj, key);
    if ("value" in descriptor) descriptor.value = deepClone2(descriptor.value, clones);
    Object.defineProperty(cloned, key, descriptor);
  }
  return cloned;
}
function isBuiltinOp(op) {
  return typeof op === "string" && op.startsWith("_");
}
function findStepByIndex(compiled, stepIndex) {
  if (!compiled?.plans) return null;
  for (let planIndex = 0; planIndex < compiled.plans.length; planIndex++) {
    const plan = compiled.plans[planIndex];
    if (!plan?.chain) continue;
    for (let chainIndex = 0; chainIndex < plan.chain.length; chainIndex++) {
      const step = plan.chain[chainIndex];
      if (!step.builtin && step.temp === stepIndex) {
        return { planIndex, chainIndex, step };
      }
    }
  }
  return null;
}
function checkIsStarter(effectName, searchOrder = []) {
  if (isStarterOp(effectName)) return true;
  if (!effectName.includes(".") && searchOrder.length > 0) {
    for (const ns of searchOrder) {
      if (isStarterOp(`${ns}.${effectName}`)) return true;
    }
  }
  return false;
}
function getEffectSpec(effectName, searchOrder = []) {
  if (ops[effectName]) return ops[effectName];
  if (!effectName.includes(".") && searchOrder.length > 0) {
    for (const ns of searchOrder) {
      const namespacedName = `${ns}.${effectName}`;
      if (ops[namespacedName]) return ops[namespacedName];
    }
  }
  return null;
}
function getEffectInstance(resolvedName) {
  return getEffect(resolvedName) || null;
}
function runtimeRegistryPopulated() {
  return getAllEffects().size > 0;
}
function typeMatches(value, type) {
  if (value === null || value === void 0) return true;
  switch (type) {
    case "float":
    case "int":
    case "number":
      return typeof value === "number";
    case "color":
      return typeof value === "string" && value.startsWith("#");
    case "bool":
    case "boolean":
      return typeof value === "boolean";
    case "surface":
    case "tex":
      return typeof value === "string";
    default:
      return true;
  }
}
function collectAcceptedArgNames(spec, instance, aliases) {
  const accepted = /* @__PURE__ */ new Set();
  for (const def of spec?.args || []) {
    if (def?.name) accepted.add(def.name);
  }
  if (instance?.globals) {
    for (const key of Object.keys(instance.globals)) accepted.add(key);
  }
  for (const name of Object.keys(aliases)) accepted.add(name);
  for (const name of Object.values(aliases)) accepted.add(name);
  return accepted;
}
function aliasMapFor(resolvedName) {
  return getParamAliases(resolvedName);
}
function predictBackendSupport(instance, resolvedName, manifest) {
  if (!manifest || !instance || !instance.passes) return void 0;
  const namespace = instance.namespace || resolvedName.split(".")[0];
  const candidates = [instance.name, instance.func, resolvedName.split(".").pop()];
  let entry = null;
  for (const displayName of candidates) {
    if (displayName && manifest[`${namespace}/${displayName}`]) {
      entry = manifest[`${namespace}/${displayName}`];
      break;
    }
  }
  if (!entry) return { webgl2: false, webgpu: false };
  const programs = instance.passes.map((p) => p?.program).filter(Boolean);
  const cover = (table) => {
    if (!table) return false;
    if (programs.length === 0) return void 0;
    const hits = programs.filter((p) => p in table).length;
    if (hits === 0) return false;
    return hits === programs.length ? true : "partial";
  };
  return { webgl2: cover(entry.glsl), webgpu: cover(entry.wgsl) };
}
function predictSamplerTopology(instance) {
  if (!instance) return void 0;
  const internalTextures = instance.textures ? Object.keys(instance.textures) : [];
  const passInputs = [];
  for (const pass of instance.passes || []) {
    for (const value of Object.values(pass?.inputs || {})) {
      if (typeof value === "string" && !passInputs.includes(value)) {
        passInputs.push(value);
      }
    }
  }
  return { internalTextures, passInputs };
}
function predictPassesAndOutputs(instance) {
  if (!instance) return void 0;
  const passes = (instance.passes || []).map((pass) => ({
    name: pass?.name,
    program: pass?.program,
    inputs: pass?.inputs ? { ...pass.inputs } : {},
    outputs: pass?.outputs ? { ...pass.outputs } : {},
    drawBuffers: pass?.drawBuffers
  }));
  const outputs = {
    geo: instance.outputGeo ?? null,
    tex3d: instance.outputTex3d ?? null
  };
  return { passes, outputs };
}
function predictReplacement(resolvedName, spec, newArgs, oldInstance, options = {}) {
  const instance = getEffectInstance(resolvedName);
  const prediction = {
    effect: resolvedName,
    available: void 0,
    arguments: { unknown: [], missing: [] },
    types: [],
    ranges: [],
    passes: void 0,
    outputs: void 0,
    samplerTopology: void 0,
    backendSupport: void 0,
    issues: []
  };
  if (instance) {
    prediction.available = true;
  } else if (runtimeRegistryPopulated()) {
    prediction.available = false;
    prediction.issues.push({
      dimension: "shader-availability",
      message: `No registered effect definition for '${resolvedName}'`
    });
  }
  const aliases = aliasMapFor(resolvedName);
  const accepted = collectAcceptedArgNames(spec, instance, aliases);
  const provided = newArgs || {};
  const providedCanonical = new Set(Object.keys(provided).map((key) => aliases[key] || key));
  for (const key of Object.keys(provided)) {
    const canonical = aliases[key] || key;
    if (!accepted.has(canonical)) {
      prediction.arguments.unknown.push(key);
    }
  }
  const knownDefs = /* @__PURE__ */ new Map();
  for (const def of spec?.args || []) knownDefs.set(def.name, def);
  if (instance?.globals) {
    for (const [key, def] of Object.entries(instance.globals)) {
      if (!knownDefs.has(key)) knownDefs.set(key, def);
    }
  }
  for (const [key, def] of knownDefs) {
    if (def?.default === void 0 && !providedCanonical.has(key)) {
      prediction.arguments.missing.push(key);
    }
  }
  if (prediction.arguments.unknown.length > 0) {
    prediction.issues.push({
      dimension: "arguments",
      message: `Unknown argument(s) for '${resolvedName}': ${prediction.arguments.unknown.join(", ")}`
    });
  }
  for (const [key, value] of Object.entries(provided)) {
    const canonical = aliases[key] || key;
    const def = knownDefs.get(canonical);
    if (!def) continue;
    const declaredType = def.type === "color" ? "color" : def.type;
    if (!typeMatches(value, declaredType)) {
      prediction.types.push({ arg: key, expected: declaredType, actual: typeof value });
    }
    if (typeof value === "number") {
      if (def.min !== void 0 && value < def.min) {
        prediction.ranges.push({ arg: canonical, value, min: def.min, max: def.max });
      }
      if (def.max !== void 0 && value > def.max) {
        prediction.ranges.push({ arg: canonical, value, min: def.min, max: def.max });
      }
    }
    if (def.choices && typeof value === "number") {
      const allowed = Object.values(def.choices);
      if (!allowed.includes(value)) {
        prediction.ranges.push({ arg: canonical, value, choices: allowed });
      }
    }
  }
  if (prediction.types.length > 0) {
    prediction.issues.push({
      dimension: "types",
      message: prediction.types.map((t) => `Argument '${t.arg}' for '${resolvedName}' expects ${t.expected}, got ${t.actual}`).join("; ")
    });
  }
  if (prediction.ranges.length > 0) {
    prediction.issues.push({
      dimension: "ranges",
      message: prediction.ranges.map((r) => {
        if (r.choices) {
          return `Argument '${r.arg}' for '${resolvedName}' value ${r.value} is not one of ${r.choices.join(", ")}`;
        }
        return `Argument '${r.arg}' for '${resolvedName}' value ${r.value} outside range [${r.min}, ${r.max}]`;
      }).join("; ")
    });
  }
  prediction.passes = predictPassesAndOutputs(instance);
  prediction.samplerTopology = predictSamplerTopology(instance);
  if (prediction.samplerTopology && oldInstance) {
    const oldTopology = predictSamplerTopology(oldInstance);
    if (oldTopology) {
      prediction.samplerTopology.changedFrom = {
        internalTextures: oldTopology.internalTextures,
        passInputs: oldTopology.passInputs
      };
    }
  }
  prediction.backendSupport = predictBackendSupport(instance, resolvedName, options.manifest);
  return prediction;
}
function replaceEffect(compiled, stepIndex, newEffectName, newArgs = {}, options = {}) {
  if (!compiled?.plans) {
    return { success: false, error: "Invalid compiled program: missing plans" };
  }
  const searchOrder = options.searchOrder || compiled.searchNamespaces || [];
  const location = findStepByIndex(compiled, stepIndex);
  if (!location) {
    return { success: false, error: `Step with index ${stepIndex} not found` };
  }
  const { planIndex, chainIndex, step } = location;
  const oldEffectName = step.op;
  if (isBuiltinOp(oldEffectName)) {
    return {
      success: false,
      error: `Cannot replace builtin '${oldEffectName}': it is a structural chain node, not an effect.`
    };
  }
  const currentIsStarter = checkIsStarter(step.op, searchOrder);
  const isStarterPosition = chainIndex === 0 || currentIsStarter && (step.from === null || step.from === void 0);
  const newIsStarter = checkIsStarter(newEffectName, searchOrder);
  const newSpec = getEffectSpec(newEffectName, searchOrder);
  if (!newSpec) {
    return { success: false, error: `Effect '${newEffectName}' not found` };
  }
  if (isStarterPosition && !newIsStarter) {
    return {
      success: false,
      error: `Cannot replace starter effect '${oldEffectName}' with non-starter effect '${newEffectName}'. The first effect in a chain must be a starting effect.`
    };
  }
  if (!isStarterPosition && newIsStarter) {
    return {
      success: false,
      error: `Cannot replace non-starter effect '${oldEffectName}' with starter effect '${newEffectName}'. Starting effects can only appear at the beginning of a chain.`
    };
  }
  const newProgram = deepClone2(compiled);
  const finalArgs = {};
  const specArgs = newSpec.args || [];
  for (const def of specArgs) {
    if (def.default !== void 0) {
      finalArgs[def.name] = def.default;
    }
  }
  for (const [key, value] of Object.entries(newArgs)) {
    if (typeof value === "number" && !Number.isInteger(value)) {
      finalArgs[key] = Math.round(value * 1e3) / 1e3;
    } else {
      finalArgs[key] = value;
    }
  }
  let resolvedNewName = newEffectName;
  let effectNamespace = null;
  if (newEffectName.includes(".")) {
    const parts = newEffectName.split(".");
    effectNamespace = parts[0];
    if (!ops[newEffectName]) {
      return { success: false, error: `Effect '${newEffectName}' not found` };
    }
  } else {
    for (const ns of searchOrder) {
      const namespacedName = `${ns}.${newEffectName}`;
      if (ops[namespacedName]) {
        resolvedNewName = namespacedName;
        effectNamespace = ns;
        break;
      }
    }
    if (!effectNamespace) {
      for (const opName of Object.keys(ops)) {
        if (opName.endsWith(`.${newEffectName}`)) {
          resolvedNewName = opName;
          effectNamespace = opName.split(".")[0];
          break;
        }
      }
    }
  }
  const prediction = predictReplacement(
    resolvedNewName,
    newSpec,
    newArgs,
    getEffectInstance(oldEffectName),
    options
  );
  if (options.preflight === true && prediction.issues.length > 0) {
    const messages = prediction.issues.map((issue) => issue.message);
    return {
      success: false,
      error: `Replacement preflight failed: ${messages.join("; ")}`,
      prediction
    };
  }
  if (effectNamespace && !newProgram.searchNamespaces.includes(effectNamespace)) {
    newProgram.searchNamespaces = [...newProgram.searchNamespaces, effectNamespace];
  }
  const newStep = newProgram.plans[planIndex].chain[chainIndex];
  newStep.op = resolvedNewName;
  newStep.args = finalArgs;
  newStep.namespace = effectNamespace ? { resolved: effectNamespace } : null;
  return { success: true, program: newProgram, prediction };
}
function listSteps(compiled, options = {}) {
  if (!compiled?.plans) return [];
  const searchOrder = options.searchOrder || compiled.searchNamespaces || [];
  const steps = [];
  for (let planIndex = 0; planIndex < compiled.plans.length; planIndex++) {
    const plan = compiled.plans[planIndex];
    if (!plan?.chain) continue;
    for (let chainIndex = 0; chainIndex < plan.chain.length; chainIndex++) {
      const step = plan.chain[chainIndex];
      const isStarter = checkIsStarter(step.op, searchOrder);
      const builtin = isBuiltinOp(step.op);
      const isStarterPosition = chainIndex === 0 || isStarter && (step.from === null || step.from === void 0);
      steps.push({
        stepIndex: step.temp,
        planIndex,
        chainIndex,
        effectName: step.op,
        kind: builtin ? "builtin" : "effect",
        isStarter,
        isStarterPosition,
        canReplaceWithStarter: !builtin && isStarterPosition,
        canReplaceWithNonStarter: !builtin && !isStarterPosition,
        args: step.args || {}
      });
    }
  }
  return steps;
}
function getCompatibleReplacements(compiled, stepIndex, options = {}) {
  if (!compiled?.plans) {
    return { success: false, error: "Invalid compiled program: missing plans" };
  }
  const searchOrder = options.searchOrder || compiled.searchNamespaces || [];
  const location = findStepByIndex(compiled, stepIndex);
  if (!location) {
    return { success: false, error: `Step with index ${stepIndex} not found` };
  }
  const { chainIndex, step } = location;
  if (isBuiltinOp(step.op)) {
    return {
      success: false,
      error: `Cannot replace builtin '${step.op}': it is a structural chain node, not an effect.`
    };
  }
  const currentIsStarter = checkIsStarter(step.op, searchOrder);
  const isStarterPosition = chainIndex === 0 || currentIsStarter && (step.from === null || step.from === void 0);
  const oldInstance = getEffectInstance(step.op);
  const starters = [];
  const nonStarters = [];
  const predictions = {};
  for (const opName of Object.keys(ops)) {
    const isStarter = checkIsStarter(opName, searchOrder);
    predictions[opName] = predictReplacement(
      opName,
      ops[opName],
      {},
      oldInstance,
      options
    );
    if (isStarter) {
      starters.push(opName);
    } else {
      nonStarters.push(opName);
    }
  }
  if (options.preflight === true) {
    const blocked = [];
    const filterIssues = (names) => {
      const ok = [];
      for (const name of names) {
        if (predictions[name].issues.length > 0) {
          blocked.push({ effect: name, issues: predictions[name].issues });
        } else {
          ok.push(name);
        }
      }
      return ok;
    };
    if (isStarterPosition) {
      return {
        success: true,
        compatible: filterIssues(starters),
        incompatible: nonStarters,
        blocked,
        predictions
      };
    }
    return {
      success: true,
      compatible: filterIssues(nonStarters),
      incompatible: starters,
      blocked,
      predictions
    };
  }
  if (isStarterPosition) {
    return { success: true, compatible: starters, incompatible: nonStarters, predictions };
  } else {
    return { success: true, compatible: nonStarters, incompatible: starters, predictions };
  }
}

// shaders/src/lang/error-formatter.js
function parseLocation(message) {
  const match = message.match(/at line (\d+) col(?:umn)? (\d+)/);
  if (match) {
    return {
      line: parseInt(match[1], 10),
      col: parseInt(match[2], 10)
    };
  }
  return null;
}
function extractMessage(message) {
  return message.replace(/\s+at line \d+ col(?:umn)? \d+$/, "").trim();
}
function formatDslError(source, error, options = {}) {
  const { contextLines = 2 } = options;
  if (!error || typeof error.message !== "string") {
    return error ? String(error) : "Unknown error";
  }
  const loc = parseLocation(error.message);
  const coreMessage = extractMessage(error.message);
  if (!loc || !source) {
    return `SyntaxError: ${coreMessage}`;
  }
  const lines = source.split("\n");
  const errorLine = loc.line;
  const errorCol = loc.col;
  const lastLineNum = Math.min(errorLine + contextLines, lines.length);
  const lineNumWidth = String(lastLineNum).length;
  const parts = [];
  parts.push(`SyntaxError: ${coreMessage}`);
  parts.push(`  --> line ${errorLine}, column ${errorCol}`);
  parts.push("");
  const startLine = Math.max(1, errorLine - contextLines);
  for (let i = startLine; i < errorLine; i++) {
    const lineNum = String(i).padStart(lineNumWidth, " ");
    parts.push(`  ${lineNum} | ${lines[i - 1]}`);
  }
  const errorLineNum = String(errorLine).padStart(lineNumWidth, " ");
  const errorLineContent = lines[errorLine - 1] || "";
  parts.push(`  ${errorLineNum} | ${errorLineContent}`);
  const pointerPadding = " ".repeat(lineNumWidth + 3);
  const colPadding = " ".repeat(Math.max(0, errorCol - 1));
  parts.push(`${pointerPadding}${colPadding}^-- error here`);
  const endLine = Math.min(lines.length, errorLine + contextLines);
  for (let i = errorLine + 1; i <= endLine; i++) {
    const lineNum = String(i).padStart(lineNumWidth, " ");
    parts.push(`  ${lineNum} | ${lines[i - 1]}`);
  }
  return parts.join("\n");
}
function isDslSyntaxError(error) {
  return error instanceof SyntaxError && typeof error.message === "string" && parseLocation(error.message) !== null;
}

// shaders/src/lang/index.js
function compile(src, options = {}) {
  const tokens = lex(src);
  const ast = parse(tokens, options);
  return validate(ast);
}

// shaders/src/runtime/effect.js
var Effect = class {
  /**
   * @param {object} [config] - Optional configuration object
   * @param {string} [config.name] - Effect display name
   * @param {string} [config.namespace] - Effect namespace (synth, filter, mixer, etc.)
   * @param {string} [config.func] - DSL function name
   * @param {string[]} [config.tags] - Effect tags for categorization (from VALID_TAGS)
   * @param {object} [config.globals] - Effect parameters/uniforms
   * @param {Array} [config.passes] - Render passes
   * @param {object} [config.textures] - Internal texture allocations
   * @param {object} [config.textures3d] - Internal 3D texture allocations
   * @param {object} [config.shaders] - Inline shader sources by program name
   * @param {string} [config.externalTexture] - Texture id the host fills (media, text)
   * @param {string} [config.externalMesh] - Mesh id the host fills
   * @param {object} [config.builtinMeshes] - Built-in mesh paths by name
   * @param {string[]} [config.openCategories] - Categories to show expanded by default (e.g. ['general', 'julia'])
   * @param {string} [config.defaultProgram] - Optional default DSL program for the demo UI
   * @param {Function} [config.onInit] - Lifecycle hook: called once on init
   * @param {Function} [config.onUpdate] - Lifecycle hook: called every frame
   * @param {Function} [config.onDestroy] - Lifecycle hook: called on destroy
   */
  constructor(config = {}) {
    this.state = {};
    this.uniforms = {};
    if (config.name) this.name = config.name;
    if (config.namespace) this.namespace = config.namespace;
    if (config.func) this.func = config.func;
    if (config.description) this.description = config.description;
    if (config.tags) this.tags = config.tags;
    if (config.globals) this.globals = config.globals;
    if (config.passes) this.passes = config.passes;
    if (config.textures) this.textures = config.textures;
    if (config.textures3d) this.textures3d = config.textures3d;
    if (config.shaders) this.shaders = config.shaders;
    if (config.externalTexture) this.externalTexture = config.externalTexture;
    if (config.externalMesh) this.externalMesh = config.externalMesh;
    if (config.builtinMeshes) this.builtinMeshes = config.builtinMeshes;
    if (config.outputTex) this.outputTex = config.outputTex;
    if (config.outputTex3d) this.outputTex3d = config.outputTex3d;
    if (config.outputGeo) this.outputGeo = config.outputGeo;
    if (config.outputXyz) this.outputXyz = config.outputXyz;
    if (config.outputVel) this.outputVel = config.outputVel;
    if (config.outputRgba) this.outputRgba = config.outputRgba;
    if (config.uniformLayout) this.uniformLayout = config.uniformLayout;
    if (config.uniformLayouts) this.uniformLayouts = config.uniformLayouts;
    if (config.paramAliases) this.paramAliases = config.paramAliases;
    if (config.openCategories) this.openCategories = config.openCategories;
    if (config.defaultProgram) this.defaultProgram = config.defaultProgram;
    if (config.hidden) this.hidden = true;
    if (config.deprecatedBy) this.deprecatedBy = config.deprecatedBy;
    if (config.onInit) this._configOnInit = config.onInit;
    if (config.onUpdate) this._configOnUpdate = config.onUpdate;
    if (config.onDestroy) this._configOnDestroy = config.onDestroy;
    if (config.asyncInit) this._configAsyncInit = config.asyncInit;
  }
  /**
   * Called once when the effect is initialized.
   */
  onInit() {
    if (this._configOnInit) this._configOnInit.call(this);
  }
  /**
   * Called every frame before rendering.
   * @param {object} context { time, delta, uniforms }
   * @returns {object} Uniforms to bind
   */
  onUpdate(context) {
    if (this._configOnUpdate) return this._configOnUpdate.call(this, context);
    return {};
  }
  /**
   * Called when the effect is destroyed.
   */
  onDestroy() {
    if (this._configOnDestroy) this._configOnDestroy.call(this);
  }
  /**
   * Called after pipeline texture allocation with a context for async CPU rendering.
   * Override to perform one-shot async rendering (e.g., worm tracing).
   * Called again when seed changes (reseed = regenerate).
   * @param {Object} context - { updateTexture, width, height, params, isCancelled }
   */
  asyncInit(context) {
    if (this._configAsyncInit) return this._configAsyncInit.call(this, context);
    return Promise.resolve();
  }
};
var DEFAULT_CATEGORY = "general";
function getUniformCategory(spec) {
  return spec?.ui?.category || DEFAULT_CATEGORY;
}
function groupGlobalsByCategory(globals, options = {}) {
  const { includeHidden = false } = options;
  const categories = {};
  const categoryOrder = [];
  if (!globals) return categories;
  for (const [key, spec] of Object.entries(globals)) {
    if (!includeHidden && (spec.ui?.control === false || spec.ui?.hidden === true)) continue;
    const category = getUniformCategory(spec);
    if (!categories[category]) {
      categories[category] = [];
      if (category !== DEFAULT_CATEGORY) {
        categoryOrder.push(category);
      }
    }
    categories[category].push([key, spec]);
  }
  if (categories[DEFAULT_CATEGORY]) {
    categoryOrder.unshift(DEFAULT_CATEGORY);
  }
  const ordered = {};
  for (const cat of categoryOrder) {
    ordered[cat] = categories[cat];
  }
  return ordered;
}
function getCategories(globals) {
  return Object.keys(groupGlobalsByCategory(globals));
}

// shaders/src/runtime/palette-expansion.js
var PALETTES2 = [
  // 1: seventiesShirt (rgb)
  { amp: [0.76, 0.88, 0.37], freq: [1, 1, 1], offset: [0.93, 0.97, 0.52], phase: [0.21, 0.41, 0.56], mode: 3 },
  // 2: fiveG (rgb)
  { amp: [0.56851584, 0.7740668, 0.23485267], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.727029, 0.08039695, 0.10427457], mode: 3 },
  // 3: afterimage (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.3, 0.2, 0.2], mode: 3 },
  // 4: barstow (rgb)
  { amp: [0.45, 0.2, 0.1], freq: [1, 1, 1], offset: [0.7, 0.2, 0.2], phase: [0.5, 0.4, 0], mode: 3 },
  // 5: bloob (rgb)
  { amp: [0.09, 0.59, 0.48], freq: [1, 1, 1], offset: [0.2, 0.31, 0.98], phase: [0.88, 0.4, 0.33], mode: 3 },
  // 6: blueSkies (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.1, 0.4, 0.7], phase: [0.1, 0.1, 0.1], mode: 3 },
  // 7: brushedMetal (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0, 0.1, 0.2], mode: 3 },
  // 8: burningSky (rgb)
  { amp: [0.7259015, 0.7004237, 0.9494409], freq: [1, 1, 1], offset: [0.63290054, 0.37883538, 0.29405284], phase: [0, 0.1, 0.2], mode: 3 },
  // 9: california (rgb)
  { amp: [0.94, 0.33, 0.27], freq: [1, 1, 1], offset: [0.74, 0.37, 0.73], phase: [0.44, 0.17, 0.88], mode: 3 },
  // 10: columbia (rgb)
  { amp: [1, 0.7, 1], freq: [1, 1, 1], offset: [1, 0.4, 0.9], phase: [0.4, 0.5, 0.6], mode: 3 },
  // 11: cottonCandy (rgb)
  { amp: [0.51, 0.39, 0.41], freq: [1, 1, 1], offset: [0.59, 0.53, 0.94], phase: [0.15, 0.41, 0.46], mode: 3 },
  // 12: darkSatin (hsv)
  { amp: [0, 0, 0.51], freq: [1, 1, 1], offset: [0, 0, 0.43], phase: [0, 0, 0.36], mode: 1 },
  // 13: dealerHat (rgb)
  { amp: [0.83, 0.45, 0.19], freq: [1, 1, 1], offset: [0.79, 0.45, 0.35], phase: [0.28, 0.91, 0.61], mode: 3 },
  // 14: dreamy (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0, 0.2, 0.25], mode: 3 },
  // 15: eventHorizon (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.22, 0.48, 0.62], phase: [0.1, 0.3, 0.2], mode: 3 },
  // 16: ghostly (hsv)
  { amp: [0.02, 0.92, 0.76], freq: [1, 1, 1], offset: [0.51, 0.49, 0.51], phase: [0.71, 0.23, 0.66], mode: 1 },
  // 17: grayscale (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [2, 2, 2], offset: [0.5, 0.5, 0.5], phase: [1, 1, 1], mode: 3 },
  // 18: hazySunset (rgb)
  { amp: [0.79, 0.56, 0.22], freq: [1, 1, 1], offset: [0.96, 0.5, 0.49], phase: [0.15, 0.98, 0.87], mode: 3 },
  // 19: heatmap (rgb)
  { amp: [0.75804377, 0.62868536, 0.2227562], freq: [1, 1, 1], offset: [0.35536355, 0.12935615, 0.17060602], phase: [0, 0.25, 0.5], mode: 3 },
  // 20: hypercolor (rgb)
  { amp: [0.79, 0.5, 0.23], freq: [1, 1, 1], offset: [0.75, 0.47, 0.45], phase: [0.08, 0.84, 0.16], mode: 3 },
  // 21: jester (rgb)
  { amp: [0.7, 0.81, 0.73], freq: [1, 1, 1], offset: [0.1, 0.22, 0.27], phase: [0.99, 0.12, 0.94], mode: 3 },
  // 22: justBlue (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [0, 0, 1], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5], mode: 3 },
  // 23: justCyan (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [0, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5], mode: 3 },
  // 24: justGreen (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [0, 1, 0], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5], mode: 3 },
  // 25: justPurple (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 0, 1], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5], mode: 3 },
  // 26: justRed (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 0, 0], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5], mode: 3 },
  // 27: justYellow (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 0], offset: [0.5, 0.5, 0.5], phase: [0.5, 0.5, 0.5], mode: 3 },
  // 28: mars (rgb)
  { amp: [0.74, 0.33, 0.09], freq: [1, 1, 1], offset: [0.62, 0.2, 0.2], phase: [0.2, 0.1, 0], mode: 3 },
  // 29: modesto (rgb)
  { amp: [0.56, 0.68, 0.39], freq: [1, 1, 1], offset: [0.72, 0.07, 0.62], phase: [0.25, 0.4, 0.41], mode: 3 },
  // 30: moss (rgb)
  { amp: [0.78, 0.39, 0.07], freq: [1, 1, 1], offset: [0, 0.53, 0.33], phase: [0.94, 0.92, 0.9], mode: 3 },
  // 31: neptune (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.2, 0.64, 0.62], phase: [0.15, 0.2, 0.3], mode: 3 },
  // 32: netOfGems (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.64, 0.12, 0.84], phase: [0.1, 0.25, 0.15], mode: 3 },
  // 33: organic (rgb)
  { amp: [0.42, 0.42, 0.04], freq: [1, 1, 1], offset: [0.47, 0.27, 0.27], phase: [0.41, 0.14, 0.11], mode: 3 },
  // 34: papaya (rgb)
  { amp: [0.65, 0.4, 0.11], freq: [1, 1, 1], offset: [0.72, 0.45, 0.08], phase: [0.71, 0.8, 0.84], mode: 3 },
  // 35: radioactive (rgb)
  { amp: [0.62, 0.79, 0.11], freq: [1, 1, 1], offset: [0.22, 0.56, 0.17], phase: [0.15, 0.1, 0.25], mode: 3 },
  // 36: royal (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.41, 0.22, 0.67], phase: [0.2, 0.25, 0.2], mode: 3 },
  // 37: santaCruz (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.5, 0.5, 0.5], phase: [0.25, 0.5, 0.75], mode: 3 },
  // 38: sherbet (rgb)
  { amp: [0.6059281, 0.17591387, 0.17166573], freq: [1, 1, 1], offset: [0.5224456, 0.3864609, 0.36020845], phase: [0, 0.25, 0.5], mode: 3 },
  // 39: sherbetDouble (rgb)
  { amp: [0.6059281, 0.17591387, 0.17166573], freq: [2, 2, 2], offset: [0.5224456, 0.3864609, 0.36020845], phase: [0, 0.25, 0.5], mode: 3 },
  // 40: silvermane (oklab)
  { amp: [0.42, 0, 0], freq: [2, 2, 2], offset: [0.45, 0.5, 0.42], phase: [0.63, 1, 1], mode: 2 },
  // 41: skykissed (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.83, 0.6, 0.63], phase: [0.3, 0.1, 0], mode: 3 },
  // 42: solaris (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.6, 0.4, 0.1], phase: [0.3, 0.2, 0.1], mode: 3 },
  // 43: spooky (oklab)
  { amp: [0.46, 0.73, 0.19], freq: [1, 1, 1], offset: [0.27, 0.79, 0.78], phase: [0.27, 0.16, 0.04], mode: 2 },
  // 44: springtime (rgb)
  { amp: [0.67, 0.25, 0.27], freq: [1, 1, 1], offset: [0.74, 0.48, 0.46], phase: [0.07, 0.79, 0.39], mode: 3 },
  // 45: sproingtime (rgb)
  { amp: [0.9, 0.43, 0.34], freq: [1, 1, 1], offset: [0.56, 0.69, 0.32], phase: [0.03, 0.8, 0.4], mode: 3 },
  // 46: sulphur (rgb)
  { amp: [0.73, 0.36, 0.52], freq: [1, 1, 1], offset: [0.78, 0.68, 0.15], phase: [0.74, 0.93, 0.28], mode: 3 },
  // 47: summoning (rgb)
  { amp: [1, 0, 0.8], freq: [1, 1, 1], offset: [0, 0, 0], phase: [0, 0.5, 0.1], mode: 3 },
  // 48: superhero (rgb)
  { amp: [1, 0.25, 0.5], freq: [0.5, 0.5, 0.5], offset: [0, 0, 0.25], phase: [0.5, 0, 0], mode: 3 },
  // 49: toxic (rgb)
  { amp: [0.5, 0.5, 0.5], freq: [1, 1, 1], offset: [0.26, 0.57, 0.03], phase: [0, 0.1, 0.3], mode: 3 },
  // 50: tropicalia (oklab)
  { amp: [0.28, 0.08, 0.65], freq: [1, 1, 1], offset: [0.48, 0.6, 0.03], phase: [0.1, 0.15, 0.3], mode: 2 },
  // 51: tungsten (rgb)
  { amp: [0.65, 0.93, 0.73], freq: [1, 1, 1], offset: [0.31, 0.21, 0.27], phase: [0.43, 0.45, 0.48], mode: 3 },
  // 52: vaporwave (rgb)
  { amp: [0.9, 0.76, 0.63], freq: [1, 1, 1], offset: [0, 0.19, 0.68], phase: [0.43, 0.23, 0.32], mode: 3 },
  // 53: vibrant (rgb)
  { amp: [0.78, 0.63, 0.68], freq: [1, 1, 1], offset: [0.41, 0.03, 0.16], phase: [0.81, 0.61, 0.06], mode: 3 },
  // 54: vintage (rgb)
  { amp: [0.97, 0.74, 0.23], freq: [1, 1, 1], offset: [0.97, 0.38, 0.35], phase: [0.34, 0.41, 0.44], mode: 3 },
  // 55: vintagePhoto (rgb)
  { amp: [0.68, 0.79, 0.57], freq: [1, 1, 1], offset: [0.56, 0.35, 0.14], phase: [0.73, 0.9, 0.99], mode: 3 }
];
function expandPalette(index) {
  if (index <= 0 || index > PALETTES2.length) {
    return null;
  }
  const entry = PALETTES2[index - 1];
  return {
    paletteOffset: entry.offset.slice(),
    paletteAmp: entry.amp.slice(),
    paletteFreq: entry.freq.slice(),
    palettePhase: entry.phase.slice(),
    paletteMode: entry.mode
  };
}

// shaders/src/runtime/expander.js
var SURFACE_REF_PATTERN = /^(?:o|vol|geo|xyz|vel|rgba)[0-7]$/;
var TEXTURE_ARG_KINDS = /* @__PURE__ */ new Set(["temp", "output", "source", "feedback", "vol", "geo", "xyz", "vel", "rgba", "pipeline"]);
var CONTROL_FLOW_KEYWORDS = { Branch: "if", Break: "break", Continue: "continue", Return: "return" };
function isTextureArg(arg) {
  return arg !== null && typeof arg === "object" && TEXTURE_ARG_KINDS.has(arg.kind);
}
function registerPassthrough(nodeId, textureMap, currentInput, currentInput3d, currentInputGeo, currentInputXyz, currentInputVel, currentInputRgba) {
  if (currentInput) textureMap.set(`${nodeId}_out`, currentInput);
  if (currentInput3d) textureMap.set(`${nodeId}_out3d`, currentInput3d);
  if (currentInputGeo) textureMap.set(`${nodeId}_outGeo`, currentInputGeo);
  if (currentInputXyz) textureMap.set(`${nodeId}_outXyz`, currentInputXyz);
  if (currentInputVel) textureMap.set(`${nodeId}_outVel`, currentInputVel);
  if (currentInputRgba) textureMap.set(`${nodeId}_outRgba`, currentInputRgba);
}
function ensureBlitProgram(programs) {
  if (programs["blit"]) return;
  programs["blit"] = {
    fragment: `#version 300 es
            precision highp float;
            in vec2 v_texCoord;
            uniform sampler2D src;
            out vec4 fragColor;
            void main() {
                fragColor = texture(src, v_texCoord);
            }`,
    wgsl: `
            struct FragmentInput {
                @builtin(position) position: vec4<f32>,
                @location(0) uv: vec2<f32>,
            }

            @group(0) @binding(0) var src: texture_2d<f32>;
            @group(0) @binding(1) var srcSampler: sampler;

            @fragment
            fn main(in: FragmentInput) -> @location(0) vec4<f32> {
                let uv = vec2<f32>(in.uv.x, 1.0 - in.uv.y);
                return textureSample(src, srcSampler, uv);
            }
        `,
    fragmentEntryPoint: "main"
  };
}
function resolveGlobalSurfaceRef(name) {
  if (name === "none") return "none";
  if (name.startsWith("global_")) return name;
  if (SURFACE_REF_PATTERN.test(name)) return `global_${name}`;
  return name;
}
function collectGlobalTextureUsers(chain) {
  const users = /* @__PURE__ */ new Map();
  const effects2 = new Set(chain.filter((step) => !step.builtin && step.args?._skip !== true).map((step) => getEffect(step.op)).filter(Boolean));
  for (const effect of effects2) {
    const refs = [
      ...Object.keys(effect.textures || {}),
      ...Object.keys(effect.textures3d || {}),
      ...Object.values(effect.globals || {}).map((spec) => spec.default),
      effect.outputTex,
      effect.outputTex3d,
      effect.outputGeo,
      effect.outputXyz,
      effect.outputVel,
      effect.outputRgba
    ];
    for (const pass of effect.passes || []) {
      refs.push(...Object.values(pass.inputs || {}), ...Object.values(pass.outputs || {}));
    }
    for (const ref of refs) {
      if (typeof ref !== "string" || !ref.startsWith("global_")) continue;
      if (!users.has(ref)) users.set(ref, /* @__PURE__ */ new Set());
      users.get(ref).add(effect);
    }
  }
  return users;
}
function expand(compilationResult, options = {}) {
  const shaderOverrides = options.shaderOverrides || {};
  const passes = [];
  const errors = [];
  const programs = {};
  const textureSpecs = {};
  const textureMap = /* @__PURE__ */ new Map();
  const writtenVolumes = /* @__PURE__ */ new Map();
  const readVolumes = /* @__PURE__ */ new Map();
  const exportedTextures = /* @__PURE__ */ new Map();
  const mediaSteps = [];
  const mediaStepIds = /* @__PURE__ */ new Set();
  let lastWrittenSurface = null;
  const resolveEnum = (path) => {
    const parts = path.split(".");
    let node = stdEnums;
    for (const part of parts) {
      if (node && node[part]) {
        node = node[part];
      } else {
        return null;
      }
    }
    return node && node.value !== void 0 ? node.value : null;
  };
  for (const plan of compilationResult.plans) {
    if (!Array.isArray(plan.chain)) {
      const keyword = CONTROL_FLOW_KEYWORDS[plan.type] ?? plan.type;
      errors.push({ message: `The runtime does not yet execute control flow ('${keyword}')` });
      continue;
    }
    let currentInput = null;
    let currentInput3d = null;
    let currentInputGeo = null;
    let currentInputXyz = null;
    let currentInputVel = null;
    let currentInputRgba = null;
    let lastInlineWriteTarget = null;
    let currentParticlePipelineId = null;
    const pipelineUniforms = {};
    const chainScopeId = `chain_${compilationResult.plans.indexOf(plan)}`;
    const volumeSizeParam = `volumeSize_${chainScopeId}`;
    const globalTextureUsers = collectGlobalTextureUsers(plan.chain);
    const seenEffects = /* @__PURE__ */ new Set();
    const sizeParamOwners = /* @__PURE__ */ new Map();
    for (const step of plan.chain) {
      if (step.builtin && step.op === "_read") {
        const tex = step.args?.tex;
        if (tex && tex.kind === "output") {
          currentInput = `global_${tex.name}`;
        }
        const nodeId2 = `node_${step.temp}`;
        textureMap.set(`${nodeId2}_out`, currentInput);
        continue;
      }
      if (step.builtin && step.op === "_read3d") {
        const tex3d = step.args?.tex3d;
        const geo = step.args?.geo;
        if (tex3d) {
          if (tex3d.kind === "vol" || tex3d.type === "VolRef") {
            currentInput3d = `global_${tex3d.name}`;
          } else {
            currentInput3d = tex3d.name || tex3d;
          }
        }
        if (geo) {
          if (geo.kind === "geo" || geo.type === "GeoRef") {
            currentInputGeo = `global_${geo.name}`;
          } else {
            currentInputGeo = geo.name || geo;
          }
        }
        const volume = writtenVolumes.get(currentInput3d);
        if (currentInput3d) {
          readVolumes.set(volumeSizeParam, { surface: currentInput3d, writer: volume });
          pipelineUniforms.volumeSize = volume?.value ?? 64;
          pipelineUniforms[volumeSizeParam] = pipelineUniforms.volumeSize;
        }
        const nodeId2 = `node_${step.temp}`;
        if (currentInput3d) textureMap.set(`${nodeId2}_out3d`, currentInput3d);
        if (currentInputGeo) textureMap.set(`${nodeId2}_outGeo`, currentInputGeo);
        continue;
      }
      if (step.builtin && step.op === "_write") {
        const tex = step.args?.tex;
        if (tex && currentInput) {
          if (tex.name !== "none") {
            const targetSurface = `global_${tex.name}`;
            if (currentInput !== targetSurface) {
              const nodeId3 = `node_${step.temp}`;
              const blitPass = {
                id: `${nodeId3}_write_blit`,
                program: "blit",
                type: "render",
                inputs: { src: currentInput },
                outputs: { color: targetSurface },
                uniforms: {},
                nodeId: nodeId3,
                stepIndex: step.temp
              };
              passes.push(blitPass);
              ensureBlitProgram(programs);
              lastWrittenSurface = tex.name;
              lastInlineWriteTarget = { kind: tex.kind, name: tex.name };
            }
          }
          const nodeId2 = `node_${step.temp}`;
          textureMap.set(`${nodeId2}_out`, currentInput);
        }
        continue;
      }
      if (step.builtin && step.op === "_write3d") {
        const tex3d = step.args?.tex3d;
        const geo = step.args?.geo;
        const nodeId2 = `node_${step.temp}`;
        if (tex3d && tex3d.name !== "none" && currentInput3d) {
          const targetVol = `global_${tex3d.name}`;
          exportedTextures.set(targetVol, currentInput3d);
          if (textureSpecs[currentInput3d]) {
            textureSpecs[targetVol] = { ...textureSpecs[currentInput3d] };
          }
          if (pipelineUniforms.volumeSize !== void 0) {
            writtenVolumes.set(targetVol, { param: volumeSizeParam, value: pipelineUniforms.volumeSize });
          }
          if (currentInput3d !== targetVol) {
            const blitPass = {
              id: `${nodeId2}_write3d_vol_blit`,
              program: "blit",
              type: "render",
              inputs: { src: currentInput3d },
              outputs: { color: targetVol },
              uniforms: {},
              nodeId: nodeId2,
              stepIndex: step.temp
            };
            passes.push(blitPass);
            ensureBlitProgram(programs);
          }
        }
        if (geo && geo.name !== "none" && currentInputGeo) {
          const targetGeo = `global_${geo.name}`;
          exportedTextures.set(targetGeo, currentInputGeo);
          if (textureSpecs[currentInputGeo]) {
            textureSpecs[targetGeo] = { ...textureSpecs[currentInputGeo] };
          }
          if (currentInputGeo !== targetGeo) {
            const geoBlitPass = {
              id: `${nodeId2}_write3d_geo_blit`,
              program: "blit",
              type: "render",
              inputs: { src: currentInputGeo },
              outputs: { color: targetGeo },
              uniforms: {},
              nodeId: nodeId2,
              stepIndex: step.temp
            };
            passes.push(geoBlitPass);
          }
        }
        textureMap.set(`${nodeId2}_out`, currentInput);
        textureMap.set(`${nodeId2}_out3d`, currentInput3d);
        textureMap.set(`${nodeId2}_outGeo`, currentInputGeo);
        continue;
      }
      if (step.builtin && step.op === "_subchain_begin") {
        registerPassthrough(`node_${step.temp}`, textureMap, currentInput, currentInput3d, currentInputGeo, currentInputXyz, currentInputVel, currentInputRgba);
        continue;
      }
      if (step.builtin && step.op === "_subchain_end") {
        registerPassthrough(`node_${step.temp}`, textureMap, currentInput, currentInput3d, currentInputGeo, currentInputXyz, currentInputVel, currentInputRgba);
        continue;
      }
      lastInlineWriteTarget = null;
      if (step.args?._skip === true) {
        registerPassthrough(`node_${step.temp}`, textureMap, currentInput, currentInput3d, currentInputGeo, currentInputXyz, currentInputVel, currentInputRgba);
        continue;
      }
      const effectName = step.op;
      const effectDef = getEffect(effectName);
      if (!effectDef) {
        errors.push({ message: `Effect '${effectName}' not found`, step });
        continue;
      }
      const nodeId = `node_${step.temp}`;
      const instanceScopeId = seenEffects.has(effectDef) ? `${chainScopeId}_${nodeId}` : chainScopeId;
      seenEffects.add(effectDef);
      const ownedTextures = /* @__PURE__ */ new Set([
        ...Object.keys(effectDef.textures || {}),
        ...Object.keys(effectDef.textures3d || {}),
        ...(effectDef.passes || []).flatMap((pass) => Object.values(pass.outputs || {}))
      ]);
      const isPrivateGlobal = (texName) => ownedTextures.has(texName) && globalTextureUsers.get(texName)?.size === 1;
      const globalScope = (texName) => isPrivateGlobal(texName) ? instanceScopeId : chainScopeId;
      const claimSizeParam = (scopedParam, isPrivate) => {
        const owner = sizeParamOwners.get(scopedParam);
        if (owner === void 0) sizeParamOwners.set(scopedParam, nodeId);
        return isPrivate && owner !== void 0 && owner !== nodeId ? `${scopedParam}_${nodeId}` : scopedParam;
      };
      const scopeParticleTex = (texName) => {
        if (!currentParticlePipelineId) return texName;
        if (/^global_(xyz|vel|rgba|points_trail|life_data|[a-z]+_base_color)$/.test(texName)) {
          return `${texName}_${currentParticlePipelineId}`;
        }
        return texName;
      };
      const scopeChainTex = (texName) => {
        const particleResult = scopeParticleTex(texName);
        if (particleResult !== texName) return particleResult;
        if (texName.startsWith("global_")) {
          return `${texName}_${globalScope(texName)}`;
        }
        return texName;
      };
      const scopedParamMap = /* @__PURE__ */ new Map();
      const createsParticleTextures = effectDef.textures && effectDef.textures.global_xyz;
      if (createsParticleTextures) {
        currentParticlePipelineId = nodeId;
        currentInputXyz = null;
        currentInputVel = null;
        currentInputRgba = null;
      }
      const compileTimeDefines = {};
      if (effectDef.globals) {
        const sortedGlobalNames = Object.keys(effectDef.globals).sort();
        for (const globalName of sortedGlobalNames) {
          const def = effectDef.globals[globalName];
          if (!def || !def.define) continue;
          let value = def.default;
          if (step.args && Object.prototype.hasOwnProperty.call(step.args, globalName)) {
            const argVal = step.args[globalName];
            value = argVal !== null && typeof argVal === "object" && "value" in argVal ? argVal.value : argVal;
          }
          if (def.type === "member" && typeof value === "string") {
            const resolved = resolveEnum(value);
            if (resolved !== null) value = resolved;
          }
          if (value !== void 0 && value !== null) {
            compileTimeDefines[def.define] = value;
          }
        }
      }
      const programDefineSuffix = Object.entries(compileTimeDefines).map(([k, v]) => `__${k}_${v}`).join("");
      const stepOverrides = shaderOverrides[step.temp];
      const shadersSource = stepOverrides || effectDef.shaders;
      if (shadersSource) {
        for (const [progName, shaders] of Object.entries(shadersSource)) {
          const uniqueProgName = `${nodeId}_${progName}${programDefineSuffix}`;
          if (!programs[uniqueProgName]) {
            const programLayout = effectDef.uniformLayouts?.[progName] || effectDef.uniformLayout;
            programs[uniqueProgName] = {
              ...shaders,
              uniformLayout: programLayout,
              // Pass defines to the backend's compileProgram, which forwards them
              // to injectDefines() to bake them into the shader source.
              defines: { ...compileTimeDefines }
            };
          }
        }
      }
      if (effectDef.textures) {
        for (const [texName, spec] of Object.entries(effectDef.textures)) {
          let virtualTexId;
          const isParticleTex = /^global_(xyz|vel|rgba|points_trail|life_data|[a-z]+_base_color)$/.test(texName);
          const shouldScopeAsParticle = isParticleTex && currentParticlePipelineId;
          const shouldScopeAsChain = texName.startsWith("global_") && !isParticleTex;
          if (texName.startsWith("global_")) {
            virtualTexId = scopeChainTex(texName);
          } else {
            virtualTexId = `${nodeId}_${texName}`;
          }
          const dimReferencesParam = (dim) => typeof dim === "object" && dim !== null && (dim.param !== void 0 || dim.screenDivide !== void 0);
          const hasParamRef = dimReferencesParam(spec.width) || dimReferencesParam(spec.height);
          let resolvedSpec = { ...spec };
          const shouldScopeParams = shouldScopeAsParticle || shouldScopeAsChain || currentParticlePipelineId && !texName.startsWith("global_") || hasParamRef;
          if (shouldScopeParams) {
            const scopeSuffix = shouldScopeAsParticle ? currentParticlePipelineId : chainScopeId;
            const isPrivateTex = !texName.startsWith("global_") || isPrivateGlobal(texName);
            const chainSizeParam = (scopedParam, inherit) => shouldScopeAsParticle || inherit ? scopedParam : claimSizeParam(scopedParam, isPrivateTex);
            const scopeDimSpec = (dimSpec) => {
              if (typeof dimSpec === "object" && dimSpec.param !== void 0) {
                const originalParam = dimSpec.param;
                const scopedParam = originalParam === "volumeSize" ? volumeSizeParam : originalParam === "stateSize" && currentParticlePipelineId && !texName.startsWith("global_") ? `${originalParam}_${currentParticlePipelineId}` : chainSizeParam(`${originalParam}_${scopeSuffix}`, dimSpec.inherit);
                if (!dimSpec.inherit) scopedParamMap.set(originalParam, scopedParam);
                return {
                  ...dimSpec,
                  param: scopedParam
                };
              }
              if (typeof dimSpec === "object" && dimSpec.screenDivide !== void 0) {
                const originalParam = dimSpec.screenDivide;
                const scopedParam = chainSizeParam(`${originalParam}_${scopeSuffix}`, false);
                scopedParamMap.set(originalParam, scopedParam);
                return {
                  ...dimSpec,
                  screenDivide: scopedParam
                };
              }
              return dimSpec;
            };
            resolvedSpec.width = scopeDimSpec(spec.width);
            resolvedSpec.height = scopeDimSpec(spec.height);
          }
          textureSpecs[virtualTexId] = resolvedSpec;
        }
      }
      if (effectDef.textures3d) {
        for (const [texName, spec] of Object.entries(effectDef.textures3d)) {
          let virtualTexId;
          if (texName.startsWith("global_")) {
            virtualTexId = scopeChainTex(texName);
          } else {
            virtualTexId = `${nodeId}_${texName}`;
          }
          textureSpecs[virtualTexId] = { ...spec, is3D: true };
        }
      }
      if (step.from !== null) {
        const prevNodeId = `node_${step.from}`;
        currentInput = textureMap.get(`${prevNodeId}_out`);
      }
      if (effectDef.globals) {
        for (const [globalName, def] of Object.entries(effectDef.globals)) {
          if (def.uniform && def.default !== void 0) {
            if (pipelineUniforms[def.uniform] !== void 0) {
              continue;
            }
            let val = def.default;
            if (def.type === "member" && typeof val === "string") {
              const resolved = resolveEnum(val);
              if (resolved !== null) val = resolved;
            }
            pipelineUniforms[def.uniform] = val;
          }
          if (def.type === "surface" && def.colorModeUniform) {
            if (!step.args || !Object.prototype.hasOwnProperty.call(step.args, globalName)) {
              const isNone = def.default === "none";
              pipelineUniforms[def.colorModeUniform] = isNone ? 0 : 1;
            }
          }
        }
      }
      const colorModeControlledUniforms = /* @__PURE__ */ new Set();
      if (step.args) {
        for (const [argName, arg] of Object.entries(step.args)) {
          if (isTextureArg(arg)) {
            const globalDef = effectDef.globals?.[argName];
            if (globalDef?.colorModeUniform) {
              const isNone = arg.name === "none";
              pipelineUniforms[globalDef.colorModeUniform] = isNone ? 0 : 1;
              colorModeControlledUniforms.add(globalDef.colorModeUniform);
            }
          }
        }
      }
      if (step.args) {
        for (const [argName, arg] of Object.entries(step.args)) {
          const isObjectArg = arg !== null && typeof arg === "object";
          if (argName === "_id") continue;
          if (isTextureArg(arg)) {
            continue;
          }
          let uniformName = argName;
          if (effectDef.globals && effectDef.globals[argName] && effectDef.globals[argName].uniform) {
            uniformName = effectDef.globals[argName].uniform;
          }
          if (colorModeControlledUniforms.has(uniformName)) {
            continue;
          }
          if (uniformName === "volumeSize" && currentInput3d && pipelineUniforms["volumeSize"] !== void 0) {
            continue;
          }
          let resolvedValue;
          if (isObjectArg && arg.value !== void 0) {
            resolvedValue = arg.value;
          } else {
            resolvedValue = arg;
          }
          pipelineUniforms[uniformName] = resolvedValue;
        }
      }
      const effectPasses = effectDef.passes || [];
      const conditionalUniforms = /* @__PURE__ */ new Set();
      for (const passDef of effectPasses) {
        for (const condition of [...passDef.conditions?.runIf || [], ...passDef.conditions?.skipIf || []]) {
          conditionalUniforms.add(condition.uniform);
        }
      }
      for (let i = 0; i < effectPasses.length; i++) {
        const passDef = effectPasses[i];
        const passId = `${nodeId}_pass_${i}`;
        let programName = `${nodeId}_${passDef.program}${programDefineSuffix}`;
        if (passDef.defines) {
          const baseProgram = programs[programName];
          const passDefineSuffix = Object.entries(passDef.defines).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `__${key}_${value}`).join("");
          programName += passDefineSuffix;
          if (baseProgram && !programs[programName]) {
            programs[programName] = {
              ...baseProgram,
              defines: { ...compileTimeDefines, ...passDef.defines }
            };
          }
        }
        const pass = {
          id: passId,
          program: programName,
          entryPoint: passDef.entryPoint,
          // For multi-entry-point compute shaders
          drawMode: passDef.drawMode,
          drawBuffers: passDef.drawBuffers,
          // For MRT (Multiple Render Targets)
          count: passDef.count,
          countUniform: passDef.countUniform,
          // For dynamic vertex count from uniforms
          repeat: passDef.repeat,
          // Number of iterations per frame
          blend: passDef.blend,
          conditions: passDef.conditions,
          workgroups: passDef.workgroups,
          storageBuffers: passDef.storageBuffers,
          storageTextures: passDef.storageTextures ? {} : void 0,
          // Pass labels and per-pass execution controls are
          // copied verbatim. `name`/`type` stay queryable metadata
          // (backend shader-kind dispatch remains source-derived);
          // `viewport` is resolved to backend x/y/w/h numbers by
          // Pipeline.resolvePassViewport(); `clear` clears render-pass
          // colour output attachments to transparent black on both
          // WebGL2 and WebGPU; `samplerTypes` selects per-binding
          // samplers in the WebGPU backend.
          name: passDef.name,
          type: passDef.type,
          clear: passDef.clear,
          viewport: passDef.viewport,
          samplerTypes: passDef.samplerTypes,
          inputs: {},
          outputs: {},
          uniforms: {}
        };
        pass.effectKey = effectName;
        pass.effectFunc = effectDef.func || effectName;
        pass.effectNamespace = effectDef.namespace || null;
        pass.nodeId = nodeId;
        pass.stepIndex = step.temp;
        if (currentInput3d && pipelineUniforms["volumeSize"] !== void 0) {
          pass.inheritsVolumeSize = true;
        }
        pass.uniforms = { ...pipelineUniforms };
        if (effectDef.globals) {
          for (const def of Object.values(effectDef.globals)) {
            if (def.uniform && def.default !== void 0) {
              if (pass.uniforms[def.uniform] !== void 0) {
                continue;
              }
              let val = def.default;
              if (def.type === "member" && typeof val === "string") {
                const resolved = resolveEnum(val);
                if (resolved !== null) val = resolved;
              }
              pass.uniforms[def.uniform] = val;
              pipelineUniforms[def.uniform] = val;
            }
          }
        }
        if (effectDef.globals) {
          pass.uniformSpecs = {};
          for (const [argName, def] of Object.entries(effectDef.globals)) {
            const uniformName = def.uniform || argName;
            if ((def.type === "float" || def.type === "int") && !def.choices) {
              pass.uniformSpecs[uniformName] = {
                min: def.min ?? 0,
                max: def.max ?? 100
              };
            } else if (def.type === "int" && def.choices && conditionalUniforms.has(uniformName)) {
              pass.uniformSpecs[uniformName] = { type: "int" };
              if (Number.isFinite(def.min) && Number.isFinite(def.max)) {
                pass.uniformSpecs[uniformName].min = def.min;
                pass.uniformSpecs[uniformName].max = def.max;
              }
            }
          }
        }
        if (step.args) {
          for (const [argName, arg] of Object.entries(step.args)) {
            const isObjectArg = arg !== null && typeof arg === "object";
            if (argName === "_id") continue;
            if (isTextureArg(arg)) {
              continue;
            }
            let uniformName = argName;
            if (effectDef.globals && effectDef.globals[argName] && effectDef.globals[argName].uniform) {
              uniformName = effectDef.globals[argName].uniform;
            }
            if (effectDef.globals) {
              let isControlled = false;
              for (const globalDef of Object.values(effectDef.globals)) {
                if (globalDef.colorModeUniform === uniformName) {
                  isControlled = true;
                  break;
                }
              }
              if (isControlled) {
                continue;
              }
            }
            if (uniformName === "volumeSize" && currentInput3d && pipelineUniforms["volumeSize"] !== void 0) {
              continue;
            }
            let resolvedValue;
            if (isObjectArg && arg.value !== void 0) {
              resolvedValue = arg.value;
            } else {
              resolvedValue = arg;
            }
            pass.uniforms[uniformName] = resolvedValue;
            pipelineUniforms[uniformName] = resolvedValue;
          }
        }
        if (passDef.uniforms) {
          for (const [uniformName, globalRef] of Object.entries(passDef.uniforms)) {
            if (typeof globalRef === "number") {
              pass.uniforms[uniformName] = globalRef;
              continue;
            }
            if (globalRef !== uniformName) {
              if (!pass.uniformAliases) pass.uniformAliases = {};
              pass.uniformAliases[uniformName] = globalRef;
            }
            if (pipelineUniforms[uniformName] !== void 0) {
              pass.uniforms[uniformName] = pipelineUniforms[uniformName];
            } else if (pipelineUniforms[globalRef] !== void 0) {
              pass.uniforms[uniformName] = pipelineUniforms[globalRef];
            } else if (effectDef.globals && effectDef.globals[globalRef]) {
              const globalDef = effectDef.globals[globalRef];
              if (globalDef.default !== void 0) {
                let val = globalDef.default;
                if (globalDef.type === "member" && typeof val === "string") {
                  const resolved = resolveEnum(val);
                  if (resolved !== null) val = resolved;
                }
                pass.uniforms[uniformName] = val;
              }
            }
          }
        }
        if (effectDef.globals) {
          for (const [argName, globalDef] of Object.entries(effectDef.globals)) {
            if (globalDef.type !== "palette") continue;
            const uniformName = globalDef.uniform || argName;
            const index = pass.uniforms[uniformName];
            if (typeof index !== "number") continue;
            const expanded = expandPalette(index);
            if (!expanded) continue;
            for (const [uName, uValue] of Object.entries(expanded)) {
              if (uName in pass.uniforms) {
                pass.uniforms[uName] = Array.isArray(uValue) ? uValue.slice() : uValue;
                pipelineUniforms[uName] = pass.uniforms[uName];
              }
            }
          }
        }
        if (passDef.inputs) {
          for (const [uniformName, texRef] of Object.entries(passDef.inputs)) {
            const isPipelineInput = texRef === "inputTex" || texRef.startsWith("o") && !isNaN(parseInt(texRef.slice(1)));
            const isPipelineInput3d = texRef === "inputTex3d";
            const isPipelineInputGeo = texRef === "inputGeo";
            const isPipelineInputXyz = texRef === "inputXyz";
            const isPipelineInputVel = texRef === "inputVel";
            const isPipelineInputRgba = texRef === "inputRgba";
            if (isPipelineInput) {
              pass.inputs[uniformName] = currentInput || texRef;
            } else if (isPipelineInput3d) {
              pass.inputs[uniformName] = currentInput3d || texRef;
            } else if (isPipelineInputGeo) {
              pass.inputs[uniformName] = currentInputGeo || texRef;
            } else if (isPipelineInputXyz) {
              pass.inputs[uniformName] = currentInputXyz || texRef;
            } else if (isPipelineInputVel) {
              pass.inputs[uniformName] = currentInputVel || texRef;
            } else if (isPipelineInputRgba) {
              pass.inputs[uniformName] = currentInputRgba || texRef;
            } else if (texRef === "noise") {
              pass.inputs[uniformName] = "global_noise";
            } else if (texRef === "midiNoteGrid") {
              pass.inputs[uniformName] = "midiNoteGrid";
            } else if (texRef === "feedback" || texRef === "selfTex") {
              if (plan.write) {
                const outName = typeof plan.write === "object" ? plan.write.name : plan.write;
                const outKind = plan.write.kind || "output";
                const prefix = outKind === "feedback" ? "feedback" : "global";
                pass.inputs[uniformName] = `${prefix}_${outName}`;
              } else {
                pass.inputs[uniformName] = currentInput || "global_inputTex";
              }
            } else if (effectDef.externalTexture && texRef === effectDef.externalTexture) {
              const texId = `${texRef}_step_${step.temp}`;
              pass.inputs[uniformName] = texId;
              if (!mediaStepIds.has(texId)) {
                mediaStepIds.add(texId);
                mediaSteps.push({
                  textureId: texId,
                  uniform: uniformName,
                  stepIndex: step.temp,
                  effect: effectName
                });
              }
            } else if (step.args && Object.prototype.hasOwnProperty.call(step.args, texRef)) {
              const arg = step.args[texRef];
              if (arg == null) {
                continue;
              }
              if (arg.kind === "temp") {
                pass.inputs[uniformName] = textureMap.get(`node_${arg.index}_out`);
              } else if (arg.kind === "pipeline" && (arg.name === "inputTex" || arg.name === "inputColor")) {
                pass.inputs[uniformName] = currentInput || arg.name;
              } else if (arg.kind === "output" || arg.kind === "source" || arg.kind === "vol" || arg.kind === "geo" || arg.kind === "xyz" || arg.kind === "vel" || arg.kind === "rgba") {
                pass.inputs[uniformName] = arg.name === "none" ? "none" : `global_${arg.name}`;
              } else if (typeof arg === "string") {
                pass.inputs[uniformName] = resolveGlobalSurfaceRef(arg);
              }
            } else if (effectDef.globals && effectDef.globals[texRef] && effectDef.globals[texRef].default !== void 0) {
              const defaultVal = effectDef.globals[texRef].default;
              if (defaultVal === "none") {
                pass.inputs[uniformName] = "none";
              } else if (defaultVal === "inputTex" || defaultVal === "inputColor") {
                pass.inputs[uniformName] = currentInput || defaultVal;
              } else if (SURFACE_REF_PATTERN.test(defaultVal)) {
                pass.inputs[uniformName] = `global_${defaultVal}`;
              } else if (defaultVal.startsWith("global_")) {
                pass.inputs[uniformName] = scopeChainTex(defaultVal);
              } else {
                pass.inputs[uniformName] = defaultVal;
              }
            } else if (texRef.startsWith("global_")) {
              pass.inputs[uniformName] = scopeChainTex(texRef);
            } else if (texRef === "outputTex") {
              pass.inputs[uniformName] = `${nodeId}_out`;
            } else {
              pass.inputs[uniformName] = `${nodeId}_${texRef}`;
            }
          }
        }
        if (passDef.storageTextures) {
          for (const [binding, texRef] of Object.entries(passDef.storageTextures)) {
            if (texRef === "outputTex") {
              const isLastStep = step === plan.chain[plan.chain.length - 1];
              const isLastPass = i === effectPasses.length - 1;
              const nextStep = plan.chain[plan.chain.indexOf(step) + 1];
              const inlineWrite = isLastPass && nextStep?.builtin && nextStep.op === "_write" ? nextStep.args?.tex : null;
              if (inlineWrite && inlineWrite.name !== "none") {
                const prefix = inlineWrite.kind === "feedback" ? "feedback" : "global";
                pass.storageTextures[binding] = `${prefix}_${inlineWrite.name}`;
                lastWrittenSurface = inlineWrite.name;
              } else if (isLastStep && isLastPass && plan.write) {
                const outName = typeof plan.write === "object" ? plan.write.name : plan.write;
                const outKind = plan.write.kind || "output";
                const prefix = outKind === "feedback" ? "feedback" : "global";
                pass.storageTextures[binding] = `${prefix}_${outName}`;
                lastWrittenSurface = outName;
              } else {
                pass.storageTextures[binding] = `${nodeId}_out`;
              }
              textureMap.set(`${nodeId}_out`, pass.storageTextures[binding]);
            } else if (texRef.startsWith("global_")) {
              pass.storageTextures[binding] = scopeChainTex(texRef);
            } else {
              pass.storageTextures[binding] = `${nodeId}_${texRef}`;
              const storageSpec = textureSpecs[pass.storageTextures[binding]];
              if (storageSpec) {
                storageSpec.usage = [.../* @__PURE__ */ new Set([
                  ...storageSpec.usage || ["render", "sample", "copySrc", "copyDst"],
                  "storage"
                ])];
              }
            }
          }
          if (!passDef.outputs) delete pass.outputs;
        }
        if (passDef.outputs) {
          for (const [attachment, texRef] of Object.entries(passDef.outputs)) {
            let virtualTex;
            if (texRef === "outputTex") {
              const isLastStep = step === plan.chain[plan.chain.length - 1];
              const isLastPass = i === effectPasses.length - 1;
              if (isLastStep && isLastPass && plan.write) {
                const outName = typeof plan.write === "object" ? plan.write.name : plan.write;
                const outKind = plan.write.kind || "output";
                const prefix = outKind === "feedback" ? "feedback" : "global";
                virtualTex = `${prefix}_${outName}`;
                lastWrittenSurface = outName;
              } else {
                virtualTex = `${nodeId}_out`;
              }
              textureMap.set(virtualTex, virtualTex);
              textureMap.set(`${nodeId}_out`, virtualTex);
            } else if (texRef === "outputTex3d") {
              virtualTex = `${nodeId}_out3d`;
              textureMap.set(`${nodeId}_out3d`, virtualTex);
            } else if (texRef === "outputXyz") {
              virtualTex = `${nodeId}_outXyz`;
              textureMap.set(`${nodeId}_outXyz`, virtualTex);
            } else if (texRef === "outputVel") {
              virtualTex = `${nodeId}_outVel`;
              textureMap.set(`${nodeId}_outVel`, virtualTex);
            } else if (texRef === "outputRgba") {
              virtualTex = `${nodeId}_outRgba`;
              textureMap.set(`${nodeId}_outRgba`, virtualTex);
            } else if (texRef === "inputTex3d") {
              virtualTex = currentInput3d || `${nodeId}_inputTex3d`;
            } else if (texRef === "inputGeo") {
              virtualTex = currentInputGeo || `${nodeId}_inputGeo`;
            } else if (texRef === "inputXyz") {
              virtualTex = currentInputXyz || `${nodeId}_inputXyz`;
            } else if (texRef === "inputVel") {
              virtualTex = currentInputVel || `${nodeId}_inputVel`;
            } else if (texRef === "inputRgba") {
              virtualTex = currentInputRgba || `${nodeId}_inputRgba`;
            } else if (texRef.startsWith("global_")) {
              virtualTex = scopeChainTex(texRef);
            } else if (texRef.startsWith("feedback_")) {
              virtualTex = texRef;
            } else {
              virtualTex = `${nodeId}_${texRef}`;
            }
            pass.outputs[attachment] = virtualTex;
          }
        }
        for (const [originalParam, scopedParam] of scopedParamMap) {
          if (pass.uniforms[originalParam] !== void 0) {
            pass.uniforms[scopedParam] = pass.uniforms[originalParam];
            pipelineUniforms[scopedParam] = pass.uniforms[originalParam];
          }
        }
        if (scopedParamMap.size > 0) {
          pass.scopedParams = Object.fromEntries(scopedParamMap);
        }
        passes.push(pass);
      }
      currentInput = textureMap.get(`${nodeId}_out`);
      if (effectDef.outputTex && !currentInput) {
        const internalTexName = effectDef.outputTex;
        if (internalTexName === "inputTex") {
          if (step.from !== null) {
            const prevNodeId = `node_${step.from}`;
            const prevOutput = textureMap.get(`${prevNodeId}_out`);
            if (prevOutput) {
              textureMap.set(`${nodeId}_out`, prevOutput);
              currentInput = prevOutput;
            }
          }
        } else {
          const virtualTexId = internalTexName.startsWith("global_") ? scopeChainTex(internalTexName) : `${nodeId}_${internalTexName}`;
          textureMap.set(`${nodeId}_out`, virtualTexId);
          currentInput = virtualTexId;
        }
      }
      const out3d = textureMap.get(`${nodeId}_out3d`);
      if (out3d) {
        currentInput3d = out3d;
      }
      const outXyz = textureMap.get(`${nodeId}_outXyz`);
      if (outXyz) {
        currentInputXyz = outXyz;
      }
      const outVel = textureMap.get(`${nodeId}_outVel`);
      if (outVel) {
        currentInputVel = outVel;
      }
      const outRgba = textureMap.get(`${nodeId}_outRgba`);
      if (outRgba) {
        currentInputRgba = outRgba;
      }
      if (effectDef.outputTex3d && !out3d) {
        const internalTexName = effectDef.outputTex3d;
        if (internalTexName === "inputTex3d") {
          if (currentInput3d) {
            textureMap.set(`${nodeId}_out3d`, currentInput3d);
          }
        } else {
          const virtualTexId = internalTexName.startsWith("global_") ? scopeChainTex(internalTexName) : `${nodeId}_${internalTexName}`;
          textureMap.set(`${nodeId}_out3d`, virtualTexId);
          currentInput3d = virtualTexId;
        }
      }
      if (effectDef.outputGeo) {
        const geoTexName = effectDef.outputGeo;
        if (geoTexName === "inputGeo") {
          if (currentInputGeo) {
            textureMap.set(`${nodeId}_outGeo`, currentInputGeo);
          }
        } else {
          const virtualGeoId = `${nodeId}_${geoTexName}`;
          textureMap.set(`${nodeId}_outGeo`, virtualGeoId);
          currentInputGeo = virtualGeoId;
        }
      }
      if (effectDef.outputXyz && !outXyz) {
        const texName = effectDef.outputXyz;
        if (texName === "inputXyz") {
          if (currentInputXyz) {
            textureMap.set(`${nodeId}_outXyz`, currentInputXyz);
          }
        } else {
          const virtualId = texName.startsWith("global_") ? scopeChainTex(texName) : `${nodeId}_${texName}`;
          textureMap.set(`${nodeId}_outXyz`, virtualId);
          currentInputXyz = virtualId;
        }
      }
      if (effectDef.outputVel && !outVel) {
        const texName = effectDef.outputVel;
        if (texName === "inputVel") {
          if (currentInputVel) {
            textureMap.set(`${nodeId}_outVel`, currentInputVel);
          }
        } else {
          const virtualId = texName.startsWith("global_") ? scopeChainTex(texName) : `${nodeId}_${texName}`;
          textureMap.set(`${nodeId}_outVel`, virtualId);
          currentInputVel = virtualId;
        }
      }
      if (effectDef.outputRgba && !outRgba) {
        const texName = effectDef.outputRgba;
        if (texName === "inputRgba") {
          if (currentInputRgba) {
            textureMap.set(`${nodeId}_outRgba`, currentInputRgba);
          }
        } else {
          const virtualId = texName.startsWith("global_") ? scopeChainTex(texName) : `${nodeId}_${texName}`;
          textureMap.set(`${nodeId}_outRgba`, virtualId);
          currentInputRgba = virtualId;
        }
      }
    }
    if (plan.write && currentInput) {
      const outName = typeof plan.write === "object" ? plan.write.name : plan.write;
      lastWrittenSurface = outName;
      const alreadyWritten = lastInlineWriteTarget && lastInlineWriteTarget.kind === "output" && lastInlineWriteTarget.name === outName;
      if (alreadyWritten) {
        continue;
      }
      const targetSurface = `global_${outName}`;
      if (currentInput !== targetSurface) {
        const blitPass = {
          id: `final_blit_${outName}`,
          program: "blit",
          type: "render",
          inputs: { src: currentInput },
          outputs: { color: targetSurface },
          uniforms: {}
        };
        passes.push(blitPass);
      }
    }
  }
  const resolveVolume = (param, visited = /* @__PURE__ */ new Set()) => {
    if (visited.has(param)) return null;
    visited.add(param);
    const read = readVolumes.get(param);
    const writer = read?.writer || writtenVolumes.get(read?.surface);
    if (!writer || writer.param === param) return null;
    return resolveVolume(writer.param, visited) || writer;
  };
  const resolvedVolumes = /* @__PURE__ */ new Map();
  for (const param of readVolumes.keys()) {
    const source = resolveVolume(param);
    if (source) resolvedVolumes.set(param, source);
  }
  const resolveExport = (id, visited = /* @__PURE__ */ new Set()) => {
    if (visited.has(id)) return textureSpecs[id];
    visited.add(id);
    const source = exportedTextures.get(id);
    if (!source || source === id) return textureSpecs[id];
    const spec = resolveExport(source, visited);
    if (spec) textureSpecs[id] = { ...spec };
    return textureSpecs[id];
  };
  for (const id of exportedTextures.keys()) resolveExport(id);
  for (const spec of Object.values(textureSpecs)) {
    for (const axis of ["width", "height", "depth"]) {
      const source = resolvedVolumes.get(spec[axis]?.param);
      if (source) spec[axis] = { ...spec[axis], param: source.param };
    }
  }
  for (const pass of passes) {
    for (const [param, source] of resolvedVolumes) {
      if (!(param in pass.uniforms)) continue;
      delete pass.uniforms[param];
      pass.uniforms[source.param] = source.value;
      pass.uniforms.volumeSize = source.value;
      if (pass.scopedParams?.volumeSize === param) pass.scopedParams.volumeSize = source.param;
    }
  }
  let renderSurface;
  if (compilationResult.render) {
    renderSurface = compilationResult.render;
  } else if (lastWrittenSurface) {
    renderSurface = lastWrittenSurface;
  } else {
    errors.push({ message: "No render surface specified and no write() found - add render(oN) or write(oN)" });
    renderSurface = null;
  }
  return { passes, errors, programs, textureSpecs, renderSurface, mediaSteps };
}

// shaders/src/runtime/resources.js
var PIPELINE_COLOR_INPUTS = ["inputTex", "inputColor"];
var NODE_OUTPUT_PATTERN = /^node_\d+_out$/;
function collectWrittenTextures(passes) {
  const written = /* @__PURE__ */ new Set();
  for (const pass of passes) {
    if (!pass.outputs) continue;
    for (const texId of Object.values(pass.outputs)) {
      if (typeof texId === "string") written.add(texId);
    }
  }
  return written;
}
function findUpstreamChainTexture(passes, index, nodeId2) {
  const ownOutput = `${nodeId2}_out`;
  for (let i = index - 1; i >= 0; i--) {
    const outputs = passes[i].outputs;
    if (!outputs) continue;
    for (const texId of Object.values(outputs)) {
      if (typeof texId !== "string") continue;
      if (texId === ownOutput) continue;
      if (NODE_OUTPUT_PATTERN.test(texId)) return texId;
    }
  }
  return null;
}
function buildInputAliases(passes) {
  const aliases = /* @__PURE__ */ new Map();
  const written = collectWrittenTextures(passes);
  for (let i = 0; i < passes.length; i++) {
    const pass = passes[i];
    if (!pass.inputs || !pass.nodeId) continue;
    for (const texId of Object.values(pass.inputs)) {
      if (typeof texId !== "string") continue;
      if (written.has(texId) || aliases.has(texId)) continue;
      if (!PIPELINE_COLOR_INPUTS.some((name) => texId === `${pass.nodeId}_${name}`)) continue;
      const upstream = findUpstreamChainTexture(passes, i, pass.nodeId);
      if (upstream) aliases.set(texId, upstream);
    }
  }
  return aliases;
}
function analyzeLiveness(passes) {
  const lifetime = /* @__PURE__ */ new Map();
  const aliases = buildInputAliases(passes);
  const touch = (texId, index) => {
    if (!texId) return;
    if (texId.startsWith("global_")) return;
    if (!lifetime.has(texId)) {
      lifetime.set(texId, { start: index, end: index });
    } else {
      const l = lifetime.get(texId);
      l.start = Math.min(l.start, index);
      l.end = Math.max(l.end, index);
    }
  };
  passes.forEach((pass, index) => {
    if (pass.inputs) {
      Object.values(pass.inputs).forEach((tex) => touch(aliases.get(tex) ?? tex, index));
    }
    if (pass.outputs) {
      Object.values(pass.outputs).forEach((tex) => touch(tex, index));
    }
  });
  return lifetime;
}
function allocateResources(passes) {
  const lifetime = analyzeLiveness(passes);
  const aliases = buildInputAliases(passes);
  const allocations = /* @__PURE__ */ new Map();
  const freeList = [];
  let physicalCount = 0;
  for (let i = 0; i < passes.length; i++) {
    const pass = passes[i];
    if (pass.outputs) {
      Object.values(pass.outputs).forEach((texId) => {
        if (texId.startsWith("global_")) return;
        if (allocations.has(texId)) return;
        const freeIdx = freeList.findIndex((item) => item.availableAfter < i);
        if (freeIdx !== -1) {
          const item = freeList.splice(freeIdx, 1)[0];
          allocations.set(texId, item.id);
        } else {
          const id = `phys_${physicalCount++}`;
          allocations.set(texId, id);
        }
      });
    }
    if (pass.inputs) {
      new Set(Object.values(pass.inputs).map((inputId) => aliases.get(inputId) ?? inputId)).forEach((texId) => {
        if (texId.startsWith("global_")) return;
        const l = lifetime.get(texId);
        if (l && l.end === i) {
          const physId = allocations.get(texId);
          if (physId) {
            freeList.push({ id: physId, availableAfter: i });
          }
        }
      });
    }
  }
  return allocations;
}

// shaders/src/runtime/backend.js
var Backend = class {
  constructor(context) {
    this.context = context;
    this.textures = /* @__PURE__ */ new Map();
    this.programs = /* @__PURE__ */ new Map();
    this.uniformBuffers = /* @__PURE__ */ new Map();
    this.capabilities = {
      isMobile: false,
      floatBlend: true,
      floatLinear: true,
      colorBufferFloat: true,
      maxDrawBuffers: 8,
      maxTextureSize: 4096,
      maxColorBytesPerSample: 64,
      maxStateSize: 2048
      // Default max particle state texture size
    };
  }
  /**
   * Initialize the backend
   * @returns {Promise<void>}
   */
  async init() {
    throw new Error("Backend.init() must be implemented");
  }
  /**
   * Create a texture with the specified parameters
   * @param {string} id - Physical texture ID
   * @param {object} spec - { width, height, format, usage }
   * @returns {object} Texture handle
   */
  createTexture(id, spec) {
    throw new Error("Backend.createTexture() must be implemented");
  }
  /**
   * Create a 3D texture for volumetric data
   * @param {string} id - Physical texture ID
   * @param {object} spec - { width, height, depth, format, usage }
   * @returns {object} Texture handle
   */
  createTexture3D(id, spec) {
    throw new Error("Backend.createTexture3D() must be implemented");
  }
  /**
   * Destroy a texture
   * @param {string} id - Physical texture ID
   */
  destroyTexture(id) {
    throw new Error("Backend.destroyTexture() must be implemented");
  }
  /**
   * Compile a shader program
   * @param {string} id - Program ID
   * @param {object} spec - { source, type, defines }
   * @returns {Promise<object>} Compiled program/pipeline
   */
  async compileProgram(id, spec) {
    throw new Error("Backend.compileProgram() must be implemented");
  }
  /**
   * Execute a render pass
   * @param {object} pass - Pass specification
   * @param {object} state - Current frame state
   */
  executePass(pass, state) {
    throw new Error("Backend.executePass() must be implemented");
  }
  /**
   * Begin a frame
   * @param {object} state - Frame state
   */
  beginFrame(state) {
    throw new Error("Backend.beginFrame() must be implemented");
  }
  /**
   * End a frame
   */
  endFrame() {
    throw new Error("Backend.endFrame() must be implemented");
  }
  /**
   * Copy one texture to another (blit operation)
   * Used for surface copy operations.
   * @param {string} srcId - Source texture ID
   * @param {string} dstId - Destination texture ID
   */
  copyTexture(srcId, dstId) {
    throw new Error("Backend.copyTexture() must be implemented");
  }
  /**
   * Clear a texture to transparent black.
   * Used to clear surfaces when chains are deleted.
   * @param {string} id - Texture ID
   */
  clearTexture(id) {
  }
  /**
   * Create a frame export queue when supported by a concrete backend.
   * @param {object} options
   * @returns {object|null}
   */
  createFrameExportQueue(options) {
    return null;
  }
  /**
   * Get backend name
   * @returns {string}
   */
  getName() {
    throw new Error("Backend.getName() must be implemented");
  }
  /**
   * Check if backend is available
   * @returns {boolean}
   */
  static isAvailable() {
    throw new Error("Backend.isAvailable() must be implemented");
  }
  /**
   * Destroy backend resources
   * @param {object} options
   */
  destroy(options = {}) {
  }
  async waitForIdle() {
  }
};

// shaders/src/runtime/frame-export.js
function validateAdapter(adapter) {
  if (!adapter || typeof adapter.createSlot !== "function" || typeof adapter.begin !== "function" || typeof adapter.poll !== "function" || typeof adapter.read !== "function" || typeof adapter.destroySlot !== "function") {
    throw new TypeError("Frame export adapter must implement createSlot, begin, poll, read, and destroySlot");
  }
}
var FrameExportQueue = class {
  constructor(adapter, { slots = 3, onError } = {}) {
    validateAdapter(adapter);
    if (!Number.isInteger(slots) || slots < 2 || slots > 8) {
      throw new RangeError("Frame export slots must be an integer from 2 through 8");
    }
    this.adapter = adapter;
    this._onError = onError;
    this._slots = new Array(slots);
    for (let i = 0; i < slots; i++) {
      this._slots[i] = {
        adapterSlot: null,
        created: false,
        pending: false,
        textureId: null,
        timestamp: void 0,
        onFrame: null,
        context: void 0
      };
    }
    this._configured = false;
    this._closed = false;
    this.stats = { accepted: 0, dropped: 0, completed: 0, failed: 0 };
  }
  get available() {
    if (!this._configured || this._closed) return false;
    for (let i = 0; i < this._slots.length; i++) {
      if (!this._slots[i].pending) return true;
    }
    return false;
  }
  configure(descriptor) {
    if (this._closed) return;
    const destroyError = this._destroySlots();
    this._configured = false;
    if (destroyError) throw destroyError;
    try {
      for (let i = 0; i < this._slots.length; i++) {
        const record = this._slots[i];
        record.adapterSlot = this.adapter.createSlot(i, descriptor);
        record.created = true;
      }
    } catch (error) {
      const cleanupError = this._destroySlots();
      if (cleanupError) this._report(cleanupError);
      throw error;
    }
    this._configured = true;
  }
  enqueue(textureId, timestamp, onFrame, context) {
    if (typeof onFrame !== "function") {
      throw new TypeError("Frame export callback must be a function");
    }
    if (!this._configured || this._closed) {
      this.stats.dropped++;
      return false;
    }
    let record = null;
    for (let i = 0; i < this._slots.length; i++) {
      if (!this._slots[i].pending) {
        record = this._slots[i];
        break;
      }
    }
    if (!record) {
      this.stats.dropped++;
      return false;
    }
    record.pending = true;
    record.textureId = textureId;
    record.timestamp = timestamp;
    record.onFrame = onFrame;
    record.context = context;
    try {
      this.adapter.begin(record.adapterSlot, textureId, timestamp);
    } catch (error) {
      this._release(record);
      this.stats.failed++;
      this._report(error);
      return false;
    }
    this.stats.accepted++;
    return true;
  }
  poll() {
    if (!this._configured || this._closed) return;
    for (let i = 0; i < this._slots.length; i++) {
      const record = this._slots[i];
      if (!record.pending) continue;
      let frame;
      let timestamp;
      let onFrame;
      let context;
      try {
        const ready = this.adapter.poll(record.adapterSlot);
        if (ready === false) continue;
        if (ready !== true) {
          throw new TypeError("Frame export adapter poll must return a boolean");
        }
        frame = this.adapter.read(record.adapterSlot);
        timestamp = record.timestamp;
        onFrame = record.onFrame;
        context = record.context;
      } catch (error) {
        this._release(record);
        this.stats.failed++;
        this._report(error);
        continue;
      }
      this._release(record);
      try {
        onFrame(frame, timestamp, context);
        this.stats.completed++;
      } catch (error) {
        this.stats.failed++;
        this._report(error);
      }
    }
  }
  close(options = {}) {
    if (this._closed) return;
    this._closed = true;
    this._configured = false;
    let destroyError;
    if (options.backendLost === true) {
      this._abandonSlots();
    } else {
      destroyError = this._destroySlots();
    }
    this.adapter = null;
    if (destroyError) throw destroyError;
  }
  _release(record) {
    record.pending = false;
    record.textureId = null;
    record.timestamp = void 0;
    record.onFrame = null;
    record.context = void 0;
  }
  _drop(record) {
    if (record.pending) this.stats.dropped++;
    this._release(record);
  }
  _destroySlots() {
    let firstError2;
    for (let i = 0; i < this._slots.length; i++) {
      const record = this._slots[i];
      if (!record.created) continue;
      const adapterSlot = record.adapterSlot;
      record.created = false;
      record.adapterSlot = null;
      this._drop(record);
      try {
        this.adapter.destroySlot(adapterSlot);
      } catch (error) {
        if (!firstError2) firstError2 = error;
      }
    }
    return firstError2;
  }
  _abandonSlots() {
    for (let i = 0; i < this._slots.length; i++) {
      const record = this._slots[i];
      record.created = false;
      record.adapterSlot = null;
      this._drop(record);
    }
  }
  _report(error) {
    if (typeof this._onError !== "function") return;
    try {
      this._onError(error);
    } catch {
    }
  }
};

// shaders/src/runtime/default-shaders.js
var DEFAULT_VERTEX_SHADER = `#version 300 es
precision highp float;
in vec2 a_position;
out vec2 v_texCoord;

void main() {
    v_texCoord = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
}
`;
var FULLSCREEN_TRIANGLE_POSITIONS = new Float32Array([
  -1,
  -1,
  3,
  -1,
  -1,
  3
]);
var FULLSCREEN_TRIANGLE_VERTEX_COUNT = 3;
var DEFAULT_VERTEX_SHADER_WGSL = `
struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) uv: vec2<f32>,
}

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    let positions = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>(3.0, -1.0),
        vec2<f32>(-1.0, 3.0)
    );
    let pos = positions[vertexIndex];

    var out: VertexOutput;
    out.position = vec4<f32>(pos, 0.0, 1.0);
    out.uv = pos * 0.5 + vec2<f32>(0.5, 0.5);
    return out;
}
`;
var DEFAULT_VERTEX_ENTRY_POINT = "vs_main";
var DEFAULT_FRAGMENT_ENTRY_POINT = "main";

// shaders/src/runtime/backends/webgl2-frame-export.js
var ALPHA_MODE = Object.freeze({
  straight: 0,
  opaque: 1,
  premultiplied: 2
});
var RESOLVE_FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D u_texture;
uniform int u_alphaMode;
out vec4 fragColor;

void main() {
    ivec2 sourceSize = textureSize(u_texture, 0);
    ivec2 sourceCoord = ivec2(
        int(gl_FragCoord.x),
        sourceSize.y - 1 - int(gl_FragCoord.y)
    );
    vec4 color = texelFetch(u_texture, sourceCoord, 0);
    if (u_alphaMode == 1) {
        color.a = 1.0;
    } else if (u_alphaMode == 2) {
        color.rgb *= color.a;
    }
    fragColor = color;
}
`;
function validateDescriptor(descriptor) {
  if (!descriptor || typeof descriptor !== "object") {
    throw new TypeError("Frame export descriptor must be an object");
  }
  if (!Number.isSafeInteger(descriptor.width) || descriptor.width <= 0) {
    throw new RangeError("Frame export width must be a positive integer");
  }
  if (!Number.isSafeInteger(descriptor.height) || descriptor.height <= 0) {
    throw new RangeError("Frame export height must be a positive integer");
  }
  if (descriptor.format !== "rgba8unorm") {
    throw new TypeError("WebGL2 frame export format must be 'rgba8unorm'");
  }
  if (descriptor.colorSpace !== "srgb" && descriptor.colorSpace !== "display-p3") {
    throw new TypeError("WebGL2 frame export colorSpace must be 'srgb' or 'display-p3'");
  }
  if (!Object.hasOwn(ALPHA_MODE, descriptor.alphaMode)) {
    throw new TypeError("WebGL2 frame export alphaMode must be 'opaque', 'straight', or 'premultiplied'");
  }
  if (!Number.isFinite(descriptor.fps) || descriptor.fps <= 0) {
    throw new RangeError("Frame export fps must be finite and positive");
  }
  const byteLength = descriptor.width * descriptor.height * 4;
  if (!Number.isSafeInteger(byteLength)) {
    throw new RangeError("Frame export dimensions are too large");
  }
  return byteLength;
}
function deleteIfPresent(gl, method, value) {
  if (value) gl[method](value);
}
var WebGL2FrameExportAdapter = class {
  constructor(backend) {
    if (!backend?.gl || !(backend.textures instanceof Map)) {
      throw new TypeError("WebGL2 frame export requires a backend with gl and textures");
    }
    this.backend = backend;
    this.gl = backend.gl;
    this._program = null;
    this._slotCount = 0;
  }
  createSlot(index, descriptor) {
    const byteLength = validateDescriptor(descriptor);
    const gl = this.gl;
    const slot = {
      index,
      width: descriptor.width,
      height: descriptor.height,
      alphaMode: ALPHA_MODE[descriptor.alphaMode],
      texture: null,
      framebuffer: null,
      pbo: null,
      fence: null,
      ready: false,
      destroyed: false,
      registered: false,
      data: new Uint8Array(byteLength),
      frame: null
    };
    slot.frame = {
      width: descriptor.width,
      height: descriptor.height,
      rowStride: descriptor.width * 4,
      data: slot.data
    };
    try {
      this._ensureProgram();
      slot.texture = gl.createTexture();
      if (!slot.texture) throw new Error("Failed to create WebGL2 frame export resolve texture");
      gl.bindTexture(gl.TEXTURE_2D, slot.texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        slot.width,
        slot.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      slot.framebuffer = gl.createFramebuffer();
      if (!slot.framebuffer) throw new Error("Failed to create WebGL2 frame export framebuffer");
      gl.bindFramebuffer(gl.FRAMEBUFFER, slot.framebuffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        slot.texture,
        0
      );
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        throw new Error("WebGL2 frame export framebuffer is incomplete");
      }
      slot.pbo = gl.createBuffer();
      if (!slot.pbo) throw new Error("Failed to create WebGL2 frame export pixel pack buffer");
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.pbo);
      gl.bufferData(gl.PIXEL_PACK_BUFFER, byteLength, gl.STREAM_READ);
      slot.registered = true;
      this._slotCount++;
      return slot;
    } catch (error) {
      this._destroyResources(slot);
      if (this._slotCount === 0) this._destroyProgram();
      throw error;
    } finally {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
    }
  }
  begin(slot, textureId) {
    this._assertUsableSlot(slot);
    if (slot.fence) throw new Error("WebGL2 frame export slot is already pending");
    const source = this.backend.textures.get(textureId);
    if (!source?.handle) {
      throw new Error(`WebGL2 frame export texture ${String(textureId)} not found`);
    }
    if (source.width !== slot.width || source.height !== slot.height) {
      throw new Error(
        `WebGL2 frame export source extent ${String(source.width)}x${String(source.height)} does not match configured extent ${slot.width}x${slot.height}`
      );
    }
    if (!this.backend.fullscreenVAO) {
      throw new Error("WebGL2 frame export fullscreen geometry is unavailable");
    }
    const gl = this.gl;
    slot.ready = false;
    try {
      gl.bindFramebuffer(gl.FRAMEBUFFER, slot.framebuffer);
      gl.viewport(0, 0, slot.width, slot.height);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this._program.handle);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, source.handle);
      gl.uniform1i(this._program.textureLocation, 0);
      gl.uniform1i(this._program.alphaModeLocation, slot.alphaMode);
      gl.bindVertexArray(this.backend.fullscreenVAO);
      gl.drawArrays(gl.TRIANGLES, 0, FULLSCREEN_TRIANGLE_VERTEX_COUNT);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.pbo);
      gl.readPixels(0, 0, slot.width, slot.height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      slot.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!slot.fence) throw new Error("Failed to create WebGL2 frame export fence");
      gl.flush();
      this._resetState();
    } catch (error) {
      this._deleteFence(slot);
      try {
        this._resetState();
      } catch {
      }
      throw error;
    }
  }
  poll(slot) {
    this._assertUsableSlot(slot);
    if (!slot.fence) throw new Error("WebGL2 frame export slot has no pending fence");
    if (slot.ready) return true;
    const gl = this.gl;
    let status;
    try {
      status = gl.clientWaitSync(slot.fence, 0, 0);
    } catch (error) {
      this._deleteFence(slot);
      throw error;
    }
    if (status === gl.TIMEOUT_EXPIRED) return false;
    if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
      slot.ready = true;
      return true;
    }
    this._deleteFence(slot);
    if (status === gl.WAIT_FAILED) {
      throw new Error("WebGL2 frame export fence wait failed");
    }
    throw new Error(`Unexpected WebGL2 frame export fence status: ${String(status)}`);
  }
  read(slot) {
    this._assertUsableSlot(slot);
    if (!slot.fence || !slot.ready) {
      throw new Error("WebGL2 frame export slot is not ready after a signaled poll");
    }
    const gl = this.gl;
    try {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, slot.pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, slot.data);
      return slot.frame;
    } finally {
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      this._deleteFence(slot);
    }
  }
  destroySlot(slot) {
    if (!slot || slot.destroyed) return;
    slot.destroyed = true;
    this._destroyResources(slot);
    if (slot.registered) {
      slot.registered = false;
      this._slotCount--;
    }
    if (this._slotCount === 0) this._destroyProgram();
  }
  _assertUsableSlot(slot) {
    if (!slot || slot.destroyed || !slot.registered) {
      throw new Error("WebGL2 frame export slot is not usable");
    }
  }
  _compileShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Failed to create WebGL2 frame export shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "unknown compile error";
      gl.deleteShader(shader);
      throw new Error(`Failed to compile WebGL2 frame export shader: ${message}`);
    }
    return shader;
  }
  _ensureProgram() {
    if (this._program) return;
    const gl = this.gl;
    let vertexShader = null;
    let fragmentShader = null;
    let handle = null;
    try {
      vertexShader = this._compileShader(gl.VERTEX_SHADER, DEFAULT_VERTEX_SHADER);
      fragmentShader = this._compileShader(gl.FRAGMENT_SHADER, RESOLVE_FRAGMENT_SHADER);
      handle = gl.createProgram();
      if (!handle) throw new Error("Failed to create WebGL2 frame export program");
      gl.attachShader(handle, vertexShader);
      gl.attachShader(handle, fragmentShader);
      gl.bindAttribLocation(handle, 0, "a_position");
      gl.linkProgram(handle);
      if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
        const message = gl.getProgramInfoLog(handle) || "unknown link error";
        throw new Error(`Failed to link WebGL2 frame export program: ${message}`);
      }
      this._program = {
        handle,
        textureLocation: gl.getUniformLocation(handle, "u_texture"),
        alphaModeLocation: gl.getUniformLocation(handle, "u_alphaMode")
      };
    } catch (error) {
      deleteIfPresent(gl, "deleteProgram", handle);
      throw error;
    } finally {
      deleteIfPresent(gl, "deleteShader", vertexShader);
      deleteIfPresent(gl, "deleteShader", fragmentShader);
    }
  }
  _resetState() {
    const gl = this.gl;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.useProgram(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  _deleteFence(slot) {
    if (slot.fence) {
      this.gl.deleteSync(slot.fence);
      slot.fence = null;
    }
    slot.ready = false;
  }
  _destroyResources(slot) {
    this._deleteFence(slot);
    deleteIfPresent(this.gl, "deleteBuffer", slot.pbo);
    deleteIfPresent(this.gl, "deleteFramebuffer", slot.framebuffer);
    deleteIfPresent(this.gl, "deleteTexture", slot.texture);
    slot.pbo = null;
    slot.framebuffer = null;
    slot.texture = null;
  }
  _destroyProgram() {
    if (!this._program) return;
    this.gl.deleteProgram(this._program.handle);
    this._program = null;
  }
};

// shaders/src/runtime/backends/diagnostics.js
var DIAGNOSTIC_CODES = Object.freeze({
  COMPILE: "ERR_SHADER_COMPILE",
  LINK: "ERR_SHADER_LINK",
  MISSING_SOURCE: "ERR_SHADER_MISSING",
  NO_SOURCE: "ERR_NO_WGSL_SOURCE",
  UNIFORM_BLOCK: "ERR_UNIFORM_BLOCK_TOO_LARGE",
  UNKNOWN_FORMAT_FALLBACK: "ERR_UNKNOWN_FORMAT_FALLBACK",
  DIMENSION_FALLBACK: "ERR_DIMENSION_FALLBACK",
  MISSING_RENDER_TARGET: "ERR_MISSING_RENDER_TARGET",
  GL_ERROR: "ERR_GL_ERROR",
  DEVICE_VALIDATION: "ERR_DEVICE_VALIDATION"
});
var DiagnosticCollector = class {
  constructor(cap = 64) {
    this.cap = cap;
    this.records = [];
  }
  add(record) {
    this.records.push(record);
    if (this.records.length > this.cap) this.records.shift();
    return record;
  }
  clear() {
    this.records.length = 0;
  }
};
var ShaderDiagnostic = class extends Error {
  /**
   * @param {Object} spec
   * @param {string} spec.code legacy machine code (see DIAGNOSTIC_CODES)
   * @param {string} spec.backend 'webgl2' | 'webgpu'
   * @param {string} spec.stage 'compile' | 'link' | 'missing-source' | 'bind'
   * @param {string} [spec.detail] raw browser/compiler string
   * @param {DiagnosticMessage[]} [spec.messages] parsed compiler messages
   * @param {string} [spec.program] program/pass id
   * @param {string} [spec.source] offending shader source
   * @param {number} [spec.bindingIndex] parsed problem binding index
   */
  constructor(spec) {
    const detail = spec.detail !== void 0 && spec.detail !== null ? String(spec.detail) : "";
    super(detail);
    this.name = "ShaderDiagnostic";
    if (spec.code !== void 0) this.code = spec.code;
    this.backend = spec.backend;
    this.stage = spec.stage;
    this.detail = detail;
    this.messages = spec.messages || [];
    if (spec.program !== void 0) this.program = spec.program;
    if (spec.source !== void 0) this.source = spec.source;
    if (spec.bindingIndex !== void 0) this.bindingIndex = spec.bindingIndex;
  }
};
function parseGLSLInfoLog(log) {
  if (typeof log !== "string" || log.length === 0) return [];
  const messages = [];
  for (const line of log.split("\n")) {
    if (line.length === 0) continue;
    const match = /^(ERROR|WARNING):\s*\d+:(\d+):\s*(.*)$/.exec(line);
    if (match) {
      messages.push({
        severity: match[1].toLowerCase(),
        line: parseInt(match[2], 10),
        column: void 0,
        message: match[3]
      });
    } else {
      messages.push({
        severity: "info",
        line: void 0,
        column: void 0,
        message: line
      });
    }
  }
  return messages;
}
function parseWebGPUCompilationMessages(entries) {
  if (!Array.isArray(entries)) return [];
  return entries.map((entry) => ({
    severity: entry.type,
    line: typeof entry.lineNum === "number" ? entry.lineNum : void 0,
    column: typeof entry.linePos === "number" ? entry.linePos : void 0,
    message: entry.message
  }));
}
function parseDiagnosticText(text) {
  const parsed = { stage: void 0, bindingIndex: void 0, messages: [] };
  if (typeof text !== "string" || text.length === 0) return parsed;
  const bindingMatch = /binding index (\d+) not present/.exec(text);
  if (bindingMatch) {
    parsed.stage = "bind";
    parsed.bindingIndex = parseInt(bindingMatch[1], 10);
  }
  parsed.messages = parseGLSLInfoLog(text);
  return parsed;
}
function toDiagnostic(err, context) {
  if (err instanceof ShaderDiagnostic) return err;
  const detail = err && typeof err === "object" && typeof err.message === "string" ? err.message : String(err);
  const parsed = parseDiagnosticText(detail);
  return new ShaderDiagnostic({
    code: void 0,
    backend: context.backend,
    stage: context.stage,
    detail,
    messages: parsed.messages,
    program: context.program,
    bindingIndex: parsed.bindingIndex
  });
}

// shaders/src/runtime/backends/webgl2.js
var GL_ERROR_CHECK_FRAMES = 3;
function mipLevelCount(width, height) {
  const maxDim = Math.max(1, Math.floor(width), Math.floor(height));
  return Math.max(1, Math.floor(Math.log2(maxDim)) + 1);
}
function mipLevelSize(dim, level) {
  return Math.max(1, Math.floor(dim / Math.pow(2, level)));
}
var WebGL2Backend = class _WebGL2Backend extends Backend {
  constructor(context, canvas) {
    super(context);
    this.gl = context;
    this.canvas = canvas || context.canvas || null;
    this.isContextLost = false;
    this.fbos = /* @__PURE__ */ new Map();
    this.depthBuffers = /* @__PURE__ */ new Map();
    this.fullscreenVAO = null;
    this.presentProgram = null;
    this.maxTextureUnits = 16;
    this.glErrorCheckFrames = 0;
    this._glCheckThisFrame = false;
    this.diagnostics = new DiagnosticCollector();
    this._warnedFormatFallbacks = /* @__PURE__ */ new Set();
    this._vec2Buf = new Float32Array(2);
    this._vec3Buf = new Float32Array(3);
    this._vec4Buf = new Float32Array(4);
    this._mergedUniforms = {};
    this._mergedUniformKeys = [];
    this._packedUniformBuffer = new ArrayBuffer(512);
    this._packedUniformView = new DataView(this._packedUniformBuffer);
    this._packedUniformBytes = new Uint8Array(this._packedUniformBuffer);
  }
  createFrameExportQueue(options = {}) {
    return new FrameExportQueue(new WebGL2FrameExportAdapter(this), options);
  }
  /**
   * Detect if running on a mobile device.
   * Uses user agent and touch capability as heuristics.
   * @returns {boolean}
   */
  static detectMobile() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return true;
    }
    if (typeof window !== "undefined" && "ontouchstart" in window) {
      return window.screen.width <= 1024;
    }
    return false;
  }
  /**
   * Parse a texture ID to extract the global surface name.
   * Supports both "global_name" and "globalName" patterns.
   * Returns null if not a global, otherwise returns the surface name.
   */
  parseGlobalName(texId) {
    if (typeof texId !== "string") return null;
    if (texId.startsWith("global_")) {
      return texId.replace("global_", "");
    }
    if (texId.startsWith("global") && texId.length > 6) {
      const suffix = texId.slice(6);
      if (/^[A-Z0-9]/.test(suffix)) {
        return suffix.charAt(0).toLowerCase() + suffix.slice(1);
      }
    }
    return null;
  }
  async init() {
    const gl = this.gl;
    const isMobile = _WebGL2Backend.detectMobile();
    const colorBufferFloat = !!gl.getExtension("EXT_color_buffer_float");
    const floatLinear = !!gl.getExtension("OES_texture_float_linear");
    const floatBlend = !!gl.getExtension("EXT_float_blend");
    if (!colorBufferFloat) {
      console.warn("[WebGL2] EXT_color_buffer_float not supported - float texture rendering may fail");
    }
    if (!floatLinear) {
      console.warn("[WebGL2] OES_texture_float_linear not supported - use texelFetch for float textures");
    }
    if (!floatBlend) {
      console.warn("[WebGL2] EXT_float_blend not supported - blending on float textures may fail");
    }
    this.maxTextureUnits = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS);
    const maxDrawBuffers = gl.getParameter(gl.MAX_DRAW_BUFFERS);
    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const maxColorBytesPerSample = colorBufferFloat ? this.probeColorBytesPerSample() : void 0;
    this.capabilities = {
      isMobile,
      floatBlend,
      floatLinear,
      colorBufferFloat,
      maxDrawBuffers,
      maxTextureSize,
      maxColorBytesPerSample,
      // Cap particle state texture size on mobile to prevent OOM
      // 512x512 = 262k particles, uses ~48MB for state textures
      maxStateSize: isMobile ? 512 : 2048
    };
    this.fullscreenVBO = null;
    this._retainedPrograms = null;
    this.fullscreenVAO = this.createFullscreenVAO();
    this.emptyVAO = gl.createVertexArray();
    this.presentProgram = this.createPresentProgram();
    this.defaultTexture = this.createDefaultTexture();
    return Promise.resolve();
  }
  /**
   * Empirically measure the color-attachment byte budget by binding tiny
   * MRT framebuffers from the largest known budget down and returning the
   * first combination the driver reports complete. Returns 16 when even
   * the 32-byte combination is unsupported.
   * @returns {number} Usable color-attachment bytes per sample
   */
  probeColorBytesPerSample() {
    const gl = this.gl;
    const combos = [
      [64, ["rgba32f", "rgba32f", "rgba32f", "rgba32f"]],
      [48, ["rgba32f", "rgba32f", "rgba32f"]],
      [40, ["rgba32f", "rgba32f", "rgba16f"]],
      [32, ["rgba32f", "rgba16f", "rgba16f"]]
    ];
    const maxDrawBuffers = gl.getParameter(gl.MAX_DRAW_BUFFERS);
    let budget = 16;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    for (const [bytes, formats] of combos) {
      if (formats.length > maxDrawBuffers) continue;
      const textures = [];
      const buffers = [];
      for (let i = 0; i < formats.length; i++) {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        const glFormat = this.resolveFormat(formats[i]);
        gl.texImage2D(gl.TEXTURE_2D, 0, glFormat.internalFormat, 2, 2, 0, glFormat.format, glFormat.type, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
        textures.push(texture);
        buffers.push(gl.COLOR_ATTACHMENT0 + i);
      }
      gl.drawBuffers(buffers);
      const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      for (let i = 0; i < formats.length; i++) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, null, 0);
      }
      for (const texture of textures) gl.deleteTexture(texture);
      if (complete) {
        budget = bytes;
        break;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    while (gl.getError() !== gl.NO_ERROR) {
    }
    return budget;
  }
  createDefaultTexture() {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  }
  createPresentProgram() {
    const gl = this.gl;
    const vs = DEFAULT_VERTEX_SHADER;
    const fs = `#version 300 es
        precision highp float;
        in vec2 v_texCoord;
        uniform sampler2D u_texture;
        out vec4 fragColor;
        void main() {
            fragColor = texture(u_texture, v_texCoord);
        }`;
    let vertShader = null;
    let fragShader = null;
    let program = null;
    try {
      vertShader = this.compileShader(gl.VERTEX_SHADER, vs);
      fragShader = this.compileShader(gl.FRAGMENT_SHADER, fs);
      program = gl.createProgram();
      gl.attachShader(program, vertShader);
      gl.attachShader(program, fragShader);
      gl.bindAttribLocation(program, 0, "a_position");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("Failed to link present program");
        gl.deleteProgram(program);
        program = null;
        gl.deleteShader(vertShader);
        vertShader = null;
        gl.deleteShader(fragShader);
        fragShader = null;
        return null;
      }
      gl.deleteShader(vertShader);
      vertShader = null;
      gl.deleteShader(fragShader);
      fragShader = null;
      const linked = program;
      program = null;
      return {
        handle: linked,
        uniforms: {
          texture: gl.getUniformLocation(linked, "u_texture")
        }
      };
    } catch (error) {
      if (fragShader) gl.deleteShader(fragShader);
      if (vertShader) gl.deleteShader(vertShader);
      if (program) gl.deleteProgram(program);
      throw error;
    }
  }
  createFullscreenVAO() {
    const gl = this.gl;
    const positions = FULLSCREEN_TRIANGLE_POSITIONS;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    if (this.fullscreenVBO) {
      gl.deleteBuffer(this.fullscreenVBO);
    }
    this.fullscreenVBO = buffer;
    return vao;
  }
  createTexture(id, spec) {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const glFormat = this.resolveFormat(spec.format);
    const mipLevels = spec.mipmaps ? mipLevelCount(spec.width, spec.height) : 1;
    if (mipLevels > 1) {
      for (let level = 0; level < mipLevels; level++) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          level,
          glFormat.internalFormat,
          mipLevelSize(spec.width, level),
          mipLevelSize(spec.height, level),
          0,
          glFormat.format,
          glFormat.type,
          null
        );
      }
    } else {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        glFormat.internalFormat,
        spec.width,
        spec.height,
        0,
        glFormat.format,
        glFormat.type,
        null
      );
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mipLevels > 1) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.textures.set(id, {
      handle: texture,
      width: spec.width,
      height: spec.height,
      format: spec.format,
      glFormat,
      mipmaps: mipLevels > 1,
      mipLevels,
      persistent: !!spec.persistent
    });
    if (spec.usage && spec.usage.includes("render")) {
      this.createFBO(id, texture);
    }
    this.glErrorCheckFrames = GL_ERROR_CHECK_FRAMES;
    this._glCheckThisFrame = true;
    return texture;
  }
  createFBO(id, texture) {
    const gl = this.gl;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    );
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      console.error(`FBO incomplete for texture ${id}: ${status}`);
    }
    const tex = this.textures.get(id);
    if (tex) {
      gl.viewport(0, 0, tex.width, tex.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fbos.set(id, fbo);
  }
  /**
   * Ensure a depth buffer is attached to an FBO for 3D rendering.
   * Creates and caches depth renderbuffers as needed.
   * @param {WebGLFramebuffer} fbo - The framebuffer to attach depth to
   * @param {number} width - Viewport width
   * @param {number} height - Viewport height
   */
  ensureDepthBuffer(fbo, width, height) {
    const gl = this.gl;
    if (this.depthBuffers.has(fbo)) {
      const existing = this.depthBuffers.get(fbo);
      if (existing.width !== width || existing.height !== height) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, existing.buffer);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
        gl.bindRenderbuffer(gl.RENDERBUFFER, null);
        existing.width = width;
        existing.height = height;
      }
      return;
    }
    const previousFramebuffer = gl.getParameter(gl.FRAMEBUFFER_BINDING);
    const depthBuffer = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuffer);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuffer);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      console.warn(`[ensureDepthBuffer] FBO incomplete after adding depth: ${status}`);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, previousFramebuffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    this.depthBuffers.set(fbo, { buffer: depthBuffer, width, height });
  }
  /**
   * Create or retrieve an MRT FBO for multiple render targets
   * @param {string} id - Unique identifier for this MRT configuration
   * @param {Array<WebGLTexture>} textures - Array of texture handles to attach
   * @returns {WebGLFramebuffer}
   */
  createMRTFBO(id, textures) {
    const gl = this.gl;
    if (this.fbos.has(id)) {
      return this.fbos.get(id);
    }
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const drawBuffers = [];
    for (let i = 0; i < textures.length; i++) {
      const attachment = gl.COLOR_ATTACHMENT0 + i;
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        attachment,
        gl.TEXTURE_2D,
        textures[i],
        0
      );
      drawBuffers.push(attachment);
    }
    gl.drawBuffers(drawBuffers);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      console.error(`MRT FBO incomplete for ${id}: ${status}`);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.fbos.set(id, fbo);
    return fbo;
  }
  /**
   * Create a 3D texture for volume data.
   * Note: WebGL2 supports sampling from 3D textures but cannot render to them directly.
   * 3D textures are used for volumetric caching and lookup.
   */
  createTexture3D(id, spec) {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_3D, texture);
    const glFormat = this.resolveFormat(spec.format);
    gl.texImage3D(
      gl.TEXTURE_3D,
      0,
      glFormat.internalFormat,
      spec.width,
      spec.height,
      spec.depth,
      0,
      glFormat.format,
      glFormat.type,
      null
    );
    const filterMode = spec.filter === "nearest" ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, filterMode);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, filterMode);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_3D, null);
    this.textures.set(id, {
      handle: texture,
      width: spec.width,
      height: spec.height,
      depth: spec.depth,
      format: spec.format,
      glFormat,
      is3D: true,
      filter: spec.filter || "linear"
    });
    return texture;
  }
  /**
   * Allocate a cube-map texture (6 faces, all same size).
   * @param {string} id - Texture identifier
   * @param {{ size: number }} options - Cube face edge length in pixels
   */
  createCubeTexture(id, { size }) {
    const gl = this.gl;
    const handle = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, handle);
    for (let f = 0; f < 6; f++) {
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.set(id, { handle, width: size, height: size, cube: true });
    return this.textures.get(id);
  }
  /**
   * Upload RGBA8 pixel data to one face of a cube-map texture.
   * @param {string} id - Texture identifier (must have been created with createCubeTexture)
   * @param {number} face - Face index 0..5 (added to TEXTURE_CUBE_MAP_POSITIVE_X)
   * @param {{ width: number, height: number, data: Uint8Array }} faceData
   */
  uploadCubeFace(id, face, { width, height, data }) {
    const gl = this.gl;
    const tex = this.textures.get(id);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex.handle);
    gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }
  /**
   * Update a texture from an external source (video, image, canvas).
   * This is used for media input effects that need to display camera/video content.
   * @param {string} id - Texture ID
   * @param {HTMLVideoElement|HTMLImageElement|HTMLCanvasElement|ImageBitmap|VideoFrame} source - Borrowed media source
   * @param {object} [options] - Update options
   * @param {boolean} [options.flipY=true] - Whether to flip the Y axis
   * @returns {{width: number, height: number}} Submitted display dimensions; zero for an unusable source.
   * VideoFrame crop, rotation, color and alpha follow TexImageSource semantics.
   * Frames requiring display-size scaling are rejected: native WebGL uploads
   * visible pixels without that scaling. Submission is synchronous; callers retain ownership and may
   * close their frame after this method returns, before GPU work completes.
   */
  updateTextureFromSource(id, source, options = {}) {
    const gl = this.gl;
    if (!gl) return { width: 0, height: 0 };
    let tex = this.textures.get(id);
    const flipY = options.flipY !== false;
    let width, height;
    if (typeof VideoFrame === "function" && source instanceof VideoFrame) {
      width = source.displayWidth;
      height = source.displayHeight;
      const rect = source.visibleRect;
      const rotated = source.rotation === 90 || source.rotation === 270;
      if (!rect || width !== (rotated ? rect.height : rect.width) || height !== (rotated ? rect.width : rect.height)) {
        return { width: 0, height: 0 };
      }
    } else if (source instanceof HTMLVideoElement) {
      width = source.videoWidth;
      height = source.videoHeight;
    } else if (source instanceof HTMLImageElement) {
      width = source.naturalWidth || source.width;
      height = source.naturalHeight || source.height;
    } else if (source instanceof HTMLCanvasElement || source instanceof ImageBitmap) {
      width = source.width;
      height = source.height;
    } else {
      console.warn(`[updateTextureFromSource] Unknown source type for ${id}`);
      return { width: 0, height: 0 };
    }
    if (width === 0 || height === 0) {
      return { width: 0, height: 0 };
    }
    if (!tex || tex.width !== width || tex.height !== height) {
      if (tex) {
        gl.deleteTexture(tex.handle);
      }
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      tex = {
        handle: texture,
        width,
        height,
        format: "rgba8",
        glFormat: this.resolveFormat("rgba8"),
        isExternal: true
      };
      this.textures.set(id, tex);
    }
    gl.bindTexture(gl.TEXTURE_2D, tex.handle);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      source
    );
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { width, height };
  }
  /**
   * Upload mesh data (positions/normals/uvs) to a mesh surface's textures.
   * Used by meshLoader effect when loading OBJ files.
   * @param {string} meshId - Mesh surface ID (e.g., "mesh0")
   * @param {Float32Array} positionData - RGBA32F position data (xyz, w=valid flag)
   * @param {Float32Array} normalData - RGBA32F normal data (xyz, w=0)
   * @param {Float32Array} uvData - RGBA16F UV data (uv, zw=0)
   * @param {number} width - Texture width
   * @param {number} height - Texture height
   * @param {number} vertexCount - Number of valid vertices
   * @returns {{ success: boolean, vertexCount: number }}
   */
  _uploadMeshTexture(texId, data, width, height, internalFormat, formatName) {
    const gl = this.gl;
    let tex = this.textures.get(texId);
    if (!tex || tex.width !== width || tex.height !== height) {
      if (tex) gl.deleteTexture(tex.handle);
      const handle = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, gl.RGBA, gl.FLOAT, data);
      this.textures.set(texId, {
        handle,
        width,
        height,
        format: formatName,
        glFormat: { internal: internalFormat, format: gl.RGBA, type: gl.FLOAT }
      });
    } else {
      gl.bindTexture(gl.TEXTURE_2D, tex.handle);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, data);
    }
  }
  /**
   * Upload a CPU-side Float32Array as a 2D RGBA32F texture.
   * Creates the texture on first call, updates via texSubImage2D on subsequent calls.
   * @param {string} id - Texture identifier
   * @param {Float32Array} data - RGBA float data (width * height * 4 elements)
   * @param {number} width - Texture width
   * @param {number} height - Texture height
   */
  uploadDataTexture(id, data, width, height) {
    const gl = this.gl;
    let tex = this.textures.get(id);
    if (!tex || tex.width !== width || tex.height !== height) {
      if (tex) gl.deleteTexture(tex.handle);
      const handle = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, handle);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, data);
      this.textures.set(id, {
        handle,
        width,
        height,
        format: "rgba32f",
        glFormat: { internal: gl.RGBA32F, format: gl.RGBA, type: gl.FLOAT }
      });
    } else {
      gl.bindTexture(gl.TEXTURE_2D, tex.handle);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, data);
    }
  }
  uploadMeshData(meshId, positionData, normalData, uvData, width, height, vertexCount) {
    const gl = this.gl;
    const posId = `global_${meshId}_positions`;
    const normId = `global_${meshId}_normals`;
    const uvId = `global_${meshId}_uvs`;
    this._uploadMeshTexture(posId, positionData, width, height, gl.RGBA32F, "rgba32f");
    this._uploadMeshTexture(normId, normalData, width, height, gl.RGBA32F, "rgba32f");
    this._uploadMeshTexture(uvId, uvData, width, height, gl.RGBA16F, "rgba16f");
    gl.bindTexture(gl.TEXTURE_2D, null);
    return { success: true, vertexCount };
  }
  /**
   * Read pixels from a texture for testing/parity diffing. Mirrors
   * WebGPUBackend.readPixels(): returns top-down RGBA8 (0-255) regardless of the
   * texture's internal format. gl.readPixels is bottom-up, so the rows are flipped
   * to top-down to match the WebGPU backend's readback orientation.
   * @param {string} textureId
   * @returns {{width:number, height:number, data:Uint8Array}}
   */
  readPixels(textureId) {
    const gl = this.gl;
    const tex = this.textures.get(textureId);
    if (!tex) throw new Error(`Texture ${textureId} not found`);
    const { handle, width, height, glFormat } = tex;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, handle, 0);
    const out = new Uint8Array(width * height * 4);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      const isFloat = glFormat && (glFormat.type === gl.HALF_FLOAT || glFormat.type === gl.FLOAT);
      if (glFormat?.format === gl.RED) {
        const pixels = width * height;
        const buf = isFloat ? new Float32Array(pixels) : new Uint8Array(pixels);
        gl.readPixels(0, 0, width, height, gl.RED, isFloat ? gl.FLOAT : gl.UNSIGNED_BYTE, buf);
        for (let i = 0; i < pixels; i++) {
          const v = isFloat ? Math.max(0, Math.min(255, Math.round(buf[i] * 255))) : buf[i];
          out[i * 4] = v;
          out[i * 4 + 1] = v;
          out[i * 4 + 2] = v;
          out[i * 4 + 3] = 255;
        }
      } else if (isFloat) {
        const buf = new Float32Array(width * height * 4);
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, buf);
        for (let i = 0; i < out.length; i++) {
          out[i] = Math.max(0, Math.min(255, Math.round(buf[i] * 255)));
        }
      } else {
        gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    const flipped = new Uint8Array(width * height * 4);
    const rowBytes = width * 4;
    for (let y = 0; y < height; y++) {
      flipped.set(out.subarray((height - 1 - y) * rowBytes, (height - y) * rowBytes), y * rowBytes);
    }
    return { width, height, data: flipped };
  }
  destroyTexture(id) {
    const gl = this.gl;
    const tex = this.textures.get(id);
    if (tex) {
      gl.deleteTexture(tex.handle);
      this.textures.delete(id);
    }
    const fbo = this.fbos.get(id);
    if (fbo) {
      this.releaseDepthBuffer(fbo);
      gl.deleteFramebuffer(fbo);
      this.fbos.delete(id);
    }
    const mrtToDelete = [];
    for (const fboId of this.fbos.keys()) {
      if (fboId.startsWith("mrt_") && fboId.includes(id)) {
        mrtToDelete.push(fboId);
      }
    }
    for (const mrtId of mrtToDelete) {
      const mrtFbo = this.fbos.get(mrtId);
      this.releaseDepthBuffer(mrtFbo);
      gl.deleteFramebuffer(mrtFbo);
      this.fbos.delete(mrtId);
    }
  }
  /**
   * Clear a texture to transparent black.
   * Used to clear surfaces when chains are deleted.
   * @param {string} id - Texture ID
   */
  clearTexture(id) {
    const gl = this.gl;
    const tex = this.textures.get(id);
    if (!tex) {
      return;
    }
    let fbo = this.fbos.get(id);
    if (!fbo) {
      fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.handle, 0);
      this.fbos.set(id, fbo);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    }
    gl.viewport(0, 0, tex.width, tex.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /**
   * Copy one texture to another (blit operation).
   * Used for surface copy operations.
   * @param {string} srcId - Source texture ID
   * @param {string} dstId - Destination texture ID
   */
  copyTexture(srcId, dstId) {
    const gl = this.gl;
    const srcTex = this.textures.get(srcId);
    const dstTex = this.textures.get(dstId);
    if (!srcTex || !dstTex) {
      console.warn(`[copyTexture] Missing texture: src=${srcId} (${!!srcTex}), dst=${dstId} (${!!dstTex})`);
      return;
    }
    let readFbo = this.fbos.get(srcId);
    if (!readFbo) {
      readFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, readFbo);
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, srcTex.handle, 0);
    } else {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, readFbo);
    }
    let drawFbo = this.fbos.get(dstId);
    if (!drawFbo) {
      drawFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, drawFbo);
      gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dstTex.handle, 0);
      this.fbos.set(dstId, drawFbo);
    } else {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, drawFbo);
    }
    gl.blitFramebuffer(
      0,
      0,
      srcTex.width,
      srcTex.height,
      0,
      0,
      dstTex.width,
      dstTex.height,
      gl.COLOR_BUFFER_BIT,
      gl.NEAREST
    );
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  }
  /**
   * Regenerate the mip chain of mipmapped 2D textures from level 0.
   * Called by the Pipeline after each frame's passes for every texture
   * authored with `mipmaps: true`. Uses a NEAREST blit chain between mip
   * levels so the operation works for every renderable format, including
   * non-filterable float formats where gl.generateMipmap() is invalid.
   * Textures without a mip chain are skipped.
   * @param {string[]} ids - Texture ids to regenerate
   */
  generateMipmaps(ids) {
    const gl = this.gl;
    if (!this._mipReadFbo) {
      this._mipReadFbo = gl.createFramebuffer();
      this._mipDrawFbo = gl.createFramebuffer();
    }
    for (const id of ids) {
      const tex = this.textures.get(id);
      if (!tex || !tex.mipmaps || tex.is3D) continue;
      const { handle, width, height, mipLevels } = tex;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this._mipReadFbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this._mipDrawFbo);
      for (let level = 1; level < mipLevels; level++) {
        const srcW = mipLevelSize(width, level - 1);
        const srcH = mipLevelSize(height, level - 1);
        const dstW = mipLevelSize(width, level);
        const dstH = mipLevelSize(height, level);
        gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, handle, level - 1);
        gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, handle, level);
        gl.blitFramebuffer(0, 0, srcW, srcH, 0, 0, dstW, dstH, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    }
  }
  /**
   * Delete a compiled program that no graph renders with.
   * @param {object} program - An entry of this.programs
   */
  releaseProgram(program) {
    const gl = this.gl;
    if (!gl || !program) return;
    if (Array.isArray(program.uniformBlocks)) {
      for (const block of program.uniformBlocks) {
        if (block?.buffer) {
          gl.deleteBuffer(block.buffer);
          block.buffer = null;
        }
      }
    }
    if (program.handle) {
      gl.deleteProgram(program.handle);
      program.handle = null;
    }
  }
  async compileProgram(id, spec) {
    const gl = this.gl;
    const rawSource = spec.source || spec.glsl || spec.fragment;
    if (!rawSource) {
      throw new ShaderDiagnostic({
        code: "ERR_SHADER_MISSING",
        backend: "webgl2",
        stage: "missing-source",
        program: id,
        detail: `Shader source missing for program '${id}'. You may need to regenerate the shader manifest.`
      });
    }
    const source = this.injectDefines(rawSource, spec.defines || {});
    const vsSource = spec.vertex && Object.keys(spec.defines || {}).length ? this.injectDefines(spec.vertex, spec.defines) : spec.vertex || DEFAULT_VERTEX_SHADER;
    const usingDefaultVertex = !spec.vertex;
    let vertShader = null;
    let fragShader = null;
    let program = null;
    let uniformBlocks = null;
    try {
      vertShader = this.compileShader(gl.VERTEX_SHADER, vsSource);
      fragShader = this.compileShader(gl.FRAGMENT_SHADER, source);
      program = gl.createProgram();
      gl.attachShader(program, vertShader);
      gl.attachShader(program, fragShader);
      if (usingDefaultVertex) {
        gl.bindAttribLocation(program, 0, "a_position");
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(program);
        throw new ShaderDiagnostic({
          code: "ERR_SHADER_LINK",
          backend: "webgl2",
          stage: "link",
          program: id,
          detail: log,
          messages: parseGLSLInfoLog(log)
        });
      }
      gl.deleteShader(vertShader);
      vertShader = null;
      gl.deleteShader(fragShader);
      fragShader = null;
      const uniforms = this.extractUniforms(program);
      uniformBlocks = this.extractUniformBlocks(program, spec);
      const attributes = {
        a_position: gl.getAttribLocation(program, "a_position"),
        aPosition: gl.getAttribLocation(program, "aPosition")
      };
      const compiledProgram = {
        handle: program,
        uniforms,
        uniformBlocks,
        attributes
      };
      program = null;
      uniformBlocks = null;
      const previous = this.programs.get(id);
      this.programs.set(id, compiledProgram);
      if (previous && previous !== compiledProgram && !this._retainedPrograms?.has(previous)) {
        this.releaseProgram(previous);
      }
      this.glErrorCheckFrames = GL_ERROR_CHECK_FRAMES;
      this._glCheckThisFrame = true;
      return compiledProgram;
    } catch (error) {
      if (fragShader) gl.deleteShader(fragShader);
      if (vertShader) gl.deleteShader(vertShader);
      if (Array.isArray(uniformBlocks)) {
        for (const block of uniformBlocks) {
          if (block?.buffer) gl.deleteBuffer(block.buffer);
        }
      }
      if (program) gl.deleteProgram(program);
      throw error;
    }
  }
  compileShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      console.error("[GLSL compile error]", log);
      console.error("[GLSL source]", source);
      gl.deleteShader(shader);
      throw new ShaderDiagnostic({
        code: "ERR_SHADER_COMPILE",
        backend: "webgl2",
        stage: "compile",
        detail: log,
        messages: parseGLSLInfoLog(log),
        source
      });
    }
    return shader;
  }
  injectDefines(source, defines) {
    if (!source) {
      throw new ShaderDiagnostic({
        code: "ERR_SHADER_MISSING",
        backend: "webgl2",
        stage: "missing-source",
        detail: "Shader source is missing. You may need to regenerate the shader manifest."
      });
    }
    let injected = "#version 300 es\nprecision highp float;\nprecision highp int;\n";
    for (const [key, value] of Object.entries(defines)) {
      injected += `#define ${key} ${value}
`;
    }
    const cleaned = source.replace(/^\s*#version.*$/m, "");
    return injected + cleaned;
  }
  extractUniforms(program) {
    const gl = this.gl;
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      const location = gl.getUniformLocation(program, info.name);
      uniforms[info.name] = {
        location,
        type: info.type,
        size: info.size
      };
      if (info.name.endsWith("[0]")) {
        const baseName = info.name.slice(0, -3);
        uniforms[baseName] = uniforms[info.name];
      }
    }
    return uniforms;
  }
  /**
   * Record a missing render target (FBO or MRT attachment) as a structured
   * diagnostic. The legacy console warning is unchanged and still
   * fires on every occurrence; the record is deduplicated per
   * kind|output|pass so per-frame rendering cannot grow it unboundedly.
   */
  _recordMissingRenderTarget(kind, outputId, passId) {
    if (!this._warnedMissingRenderTargets) this._warnedMissingRenderTargets = /* @__PURE__ */ new Set();
    const key = `${kind}|${outputId}|${passId}`;
    if (this._warnedMissingRenderTargets.has(key)) return;
    this._warnedMissingRenderTargets.add(key);
    this.diagnostics.add({
      code: DIAGNOSTIC_CODES.MISSING_RENDER_TARGET,
      backend: "webgl2",
      stage: "render",
      kind,
      pass: passId,
      output: outputId
    });
  }
  extractUniformBlocks(program, spec) {
    const gl = this.gl;
    const blocks = [];
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORM_BLOCKS);
    if (!count || !spec.uniformLayout) return blocks;
    const maxBlockSize = gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE);
    try {
      for (let i = 0; i < count; i++) {
        const name = gl.getActiveUniformBlockName(program, i);
        if (!name) continue;
        const declaredSize = gl.getActiveUniformBlockParameter(program, i, gl.UNIFORM_BLOCK_DATA_SIZE);
        const layoutSize = this.getPackedUniformLayoutSize(spec.uniformLayout);
        const size = Math.max(declaredSize, layoutSize);
        if (size > maxBlockSize) {
          throw new ShaderDiagnostic({
            code: DIAGNOSTIC_CODES.UNIFORM_BLOCK,
            backend: "webgl2",
            stage: "uniform-block",
            detail: `Uniform block ${name} requires ${size} bytes; device limit is ${maxBlockSize}`,
            messages: parseGLSLInfoLog(`Uniform block ${name} requires ${size} bytes; device limit is ${maxBlockSize}`),
            program
          });
        }
        const bindingPoint = blocks.length;
        const buffer = gl.createBuffer();
        try {
          gl.bindBuffer(gl.UNIFORM_BUFFER, buffer);
          gl.bufferData(gl.UNIFORM_BUFFER, size, gl.DYNAMIC_DRAW);
          gl.bindBuffer(gl.UNIFORM_BUFFER, null);
          gl.uniformBlockBinding(program, i, bindingPoint);
        } catch (error) {
          gl.bindBuffer(gl.UNIFORM_BUFFER, null);
          gl.deleteBuffer(buffer);
          throw error;
        }
        blocks.push({
          name,
          index: i,
          bindingPoint,
          buffer,
          size,
          layout: spec.uniformLayout
        });
      }
    } catch (error) {
      for (const block of blocks) {
        if (block?.buffer) gl.deleteBuffer(block.buffer);
      }
      throw error;
    }
    return blocks;
  }
  getPackedUniformLayoutSize(layout) {
    const layoutArray = this.normalizePackedUniformLayout(layout);
    let maxSlot = 0;
    for (const entry of layoutArray) {
      maxSlot = Math.max(maxSlot, entry.slot);
    }
    return (maxSlot + 1) * 16;
  }
  normalizePackedUniformLayout(layout) {
    if (Array.isArray(layout)) return layout;
    const layoutArray = [];
    for (const [name, spec] of Object.entries(layout || {})) {
      layoutArray.push({ name, slot: spec.slot, components: spec.components });
    }
    return layoutArray;
  }
  executePass(pass, state) {
    const gl = this.gl;
    const checkGLErrors = this._glCheckThisFrame;
    if (checkGLErrors) {
      let maxErrorDrain = 100;
      while (gl.getError() !== gl.NO_ERROR && maxErrorDrain-- > 0) {
      }
    }
    const needsConversion = pass.storageTextures || pass.outputs && pass.outputs.outputBuffer;
    const effectivePass = needsConversion ? this.convertComputeToRender(pass) : pass;
    const program = this.programs.get(effectivePass.program);
    if (!program) {
      console.error(`Program ${effectivePass.program} not found for pass ${effectivePass.id}`);
      throw {
        code: "ERR_PROGRAM_NOT_FOUND",
        pass: effectivePass.id,
        program: effectivePass.program
      };
    }
    gl.useProgram(program.handle);
    const outputKeys = Object.keys(effectivePass.outputs || {});
    const isMRT = effectivePass.drawBuffers > 1 || outputKeys.length > 1;
    let fbo = null;
    let viewportTex = null;
    let outputId = null;
    let mrtAttachmentCount = 0;
    if (isMRT) {
      const textures = [];
      const resolvedOutputIds = [];
      for (const outputKey of outputKeys) {
        let currentOutputId = effectivePass.outputs[outputKey];
        const globalName = this.parseGlobalName(currentOutputId);
        if (globalName) {
          if (state.writeSurfaces && state.writeSurfaces[globalName]) {
            currentOutputId = state.writeSurfaces[globalName];
          }
        }
        if (!outputId) outputId = currentOutputId;
        resolvedOutputIds.push(currentOutputId);
        const tex = this.textures.get(currentOutputId);
        if (tex) {
          textures.push(tex.handle);
          if (!viewportTex) viewportTex = tex;
        } else {
          console.warn(`[executePass MRT] Texture not found for ${currentOutputId} in pass ${effectivePass.id}`);
          this._recordMissingRenderTarget("mrt", currentOutputId, effectivePass.id);
        }
      }
      if (textures.length > 0) {
        const mrtId = `mrt_${effectivePass.id}_${resolvedOutputIds.join("_")}`;
        fbo = this.createMRTFBO(mrtId, textures);
        mrtAttachmentCount = textures.length;
      }
    } else {
      outputId = effectivePass.outputs?.color || Object.values(effectivePass.outputs || {})[0];
      const globalName = this.parseGlobalName(outputId);
      if (globalName) {
        if (state.writeSurfaces && state.writeSurfaces[globalName]) {
          outputId = state.writeSurfaces[globalName];
        }
      }
      fbo = this.fbos.get(outputId);
      if (!fbo && outputId !== "screen") {
        console.warn(`[executePass] FBO not found for ${outputId} in pass ${effectivePass.id}`);
        this._recordMissingRenderTarget("fbo", outputId, effectivePass.id);
      }
      viewportTex = this.textures.get(outputId);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo || null);
    if (isMRT && fbo && mrtAttachmentCount > 0) {
      const drawBuffers = [];
      for (let i = 0; i < mrtAttachmentCount; i++) {
        drawBuffers.push(gl.COLOR_ATTACHMENT0 + i);
      }
      gl.drawBuffers(drawBuffers);
    }
    const viewport = effectivePass.viewportResolved || effectivePass.viewport;
    if (viewport) {
      gl.viewport(viewport.x, viewport.y, viewport.w, viewport.h);
    } else if (viewportTex) {
      gl.viewport(0, 0, viewportTex.width, viewportTex.height);
    } else {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    if (effectivePass.clear) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    this.bindTextures(effectivePass, program, state);
    this.bindUniforms(effectivePass, program, state);
    this.bindUniformBlocks(effectivePass, program, state);
    if (effectivePass.blend) {
      gl.enable(gl.BLEND);
      if (Array.isArray(effectivePass.blend)) {
        const srcFactor = this.resolveBlendFactor(effectivePass.blend[0]);
        const dstFactor = this.resolveBlendFactor(effectivePass.blend[1]);
        gl.blendFunc(srcFactor, dstFactor);
      } else {
        gl.blendFunc(gl.ONE, gl.ONE);
      }
    } else {
      gl.disable(gl.BLEND);
    }
    if (effectivePass.drawMode === "points") {
      let count = effectivePass.count || 1e3;
      if (count === "auto" || count === "screen" || count === "input") {
        let refTex = null;
        if (count === "input" && effectivePass.inputs) {
          const stateInputId = effectivePass.inputs.xyzTex || effectivePass.inputs.inputTex;
          if (stateInputId) {
            const inputGlobalName = this.parseGlobalName(stateInputId);
            if (inputGlobalName) {
              const surfaceTex = state.surfaces?.[inputGlobalName];
              if (surfaceTex) {
                refTex = surfaceTex;
              }
            } else {
              refTex = this.textures.get(stateInputId);
            }
          }
        } else {
          const tex = this.textures.get(outputId);
          refTex = tex;
        }
        if (refTex && refTex.width && refTex.height) {
          count = refTex.width * refTex.height;
        } else {
          count = gl.drawingBufferWidth * gl.drawingBufferHeight;
        }
      }
      gl.bindVertexArray(this.emptyVAO);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null);
    } else if (effectivePass.drawMode === "billboards") {
      let count = effectivePass.count || 1e3;
      if (count === "auto" || count === "screen" || count === "input") {
        let refTex = null;
        if (count === "input" && effectivePass.inputs && effectivePass.inputs.xyzTex) {
          const inputId = effectivePass.inputs.xyzTex;
          const inputGlobalName = this.parseGlobalName(inputId);
          if (inputGlobalName) {
            const surfaceTex = state.surfaces?.[inputGlobalName];
            if (surfaceTex) {
              refTex = surfaceTex;
            }
          } else {
            refTex = this.textures.get(inputId);
          }
        } else {
          const tex = this.textures.get(outputId);
          refTex = tex;
        }
        if (refTex && refTex.width && refTex.height) {
          count = refTex.width * refTex.height;
        } else {
          count = gl.drawingBufferWidth * gl.drawingBufferHeight;
        }
      }
      gl.bindVertexArray(this.emptyVAO);
      gl.drawArrays(gl.TRIANGLES, 0, count * 6);
      gl.bindVertexArray(null);
    } else if (effectivePass.drawMode === "triangles") {
      const vpWidth = viewportTex?.width || gl.drawingBufferWidth;
      const vpHeight = viewportTex?.height || gl.drawingBufferHeight;
      if (fbo) {
        this.ensureDepthBuffer(fbo, vpWidth, vpHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.frontFace(gl.CCW);
      gl.cullFace(gl.BACK);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      let count = effectivePass.count || 3;
      if (effectivePass.countUniform) {
        const uniformName = effectivePass.countUniform;
        let uniformValue = effectivePass.uniforms?.[uniformName];
        if (uniformValue === void 0) {
          uniformValue = state.globalUniforms?.[uniformName];
        }
        if (typeof uniformValue === "number" && uniformValue > 0) {
          count = uniformValue;
        }
      }
      if (count === "auto" || count === "screen" || count === "input") {
        let refTex = null;
        if (effectivePass.inputs) {
          const meshInputId = effectivePass.inputs.meshPositions || effectivePass.inputs.inputTex;
          if (meshInputId) {
            refTex = this.textures.get(meshInputId);
            if (!refTex) {
              const unscopedId = meshInputId.replace(/_chain_\d+$/, "");
              if (unscopedId !== meshInputId) {
                refTex = this.textures.get(unscopedId);
              }
            }
            if (!refTex) {
              const inputGlobalName = this.parseGlobalName(meshInputId);
              if (inputGlobalName) {
                refTex = state.surfaces?.[inputGlobalName];
              }
            }
          }
        }
        if (refTex && refTex.width && refTex.height) {
          count = refTex.width * refTex.height;
        } else {
          count = 3;
        }
      }
      gl.bindVertexArray(this.emptyVAO);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
    } else {
      gl.bindVertexArray(this.fullscreenVAO);
      gl.drawArrays(gl.TRIANGLES, 0, FULLSCREEN_TRIANGLE_VERTEX_COUNT);
      gl.bindVertexArray(null);
    }
    if (checkGLErrors) {
      let error = gl.getError();
      let maxErrorLog = 100;
      while (error !== gl.NO_ERROR && maxErrorLog-- > 0) {
        const outputId2 = effectivePass.outputs?.color || Object.values(effectivePass.outputs || {})[0] || "unknown";
        const inputIds = effectivePass.inputs ? Object.entries(effectivePass.inputs).map(([k, v]) => `${k}=${v}`).join(", ") : "none";
        console.error(`WebGL Error ${error} in pass ${effectivePass.id} (effect: ${effectivePass.effectKey || "unknown"}, program: ${effectivePass.program}, output: ${outputId2}, inputs: ${inputIds})`);
        this.diagnostics.add({
          code: DIAGNOSTIC_CODES.GL_ERROR,
          backend: "webgl2",
          stage: "render",
          pass: effectivePass.id,
          effect: effectivePass.effectKey || "unknown",
          program: effectivePass.program,
          output: outputId2,
          error
        });
        error = gl.getError();
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(null);
    gl.disable(gl.BLEND);
  }
  /**
   * Convert a compute pass to a GPGPU render pass for WebGL2 fallback
   * WebGL2 doesn't support compute shaders, so we use fragment shaders
   * with fullscreen triangles to achieve similar functionality.
   */
  convertComputeToRender(pass) {
    const renderPass = {
      ...pass,
      type: "render",
      _originalType: "compute"
    };
    if (pass.storageTextures) {
      renderPass.outputs = {};
      for (const [key, texId] of Object.entries(pass.storageTextures)) {
        renderPass.outputs[key] = texId;
      }
    }
    if (pass.outputs && Object.keys(pass.outputs).length > 0) {
      renderPass.outputs = {};
      for (const [key, texId] of Object.entries(pass.outputs)) {
        const normalizedKey = key === "outputBuffer" ? "color" : key;
        renderPass.outputs[normalizedKey] = texId;
      }
    }
    if (!renderPass.outputs || Object.keys(renderPass.outputs).length === 0) {
      renderPass.outputs = { color: "outputTex" };
    }
    return renderPass;
  }
  bindTextures(pass, program, state) {
    const gl = this.gl;
    let unit = 0;
    const inputs = pass.inputs || {};
    for (const [samplerName, texId] of Object.entries(inputs)) {
      if (unit >= this.maxTextureUnits) {
        throw {
          code: "ERR_TOO_MANY_TEXTURES",
          pass: pass.id,
          limit: this.maxTextureUnits
        };
      }
      let texture;
      let texInfo;
      const globalName = this.parseGlobalName(texId);
      if (globalName) {
        texInfo = this.textures.get(texId);
        texture = texInfo?.handle;
        if (!texture) {
          const unscopedId = texId.replace(/_chain_\d+$/, "");
          if (unscopedId !== texId) {
            texInfo = this.textures.get(unscopedId);
            texture = texInfo?.handle;
          }
        }
        if (!texture) {
          texture = state.surfaces?.[globalName]?.handle;
        }
      } else {
        texInfo = this.textures.get(texId);
        texture = texInfo?.handle;
      }
      if (!texture) {
        texture = this.defaultTexture;
      }
      const is3D = texInfo?.is3D;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(is3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, texture || null);
      const uniform = program.uniforms[samplerName];
      if (uniform) {
        gl.uniform1i(uniform.location, unit);
      }
      unit++;
    }
    for (const name in program.uniforms) {
      if (name in inputs || name.endsWith("]")) continue;
      const uniform = program.uniforms[name];
      if (uniform.type !== gl.SAMPLER_2D || uniform.size !== 1) continue;
      if (unit >= this.maxTextureUnits) break;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.defaultTexture);
      gl.uniform1i(uniform.location, unit);
      unit++;
    }
  }
  bindUniforms(pass, program, state) {
    const gl = this.gl;
    const programUniforms = program.uniforms;
    if (pass.uniforms) {
      for (const name in pass.uniforms) {
        const uniform = programUniforms[name];
        if (!uniform) continue;
        const value = pass.uniforms[name];
        if (value === void 0 || value === null) continue;
        this._setUniform(gl, uniform, value);
      }
    }
    if (state.globalUniforms) {
      for (const name in state.globalUniforms) {
        if (pass.uniforms && name in pass.uniforms) continue;
        const uniform = programUniforms[name];
        if (!uniform) continue;
        const value = state.globalUniforms[name];
        if (value === void 0 || value === null) continue;
        this._setUniform(gl, uniform, value);
      }
    }
  }
  bindUniformBlocks(pass, program, state) {
    if (!program.uniformBlocks || program.uniformBlocks.length === 0) return;
    const gl = this.gl;
    const merged = this._mergedUniforms;
    const mergedKeys = this._mergedUniformKeys;
    for (let i = 0; i < mergedKeys.length; i++) {
      merged[mergedKeys[i]] = void 0;
    }
    mergedKeys.length = 0;
    if (pass.uniforms) {
      for (const key in pass.uniforms) {
        const val = pass.uniforms[key];
        if (val !== void 0) {
          merged[key] = val;
          mergedKeys.push(key);
        }
      }
    }
    if (state.globalUniforms) {
      for (const key in state.globalUniforms) {
        if (pass.uniforms && key in pass.uniforms) continue;
        const val = state.globalUniforms[key];
        if (val !== void 0) {
          if (merged[key] === void 0) {
            mergedKeys.push(key);
          }
          merged[key] = val;
        }
      }
    }
    for (const block of program.uniformBlocks) {
      const data = this.packUniformsWithLayout(merged, block.layout, block.size);
      gl.bindBuffer(gl.UNIFORM_BUFFER, block.buffer);
      gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
      gl.bindBufferBase(gl.UNIFORM_BUFFER, block.bindingPoint, block.buffer);
    }
    gl.bindBuffer(gl.UNIFORM_BUFFER, null);
  }
  _resolveUniformAlias(name, uniforms) {
    if (uniforms[name] !== void 0) return uniforms[name];
    if (name === "width" && uniforms.resolution) return uniforms.resolution[0];
    if (name === "height" && uniforms.resolution) return uniforms.resolution[1];
    if (name === "channels") return 4;
    return void 0;
  }
  packUniformsWithLayout(uniforms, layout, minSize = 0) {
    const layoutArray = this.normalizePackedUniformLayout(layout);
    let maxSlot = 0;
    for (const entry of layoutArray) {
      maxSlot = Math.max(maxSlot, entry.slot);
    }
    const bufferSize = Math.max(minSize, (maxSlot + 1) * 16);
    if (bufferSize > this._packedUniformBuffer.byteLength) {
      this._packedUniformBuffer = new ArrayBuffer(bufferSize);
      this._packedUniformView = new DataView(this._packedUniformBuffer);
      this._packedUniformBytes = new Uint8Array(this._packedUniformBuffer);
    }
    const bytes = this._packedUniformBytes;
    const view = this._packedUniformView;
    bytes.fill(0, 0, bufferSize);
    const componentOffset = { x: 0, y: 4, z: 8, w: 12 };
    for (const entry of layoutArray) {
      const value = this._resolveUniformAlias(entry.name, uniforms);
      if (value === void 0 || value === null) continue;
      const slotOffset = entry.slot * 16;
      if (entry.components.length === 1) {
        const offset = slotOffset + componentOffset[entry.components];
        if (typeof value === "boolean") {
          view.setFloat32(offset, value ? 1 : 0, true);
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      } else if (entry.components.length === 2) {
        const offset = slotOffset + componentOffset[entry.components[0]];
        if (Array.isArray(value)) {
          for (let i = 0; i < Math.min(value.length, 2); i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      } else if (entry.components.length === 3) {
        const offset = slotOffset + componentOffset[entry.components[0]];
        if (Array.isArray(value)) {
          for (let i = 0; i < Math.min(value.length, 3); i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      } else if (entry.components.length === 4) {
        const offset = slotOffset;
        if (Array.isArray(value)) {
          for (let i = 0; i < Math.min(value.length, 4); i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      }
    }
    return bytes.subarray(0, bufferSize);
  }
  /** @private Helper to set a single uniform value */
  _setUniform(gl, uniform, value) {
    const loc = uniform.location;
    switch (uniform.type) {
      case gl.FLOAT:
        if (value instanceof Float32Array || Array.isArray(value)) {
          gl.uniform1fv(loc, value);
        } else {
          gl.uniform1f(loc, value);
        }
        break;
      case gl.INT:
      case gl.BOOL:
        gl.uniform1i(loc, typeof value === "boolean" ? value ? 1 : 0 : value);
        break;
      case gl.FLOAT_VEC2: {
        const v2 = Array.isArray(value) ? value : [value, value];
        const arr2 = this._vec2Buf;
        arr2[0] = v2[0] ?? 0;
        arr2[1] = v2[1] ?? 0;
        gl.uniform2fv(loc, arr2);
        break;
      }
      case gl.FLOAT_VEC3: {
        const v3 = Array.isArray(value) ? value : [value, value, value];
        const arr3 = this._vec3Buf;
        arr3[0] = v3[0] ?? 0;
        arr3[1] = v3[1] ?? 0;
        arr3[2] = v3[2] ?? 0;
        gl.uniform3fv(loc, arr3);
        break;
      }
      case gl.FLOAT_VEC4: {
        const v4 = Array.isArray(value) ? value : [value, value, value, value];
        const arr4 = this._vec4Buf;
        arr4[0] = v4[0] ?? 0;
        arr4[1] = v4[1] ?? 0;
        arr4[2] = v4[2] ?? 0;
        arr4[3] = v4[3] ?? 1;
        gl.uniform4fv(loc, arr4);
        break;
      }
      case gl.FLOAT_MAT3:
        gl.uniformMatrix3fv(loc, false, value);
        break;
      case gl.FLOAT_MAT4:
        gl.uniformMatrix4fv(loc, false, value);
        break;
    }
  }
  beginFrame() {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    this._glCheckThisFrame = this.glErrorCheckFrames > 0;
  }
  endFrame() {
    const gl = this.gl;
    gl.flush();
    if (this.glErrorCheckFrames > 0) {
      this.glErrorCheckFrames--;
    }
  }
  present(textureId) {
    const gl = this.gl;
    const tex = this.textures.get(textureId);
    if (!tex || !this.presentProgram || !this.fullscreenVAO) {
      console.warn("Present skipped: missing texture or program", { textureId, tex, prog: !!this.presentProgram });
      return;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.presentProgram.handle);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex.handle);
    gl.uniform1i(this.presentProgram.uniforms.texture, 0);
    gl.bindVertexArray(this.fullscreenVAO);
    gl.drawArrays(gl.TRIANGLES, 0, FULLSCREEN_TRIANGLE_VERTEX_COUNT);
    if (this._glCheckThisFrame) {
      const error = gl.getError();
      if (error !== gl.NO_ERROR) {
        console.error(`WebGL Error in present: ${error}`);
      }
    }
    gl.bindVertexArray(null);
    gl.useProgram(null);
  }
  destroy(options = {}) {
    const gl = this.gl;
    if (!gl) {
      return;
    }
    if (!options?.skipTextures) {
      for (const id of Array.from(this.textures.keys())) {
        this.destroyTexture(id);
      }
      this.textures.clear();
    }
    for (const program of this.programs.values()) {
      this.releaseProgram(program);
    }
    this.programs.clear();
    if (this._retainedPrograms) {
      for (const program of this._retainedPrograms) {
        this.releaseProgram(program);
      }
      this._retainedPrograms = null;
    }
    if (this.presentProgram?.handle) {
      gl.deleteProgram(this.presentProgram.handle);
    }
    this.presentProgram = null;
    if (this.fullscreenVAO) {
      gl.deleteVertexArray(this.fullscreenVAO);
      this.fullscreenVAO = null;
    }
    if (this.fullscreenVBO) {
      gl.deleteBuffer(this.fullscreenVBO);
      this.fullscreenVBO = null;
    }
    if (this.emptyVAO) {
      gl.deleteVertexArray(this.emptyVAO);
      this.emptyVAO = null;
    }
    if (this.defaultTexture) {
      gl.deleteTexture(this.defaultTexture);
      this.defaultTexture = null;
    }
    for (const entry of this.depthBuffers.values()) {
      if (entry?.buffer) {
        gl.deleteRenderbuffer(entry.buffer);
      }
    }
    this.depthBuffers.clear();
    this.fbos.clear();
    if (options?.loseContext) {
      const loseCtx = gl.getExtension("WEBGL_lose_context");
      if (loseCtx) {
        loseCtx.loseContext();
      }
    }
    this.gl = null;
    this.context = null;
  }
  resolveFormat(format) {
    const gl = this.gl;
    const formats = {
      "rgba8": {
        internalFormat: gl.RGBA8,
        format: gl.RGBA,
        type: gl.UNSIGNED_BYTE
      },
      "rgba16f": {
        internalFormat: gl.RGBA16F,
        format: gl.RGBA,
        type: gl.HALF_FLOAT
      },
      "rgba32f": {
        internalFormat: gl.RGBA32F,
        format: gl.RGBA,
        type: gl.FLOAT
      },
      "r8": {
        internalFormat: gl.R8,
        format: gl.RED,
        type: gl.UNSIGNED_BYTE
      },
      "r16f": {
        internalFormat: gl.R16F,
        format: gl.RED,
        type: gl.HALF_FLOAT
      },
      "r32f": {
        internalFormat: gl.R32F,
        format: gl.RED,
        type: gl.FLOAT
      }
    };
    const aliases = {
      "rgba8unorm": "rgba8",
      "rgba16float": "rgba16f",
      "rgba32float": "rgba32f",
      "r8unorm": "r8",
      "r16float": "r16f",
      "r32float": "r32f"
    };
    const resolved = formats[aliases[format] ?? format];
    if (resolved) return resolved;
    if (format !== void 0 && format !== null) {
      const key = String(format);
      if (!this._warnedFormatFallbacks.has(key)) {
        this._warnedFormatFallbacks.add(key);
        console.warn(`[WebGL2] Unknown texture format '${key}'; falling back to rgba8`);
        this.diagnostics.add({
          code: DIAGNOSTIC_CODES.UNKNOWN_FORMAT_FALLBACK,
          backend: "webgl2",
          stage: "texture-create",
          format: key,
          fallback: "rgba8"
        });
      }
    }
    return formats["rgba8"];
  }
  /**
   * Convert blend factor string to GL constant
   * @param {string|number} factor - Blend factor string (e.g., "ONE", "SRC_ALPHA") or GL constant
   * @returns {number} GL blend factor constant
   */
  resolveBlendFactor(factor) {
    const gl = this.gl;
    if (typeof factor === "number") return factor;
    const factors = {
      "ZERO": gl.ZERO,
      "ONE": gl.ONE,
      "SRC_COLOR": gl.SRC_COLOR,
      "ONE_MINUS_SRC_COLOR": gl.ONE_MINUS_SRC_COLOR,
      "DST_COLOR": gl.DST_COLOR,
      "ONE_MINUS_DST_COLOR": gl.ONE_MINUS_DST_COLOR,
      "SRC_ALPHA": gl.SRC_ALPHA,
      "ONE_MINUS_SRC_ALPHA": gl.ONE_MINUS_SRC_ALPHA,
      "DST_ALPHA": gl.DST_ALPHA,
      "ONE_MINUS_DST_ALPHA": gl.ONE_MINUS_DST_ALPHA,
      "CONSTANT_COLOR": gl.CONSTANT_COLOR,
      "ONE_MINUS_CONSTANT_COLOR": gl.ONE_MINUS_CONSTANT_COLOR,
      "CONSTANT_ALPHA": gl.CONSTANT_ALPHA,
      "ONE_MINUS_CONSTANT_ALPHA": gl.ONE_MINUS_CONSTANT_ALPHA,
      "SRC_ALPHA_SATURATE": gl.SRC_ALPHA_SATURATE,
      // WebGPU-style lowercase
      "zero": gl.ZERO,
      "one": gl.ONE,
      "src": gl.SRC_COLOR,
      "one-minus-src": gl.ONE_MINUS_SRC_COLOR,
      "dst": gl.DST_COLOR,
      "one-minus-dst": gl.ONE_MINUS_DST_COLOR,
      "src-alpha": gl.SRC_ALPHA,
      "one-minus-src-alpha": gl.ONE_MINUS_SRC_ALPHA,
      "dst-alpha": gl.DST_ALPHA,
      "one-minus-dst-alpha": gl.ONE_MINUS_DST_ALPHA
    };
    return factors[factor] ?? gl.ONE;
  }
  getName() {
    return "WebGL2";
  }
  static isAvailable() {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2");
      return !!gl;
    } catch {
      return false;
    }
  }
  releaseDepthBuffer(fbo) {
    if (!fbo) return;
    const depth = this.depthBuffers.get(fbo);
    if (!depth) return;
    this.gl.deleteRenderbuffer(depth.buffer);
    this.depthBuffers.delete(fbo);
  }
  async waitForIdle() {
    const gl = this.gl;
    if (!gl) return;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      gl.finish();
      return;
    }
    gl.flush();
    try {
      for (; ; ) {
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) return;
        if (status === gl.WAIT_FAILED) return;
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
    } finally {
      gl.deleteSync(sync);
    }
  }
};

// shaders/src/runtime/backends/webgpu-frame-export.js
var ALPHA_MODES = Object.freeze([
  "straight",
  "opaque",
  "premultiplied"
]);
var RESOLVE_SHADER = `
@group(0) @binding(0) var sourceTexture: texture_2d<f32>;

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
}

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    let positions = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>(3.0, -1.0),
        vec2<f32>(-1.0, 3.0)
    );
    var output: VertexOutput;
    output.position = vec4<f32>(positions[vertexIndex], 0.0, 1.0);
    return output;
}

fn loadColor(position: vec4<f32>) -> vec4<f32> {
    // Match the row orientation used when presenting the surface to the canvas.
    let sourceSize = textureDimensions(sourceTexture);
    let sourceCoord = vec2<i32>(i32(position.x), i32(sourceSize.y) - 1 - i32(position.y));
    return textureLoad(sourceTexture, sourceCoord, 0);
}

@fragment
fn straight_main(input: VertexOutput) -> @location(0) vec4<f32> {
    return loadColor(input.position);
}

@fragment
fn opaque_main(input: VertexOutput) -> @location(0) vec4<f32> {
    let color = loadColor(input.position);
    return vec4<f32>(color.rgb, 1.0);
}

@fragment
fn premultiplied_main(input: VertexOutput) -> @location(0) vec4<f32> {
    let color = loadColor(input.position);
    return vec4<f32>(color.rgb * color.a, color.a);
}
`;
function checkedProduct(left, right, message) {
  const value = left * right;
  if (!Number.isSafeInteger(value)) throw new RangeError(message);
  return value;
}
function validateDescriptor2(descriptor) {
  if (!descriptor || typeof descriptor !== "object") {
    throw new TypeError("Frame export descriptor must be an object");
  }
  if (!Number.isSafeInteger(descriptor.width) || descriptor.width <= 0) {
    throw new RangeError("Frame export width must be a positive integer");
  }
  if (!Number.isSafeInteger(descriptor.height) || descriptor.height <= 0) {
    throw new RangeError("Frame export height must be a positive integer");
  }
  if (descriptor.format !== "rgba8unorm") {
    throw new TypeError("WebGPU frame export format must be 'rgba8unorm'");
  }
  if (descriptor.colorSpace !== "srgb" && descriptor.colorSpace !== "display-p3") {
    throw new TypeError("WebGPU frame export colorSpace must be 'srgb' or 'display-p3'");
  }
  if (!ALPHA_MODES.includes(descriptor.alphaMode)) {
    throw new TypeError("WebGPU frame export alphaMode must be 'opaque', 'straight', or 'premultiplied'");
  }
  if (!Number.isFinite(descriptor.fps) || descriptor.fps <= 0) {
    throw new RangeError("Frame export fps must be finite and positive");
  }
  const rowStride = checkedProduct(
    descriptor.width,
    4,
    "Frame export dimensions are too large"
  );
  const alignedRows = Math.ceil(rowStride / 256);
  const bytesPerRow = checkedProduct(
    alignedRows,
    256,
    "Frame export aligned row size is too large"
  );
  const bufferSize = checkedProduct(
    bytesPerRow,
    descriptor.height,
    "Frame export dimensions are too large"
  );
  const packedSize = checkedProduct(
    rowStride,
    descriptor.height,
    "Frame export dimensions are too large"
  );
  return { rowStride, bytesPerRow, bufferSize, packedSize };
}
function firstError(current, error) {
  return current || error;
}
var WebGPUFrameExportAdapter = class {
  constructor(backend, gpuConstants = globalThis) {
    if (!backend?.device || !backend?.queue || !(backend.textures instanceof Map)) {
      throw new TypeError("WebGPU frame export requires a backend with device, queue, and textures");
    }
    this.backend = backend;
    this.device = backend.device;
    this.queue = backend.queue;
    this.gpuConstants = gpuConstants;
    this._shared = null;
    this._bindGroups = /* @__PURE__ */ new WeakMap();
    this._slotCount = 0;
  }
  createSlot(index, descriptor) {
    const layout = validateDescriptor2(descriptor);
    const constants = this._getConstants();
    const data = new Uint8Array(layout.packedSize);
    const slot = {
      index,
      width: descriptor.width,
      height: descriptor.height,
      alphaMode: descriptor.alphaMode,
      rowStride: layout.rowStride,
      bytesPerRow: layout.bytesPerRow,
      bufferSize: layout.bufferSize,
      data,
      frame: {
        width: descriptor.width,
        height: descriptor.height,
        rowStride: layout.rowStride,
        data
      },
      resolveTexture: null,
      resolveView: null,
      buffer: null,
      state: "idle",
      error: null,
      mapPromise: null,
      generation: 0,
      destroyed: false,
      registered: false
    };
    try {
      this._ensureShared(constants);
      slot.resolveTexture = this.device.createTexture({
        size: {
          width: slot.width,
          height: slot.height,
          depthOrArrayLayers: 1
        },
        format: "rgba8unorm",
        usage: constants.GPUTextureUsage.RENDER_ATTACHMENT | constants.GPUTextureUsage.COPY_SRC
      });
      if (!slot.resolveTexture) {
        throw new Error("Failed to create WebGPU frame export resolve texture");
      }
      slot.resolveView = slot.resolveTexture.createView();
      if (!slot.resolveView) {
        throw new Error("Failed to create WebGPU frame export resolve texture view");
      }
      slot.buffer = this.device.createBuffer({
        size: slot.bufferSize,
        usage: constants.GPUBufferUsage.COPY_DST | constants.GPUBufferUsage.MAP_READ
      });
      if (!slot.buffer) {
        throw new Error("Failed to create WebGPU frame export staging buffer");
      }
      slot.registered = true;
      this._slotCount++;
      return slot;
    } catch (error) {
      try {
        slot.buffer?.destroy();
      } catch {
      }
      try {
        slot.resolveTexture?.destroy();
      } catch {
      }
      if (this._slotCount === 0) this._destroyShared();
      throw error;
    }
  }
  begin(slot, textureId) {
    this._assertUsableSlot(slot);
    if (slot.state !== "idle") {
      throw new Error("WebGPU frame export slot already has a pending map");
    }
    const source = this.backend.textures.get(textureId);
    if (!source?.handle || !source?.view) {
      throw new Error(`WebGPU frame export texture ${String(textureId)} not found`);
    }
    if (source.width !== slot.width || source.height !== slot.height) {
      throw new Error(
        `WebGPU frame export source extent ${String(source.width)}x${String(source.height)} does not match configured extent ${slot.width}x${slot.height}`
      );
    }
    if ((typeof source.handle !== "object" || source.handle === null) && typeof source.handle !== "function") {
      throw new TypeError("WebGPU frame export source texture identity must be an object");
    }
    const bindGroup = this._getBindGroup(source);
    const encoder = this.device.createCommandEncoder();
    const renderPass = encoder.beginRenderPass({
      colorAttachments: [{
        view: slot.resolveView,
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    renderPass.setPipeline(this._shared.pipelines[slot.alphaMode]);
    renderPass.setBindGroup(0, bindGroup);
    renderPass.draw(3, 1, 0, 0);
    renderPass.end();
    encoder.copyTextureToBuffer(
      { texture: slot.resolveTexture },
      {
        buffer: slot.buffer,
        bytesPerRow: slot.bytesPerRow,
        rowsPerImage: slot.height
      },
      {
        width: slot.width,
        height: slot.height,
        depthOrArrayLayers: 1
      }
    );
    const commandBuffer = encoder.finish();
    this.queue.submit([commandBuffer]);
    const token = ++slot.generation;
    slot.state = "pending";
    slot.error = null;
    let mapPromise;
    try {
      mapPromise = slot.buffer.mapAsync(this._getConstants().GPUMapMode.READ);
      if (!mapPromise || typeof mapPromise.then !== "function") {
        throw new TypeError("WebGPU frame export mapAsync must return a promise");
      }
      slot.mapPromise = mapPromise;
      mapPromise.then(
        () => {
          if (slot.destroyed || slot.generation !== token || slot.state !== "pending") return;
          slot.mapPromise = null;
          slot.state = "ready";
        },
        (error) => {
          if (slot.destroyed || slot.generation !== token || slot.state !== "pending") return;
          slot.mapPromise = null;
          slot.error = error instanceof Error ? error : new Error(String(error));
          slot.state = "failed";
        }
      );
    } catch (error) {
      slot.generation++;
      slot.state = "idle";
      slot.error = null;
      slot.mapPromise = null;
      throw error;
    }
  }
  poll(slot) {
    this._assertUsableSlot(slot);
    if (slot.state === "pending") return false;
    if (slot.state === "ready") return true;
    if (slot.state === "failed") {
      const error = slot.error || new Error("WebGPU frame export mapping failed");
      slot.error = null;
      slot.mapPromise = null;
      slot.state = "idle";
      throw error;
    }
    throw new Error("WebGPU frame export slot has no pending map");
  }
  read(slot) {
    this._assertUsableSlot(slot);
    if (slot.state !== "ready") {
      throw new Error("WebGPU frame export slot is not ready after a completed map");
    }
    try {
      const mappedRange = slot.buffer.getMappedRange();
      const source = new Uint8Array(mappedRange);
      if (slot.bytesPerRow === slot.rowStride) {
        slot.data.set(source);
      } else {
        for (let row = 1; row < slot.height; row++) {
          const sourceOffset = row * slot.bytesPerRow;
          const destinationOffset = row * slot.rowStride;
          source.copyWithin(
            destinationOffset,
            sourceOffset,
            sourceOffset + slot.rowStride
          );
        }
        slot.data.set(source.subarray(0, slot.data.length));
      }
      return slot.frame;
    } finally {
      try {
        slot.buffer.unmap();
      } finally {
        slot.generation++;
        slot.mapPromise = null;
        slot.error = null;
        slot.state = "idle";
      }
    }
  }
  destroySlot(slot) {
    if (!slot || slot.destroyed) return;
    slot.destroyed = true;
    slot.generation++;
    const previousState = slot.state;
    slot.state = "destroyed";
    slot.error = null;
    slot.mapPromise = null;
    let error = null;
    if (previousState === "pending" || previousState === "ready") {
      try {
        slot.buffer?.unmap();
      } catch (unmapError) {
        error = firstError(error, unmapError);
      }
    }
    try {
      slot.resolveTexture?.destroy();
    } catch (textureError) {
      error = firstError(error, textureError);
    }
    try {
      slot.buffer?.destroy();
    } catch (bufferError) {
      error = firstError(error, bufferError);
    }
    if (slot.registered) {
      slot.registered = false;
      this._slotCount--;
    }
    if (this._slotCount === 0) this._destroyShared();
    if (error) throw error;
  }
  _assertUsableSlot(slot) {
    if (!slot || slot.destroyed || !slot.registered) {
      throw new Error("WebGPU frame export slot is not usable");
    }
  }
  _getConstants() {
    const constants = this.gpuConstants;
    if (!constants?.GPUTextureUsage || !constants?.GPUBufferUsage || !constants?.GPUMapMode || !constants?.GPUShaderStage) {
      throw new Error("WebGPU frame export constants are unavailable");
    }
    return constants;
  }
  _ensureShared(constants) {
    if (this._shared) return;
    const bindGroupLayout = this.device.createBindGroupLayout({
      entries: [{
        binding: 0,
        visibility: constants.GPUShaderStage.FRAGMENT,
        texture: {
          sampleType: "unfilterable-float",
          viewDimension: "2d",
          multisampled: false
        }
      }]
    });
    const shaderModule = this.device.createShaderModule({ code: RESOLVE_SHADER });
    const pipelineLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [bindGroupLayout]
    });
    const pipelines = {};
    for (const alphaMode of ALPHA_MODES) {
      pipelines[alphaMode] = this.device.createRenderPipeline({
        layout: pipelineLayout,
        vertex: {
          module: shaderModule,
          entryPoint: "vs_main"
        },
        fragment: {
          module: shaderModule,
          entryPoint: `${alphaMode}_main`,
          targets: [{ format: "rgba8unorm" }]
        },
        primitive: { topology: "triangle-list" }
      });
    }
    this._shared = { bindGroupLayout, shaderModule, pipelineLayout, pipelines };
  }
  _getBindGroup(source) {
    let bindGroup = this._bindGroups.get(source.handle);
    if (!bindGroup) {
      bindGroup = this.device.createBindGroup({
        layout: this._shared.bindGroupLayout,
        entries: [{ binding: 0, resource: source.view }]
      });
      this._bindGroups.set(source.handle, bindGroup);
    }
    return bindGroup;
  }
  _destroyShared() {
    this._shared = null;
    this._bindGroups = /* @__PURE__ */ new WeakMap();
  }
};

var DEPTH_TEXTURE_CACHE_LIMIT = 4;
function stripWgslComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, "");
}
function extractWgslStructBody(source, name) {
  if (!source || !name) return null;
  const cleaned = stripWgslComments(source);
  const decl = new RegExp(`\\bstruct\\s+${name}\\s*\\{`);
  const match = decl.exec(cleaned);
  if (!match) return null;
  const start = match.index + match[0].length;
  let depth = 1;
  for (let i = start; i < cleaned.length; i++) {
    const c = cleaned[i];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return cleaned.slice(start, i);
    }
  }
  return null;
}

// shaders/src/runtime/backends/webgpu.js
function mipLevelCount2(width, height) {
  const maxDim = Math.max(1, Math.floor(width), Math.floor(height));
  return Math.max(1, Math.floor(Math.log2(maxDim)) + 1);
}
function mipLevelSize2(dim, level) {
  return Math.max(1, Math.floor(dim / Math.pow(2, level)));
}
var RESAMPLE_WGSL = (
  /* wgsl */
  `
struct VsOut {
    @builtin(position) pos: vec4f,
}

@vertex
fn vs(@builtin(vertex_index) vi: u32) -> VsOut {
    var points = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
    var out: VsOut;
    out.pos = vec4f(points[vi], 0.0, 1.0);
    return out;
}

@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var<uniform> dims: vec4f;

struct FsParams {
    @builtin(position) frag: vec4f,
}

@fragment
fn fsMip(f: FsParams) -> @location(0) vec4f {
    let d = vec2u(f.frag.xy);
    let sourceSize = textureDimensions(src);
    let targetSize = max(sourceSize / 2u, vec2u(1u));
    let sourceCoord = min(vec2u((vec2f(d) + vec2f(0.5)) * vec2f(sourceSize) / vec2f(targetSize)), sourceSize - vec2u(1u));
    return textureLoad(src, sourceCoord, 0u);
}

@fragment
fn fsScale(f: FsParams) -> @location(0) vec4f {
    let d = vec2u(f.frag.xy);
    let ratio = vec2f(dims.x, dims.y) / vec2f(dims.z, dims.w);
    let scaled = (vec2f(d) + vec2f(0.5)) * ratio;
    let maxCoord = vec2u(vec2f(max(dims.x - 1.0, 0.0), max(dims.y - 1.0, 0.0)));
    let coord = min(vec2u(scaled), maxCoord);
    return textureLoad(src, coord, 0u);
}
`
);
function float16ToFloat32(h) {
  const sign = h >> 15 & 1;
  const exponent = h >> 10 & 31;
  const mantissa = h & 1023;
  if (exponent === 0) {
    if (mantissa === 0) {
      return sign ? -0 : 0;
    }
    const f2 = mantissa / 1024;
    return (sign ? -1 : 1) * f2 * Math.pow(2, -14);
  } else if (exponent === 31) {
    if (mantissa === 0) {
      return sign ? -Infinity : Infinity;
    }
    return NaN;
  }
  const f = 1 + mantissa / 1024;
  return (sign ? -1 : 1) * f * Math.pow(2, exponent - 15);
}
var WebGPUBackend = class _WebGPUBackend extends Backend {
  constructor(device, context) {
    super(device);
    this.device = device;
    this.context = context;
    this.queue = device.queue;
    this.pipelines = /* @__PURE__ */ new Map();
    this.bindGroups = /* @__PURE__ */ new Map();
    this.samplers = /* @__PURE__ */ new Map();
    this.storageBuffers = /* @__PURE__ */ new Map();
    this.retiredStorageBuffers = [];
    this.commandEncoder = null;
    this.defaultVertexModule = null;
    this.canvasFormat = typeof navigator !== "undefined" && navigator.gpu?.getPreferredCanvasFormat ? navigator.gpu.getPreferredCanvasFormat() : null;
    this.depthTextures = /* @__PURE__ */ new Map();
    this.uniformBufferPool = [];
    this.activeUniformBuffers = [];
    this._mergedUniforms = {};
    this._mergedUniformKeys = [];
    this._singleUniformFloat32 = new Float32Array(4);
    this._singleUniformInt32 = new Int32Array(4);
    this._singleUniformMat3Float32 = new Float32Array(12);
    this._uniformBufferData = new ArrayBuffer(512);
    this._uniformDataView = new DataView(this._uniformBufferData);
    this._uniformBufferSize = 512;
    this.diagnostics = new DiagnosticCollector();
    this.device.addEventListener("uncapturederror", (event) => {
      const detail = event.error?.message || String(event.error);
      console.error("WebGPU uncaptured error:", detail);
      this.diagnostics.add({
        code: DIAGNOSTIC_CODES.DEVICE_VALIDATION,
        backend: "webgpu",
        stage: "device-validation",
        detail
      });
    });
  }
  createFrameExportQueue(options = {}) {
    const { gpuConstants = globalThis, ...queueOptions } = options;
    return new FrameExportQueue(
      new WebGPUFrameExportAdapter(this, gpuConstants),
      queueOptions
    );
  }
  /**
   * Parse a global texture reference and extract the surface name.
   * Supports both "global_name" (underscore) and "globalName" (camelCase) patterns.
   * Returns null if not a global reference.
   */
  parseGlobalName(texId) {
    if (typeof texId !== "string") return null;
    if (texId.startsWith("global_")) {
      return texId.replace("global_", "");
    }
    if (texId.startsWith("global") && texId.length > 6) {
      const suffix = texId.slice(6);
      if (/^[A-Z0-9]/.test(suffix)) {
        return suffix.charAt(0).toLowerCase() + suffix.slice(1);
      }
    }
    return null;
  }
  /**
   * Detect if running on a mobile device.
   * Uses user agent and touch capability as heuristics.
   * @returns {boolean}
   */
  static detectMobile() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return true;
    }
    if (typeof window !== "undefined" && "ontouchstart" in window) {
      return window.screen.width <= 1024;
    }
    return false;
  }
  async init() {
    const isMobile = _WebGPUBackend.detectMobile();
    this.capabilities = {
      isMobile,
      floatBlend: true,
      // WebGPU always supports blending on float textures
      floatLinear: true,
      // WebGPU always supports linear filtering on float textures
      colorBufferFloat: true,
      // WebGPU always supports float render targets
      maxDrawBuffers: 8,
      // WebGPU supports many color attachments
      maxTextureSize: this.device.limits.maxTextureDimension2D || 8192,
      // Color-attachment byte budget for MRT passes — the device limit
      // is authoritative here (default 32 unless raised at requestDevice)
      maxColorBytesPerSample: this.device.limits.maxColorAttachmentBytesPerSample || 32,
      // Cap particle state texture size on mobile to prevent OOM
      maxStateSize: isMobile ? 512 : 2048
    };
    this.samplers.set("default", this.device.createSampler({
      minFilter: "linear",
      magFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    }));
    this.samplers.set("nearest", this.device.createSampler({
      minFilter: "nearest",
      magFilter: "nearest",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    }));
    this.samplers.set("repeat", this.device.createSampler({
      minFilter: "linear",
      magFilter: "linear",
      addressModeU: "repeat",
      addressModeV: "repeat"
    }));
    this.samplers.set("mipmap", this.device.createSampler({
      minFilter: "linear",
      magFilter: "linear",
      mipmapFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    }));
    const dummyTexture = this.device.createTexture({
      size: { width: 1, height: 1, depthOrArrayLayers: 1 },
      format: "rgba8unorm",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
    });
    this.device.queue.writeTexture(
      { texture: dummyTexture },
      new Uint8Array([0, 0, 0, 0]),
      { bytesPerRow: 4 },
      { width: 1, height: 1, depthOrArrayLayers: 1 }
    );
    this.dummyTextureView = dummyTexture.createView();
    return Promise.resolve();
  }
  createTexture(id, spec) {
    const format = this.resolveFormat(spec.format);
    const usage = this.resolveUsage(spec.usage || ["render", "sample", "copySrc", "copyDst"]);
    const mipLevels = spec.mipmaps ? mipLevelCount2(spec.width, spec.height) : 1;
    const texture = this.device.createTexture({
      size: {
        width: spec.width,
        height: spec.height,
        depthOrArrayLayers: 1
      },
      format,
      mipLevelCount: mipLevels,
      usage
    });
    const view = texture.createView();
    const mipViews = [];
    for (let level = 0; level < mipLevels; level++) {
      mipViews.push(texture.createView({ baseMipLevel: level, mipLevelCount: 1 }));
    }
    this.textures.set(id, {
      handle: texture,
      view,
      renderView: mipViews[0],
      mipViews,
      width: spec.width,
      height: spec.height,
      format: spec.format,
      gpuFormat: format,
      usage,
      // Store the usage flags for later checks
      mipmaps: mipLevels > 1,
      mipLevels,
      persistent: !!spec.persistent
    });
    return texture;
  }
  /**
   * Create a 3D texture for volumetric data.
   * WebGPU has full 3D texture support including storage textures for compute shaders.
   */
  createTexture3D(id, spec) {
    const format = this.resolveFormat(spec.format);
    const usage = this.resolveUsage(spec.usage || ["storage", "sample", "copySrc", "copyDst"]);
    const texture = this.device.createTexture({
      size: {
        width: spec.width,
        height: spec.height,
        depthOrArrayLayers: spec.depth
      },
      dimension: "3d",
      format,
      usage
    });
    const view = texture.createView({ dimension: "3d" });
    this.textures.set(id, {
      handle: texture,
      view,
      width: spec.width,
      height: spec.height,
      depth: spec.depth,
      format: spec.format,
      gpuFormat: format,
      usage,
      is3D: true,
      filter: spec.filter || "linear"
    });
    return texture;
  }
  destroyTexture(id) {
    const tex = this.textures.get(id);
    if (tex) {
      tex.handle.destroy();
      this.textures.delete(id);
    }
  }
  /**
   * Allocate a cube-map texture (6 faces, all same size).
   * @param {string} id - Texture identifier
   * @param {{ size: number }} options - Cube face edge length in pixels
   */
  createCubeTexture(id, { size }) {
    const device = this.device;
    const handle = device.createTexture({
      size: [size, size, 6],
      format: "rgba8unorm",
      dimension: "2d",
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    });
    const view = handle.createView({ dimension: "cube" });
    this.textures.set(id, { handle, view, width: size, height: size, cube: true });
    return this.textures.get(id);
  }
  /**
   * Upload RGBA8 pixel data to one face of a cube-map texture.
   * Mirrors uploadDataTexture's writeTexture + 256-byte row-alignment pattern.
   * @param {string} id - Texture identifier (must have been created with createCubeTexture)
   * @param {number} face - Face index 0..5 (array layer)
   * @param {{ width: number, height: number, data: Uint8Array }} faceData
   */
  uploadCubeFace(id, face, { width, height, data }) {
    const device = this.device;
    const tex = this.textures.get(id);
    const unalignedBytesPerRow = width * 4;
    const bytesPerRow = Math.ceil(unalignedBytesPerRow / 256) * 256;
    let uploadData = data;
    if (bytesPerRow !== unalignedBytesPerRow) {
      const paddedData = new Uint8Array(bytesPerRow * height);
      for (let y = 0; y < height; y++) {
        paddedData.set(data.subarray(y * unalignedBytesPerRow, (y + 1) * unalignedBytesPerRow), y * bytesPerRow);
      }
      uploadData = paddedData;
    }
    device.queue.writeTexture(
      { texture: tex.handle, origin: [0, 0, face] },
      uploadData,
      { bytesPerRow, rowsPerImage: height },
      { width, height, depthOrArrayLayers: 1 }
    );
  }
  /**
   * Upload mesh data (positions/normals/uvs) to a mesh surface's textures.
   * Used by meshLoader effect when loading OBJ files.
   * @param {string} meshId - Mesh surface ID (e.g., "mesh0")
   * @param {Float32Array} positionData - RGBA32F position data (xyz, w=valid flag)
   * @param {Float32Array} normalData - RGBA16F normal data (xyz, w=0)
   * @param {Float32Array} uvData - RGBA16F UV data (uv, zw=0)
   * @param {number} width - Texture width
   * @param {number} height - Texture height
   * @param {number} vertexCount - Number of valid vertices
   * @returns {{ success: boolean, vertexCount: number }}
   */
  uploadMeshData(meshId, positionData, normalData, uvData, width, height, vertexCount) {
    const device = this.device;
    const posId = `global_${meshId}_positions`;
    const normId = `global_${meshId}_normals`;
    const uvId = `global_${meshId}_uvs`;
    const uploadTexture = (id, data, format, gpuFormat) => {
      let tex = this.textures.get(id);
      if (!tex || tex.width !== width || tex.height !== height) {
        if (tex) tex.handle.destroy();
        const handle = device.createTexture({
          size: { width, height, depthOrArrayLayers: 1 },
          format: gpuFormat,
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.STORAGE_BINDING
        });
        tex = {
          handle,
          view: handle.createView(),
          width,
          height,
          format,
          gpuFormat
        };
        this.textures.set(id, tex);
      }
      const bytesPerPixel = gpuFormat === "rgba32float" ? 16 : 8;
      const unalignedBytesPerRow = width * bytesPerPixel;
      const bytesPerRow = Math.ceil(unalignedBytesPerRow / 256) * 256;
      let uploadData = data;
      if (bytesPerRow !== unalignedBytesPerRow) {
        const paddedData = new Float32Array(bytesPerRow / 4 * height);
        const srcRowFloats = width * 4;
        const dstRowFloats = bytesPerRow / 4;
        for (let y = 0; y < height; y++) {
          paddedData.set(data.subarray(y * srcRowFloats, (y + 1) * srcRowFloats), y * dstRowFloats);
        }
        uploadData = paddedData;
      }
      device.queue.writeTexture(
        { texture: tex.handle },
        uploadData,
        { bytesPerRow, rowsPerImage: height },
        { width, height }
      );
    };
    uploadTexture(posId, positionData, "rgba32f", "rgba32float");
    uploadTexture(normId, normalData, "rgba32f", "rgba32float");
    uploadTexture(uvId, uvData, "rgba32f", "rgba32float");
    return { success: true, vertexCount };
  }
  /**
   * Upload a CPU-side Float32Array as a 2D RGBA32F texture.
   * @param {string} id - Texture identifier
   * @param {Float32Array} data - RGBA float data (width * height * 4 elements)
   * @param {number} width - Texture width
   * @param {number} height - Texture height
   */
  uploadDataTexture(id, data, width, height) {
    const device = this.device;
    let tex = this.textures.get(id);
    if (!tex || tex.width !== width || tex.height !== height) {
      if (tex) tex.handle.destroy();
      const handle = device.createTexture({
        size: [width, height],
        format: "rgba32float",
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
      });
      this.textures.set(id, {
        handle,
        width,
        height,
        format: "rgba32float",
        view: handle.createView()
      });
      tex = this.textures.get(id);
    }
    const bytesPerRow = width * 4 * 4;
    const alignedBytesPerRow = Math.ceil(bytesPerRow / 256) * 256;
    let uploadData = data;
    if (alignedBytesPerRow !== bytesPerRow) {
      const srcRowFloats = width * 4;
      const dstRowFloats = alignedBytesPerRow / 4;
      const paddedData = new Float32Array(dstRowFloats * height);
      for (let y = 0; y < height; y++) {
        paddedData.set(data.subarray(y * srcRowFloats, (y + 1) * srcRowFloats), y * dstRowFloats);
      }
      uploadData = paddedData;
    }
    device.queue.writeTexture(
      { texture: tex.handle },
      uploadData,
      { bytesPerRow: alignedBytesPerRow, rowsPerImage: height },
      { width, height }
    );
  }
  /**
   * Update a texture from an external source (video, image, canvas).
   * This is used for media input effects that need to display camera/video content.
   * @param {string} id - Texture ID
   * @param {HTMLVideoElement|HTMLImageElement|HTMLCanvasElement|ImageBitmap|VideoFrame} source - Borrowed media source
   * @param {object} [options] - Update options
   * @param {boolean} [options.flipY=true] - Whether to flip the Y axis
   * @param {CanvasRenderingContext2D} [options.context2d] - The source
   *   canvas's 2D context, when the caller holds one
   * @returns {{ width: number, height: number }} Source dimensions
   *
   * Must stay synchronous to match WebGL2Backend and the documented
   * CanvasRenderer contract: callers read `.width`/`.height` off the return
   * value to publish the source's intrinsic size (e.g. synth/media's
   * imageSize uniform). Declaring this `async` returned a Promise instead,
   * so those reads silently yielded undefined on WebGPU. Every write below
   * is a queue submission, so there is nothing to await.
   * VideoFrame crop, display size, rotation, color and alpha follow external
   * image copy semantics. The caller owns the frame and may close it after
   * submission returns; this method neither retains nor closes its handle.
   */
  updateTextureFromSource(id, source, options = {}) {
    let tex = this.textures.get(id);
    let width, height;
    if (typeof VideoFrame === "function" && source instanceof VideoFrame) {
      width = source.displayWidth;
      height = source.displayHeight;
    } else if (source instanceof HTMLVideoElement) {
      width = source.videoWidth;
      height = source.videoHeight;
    } else if (source instanceof HTMLImageElement) {
      width = source.naturalWidth || source.width;
      height = source.naturalHeight || source.height;
    } else if (source instanceof HTMLCanvasElement || source instanceof ImageBitmap) {
      width = source.width;
      height = source.height;
    } else {
      console.warn(`[updateTextureFromSource] Unknown source type for ${id}`);
      return { width: 0, height: 0 };
    }
    if (width === 0 || height === 0) {
      return { width: 0, height: 0 };
    }
    const flipY = options.flipY !== false;
    if (!tex || tex.width !== width || tex.height !== height) {
      if (tex) {
        tex.handle.destroy();
      }
      const texture = this.device.createTexture({
        size: { width, height, depthOrArrayLayers: 1 },
        format: "rgba8unorm",
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
      });
      const view = texture.createView();
      tex = {
        handle: texture,
        view,
        width,
        height,
        format: "rgba8",
        gpuFormat: "rgba8unorm",
        isExternal: true
      };
      this.textures.set(id, tex);
    }
    const context2d = options.context2d?.canvas === source ? options.context2d : null;
    if (context2d?.getContextAttributes?.().willReadFrequently) {
      const pixels = context2d.getImageData(0, 0, width, height).data;
      const rowBytes = width * 4;
      let data = pixels;
      if (flipY) {
        data = new Uint8Array(pixels.length);
        for (let row = 0; row < height; row++) {
          const from = (height - 1 - row) * rowBytes;
          data.set(pixels.subarray(from, from + rowBytes), row * rowBytes);
        }
      }
      this.device.queue.writeTexture(
        { texture: tex.handle },
        data,
        { bytesPerRow: rowBytes, rowsPerImage: height },
        { width, height }
      );
      return { width, height };
    }
    try {
      this.device.queue.copyExternalImageToTexture(
        { source, flipY },
        { texture: tex.handle },
        { width, height }
      );
    } catch (err) {
      if (!(source instanceof HTMLCanvasElement) || err?.name !== "OperationError") throw err;
      this.device.queue.writeTexture(
        { texture: tex.handle },
        new Uint8Array(width * height * 4),
        { bytesPerRow: width * 4, rowsPerImage: height },
        { width, height }
      );
    }
    return { width, height };
  }
  /**
   * Copy one texture to another (blit operation).
   * Used for surface copy operations.
   * @param {string} srcId - Source texture ID
   * @param {string} dstId - Destination texture ID
   */
  copyTexture(srcId, dstId) {
    const srcTex = this.textures.get(srcId);
    const dstTex = this.textures.get(dstId);
    if (!srcTex || !dstTex) {
      console.warn(`[copyTexture] Missing texture: src=${srcId} (${!!srcTex}), dst=${dstId} (${!!dstTex})`);
      return;
    }
    if (srcTex.width !== dstTex.width || srcTex.height !== dstTex.height || srcTex.mipLevels > 1 || dstTex.mipLevels > 1) {
      this.copyTextureScaled(srcId, dstId);
      return;
    }
    const commandEncoder = this.device.createCommandEncoder();
    commandEncoder.copyTextureToTexture(
      { texture: srcTex.handle },
      { texture: dstTex.handle },
      [srcTex.width, srcTex.height, 1]
    );
    this.device.queue.submit([commandEncoder.finish()]);
  }
  /**
   * Get or create a render pipeline for the shared resample shader.
   * Uses layout:'auto' so the fsMip variant (which ignores the dims uniform)
   * only binds its texture. Cached per gpu format + entry point.
   * @param {string} gpuFormat - Destination color attachment format
   * @param {string} entryPoint - 'fsMip' or 'fsScale'
   * @returns {GPURenderPipeline}
   */
  getResamplePipeline(gpuFormat, entryPoint) {
    const key = `${gpuFormat}|${entryPoint}`;
    let pipeline = this.resamplePipelines?.get(key);
    if (!pipeline) {
      if (!this.resamplePipelines) {
        this.resamplePipelines = /* @__PURE__ */ new Map();
        this.resampleModule = this.device.createShaderModule({ code: RESAMPLE_WGSL });
      }
      pipeline = this.device.createRenderPipeline({
        layout: "auto",
        vertex: { module: this.resampleModule, entryPoint: "vs" },
        fragment: {
          module: this.resampleModule,
          entryPoint,
          targets: [{ format: gpuFormat }]
        },
        primitive: { topology: "triangle-list" }
      });
      this.resamplePipelines.set(key, pipeline);
    }
    return pipeline;
  }
  /**
   * Copy one texture into another, resampling when the dimensions differ.
   * The destination must be a 2D renderable texture. If the source has a mip
   * chain, only level 0 is copied (chains are regenerated by generateMipmaps).
   * @param {string} srcId - Source texture id
   * @param {string} dstId - Destination texture id
   */
  copyTextureScaled(srcId, dstId) {
    const srcTex = this.textures.get(srcId);
    const dstTex = this.textures.get(dstId);
    if (!srcTex || !dstTex || dstTex.is3D) {
      console.warn(`[copyTextureScaled] Incompatible textures: src=${srcId}, dst=${dstId}`);
      return;
    }
    const srcView = srcTex.renderView || srcTex.view;
    const dstFormat = dstTex.gpuFormat || this.resolveFormat(dstTex.format || "rgba16float");
    const pipeline = this.getResamplePipeline(dstFormat, "fsScale");
    const dimsBuffer = this.device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
    this.device.queue.writeBuffer(dimsBuffer, 0, new Float32Array([
      srcTex.width,
      srcTex.height,
      dstTex.width,
      dstTex.height
    ]));
    const entries = [
      { binding: 0, resource: srcView },
      { binding: 1, resource: { buffer: dimsBuffer } }
    ];
    const encoder = this.device.createCommandEncoder();
    const renderPass = encoder.beginRenderPass({
      colorAttachments: [{
        view: dstTex.renderView || dstTex.view,
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    renderPass.setPipeline(pipeline);
    renderPass.setBindGroup(0, this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries
    }));
    renderPass.draw(3);
    renderPass.end();
    this.device.queue.submit([encoder.finish()]);
    dimsBuffer.destroy();
  }
  /**
   * Regenerate the mip chain of mipmapped 2D textures from level 0.
   * Called by the Pipeline after each frame's passes for every texture
   * authored with `mipmaps: true`. Each level renders a nearest blit
   * of the previous level into that level's single-mip view. Textures
   * without a mip chain are skipped.
   * @param {string[]} ids - Texture ids to regenerate
   */
  generateMipmaps(ids) {
    for (const id of ids) {
      const tex = this.textures.get(id);
      if (!tex || !tex.mipmaps || tex.is3D || !tex.mipViews) continue;
      const dstFormat = tex.gpuFormat || this.resolveFormat(tex.format || "rgba16float");
      const pipeline = this.getResamplePipeline(dstFormat, "fsMip");
      for (let level = 1; level < tex.mipLevels; level++) {
        if (!tex.mipBindGroups) tex.mipBindGroups = new Array(tex.mipLevels);
        let bindGroup = tex.mipBindGroups[level];
        if (!bindGroup) {
          bindGroup = this.device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: tex.mipViews[level - 1] }
            ]
          });
          tex.mipBindGroups[level] = bindGroup;
        }
        const encoder = this.device.createCommandEncoder();
        const renderPass = encoder.beginRenderPass({
          colorAttachments: [{
            view: tex.mipViews[level],
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: "clear",
            storeOp: "store"
          }]
        });
        renderPass.setPipeline(pipeline);
        renderPass.setViewport(0, 0, mipLevelSize2(tex.width, level), mipLevelSize2(tex.height, level), 0, 1);
        renderPass.setBindGroup(0, bindGroup);
        renderPass.draw(3);
        renderPass.end();
        this.device.queue.submit([encoder.finish()]);
      }
    }
  }
  /**
   * Clear a texture to transparent black.
   * Used to clear surfaces when chains are deleted.
   * @param {string} id - Texture ID
   */
  clearTexture(id) {
    const tex = this.textures.get(id);
    if (!tex) {
      return;
    }
    const commandEncoder = this.device.createCommandEncoder();
    const renderPass = commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: tex.renderView || tex.view,
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    renderPass.end();
    this.device.queue.submit([commandEncoder.finish()]);
  }
  /**
   * Record a missing render target as a structured diagnostic, matching the
   * WebGL2 backend. The console warning at each call site is unchanged; the
   * record is deduplicated per kind|output|pass so per-frame rendering
   * cannot grow it unboundedly.
   * @param {'mrt'|'storage-surface'|'copy-output'} kind
   * @param {string|null} outputId
   * @param {string|null} passId
   */
  _recordMissingRenderTarget(kind, outputId, passId) {
    if (!this._warnedMissingRenderTargets) this._warnedMissingRenderTargets = /* @__PURE__ */ new Set();
    const key = `${kind}|${outputId}|${passId}`;
    if (this._warnedMissingRenderTargets.has(key)) return;
    this._warnedMissingRenderTargets.add(key);
    this.diagnostics.add({
      code: DIAGNOSTIC_CODES.MISSING_RENDER_TARGET,
      backend: "webgpu",
      stage: "render",
      kind,
      pass: passId,
      output: outputId
    });
  }
  /**
   * Resolve the WGSL shader source from a program spec.
   * Looks for sources in order: wgsl, source, fragment (for render shaders)
   */
  resolveWGSLSource(spec) {
    if (spec.wgsl) return spec.wgsl;
    if (spec.source) return spec.source;
    if (spec.fragment && !spec.fragment.includes("#version")) {
      return spec.fragment;
    }
    return null;
  }
  async compileProgram(id, spec) {
    const source = this.resolveWGSLSource(spec);
    if (!source) {
      throw new ShaderDiagnostic({
        code: "ERR_NO_WGSL_SOURCE",
        backend: "webgpu",
        stage: "missing-source",
        program: id,
        detail: `No WGSL shader source found for program '${id}'. Available keys: ${Object.keys(spec).join(", ")}`
      });
    }
    const processedSource = this.injectDefines(source, spec.defines || {});
    const hasComputeEntry = /@compute\s/.test(processedSource);
    const hasFragmentEntry = /@fragment\s/.test(processedSource);
    const detectedEntryPoints = this.detectEntryPoints(processedSource);
    const enhancedSpec = {
      ...spec,
      fragmentEntryPoint: detectedEntryPoints.fragment || spec.fragmentEntryPoint,
      vertexEntryPoint: detectedEntryPoints.vertex || spec.vertexEntryPoint,
      computeEntryPoint: detectedEntryPoints.compute || spec.computeEntryPoint
    };
    if (hasComputeEntry && !hasFragmentEntry) {
      return this.compileComputeProgram(id, processedSource, enhancedSpec);
    }
    if (hasFragmentEntry) {
      return this.compileRenderProgram(id, processedSource, enhancedSpec);
    }
    return this.compileRenderProgram(id, processedSource, enhancedSpec);
  }
  /**
   * Detect entry point names from WGSL source.
   * Looks for @vertex fn name and @fragment fn name patterns.
   */
  detectEntryPoints(source) {
    const result = { vertex: null, fragment: null, compute: null };
    const vertexMatch = /@vertex\s*\n?\s*fn\s+(\w+)/.exec(source);
    if (vertexMatch) {
      result.vertex = vertexMatch[1];
    }
    const fragmentMatch = /@fragment\s*\n?\s*fn\s+(\w+)/.exec(source);
    if (fragmentMatch) {
      result.fragment = fragmentMatch[1];
    }
    const computeMatch = /@compute[^f]*fn\s+(\w+)/.exec(source);
    if (computeMatch) {
      result.compute = computeMatch[1];
    }
    return result;
  }
  /**
   * Parse which bindings are used by each entry point in a multi-entry-point shader.
   * Returns a Map of entryPoint -> Set of binding indices.
   */
  parseEntryPointBindings(source, bindings) {
    const entryPointBindings = /* @__PURE__ */ new Map();
    source = this.stripWGSLComments(source);
    const functionBodies = /* @__PURE__ */ new Map();
    const functionRegex = /\bfn\s+(\w+)\s*\(/g;
    let functionMatch;
    while ((functionMatch = functionRegex.exec(source)) !== null) {
      const parametersStart = functionRegex.lastIndex;
      let parametersEnd = parametersStart;
      let parentheses = 1;
      for (; parametersEnd < source.length && parentheses > 0; parametersEnd++) {
        if (source[parametersEnd] === "(") parentheses++;
        else if (source[parametersEnd] === ")") parentheses--;
      }
      if (parentheses !== 0) continue;
      const parameters = /* @__PURE__ */ new Set();
      const parameterSource = source.slice(parametersStart, parametersEnd - 1);
      const parameterRegex = /(?:^|,)\s*(?:@\w+\s*\([^)]*\)\s*)*([A-Za-z_]\w*)\s*:/g;
      for (const parameter of parameterSource.matchAll(parameterRegex)) parameters.add(parameter[1]);
      const openingBrace = source.indexOf("{", parametersEnd);
      if (openingBrace < 0) continue;
      const start = openingBrace + 1;
      let depth = 1;
      let end = start;
      for (; end < source.length && depth > 0; end++) {
        if (source[end] === "{") depth++;
        else if (source[end] === "}") depth--;
      }
      functionBodies.set(functionMatch[1], { body: source.slice(start, end - 1), parameters });
      functionRegex.lastIndex = end;
    }
    const bindingByName = new Map(bindings.map((binding) => [binding.name, binding.binding]));
    const analyzeBody = ({ body, parameters }) => {
      const tokens = body.match(/[A-Za-z_]\w*|\d+\w*|[{}().,:;<>]/g) || [];
      const scopes = [new Set(parameters)];
      const used = /* @__PURE__ */ new Set();
      const calls = /* @__PURE__ */ new Set();
      const forBodyOpens = /* @__PURE__ */ new Set();
      const forBodyDepths = [];
      const declarations = /* @__PURE__ */ new Set();
      const pendingDeclarations = [];
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token === ";") {
          for (const declaration of pendingDeclarations) declaration.scope.add(declaration.name);
          pendingDeclarations.length = 0;
          continue;
        }
        if (token === "for" && tokens[i + 1] === "(") {
          let parentheses = 0;
          let end = i + 1;
          for (; end < tokens.length; end++) {
            if (tokens[end] === "(") parentheses++;
            else if (tokens[end] === ")" && --parentheses === 0) break;
          }
          if (tokens[end + 1] === "{") {
            scopes.push(/* @__PURE__ */ new Set());
            forBodyOpens.add(end + 1);
          }
          continue;
        }
        if (token === "{") {
          scopes.push(/* @__PURE__ */ new Set());
          if (forBodyOpens.has(i)) forBodyDepths.push(scopes.length);
          continue;
        }
        if (token === "}") {
          const closingDepth = scopes.length;
          if (closingDepth > 1) scopes.pop();
          if (forBodyDepths.at(-1) === closingDepth) {
            scopes.pop();
            forBodyDepths.pop();
          }
          continue;
        }
        if (token === "let" || token === "var" || token === "const") {
          let nameIndex = i + 1;
          if (token === "var" && tokens[nameIndex] === "<") {
            let brackets = 1;
            for (nameIndex++; nameIndex < tokens.length && brackets > 0; nameIndex++) {
              if (tokens[nameIndex] === "<") brackets++;
              else if (tokens[nameIndex] === ">") brackets--;
            }
          }
          const localName = tokens[nameIndex];
          if (localName && /^[A-Za-z_]\w*$/.test(localName)) {
            declarations.add(nameIndex);
            pendingDeclarations.push({ name: localName, scope: scopes.at(-1) });
          }
        }
        if (declarations.has(i)) continue;
        if (bindingByName.has(token) && tokens[i - 1] !== "." && !scopes.some((scope) => scope.has(token))) used.add(bindingByName.get(token));
        if (functionBodies.has(token) && tokens[i + 1] === "(" && tokens[i - 1] !== ".") {
          calls.add(token);
        }
      }
      return { used, calls };
    };
    const entryPointRegex = /@(?:compute|vertex|fragment)[^f]*fn\s+(\w+)\s*\([^)]*\)[^{]*\{/g;
    let match;
    while ((match = entryPointRegex.exec(source)) !== null) {
      const entryPoint = match[1];
      const startIdx = match.index + match[0].length;
      let braceCount = 1;
      let endIdx = startIdx;
      for (let i = startIdx; i < source.length && braceCount > 0; i++) {
        if (source[i] === "{") braceCount++;
        else if (source[i] === "}") braceCount--;
        endIdx = i;
      }
      const reachable = [{
        body: source.slice(startIdx, endIdx),
        parameters: functionBodies.get(entryPoint)?.parameters || /* @__PURE__ */ new Set()
      }];
      const visited = /* @__PURE__ */ new Set([entryPoint]);
      const usedBindings = /* @__PURE__ */ new Set();
      for (let index = 0; index < reachable.length; index++) {
        const { used, calls } = analyzeBody(reachable[index]);
        for (const binding of used) usedBindings.add(binding);
        for (const name of calls) {
          if (visited.has(name)) continue;
          visited.add(name);
          reachable.push(functionBodies.get(name));
        }
      }
      entryPointBindings.set(entryPoint, usedBindings);
    }
    return entryPointBindings;
  }
  async compileComputeProgram(id, source, spec) {
    const module = this.device.createShaderModule({ code: source });
    const compilationInfo = await module.getCompilationInfo();
    const errors = compilationInfo.messages.filter((m) => m.type === "error");
    if (errors.length > 0) {
      throw new ShaderDiagnostic({
        code: "ERR_SHADER_COMPILE",
        backend: "webgpu",
        stage: "compile",
        program: id,
        detail: errors.map((e) => `Line ${e.lineNum}: ${e.message}`).join("\n"),
        messages: parseWebGPUCompilationMessages(errors),
        source
      });
    }
    const bindings = this.parseShaderBindings(source);
    const entryPoints = [];
    const entryPointRegex = /@compute[^f]*fn\s+(\w+)/g;
    let match;
    while ((match = entryPointRegex.exec(source)) !== null) {
      entryPoints.push(match[1]);
    }
    const entryPointBindings = this.parseEntryPointBindings(source, bindings);
    const pipelines = /* @__PURE__ */ new Map();
    const defaultEntryPoint = spec.computeEntryPoint || entryPoints[0] || "main";
    const defaultPipeline = this.device.createComputePipeline({
      layout: "auto",
      compute: {
        module,
        entryPoint: defaultEntryPoint
      }
    });
    pipelines.set(defaultEntryPoint, defaultPipeline);
    const programInfo = {
      module,
      pipeline: defaultPipeline,
      // Keep for backward compatibility
      pipelines,
      // Map of entry point -> pipeline
      isCompute: true,
      entryPoint: defaultEntryPoint,
      entryPoints,
      // All available entry points
      entryPointBindings,
      // Map of entry point -> Set of used binding indices
      bindings,
      // Store parsed bindings for bind group creation
      samplerTextureNames: this.parseSamplerTextureUses(source),
      // True if the source contains any `@binding` declarations at all,
      // even ones we filtered out as dead. Used by createBindGroup to
      // distinguish "modern shader, all bindings filtered as dead" (use
      // empty bind group) from "legacy shader, no bindings declared"
      // (fall back to legacy entry builder).
      _sourceHasBindings: this.hasShaderBindings(source),
      // Use definition-provided uniformLayout if available, fall back to shader parsing
      packedUniformLayout: spec.uniformLayout || this.parsePackedUniformLayout(source),
      // Minimum size of any var<uniform> struct in the shader (computed from
      // the source). The bind-group buffer must be at least this big or
      // Dawn rejects with "Binding size (X) is smaller than the minimum
      // binding size (Y)". Catches cases where the packed-layout parser
      // under-estimates because the shader only references a subset of slots.
      declaredUniformBufferSize: this.parseDeclaredUniformBufferSize(source)
    };
    this.programs.set(id, programInfo);
    return programInfo;
  }
  async compileRenderProgram(id, source, spec) {
    let bindings = this.parseShaderBindings(source);
    let sourceHasBindings = this.hasShaderBindings(source);
    const hasVertex = /@vertex\s/.test(source);
    const mainModule = this.device.createShaderModule({ code: source });
    const moduleInfo = await mainModule.getCompilationInfo();
    const moduleErrors = moduleInfo.messages.filter((m) => m.type === "error");
    if (moduleErrors.length > 0) {
      throw new ShaderDiagnostic({
        code: "ERR_SHADER_COMPILE",
        backend: "webgpu",
        stage: "compile",
        program: id,
        detail: moduleErrors.map((e) => `Line ${e.lineNum}: ${e.message}`).join("\n"),
        messages: parseWebGPUCompilationMessages(moduleErrors),
        source
      });
    }
    let vertexModule;
    let vertexEntryPoint;
    let vertexSource = "";
    let fragmentModule = mainModule;
    if (spec.vertexWGSL || spec.vertexWgsl) {
      vertexSource = spec.vertexWGSL || spec.vertexWgsl;
      vertexModule = this.device.createShaderModule({ code: vertexSource });
      const vertexInfo = await vertexModule.getCompilationInfo();
      const vertexErrors = vertexInfo.messages.filter((m) => m.type === "error");
      if (vertexErrors.length > 0) {
        throw new ShaderDiagnostic({
          code: "ERR_SHADER_COMPILE",
          backend: "webgpu",
          stage: "compile",
          program: id,
          detail: vertexErrors.map((e) => `Line ${e.lineNum}: ${e.message}`).join("\n"),
          messages: parseWebGPUCompilationMessages(vertexErrors),
          source: vertexSource
        });
      }
      vertexEntryPoint = spec.vertexEntryPoint || DEFAULT_VERTEX_ENTRY_POINT;
      const vertexBindings = this.parseShaderBindings(vertexSource);
      sourceHasBindings = sourceHasBindings || this.hasShaderBindings(vertexSource);
      if (vertexBindings.length > 0) {
        const bindingKey = (b) => `${b.group}:${b.binding}`;
        const existingKeys = new Set(bindings.map(bindingKey));
        for (const vb of vertexBindings) {
          if (!existingKeys.has(bindingKey(vb))) {
            bindings.push(vb);
          }
        }
        bindings.sort((a, b) => {
          if (a.group !== b.group) return a.group - b.group;
          return a.binding - b.binding;
        });
      }
    } else if (hasVertex) {
      vertexModule = mainModule;
      vertexEntryPoint = spec.vertexEntryPoint || DEFAULT_VERTEX_ENTRY_POINT;
    } else {
      vertexModule = this.getDefaultVertexModule();
      vertexEntryPoint = DEFAULT_VERTEX_ENTRY_POINT;
    }
    const fragmentEntryPoint = spec.fragmentEntryPoint || spec.entryPoint || DEFAULT_FRAGMENT_ENTRY_POINT;
    const outputFormat = this.resolveFormat(spec?.outputFormat || "rgba16float");
    const pipeline = this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module: vertexModule,
        entryPoint: vertexEntryPoint
      },
      fragment: {
        module: fragmentModule,
        entryPoint: fragmentEntryPoint,
        targets: [{
          format: outputFormat,
          blend: this.resolveBlendState(spec?.blend)
        }]
      },
      primitive: {
        topology: spec?.topology || "triangle-list"
      }
    });
    const pipelineCache = /* @__PURE__ */ new Map();
    const initialKey = this.getPipelineKey({
      topology: spec?.topology,
      blend: spec?.blend,
      format: outputFormat
    });
    pipelineCache.set(initialKey, pipeline);
    const programInfo = {
      module: fragmentModule,
      pipeline,
      isCompute: false,
      vertexModule,
      fragmentModule,
      vertexEntryPoint,
      fragmentEntryPoint,
      outputFormat,
      pipelineCache,
      bindings,
      // Store parsed bindings for bind group creation
      samplerTextureNames: this.parseSamplerTextureUses(source + "\n" + (vertexSource || "")),
      // See compileComputeProgram for what this flag is for.
      _sourceHasBindings: sourceHasBindings,
      // Use definition-provided uniformLayout if available, fall back to shader parsing
      packedUniformLayout: spec.uniformLayout || this.parsePackedUniformLayout(source),
      // Minimum size of any var<uniform> struct in the shader (computed from
      // the source). The bind-group buffer must be at least this big or
      // Dawn rejects with "Binding size (X) is smaller than the minimum
      // binding size (Y)". Catches cases where the packed-layout parser
      // under-estimates because the shader only references a subset of slots.
      declaredUniformBufferSize: this.parseDeclaredUniformBufferSize(source)
    };
    this.programs.set(id, programInfo);
    return programInfo;
  }
  /**
   * Parse the source for `var<uniform> name: StructName;` and return the
   * minimum byte size of the referenced struct, computed from its field
   * declarations. Handles `array<vec4<f32>, N>`, `array<f32, N>`, scalar
   * fields, and vector fields. Returns 0 if no struct is found.
   *
   * Used as a buffer-size floor in createUniformBuffer so the runtime never
   * allocates a uniform buffer smaller than the shader's declared struct,
   * which Dawn rejects.
   */
  parseDeclaredUniformBufferSize(source) {
    const bindingRegex = /var<uniform>\s+\w+\s*:\s*(\w+)\s*;/g;
    let largestSize = 0;
    let bindingMatch;
    while ((bindingMatch = bindingRegex.exec(source)) !== null) {
      const structName = bindingMatch[1];
      const body = extractWgslStructBody(source, structName);
      if (body === null) continue;
      const size = this.computeWgslStructSize(body);
      if (size > largestSize) largestSize = size;
    }
    return largestSize;
  }
  /**
   * Given the body of a WGSL struct (the contents inside the braces),
   * compute its minimum byte size following std140-compatible alignment
   * rules used by WebGPU uniform buffers.
   *
   * This is a defensive estimator — it errs toward larger sizes when in
   * doubt, since over-allocation is harmless but under-allocation causes
   * Dawn to reject the bind group.
   */
  computeWgslStructSize(body) {
    const cleaned = body.replace(/\/\/[^\n]*/g, "");
    const fields = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < cleaned.length; i++) {
      const c = cleaned[i];
      if (c === "<") depth++;
      else if (c === ">") depth--;
      else if ((c === "," || c === ";") && depth === 0) {
        const piece = cleaned.slice(start, i).trim();
        if (piece) fields.push(piece);
        start = i + 1;
      }
    }
    const tail = cleaned.slice(start).trim();
    if (tail) fields.push(tail);
    let offset = 0;
    let maxAlign = 4;
    for (const field of fields) {
      const colonIdx = field.indexOf(":");
      if (colonIdx < 0) continue;
      const typeExpr = field.slice(colonIdx + 1).trim();
      const { size, align } = this.computeWgslTypeSize(typeExpr);
      if (size === 0) continue;
      offset = Math.ceil(offset / align) * align;
      offset += size;
      if (align > maxAlign) maxAlign = align;
    }
    return Math.ceil(offset / maxAlign) * maxAlign;
  }
  /**
   * Compute size + alignment for a WGSL type expression. Returns
   * { size: 0, align: 4 } for unrecognized types.
   */
  computeWgslTypeSize(typeExpr) {
    const arrayMatch = /^array\s*<\s*(.+?)\s*,\s*(\d+)\s*>$/.exec(typeExpr);
    if (arrayMatch) {
      const elemType = arrayMatch[1];
      const count = parseInt(arrayMatch[2], 10);
      const elem = this.computeWgslTypeSize(elemType);
      const stride = Math.max(elem.size, 16);
      return { size: stride * count, align: Math.max(elem.align, 16) };
    }
    const t = typeExpr.replace(/\s+/g, "");
    const map = {
      "f32": { size: 4, align: 4 },
      "i32": { size: 4, align: 4 },
      "u32": { size: 4, align: 4 },
      "f16": { size: 2, align: 2 },
      "bool": { size: 4, align: 4 },
      "vec2<f32>": { size: 8, align: 8 },
      "vec2f": { size: 8, align: 8 },
      "vec2<i32>": { size: 8, align: 8 },
      "vec2i": { size: 8, align: 8 },
      "vec2<u32>": { size: 8, align: 8 },
      "vec2u": { size: 8, align: 8 },
      "vec3<f32>": { size: 12, align: 16 },
      "vec3f": { size: 12, align: 16 },
      "vec3<i32>": { size: 12, align: 16 },
      "vec3i": { size: 12, align: 16 },
      "vec3<u32>": { size: 12, align: 16 },
      "vec3u": { size: 12, align: 16 },
      "vec4<f32>": { size: 16, align: 16 },
      "vec4f": { size: 16, align: 16 },
      "vec4<i32>": { size: 16, align: 16 },
      "vec4i": { size: 16, align: 16 },
      "vec4<u32>": { size: 16, align: 16 },
      "vec4u": { size: 16, align: 16 },
      "mat3x3<f32>": { size: 48, align: 16 },
      "mat3x3f": { size: 48, align: 16 },
      "mat4x4<f32>": { size: 64, align: 16 },
      "mat4x4f": { size: 64, align: 16 }
    };
    return map[t] || { size: 0, align: 4 };
  }
  /**
   * Parse WGSL shader to extract packed uniform layout.
   *
   * Supports multiple patterns:
   * 1. Array-based: uniforms.data[N].xyz unpacking statements
   * 2. Named struct with comments: struct FooParams { field : vec4<f32>, // (name1, name2, name3, name4) }
   * 3. Named struct with params. prefix: let x = params.field.x; patterns
   *
   * Returns an array of {name, slot, components} sorted by slot then component offset.
   *
   * @param {string} source - WGSL shader source
   * @returns {Array<{name: string, slot: number, components: string}>|null}
   */
  parsePackedUniformLayout(source) {
    const byteLayout = this.parseWgslStructByteLayout(source);
    if (byteLayout && byteLayout.length > 0) {
      return { type: "byte", layout: byteLayout };
    }
    const namedStructLayout = this.parseNamedStructLayout(source);
    if (namedStructLayout && namedStructLayout.length > 0) {
      return namedStructLayout;
    }
    const paramsAccessLayout = this.parseParamsAccessLayout(source);
    if (paramsAccessLayout && paramsAccessLayout.length > 0) {
      return paramsAccessLayout;
    }
    if (!source.includes("uniforms.data[")) {
      return null;
    }
    const layout = [];
    const unpackRegex = /(?:let\s+)?(\w+)(?:\s*:\s*[^\n=]+)?\s*=\s*(?:max\s*\([^,]+,\s*)?(?:i32\s*\(\s*)?uniforms\.data\[(\d+)\]\.([xyzw]+)/g;
    let match;
    while ((match = unpackRegex.exec(source)) !== null) {
      const name = match[1];
      const slot = parseInt(match[2], 10);
      const components = match[3];
      layout.push({ name, slot, components });
    }
    if (layout.length === 0) {
      return null;
    }
    const componentOrder = { x: 0, y: 1, z: 2, w: 3 };
    layout.sort((a, b) => {
      if (a.slot !== b.slot) return a.slot - b.slot;
      return componentOrder[a.components[0]] - componentOrder[b.components[0]];
    });
    return layout;
  }
  /**
   * Parse WGSL struct layout with byte offsets for direct field access patterns.
   * Handles structs where fields are accessed as u.fieldName (not u.field.component).
   * Calculates proper WGSL alignment for each field.
   *
   * NOTE: This function skips structs that have comment annotations with component names
   * like `// (width, height, channels, frequency)` - those should be handled by
   * parseNamedStructLayout instead which maps individual uniform names to struct components.
   *
   * @param {string} source - WGSL shader source
   * @returns {Array<{name: string, offset: number, size: number, type: string}>|null}
   */
  parseWgslStructByteLayout(source) {
    const structRegex = /struct\s+(\w*(?:Params|Uniforms|Config|Settings))\s*\{([^}]+)\}/gi;
    const structMatch = structRegex.exec(source);
    if (!structMatch) {
      return null;
    }
    const structBody = structMatch[2];
    if (/\barray\s*</.test(structBody)) {
      return null;
    }
    if (/\/\/\s*\(\s*\w+(?:\s*,\s*\w+)+\s*\)/.test(structBody)) {
      return null;
    }
    const structName = structMatch[1];
    const bindingRegex = new RegExp(`var<uniform>\\s+(\\w+)\\s*:\\s*${structName}\\s*;`);
    const bindingMatch = bindingRegex.exec(source);
    if (!bindingMatch) {
      return null;
    }
    const uniformVarName = bindingMatch[1];
    const fieldRegex = /(\w+)\s*:\s*(f32|i32|u32|vec2f|vec3f|vec4f|vec2<f32>|vec3<f32>|vec4<f32>|vec2i|vec3i|vec4i|vec2<i32>|vec3<i32>|vec4<i32>|vec2u|vec3u|vec4u|vec2<u32>|vec3<u32>|vec4<u32>)/gi;
    const layout = [];
    let offset = 0;
    let maxAlign = 4;
    let fieldMatch;
    while ((fieldMatch = fieldRegex.exec(structBody)) !== null) {
      const fieldName = fieldMatch[1];
      const fieldType = fieldMatch[2].toLowerCase();
      const { size, align, baseType, components } = this.getWgslTypeInfo(fieldType);
      maxAlign = Math.max(maxAlign, align);
      offset = Math.ceil(offset / align) * align;
      if (fieldName.startsWith("_") || fieldName.toLowerCase().startsWith("pad")) {
        offset += size;
        continue;
      }
      layout.push({
        name: fieldName,
        offset,
        size,
        type: baseType,
        components
      });
      offset += size;
    }
    const structSize = Math.ceil(offset / maxAlign) * maxAlign;
    const usageRegex = new RegExp(`${uniformVarName}\\.(\\w+)`);
    if (!usageRegex.test(source)) {
      return null;
    }
    if (layout.length > 0) {
      layout.structSize = structSize;
      return layout;
    }
    return null;
  }
  /**
   * Get size, alignment, and type info for WGSL types.
   */
  getWgslTypeInfo(type) {
    const typeMap = {
      "f32": { size: 4, align: 4, baseType: "float", components: 1 },
      "i32": { size: 4, align: 4, baseType: "int", components: 1 },
      "u32": { size: 4, align: 4, baseType: "uint", components: 1 },
      "vec2f": { size: 8, align: 8, baseType: "float", components: 2 },
      "vec2<f32>": { size: 8, align: 8, baseType: "float", components: 2 },
      "vec3f": { size: 12, align: 16, baseType: "float", components: 3 },
      "vec3<f32>": { size: 12, align: 16, baseType: "float", components: 3 },
      "vec4f": { size: 16, align: 16, baseType: "float", components: 4 },
      "vec4<f32>": { size: 16, align: 16, baseType: "float", components: 4 },
      "vec2i": { size: 8, align: 8, baseType: "int", components: 2 },
      "vec2<i32>": { size: 8, align: 8, baseType: "int", components: 2 },
      "vec3i": { size: 12, align: 16, baseType: "int", components: 3 },
      "vec3<i32>": { size: 12, align: 16, baseType: "int", components: 3 },
      "vec4i": { size: 16, align: 16, baseType: "int", components: 4 },
      "vec4<i32>": { size: 16, align: 16, baseType: "int", components: 4 },
      "vec2u": { size: 8, align: 8, baseType: "uint", components: 2 },
      "vec2<u32>": { size: 8, align: 8, baseType: "uint", components: 2 },
      "vec3u": { size: 12, align: 16, baseType: "uint", components: 3 },
      "vec3<u32>": { size: 12, align: 16, baseType: "uint", components: 3 },
      "vec4u": { size: 16, align: 16, baseType: "uint", components: 4 },
      "vec4<u32>": { size: 16, align: 16, baseType: "uint", components: 4 }
    };
    return typeMap[type.toLowerCase()] || { size: 4, align: 4, baseType: "float", components: 1 };
  }
  /**
   * Parse WGSL struct definition with comment annotations to extract uniform layout.
   * Looks for patterns like:
   *   struct FooParams {
   *       dims_freq : vec4<f32>,  // (width, height, channels, frequency)
   *       settings : vec4<f32>,   // (octaves, displacement, splineOrder, _)
   *   }
   *
   * @param {string} source - WGSL shader source
   * @returns {Array<{name: string, slot: number, components: string}>|null}
   */
  parseNamedStructLayout(source) {
    const layout = [];
    const componentNames = ["x", "y", "z", "w"];
    const structRegex = /struct\s+(\w*(?:Params|Uniforms|Config|Settings))\s*\{([^}]+)\}/gi;
    let structMatch;
    while ((structMatch = structRegex.exec(source)) !== null) {
      const structBody = structMatch[2];
      let slot = 0;
      const fieldRegex = /(\w+)\s*:\s*(vec[234]<f32>|f32|i32|u32|array<[^>]+>)[^,;\n]*(?:,|;)?\s*(?:\/\/\s*\(([^)]+)\))?/gi;
      let fieldMatch;
      while ((fieldMatch = fieldRegex.exec(structBody)) !== null) {
        const fieldName = fieldMatch[1];
        const fieldType = fieldMatch[2];
        const commentNames = fieldMatch[3];
        let numComponents = 4;
        if (fieldType === "f32" || fieldType === "i32" || fieldType === "u32") {
          numComponents = 1;
        } else if (fieldType.startsWith("vec2")) {
          numComponents = 2;
        } else if (fieldType.startsWith("vec3")) {
          numComponents = 3;
        } else if (fieldType.startsWith("vec4")) {
          numComponents = 4;
        }
        if (commentNames) {
          const names = commentNames.split(",").map((n) => n.trim());
          for (let i = 0; i < Math.min(names.length, numComponents); i++) {
            const name = names[i];
            if (name && name !== "_" && !name.toLowerCase().startsWith("pad") && !name.toLowerCase().startsWith("unused") && !name.startsWith("_")) {
              layout.push({
                name,
                slot,
                components: componentNames[i]
              });
            }
          }
        } else {
          if (numComponents === 1) {
            layout.push({
              name: fieldName,
              slot,
              components: "x"
            });
          }
        }
        slot++;
      }
    }
    return layout.length > 0 ? layout : null;
  }
  /**
   * Parse WGSL shader for params.field.component access patterns.
   * Looks for patterns like:
   *   let frequency = params.dims_freq.w;
   *   let time = params.settings.y;
   *
   * This works with named structs by analyzing how fields are accessed.
   *
   * @param {string} source - WGSL shader source
   * @returns {Array<{name: string, slot: number, components: string}>|null}
   */
  parseParamsAccessLayout(source) {
    const layout = [];
    const fieldSlots = /* @__PURE__ */ new Map();
    const structRegex = /struct\s+\w*(?:Params|Uniforms|Config|Settings)\s*\{([^}]+)\}/gi;
    const structMatch = structRegex.exec(source);
    if (!structMatch) {
      return null;
    }
    const structBody = structMatch[1];
    const fieldOrderRegex = /(\w+)\s*:\s*(?:vec[234]<f32>|f32|i32|u32|array<[^>]+>)/gi;
    let slot = 0;
    let fieldMatch;
    while ((fieldMatch = fieldOrderRegex.exec(structBody)) !== null) {
      fieldSlots.set(fieldMatch[1], slot);
      slot++;
    }
    const accessRegex = /(?:let\s+)?(\w+)(?:\s*:\s*[^=\n]+)?\s*=\s*(?:i32\s*\(\s*)?params\.(\w+)\.([xyzw]+)/g;
    let accessMatch;
    while ((accessMatch = accessRegex.exec(source)) !== null) {
      const varName = accessMatch[1];
      const fieldName = accessMatch[2];
      const components = accessMatch[3];
      const fieldSlot = fieldSlots.get(fieldName);
      if (fieldSlot !== void 0) {
        layout.push({
          name: varName,
          slot: fieldSlot,
          components
        });
      }
    }
    const componentOrder = { x: 0, y: 1, z: 2, w: 3 };
    layout.sort((a, b) => {
      if (a.slot !== b.slot) return a.slot - b.slot;
      return componentOrder[a.components[0]] - componentOrder[b.components[0]];
    });
    return layout.length > 0 ? layout : null;
  }
  /**
   * Parse WGSL shader source to extract binding declarations.
   * Returns an array of binding info objects sorted by binding index.
   *
   * @param {string} source - WGSL shader source
   * @returns {Array<{binding: number, group: number, type: string, name: string}>}
   */
  parseShaderBindings(source) {
    const bindings = [];
    const sourceNoComments = this.stripWGSLComments(source);
    const bindingRegex = /@group\s*\(\s*(\d+)\s*\)\s*@binding\s*\(\s*(\d+)\s*\)\s*var(?:<([^>]+)>)?\s+(\w+)\s*:\s*([^;]+)/g;
    let match;
    while ((match = bindingRegex.exec(sourceNoComments)) !== null) {
      const group = parseInt(match[1], 10);
      const binding = parseInt(match[2], 10);
      const storage = match[3] || "";
      const name = match[4];
      const typeDecl = match[5].trim();
      let bindingType = "unknown";
      if (typeDecl.includes("texture_storage_2d") || typeDecl.includes("texture_storage_3d")) {
        bindingType = "storage_texture";
      } else if (typeDecl.includes("texture_2d") || typeDecl.includes("texture_3d")) {
        bindingType = "texture";
      } else if (typeDecl === "sampler") {
        bindingType = "sampler";
      } else if (storage.includes("uniform")) {
        bindingType = "uniform";
      } else if (storage.includes("storage")) {
        bindingType = "storage";
      }
      bindings.push({
        group,
        binding,
        type: bindingType,
        name,
        storage,
        typeDecl
      });
    }
    const filtered = bindings.filter((b) => {
      if (b.type === "storage_texture" || b.type === "storage") return true;
      const re = new RegExp(`\\b${b.name}\\b`, "g");
      const count = (sourceNoComments.match(re) || []).length;
      return count > 1;
    });
    filtered.sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group;
      return a.binding - b.binding;
    });
    return filtered;
  }
  /**
   * Cache the texture associated with each sampler at compile time. WGSL
   * binding declarations have no required order, so the actual sampling
   * calls determine which texture's authored filter applies. A sampler used
   * with multiple textures has no single inferred filter; callers retain
   * their existing default or provide an explicit samplerTypes override.
   */
  parseSamplerTextureUses(source) {
    const clean = this.stripWGSLComments(source);
    const names = /* @__PURE__ */ new Map();
    const samples = /\btextureSample\w*\s*\(\s*(\w+)\s*,\s*(\w+)\s*,/g;
    let match;
    while ((match = samples.exec(clean)) !== null) {
      const textureName = match[1];
      const samplerName = match[2];
      if (!names.has(samplerName)) names.set(samplerName, textureName);
      else if (names.get(samplerName) !== textureName) names.set(samplerName, null);
    }
    return names;
  }
  hasShaderBindings(source) {
    return /@binding\s*\(/.test(this.stripWGSLComments(source));
  }
  stripWGSLComments(source) {
    let stripped = "";
    let blockDepth = 0;
    for (let i = 0; i < source.length; ) {
      const char = source[i];
      const next = source[i + 1];
      if (blockDepth > 0) {
        if (char === "/" && next === "*") {
          stripped += "  ";
          blockDepth++;
          i += 2;
        } else if (char === "*" && next === "/") {
          stripped += "  ";
          blockDepth--;
          i += 2;
        } else {
          stripped += char === "\n" ? "\n" : " ";
          i++;
        }
      } else if (char === "/" && next === "/") {
        stripped += "  ";
        i += 2;
        while (i < source.length && source[i] !== "\n") {
          stripped += " ";
          i++;
        }
      } else if (char === "/" && next === "*") {
        stripped += "  ";
        blockDepth = 1;
        i += 2;
      } else {
        stripped += char;
        i++;
      }
    }
    return stripped;
  }
  getDefaultVertexModule() {
    if (!this.defaultVertexModule) {
      this.defaultVertexModule = this.device.createShaderModule({
        code: DEFAULT_VERTEX_SHADER_WGSL
      });
    }
    return this.defaultVertexModule;
  }
  injectDefines(source, defines) {
    if (!defines || Object.keys(defines).length === 0) {
      return source;
    }
    let injected = "";
    for (const [key, value] of Object.entries(defines)) {
      if (typeof value === "boolean") {
        injected += `const ${key}: bool = ${value};
`;
      } else if (typeof value === "number") {
        if (Number.isInteger(value)) {
          injected += `const ${key}: i32 = ${value};
`;
        } else {
          injected += `const ${key}: f32 = ${value};
`;
        }
      } else {
        injected += `const ${key} = ${value};
`;
      }
    }
    return injected + source;
  }
  executePass(pass, state) {
    const program = this.programs.get(pass.program);
    if (!program) {
      throw {
        code: "ERR_PROGRAM_NOT_FOUND",
        pass: pass.id,
        program: pass.program
      };
    }
    if (program.isCompute) {
      this.executeComputePass(pass, program, state);
    } else {
      this.executeRenderPass(pass, program, state);
    }
  }
  executeRenderPass(pass, program, state) {
    const outputKeys = Object.keys(pass.outputs || {});
    const isMRT = pass.drawBuffers > 1 || outputKeys.length > 1;
    if (isMRT) {
      this.executeMRTRenderPass(pass, program, state, outputKeys);
      return;
    }
    let outputId = pass.outputs.color || Object.values(pass.outputs)[0];
    const outputSurfaceName = this.parseGlobalName(outputId);
    if (outputSurfaceName) {
      if (state.writeSurfaces && state.writeSurfaces[outputSurfaceName]) {
        outputId = state.writeSurfaces[outputSurfaceName];
      }
    }
    let outputTex = this.textures.get(outputId) || state.surfaces?.[outputId];
    let targetView = outputTex?.renderView || outputTex?.view;
    if (!outputTex && outputId === "screen" && this.context) {
      const currentTexture = this.context.getCurrentTexture();
      outputTex = {
        handle: currentTexture,
        view: currentTexture.createView(),
        width: this.context.canvas?.width,
        height: this.context.canvas?.height,
        format: this.canvasFormat,
        gpuFormat: this.canvasFormat
      };
      targetView = outputTex.view;
    }
    if (!outputTex) {
      throw {
        code: "ERR_TEXTURE_NOT_FOUND",
        pass: pass.id,
        texture: outputId
      };
    }
    const viewport = this.resolveViewport(pass, outputTex);
    const colorAttachment = {
      view: targetView,
      clearValue: { r: 0, g: 0, b: 0, a: 0 },
      loadOp: pass.clear ? "clear" : "load",
      storeOp: "store"
    };
    const resolvedFormat = outputTex.gpuFormat || outputTex.format || program.outputFormat;
    const is3DPass = pass.drawMode === "triangles";
    let pipeline;
    let renderPassDescriptor;
    if (is3DPass) {
      const depthTex = this.getDepthTexture(outputTex.width, outputTex.height);
      renderPassDescriptor = {
        colorAttachments: [colorAttachment],
        depthStencilAttachment: {
          view: depthTex.createView(),
          depthClearValue: 1,
          depthLoadOp: "clear",
          depthStoreOp: "store"
        }
      };
      pipeline = this.resolve3DRenderPipeline(program, {
        blend: pass.blend,
        format: resolvedFormat
      });
    } else {
      renderPassDescriptor = { colorAttachments: [colorAttachment] };
      pipeline = this.resolveRenderPipeline(program, {
        blend: pass.blend,
        topology: pass.drawMode === "points" ? "point-list" : "triangle-list",
        format: resolvedFormat
      });
    }
    const passEncoder = this.commandEncoder.beginRenderPass(renderPassDescriptor);
    const bindGroup = this.createBindGroup(pass, program, state, pipeline);
    passEncoder.setPipeline(pipeline);
    passEncoder.setBindGroup(0, bindGroup);
    if (viewport) {
      passEncoder.setViewport(viewport.x, viewport.y, viewport.w, viewport.h, 0, 1);
    }
    if (pass.drawMode === "points") {
      const count = this.resolvePointCount(pass, state, outputId, outputTex);
      passEncoder.draw(count, 1, 0, 0);
    } else if (pass.drawMode === "billboards") {
      const count = this.resolvePointCount(pass, state, outputId, outputTex);
      passEncoder.draw(count * 6, 1, 0, 0);
    } else if (pass.drawMode === "triangles") {
      const count = this.resolveMeshVertexCount(pass, state, outputTex);
      passEncoder.draw(count, 1, 0, 0);
    } else {
      passEncoder.draw(3, 1, 0, 0);
    }
    passEncoder.end();
  }
  /**
   * Execute a render pass with Multiple Render Targets (MRT)
   * Used for agent simulation passes that output to multiple state textures
   */
  executeMRTRenderPass(pass, program, state, outputKeys) {
    const colorAttachments = [];
    const formats = [];
    let viewportTex = null;
    for (const outputKey of outputKeys) {
      let outputId = pass.outputs[outputKey];
      const outputSurfaceName = this.parseGlobalName(outputId);
      if (outputSurfaceName) {
        if (state.writeSurfaces && state.writeSurfaces[outputSurfaceName]) {
          outputId = state.writeSurfaces[outputSurfaceName];
        }
      }
      const tex = this.textures.get(outputId) || state.surfaces?.[outputId];
      if (!tex) {
        console.warn(`[executeMRTRenderPass] Texture not found for ${outputId} in pass ${pass.id}`);
        this._recordMissingRenderTarget("mrt", outputId, pass.id ?? null);
        continue;
      }
      if (!viewportTex) viewportTex = tex;
      const resolvedFormat = tex.gpuFormat || this.resolveFormat(tex.format || "rgba16float");
      formats.push(resolvedFormat);
      colorAttachments.push({
        view: tex.renderView || tex.view,
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: pass.clear ? "clear" : "load",
        storeOp: "store"
      });
    }
    if (colorAttachments.length === 0) {
      throw {
        code: "ERR_NO_MRT_OUTPUTS",
        pass: pass.id
      };
    }
    const pipeline = this.resolveMRTRenderPipeline(program, {
      blend: pass.blend,
      topology: pass.drawMode === "points" ? "point-list" : "triangle-list",
      formats
    });
    const passEncoder = this.commandEncoder.beginRenderPass({
      colorAttachments
    });
    const viewport = this.resolveViewport(pass, viewportTex);
    if (viewport) {
      passEncoder.setViewport(viewport.x, viewport.y, viewport.w, viewport.h, 0, 1);
    }
    const bindGroup = this.createBindGroup(pass, program, state, pipeline);
    passEncoder.setPipeline(pipeline);
    passEncoder.setBindGroup(0, bindGroup);
    if (pass.drawMode === "points") {
      const count = this.resolvePointCount(pass, state, null, viewportTex);
      passEncoder.draw(count, 1, 0, 0);
    } else if (pass.drawMode === "billboards") {
      const count = this.resolvePointCount(pass, state, null, viewportTex);
      passEncoder.draw(count * 6, 1, 0, 0);
    } else if (pass.drawMode === "triangles") {
      const count = this.resolveMeshVertexCount(pass, state, viewportTex);
      passEncoder.draw(count, 1, 0, 0);
    } else {
      passEncoder.draw(3, 1, 0, 0);
    }
    passEncoder.end();
  }
  /**
   * Get or create a render pipeline with multiple render targets
   */
  resolveMRTRenderPipeline(program, { blend, topology, formats }) {
    const key = `mrt_${topology || "triangle-list"}_${formats.join("_")}_${blend ? JSON.stringify(blend) : "noblend"}`;
    if (!program.pipelineCache.has(key)) {
      const targets = formats.map((format) => ({
        format,
        blend: this.resolveBlendState(blend)
      }));
      const pipeline = this.device.createRenderPipeline({
        layout: "auto",
        vertex: {
          module: program.vertexModule || this.getDefaultVertexModule(),
          entryPoint: program.vertexEntryPoint || DEFAULT_VERTEX_ENTRY_POINT
        },
        fragment: {
          module: program.fragmentModule || program.module,
          entryPoint: program.fragmentEntryPoint || DEFAULT_FRAGMENT_ENTRY_POINT,
          targets
        },
        primitive: {
          topology: topology || "triangle-list"
        }
      });
      program.pipelineCache.set(key, pipeline);
    }
    return program.pipelineCache.get(key);
  }
  /**
   * Get or create a depth texture for 3D mesh rendering.
   * @param {number} width - Required width
   * @param {number} height - Required height
   * @returns {GPUTexture} - Depth texture for mesh rendering
   */
  getDepthTexture(width, height) {
    if (!this.depthTextures) this.depthTextures = /* @__PURE__ */ new Map();
    const key = `${width}x${height}`;
    let depthTexture = this.depthTextures.get(key);
    if (depthTexture) {
      this.depthTextures.delete(key);
      this.depthTextures.set(key, depthTexture);
      return depthTexture;
    }
    depthTexture = this.device.createTexture({
      size: { width, height, depthOrArrayLayers: 1 },
      format: "depth24plus",
      usage: GPUTextureUsage.RENDER_ATTACHMENT
    });
    this.depthTextures.set(key, depthTexture);
    while (this.depthTextures.size > DEPTH_TEXTURE_CACHE_LIMIT) {
      const oldestKey = this.depthTextures.keys().next().value;
      const evicted = this.depthTextures.get(oldestKey);
      this.depthTextures.delete(oldestKey);
      this.retireDepthTexture(evicted);
    }
    return depthTexture;
  }
  /**
   * Get or create a render pipeline for 3D mesh rendering with depth test and back-face culling.
   */
  resolve3DRenderPipeline(program, { blend, format }) {
    const key = `3d|${format || "rgba16float"}|${blend ? JSON.stringify(blend) : "noblend"}`;
    if (!program.pipelineCache.has(key)) {
      const pipeline = this.device.createRenderPipeline({
        layout: "auto",
        vertex: {
          module: program.vertexModule || this.getDefaultVertexModule(),
          entryPoint: program.vertexEntryPoint || DEFAULT_VERTEX_ENTRY_POINT
        },
        fragment: {
          module: program.fragmentModule || program.module,
          entryPoint: program.fragmentEntryPoint || DEFAULT_FRAGMENT_ENTRY_POINT,
          targets: [{
            format: format || program.outputFormat || "rgba16float",
            blend: this.resolveBlendState(blend)
          }]
        },
        primitive: {
          topology: "triangle-list",
          cullMode: "back",
          // 'cw' because WGSL shader flips Y which reverses winding order
          frontFace: "cw"
        },
        depthStencil: {
          format: "depth24plus",
          depthWriteEnabled: true,
          depthCompare: "less"
        }
      });
      program.pipelineCache.set(key, pipeline);
    }
    return program.pipelineCache.get(key);
  }
  resolveRenderPipeline(program, { blend, topology, format }) {
    const key = this.getPipelineKey({ blend, topology, format });
    if (!program.pipelineCache.has(key)) {
      const pipeline = this.device.createRenderPipeline({
        layout: "auto",
        vertex: {
          module: program.vertexModule || this.getDefaultVertexModule(),
          entryPoint: program.vertexEntryPoint || DEFAULT_VERTEX_ENTRY_POINT
        },
        fragment: {
          module: program.fragmentModule || program.module,
          entryPoint: program.fragmentEntryPoint || DEFAULT_FRAGMENT_ENTRY_POINT,
          targets: [{
            format: format || program.outputFormat || "rgba16float",
            blend: this.resolveBlendState(blend)
          }]
        },
        primitive: {
          topology: topology || "triangle-list"
        }
      });
      program.pipelineCache.set(key, pipeline);
    }
    return program.pipelineCache.get(key);
  }
  getPipelineKey({ blend, topology, format }) {
    const blendKey = blend ? JSON.stringify(blend) : "noblend";
    const topoKey = topology || "triangle-list";
    return `${topoKey}|${blendKey}|${format || "rgba16float"}`;
  }
  resolveBlendState(blend) {
    if (!blend) return void 0;
    const defaultBlend = {
      color: { srcFactor: "one", dstFactor: "one", operation: "add" },
      alpha: { srcFactor: "one", dstFactor: "one", operation: "add" }
    };
    if (Array.isArray(blend)) {
      const [srcFactor, dstFactor] = blend;
      const toFactor = (factor) => {
        if (typeof factor === "string") {
          const normalized = factor.toLowerCase().replace(/_/g, "-");
          switch (normalized) {
            case "src-color":
              return "src";
            case "dst-color":
              return "dst";
            case "one-minus-src-color":
              return "one-minus-src";
            case "one-minus-dst-color":
              return "one-minus-dst";
            default:
              return normalized;
          }
        }
        return null;
      };
      const resolvedSrc = toFactor(srcFactor) || defaultBlend.color.srcFactor;
      const resolvedDst = toFactor(dstFactor) || defaultBlend.color.dstFactor;
      return {
        color: { srcFactor: resolvedSrc, dstFactor: resolvedDst, operation: "add" },
        alpha: { srcFactor: resolvedSrc, dstFactor: resolvedDst, operation: "add" }
      };
    }
    return defaultBlend;
  }
  resolveViewport(pass, tex) {
    const viewport = pass.viewportResolved || pass.viewport;
    if (viewport) {
      return { x: viewport.x, y: viewport.y, w: viewport.w, h: viewport.h };
    }
    if (tex?.width && tex?.height) {
      return { x: 0, y: 0, w: tex.width, h: tex.height };
    }
    if (this.context?.canvas) {
      return { x: 0, y: 0, w: this.context.canvas.width, h: this.context.canvas.height };
    }
    return null;
  }
  resolvePointCount(pass, state, outputId, outputTex) {
    let count = pass.count || 1e3;
    if (count === "auto" || count === "screen" || count === "input") {
      let refTex = null;
      if (count === "input" && pass.inputs) {
        const stateInputId = pass.inputs.xyzTex || pass.inputs.inputTex;
        if (stateInputId) {
          const surfaceName = this.parseGlobalName(stateInputId);
          if (surfaceName) {
            refTex = state.surfaces?.[surfaceName];
          } else {
            refTex = this.textures.get(stateInputId);
          }
        }
      } else {
        refTex = outputTex || this.textures.get(outputId);
      }
      if (refTex && refTex.width && refTex.height) {
        count = refTex.width * refTex.height;
      } else if (this.context?.canvas) {
        count = this.context.canvas.width * this.context.canvas.height;
      }
    }
    return count;
  }
  /**
   * Resolve vertex count for mesh triangle draw mode.
   * Derives count from mesh position texture dimensions or explicit count.
   */
  resolveMeshVertexCount(pass, state) {
    let count = pass.count || 3;
    if (pass.countUniform) {
      const uniformName = pass.countUniform;
      let uniformValue = pass.uniforms?.[uniformName];
      if (uniformValue === void 0) {
        uniformValue = state.globalUniforms?.[uniformName];
      }
      if (typeof uniformValue === "number" && uniformValue > 0) {
        count = uniformValue;
        return count;
      }
    }
    if (count === "auto" || count === "screen" || count === "input" || count <= 0) {
      let refTex = null;
      if (pass.inputs) {
        const meshInputId = pass.inputs.meshPositions || pass.inputs.inputTex;
        if (meshInputId) {
          refTex = this.textures.get(meshInputId);
          if (!refTex) {
            const unscopedId = meshInputId.replace(/_chain_\d+$/, "");
            if (unscopedId !== meshInputId) {
              refTex = this.textures.get(unscopedId);
            }
          }
          if (!refTex) {
            const surfaceName = this.parseGlobalName(meshInputId);
            if (surfaceName) {
              refTex = state.surfaces?.[surfaceName];
            }
          }
        }
      }
      if (refTex && refTex.width && refTex.height) {
        count = refTex.width * refTex.height;
      } else {
        count = 3;
      }
    }
    return count;
  }
  /**
   * Get or create a compute pipeline for a specific entry point.
   * Supports multi-entry-point shaders like blur (downsample_main, upsample_main).
   */
  getComputePipeline(program, entryPoint) {
    const targetEntryPoint = entryPoint || program.entryPoint || "main";
    if (program.pipelines?.has(targetEntryPoint)) {
      return program.pipelines.get(targetEntryPoint);
    }
    const pipeline = this.device.createComputePipeline({
      layout: "auto",
      compute: {
        module: program.module,
        entryPoint: targetEntryPoint
      }
    });
    if (program.pipelines) {
      program.pipelines.set(targetEntryPoint, pipeline);
    }
    return pipeline;
  }
  executeComputePass(pass, program, state) {
    const pipeline = this.getComputePipeline(program, pass.entryPoint);
    const bindGroup = this.createBindGroup(pass, program, state, pipeline);
    const workgroups = this.resolveWorkgroups(pass, state);
    const passEncoder = this.commandEncoder.beginComputePass();
    passEncoder.setPipeline(pipeline);
    passEncoder.setBindGroup(0, bindGroup);
    passEncoder.dispatchWorkgroups(workgroups[0], workgroups[1], workgroups[2]);
    passEncoder.end();
    const outputBufferBinding = program.bindings?.find(
      (b) => (b.name === "output_buffer" || b.name === "outputBuffer") && b.type === "storage"
    );
    if (outputBufferBinding && pass.outputs) {
      const outputId = pass.outputs.color || pass.outputs.fragColor || Object.values(pass.outputs)[0];
      if (outputId) {
        this.copyBufferToTexture(state, outputId, outputBufferBinding.name);
      }
    }
  }
  resolveWorkgroups(pass, state) {
    if (pass.workgroups) {
      return pass.workgroups;
    }
    if (pass.size) {
      const { x = pass.size.width, y = pass.size.height, z = pass.size.depth || 1 } = pass.size;
      if (x && y) {
        return [x, y, z];
      }
    }
    const outputId = pass.outputs?.color || Object.values(pass.outputs || {})[0];
    const output = outputId ? this.textures.get(outputId) : null;
    if (output) {
      return [
        Math.ceil(output.width / 8),
        Math.ceil(output.height / 8),
        1
      ];
    }
    const width = state?.screenWidth;
    const height = state?.screenHeight;
    if (width && height) {
      return [
        Math.ceil(width / 8),
        Math.ceil(height / 8),
        1
      ];
    }
    throw {
      code: "ERR_COMPUTE_DISPATCH_UNRESOLVED",
      pass: pass.id,
      detail: "Compute dispatch dimensions could not be inferred"
    };
  }
  /**
   * Create a bind group for a pass.
   *
   * Uses the parsed shader bindings to create entries that match what the shader expects.
   * This handles the various binding conventions used in existing WGSL shaders:
   * - Individual uniform bindings (one per uniform variable)
   * - Texture + sampler pairs
   * - Uniform buffer structs
   * @param {Object} pipeline - Optional resolved pipeline to use for layout (for topology variants)
   */
  createBindGroup(pass, program, state, pipeline = null) {
    const entries = [];
    let bindings = program.bindings || [];
    const targetPipeline = pipeline || program.pipeline;
    if (pass.entryPoint && program.isCompute) {
      const neededBindingNames = /* @__PURE__ */ new Set();
      if (pass.inputs) {
        for (const inputName of Object.keys(pass.inputs)) {
          neededBindingNames.add(inputName);
        }
      }
      if (pass.outputs) {
        for (const outputName of Object.keys(pass.outputs)) {
          neededBindingNames.add(outputName);
        }
      }
      const usedBindings = program.entryPointBindings?.get(pass.entryPoint);
      if (pass.storageTextures) {
        for (const storageName of Object.keys(pass.storageTextures)) {
          const binding = bindings.find((b) => b.name === storageName && b.type === "storage_texture");
          if (binding && (!usedBindings || usedBindings.has(binding.binding))) {
            neededBindingNames.add(storageName);
          }
        }
      }
      neededBindingNames.add("params");
      for (const binding of bindings) {
        if (binding.type === "storage") {
          neededBindingNames.add(binding.name);
        }
      }
      bindings = bindings.filter((b) => neededBindingNames.has(b.name));
    }
    const getUniform = (name) => {
      if (pass.uniforms && name in pass.uniforms) {
        return pass.uniforms[name];
      }
      if (state.globalUniforms && name in state.globalUniforms) {
        return state.globalUniforms[name];
      }
      return void 0;
    };
    const textureMap = /* @__PURE__ */ new Map();
    if (pass.inputs) {
      for (const [inputName, texId] of Object.entries(pass.inputs)) {
        let textureView;
        const surfaceName = this.parseGlobalName(texId);
        const unscopedMeshId = typeof texId === "string" ? texId.replace(/_chain_\d+$/, "") : texId;
        const isMeshData = typeof unscopedMeshId === "string" && /^global_mesh\d+_(?:positions|normals|uvs)$/.test(unscopedMeshId);
        if (isMeshData) {
          const meshTex = this.textures.get(texId) || this.textures.get(unscopedMeshId);
          textureView = meshTex?.view;
        } else if (surfaceName) {
          const surfaceObj = state.surfaces?.[surfaceName];
          if (surfaceObj?.view) {
            textureView = surfaceObj.view;
          } else {
            let tex = this.textures.get(texId);
            if (!tex) {
              const unscopedId = texId.replace(/_chain_\d+$/, "");
              if (unscopedId !== texId) {
                tex = this.textures.get(unscopedId);
              }
            }
            textureView = tex?.view;
          }
        } else {
          const tex = this.textures.get(texId);
          textureView = tex?.view;
        }
        if (textureView) {
          textureMap.set(inputName, textureView);
          if (inputName === "inputTex") {
            textureMap.set("tex0", textureView);
            textureMap.set("inputColor", textureView);
          }
        }
      }
    }
    const inputSamplerDefault = pass.inputs && Object.values(pass.inputs).some((texId) => {
      const t = this.textures.get(texId) || (typeof texId === "string" ? this.textures.get(texId.replace(/_chain_\d+$/, "")) : null);
      return t?.isExternal === true;
    }) ? "default" : pass.inputs && Object.values(pass.inputs).some((texId) => {
      const t = this.textures.get(texId) || (typeof texId === "string" ? this.textures.get(texId.replace(/_chain_\d+$/, "")) : null);
      return t?.mipmaps === true;
    }) ? "mipmap" : "nearest";
    for (const binding of bindings) {
      if (binding.group !== 0) continue;
      const entry = { binding: binding.binding };
      if (binding.type === "texture") {
        let view = textureMap.get(binding.name);
        if (!view) {
          if (binding.name.startsWith("tex")) {
            const idx = parseInt(binding.name.slice(3), 10);
            const inputKeys = Object.keys(pass.inputs || {});
            if (!isNaN(idx) && idx < inputKeys.length) {
              view = textureMap.get(inputKeys[idx]);
            }
          }
        }
        if (!view) {
          view = this.dummyTextureView;
        }
        if (view) {
          entry.resource = view;
          entries.push(entry);
        }
      } else if (binding.type === "sampler") {
        let samplerType = pass.samplerTypes?.[binding.name];
        if (!samplerType) {
          const sampledName = program.samplerTextureNames?.get(binding.name);
          const texId = pass.inputs?.[sampledName];
          const sampledTexture = this.textures.get(texId) || (typeof texId === "string" ? this.textures.get(texId.replace(/_chain_\d+$/, "")) : null);
          samplerType = sampledTexture?.is3D ? sampledTexture.filter === "nearest" ? "nearest" : "default" : inputSamplerDefault;
        }
        entry.resource = this.samplers.get(samplerType) || this.samplers.get("default");
        entries.push(entry);
      } else if (binding.type === "uniform") {
        const isStruct = binding.typeDecl && !binding.typeDecl.includes("<") && binding.typeDecl !== "f32" && binding.typeDecl !== "i32" && binding.typeDecl !== "u32" && binding.typeDecl !== "bool" && !binding.typeDecl.startsWith("vec") && !binding.typeDecl.startsWith("mat");
        if (isStruct) {
          const uniformBuffer = this.createUniformBuffer(pass, state, program);
          if (uniformBuffer) {
            entry.resource = { buffer: uniformBuffer };
            entries.push(entry);
          }
        } else {
          let value = getUniform(binding.name);
          if (value === void 0 || value === null || typeof value !== "number" && typeof value !== "boolean" && !Array.isArray(value) && !(value instanceof Float32Array)) {
            if (binding.typeDecl === "i32" || binding.typeDecl === "u32") {
              value = 0;
            } else if (binding.typeDecl.startsWith("vec2")) {
              value = [0, 0];
            } else if (binding.typeDecl.startsWith("vec3")) {
              value = [0, 0, 0];
            } else if (binding.typeDecl.startsWith("vec4")) {
              value = [0, 0, 0, 0];
            } else if (binding.typeDecl.startsWith("array<")) {
              const m = binding.typeDecl.match(/^array<\s*([^,>]+(?:<[^>]+>)?)\s*,\s*(\d+)\s*>/);
              if (m) {
                const elemType = m[1].trim();
                const count = parseInt(m[2], 10);
                let stride = 16;
                if (elemType === "f32" || elemType === "i32" || elemType === "u32") stride = 4;
                else if (elemType.startsWith("vec2")) stride = 8;
                else if (elemType.startsWith("vec3") || elemType.startsWith("vec4")) stride = 16;
                value = new Array(count * stride / 4).fill(0);
              } else {
                value = 0;
              }
            } else if (binding.typeDecl.startsWith("mat3")) {
              value = [1, 0, 0, 0, 1, 0, 0, 0, 1];
            } else {
              value = 0;
            }
          }
          const buffer = this.createSingleUniformBuffer(value, binding.typeDecl);
          if (buffer) {
            entry.resource = { buffer };
            this.activeUniformBuffers.push(buffer);
            entries.push(entry);
          }
        }
      } else if (binding.type === "storage") {
        const storage = this.createStorageBuffer(binding, pass, state);
        if (storage) {
          entry.resource = { buffer: storage };
          entries.push(entry);
        }
      } else if (binding.type === "storage_texture") {
        const storageView = this.createStorageTextureView(binding, pass, state);
        if (storageView) {
          entry.resource = storageView;
          entries.push(entry);
        }
      }
    }
    if (bindings.length === 0) {
      const sourceHasBindings = program.module && program._sourceHasBindings;
      if (!sourceHasBindings) {
        return this.createLegacyBindGroup(pass, program, state);
      }
      return this.device.createBindGroup({
        layout: targetPipeline.getBindGroupLayout(0),
        entries: []
      });
    }
    return this.createBindGroupFromEntries(targetPipeline.getBindGroupLayout(0), entries);
  }
  /**
   * Create a bind group from explicit entries, retrying with progressively
   * filtered entries when the browser reports optimized-out bindings.
   * The retry decision is made from the structured diagnostic union
   * (parsed `bindingIndex`), not by re-matching the raw browser string.
   */
  createBindGroupFromEntries(layout, entries) {
    try {
      return this.device.createBindGroup({
        layout,
        entries
      });
    } catch (err) {
      const diagnostic = toDiagnostic(err, { backend: "webgpu", stage: "bind" });
      if (diagnostic.bindingIndex === void 0) {
        throw err;
      }
      let currentEntries = entries;
      const maxRetries = 10;
      for (let attempt = 0; attempt < maxRetries; attempt++) {
        const problemBinding = diagnostic.bindingIndex;
        currentEntries = currentEntries.filter((e) => e.binding !== problemBinding);
        try {
          return this.device.createBindGroup({
            layout,
            entries: currentEntries
          });
        } catch (retryErr) {
          const retryDiagnostic = toDiagnostic(retryErr, { backend: "webgpu", stage: "bind" });
          if (retryDiagnostic.bindingIndex === void 0) {
            throw retryErr;
          }
          diagnostic.bindingIndex = retryDiagnostic.bindingIndex;
          continue;
        }
      }
      throw err;
    }
  }
  /**
   * Create a buffer for a single uniform value.
   * Reuses pre-allocated typed arrays to minimize per-frame allocations.
   */
  createSingleUniformBuffer(value, typeDecl) {
    let data;
    let byteLength;
    if (typeof value === "boolean" && typeDecl !== "i32" && typeDecl !== "u32") {
      this._singleUniformFloat32[0] = value ? 1 : 0;
      data = this._singleUniformFloat32;
      byteLength = 4;
    } else if (typeof value === "boolean") {
      this._singleUniformInt32[0] = value ? 1 : 0;
      data = this._singleUniformInt32;
      byteLength = 4;
    } else if (typeof value === "number") {
      if (typeDecl === "i32" || typeDecl === "u32") {
        this._singleUniformInt32[0] = Math.round(value);
        data = this._singleUniformInt32;
        byteLength = 4;
      } else {
        this._singleUniformFloat32[0] = value;
        data = this._singleUniformFloat32;
        byteLength = 4;
      }
    } else if (Array.isArray(value) || value instanceof Float32Array) {
      const arr = this._singleUniformFloat32;
      if (value.length === 2) {
        arr[0] = value[0];
        arr[1] = value[1];
        byteLength = 8;
      } else if (value.length === 3) {
        arr[0] = value[0];
        arr[1] = value[1];
        arr[2] = value[2];
        arr[3] = 0;
        byteLength = 16;
      } else if (value.length === 4) {
        arr[0] = value[0];
        arr[1] = value[1];
        arr[2] = value[2];
        arr[3] = value[3];
        byteLength = 16;
      } else if (value.length === 9) {
        const mat3buf = this._singleUniformMat3Float32;
        for (let col = 0; col < 3; col++) {
          mat3buf[col * 4 + 0] = value[col * 3 + 0];
          mat3buf[col * 4 + 1] = value[col * 3 + 1];
          mat3buf[col * 4 + 2] = value[col * 3 + 2];
          mat3buf[col * 4 + 3] = 0;
        }
        data = mat3buf;
        byteLength = 48;
      } else {
        if (typeof typeDecl === "string" && /^array<\s*vec4/.test(typeDecl)) {
          const m = typeDecl.match(/^array<[^,>]+(?:<[^>]+>)?\s*,\s*(\d+)\s*>/);
          const count = m ? parseInt(m[1], 10) : Math.ceil(value.length / 4);
          if (value instanceof Float32Array && value.length === count * 4) {
            data = value;
            byteLength = value.byteLength;
          } else {
            const flat = new Float32Array(count * 4);
            const copyLen = Math.min(value.length, flat.length);
            for (let i = 0; i < copyLen; i++) flat[i] = value[i];
            data = flat;
            byteLength = flat.byteLength;
          }
        } else {
          data = value instanceof Float32Array ? value : new Float32Array(value);
          byteLength = data.byteLength;
        }
      }
      if (!data) data = arr;
    }
    if (!data) return null;
    const bufferSize = Math.max(byteLength, 16);
    let buffer = this.getBufferFromPool(bufferSize);
    if (!buffer) {
      buffer = this.device.createBuffer({
        size: bufferSize,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
      });
    }
    this.queue.writeBuffer(buffer, 0, data.buffer, data.byteOffset, byteLength);
    return buffer;
  }
  /**
   * Create or get a storage buffer for compute shaders.
   * Storage buffers persist across passes within an effect.
   *
   * @param {object} binding - Parsed binding info from shader
   * @param {object} pass - Pass definition
   * @param {object} state - Current render state (includes screenWidth, screenHeight)
   * @returns {GPUBuffer|null}
   */
  createStorageBuffer(binding, pass, state) {
    const bufferName = binding.name;
    let byteSize = 0;
    if (bufferName === "output_buffer" || bufferName === "outputBuffer") {
      const width = state?.screenWidth || 1280;
      const height = state?.screenHeight || 720;
      byteSize = width * height * 4 * 4;
    } else if (bufferName === "stats_buffer") {
      const width = state?.screenWidth || 1280;
      const height = state?.screenHeight || 720;
      const workgroupsX = Math.ceil(width / 8);
      const workgroupsY = Math.ceil(height / 8);
      const numWorkgroups = workgroupsX * workgroupsY;
      byteSize = (2 + numWorkgroups * 2) * 4;
    } else if (bufferName.includes("downsample")) {
      const width = state?.screenWidth || 1280;
      const height = state?.screenHeight || 720;
      byteSize = Math.ceil(width / 4) * Math.ceil(height / 4) * 4 * 4;
    } else {
      const width = state?.screenWidth || 1280;
      const height = state?.screenHeight || 720;
      byteSize = width * height * 4 * 4;
    }
    byteSize = Math.max(256, byteSize);
    byteSize = Math.ceil(byteSize / 256) * 256;
    const existing = this.storageBuffers.get(bufferName);
    if (existing?.size >= byteSize) return existing;
    const buffer = this.device.createBuffer({
      size: byteSize,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
    });
    if (existing) this.retiredStorageBuffers.push(existing);
    this.storageBuffers.set(bufferName, buffer);
    return buffer;
  }
  /**
   * Create a storage texture view for compute shader output.
   * Storage textures allow direct writes from compute shaders via textureStore().
   *
   * @param {object} binding - Parsed binding info from shader
   * @param {object} pass - Pass definition
   * @param {object} state - Current render state
   * @returns {GPUTextureView|null}
   */
  createStorageTextureView(binding, pass, state) {
    const storageTextures = pass.storageTextures || {};
    const textureId = storageTextures[binding.name];
    if (!textureId) {
      if (binding.name === "output_texture") {
        return this.getOutputStorageView(state);
      }
      console.warn(`No storage texture mapping for ${binding.name}`);
      return null;
    }
    if (textureId === "outputTex") {
      return this.getOutputStorageView(state);
    }
    const surfacePattern = /^o[0-7]$/;
    if (surfacePattern.test(textureId)) {
      const writeTex = state?.writeSurfaces?.[textureId];
      if (writeTex) {
        const texture2 = this.textures.get(writeTex);
        if (texture2) {
          return texture2.renderView || texture2.view;
        }
      }
    }
    const surfaceName = this.parseGlobalName(textureId);
    if (surfaceName) {
      const writeTex = state?.writeSurfaces?.[surfaceName];
      if (writeTex) {
        const texture2 = this.textures.get(writeTex);
        if (texture2) {
          return texture2.renderView || texture2.view;
        }
      }
    }
    const texture = this.textures.get(textureId);
    if (texture) {
      return texture.renderView || texture.view;
    }
    console.warn(`Storage texture ${textureId} not found`);
    return null;
  }
  /**
   * Get the storage texture view for compute output.
   * Uses the render surface's write texture which has STORAGE_BINDING usage.
   */
  getOutputStorageView(state) {
    const renderSurfaceName = state?.graph?.renderSurface;
    if (renderSurfaceName) {
      const writeTex = state?.writeSurfaces?.[renderSurfaceName];
      if (writeTex) {
        const texture2 = this.textures.get(writeTex);
        if (texture2) {
          return texture2.renderView || texture2.view;
        }
      }
    }
    console.warn("Render surface write texture not found, using fallback storage texture");
    this._recordMissingRenderTarget("storage-surface", renderSurfaceName ?? null, null);
    const width = state?.screenWidth || 1280;
    const height = state?.screenHeight || 720;
    const key = `outputStorage_${width}x${height}`;
    if (!this.storageTextures) {
      this.storageTextures = /* @__PURE__ */ new Map();
    }
    if (this.storageTextures.has(key)) {
      return this.storageTextures.get(key).view;
    }
    const texture = this.device.createTexture({
      size: { width, height },
      format: "rgba16float",
      // Include COPY_DST so copyTextureToTexture can target this texture
      // (used by the chain-handoff path). Without it Dawn rejects with
      // "Destination texture needs to have CopyDst and RenderAttachment
      // usage" — this storage texture has RENDER_ATTACHMENT but was
      // missing COPY_DST.
      usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    });
    const view = texture.createView();
    this.storageTextures.set(key, { texture, view, width, height });
    return view;
  }
  /**
   * Legacy bind group creation for shaders that don't have parsed bindings.
   */
  createLegacyBindGroup(pass, program, state) {
    const entries = [];
    let binding = 0;
    if (pass.inputs) {
      for (const [samplerName, texId] of Object.entries(pass.inputs)) {
        let textureView;
        if (texId === "none") {
          textureView = this.dummyTextureView;
        } else {
          const surfaceName = this.parseGlobalName(texId);
          if (surfaceName) {
            textureView = state.surfaces?.[surfaceName]?.view;
          } else {
            textureView = this.textures.get(texId)?.view;
          }
        }
        if (!textureView) {
          textureView = this.dummyTextureView;
        }
        if (textureView) {
          entries.push({
            binding: binding++,
            resource: textureView
          });
          const texRec = this.textures.get(texId) || (typeof texId === "string" ? this.textures.get(texId.replace(/_chain_\d+$/, "")) : null);
          const legacyDefault = texRec?.isExternal ? "default" : texRec?.is3D ? texRec.filter === "linear" ? "default" : "nearest" : texRec?.mipmaps ? "mipmap" : "nearest";
          const samplerType = pass.samplerTypes?.[samplerName] || legacyDefault;
          entries.push({
            binding: binding++,
            resource: this.samplers.get(samplerType) || this.samplers.get("default")
          });
        }
      }
    }
    if (pass.uniforms || state.globalUniforms) {
      const uniformBuffer = this.createUniformBuffer(pass, state);
      if (uniformBuffer) {
        entries.push({
          binding: binding++,
          resource: {
            buffer: uniformBuffer
          }
        });
      }
    }
    const bindGroup = this.device.createBindGroup({
      layout: program.pipeline.getBindGroupLayout(0),
      entries
    });
    return bindGroup;
  }
  /**
   * Create a uniform buffer with proper std140 alignment.
   *
   * Alignment rules (simplified for common types):
   * - float, int, uint, bool: 4-byte align
   * - vec2: 8-byte align
   * - vec3, vec4: 16-byte align
   * - mat3: 48 bytes (3 x vec4 with 16-byte align)
   * - mat4: 64 bytes (4 x vec4)
   */
  createUniformBuffer(pass, state, program = null) {
    const merged = this._mergedUniforms;
    const mergedKeys = this._mergedUniformKeys;
    for (let i = 0; i < mergedKeys.length; i++) {
      merged[mergedKeys[i]] = void 0;
    }
    mergedKeys.length = 0;
    if (pass.uniforms) {
      for (const key in pass.uniforms) {
        const val = pass.uniforms[key];
        if (val !== void 0) {
          merged[key] = val;
          mergedKeys.push(key);
        }
      }
    }
    if (state.globalUniforms) {
      for (const key in state.globalUniforms) {
        if (pass.uniforms && key in pass.uniforms) continue;
        const val = state.globalUniforms[key];
        if (val !== void 0) {
          if (merged[key] === void 0) {
            mergedKeys.push(key);
          }
          merged[key] = val;
        }
      }
    }
    if (mergedKeys.length === 0) {
      return null;
    }
    const packedLayout = program?.packedUniformLayout;
    const data = packedLayout ? this.packUniformsWithLayout(merged, packedLayout) : this.packUniforms(merged);
    const declaredMin = program?.declaredUniformBufferSize || 0;
    const bufferSize = Math.max(data.byteLength, declaredMin, 16);
    let buffer = this.getBufferFromPool(bufferSize);
    if (!buffer) {
      buffer = this.device.createBuffer({
        size: bufferSize,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
      });
    }
    this.queue.writeBuffer(buffer, 0, data.buffer || data, data.byteOffset || 0, data.byteLength);
    this.activeUniformBuffers.push(buffer);
    return buffer;
  }
  /**
   * Get a buffer from the pool or return null if none available.
   */
  getBufferFromPool(requiredSize) {
    for (let i = 0; i < this.uniformBufferPool.length; i++) {
      const buffer = this.uniformBufferPool[i];
      if (buffer.size >= requiredSize) {
        this.uniformBufferPool.splice(i, 1);
        return buffer;
      }
    }
    return null;
  }
  /**
   * Pack uniforms into an ArrayBuffer following std140 alignment rules.
   * Reuses pre-allocated buffer when possible to minimize per-frame allocations.
   */
  packUniforms(uniforms) {
    let estimatedSize = 0;
    for (const key in uniforms) {
      const value = uniforms[key];
      if (value === void 0) continue;
      if (typeof value === "number") {
        estimatedSize += 4;
      } else if (Array.isArray(value)) {
        estimatedSize += value.length * 4 + 12;
      } else if (typeof value === "boolean") {
        estimatedSize += 4;
      }
    }
    const bufferSize = Math.max(256, Math.ceil((estimatedSize + 64) / 16) * 16);
    let buffer, view;
    if (bufferSize <= this._uniformBufferSize) {
      buffer = this._uniformBufferData;
      view = this._uniformDataView;
    } else {
      this._uniformBufferData = new ArrayBuffer(bufferSize);
      this._uniformDataView = new DataView(this._uniformBufferData);
      this._uniformBufferSize = bufferSize;
      buffer = this._uniformBufferData;
      view = this._uniformDataView;
    }
    let offset = 0;
    const alignTo = (currentOffset, alignment) => {
      return Math.ceil(currentOffset / alignment) * alignment;
    };
    for (const name in uniforms) {
      const value = uniforms[name];
      if (value === void 0 || value === null) continue;
      if (typeof value === "boolean") {
        offset = alignTo(offset, 4);
        view.setInt32(offset, value ? 1 : 0, true);
        offset += 4;
      } else if (typeof value === "number") {
        offset = alignTo(offset, 4);
        if (Number.isInteger(value) && name !== "time" && name !== "deltaTime" && name !== "aspect") {
          view.setInt32(offset, value, true);
        } else {
          view.setFloat32(offset, value, true);
        }
        offset += 4;
      } else if (Array.isArray(value)) {
        if (value.length === 2) {
          offset = alignTo(offset, 8);
          view.setFloat32(offset, value[0], true);
          view.setFloat32(offset + 4, value[1], true);
          offset += 8;
        } else if (value.length === 3) {
          offset = alignTo(offset, 16);
          view.setFloat32(offset, value[0], true);
          view.setFloat32(offset + 4, value[1], true);
          view.setFloat32(offset + 8, value[2], true);
          offset += 16;
        } else if (value.length === 4) {
          offset = alignTo(offset, 16);
          for (let i = 0; i < 4; i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
          offset += 16;
        } else if (value.length === 9) {
          offset = alignTo(offset, 16);
          for (let col = 0; col < 3; col++) {
            for (let row = 0; row < 3; row++) {
              view.setFloat32(offset + row * 4, value[col * 3 + row], true);
            }
            offset += 16;
          }
        } else if (value.length === 16) {
          offset = alignTo(offset, 16);
          for (let i = 0; i < 16; i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
          offset += 64;
        } else {
          for (let i = 0; i < value.length; i++) {
            offset = alignTo(offset, 4);
            view.setFloat32(offset, value[i], true);
            offset += 4;
          }
        }
      }
    }
    const usedSize = Math.max(256, alignTo(offset, 16));
    return new Uint8Array(buffer, 0, usedSize);
  }
  /**
   * Pack uniforms into an ArrayBuffer according to a parsed layout.
   * The layout specifies where each uniform should be placed in the array<vec4<f32>, N> struct.
   *
   * Supports three layout formats:
   * 1. Byte layout (from parseWgslStructByteLayout): { type: 'byte', layout: [...] }
   * 2. Array format (from shader parsing): [{ name: 'time', slot: 0, components: 'z' }, ...]
   * 3. Object format (from effect definition): { time: { slot: 0, components: 'z' }, ... }
   *
   * @param {Object} uniforms - Map of uniform names to values
   * @param {Array|Object} layout - Layout specification
   * @returns {Uint8Array}
   */
  _resolveUniformAlias(name, uniforms, { includeChannelCount = false } = {}) {
    if (uniforms[name] !== void 0) return uniforms[name];
    if (name === "width" && uniforms.resolution) return uniforms.resolution[0];
    if (name === "height" && uniforms.resolution) return uniforms.resolution[1];
    if (name === "channels") return 4;
    if (includeChannelCount && name === "channelCount") return 4;
    return void 0;
  }
  packUniformsWithLayout(uniforms, layout) {
    if (layout && layout.type === "byte" && Array.isArray(layout.layout)) {
      return this.packUniformsWithByteLayout(uniforms, layout.layout);
    }
    let layoutArray = layout;
    if (!Array.isArray(layout)) {
      layoutArray = [];
      for (const [name, spec] of Object.entries(layout)) {
        layoutArray.push({ name, slot: spec.slot, components: spec.components });
      }
    }
    let maxSlot = 0;
    for (const entry of layoutArray) {
      maxSlot = Math.max(maxSlot, entry.slot);
    }
    const bufferSize = (maxSlot + 1) * 16;
    const buffer = new ArrayBuffer(bufferSize);
    const view = new DataView(buffer);
    const componentOffset = { x: 0, y: 4, z: 8, w: 12 };
    for (const entry of layoutArray) {
      const value = this._resolveUniformAlias(entry.name, uniforms);
      if (value === void 0 || value === null) {
        continue;
      }
      const slotOffset = entry.slot * 16;
      if (entry.components.length === 1) {
        const compOff = componentOffset[entry.components];
        const offset = slotOffset + compOff;
        if (typeof value === "boolean") {
          view.setFloat32(offset, value ? 1 : 0, true);
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      } else if (entry.components.length === 2) {
        const startComp = entry.components[0];
        const offset = slotOffset + componentOffset[startComp];
        if (Array.isArray(value)) {
          for (let i = 0; i < Math.min(value.length, 2); i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      } else if (entry.components.length === 3) {
        const startComp = entry.components[0];
        const offset = slotOffset + componentOffset[startComp];
        if (Array.isArray(value)) {
          for (let i = 0; i < Math.min(value.length, 3); i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      } else if (entry.components.length === 4) {
        const offset = slotOffset;
        if (Array.isArray(value)) {
          for (let i = 0; i < Math.min(value.length, 4); i++) {
            view.setFloat32(offset + i * 4, value[i], true);
          }
        } else if (typeof value === "number") {
          view.setFloat32(offset, value, true);
        }
      }
    }
    return new Uint8Array(buffer);
  }
  /**
   * Pack uniforms into an ArrayBuffer using byte-based layout.
   * Each entry specifies exact byte offset and type for the uniform.
   *
   * @param {Object} uniforms - Map of uniform names to values
   * @param {Array<{name: string, offset: number, size: number, type: string, components: number}>} layout
   * @returns {Uint8Array}
   */
  packUniformsWithByteLayout(uniforms, layout) {
    let totalSize = layout.structSize || 0;
    if (!totalSize) {
      for (const entry of layout) {
        totalSize = Math.max(totalSize, entry.offset + entry.size);
      }
    }
    const bufferSize = Math.ceil(totalSize / 16) * 16;
    const buffer = new ArrayBuffer(Math.max(bufferSize, 16));
    const view = new DataView(buffer);
    for (const entry of layout) {
      const value = this._resolveUniformAlias(entry.name, uniforms, { includeChannelCount: true });
      if (value === void 0 || value === null) {
        continue;
      }
      const { offset, type, components } = entry;
      if (components === 1) {
        if (typeof value === "boolean") {
          if (type === "int" || type === "uint") {
            view.setInt32(offset, value ? 1 : 0, true);
          } else {
            view.setFloat32(offset, value ? 1 : 0, true);
          }
        } else if (typeof value === "number") {
          if (type === "int") {
            view.setInt32(offset, Math.round(value), true);
          } else if (type === "uint") {
            view.setUint32(offset, Math.round(value), true);
          } else {
            view.setFloat32(offset, value, true);
          }
        }
      } else if (Array.isArray(value)) {
        for (let i = 0; i < Math.min(value.length, components); i++) {
          const compOffset = offset + i * 4;
          if (type === "int") {
            view.setInt32(compOffset, Math.round(value[i]), true);
          } else if (type === "uint") {
            view.setUint32(compOffset, Math.round(value[i]), true);
          } else {
            view.setFloat32(compOffset, value[i], true);
          }
        }
      } else if (typeof value === "number") {
        if (type === "int") {
          view.setInt32(offset, Math.round(value), true);
        } else if (type === "uint") {
          view.setUint32(offset, Math.round(value), true);
        } else {
          view.setFloat32(offset, value, true);
        }
      }
    }
    return new Uint8Array(buffer);
  }
  beginFrame() {
    while (this.activeUniformBuffers.length > 0) {
      const buffer = this.activeUniformBuffers.pop();
      this.uniformBufferPool.push(buffer);
    }
    this.commandEncoder = this.device.createCommandEncoder();
  }
  endFrame() {
    if (this.commandEncoder) {
      const commandBuffer = this.commandEncoder.finish();
      this.queue.submit([commandBuffer]);
      this.commandEncoder = null;
      if (this.retiredStorageBuffers.length > 0) {
        const retired = this.retiredStorageBuffers.splice(0);
        this.queue.onSubmittedWorkDone().then(
          () => retired.forEach((buffer) => buffer.destroy()),
          () => retired.forEach((buffer) => buffer.destroy())
        );
      }
    }
  }
  present(textureId) {
    if (!this.context) return;
    const tex = this.textures.get(textureId);
    if (!tex) return;
    const canvasTexture = this.context.getCurrentTexture();
    const exactPixels = tex.width === canvasTexture.width && tex.height === canvasTexture.height;
    const pipeline = this.getBlitPipeline();
    const bindGroup = this.createBlitBindGroup(tex, exactPixels);
    const commandEncoder = this.device.createCommandEncoder();
    const canvasView = canvasTexture.createView();
    const renderPass = commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: canvasView,
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    renderPass.setPipeline(pipeline);
    renderPass.setBindGroup(0, bindGroup);
    renderPass.draw(3, 1, 0, 0);
    renderPass.end();
    this.queue.submit([commandEncoder.finish()]);
  }
  destroy(options = {}) {
    if (!options?.skipTextures) {
      for (const id of Array.from(this.textures.keys())) {
        this.destroyTexture(id);
      }
      this.textures.clear();
    }
    if (this.depthTextures) {
      for (const depthTexture of this.depthTextures.values()) {
        depthTexture.destroy();
      }
      this.depthTextures.clear();
    }
    if (this._retiredDepthTextures) {
      for (const retired of this._retiredDepthTextures) retired.destroy();
      this._retiredDepthTextures.length = 0;
    }
    this.programs.clear();
    this.pipelines.clear();
    this.bindGroups.clear();
    this.samplers.clear();
    for (const buffer of this.storageBuffers.values()) buffer.destroy();
    this.storageBuffers.clear();
    for (const buffer of this.retiredStorageBuffers) buffer.destroy();
    this.retiredStorageBuffers = [];
    for (const buffer of this.uniformBufferPool) {
      buffer?.destroy?.();
    }
    this.uniformBufferPool = [];
    for (const buffer of this.activeUniformBuffers) {
      buffer?.destroy?.();
    }
    this.activeUniformBuffers = [];
    if (this.context?.unconfigure) {
      try {
        if (!this.context.getConfiguration || this.context.getConfiguration()?.device === this.device) {
          this.context.unconfigure();
        }
      } catch (err) {
        console.warn("Failed to unconfigure WebGPU canvas context", err);
      }
    }
    this.context = null;
    this.queue = null;
  }
  /**
   * Get or create the blit pipeline for presenting to canvas
   */
  getBlitPipeline() {
    if (this._blitPipeline) return this._blitPipeline;
    const blitShaderSource = `
            struct VertexOutput {
                @builtin(position) position: vec4<f32>,
                @location(0) uv: vec2<f32>,
            }
            
            @vertex
            fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
                var pos = array<vec2<f32>, 3>(
                    vec2<f32>(-1.0, -1.0),
                    vec2<f32>(3.0, -1.0),
                    vec2<f32>(-1.0, 3.0)
                );
                // Standard UVs - internal blits now handle Y-flip
                var uv = array<vec2<f32>, 3>(
                    vec2<f32>(0.0, 0.0),
                    vec2<f32>(2.0, 0.0),
                    vec2<f32>(0.0, 2.0)
                );
                var output: VertexOutput;
                output.position = vec4<f32>(pos[vertexIndex], 0.0, 1.0);
                output.uv = uv[vertexIndex];
                return output;
            }
            
            @group(0) @binding(0) var srcTex: texture_2d<f32>;
            @group(0) @binding(1) var srcSampler: sampler;
            
            @fragment
            fn fs_main(input: VertexOutput) -> @location(0) vec4<f32> {
                return textureSample(srcTex, srcSampler, input.uv);
            }
        `;
    const module = this.device.createShaderModule({ code: blitShaderSource });
    this._blitPipeline = this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module,
        entryPoint: "vs_main"
      },
      fragment: {
        module,
        entryPoint: "fs_main",
        targets: [{
          format: this.canvasFormat || "bgra8unorm"
        }]
      },
      primitive: {
        topology: "triangle-list"
      }
    });
    return this._blitPipeline;
  }
  /**
   * Create a bind group for blitting a texture to the canvas
   */
  createBlitBindGroup(tex, exactPixels = false) {
    const pipeline = this.getBlitPipeline();
    const sampler = this.samplers.get(exactPixels ? "nearest" : "default");
    return this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: tex.view },
        { binding: 1, resource: sampler }
      ]
    });
  }
  /**
   * Get or create the buffer-to-texture compute pipeline.
   * This copies data from a storage buffer (output_buffer) to a storage texture.
   */
  /**
   * Get the render pipeline for copying storage buffer data to a texture.
   * Uses a fullscreen quad with a fragment shader that reads from the buffer.
   * @param {string} format - The target texture format
   */
  getBufferToTextureRenderPipeline(format) {
    const cacheKey = `bufferToTexture_${format}`;
    if (this._bufferToTextureRenderPipelines?.has(cacheKey)) {
      return this._bufferToTextureRenderPipelines.get(cacheKey);
    }
    if (!this._bufferToTextureRenderPipelines) {
      this._bufferToTextureRenderPipelines = /* @__PURE__ */ new Map();
    }
    const shaderSource = `
            struct BufferToTextureParams {
                width: u32,
                height: u32,
                _pad0: u32,
                _pad1: u32,
            }
            
            @group(0) @binding(0) var<storage, read> input_buffer: array<f32>;
            @group(0) @binding(1) var<uniform> params: BufferToTextureParams;
            
            struct VertexOutput {
                @builtin(position) position: vec4<f32>,
            }
            
            @vertex
            fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
                // Fullscreen triangle
                var pos = array<vec2<f32>, 3>(
                    vec2<f32>(-1.0, -1.0),
                    vec2<f32>(3.0, -1.0),
                    vec2<f32>(-1.0, 3.0)
                );
                
                var output: VertexOutput;
                output.position = vec4<f32>(pos[vertexIndex], 0.0, 1.0);
                return output;
            }
            
            @fragment
            fn fs_main(input: VertexOutput) -> @location(0) vec4<f32> {
                // Use fragment position directly (in pixels)
                let x = u32(input.position.x);
                let y = u32(input.position.y);
                
                if (x >= params.width || y >= params.height) {
                    return vec4<f32>(0.0, 0.0, 0.0, 1.0);
                }
                
                let pixel_idx = y * params.width + x;
                let base = pixel_idx * 4u;
                
                return vec4<f32>(
                    input_buffer[base + 0u],
                    input_buffer[base + 1u],
                    input_buffer[base + 2u],
                    input_buffer[base + 3u]
                );
            }
        `;
    const module = this.device.createShaderModule({ code: shaderSource });
    const pipeline = this.device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module,
        entryPoint: "vs_main"
      },
      fragment: {
        module,
        entryPoint: "fs_main",
        targets: [{ format }]
      },
      primitive: {
        topology: "triangle-list"
      }
    });
    this._bufferToTextureRenderPipelines.set(cacheKey, pipeline);
    return pipeline;
  }
  /**
   * Copy data from output_buffer storage buffer to a texture.
   * Uses a render pass with a fullscreen triangle to read from the buffer
   * and write to the texture via fragment shader output.
   */
  copyBufferToTexture(state, outputId, bufferName = "output_buffer") {
    const outputBuffer = this.storageBuffers.get(bufferName);
    if (!outputBuffer) {
      console.warn(`[copyBufferToTexture] ${bufferName} not found`);
      return;
    }
    let outputTex = null;
    const surfaceName = this.parseGlobalName(outputId);
    if (surfaceName) {
      const writeTexId = state.writeSurfaces?.[surfaceName];
      if (writeTexId) {
        outputTex = this.textures.get(writeTexId);
      }
    }
    if (!outputTex && outputId === "outputTex") {
      const renderSurfaceName = state?.graph?.renderSurface;
      if (renderSurfaceName) {
        const writeTexId = state.writeSurfaces?.[renderSurfaceName];
        if (writeTexId) {
          outputTex = this.textures.get(writeTexId);
        }
      }
    }
    if (!outputTex) {
      outputTex = this.textures.get(outputId);
    }
    if (!outputTex) {
      console.warn(`[copyBufferToTexture] Output texture not found: ${outputId}`);
      this._recordMissingRenderTarget("copy-output", outputId, null);
      return;
    }
    const width = state.screenWidth || outputTex.width;
    const height = state.screenHeight || outputTex.height;
    const paramsData = new Uint32Array([width, height, 0, 0]);
    const paramsBuffer = this.device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
    this.queue.writeBuffer(paramsBuffer, 0, paramsData);
    const format = outputTex.gpuFormat || "rgba8unorm";
    const pipeline = this.getBufferToTextureRenderPipeline(format);
    const bindGroup = this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: outputBuffer } },
        { binding: 1, resource: { buffer: paramsBuffer } }
      ]
    });
    const passEncoder = this.commandEncoder.beginRenderPass({
      colorAttachments: [{
        view: outputTex.renderView || outputTex.view,
        loadOp: "clear",
        storeOp: "store",
        clearValue: { r: 0, g: 0, b: 0, a: 1 }
      }]
    });
    passEncoder.setPipeline(pipeline);
    passEncoder.setBindGroup(0, bindGroup);
    passEncoder.draw(3, 1, 0, 0);
    passEncoder.end();
    this.activeUniformBuffers.push(paramsBuffer);
  }
  resolveFormat(format) {
    const formats = {
      "rgba8": "rgba8unorm",
      "rgba16f": "rgba16float",
      "rgba32f": "rgba32float",
      "r8": "r8unorm",
      "r16f": "r16float",
      "r32f": "r32float",
      "rg8": "rg8unorm",
      "rg16f": "rg16float",
      "rg32f": "rg32float",
      // Pass-through for already-resolved formats
      "rgba8unorm": "rgba8unorm",
      "rgba16float": "rgba16float",
      "rgba32float": "rgba32float",
      "r8unorm": "r8unorm",
      "r16float": "r16float",
      "r32float": "r32float",
      "bgra8unorm": "bgra8unorm"
    };
    return formats[format] || format || "rgba8unorm";
  }
  resolveUsage(usageArray) {
    let usage = 0;
    for (const u of usageArray) {
      switch (u) {
        case "render":
          usage |= GPUTextureUsage.RENDER_ATTACHMENT;
          break;
        case "sample":
          usage |= GPUTextureUsage.TEXTURE_BINDING;
          break;
        case "storage":
          usage |= GPUTextureUsage.STORAGE_BINDING;
          break;
        case "copySrc":
          usage |= GPUTextureUsage.COPY_SRC;
          break;
        case "copyDst":
          usage |= GPUTextureUsage.COPY_DST;
          break;
      }
    }
    return usage;
  }
  getName() {
    return "WebGPU";
  }
  /**
   * Read pixels from a texture for testing purposes.
   * Note: This is async due to WebGPU's buffer mapping requirements.
   * @param {string} textureId - The texture ID to read from
   * @returns {Promise<{width: number, height: number, data: Uint8Array}>}
   */
  async readPixels(textureId) {
    const tex = this.textures.get(textureId);
    if (!tex) {
      throw new Error(`Texture ${textureId} not found`);
    }
    const { handle, width, height, gpuFormat } = tex;
    let bytesPerPixel = 4;
    if (gpuFormat === "rgba16float") {
      bytesPerPixel = 8;
    } else if (gpuFormat === "rgba32float") {
      bytesPerPixel = 16;
    } else if (gpuFormat === "r32float") {
      bytesPerPixel = 4;
    } else if (gpuFormat === "r16float") {
      bytesPerPixel = 2;
    }
    const bytesPerRow = Math.ceil(width * bytesPerPixel / 256) * 256;
    const bufferSize = bytesPerRow * height;
    const stagingBuffer = this.device.createBuffer({
      size: bufferSize,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
    });
    const commandEncoder = this.device.createCommandEncoder();
    commandEncoder.copyTextureToBuffer(
      { texture: handle },
      { buffer: stagingBuffer, bytesPerRow },
      { width, height, depthOrArrayLayers: 1 }
    );
    this.queue.submit([commandEncoder.finish()]);
    await stagingBuffer.mapAsync(GPUMapMode.READ);
    const mappedRange = stagingBuffer.getMappedRange();
    const data = new Uint8Array(width * height * 4);
    if (gpuFormat === "rgba16float") {
      const srcData = new Uint16Array(mappedRange);
      for (let row = 0; row < height; row++) {
        const srcRowOffset = row * bytesPerRow / 2;
        for (let col = 0; col < width; col++) {
          const srcPixel = srcRowOffset + col * 4;
          const dstPixel = (row * width + col) * 4;
          for (let c = 0; c < 4; c++) {
            const f16 = srcData[srcPixel + c];
            const f32 = float16ToFloat32(f16);
            data[dstPixel + c] = Math.max(0, Math.min(255, Math.round(f32 * 255)));
          }
        }
      }
    } else if (gpuFormat === "rgba32float") {
      const srcData = new Float32Array(mappedRange);
      for (let row = 0; row < height; row++) {
        const srcRowOffset = row * bytesPerRow / 4;
        for (let col = 0; col < width; col++) {
          const srcPixel = srcRowOffset + col * 4;
          const dstPixel = (row * width + col) * 4;
          for (let c = 0; c < 4; c++) {
            const f32 = srcData[srcPixel + c];
            data[dstPixel + c] = Math.max(0, Math.min(255, Math.round(f32 * 255)));
          }
        }
      }
    } else if (gpuFormat === "r32float" || gpuFormat === "r16float") {
      const isHalf = gpuFormat === "r16float";
      const bytesPerElement = isHalf ? 2 : 4;
      const srcData = isHalf ? new Uint16Array(mappedRange) : new Float32Array(mappedRange);
      const elementsPerRow = bytesPerRow / bytesPerElement;
      for (let row = 0; row < height; row++) {
        const srcRowOffset = row * elementsPerRow;
        for (let col = 0; col < width; col++) {
          const raw = srcData[srcRowOffset + col];
          const f32 = isHalf ? float16ToFloat32(raw) : raw;
          const v = Math.max(0, Math.min(255, Math.round(f32 * 255)));
          const dstPixel = (row * width + col) * 4;
          data[dstPixel] = v;
          data[dstPixel + 1] = v;
          data[dstPixel + 2] = v;
          data[dstPixel + 3] = 255;
        }
      }
    } else {
      const srcData = new Uint8Array(mappedRange);
      for (let row = 0; row < height; row++) {
        const srcOffset = row * bytesPerRow;
        const dstOffset = row * width * 4;
        data.set(srcData.subarray(srcOffset, srcOffset + width * 4), dstOffset);
      }
    }
    stagingBuffer.unmap();
    stagingBuffer.destroy();
    return { width, height, data };
  }
  static async isAvailable() {
    if (typeof navigator === "undefined" || !navigator.gpu) {
      return false;
    }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      return !!adapter;
    } catch {
      return false;
    }
  }
  retireDepthTexture(texture) {
    if (!texture) return;
    if (!this._retiredDepthTextures) this._retiredDepthTextures = [];
    this._retiredDepthTextures.push(texture);
    this.device.queue.onSubmittedWorkDone().then(() => {
      const pending = this._retiredDepthTextures;
      if (!pending) return;
      const index = pending.indexOf(texture);
      if (index === -1) return;
      pending.splice(index, 1);
      texture.destroy();
    });
  }
  async waitForIdle() {
    if (!this.queue) return;
    await this.queue.onSubmittedWorkDone();
  }
};

// shaders/src/runtime/sink.js
var EMPTY_DESCRIPTOR = Object.freeze({});
function normalizeDescriptor(descriptor) {
  return descriptor === void 0 ? EMPTY_DESCRIPTOR : descriptor;
}
function validateSink(sink) {
  if (!sink || typeof sink.configure !== "function" || typeof sink.submit !== "function" || typeof sink.close !== "function") {
    throw new TypeError("Sink must implement configure, submit, and close");
  }
}
var CanvasSink = class {
  constructor(backend) {
    this.backend = backend;
    this.descriptor = EMPTY_DESCRIPTOR;
    this.closed = false;
  }
  configure(descriptor) {
    this.descriptor = normalizeDescriptor(descriptor);
  }
  submit(textureId, time) {
    this.backend.present(textureId);
    return true;
  }
  close() {
    if (this.closed) return;
    this.closed = true;
  }
};
var SinkManager = class {
  constructor({ onError } = {}) {
    this._onError = onError;
    this._registrations = [];
    this._registrationsBySink = /* @__PURE__ */ new Map();
    this._stats = /* @__PURE__ */ new Map();
    this._descriptor = EMPTY_DESCRIPTOR;
    this._configured = false;
    this._closed = false;
    this._iterationDepth = 0;
    this._hasTombstones = false;
  }
  get stats() {
    return this._stats;
  }
  add(sink) {
    if (this._closed) {
      throw new Error("SinkManager is closed");
    }
    validateSink(sink);
    if (this._registrationsBySink.has(sink)) {
      throw new Error("Sink is already registered");
    }
    if (this._configured) {
      sink.configure(this._descriptor);
    }
    const registration = {
      sink,
      stats: { accepted: 0, dropped: 0, failed: 0 },
      active: true
    };
    this._registrations.push(registration);
    this._registrationsBySink.set(sink, registration);
    this._stats.set(sink, registration.stats);
    let removed = false;
    return () => {
      if (removed) return;
      removed = true;
      this._removeRegistration(registration);
    };
  }
  remove(sink) {
    this._removeRegistration(this._registrationsBySink.get(sink));
  }
  _removeRegistration(registration) {
    if (!registration || !registration.active) return;
    const sink = registration.sink;
    registration.active = false;
    this._hasTombstones = true;
    if (this._registrationsBySink.get(sink) === registration) {
      this._registrationsBySink.delete(sink);
      this._stats.delete(sink);
    }
    registration.sink = null;
    try {
      sink.close();
    } finally {
      if (this._iterationDepth === 0) {
        this._compactRegistrations();
      }
    }
  }
  _compactRegistrations() {
    if (!this._hasTombstones) return;
    let writeIndex = 0;
    for (let readIndex = 0; readIndex < this._registrations.length; readIndex++) {
      const registration = this._registrations[readIndex];
      if (registration.active) {
        this._registrations[writeIndex] = registration;
        writeIndex++;
      }
    }
    this._registrations.length = writeIndex;
    this._hasTombstones = false;
  }
  configure(descriptor) {
    if (this._closed) return;
    this._descriptor = normalizeDescriptor(descriptor);
    this._configured = true;
    this._iterationDepth++;
    try {
      for (let i = 0; i < this._registrations.length; i++) {
        const registration = this._registrations[i];
        if (!registration.active) continue;
        const sink = registration.sink;
        try {
          sink.configure(this._descriptor);
        } catch (error) {
          registration.stats.failed++;
          if (typeof this._onError === "function") {
            try {
              this._onError(error, sink);
            } catch {
            }
          }
        }
      }
    } finally {
      this._iterationDepth--;
      if (this._iterationDepth === 0) {
        this._compactRegistrations();
      }
    }
  }
  /**
   * Report whether any active sink asks the renderer to skip drawing the
   * next frame, for example while its encoder works through a backlog.
   * Sinks opt in with an optional deferRender() method. A throwing sink is
   * counted as failed, reported, and does not defer rendering. A deferred
   * frame is not drawn at all, so the on-screen canvas also holds its image.
   * @returns {boolean}
   */
  shouldDeferRender() {
    if (this._closed) return false;
    this._iterationDepth++;
    try {
      for (let i = 0; i < this._registrations.length; i++) {
        const registration = this._registrations[i];
        if (!registration.active || typeof registration.sink.deferRender !== "function") continue;
        try {
          if (registration.sink.deferRender() === true) return true;
        } catch (error) {
          registration.stats.failed++;
          if (typeof this._onError === "function") {
            try {
              this._onError(error, registration.sink);
            } catch {
            }
          }
        }
      }
      return false;
    } finally {
      this._iterationDepth--;
      if (this._iterationDepth === 0) {
        this._compactRegistrations();
      }
    }
  }
  submit(textureId, timestamp) {
    if (this._closed) return;
    this._iterationDepth++;
    try {
      for (let i = 0; i < this._registrations.length; i++) {
        const registration = this._registrations[i];
        if (!registration.active) continue;
        const sink = registration.sink;
        let result;
        try {
          result = sink.submit(textureId, timestamp);
        } catch (error) {
          registration.stats.failed++;
          if (typeof this._onError === "function") {
            try {
              this._onError(error, sink);
            } catch {
            }
          }
          continue;
        }
        if (result === true) {
          registration.stats.accepted++;
        } else if (result === false) {
          registration.stats.dropped++;
        }
      }
    } finally {
      this._iterationDepth--;
      if (this._iterationDepth === 0) {
        this._compactRegistrations();
      }
    }
  }
  close(options) {
    if (this._closed) return;
    this._closed = true;
    let firstError2;
    for (let i = 0; i < this._registrations.length; i++) {
      const registration = this._registrations[i];
      if (!registration.active) continue;
      const sink = registration.sink;
      registration.active = false;
      registration.sink = null;
      try {
        sink.close(options);
      } catch (error) {
        if (!firstError2) firstError2 = error;
      }
    }
    this._registrations.length = 0;
    this._registrationsBySink.clear();
    this._stats.clear();
    this._hasTombstones = false;
    if (firstError2) throw firstError2;
  }
};

// shaders/src/renderer/cubeCamera.js
var CUBE_FACES = [
  { name: "px", forward: [1, 0, 0], up: [0, -1, 0] },
  { name: "nx", forward: [-1, 0, 0], up: [0, -1, 0] },
  { name: "py", forward: [0, 1, 0], up: [0, 0, 1] },
  { name: "ny", forward: [0, -1, 0], up: [0, 0, -1] },
  { name: "pz", forward: [0, 0, 1], up: [0, -1, 0] },
  { name: "nz", forward: [0, 0, -1], up: [0, -1, 0] }
];
var cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
function faceRight(face) {
  const f = CUBE_FACES[face];
  return cross(f.up, f.forward);
}
function faceBasisMat3(face) {
  const f = CUBE_FACES[face];
  const r = faceRight(face);
  return [r[0], r[1], r[2], f.up[0], f.up[1], f.up[2], f.forward[0], f.forward[1], f.forward[2]];
}
var CUBE_FACE_BASES = [0, 1, 2, 3, 4, 5].map(faceBasisMat3);

// shaders/src/runtime/preflight.js
var GLSL_ONLY_HINT = "#version";
function mrtFormatBytes(format) {
  switch (format) {
    case "rgba32f":
    case "rgba32float":
      return 16;
    case "rgba8":
    case "rgba8unorm":
      return 4;
    case "r32f":
    case "r32float":
      return 4;
    case "r16f":
    case "r16float":
      return 2;
    case "r8":
    case "r8unorm":
      return 1;
    default:
      return 8;
  }
}
function isGLSLSource(text) {
  return typeof text === "string" && text.includes(GLSL_ONLY_HINT);
}
function isWGSLBucket(bucket) {
  if (!bucket) return false;
  if (bucket.wgsl) return true;
  if (bucket.source) return !isGLSLSource(bucket.source);
  return !!bucket.fragment && !isGLSLSource(bucket.fragment);
}
function isGLSLBucket(bucket) {
  if (!bucket) return false;
  if (bucket.source) return isGLSLSource(bucket.source);
  return !!(bucket.glsl || bucket.fragment);
}
function definitionPasses(definition) {
  if (!definition || typeof definition !== "object") return [];
  if (Array.isArray(definition.passes)) return definition.passes;
  return [];
}
function definitionTextures(definition) {
  if (!definition || typeof definition !== "object") return null;
  if (definition.textures instanceof Map) return definition.textures;
  if (definition.textures && typeof definition.textures === "object") {
    return new Map(Object.entries(definition.textures));
  }
  return null;
}
function preflightEffect(definition, capabilities, shaders) {
  const caps = capabilities || {};
  const shadersArg = shaders || definition && definition.shaders;
  const hasShaderInfo = shadersArg && typeof shadersArg === "object" && Object.keys(shadersArg).length > 0;
  const buckets = hasShaderInfo ? shadersArg : {};
  const passes = definitionPasses(definition);
  const textures = definitionTextures(definition);
  const webgl2Reasons = [];
  const webgpuReasons = [];
  const formatChanges = [];
  const clamps = [];
  const budget = caps.maxColorBytesPerSample;
  const maxDrawBuffers = caps.maxDrawBuffers;
  const maxTextureSize = caps.maxTextureSize;
  for (const pass of passes) {
    const program = pass && pass.program;
    if (!program) continue;
    const bucket = buckets[program];
    if (hasShaderInfo) {
      if (!isGLSLBucket(bucket)) {
        webgl2Reasons.push(`program '${program}' has no GLSL source (pass '${pass.name || program}')`);
      }
      if (!isWGSLBucket(bucket)) {
        webgpuReasons.push(`program '${program}' has no WGSL source (pass '${pass.name || program}')`);
      }
    }
    const outputCount = pass.outputs ? Object.keys(pass.outputs).length : 0;
    if (typeof maxDrawBuffers === "number" && outputCount > maxDrawBuffers) {
      const reason = `pass '${pass.name || program}' writes ${outputCount} color attachments, device allows ${maxDrawBuffers}`;
      webgl2Reasons.push(reason);
      webgpuReasons.push(reason);
    }
    if (budget && outputCount > 1) {
      const entries = Object.values(pass.outputs).map((texId) => ({
        texId,
        spec: textures ? textures.get(texId) : void 0
      }));
      let total = entries.reduce((sum, entry) => sum + mrtFormatBytes(entry.spec && entry.spec.format), 0);
      if (total > budget) {
        for (let i = entries.length - 1; i >= 0 && total > budget; i--) {
          const spec = entries[i].spec;
          if (!spec) continue;
          if (spec.format === "rgba32f" || spec.format === "rgba32float") {
            formatChanges.push({
              texture: entries[i].texId,
              pass: pass.name || pass.id || program,
              from: spec.format,
              to: "rgba16f",
              budget
            });
            total -= 8;
          }
        }
      }
    }
  }
  if (textures && typeof maxTextureSize === "number") {
    for (const [texId, spec] of textures) {
      if (!spec || typeof spec !== "object") continue;
      for (const field of ["width", "height", "depth"]) {
        const value = spec[field];
        if (typeof value === "number" && value > maxTextureSize) {
          clamps.push({ texture: texId, field, requested: value, limit: maxTextureSize });
        }
      }
    }
  }
  return {
    backends: {
      webgl2: { authorable: webgl2Reasons.length === 0, reasons: webgl2Reasons },
      webgpu: { authorable: webgpuReasons.length === 0, reasons: webgpuReasons }
    },
    formatChanges,
    clamps
  };
}

function reverseRows(image) {
  const { width, height, data } = image;
  const rowBytes = width * 4;
  const row = new Uint8Array(rowBytes);
  for (let top = 0, bottom = (height - 1) * rowBytes; top < bottom; top += rowBytes, bottom -= rowBytes) {
    row.set(data.subarray(top, top + rowBytes));
    data.copyWithin(top, bottom, bottom + rowBytes);
    data.set(row, bottom);
  }
  return image;
}
// shaders/src/runtime/pipeline.js
var TAU2 = Math.PI * 2;
function oscSine(t) {
  return (1 - Math.cos(t * TAU2)) * 0.5;
}
function oscTri(t) {
  const tf = t - Math.floor(t);
  return 1 - Math.abs(tf * 2 - 1);
}
function oscSaw(t) {
  return t - Math.floor(t);
}
function oscSawInv(t) {
  return 1 - (t - Math.floor(t));
}
function oscSquare(t) {
  return t - Math.floor(t) >= 0.5 ? 1 : 0;
}
function hasLifecycleHook(effectDef, hook) {
  if (!effectDef) return false;
  const configKey = "_config" + hook.charAt(0).toUpperCase() + hook.slice(1);
  if (typeof effectDef[configKey] === "function") return true;
  return typeof effectDef[hook] === "function" && effectDef[hook] !== Effect.prototype[hook];
}
function hash21(px, py, s) {
  let x = (px * 234.34 + s) % 1;
  let y = (py * 435.345 + s) % 1;
  if (x < 0) x += 1;
  if (y < 0) y += 1;
  const p = x + y + (x + y) * 34.23;
  return x * y * p % 1;
}
function noise2D(px, py, s) {
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  let fx = px - ix;
  let fy = py - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash21(ix, iy, s);
  const b = hash21(ix + 1, iy, s);
  const c = hash21(ix, iy + 1, s);
  const d = hash21(ix + 1, iy + 1, s);
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}
function oscNoise(t, seed) {
  const temporal = t % 1;
  const angle = temporal * TAU2;
  const radius = 2;
  const loopX = Math.cos(angle) * radius;
  const loopY = Math.sin(angle) * radius;
  const n1 = noise2D(loopX + seed, loopY + seed, seed);
  const n2 = noise2D(loopX + seed * 2, loopY + seed * 2, seed);
  return (n1 + n2) / 2;
}
function oscNoise2d(time, speed, seed) {
  const periodicValue = (x, v) => (Math.sin((x - v) * TAU2) + 1) * 0.5;
  const px = (Math.abs(seed % 16) + 0.5) / 16;
  const py = (Math.abs(Math.floor(seed / 16) % 16) + 0.5) / 16;
  const timeNoise = noise2D(px, py, seed + 12345);
  const valueNoise = noise2D(px, py, seed);
  const scaledTime = periodicValue(time, timeNoise) * speed;
  return periodicValue(scaledTime, valueNoise);
}
var AUTOMATION_FIELD_RANGES = {
  unit: { min: 0, max: 1 },
  oscillatorSpeed: { min: -20, max: 20 },
  oscillatorOffset: { min: -1, max: 1 },
  oscillatorSeed: { min: 1, max: 9999 },
  midiSensitivity: { min: 0, max: 10 }
};
var MAX_AUTOMATION_DEPTH2 = 8;
var INTEGRATION_NODES = [
  -0.9894009349916499,
  -0.9445750230732326,
  -0.8656312023878318,
  -0.755404408355003,
  -0.6178762444026438,
  -0.4580167776572274,
  -0.2816035507792589,
  -0.0950125098376374,
  0.0950125098376374,
  0.2816035507792589,
  0.4580167776572274,
  0.6178762444026438,
  0.755404408355003,
  0.8656312023878318,
  0.9445750230732326,
  0.9894009349916499
];
var INTEGRATION_WEIGHTS = [
  0.0271524594117541,
  0.0622535239386479,
  0.0951585116824928,
  0.1246289712555339,
  0.1495959888165767,
  0.1691565193950025,
  0.1826034150449236,
  0.1894506104550685,
  0.1894506104550685,
  0.1826034150449236,
  0.1691565193950025,
  0.1495959888165767,
  0.1246289712555339,
  0.0951585116824928,
  0.0622535239386479,
  0.0271524594117541
];
var INTEGRATION_RULES = [
  { nodes: INTEGRATION_NODES, weights: INTEGRATION_WEIGHTS },
  {
    nodes: [
      -0.9602898564975363,
      -0.7966664774136267,
      -0.525532409916329,
      -0.1834346424956498,
      0.1834346424956498,
      0.525532409916329,
      0.7966664774136267,
      0.9602898564975363
    ],
    weights: [
      0.1012285362903763,
      0.2223810344533745,
      0.3137066458778873,
      0.362683783378362,
      0.362683783378362,
      0.3137066458778873,
      0.2223810344533745,
      0.1012285362903763
    ]
  },
  {
    nodes: [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526],
    weights: [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]
  },
  {
    nodes: [-0.5773502691896257, 0.5773502691896257],
    weights: [1, 1]
  }
];
function isAutomationValue(value) {
  return value && typeof value === "object" && (value.type === "Oscillator" || value.type === "Midi" || value.type === "Audio" || value._ast?.type === "Oscillator" || value._ast?.type === "Midi" || value._ast?.type === "Audio");
}
function scaleAutomationValue(value, range) {
  if (!range || !Number.isFinite(range.min) || !Number.isFinite(range.max)) return value;
  return range.min + value * (range.max - range.min);
}
function resolveAutomationField(value, normalizedTime, range, externalState, depth, stack, fallback, context) {
  if (isAutomationValue(value)) {
    return evaluateAutomation(value, normalizedTime, range, externalState, depth + 1, stack, context);
  }
  return Number.isFinite(value) ? value : fallback;
}
function hasDynamicAutomationFields(config) {
  const fields = config.type === "Midi" || config._ast?.type === "Midi" ? ["min", "max", "sensitivity"] : ["min", "max"];
  return fields.some((field) => isAutomationValue(config[field]));
}
function oscPrimitive(type, x) {
  const whole = Math.floor(x);
  const fraction = x - whole;
  switch (type) {
    case 0:
      return x * 0.5 - Math.sin(x * TAU2) / (2 * TAU2);
    case 1: {
      const partial = fraction < 0.5 ? fraction * fraction : 2 * fraction - fraction * fraction - 0.5;
      return whole * 0.5 + partial;
    }
    case 2:
      return whole * 0.5 + fraction * fraction * 0.5;
    case 3:
      return x - (whole * 0.5 + fraction * fraction * 0.5);
    case 4:
      return whole * 0.5 + Math.max(0, fraction - 0.5);
    default:
      return null;
  }
}
function canIntegrateOscillatorExactly(config) {
  return config.oscType >= 0 && config.oscType <= 4 && [config.min, config.max, config.speed, config.offset, config.seed].every(Number.isFinite);
}
function integrateSimpleOscillator(config, normalizedTime) {
  const { oscType, min, max, speed, offset } = config;
  if (speed === 0) {
    return evaluateOscillator(config, 0, null, 0, /* @__PURE__ */ new Set()) * normalizedTime;
  }
  const start = oscPrimitive(oscType, offset);
  const end = oscPrimitive(oscType, offset + speed * normalizedTime);
  const rawIntegral = (end - start) / speed;
  return min * normalizedTime + (max - min) * rawIntegral;
}
function integrateAutomation(config, normalizedTime, range, externalState, depth, stack, context) {
  let integral;
  if ((config.type === "Oscillator" || config._ast?.type === "Oscillator") && canIntegrateOscillatorExactly(config)) {
    integral = integrateSimpleOscillator(config, normalizedTime);
  } else if ((config.type === "Midi" || config.type === "Audio" || config._ast?.type === "Midi" || config._ast?.type === "Audio") && !hasDynamicAutomationFields(config)) {
    integral = evaluateAutomation(
      config,
      normalizedTime,
      null,
      externalState,
      depth + 1,
      stack,
      context
    ) * normalizedTime;
  } else {
    const rule = INTEGRATION_RULES[Math.min(depth, INTEGRATION_RULES.length - 1)];
    const midpoint = normalizedTime * 0.5;
    const halfWidth = normalizedTime * 0.5;
    let sum = 0;
    for (let i = 0; i < rule.nodes.length; i++) {
      const sampleTime = midpoint + halfWidth * rule.nodes[i];
      sum += rule.weights[i] * evaluateAutomation(
        config,
        sampleTime,
        null,
        externalState,
        depth + 1,
        stack,
        context
      );
    }
    integral = halfWidth * sum;
  }
  if (!range || !Number.isFinite(range.min) || !Number.isFinite(range.max)) return integral;
  return range.min * normalizedTime + integral * (range.max - range.min);
}
function evaluateAutomation(config, normalizedTime, range, externalState, depth = 0, stack = /* @__PURE__ */ new Set(), context = { wallTime: Date.now() }) {
  if (!isAutomationValue(config) || depth > MAX_AUTOMATION_DEPTH2 || stack.has(config)) {
    return scaleAutomationValue(0, range);
  }
  stack.add(config);
  let value;
  try {
    if (config.type === "Oscillator" || config._ast?.type === "Oscillator") {
      value = evaluateOscillator(config, normalizedTime, externalState, depth, stack, context);
    } else if (config.type === "Midi" || config._ast?.type === "Midi") {
      const midiState = externalState?.midi?.getPortState ? externalState.midi.getPortState(config) : externalState?.midi;
      const min = resolveAutomationField(
        config.min,
        normalizedTime,
        AUTOMATION_FIELD_RANGES.unit,
        externalState,
        depth,
        stack,
        0,
        context
      );
      const max = resolveAutomationField(
        config.max,
        normalizedTime,
        AUTOMATION_FIELD_RANGES.unit,
        externalState,
        depth,
        stack,
        1,
        context
      );
      const sensitivity = resolveAutomationField(
        config.sensitivity,
        normalizedTime,
        AUTOMATION_FIELD_RANGES.midiSensitivity,
        externalState,
        depth,
        stack,
        1,
        context
      );
      value = evaluateMidi(config, midiState, context.wallTime, min, max, sensitivity);
    } else if (config._invalid) {
      value = Number.isFinite(config.min) ? config.min : 0;
    } else {
      const min = resolveAutomationField(
        config.min,
        normalizedTime,
        AUTOMATION_FIELD_RANGES.unit,
        externalState,
        depth,
        stack,
        0,
        context
      );
      const max = resolveAutomationField(
        config.max,
        normalizedTime,
        AUTOMATION_FIELD_RANGES.unit,
        externalState,
        depth,
        stack,
        1,
        context
      );
      value = evaluateAudio(config, externalState?.audio, min, max);
    }
  } finally {
    stack.delete(config);
  }
  return scaleAutomationValue(value, range);
}
function evaluateOscillator(osc, normalizedTime, externalState, depth = 0, stack = /* @__PURE__ */ new Set(), context) {
  const { oscType } = osc;
  const min = resolveAutomationField(
    osc.min,
    normalizedTime,
    AUTOMATION_FIELD_RANGES.unit,
    externalState,
    depth,
    stack,
    0,
    context
  );
  const max = resolveAutomationField(
    osc.max,
    normalizedTime,
    AUTOMATION_FIELD_RANGES.unit,
    externalState,
    depth,
    stack,
    1,
    context
  );
  const offset = resolveAutomationField(
    osc.offset,
    normalizedTime,
    AUTOMATION_FIELD_RANGES.oscillatorOffset,
    externalState,
    depth,
    stack,
    0,
    context
  );
  const seed = resolveAutomationField(
    osc.seed,
    normalizedTime,
    AUTOMATION_FIELD_RANGES.oscillatorSeed,
    externalState,
    depth,
    stack,
    1,
    context
  );
  const phase = isAutomationValue(osc.speed) ? integrateAutomation(
    osc.speed,
    normalizedTime,
    AUTOMATION_FIELD_RANGES.oscillatorSpeed,
    externalState,
    depth,
    stack,
    context
  ) : normalizedTime * (Number.isFinite(osc.speed) ? osc.speed : 1);
  const t = phase + offset;
  let value;
  switch (oscType) {
    case 0:
      value = oscSine(t);
      break;
    case 1:
      value = oscTri(t);
      break;
    case 2:
      value = oscSaw(t);
      break;
    case 3:
      value = oscSawInv(t);
      break;
    case 4:
      value = oscSquare(t);
      break;
    case 5:
      value = oscNoise(t, seed);
      break;
    case 6: {
      const speed = resolveAutomationField(
        osc.speed,
        normalizedTime,
        AUTOMATION_FIELD_RANGES.oscillatorSpeed,
        externalState,
        depth,
        stack,
        1,
        context
      );
      value = oscNoise2d(normalizedTime + offset, Number.isFinite(speed) ? speed : 1, seed);
      break;
    }
    default:
      value = 0;
  }
  return min + value * (max - min);
}
function evaluateMidi(config, midiState, currentTime, min = config.min, max = config.max, sensitivity = config.sensitivity) {
  if (config._invalid || !midiState) return min;
  const { mode } = config;
  const hasZone = config.zone !== void 0;
  if (hasZone && (config.channel !== void 0 || config.zone !== 0 && config.zone !== 1)) return min;
  if (config.members !== void 0 && (!hasZone || !Number.isInteger(config.members) || config.members < 1 || config.members > 15)) return min;
  if (!hasZone && mode >= 5 && (!Number.isInteger(config.channel) || config.channel < 1 || config.channel > 16)) return min;
  const voice = hasZone ? midiState.getZoneVoice?.(config) : null;
  if (hasZone && !voice) return min;
  const channel = hasZone ? voice.channel : midiState.getChannel(config.channel);
  const note = voice ? { ...voice, gate: 1 } : channel;
  let rawValue = 0;
  switch (mode) {
    case 0:
      rawValue = note.key;
      break;
    case 1:
      if (note.gate === 1) {
        rawValue = note.key;
      }
      break;
    case 2:
      if (note.gate === 1) {
        rawValue = note.velocity;
      }
      break;
    case 3:
      if (note.gate === 1) {
        rawValue = note.key;
        const elapsed = currentTime - note.time;
        const decay = Math.min(1, elapsed * sensitivity * 1e-3);
        rawValue = rawValue * (1 - decay);
      }
      break;
    case 5:
    // 7-bit control change
    case 6: {
      const cc = config.cc ?? 1;
      if (!Number.isInteger(cc) || cc < 0 || cc > (mode === 6 ? 31 : 127)) return min;
      const normalized2 = mode === 6 ? (channel.cc14?.[cc] ?? 0) / 16383 : (channel.cc?.[cc] ?? 0) / 127;
      return min + normalized2 * (max - min);
    }
    case 7:
      if (!Number.isInteger(config.nrpn) || config.nrpn < 0 || config.nrpn > 16382) return min;
      return min + (channel.nrpn?.get(config.nrpn) ?? 0) / 16383 * (max - min);
    case 8:
      return min + (channel.pitchBend ?? 8192) / 16383 * (max - min);
    case 9:
      return min + (channel.pressure ?? 0) / 127 * (max - min);
    case 10:
      return min + (channel.polyPressure?.[note.key] ?? 0) / 127 * (max - min);
    case 4:
    // velocity (default) - velocity with falloff
    default:
      if (note.gate === 1) {
        rawValue = note.velocity;
        const elapsed = currentTime - note.time;
        const decay = Math.min(1, elapsed * sensitivity * 1e-3);
        rawValue = rawValue * (1 - decay);
      }
      break;
  }
  const normalized = rawValue / 127;
  return min + normalized * (max - min);
}
function hasAudioSelectorIntent(config) {
  const source = config._ast?.type === "Audio" ? config._ast : config;
  return config.name !== void 0 || config.id !== void 0 || config.channel !== void 0 || source.name !== void 0 || source.id !== void 0 || source.channel !== void 0;
}
function isValidAudioSelector(config) {
  const source = config._ast?.type === "Audio" ? config._ast : config;
  if (source.name !== void 0 && config.name === void 0 || source.id !== void 0 && config.id === void 0 || source.channel !== void 0 && config.channel === void 0) return false;
  if (config.name !== void 0 && (typeof config.name !== "string" || !config.name)) return false;
  if (config.id !== void 0 && (typeof config.id !== "string" || !config.id || !config.name)) return false;
  return Number.isInteger(config.channel) && config.channel >= 1 && config.channel <= 32;
}
function evaluateAudio(config, audioState, min = config.min, max = config.max) {
  if (config._invalid) return min;
  if (!audioState) return min;
  const { band } = config;
  const hasSelector = hasAudioSelectorIntent(config);
  if (hasSelector && !isValidAudioSelector(config)) return min;
  const selectedState = hasSelector ? audioState.getDeviceChannelState?.(config) : audioState;
  if (!selectedState) return min;
  let rawValue = 0;
  switch (band) {
    case 0:
      rawValue = selectedState.low;
      break;
    case 1:
      rawValue = selectedState.mid;
      break;
    case 2:
      rawValue = selectedState.high;
      break;
    case 4:
      if (selectedState.rawReady !== true) return min;
      rawValue = (Math.max(-1, Math.min(1, selectedState.raw || 0)) + 1) * 0.5;
      break;
    case 3:
      rawValue = selectedState.vol;
      break;
    default:
      rawValue = 0;
      break;
  }
  rawValue = Math.max(0, Math.min(1, rawValue));
  return min + rawValue * (max - min);
}
function reportSinkError(error, sink) {
  if (typeof sink?.onError === "function") sink.onError(error);
}
var Pipeline = class {
  constructor(graph, backend, options = {}) {
    this.graph = graph;
    this.backend = backend;
    this.texturePooling = options.texturePooling === true;
    this._textureAliases = /* @__PURE__ */ new Map();
    this.sinkManager = new SinkManager({ onError: reportSinkError });
    this._sinkDescriptor = {
      width: 0,
      height: 0,
      format: "rgba8unorm",
      colorSpace: "srgb",
      alphaMode: "premultiplied",
      fps: 60
    };
    if (typeof backend?.present === "function") {
      this.sinkManager.add(new CanvasSink(backend));
    }
    this._disposed = false;
    this.diagnostics = new DiagnosticCollector();
    this._warnedDimensionFallbacks = /* @__PURE__ */ new Set();
    this.frameIndex = 0;
    this.lastTime = 0;
    this._hasTimeReference = false;
    this.surfaces = /* @__PURE__ */ new Map();
    this._mipTargets = [];
    this.globalUniforms = {};
    this.width = 0;
    this.height = 0;
    this.frameReadTextures = /* @__PURE__ */ new Map();
    this.frameWriteTextures = /* @__PURE__ */ new Map();
    this.animationDuration = 10;
    this._frameState = {
      frameIndex: 0,
      time: 0,
      globalUniforms: null,
      surfaces: {},
      writeSurfaces: {},
      graph: null,
      screenWidth: 0,
      screenHeight: 0
    };
    this._surfaceKeys = [];
    this._writeSurfaceKeys = [];
    this._oscillatorPassProxy = {
      uniforms: {}
    };
    this._resolvedUniforms = {};
    this.lastPassCount = 0;
    this.isCompiling = false;
    this._tileOffset = null;
    this._fullResolution = null;
    this.externalState = {
      midi: null,
      // MidiState instance
      audio: null
      // AudioState instance
    };
    this._asyncRenders = /* @__PURE__ */ new Map();
    this._asyncInitPromises = /* @__PURE__ */ new Map();
    this._lifecycleEffects = /* @__PURE__ */ new Map();
    this._initLifecycleDone = /* @__PURE__ */ new Set();
    this._runtimeUniforms = /* @__PURE__ */ new Map();
    this._hasRuntimeUniforms = false;
    this._updateContext = { time: 0, delta: 0, uniforms: null };
  }
  /**
   * Register an output sink for the selected render surface.
   * @param {{configure: Function, submit: Function, close: Function}} sink
   * @returns {() => void} Idempotent sink removal function
   */
  addSink(sink) {
    return this.sinkManager.add(sink);
  }
  /**
   * Report whether a registered sink asks to skip drawing the next frame.
   * @returns {boolean}
   */
  shouldDeferRender() {
    return this.sinkManager.shouldDeferRender();
  }
  /**
   * Set the MIDI state for midi() function resolution.
   * The host application should create a MidiState instance and pass it here.
   * @param {import('./external-input.js').MidiState} midiState
   */
  setMidiState(midiState) {
    this.externalState.midi = midiState;
  }
  /**
   * Set the audio state for audio() function resolution.
   * The host application should create an AudioState instance and pass it here.
   * @param {import('./external-input.js').AudioState} audioState
   */
  setAudioState(audioState) {
    this.externalState.audio = audioState;
  }
  /**
   * Get device capabilities from the backend.
   * Useful for UI to show/hide options or adjust defaults.
   * @returns {{isMobile: boolean, floatBlend: boolean, floatLinear: boolean, colorBufferFloat: boolean, maxDrawBuffers: number, maxTextureSize: number, maxColorBytesPerSample: number, maxStateSize: number}}
   */
  getCapabilities() {
    return this.backend?.capabilities || {
      isMobile: false,
      floatBlend: true,
      floatLinear: true,
      colorBufferFloat: true,
      maxDrawBuffers: 8,
      maxTextureSize: 4096,
      maxColorBytesPerSample: 64,
      maxStateSize: 2048
    };
  }
  /**
   * Set the animation duration for oscillators.
   * Oscillators loop evenly over this duration.
   * @param {number} seconds - Animation loop duration in seconds
   */
  setAnimationDuration(seconds) {
    this.animationDuration = seconds;
  }
  /**
   * Initialize the pipeline
   * @param {number} width - Width in pixels
   * @param {number} height - Height in pixels
   */
  async init(width, height) {
    await this.backend.init();
    await this.compilePrograms();
    this.resize(width, height);
  }
  /**
   * Compile all shader programs referenced by a graph.
   * Sets isCompiling flag to prevent render loop from executing during compilation.
   * When a program fails, the backend gets back the programs it held before
   * this call, so a rejected candidate never replaces a program that the
   * current graph renders with.
   * @param {object} [graph] - The graph to compile; the current graph by default
   */
  async compilePrograms(graph = this.graph) {
    if (!graph || !graph.passes) return;
    this.isCompiling = true;
    const backend = this.backend;
    const programs = backend?.programs;
    const accepted = programs instanceof Map ? new Map(programs) : null;
    const ownsRetention = Boolean(accepted && backend && !backend._retainedPrograms);
    if (ownsRetention) {
      backend._retainedPrograms = new Set(accepted.values());
    }
    try {
      const compiled = /* @__PURE__ */ new Set();
      for (const pass of graph.passes) {
        if (compiled.has(pass.program)) continue;
        const spec = this.resolveProgramSpec(pass, graph);
        if (!spec) {
          throw {
            code: "ERR_PROGRAM_SPEC_MISSING",
            program: pass.program,
            pass: pass.id
          };
        }
        await backend.compileProgram(pass.program, spec);
        compiled.add(pass.program);
      }
      if (ownsRetention) {
        for (const [id, program] of accepted) {
          if (programs.get(id) !== program) backend.releaseProgram?.(program);
        }
      }
    } catch (error) {
      if (accepted) this.restorePrograms(accepted);
      throw error;
    } finally {
      if (ownsRetention && backend._retainedPrograms) {
        backend._retainedPrograms = null;
      }
      this.isCompiling = false;
    }
  }
  /**
   * Give the backend back the programs in `accepted`, and release every
   * program compiled since.
   * @param {Map} accepted - The backend's programs before a compile began
   */
  restorePrograms(accepted) {
    const programs = this.backend.programs;
    for (const [id, program] of programs) {
      if (accepted.get(id) !== program) this.backend.releaseProgram?.(program);
    }
    programs.clear();
    for (const [id, program] of accepted) programs.set(id, program);
  }
  /**
   * Resolve the program specification for a pass
   * @param {object} pass - A pass of `graph`
   * @param {object} [graph] - The graph that holds the pass; the current graph by default
   */
  resolveProgramSpec(pass, graph = this.graph) {
    const programs = graph?.programs;
    if (programs instanceof Map && programs.has(pass.program)) {
      return programs.get(pass.program);
    }
    if (programs && typeof programs === "object" && programs[pass.program]) {
      return programs[pass.program];
    }
    return null;
  }
  /**
   * Resize the pipeline
   * @param {number} width - Width in pixels
   * @param {number} height - Height in pixels
   */
  resize(width, height) {
    this.width = width;
    this.height = height;
    this._sinkDescriptor.width = width;
    this._sinkDescriptor.height = height;
    this.sinkManager.configure(this._sinkDescriptor);
    this.createSurfaces();
    this.refreshMipTargets();
    const defaultUniforms = this.collectDefaultUniforms();
    this.recreateTextures(defaultUniforms);
    this.initAsyncEffects();
    this.initLifecycleEffects();
  }
  /**
   * Production lifecycle hooks.
   * Called after texture allocation, on resize, and on hot recompile (the
   * same sites as initAsyncEffects()). Rebuilds the managed-effect map from
   * the current graph and calls onInit() once per effect instance per
   * pipeline lifetime — effects are registry singletons shared by nodes,
   * and recompiles must not re-run onInit.
   */
  initLifecycleEffects() {
    if (!this.graph || !this.graph.passes) return;
    this._lifecycleEffects.clear();
    const seen = /* @__PURE__ */ new Set();
    for (const pass of this.graph.passes) {
      if (!pass.effectKey || seen.has(pass.effectKey)) continue;
      seen.add(pass.effectKey);
      const effectDef = getEffect(pass.effectKey);
      if (!effectDef) continue;
      if (!hasLifecycleHook(effectDef, "onInit") && !hasLifecycleHook(effectDef, "onUpdate") && !hasLifecycleHook(effectDef, "onDestroy")) continue;
      this._lifecycleEffects.set(pass.effectKey, effectDef);
      if (hasLifecycleHook(effectDef, "onInit") && !this._initLifecycleDone.has(pass.effectKey)) {
        this._initLifecycleDone.add(pass.effectKey);
        effectDef.onInit();
      }
    }
  }
  /**
   * Invoke the onUpdate hook of every managed effect once per frame and
   * collect the uniforms each hook returns. Context mirrors the test
   * harness: { time, delta, uniforms } with the pipeline's global uniforms.
   */
  _invokeUpdateHooks(time, deltaTime) {
    this._hasRuntimeUniforms = false;
    if (this._runtimeUniforms.size > 0) this._runtimeUniforms.clear();
    for (const [effectKey, effectDef] of this._lifecycleEffects) {
      if (!hasLifecycleHook(effectDef, "onUpdate")) continue;
      this._updateContext.time = time;
      this._updateContext.delta = deltaTime;
      this._updateContext.uniforms = this.globalUniforms;
      const runtimeUniforms = effectDef.onUpdate(this._updateContext);
      if (runtimeUniforms && typeof runtimeUniforms === "object") {
        this._runtimeUniforms.set(effectKey, runtimeUniforms);
        this._hasRuntimeUniforms = true;
      }
    }
  }
  /**
   * Overlay onUpdate-returned uniforms onto a pass's resolved uniforms.
   * Fallback semantics: a hook's uniform binds only when the pass does not
   * already resolve that key, so DSL/step-provided values — including
   * shipped effects' authored defaults (synth/media's imageSize) — keep
   * priority and existing behavior is preserved. Rare path: only taken
   * when an effect's onUpdate hook returned uniforms.
   */
  _withRuntimeUniforms(pass, runtimeUniforms) {
    const merged = Object.assign({}, pass.uniforms);
    for (const key in runtimeUniforms) {
      if (merged[key] === void 0) merged[key] = runtimeUniforms[key];
    }
    return Object.assign({}, pass, { uniforms: merged });
  }
  /**
   * Initialize effects that have asyncInit handlers.
   * Called after texture allocation and on seed change.
   */
  initAsyncEffects() {
    if (!this.graph || !this.graph.passes) return;
    for (const cancel of this._asyncRenders.values()) cancel();
    this._asyncRenders.clear();
    if (this._asyncDebounceTimers) {
      for (const timer of this._asyncDebounceTimers.values()) clearTimeout(timer);
      this._asyncDebounceTimers.clear();
    }
    this._asyncParamCache?.clear();
    const seen = /* @__PURE__ */ new Set();
    for (const pass of this.graph.passes) {
      if (!pass.effectKey || !pass.nodeId || seen.has(pass.nodeId)) continue;
      seen.add(pass.nodeId);
      const effectDef = getEffect(pass.effectKey);
      if (!effectDef) continue;
      if (!effectDef._configAsyncInit && effectDef.asyncInit === Effect.prototype.asyncInit) continue;
      this._startAsyncInit(pass.nodeId, effectDef, { params: this._compiledAsyncParams(pass, effectDef) });
    }
  }
  /**
   * Compiled per-node params for one asyncInit node. pass.uniforms holds
   * the node's DSL arguments and globals defaults at compile time, keyed
   * by uniform name; map them to param names over the host's
   * globalUniforms, with the effect's globals defaults as the last
   * fallback. Node-compiled values win over globals: setUniform() keeps
   * both in sync for uniforms the host sets, and a node's own DSL
   * arguments must not be clobbered by an unrelated global.
   * @param {object} pass - Graph pass with compiled uniforms
   * @param {object} effectDef - Effect definition with globals specs
   * @returns {object} Params for asyncInit(context.params)
   */
  _compiledAsyncParams(pass, effectDef) {
    const params = { ...this.globalUniforms };
    for (const [paramName, spec] of Object.entries(effectDef.globals || {})) {
      const uniform = spec.uniform || paramName;
      const value = pass.uniforms?.[uniform] ?? spec.default;
      if (value !== void 0) params[paramName] = value;
    }
    return params;
  }
  /**
   * Check if an async effect needs regen based on step-specific param changes.
   * Called by ProgramState._applyToPipeline with the step's own values.
   * Only regens the specific node — never touches other effects.
   */
  checkAsyncRegen(nodeId, effectKey, stepValues) {
    const effectDef = getEffect(effectKey);
    if (!effectDef) return;
    if (!effectDef._configAsyncInit && effectDef.asyncInit === Effect.prototype.asyncInit) return;
    if (!this._asyncParamCache) this._asyncParamCache = /* @__PURE__ */ new Map();
    const cache = this._asyncParamCache.get(nodeId) || {};
    let changed = false;
    for (const [paramName, value] of Object.entries(stepValues)) {
      if (paramName === "alpha" || paramName.startsWith("_")) continue;
      if (value === void 0 || value === null) continue;
      if (typeof value === "object") continue;
      if (!effectDef.globals?.[paramName]) continue;
      if (cache[paramName] !== value) {
        changed = true;
        cache[paramName] = value;
      }
    }
    this._asyncParamCache.set(nodeId, cache);
    if (changed) {
      this._startAsyncInit(nodeId, effectDef, { debounce: true, params: stepValues });
    }
  }
  /**
   * Run checkAsyncRegen for every asyncInit node whose effect reads this
   * uniform, with the node's current param values.
   * @param {string} uniformName - The uniform setUniform just changed
   * @private
   */
  _regenAsyncForUniform(uniformName) {
    const seen = /* @__PURE__ */ new Set();
    for (const pass of this.graph.passes) {
      if (!pass.nodeId || !pass.effectKey || seen.has(pass.nodeId)) continue;
      const effectDef = getEffect(pass.effectKey);
      if (!effectDef?.globals) continue;
      if (!effectDef._configAsyncInit && effectDef.asyncInit === Effect.prototype.asyncInit) continue;
      const params = {};
      let reads = false;
      for (const [paramName, spec] of Object.entries(effectDef.globals)) {
        const uniform = spec.uniform || paramName;
        if (uniform === uniformName) reads = true;
        const value = pass.uniforms?.[uniform] ?? this.globalUniforms[uniform];
        if (value !== void 0) params[paramName] = value;
      }
      if (!reads) continue;
      seen.add(pass.nodeId);
      this.checkAsyncRegen(pass.nodeId, pass.effectKey, params);
    }
  }
  _startAsyncInit(nodeId, effectDef, { debounce = false, params = null } = {}) {
    if (debounce) {
      if (!this._asyncDebounceTimers) this._asyncDebounceTimers = /* @__PURE__ */ new Map();
      const prevTimer = this._asyncDebounceTimers.get(nodeId);
      if (prevTimer) clearTimeout(prevTimer);
      this._asyncDebounceTimers.set(nodeId, setTimeout(() => {
        this._asyncDebounceTimers.delete(nodeId);
        this._startAsyncInit(nodeId, effectDef, { debounce: false, params });
      }, 300));
      return;
    }
    const prevCancel = this._asyncRenders.get(nodeId);
    if (prevCancel) prevCancel();
    let cancelled = false;
    this._asyncRenders.set(nodeId, () => {
      cancelled = true;
    });
    const drawParams = params ? { ...params } : { ...this.globalUniforms };
    for (const [paramName, spec] of Object.entries(effectDef.globals || {})) {
      if (isAutomationValue(drawParams[paramName])) drawParams[paramName] = spec.default;
    }
    if (!this._asyncParamCache) this._asyncParamCache = /* @__PURE__ */ new Map();
    const drawn = {};
    for (const [paramName, spec] of Object.entries(effectDef.globals || {})) {
      const value = drawParams[paramName] ?? drawParams[spec.uniform];
      if (value !== void 0 && value !== null && typeof value !== "object") drawn[paramName] = value;
    }
    this._asyncParamCache.set(nodeId, drawn);
    const context = {
      updateTexture: (texName, canvas) => {
        if (cancelled) return;
        const texId = `${nodeId}_${texName}`;
        this.backend.updateTextureFromSource(texId, canvas, { flipY: true, context2d: canvas.getContext?.("2d") });
      },
      width: this.width,
      height: this.height,
      params: drawParams,
      isCancelled: () => cancelled
    };
    const run = Promise.resolve(effectDef.asyncInit(context)).catch((err) => {
      console.error(`[Pipeline] asyncInit error for ${nodeId}:`, err);
    }).finally(() => {
      if (this._asyncInitPromises.get(nodeId) === run) this._asyncInitPromises.delete(nodeId);
    });
    this._asyncInitPromises.set(nodeId, run);
  }
  /**
   * Resolve once every asyncInit started so far has settled, including a
   * debounced regeneration that is already scheduled. Async CPU effects
   * (fibers, scratches, strayHair, ...) draw their overlay over several
   * frames; a host or test that captures a frame awaits this instead of
   * counting frames. Errors are logged by the pipeline and do not reject.
   * @returns {Promise<void>}
   */
  async whenAsyncInitsSettled() {
    while (this._asyncInitPromises.size > 0 || (this._asyncDebounceTimers?.size ?? 0) > 0) {
      if (this._asyncInitPromises.size > 0) {
        await Promise.all([...this._asyncInitPromises.values()]);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }
  }
  /**
   * Collect uniform values from all passes for resolving parameter-based
   * texture dimensions. Per-effect uniforms (zoom, stateSize, ...) are
   * authoritative on each pass; the chain-scoped variants written by the
   * expander (e.g. `zoom_chain_0`) carry the per-effect value into a
   * unique key so different chains don't clobber each other when the
   * passes are merged here.
   */
  collectDefaultUniforms() {
    const uniforms = {};
    if (this.graph && this.graph.passes) {
      for (const pass of this.graph.passes) {
        if (pass.uniforms) {
          Object.assign(uniforms, pass.uniforms);
        }
      }
    }
    return uniforms;
  }
  /**
   * Describe the browser audio captures required by the compiled graph.
   * Hosts use this runtime view so inline and multiline DSL forms behave the
   * same as let-bound automation sources.
   *
   * @returns {{needsLegacy: boolean, needsLegacyRaw: boolean, selected: Array<{id: string|null, name: string, channel: number, needsRaw: boolean}>}}
   */
  getAudioInputRequirements() {
    let needsLegacy = false;
    let needsLegacyRaw = false;
    const selected = [];
    const selectedKeys = /* @__PURE__ */ new Set();
    const visited = /* @__PURE__ */ new Set();
    const visit = (value) => {
      if (!value || typeof value !== "object" || visited.has(value)) return;
      visited.add(value);
      if (value.type === "Audio" || value._ast?.type === "Audio") {
        const hasSelectorIntent = hasAudioSelectorIntent(value);
        const hasValidBand = value._invalid !== true && Number.isInteger(value.band) && value.band >= 0 && value.band <= 4;
        if (!hasValidBand) return;
        visit(value.min);
        visit(value.max);
        if (hasSelectorIntent && isValidAudioSelector(value)) {
          const requirement = {
            id: typeof value.id === "string" && value.id.length > 0 ? value.id : null,
            name: value.name ?? null,
            channel: value.channel ?? 1,
            needsRaw: value.band === 4
          };
          const key = JSON.stringify([requirement.id, requirement.name, requirement.channel]);
          if (selectedKeys.has(key)) {
            const existing = selected.find((candidate) => candidate.id === requirement.id && candidate.name === requirement.name && candidate.channel === requirement.channel);
            if (existing && requirement.needsRaw) existing.needsRaw = true;
          } else {
            selectedKeys.add(key);
            selected.push(requirement);
          }
        } else if (!hasSelectorIntent) {
          needsLegacy = true;
          if (value.band === 4) needsLegacyRaw = true;
        }
        return;
      }
      if (Array.isArray(value)) {
        for (const item of value) visit(item);
        return;
      }
      if (ArrayBuffer.isView(value)) return;
      for (const item of Object.values(value)) visit(item);
    };
    for (const pass of this.graph?.passes || []) {
      const effectDef = pass.effectKey ? getEffect(pass.effectKey) : null;
      if (effectDef?.tags?.includes("audio")) needsLegacy = true;
      visit(pass.uniforms);
    }
    return { needsLegacy, needsLegacyRaw, selected };
  }
  /**
   * Create global output surfaces (o0, o1, o2, o3, o4, o5, o6, o7)
   * Also scans the graph for any other required global surfaces (starting with global_)
   */
  /**
   * Check if a texture ID is a global surface reference and extract the name.
   * Supports "global_name" pattern.
   * Returns null if not a global, otherwise returns the surface name.
   */
  parseGlobalName(texId) {
    if (typeof texId !== "string") return null;
    if (texId.startsWith("global_")) {
      return texId.replace("global_", "");
    }
    return null;
  }
  /**
   * Check if a uniform name belongs to the volumeSize family
   * (unscoped, chain-scoped, or node-scoped).
   * @param {string} name - Uniform name
   * @returns {boolean}
   */
  isVolumeSizeUniform(name) {
    return name === "volumeSize" || name.startsWith("volumeSize_chain_") || name.startsWith("volumeSize_node_");
  }
  /**
   * Clamp a volumeSize value so the volume atlas (volumeSize × volumeSize²)
   * fits the device's maximum texture size, snapping down power-of-two so
   * the clamped size matches the effects' own size choices. Mobile WebKit
   * caps WebGL2 MAX_TEXTURE_SIZE at 8192, where volumeSize 128 demands a
   * 128×16384 atlas: the allocation fails, the volume samples as zeros,
   * and 3D renders degrade to a flat gray "solid cube". No-op when the
   * backend reports no maxTextureSize (headless stubs) or the atlas fits.
   * @param {number} value - Requested volume size
   * @returns {number} A volume size whose atlas fits the device
   */
  clampVolumeSize(value) {
    const maxTextureSize = this.backend?.capabilities?.maxTextureSize;
    if (typeof value !== "number" || !maxTextureSize || value * value <= maxTextureSize) {
      return value;
    }
    let clamped = 16;
    while (clamped * 2 * (clamped * 2) <= maxTextureSize && clamped * 2 < value) {
      clamped *= 2;
    }
    if (!this._warnedVolumeClamps) this._warnedVolumeClamps = /* @__PURE__ */ new Set();
    const warnKey = `${value}->${clamped}`;
    if (!this._warnedVolumeClamps.has(warnKey)) {
      this._warnedVolumeClamps.add(warnKey);
      console.warn(`[Pipeline] Capping volumeSize from ${value} to ${clamped}: the ${value}x${value * value} volume atlas exceeds this device's max texture size (${maxTextureSize})`);
    }
    return clamped;
  }
  /**
   * Clamp every volumeSize-family uniform baked into the graph's passes
   * (expander output) to the device limit. Runs from createSurfaces() so
   * cold init, resize, and hot recompile all pass through it before any
   * atlas is sized. Automation configs are left alone.
   */
  clampGraphVolumeSizes() {
    if (!this.graph || !this.graph.passes) return;
    for (const pass of this.graph.passes) {
      if (!pass.uniforms) continue;
      for (const key of Object.keys(pass.uniforms)) {
        if (!this.isVolumeSizeUniform(key)) continue;
        const value = pass.uniforms[key];
        if (typeof value !== "number") continue;
        const clamped = this.clampVolumeSize(value);
        if (clamped !== value) {
          pass.uniforms[key] = clamped;
        }
      }
    }
  }
  /**
   * Byte cost per sample of a color attachment format, for the MRT
   * attachment budget. Unlisted formats (including defaulted rgba16f
   * surfaces) cost 8. Delegates to the shared preflight implementation so
   * Pipeline.applyMrtFormatBudget() and preflightEffect() stay in lockstep.
   * @param {string|undefined} format - Texture format name
   * @returns {number} Bytes per sample
   */
  mrtFormatBytes(format) {
    return mrtFormatBytes(format);
  }
  /**
   * Static preflight of this pipeline's effect graph against device
   * capabilities. Runs the same analysis as
   * preflightEffect() — per-backend authorability, predicted MRT
   * format demotions, and predicted maxTextureSize clamps — before any
   * program is compiled. Read-only; never mutates the graph.
   * @param {object} [capabilities] - Defaults to the active backend's
   *   capabilities (Pipeline.getCapabilities()).
   * @returns {{ backends: {webgl2: {authorable: boolean, reasons: string[]}, webgpu: {authorable: boolean, reasons: string[]}}, formatChanges: Array, clamps: Array }}
   */
  preflight(capabilities) {
    const caps = capabilities || this.getCapabilities();
    const shaders = {};
    for (const pass of this.graph?.passes || []) {
      if (!pass.program) continue;
      const spec = this.resolveProgramSpec(pass);
      if (spec) shaders[pass.program] = spec;
    }
    const definition = {
      passes: this.graph?.passes || [],
      textures: this.graph?.textures,
      shaders
    };
    return preflightEffect(definition, caps, Object.keys(shaders).length ? shaders : void 0);
  }
  /**
   * Demote trailing rgba32f attachments of over-budget MRT passes to
   * rgba16f so the framebuffer stays within the device's color-attachment
   * byte budget. Apple GPUs enforce Metal's 32-bytes-per-sample rule on
   * WebGL2 framebuffers (FRAMEBUFFER_UNSUPPORTED past it, measured on
   * iOS 26.5), where pointsEmit's xyz+vel+rgba MRT (16+16+4 = 36 bytes)
   * fails every frame. Demoting from the last attachment backward keeps
   * the highest-precision-need attachments (agent positions) intact.
   * No-op when the backend reports no maxColorBytesPerSample or every
   * group already fits.
   */
  applyMrtFormatBudget() {
    const budget = this.backend?.capabilities?.maxColorBytesPerSample;
    if (!budget || !this.graph || !this.graph.passes || !this.graph.textures) return;
    for (const pass of this.graph.passes) {
      if (!pass.outputs) continue;
      const texIds = Object.values(pass.outputs);
      if (texIds.length <= 1) continue;
      const entries = texIds.map((texId) => ({ texId, spec: this.graph.textures.get(texId) }));
      let total = entries.reduce((sum, entry) => sum + this.mrtFormatBytes(entry.spec?.format), 0);
      if (total <= budget) continue;
      for (let i = entries.length - 1; i >= 0 && total > budget; i--) {
        const spec = entries[i].spec;
        if (!spec) continue;
        if (spec.format === "rgba32f" || spec.format === "rgba32float") {
          console.warn(`[Pipeline] Demoting MRT attachment ${entries[i].texId} from ${spec.format} to rgba16f: pass ${pass.id} needs ${total} bytes/sample, device allows ${budget}`);
          spec.format = "rgba16f";
          total -= 8;
        }
      }
    }
  }
  /**
   * Destroy and recreate a 2D texture. When the previous texture record was
   * marked `persistent` (opt-in via the texture spec), its contents are
   * resampled into the replacement through backend.copyTexture(), so the
   * texture survives resize and parameter-driven recreation at its new size.
   * @param {string} texId - Texture id to recreate
   * @param {object} spec - New texture spec { width, height, format, usage, ... }
   */
  recreateTexturePreserving(texId, spec) {
    const existingTex = this.backend.textures?.get?.(texId);
    let preserveId = null;
    if (existingTex && !existingTex.is3D && existingTex.persistent) {
      preserveId = `${texId}__preserve_tmp`;
      this.backend.createTexture(preserveId, {
        width: existingTex.width,
        height: existingTex.height,
        format: existingTex.format,
        // A mipmapped source is copied through the WebGPU resample
        // path even when this temporary has the same dimensions.
        usage: ["render", "sample", "copySrc", "copyDst"]
      });
      this.backend.copyTexture(texId, preserveId);
    }
    this.backend.destroyTexture(texId);
    this.backend.createTexture(texId, spec);
    if (preserveId) {
      this.backend.copyTexture(preserveId, texId);
      this.backend.destroyTexture(preserveId);
    }
  }
  /**
   * Recompute the list of texture ids whose mip chains must be regenerated
   * after each frame. Global surfaces map their single graph spec to both
   * halves of the double-buffered surface.
   */
  refreshMipTargets() {
    this._mipTargets.length = 0;
    if (!this.graph || !this.graph.textures) return;
    for (const [texId, spec] of this.graph.textures) {
      if (!spec.mipmaps) continue;
      if (texId.startsWith("global_")) {
        const surfaceName = this.parseGlobalName(texId);
        if (surfaceName && this.surfaces.has(surfaceName)) {
          const surface = this.surfaces.get(surfaceName);
          this._mipTargets.push(surface.read, surface.write);
        }
      } else {
        this._mipTargets.push(texId);
      }
    }
  }
  createSurfaces() {
    this.clampGraphVolumeSizes();
    this.applyMrtFormatBudget();
    const surfaceNames = /* @__PURE__ */ new Set([
      "o0",
      "o1",
      "o2",
      "o3",
      "o4",
      "o5",
      "o6",
      "o7",
      "geo0",
      "geo1",
      "geo2",
      "geo3",
      "geo4",
      "geo5",
      "geo6",
      "geo7",
      "vol0",
      "vol1",
      "vol2",
      "vol3",
      "vol4",
      "vol5",
      "vol6",
      "vol7"
    ]);
    const readBeforeWriteSurfaces = /* @__PURE__ */ new Set();
    const writtenSurfaces = /* @__PURE__ */ new Set();
    const meshNames = /* @__PURE__ */ new Set(["mesh0", "mesh1", "mesh2", "mesh3", "mesh4", "mesh5", "mesh6", "mesh7"]);
    const defaultUniforms = this.collectDefaultUniforms();
    const meshTexturePattern = /^mesh\d+_(positions|normals|uvs)$/;
    if (this.graph && this.graph.passes) {
      for (const pass of this.graph.passes) {
        if (pass.inputs) {
          for (const texId of Object.values(pass.inputs)) {
            const globalName = this.parseGlobalName(texId);
            if (globalName && !meshTexturePattern.test(globalName)) {
              surfaceNames.add(globalName);
              if (!writtenSurfaces.has(globalName)) {
                readBeforeWriteSurfaces.add(globalName);
              }
            }
          }
        }
        if (pass.outputs || pass.storageTextures) {
          for (const texId of Object.values(pass.outputs || pass.storageTextures)) {
            const globalName = this.parseGlobalName(texId);
            if (globalName && !meshTexturePattern.test(globalName)) {
              surfaceNames.add(globalName);
              writtenSurfaces.add(globalName);
            }
          }
        }
      }
    }
    this._feedbackSurfaces = new Set(
      [...readBeforeWriteSurfaces].filter((name) => writtenSurfaces.has(name))
    );
    this._needsMidiNoteGrid = false;
    if (this.graph && this.graph.passes) {
      for (const pass of this.graph.passes) {
        if (pass.inputs) {
          for (const texId of Object.values(pass.inputs)) {
            if (texId === "midiNoteGrid") {
              this._needsMidiNoteGrid = true;
              break;
            }
          }
        }
        if (this._needsMidiNoteGrid) break;
      }
    }
    for (const name of surfaceNames) {
      const isVolume = /^vol[0-7]$/.test(name);
      let surfaceWidth = isVolume ? 64 : this.width;
      let surfaceHeight = isVolume ? 4096 : this.height;
      let surfaceFormat = "rgba16f";
      const underscoreId = `global_${name}`;
      let texSpec = this.graph?.textures?.get?.(underscoreId);
      if (texSpec) {
        surfaceWidth = this.resolveDimension(texSpec.width, this.width, defaultUniforms);
        surfaceHeight = this.resolveDimension(texSpec.height, this.height, defaultUniforms);
        if (texSpec.format) surfaceFormat = texSpec.format;
      }
      const oldSurface = this.surfaces.get(name);
      if (oldSurface) {
        const existingReadTex = this.backend.textures?.get?.(oldSurface.read);
        const existingWriteTex = this.backend.textures?.get?.(oldSurface.write);
        if (existingReadTex && existingWriteTex && existingReadTex.width === surfaceWidth && existingReadTex.height === surfaceHeight && existingReadTex.format === surfaceFormat && existingWriteTex.width === surfaceWidth && existingWriteTex.height === surfaceHeight && existingWriteTex.format === surfaceFormat) {
          continue;
        }
        this.recreateTexturePreserving(`global_${name}_read`, {
          width: surfaceWidth,
          height: surfaceHeight,
          format: surfaceFormat,
          usage: ["render", "sample", "copySrc", "copyDst", "storage"],
          mipmaps: texSpec?.mipmaps === true,
          persistent: texSpec?.persistent === true
        });
        this.recreateTexturePreserving(`global_${name}_write`, {
          width: surfaceWidth,
          height: surfaceHeight,
          format: surfaceFormat,
          usage: ["render", "sample", "copySrc", "copyDst", "storage"],
          mipmaps: texSpec?.mipmaps === true,
          persistent: texSpec?.persistent === true
        });
        continue;
      }
      this.backend.createTexture(`global_${name}_read`, {
        width: surfaceWidth,
        height: surfaceHeight,
        format: surfaceFormat,
        usage: ["render", "sample", "copySrc", "copyDst", "storage"],
        mipmaps: texSpec?.mipmaps === true,
        persistent: texSpec?.persistent === true
      });
      this.backend.createTexture(`global_${name}_write`, {
        width: surfaceWidth,
        height: surfaceHeight,
        format: surfaceFormat,
        usage: ["render", "sample", "copySrc", "copyDst", "storage"],
        mipmaps: texSpec?.mipmaps === true,
        persistent: texSpec?.persistent === true
      });
      this.surfaces.set(name, {
        read: `global_${name}_read`,
        write: `global_${name}_write`,
        currentFrame: 0
      });
    }
    for (const name of meshNames) {
      const oldSurface = this.surfaces.get(name);
      if (oldSurface) {
        continue;
      }
      const meshWidth = 256;
      const meshHeight = 256;
      this.backend.createTexture(`global_${name}_positions`, {
        width: meshWidth,
        height: meshHeight,
        format: "rgba32f",
        usage: ["render", "sample", "copySrc", "copyDst", "storage"]
      });
      this.backend.createTexture(`global_${name}_normals`, {
        width: meshWidth,
        height: meshHeight,
        format: "rgba32f",
        usage: ["render", "sample", "copySrc", "copyDst", "storage"]
      });
      this.backend.createTexture(`global_${name}_uvs`, {
        width: meshWidth,
        height: meshHeight,
        format: "rgba32f",
        usage: ["render", "sample", "copySrc", "copyDst", "storage"]
      });
      this.surfaces.set(name, {
        positions: `global_${name}_positions`,
        normals: `global_${name}_normals`,
        uvs: `global_${name}_uvs`,
        width: meshWidth,
        height: meshHeight
      });
    }
  }
  /**
   * Check if a dimension spec is dynamic (screen-relative, percentage, or parameter-based)
   * Fixed numeric values return false; everything else returns true.
   * @param {number|string|object} spec - Dimension specification
   * @returns {boolean} True if the spec should be re-resolved on resize
   */
  isDynamicDimension(spec) {
    if (typeof spec === "number") {
      return false;
    }
    if (typeof spec === "string") {
      return true;
    }
    if (typeof spec === "object" && spec !== null) {
      return true;
    }
    return true;
  }
  /**
   * Recreate textures with new dimensions based on current uniform values
   * @param {object} [uniforms] - Current uniform values for parameter-based sizing
   */
  recreateTextures(uniforms = {}) {
    if (!this.graph || !this.graph.textures) return;
    const previousAliases = this._textureAliases;
    this._textureAliases = this.texturePooling ? this.buildTexturePoolingPlan() : /* @__PURE__ */ new Map();
    this.releaseRegroupedTextures(previousAliases, this._textureAliases);
    for (const [texId, spec] of this.graph.textures.entries()) {
      const isGlobalSurface = texId.startsWith("global_") || texId.startsWith("global");
      if (isGlobalSurface) {
        const hasDynamicWidth = this.isDynamicDimension(spec.width);
        const hasDynamicHeight = this.isDynamicDimension(spec.height);
        if (!hasDynamicWidth && !hasDynamicHeight) {
          continue;
        }
      }
      const width = this.resolveDimension(spec.width, this.width, uniforms);
      const height = this.resolveDimension(spec.height, this.height, uniforms);
      if (isGlobalSurface) {
        const surfaceName = this.parseGlobalName(texId);
        if (!surfaceName || !this.surfaces.has(surfaceName)) {
          continue;
        }
        const surface = this.surfaces.get(surfaceName);
        const readTexId = surface.read;
        const writeTexId = surface.write;
        const expectedFormat = spec.format || "rgba16f";
        const existingReadTex = this.backend.textures?.get?.(readTexId);
        const existingWriteTex = this.backend.textures?.get?.(writeTexId);
        if (existingReadTex && existingWriteTex && existingReadTex.width === width && existingReadTex.height === height && existingReadTex.format === expectedFormat && existingWriteTex.width === width && existingWriteTex.height === height && existingWriteTex.format === expectedFormat) {
          continue;
        }
        const format = spec.format || "rgba16f";
        this.recreateTexturePreserving(readTexId, {
          width,
          height,
          format,
          usage: ["render", "sample", "copySrc", "copyDst", "storage"],
          mipmaps: spec.mipmaps === true,
          persistent: spec.persistent === true
        });
        this.recreateTexturePreserving(writeTexId, {
          width,
          height,
          format,
          usage: ["render", "sample", "copySrc", "copyDst", "storage"],
          mipmaps: spec.mipmaps === true,
          persistent: spec.persistent === true
        });
      } else {
        const storageId = this._textureAliases.get(texId);
        if (storageId && storageId !== texId) continue;
        const existingTex = this.backend.textures?.get?.(texId);
        if (existingTex && existingTex.width === width && existingTex.height === height && existingTex.format === spec.format && this.textureUsageCovers(existingTex, spec.usage)) {
          if (!spec.is3D || existingTex.depth === this.resolveDimension(spec.depth, width, uniforms)) {
            continue;
          }
        }
        if (spec.is3D) {
          const depth = this.resolveDimension(spec.depth, width, uniforms);
          this.backend.destroyTexture(texId);
          this.backend.createTexture3D(texId, {
            ...spec,
            width,
            height,
            depth
          });
        } else {
          this.recreateTexturePreserving(texId, {
            ...spec,
            width,
            height
          });
        }
      }
    }
    this.applyTextureAliases();
    this.refreshMipTargets();
  }
  /**
   * Whether a backend texture was created with every usage a spec asks for.
   * WebGPU records its usage flags; a backend that records none (WebGL2)
   * covers any usage.
   * @param {object} texture - Backend texture record
   * @param {string[]} [usage] - Spec usage names
   * @returns {boolean}
   */
  textureUsageCovers(texture, usage) {
    if (!Array.isArray(usage) || typeof texture.usage !== "number" || typeof this.backend.resolveUsage !== "function") return true;
    const needed = this.backend.resolveUsage(usage);
    return (texture.usage & needed) === needed;
  }
  /**
   * Build the pooling plan consumed from the analyzer's physical allocation
   * map (graph.allocations, produced by allocateResources()). Returns a Map
   * of virtualId -> storageId for every poolable texture; members of a
   * physical group share one backend texture created under the group's
   * primary (first) member id.
   *
   * A group is poolable only when every member carries an identical plain
   * 2D spec: persistent textures must keep their cross-frame contents, and
   * mipmapped/3D textures carry policy state a shared record must not
   * absorb. Groups with mismatched dimensions or formats fall back to
   * standalone textures.
   *
   * First-read safety: a member whose first touch in the pass list is an
   * input read (or that is sampled by its own producing pass) expects the
   * zero-initialized/previous-frame contents a standalone texture would
   * hold, so it is never pooled into a slot a group-mate writes earlier in
   * the same frame. The same protection excludes textures written by
   * partial/non-clearing passes — any explicit `drawMode` (points,
   * billboards, triangles) scatters geometry without covering the surface,
   * and `blend` makes the result depend on the destination's previous
   * contents — because pooled storage would hand them a group-mate's
   * content instead of their own accumulated state.
   * @returns {Map} Map<virtualId, storageId>
   */
  buildTexturePoolingPlan() {
    const allocations = this.graph?.allocations;
    const textures = this.graph?.textures;
    const aliases = /* @__PURE__ */ new Map();
    if (!(allocations instanceof Map) || !textures) return aliases;
    const firstTouchIsWrite = /* @__PURE__ */ new Map();
    const selfSampled = /* @__PURE__ */ new Set();
    const partiallyWritten = /* @__PURE__ */ new Set();
    for (const pass of this.graph.passes || []) {
      const inputs = new Set(Object.values(pass.inputs || {}));
      const outputs = Object.values(pass.outputs || {});
      if (pass.drawMode || pass.blend) {
        for (const texId of outputs) partiallyWritten.add(texId);
      } else if (pass.viewport && !pass.clear) {
        for (const texId of outputs) partiallyWritten.add(texId);
      }
      for (const texId of outputs) {
        if (!firstTouchIsWrite.has(texId)) firstTouchIsWrite.set(texId, true);
        if (inputs.has(texId)) selfSampled.add(texId);
      }
      for (const texId of inputs) {
        if (!firstTouchIsWrite.has(texId)) firstTouchIsWrite.set(texId, false);
      }
    }
    const groups = /* @__PURE__ */ new Map();
    for (const [texId, physicalId] of allocations) {
      if (!physicalId || !textures.has(texId)) continue;
      if (texId.startsWith("global")) continue;
      if (firstTouchIsWrite.get(texId) === false) continue;
      if (selfSampled.has(texId)) continue;
      if (partiallyWritten.has(texId)) continue;
      if (!groups.has(physicalId)) groups.set(physicalId, []);
      groups.get(physicalId).push(texId);
    }
    for (const members of groups.values()) {
      if (members.length < 2) continue;
      const specs = members.map((id) => textures.get(id));
      if (specs.some((spec) => !spec || spec.persistent === true || spec.mipmaps === true || spec.is3D === true)) {
        continue;
      }
      const signature = (spec) => JSON.stringify([spec.width, spec.height, spec.format]);
      const first = signature(specs[0]);
      if (!specs.every((spec) => signature(spec) === first)) continue;
      const storageId = members[0];
      for (const member of members) aliases.set(member, storageId);
    }
    return aliases;
  }
  /**
   * Destroy backend textures of pooling groups whose membership changed
   * since the previous plan, so the recreation loop rebuilds them with the
   * correct (standalone or re-grouped) sharing.
   */
  releaseRegroupedTextures(previousAliases, nextAliases) {
    if (!(previousAliases instanceof Map) || previousAliases.size === 0) return;
    const groups = /* @__PURE__ */ new Map();
    for (const [member, storage] of previousAliases) {
      if (!groups.has(storage)) groups.set(storage, []);
      groups.get(storage).push(member);
    }
    for (const [storage, members] of groups) {
      const unchanged = members.every((m) => nextAliases.get(m) === storage);
      if (unchanged) continue;
      for (const member of members) {
        if (this.backend.textures?.has?.(member)) {
          this.backend.destroyTexture(member);
        }
      }
    }
  }
  /**
   * Point every pooled secondary member's backend map entry at its group's
   * shared storage record, so pass execution binds the same texture through
   * either id.
   */
  applyTextureAliases() {
    for (const [member, storage] of this._textureAliases) {
      if (member === storage) continue;
      const record = this.backend.textures?.get?.(storage);
      if (!record) continue;
      const existing = this.backend.textures?.get?.(member);
      if (existing && existing !== record) {
        this.backend.destroyTexture(member);
      }
      this.backend.textures?.set?.(member, record);
    }
  }
  /**
   * Query the actual runtime texture allocation/reuse plan.
   *
   * Reports the analyzer's physical allocation map (graph.allocations) and
   * the sharing the renderer actually materialized: non-global graph
   * textures grouped by identical backend texture record. With texture
   * pooling enabled, members of a `sharedTextures` group are served by one
   * physical texture; without it every virtual texture owns its own record.
   * @returns {object} { pooling, allocations, sharedTextures, textures }
   */
  getResourcePlan() {
    const textures = this.graph?.textures;
    if (!textures) {
      return {
        pooling: this.texturePooling === true,
        allocations: /* @__PURE__ */ new Map(),
        sharedTextures: [],
        textures: []
      };
    }
    const allocations = this.graph.allocations instanceof Map ? this.graph.allocations : /* @__PURE__ */ new Map();
    const records = /* @__PURE__ */ new Map();
    for (const [texId] of textures) {
      if (texId.startsWith("global")) continue;
      const record = this.backend?.textures?.get?.(texId);
      if (!record) continue;
      if (!records.has(record)) records.set(record, { id: texId, members: [] });
      records.get(record).members.push(texId);
    }
    const textureRecords = [];
    const sharedTextures = [];
    for (const { id, members } of records.values()) {
      const record = this.backend.textures.get(id);
      textureRecords.push({
        id,
        width: record?.width,
        height: record?.height,
        format: record?.format,
        virtualTextures: members
      });
      if (members.length > 1) sharedTextures.push(members);
    }
    return {
      pooling: this.texturePooling === true,
      allocations,
      sharedTextures,
      textures: textureRecords
    };
  }
  /**
   * Update parameter-dependent textures when uniforms change
   * Call this when volumeSize or similar sizing parameters change
   * @param {object} uniforms - Current uniform values
   */
  updateParameterTextures(uniforms = {}) {
    this.recreateTextures(uniforms);
    this.refreshMipTargets();
  }
  /**
   * Check if a value is an automation config (oscillator, midi, audio)
   * These should not be overwritten by setUniform calls
   * @param {any} value - Value to check
   * @returns {boolean} True if this is an automation config
   */
  isAutomationConfig(value) {
    return isAutomationValue(value);
  }
  /**
   * Set tile region for tiled large-resolution rendering.
   * When set, shaders receive tileOffset and fullResolution uniforms
   * so they can compute global coordinates across the full image.
   * @param {{offset: number[], fullResolution: number[], renderScale?: number}} region
   * @param {number[]} region.offset - [x, y] pixel offset of this tile in the full image
   * @param {number[]} region.fullResolution - [w, h] dimensions of the complete output image
   * @param {number} [region.renderScale] - scale factor vs original canvas (e.g. 5.86 for 6000px from 1024px)
   */
  setTileRegion({ offset, fullResolution, renderScale }) {
    this._tileOffset = offset;
    this._fullResolution = fullResolution;
    this._renderScale = renderScale ?? 1;
  }
  /**
   * Clear tile region, returning to normal (non-tiled) rendering.
   */
  clearTileRegion() {
    this._tileOffset = null;
    this._fullResolution = null;
    this._renderScale = null;
  }
  /**
   * Render the current graph once per cube face into 6 face pixel buffers.
   * Faces are ordered +X,-X,+Y,-Y,+Z,-Z (GL cubemap order).
   *
   * The returned array is reused and its entries overwritten on every call;
   * copy the faces (or their `data`) if you need to retain them across calls.
   * The render style (lit blob vs raw sample) is whichever cubemap renderer the
   * graph ends in (renderCubemap3d / renderCubemapSurface) — not a parameter here.
   * yieldBetweenFaces awaits an animation frame before each face render so a
   * host render loop keeps painting during large (e.g. 1024px) captures.
   * @param {{size?:number, outputSurface?:string, time?:number, yieldBetweenFaces?:boolean}} cfg
   * @returns {Promise<Array<{width:number,height:number,data:Uint8Array}>>} reused buffer — copy if retaining
   */
  async renderCubemap({ size = 512, outputSurface = "o0", time = 0, yieldBetweenFaces = false } = {}) {
    const prevW = this.width, prevH = this.height;
    if (this.width !== size || this.height !== size) this.resize(size, size);
    if (!this._cubeFaces) this._cubeFaces = new Array(6);
    try {
      for (let face = 0; face < 6; face++) {
        if (yieldBetweenFaces) {
          await new Promise((resolve) => {
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              resolve();
            };
            if (typeof requestAnimationFrame === "function") requestAnimationFrame(finish);
            setTimeout(finish, 120);
          });
        }
        this.setUniform("cubeBasis", CUBE_FACE_BASES[face]);
        this.render(time);
        const surface = this.surfaces.get(outputSurface);
        if (!surface) {
          throw new Error(`renderCubemap: output surface "${outputSurface}" not found \u2014 the composition must write its cubemap-renderer result to it (e.g. .renderCubemapSurface().write(${outputSurface}))`);
        }
        const pixels = await this.backend.readPixels(surface.read);
        this._cubeFaces[face] = this.backend.getName() === "WebGPU" ? reverseRows(pixels) : pixels;
      }
    } finally {
      if (prevW !== size || prevH !== size) this.resize(prevW, prevH);
    }
    return this._cubeFaces;
  }
  /**
   * Set a global uniform value
   * Automatically triggers texture resizing if the parameter affects texture dimensions
   * NOTE: Does not overwrite automation configs (oscillator, midi, audio) in pass uniforms
   * @param {string} name - Uniform name
   * @param {any} value - Uniform value
   */
  setUniform(name, value) {
    if ((name === "stateSize" || name.startsWith("stateSize_node_")) && typeof value === "number") {
      const maxStateSize = this.backend?.capabilities?.maxStateSize || 2048;
      if (value > maxStateSize) {
        console.warn(`[Pipeline] Capping stateSize from ${value} to ${maxStateSize} for device compatibility`);
        value = maxStateSize;
      }
    }
    if (this.isVolumeSizeUniform(name) && typeof value === "number") {
      value = this.clampVolumeSize(value);
    }
    const oldValue = this.globalUniforms[name];
    this.globalUniforms[name] = value;
    if (name === "palette" && typeof value === "number") {
      const expanded = expandPalette(value);
      if (expanded) {
        for (const [uName, uValue] of Object.entries(expanded)) {
          this.setUniform(uName, uValue);
        }
      }
    }
    const isScopedUniform = /_node_\d+$/.test(name) || /_chain_\d+$/.test(name);
    if (this.graph && this.graph.passes) {
      for (const pass of this.graph.passes) {
        if (pass.uniforms && name in pass.uniforms) {
          const currentValue = pass.uniforms[name];
          if (!this.isAutomationConfig(currentValue)) {
            pass.uniforms[name] = value;
          }
        }
        if (pass.uniformAliases && pass.uniforms) {
          for (const [shaderName, globalName] of Object.entries(pass.uniformAliases)) {
            if (globalName !== name || this.isAutomationConfig(pass.uniforms[shaderName])) continue;
            pass.uniforms[shaderName] = Array.isArray(value) ? value.slice() : value;
          }
        }
        if (!isScopedUniform && pass.uniforms) {
          for (const key of Object.keys(pass.uniforms)) {
            if (key.startsWith(name + "_node_") || key.startsWith(name + "_chain_")) {
              const currentValue = pass.uniforms[key];
              if (!this.isAutomationConfig(currentValue)) {
                pass.uniforms[key] = value;
                this.globalUniforms[key] = value;
              }
            }
          }
        }
      }
    }
    if (this.graph && this.graph.passes) {
      this._regenAsyncForUniform(name);
    }
    if (oldValue !== value && this.graph && this.graph.textures) {
      let affectsTextures = false;
      for (const spec of this.graph.textures.values()) {
        if (this.dimensionReferencesParam(spec.width, name) || this.dimensionReferencesParam(spec.height, name) || spec.depth && this.dimensionReferencesParam(spec.depth, name) || this.dimensionReferencesScopedParam(spec.width, name) || this.dimensionReferencesScopedParam(spec.height, name) || spec.depth && this.dimensionReferencesScopedParam(spec.depth, name)) {
          affectsTextures = true;
          break;
        }
      }
      if (affectsTextures) {
        this.updateParameterTextures({ ...this.globalUniforms, ...this.collectDefaultUniforms() });
      }
    }
  }
  /**
   * Broadcast a runtime update to a chain-scoped param to all other passes
   * in the same chain. The scoped variant name (e.g. 'volumeSize_chain_0')
   * uniquely identifies chain membership — any pass that has it in its
   * uniforms belongs to that chain (the expander seeds it via pipelineUniforms
   * propagation, so every pass in the chain holds a copy).
   *
   * Without this broadcast, runtime updates would leave per-pass copies
   * inconsistent, and `collectDefaultUniforms()`'s last-write-wins merge
   * would pick a stale value — causing atlas sizing to ignore the source
   * emitter's new value.
   *
   * For consumer passes that inherit the unscoped uniform from upstream
   * (`pass.inheritsVolumeSize`), also update the unscoped value so the
   * shader sees the new size. Currently only volumeSize has this inherit
   * semantics; downstream 3D effects use it.
   */
  broadcastChainScopedParam(sourcePass, uniformName, scopedName) {
    if (!this.graph || !this.graph.passes || !sourcePass.uniforms) return;
    let value = sourcePass.uniforms[uniformName];
    if (uniformName === "volumeSize" && typeof value === "number") {
      const clamped = this.clampVolumeSize(value);
      if (clamped !== value) {
        value = clamped;
        sourcePass.uniforms[uniformName] = clamped;
        if (scopedName in sourcePass.uniforms) {
          sourcePass.uniforms[scopedName] = clamped;
        }
      }
    }
    for (const otherPass of this.graph.passes) {
      if (otherPass === sourcePass || !otherPass.uniforms) continue;
      if (!(scopedName in otherPass.uniforms)) continue;
      otherPass.uniforms[scopedName] = value;
      if (uniformName === "volumeSize" && otherPass.inheritsVolumeSize && uniformName in otherPass.uniforms) {
        otherPass.uniforms[uniformName] = value;
      }
    }
  }
  /**
   * Check if a dimension spec references a specific parameter directly.
   * Matches both `{ param: 'X' }` (used by 3D atlases, particle state) and
   * `{ screenDivide: 'X' }` (used by sim surfaces).
   * @param {number|string|object} spec - Dimension specification
   * @param {string} paramName - Parameter name to check for
   * @returns {boolean} True if the spec references the parameter
   */
  dimensionReferencesParam(spec, paramName) {
    return typeof spec === "object" && spec !== null && (spec.param === paramName || spec.screenDivide === paramName);
  }
  /**
   * Check if a dimension spec references a scoped variant of a parameter.
   * Scoped params take two forms:
   *   - `paramName_node_N` (per-particle-pipeline, e.g. stateSize_node_5)
   *   - `paramName_chain_N` (per-chain, e.g. volumeSize_chain_0, zoom_chain_0)
   * @param {number|string|object} spec - Dimension specification
   * @param {string} paramName - Base parameter name to check for
   * @returns {boolean} True if the spec references a scoped version of the parameter
   */
  dimensionReferencesScopedParam(spec, paramName) {
    if (typeof spec !== "object" || spec === null) return false;
    const ref = typeof spec.param === "string" ? spec.param : typeof spec.screenDivide === "string" ? spec.screenDivide : null;
    if (!ref) return false;
    return ref.startsWith(paramName + "_node_") || ref.startsWith(paramName + "_chain_");
  }
  /**
   * Resolve dimension spec to actual pixel value
   * @param {number|string|object} spec - Dimension specification
   * @param {number} screenSize - Screen dimension for relative specs
   * @param {object} [uniforms] - Current uniform values for param references
   */
  resolveDimension(spec, screenSize, uniforms = {}, { min = 1 } = {}) {
    if (typeof spec === "number") {
      return Math.max(min, Math.floor(spec));
    }
    if (spec === "screen" || spec === "auto" || spec === "input" || spec === "resolution") {
      return screenSize;
    }
    if (typeof spec === "string" && spec.endsWith("%")) {
      const percent = parseFloat(spec);
      return Math.max(min, Math.floor(screenSize * percent / 100));
    }
    if (typeof spec === "object") {
      if (spec.param !== void 0) {
        const hasTransform = spec.power !== void 0 || spec.multiply !== void 0;
        const paramDefault = spec.paramDefault ?? 64;
        let value = uniforms[spec.param] ?? paramDefault;
        if (spec.multiply !== void 0) {
          value *= spec.multiply;
        }
        if (spec.power !== void 0) {
          value = Math.pow(value, spec.power);
        }
        if (hasTransform && uniforms[spec.param] === void 0 && spec.default !== void 0) {
          value = spec.default;
        }
        if (!Number.isFinite(Number(value))) {
          if (spec.default !== void 0) {
            value = spec.default;
          } else {
            value = paramDefault;
            if (spec.multiply !== void 0) value *= spec.multiply;
            if (spec.power !== void 0) value = Math.pow(value, spec.power);
          }
        }
        return Math.max(min, Math.floor(value));
      }
      if (spec.screenDivide !== void 0) {
        let divisor = uniforms[spec.screenDivide] ?? spec.default ?? 1;
        if (!Number.isFinite(Number(divisor))) divisor = spec.default ?? 1;
        return Math.max(min, Math.round(screenSize / divisor));
      }
      if (spec.scale !== void 0) {
        let computed = Math.floor(screenSize * spec.scale);
        if (spec.clamp) {
          if (spec.clamp.min !== void 0) {
            computed = Math.max(spec.clamp.min, computed);
          }
          if (spec.clamp.max !== void 0) {
            computed = Math.min(spec.clamp.max, computed);
          }
        }
        return Math.max(min, computed);
      }
    }
    if (spec !== void 0 && spec !== null) {
      let key = typeof spec === "object" ? null : String(spec);
      if (key === null) {
        try {
          key = JSON.stringify(spec);
        } catch {
          key = "[unserializable]";
        }
      }
      if (!this._warnedDimensionFallbacks.has(key)) {
        this._warnedDimensionFallbacks.add(key);
        console.warn(`[Pipeline] Unknown dimension spec ${key}; falling back to screen size (${screenSize})`);
        this.diagnostics.add({
          code: "ERR_DIMENSION_FALLBACK",
          backend: this.backend && typeof this.backend.getName === "function" ? this.backend.getName() : "unknown",
          stage: "dimension",
          spec: key,
          fallback: "screen"
        });
      }
    }
    return screenSize;
  }
  /**
   * Sync the internal time reference to a specific value.
   * Call this when pausing to ensure subsequent paused renders have deltaTime = 0.
   * @param {number} time - The normalized time value to sync to
   */
  syncTime(time) {
    this.lastTime = time;
    this._hasTimeReference = true;
  }
  /**
   * Execute a single frame.
   * Skips rendering if compilation is in progress to avoid race conditions
   * where passes reference programs that haven't been compiled yet.
   */
  render(time = 0, presentationTimestamp) {
    if (this.isCompiling) {
      return;
    }
    let deltaTime = this._hasTimeReference ? time - this.lastTime : 0;
    if (deltaTime < 0) deltaTime += 1;
    this.syncTime(time);
    this.updateGlobalUniforms(time, deltaTime);
    this._invokeUpdateHooks(time, deltaTime);
    this.frameReadTextures.clear();
    this.frameWriteTextures.clear();
    for (const [name, surface] of this.surfaces.entries()) {
      this.frameReadTextures.set(name, surface.read);
      this.frameWriteTextures.set(name, surface.write);
    }
    this.backend.beginFrame(this.getFrameState());
    let passCount = 0;
    if (this.graph && this.graph.passes) {
      try {
        for (let i = 0; i < this.graph.passes.length; i++) {
          const originalPass = this.graph.passes[i];
          if (originalPass.viewport !== void 0) {
            this.resolvePassViewport(originalPass);
          }
          let pass = this.resolvePassUniforms(originalPass, time);
          if (originalPass.viewport !== void 0) {
            this.resolvePassViewport(pass, originalPass);
          }
          if (this._hasRuntimeUniforms && pass.effectKey !== void 0) {
            const runtimeUniforms = this._runtimeUniforms.get(pass.effectKey);
            if (runtimeUniforms) {
              pass = this._withRuntimeUniforms(pass, runtimeUniforms);
            }
          }
          if (this.shouldSkipPass(pass)) {
            continue;
          }
          const repeatCount = this.resolveRepeatCount(pass);
          for (let iter = 0; iter < repeatCount; iter++) {
            try {
              const state = this.getFrameState();
              this.backend.executePass(pass, state);
              passCount++;
              this.updateFrameSurfaceBindings(pass, state);
            } catch (err) {
              console.error(`[Pipeline.render] ERROR executing pass ${pass.id}: ${err.detail || err.message || JSON.stringify(err)}`);
              throw err;
            }
            if (repeatCount > 1) {
              this.adoptIterationBindings(pass);
            }
          }
        }
      } catch (loopErr) {
        console.error(`[Pipeline.render] LOOP ERROR: ${loopErr.detail || loopErr.message || JSON.stringify(loopErr)}`);
        throw loopErr;
      }
    }
    if (this._mipTargets.length > 0 && typeof this.backend.generateMipmaps === "function") {
      this.backend.generateMipmaps(this._mipTargets);
    }
    this.backend.endFrame();
    const renderSurfaceName = this.graph?.renderSurface;
    if (renderSurfaceName) {
      const renderSurface = this.surfaces.get(renderSurfaceName);
      if (renderSurface) {
        const presentId = this.frameReadTextures?.get(renderSurfaceName) ?? renderSurface.read;
        if (presentationTimestamp === void 0) {
          presentationTimestamp = typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
        }
        this.sinkManager.submit(presentId, presentationTimestamp);
      }
    }
    this.swapBuffers();
    this.lastPassCount = passCount;
    this.frameIndex++;
  }
  /**
   * Update global uniforms (time, resolution, etc.)
   * Mutates existing object to avoid per-frame allocation
   */
  updateGlobalUniforms(time, deltaTime) {
    const g = this.globalUniforms;
    const aspectValue = this.width / this.height;
    g.time = time;
    g.deltaTime = deltaTime;
    g.frame = this.frameIndex;
    if (!g.resolution) {
      g.resolution = [this.width, this.height];
    } else {
      g.resolution[0] = this.width;
      g.resolution[1] = this.height;
    }
    if (!g.tileOffset) {
      g.tileOffset = [0, 0];
    }
    if (!g.fullResolution) {
      g.fullResolution = [this.width, this.height];
    }
    if (this._tileOffset) {
      g.tileOffset[0] = this._tileOffset[0];
      g.tileOffset[1] = this._tileOffset[1];
    } else {
      g.tileOffset[0] = 0;
      g.tileOffset[1] = 0;
    }
    if (this._fullResolution) {
      g.fullResolution[0] = this._fullResolution[0];
      g.fullResolution[1] = this._fullResolution[1];
      const fullAspect = this._fullResolution[0] / this._fullResolution[1];
      g.aspect = fullAspect;
      g.aspectRatio = fullAspect;
      g.aspectInv = 1 / fullAspect;
      g.invFullResolution = [
        1 / this._fullResolution[0],
        1 / this._fullResolution[1]
      ];
    } else {
      g.fullResolution[0] = this.width;
      g.fullResolution[1] = this.height;
      g.aspect = aspectValue;
      g.aspectRatio = aspectValue;
      g.aspectInv = 1 / aspectValue;
      g.invFullResolution = [1 / this.width, 1 / this.height];
    }
    g.renderScale = this._renderScale || 1;
    if (this.externalState.audio?.waveform) {
      g.audioWaveform = this.externalState.audio.waveform;
    }
    if (this.externalState.audio?.spectrum) {
      g.audioSpectrum = this.externalState.audio.spectrum;
    }
    if (this.externalState.midi) {
      this.externalState.midi.updateNoteGrid();
      this.backend.uploadDataTexture("midiNoteGrid", this.externalState.midi.noteGrid, 128, 16);
      g.midiClockCount = this.externalState.midi.clockCount;
    } else if (this._needsMidiNoteGrid) {
      if (!this._emptyNoteGrid) this._emptyNoteGrid = new Float32Array(128 * 16 * 4);
      this.backend.uploadDataTexture("midiNoteGrid", this._emptyNoteGrid, 128, 16);
    }
    g.midiClockCount = g.midiClockCount || 0;
  }
  /**
   * Resolve automation values (oscillators, MIDI, audio) in a uniform value.
   * If the value is an automation configuration, evaluate it and scale by consumer range.
   * @param {any} value - The uniform value (may be an automation config)
   * @param {number} time - Current time in seconds
   * @param {Object} [paramSpec] - Consumer parameter range { min, max }
   * @returns {any} The resolved value
   */
  resolveUniformValue(value, time, paramSpec) {
    if (!isAutomationValue(value)) return value;
    const resolved = evaluateAutomation(value, time, paramSpec, this.externalState);
    return paramSpec?.type === "int" ? Math.round(resolved) : resolved;
  }
  /**
   * Resolve all oscillators in pass uniforms for the current frame.
   * Uses a pre-allocated proxy object to avoid per-frame allocations.
   * @param {Object} pass - The pass definition
   * @param {number} time - Current time in seconds
   * @returns {Object} Pass or proxy with resolved uniforms
   */
  resolvePassUniforms(pass, time) {
    if (!pass.uniforms) return pass;
    const resolvedUniforms = this._resolvedUniforms;
    let hasOscillators = false;
    for (const key in resolvedUniforms) {
      resolvedUniforms[key] = void 0;
    }
    for (const name in pass.uniforms) {
      const value = pass.uniforms[name];
      const spec = pass.uniformSpecs?.[name];
      const resolved = this.resolveUniformValue(value, time, spec);
      resolvedUniforms[name] = resolved;
      if (resolved !== value) {
        hasOscillators = true;
      }
    }
    if (!hasOscillators) {
      return pass;
    }
    const proxy = this._oscillatorPassProxy;
    proxy.id = pass.id;
    proxy.program = pass.program;
    proxy.inputs = pass.inputs;
    proxy.outputs = pass.outputs;
    proxy.clear = pass.clear;
    proxy.blend = pass.blend;
    proxy.drawMode = pass.drawMode;
    proxy.count = pass.count;
    proxy.repeat = pass.repeat;
    proxy.conditions = pass.conditions;
    proxy.viewport = pass.viewport;
    proxy.viewportResolved = pass.viewportResolved;
    proxy.drawBuffers = pass.drawBuffers;
    proxy.storageTextures = pass.storageTextures;
    proxy.samplerTypes = pass.samplerTypes;
    proxy.entryPoint = pass.entryPoint;
    const proxyUniforms = proxy.uniforms;
    proxy.uniforms = resolvedUniforms;
    this._resolvedUniforms = proxyUniforms;
    return proxy;
  }
  /**
   * Check if a pass should be skipped based on conditions
   */
  shouldSkipPass(pass) {
    if (!pass.conditions) return false;
    const { skipIf, runIf } = pass.conditions;
    if (skipIf) {
      for (const condition of skipIf) {
        const value = pass.uniforms?.[condition.uniform] ?? this.globalUniforms[condition.uniform];
        if (value === condition.equals) {
          return true;
        }
      }
    }
    if (runIf) {
      let shouldRun = true;
      for (const condition of runIf) {
        const value = pass.uniforms?.[condition.uniform] ?? this.globalUniforms[condition.uniform];
        if (value !== condition.equals) {
          shouldRun = false;
          break;
        }
      }
      if (!shouldRun) {
        return true;
      }
    }
    return false;
  }
  /**
   * Resolve the repeat count for a pass.
   * Supports static values or uniform-driven iteration counts.
   * @param {Object} pass - The pass definition
   * @returns {number} - Number of times to execute the pass
   */
  resolveRepeatCount(pass) {
    if (!pass.repeat) return 1;
    if (typeof pass.repeat === "number") {
      return Math.max(1, Math.floor(pass.repeat));
    }
    if (typeof pass.repeat === "string") {
      const value = this.globalUniforms[pass.repeat] ?? pass.uniforms?.[pass.repeat];
      if (typeof value === "number") {
        return Math.max(1, Math.floor(value));
      }
    }
    return 1;
  }
  /**
   * Resolve an authored pass viewport spec to backend {x, y, w, h} numbers.
   * The authored spec accepts the same dimension grammar as
   * texture sizes (numbers, 'screen', percentages, {param}/{screenDivide}/
   * {scale, clamp} forms) on the x/y/w/h/width/height keys. Resolution is
   * cached per pass: the reusable box is mutated in place each frame so
   * param-driven viewports track uniform changes without per-frame
   * allocation. The authored spec stays queryable on `pass.viewport`; the
   * resolved numbers land on `pass.viewportResolved`, which the backends
   * prefer over the raw spec.
   * @param {Object} pass - Pass providing the uniforms for resolution (the
   *   oscillator-resolved proxy when applicable)
   * @param {Object} [cacheHolder] - Object carrying the cached resolution
   *   (the original compiled pass; defaults to `pass`)
   */
  resolvePassViewport(pass, cacheHolder = pass) {
    const spec = cacheHolder.viewport;
    if (!spec || typeof spec !== "object") return;
    if (cacheHolder._viewportSpecSource !== spec) {
      Object.defineProperty(cacheHolder, "_viewportSpecSource", { value: spec, enumerable: false, configurable: true, writable: true });
      const isNumericBox = typeof spec.x === "number" && typeof spec.y === "number" && typeof spec.w === "number" && typeof spec.h === "number";
      if (isNumericBox) {
        Object.defineProperty(cacheHolder, "_viewportBox", { value: null, enumerable: false, configurable: true, writable: true });
        cacheHolder.viewportResolved = spec;
        if (pass !== cacheHolder) pass.viewportResolved = spec;
        return;
      }
      const box2 = { x: 0, y: 0, w: 0, h: 0 };
      Object.defineProperty(cacheHolder, "_viewportBox", { value: box2, enumerable: false, configurable: true, writable: true });
    }
    if (cacheHolder.viewportResolved === spec) {
      if (pass !== cacheHolder) pass.viewportResolved = spec;
      return;
    }
    const box = cacheHolder._viewportBox;
    const uniforms = pass.uniforms || {};
    box.x = this.resolveDimension(spec.x ?? 0, this.width, uniforms, { min: 0 });
    box.y = this.resolveDimension(spec.y ?? 0, this.height, uniforms, { min: 0 });
    const widthSpec = spec.w ?? spec.width;
    const heightSpec = spec.h ?? spec.height;
    box.w = widthSpec !== void 0 ? this.resolveDimension(widthSpec, this.width, uniforms) : this.width;
    box.h = heightSpec !== void 0 ? this.resolveDimension(heightSpec, this.height, uniforms) : this.height;
    cacheHolder.viewportResolved = box;
    if (pass !== cacheHolder) pass.viewportResolved = box;
  }
  /**
   * Adopt a repeated pass's frame-local ping-pong bindings into the
   * cross-frame surface record. Frame-local maps (frameReadTextures/
   * frameWriteTextures) are the source of truth -- updateFrameSurfaceBindings()
   * has already advanced them for this iteration; this mirrors those bindings
   * into this.surfaces so end-of-frame persistence and the surface.read/write
   * fallback stay consistent between iterations of a repeated pass. Do NOT
   * recompute the swap from this.surfaces here: a preceding non-repeat pass
   * (e.g. a seed pass) advances only the frame-local maps, so this.surfaces
   * can be stale when this first runs, and re-deriving from it would clobber
   * the correct binding.
   * @param {Object} pass - The pass that just executed
   */
  adoptIterationBindings(pass) {
    const outputs = pass.outputs || pass.storageTextures;
    if (!outputs) return;
    for (const outputName of Object.values(outputs)) {
      if (typeof outputName !== "string") continue;
      const globalName = this.parseGlobalName(outputName);
      if (!globalName) continue;
      const surface = this.surfaces.get(globalName);
      if (!surface) continue;
      const frameRead = this.frameReadTextures?.get(globalName);
      const frameWrite = this.frameWriteTextures?.get(globalName);
      if (frameRead !== void 0) surface.read = frameRead;
      if (frameWrite !== void 0) surface.write = frameWrite;
    }
  }
  /**
   * Swap double-buffered surfaces at end of frame.
   *
   * For state surfaces (xyz, vel, rgba, trail), graph feedback surfaces, and
   * surfaces explicitly marked persistent,
   * persist the frame's final read/write bindings so the next frame reads
   * the latest write even when an intervening update pass was skipped.
   *
   * For display surfaces (o0-o7), we swap so the next frame renders fresh.
   */
  swapBuffers() {
    const isStateSurface = (name) => {
      if (name === "xyz" || name === "vel" || name === "rgba" || name === "trail") {
        return true;
      }
      if (name.endsWith("_xyz") || name.endsWith("_vel") || name.endsWith("_rgba") || name.endsWith("_trail")) {
        return true;
      }
      if (name.includes("state") || name.includes("State")) {
        return true;
      }
      if (/^(xyz|vel|rgba|points_trail)_node_\d+$/.test(name)) {
        return true;
      }
      return false;
    };
    for (const [name, surface] of this.surfaces.entries()) {
      surface.currentFrame = this.frameIndex;
      if (isStateSurface(name) || this._feedbackSurfaces?.has(name) || this.graph?.textures?.get?.(`global_${name}`)?.persistent === true) {
        const finalRead = this.frameReadTextures?.get(name);
        const finalWrite = this.frameWriteTextures?.get(name);
        if (finalRead && finalWrite) {
          surface.read = finalRead;
          surface.write = finalWrite;
        }
      } else {
        const temp = surface.read;
        surface.read = surface.write;
        surface.write = temp;
      }
    }
  }
  /**
   * Get current frame state
   * Reuses pre-allocated objects to minimize per-frame allocations
   */
  getFrameState() {
    const state = this._frameState;
    const surfaceMap = state.surfaces;
    const writeSurfaceMap = state.writeSurfaces;
    const oldSurfaceKeys = this._surfaceKeys;
    const oldWriteSurfaceKeys = this._writeSurfaceKeys;
    for (let i = 0; i < oldSurfaceKeys.length; i++) {
      surfaceMap[oldSurfaceKeys[i]] = void 0;
    }
    for (let i = 0; i < oldWriteSurfaceKeys.length; i++) {
      writeSurfaceMap[oldWriteSurfaceKeys[i]] = void 0;
    }
    oldSurfaceKeys.length = 0;
    oldWriteSurfaceKeys.length = 0;
    for (const [name, surface] of this.surfaces.entries()) {
      const readTextureId = this.frameReadTextures.get(name) ?? surface.read;
      const tex = this.backend.textures.get(readTextureId);
      if (tex) {
        surfaceMap[name] = tex;
        oldSurfaceKeys.push(name);
      }
      const writeTarget = this.frameWriteTextures.get(name) ?? surface.write;
      writeSurfaceMap[name] = writeTarget;
      oldWriteSurfaceKeys.push(name);
    }
    state.frameIndex = this.frameIndex;
    state.time = this.lastTime;
    state.globalUniforms = this.globalUniforms;
    state.graph = this.graph;
    state.screenWidth = this.width;
    state.screenHeight = this.height;
    return state;
  }
  /**
   * Get the output texture for a surface
   * @param {string} surfaceName - Surface name (defaults to graph.renderSurface)
   */
  getOutput(surfaceName) {
    const name = surfaceName || this.graph?.renderSurface;
    if (!name) return null;
    const surface = this.surfaces.get(name);
    if (!surface) return null;
    return this.backend.textures.get(surface.read);
  }
  /**
   * Clear a surface to transparent black.
   * Used to clear surfaces when chains are deleted.
   * @param {string} surfaceName - Surface name (e.g., 'o0', 'o1')
   */
  clearSurface(surfaceName) {
    if (!surfaceName) return;
    const surface = this.surfaces.get(surfaceName);
    if (!surface) return;
    if (this.backend.clearTexture) {
      this.backend.clearTexture(surface.read);
      this.backend.clearTexture(surface.write);
    }
  }
  /**
   * Update frame-local surface bindings after a pass writes to a global surface.
   * This implements within-frame ping-pong: after a pass writes to a surface,
   * subsequent passes will read from that write buffer, and write to the other buffer.
   */
  updateFrameSurfaceBindings(pass, state) {
    const outputs = pass.outputs || pass.storageTextures;
    if (!outputs) return;
    for (const outputName of Object.values(outputs)) {
      if (typeof outputName !== "string") continue;
      const surfaceName = this.parseGlobalName(outputName);
      if (surfaceName) {
        if (!this.frameReadTextures || !this.frameWriteTextures) continue;
        const writeId = state.writeSurfaces?.[surfaceName];
        if (!writeId) continue;
        const currentReadId = this.frameReadTextures.get(surfaceName);
        this.frameReadTextures.set(surfaceName, writeId);
        if (currentReadId) {
          this.frameWriteTextures.set(surfaceName, currentReadId);
        }
      }
    }
  }
  /**
   * Dispose of all pipeline resources.
   * @param {object} [options]
   * @param {boolean} [options.loseContext=false] - Ask the backend to lose its context after cleanup
   * @param {boolean} [options.backendLost=false] - Skip unsafe GPU cleanup when the backend is already lost
   */
  dispose(options = {}) {
    if (this._disposed) return;
    this._disposed = true;
    const { loseContext = false, backendLost = false } = options;
    let firstError2;
    const captureError = (error) => {
      if (!firstError2) firstError2 = error;
    };
    if (this._lifecycleEffects && this._lifecycleEffects.size > 0) {
      for (const effectDef of this._lifecycleEffects.values()) {
        if (!hasLifecycleHook(effectDef, "onDestroy")) continue;
        try {
          effectDef.onDestroy();
        } catch (error) {
          captureError(error);
        }
      }
      this._lifecycleEffects.clear();
    }
    for (const cancel of this._asyncRenders.values()) {
      try {
        cancel();
      } catch (error) {
        captureError(error);
      }
    }
    this._asyncRenders.clear();
    if (this._asyncDebounceTimers) {
      for (const timer of this._asyncDebounceTimers.values()) clearTimeout(timer);
      this._asyncDebounceTimers.clear();
    }
    try {
      this.sinkManager.close(backendLost ? { backendLost: true } : void 0);
    } catch (error) {
      captureError(error);
    }
    if (!backendLost) {
      if (this.backend?.textures) {
        for (const texId of Array.from(this.backend.textures.keys())) {
          try {
            this.backend.destroyTexture(texId);
          } catch (error) {
            captureError(error);
          }
        }
      }
      if (this.backend && typeof this.backend.destroy === "function") {
        try {
          this.backend.destroy({ skipTextures: true, loseContext });
        } catch (error) {
          captureError(error);
        }
      }
    }
    this.surfaces.clear();
    this.graph = null;
    this.frameReadTextures = null;
    this.frameWriteTextures = null;
    this.globalUniforms = {};
    this.backend = null;
    if (firstError2) throw firstError2;
  }
};
async function createPipeline(graph, options = {}) {
  let backend;
  if (options.preferWebGPU && await WebGPUBackend.isAvailable()) {
    const adapter = await navigator.gpu.requestAdapter();
    const requiredFeatures = [];
    if (adapter.features.has("float32-filterable")) {
      requiredFeatures.push("float32-filterable");
    }
    const device = await adapter.requestDevice({
      requiredFeatures,
      requiredLimits: {
        maxColorAttachmentBytesPerSample: Math.min(
          adapter.limits.maxColorAttachmentBytesPerSample,
          128
          // Request up to 128 bytes for flexibility
        ),
        maxTextureDimension2D: adapter.limits.maxTextureDimension2D
      }
    });
    let context = null;
    if (options.canvas) {
      context = options.canvas.getContext("webgpu");
      if (context) {
        context.configure({
          device,
          format: navigator.gpu.getPreferredCanvasFormat(),
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST,
          alphaMode: "premultiplied"
        });
      }
    }
    backend = new WebGPUBackend(device, context);
  } else if (options.canvas) {
    const gl = options.canvas.getContext("webgl2", { preserveDrawingBuffer: true });
    if (!gl) {
      throw new Error("WebGL2 not available");
    }
    backend = new WebGL2Backend(gl, options.canvas);
  } else {
    throw new Error("No backend available or canvas not provided");
  }
  const pipeline = new Pipeline(graph, backend, options);
  await pipeline.init(options.width || 800, options.height || 600);
  return pipeline;
}

// shaders/src/runtime/external-input.js
var midiNoteOrder = 0;
var unscopedMidiOrigin = /* @__PURE__ */ Symbol("unscoped MIDI input");
var retainedResetControllers = /* @__PURE__ */ new Set([0, 32, 7, 10, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 91, 92, 93, 94, 95]);
var MidiChannelState = class {
  constructor() {
    this.key = 0;
    this.velocity = 0;
    this.gate = 0;
    this.time = 0;
    this.keys = new Uint8Array(128);
    this.cc = new Uint8Array(128);
    this.cc14 = new Uint16Array(32);
    this._ccPorts = new Array(128).fill(null);
    this._cc14Ports = new Array(32).fill(null);
    this.pitchBend = 8192;
    this.pressure = 0;
    this.polyPressure = new Uint8Array(128);
    this.nrpn = /* @__PURE__ */ new Map();
    this.rpn = /* @__PURE__ */ new Map();
    this.heldNotes = /* @__PURE__ */ new Map();
    this._selectors = { nrpn: [null, null], rpn: [null, null] };
    this._parameterFamily = null;
    this._nrpnPorts = /* @__PURE__ */ new Map();
    this._rpnPorts = /* @__PURE__ */ new Map();
    this._pitchBendPort = null;
    this._pressurePort = null;
    this._polyPressurePorts = new Array(128).fill(null);
  }
  /**
   * Handle a note-on event.
   * @param {number} key - MIDI note number (0-127)
   * @param {number} velocity - Note velocity (0-127)
   */
  noteOn(key, velocity, sourceNote, origin = null) {
    this.key = key;
    this.velocity = velocity;
    this.gate = 1;
    this.time = sourceNote?.time ?? Date.now();
    this.keys[key] = velocity;
    this.heldNotes.set(key, { key, velocity, time: this.time, order: sourceNote?.order ?? ++midiNoteOrder, origin });
  }
  /** Store a control change and update its pair using this channel's bytes. */
  controlChange(controller, value) {
    if (!Number.isInteger(controller) || controller < 0 || controller > 127 || !Number.isInteger(value) || value < 0 || value > 127) return;
    this.cc[controller] = value;
    if (controller < 64) {
      const msb = controller & 31;
      this.cc14[msb] = this.cc[msb] << 7 | this.cc[msb + 32];
    }
    if (controller === 121) {
      this.resetControllers();
    } else if (controller === 120 || controller === 123) {
      this.clearNotes();
    } else if ([99, 98, 101, 100].includes(controller)) {
      const family = controller < 100 ? "nrpn" : "rpn";
      this._parameterFamily = family;
      this._selectors[family][controller === 99 || controller === 101 ? 0 : 1] = value;
    } else if ([6, 38, 96, 97].includes(controller) && this._parameterFamily) {
      const family = this._parameterFamily;
      const [msb, lsb] = this._selectors[family];
      if (msb === null || lsb === null || msb === 127 && lsb === 127) return;
      const parameter = msb << 7 | lsb;
      const previous = this[family].get(parameter) ?? 0;
      const next = controller === 6 ? value << 7 : controller === 38 ? previous & 16256 | value : Math.max(0, Math.min(16383, previous + (controller === 96 ? 1 : -1)));
      this[family].set(parameter, next);
      return { family, parameter, value: next };
    }
  }
  /** RP-015 resets controllers without erasing notes or stored parameters. */
  resetControllers() {
    for (let cc = 0; cc < 128; cc++) {
      if (!retainedResetControllers.has(cc)) this.cc[cc] = cc === 11 || cc >= 98 && cc <= 101 ? 127 : 0;
    }
    for (let cc = 0; cc < 32; cc++) this.cc14[cc] = this.cc[cc] << 7 | this.cc[cc + 32];
    this.pitchBend = 8192;
    this.pressure = 0;
    this.polyPressure.fill(0);
    this._parameterFamily = null;
    this._selectors = { nrpn: [null, null], rpn: [null, null] };
  }
  clearNotes() {
    this.gate = 0;
    this.keys.fill(0);
    this.heldNotes.clear();
    this.polyPressure.fill(0);
  }
  /**
   * Handle a note-off event.
   * Preserves the last key and velocity for reference.
   * @param {number} [key] - MIDI note number to clear (optional)
   */
  noteOff(key) {
    this.gate = 0;
    if (key === void 0) {
      this.clearNotes();
      return;
    }
    if (key !== void 0) {
      this.keys[key] = 0;
      this.heldNotes.delete(key);
      this.polyPressure[key] = 0;
    }
  }
  /**
   * Reset the channel state.
   */
  reset() {
    this.key = 0;
    this.velocity = 0;
    this.gate = 0;
    this.time = 0;
    this.keys.fill(0);
    this.cc.fill(0);
    this.cc14.fill(0);
    this._ccPorts.fill(null);
    this._cc14Ports.fill(null);
    this.pitchBend = 8192;
    this.pressure = 0;
    this.polyPressure.fill(0);
    this.nrpn.clear();
    this.rpn.clear();
    this.heldNotes.clear();
    this._selectors = { nrpn: [null, null], rpn: [null, null] };
    this._parameterFamily = null;
    this._nrpnPorts.clear();
    this._rpnPorts.clear();
    this._pitchBendPort = null;
    this._pressurePort = null;
    this._polyPressurePorts.fill(null);
  }
};
var MidiState = class _MidiState {
  constructor({ portRegistry = true } = {}) {
    this.channels = {};
    for (let i = 1; i <= 16; i++) {
      this.channels[i] = new MidiChannelState();
    }
    this.clockCount = 0;
    this.noteGrid = new Float32Array(128 * 16 * 4);
    this._ports = portRegistry ? /* @__PURE__ */ new Map() : null;
    this._portsByName = portRegistry ? /* @__PURE__ */ new Map() : null;
    this._portInventory = null;
    this._unscopedState = portRegistry ? new _MidiState({ portRegistry: false }) : null;
    this.mpeZones = { lower: null, upper: null };
  }
  /**
   * Register or reconnect one Web MIDI input port.
   * @param {{id: string, name: string}} port
   * @returns {MidiState|null} Isolated state for this port
   */
  registerPort(port) {
    if (!this._ports || !port || typeof port.id !== "string" || !port.id) return null;
    const name = typeof port.name === "string" ? port.name : "";
    let entry = this._ports.get(port.id);
    let topologyChanged = false;
    if (!entry) {
      entry = {
        id: port.id,
        name,
        connected: true,
        state: new _MidiState({ portRegistry: false })
      };
      this._ports.set(port.id, entry);
      topologyChanged = true;
    } else {
      topologyChanged = entry.name !== name || !entry.connected;
      entry.name = name;
      entry.connected = true;
    }
    if (topologyChanged) this._rebuildPortNameIndex();
    return entry.state;
  }
  /**
   * Mark one Web MIDI port unavailable without losing its identity record.
   * @param {string} id
   */
  disconnectPort(id) {
    const entry = this._ports?.get(id);
    if (!entry) return;
    entry.connected = false;
    entry.state.reset();
    for (let n = 1; n <= 16; n++) {
      const channel = this.channels[n];
      for (let cc = 0; cc < 128; cc++) {
        if (channel._ccPorts[cc] === id) {
          channel.cc[cc] = 0;
          channel._ccPorts[cc] = null;
        }
      }
      for (let cc = 0; cc < 32; cc++) {
        if (channel._cc14Ports[cc] === id) {
          channel.cc14[cc] = 0;
          channel._cc14Ports[cc] = null;
        }
      }
    }
    for (let n = 1; n <= 16; n++) {
      const channel = this.channels[n];
      this._clearNoteOrigin(channel, id);
      for (const family of ["nrpn", "rpn"]) {
        for (const [parameter, origin] of channel[`_${family}Ports`]) {
          if (origin !== id) continue;
          channel[family].delete(parameter);
          channel[`_${family}Ports`].delete(parameter);
        }
      }
      if (channel._pitchBendPort === id) {
        channel.pitchBend = 8192;
        channel._pitchBendPort = null;
      }
      if (channel._pressurePort === id) {
        channel.pressure = 0;
        channel._pressurePort = null;
      }
      for (let key = 0; key < 128; key++) {
        if (channel._polyPressurePorts[key] !== id) continue;
        channel.polyPressure[key] = 0;
        channel._polyPressurePorts[key] = null;
      }
    }
    this._rebuildPortNameIndex();
  }
  /**
   * Resolve the MIDI state selected by a compiled midi() descriptor.
   * An id is authoritative; a name-only selector must match exactly once.
   * @param {{name?: string, id?: string}} selector
   * @returns {MidiState|null}
   */
  getPortState(selector = {}) {
    if (!selector.name && !selector.id) return this;
    if (selector.id) {
      const entry = this._ports?.get(selector.id);
      return entry?.connected ? entry.state : null;
    }
    if (this._portInventory) {
      const entry = this._ports?.get(this._portInventory.get(selector.name));
      return entry?.connected ? entry.state : null;
    }
    return this._portsByName?.get(selector.name) ?? null;
  }
  /** Physical discovery is independent of which inputs could be opened. */
  setPortInventory(ports) {
    const names = /* @__PURE__ */ new Map();
    for (const port of ports || []) {
      if (port.connected === false || typeof port.id !== "string" || !port.id || typeof port.name !== "string" || !port.name) continue;
      const previous = names.get(port.name);
      names.set(port.name, previous === void 0 || previous === port.id ? port.id : null);
    }
    this._portInventory = names;
  }
  _rebuildPortNameIndex() {
    if (!this._ports || !this._portsByName) return;
    this._portsByName.clear();
    for (const entry of this._ports.values()) {
      if (!entry.connected || !entry.name) continue;
      if (this._portsByName.has(entry.name)) {
        this._portsByName.set(entry.name, null);
      } else {
        this._portsByName.set(entry.name, entry.state);
      }
    }
  }
  /**
   * Return structured port identity and connection state for host UIs.
   * @returns {Array<{id: string, name: string, connected: boolean}>}
   */
  getPorts() {
    return [...this._ports?.values() || []].map(({ id, name, connected }) => ({
      id,
      name,
      connected
    }));
  }
  /**
   * Get the state for a specific MIDI channel.
   * @param {number} n - Channel number (1-16)
   * @returns {MidiChannelState} The channel state
   */
  getChannel(n) {
    const channel = this.channels[n];
    if (channel) return channel;
    return this.channels[1];
  }
  /** Newest physically held note; each port resolves its own zone first. */
  getZoneVoice({ zone, members } = {}) {
    if (zone !== 0 && zone !== 1 || members !== void 0 && (!Number.isInteger(members) || members < 1 || members > 15)) return null;
    let newest = null;
    if (this._ports) {
      const scopes = [
        this._unscopedState,
        ...[...this._ports.values()].filter((port) => port.connected).map((port) => port.state)
      ];
      for (const scope of scopes) {
        const voice = scope.getZoneVoice({ zone, members });
        if (voice && (!newest || voice.order > newest.order)) newest = voice;
      }
      return newest;
    }
    const count = members ?? this.mpeZones[zone === 0 ? "lower" : "upper"] ?? 15;
    const first = zone === 0 ? 2 : 16 - count;
    const last = zone === 0 ? 1 + count : 15;
    for (let index = first; index <= last; index++) {
      const channel = this.channels[index];
      for (const note of channel.heldNotes.values()) {
        if (!newest || note.order > newest.order) newest = { ...note, channel, channelNumber: index };
      }
    }
    return newest;
  }
  _configureMpeZone(master, count) {
    var _a;
    if (master !== 1 && master !== 16 || count > 15) return [];
    const previous = { ...this.mpeZones };
    const zone = master === 1 ? "lower" : "upper";
    const other = master === 1 ? "upper" : "lower";
    this.mpeZones[zone] = count;
    (_a = this.mpeZones)[other] ?? (_a[other] = 0);
    if (count > 0 && count + this.mpeZones[other] > 14) {
      this.mpeZones[other] = Math.max(0, 14 - count);
    }
    const owner = (zones, channel) => {
      if (zones.lower > 0 && channel === 1) return "lowerManager";
      if (zones.upper > 0 && channel === 16) return "upperManager";
      if (zones.lower > 0 && channel >= 2 && channel <= zones.lower + 1) return "lower";
      if (zones.upper > 0 && channel >= 16 - zones.upper && channel <= 15) return "upper";
      return null;
    };
    const changed = [];
    for (let channel = 1; channel <= 16; channel++) {
      if (owner(previous, channel) === owner(this.mpeZones, channel)) continue;
      changed.push(channel);
      const state = this.channels[channel];
      const selectors = state._selectors;
      const family = state._parameterFamily;
      const selectorBytes = state.cc.slice(98, 102);
      state.clearNotes();
      state.resetControllers();
      state._selectors = selectors;
      state._parameterFamily = family;
      state.cc.set(selectorBytes, 98);
      this.channels[channel].cc[74] = 64;
    }
    return changed;
  }
  _clearNoteOrigin(channel, origin) {
    for (const [key, note] of channel.heldNotes) {
      if (note.origin !== origin) continue;
      channel.keys[key] = 0;
      channel.heldNotes.delete(key);
    }
    if (!channel.heldNotes.has(channel.key)) channel.gate = 0;
  }
  _copyControllerReset(channel, source, origin, resetTimbre = false) {
    for (let cc = 0; cc < 128; cc++) {
      if (retainedResetControllers.has(cc) && !(resetTimbre && cc === 74) || channel._ccPorts[cc] !== origin && channel._ccPorts[cc] !== null) continue;
      channel.cc[cc] = source.cc[cc];
      channel._ccPorts[cc] = origin;
    }
    for (let cc = 0; cc < 32; cc++) {
      if (channel._cc14Ports[cc] !== origin && channel._cc14Ports[cc] !== null) continue;
      channel.cc14[cc] = source.cc14[cc];
      channel._cc14Ports[cc] = origin;
    }
    if (channel._pitchBendPort === origin || channel._pitchBendPort === null) channel.pitchBend = 8192;
    if (channel._pressurePort === origin || channel._pressurePort === null) channel.pressure = 0;
    for (let key = 0; key < 128; key++) {
      if (channel._polyPressurePorts[key] === origin) channel.polyPressure[key] = 0;
    }
  }
  /**
   * Process a raw MIDI message.
   * Parses the status byte and routes to appropriate channel.
   * @param {Uint8Array} data - Raw MIDI message data [status, key, velocity]
   * @param {{id: string, name: string}} [port] - Originating Web MIDI port
   */
  handleMessage(data, port) {
    if (!data || data.length < 1) return;
    const sourceState = this._ports ? port ? this.registerPort(port) : this._unscopedState : null;
    if (port && this._ports && !sourceState) return;
    const parameterChange = sourceState?.handleMessage(data);
    const status = data[0];
    if (status === 248) {
      this.clockCount++;
      return;
    }
    const key = data[1];
    const velocity = data[2];
    const channel = (status & 15) + 1;
    const messageType = status & 240;
    if (!Number.isInteger(key) || key < 0 || key > 127) return;
    if (messageType !== 208 && (!Number.isInteger(velocity) || velocity < 0 || velocity > 127)) return;
    const channelState = this.getChannel(channel);
    const source = sourceState?.getChannel(channel);
    const origin = port?.id ?? unscopedMidiOrigin;
    if (messageType === 224) {
      channelState.pitchBend = key | velocity << 7;
      channelState._pitchBendPort = origin;
      return;
    }
    if (messageType === 208) {
      channelState.pressure = key;
      channelState._pressurePort = origin;
      return;
    }
    if (messageType === 160) {
      channelState.polyPressure[key] = velocity;
      channelState._polyPressurePorts[key] = origin;
      return;
    }
    if (messageType === 176) {
      if (!source) {
        const change = channelState.controlChange(key, velocity);
        if (change?.family === "rpn" && change.parameter === 6 && key === 6) {
          change.resetChannels = this._configureMpeZone(channel, velocity);
        }
        return change;
      }
      channelState.cc[key] = source.cc[key];
      channelState._ccPorts[key] = origin;
      if (key < 64) {
        const msb = key & 31;
        channelState.cc14[msb] = source.cc14[msb];
        channelState._cc14Ports[msb] = origin;
      }
      if (parameterChange) {
        const { family, parameter, value } = parameterChange;
        channelState[family].set(parameter, value);
        channelState[`_${family}Ports`].set(parameter, origin);
        for (const index of parameterChange.resetChannels || []) {
          this._clearNoteOrigin(this.channels[index], origin);
          this._copyControllerReset(this.channels[index], sourceState.channels[index], origin, true);
        }
      }
      if (key === 120 || key === 123) {
        this._clearNoteOrigin(channelState, origin);
        for (let note = 0; note < 128; note++) {
          if (channelState._polyPressurePorts[note] === origin) channelState.polyPressure[note] = 0;
        }
      }
      if (key === 121) {
        this._copyControllerReset(channelState, source, origin);
      }
      return parameterChange;
    }
    if (messageType === 144 && velocity > 0) {
      channelState.noteOn(key, velocity, source?.heldNotes.get(key), origin);
    } else if (messageType === 128 || messageType === 144 && velocity === 0) {
      if (!source) {
        channelState.noteOff(key);
      } else {
        channelState.gate = 0;
        if (channelState.heldNotes.get(key)?.origin === origin) {
          channelState.keys[key] = 0;
          channelState.heldNotes.delete(key);
        }
        if (channelState._polyPressurePorts[key] === origin) channelState.polyPressure[key] = 0;
      }
    }
  }
  /**
   * Pack all 128 keys x 16 channels into noteGrid Float32Array for GPU upload.
   * Layout: 128-wide x 16-tall RGBA texture.
   * R = velocity (0-1), G = gate (0 or 1), B = 0, A = 0.
   */
  updateNoteGrid() {
    for (let ch = 0; ch < 16; ch++) {
      const keys = this.channels[ch + 1].keys;
      const rowOffset = ch * 128 * 4;
      for (let k = 0; k < 128; k++) {
        const v = keys[k];
        const offset = rowOffset + k * 4;
        this.noteGrid[offset] = v > 0 ? v / 127 : 0;
        this.noteGrid[offset + 1] = v > 0 ? 1 : 0;
      }
    }
  }
  /**
   * Reset all channel states.
   */
  reset() {
    for (let i = 1; i <= 16; i++) {
      this.channels[i].reset();
    }
    this.clockCount = 0;
    this.noteGrid.fill(0);
    this.mpeZones = { lower: null, upper: null };
    this._unscopedState?.reset();
    if (this._ports) {
      for (const entry of this._ports.values()) entry.state.reset();
    }
  }
};
function _avgBins(buf, from, to) {
  const end = Math.min(to, buf.length);
  if (end <= from) return 0;
  let sum = 0;
  for (let i = from; i < end; i++) sum += buf[i];
  return sum / (end - from) / 255;
}
var AudioState = class _AudioState {
  constructor({ deviceRegistry = true } = {}) {
    this.low = 0;
    this.mid = 0;
    this.high = 0;
    this.vol = 0;
    this.raw = 0;
    this.rawReady = false;
    this.fft = new Float32Array(16);
    this.spectrum = new Float32Array(128);
    this.waveform = new Float32Array(128);
    this.waveform.fill(0.5);
    this._smoothingBuffers = {
      low: [],
      mid: [],
      high: []
    };
    this._frequencyData = null;
    this._maxBufferLength = 5;
    this._devices = deviceRegistry ? /* @__PURE__ */ new Map() : null;
    this._devicesByName = deviceRegistry ? /* @__PURE__ */ new Map() : null;
    this._deviceInventory = null;
    this._defaultChannels = deviceRegistry ? /* @__PURE__ */ new Map() : null;
    this._defaultConnected = false;
  }
  /** Supply complete device discovery independently of the devices being captured. */
  setDeviceInventory(devices) {
    const names = /* @__PURE__ */ new Map();
    for (const device of devices || []) {
      if (device.connected === false || typeof device.id !== "string" || !device.id || typeof device.name !== "string" || !device.name) continue;
      const previous = names.get(device.name);
      names.set(device.name, previous === void 0 || previous === device.id ? device.id : null);
    }
    this._deviceInventory = names;
  }
  /** Register the independently analyzed channels of the default device. */
  registerDefaultChannels(channelCount) {
    if (!this._defaultChannels || !Number.isInteger(channelCount) || channelCount < 1 || channelCount > 32) return null;
    this._defaultConnected = true;
    for (let channel = 1; channel <= channelCount; channel++) {
      if (!this._defaultChannels.has(channel)) {
        this._defaultChannels.set(channel, new _AudioState({ deviceRegistry: false }));
      }
    }
    for (const [channel, state] of this._defaultChannels) {
      if (channel > channelCount) {
        state.reset();
        this._defaultChannels.delete(channel);
      }
    }
    return this._defaultChannels;
  }
  getDefaultChannelState(channel) {
    if (!this._defaultConnected || !Number.isInteger(channel) || channel < 1 || channel > 32) return null;
    return this._defaultChannels?.get(channel) ?? null;
  }
  disconnectDefaultInput() {
    this._defaultConnected = false;
    for (const state of this._defaultChannels?.values() || []) state.reset();
  }
  /**
   * Update audio state from a Web Audio AnalyserNode.
   * Extracts frequency bands and calculates overall volume.
   *
   * @param {AnalyserNode} analyser - Web Audio AnalyserNode
   * @param {number} [smoothing=5] - Number of frames to average (1-10)
   */
  updateFromAnalyser(analyser, smoothing = 5) {
    if (!analyser) return;
    this._maxBufferLength = Math.max(1, Math.min(10, smoothing));
    if (!this._frequencyData || this._frequencyData.length !== analyser.frequencyBinCount) {
      this._frequencyData = new Uint8Array(analyser.frequencyBinCount);
    }
    const buf = this._frequencyData;
    analyser.getByteFrequencyData(buf);
    const rawLow = _avgBins(buf, 1, 2);
    const rawMid = _avgBins(buf, 2, 12);
    const rawHigh = _avgBins(buf, 12, 47);
    this.low = this._smooth("low", rawLow);
    this.mid = this._smooth("mid", rawMid);
    this.high = this._smooth("high", rawHigh);
    const step = Math.max(1, Math.floor(buf.length / 16));
    let sum = 0;
    for (let i = 0; i < 16; i++) {
      const v = buf[i * step] / 255;
      this.fft[i] = v;
      sum += v;
    }
    this.vol = sum / 16;
  }
  /**
   * Directly set frequency band values.
   * Useful for testing or non-Web Audio sources.
   *
   * @param {number} low - Low band level (0-1)
   * @param {number} mid - Mid band level (0-1)
   * @param {number} high - High band level (0-1)
   */
  setBands(low, mid, high) {
    this.low = Math.max(0, Math.min(1, low));
    this.mid = Math.max(0, Math.min(1, mid));
    this.high = Math.max(0, Math.min(1, high));
    this.vol = (this.low + this.mid + this.high) / 3;
  }
  /**
   * Store one signed time-domain control value.
   * @param {number} value - Bipolar input sample mean (-1 to 1)
   */
  setRaw(value) {
    this.raw = Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
    this.rawReady = true;
  }
  /** Mark raw input unavailable without representing it as a real zero sample. */
  setRawUnavailable() {
    this.raw = 0;
    this.rawReady = false;
  }
  /**
   * Register or reconnect one browser audio input device.
   * @param {{id: string, name: string, channelCount: number}} device
   * @returns {object|null}
   */
  registerDevice(device) {
    if (!this._devices || !device || typeof device.id !== "string" || !device.id) return null;
    const name = typeof device.name === "string" ? device.name : "";
    const channelCount = Number.isInteger(device.channelCount) && device.channelCount >= 1 ? device.channelCount : 1;
    let entry = this._devices.get(device.id);
    let topologyChanged = false;
    if (!entry) {
      entry = {
        id: device.id,
        name,
        connected: true,
        channelCount,
        channels: /* @__PURE__ */ new Map()
      };
      this._devices.set(device.id, entry);
      topologyChanged = true;
    } else {
      topologyChanged = entry.name !== name || !entry.connected || entry.channelCount !== channelCount;
      entry.name = name;
      entry.connected = true;
      entry.channelCount = channelCount;
    }
    for (let channel = 1; channel <= channelCount; channel++) {
      if (!entry.channels.has(channel)) {
        entry.channels.set(channel, new _AudioState({ deviceRegistry: false }));
      }
    }
    for (const [channel, state] of entry.channels) {
      if (channel > channelCount) {
        state.reset();
        entry.channels.delete(channel);
      }
    }
    if (topologyChanged) this._rebuildDeviceNameIndex();
    return entry;
  }
  /**
   * Update analyzed values for one selected device channel.
   * @param {string} id
   * @param {number} channel - One-based channel number
   * @param {{low?: number, mid?: number, high?: number, vol?: number, raw?: number}} values
   * @returns {boolean}
   */
  setChannelValues(id, channel, values = {}) {
    const entry = this._devices?.get(id);
    const state = entry?.connected ? entry.channels.get(channel) : null;
    if (!state) return false;
    for (const key of ["low", "mid", "high", "vol"]) {
      if (Number.isFinite(values[key])) {
        state[key] = Math.max(0, Math.min(1, values[key]));
      }
    }
    if (Number.isFinite(values.raw)) state.setRaw(values.raw);
    return true;
  }
  /** Mark raw samples unavailable for every channel on one device. */
  setDeviceRawUnavailable(id) {
    const entry = this._devices?.get(id);
    if (!entry) return;
    for (const state of entry.channels.values()) state.setRawUnavailable();
  }
  /**
   * Resolve a selected device and one-based channel. Exact id is
   * authoritative; a name-only selector must match one connected device.
   * @param {{name?: string, id?: string, channel?: number}} selector
   * @returns {AudioState|null}
   */
  getDeviceChannelState(selector = {}) {
    if (!selector.name && !selector.id && selector.channel === void 0) return this;
    if (!Number.isInteger(selector.channel) || selector.channel < 1 || selector.channel > 32) return null;
    if (!selector.name && !selector.id) return this.getDefaultChannelState(selector.channel);
    let entry;
    if (selector.id) {
      entry = this._devices?.get(selector.id);
    } else if (selector.name) {
      entry = this._deviceInventory ? this._devices?.get(this._deviceInventory.get(selector.name)) : this._devicesByName?.get(selector.name);
    }
    if (!entry?.connected) return null;
    return entry.channels.get(selector.channel) || null;
  }
  /** Mark one audio device unavailable while retaining its identity. */
  disconnectDevice(id) {
    const entry = this._devices?.get(id);
    if (!entry) return;
    entry.connected = false;
    for (const state of entry.channels.values()) state.reset();
    this._rebuildDeviceNameIndex();
  }
  _rebuildDeviceNameIndex() {
    if (!this._devices || !this._devicesByName) return;
    this._devicesByName.clear();
    for (const entry of this._devices.values()) {
      if (!entry.connected || !entry.name) continue;
      if (this._devicesByName.has(entry.name)) {
        this._devicesByName.set(entry.name, null);
      } else {
        this._devicesByName.set(entry.name, entry);
      }
    }
  }
  /** Return structured device identity, connection state, and channel count. */
  getDevices() {
    return [...this._devices?.values() || []].map(({ id, name, connected, channelCount }) => ({
      id,
      name,
      connected,
      channelCount
    }));
  }
  /**
   * Set spectrum data from raw FFT frequency bytes.
   * @param {Uint8Array} frequencyData - Raw bytes from AnalyserNode.getByteFrequencyData() (0-255)
   */
  setSpectrum(frequencyData) {
    const len = Math.min(frequencyData.length, 128);
    for (let i = 0; i < len; i++) {
      this.spectrum[i] = frequencyData[i] / 255;
    }
  }
  /**
   * Set waveform data from raw time-domain bytes.
   * @param {Uint8Array} timeDomainData - Raw bytes from AnalyserNode.getByteTimeDomainData() (0-255, 128 = silence)
   */
  setWaveform(timeDomainData) {
    const len = Math.min(timeDomainData.length, 128);
    for (let i = 0; i < len; i++) {
      this.waveform[i] = timeDomainData[i] / 255;
    }
  }
  /**
   * Apply smoothing to a value using a rolling buffer.
   * @private
   */
  _smooth(band, value) {
    const buffer = this._smoothingBuffers[band];
    buffer.push(value);
    if (buffer.length > this._maxBufferLength) {
      buffer.shift();
    }
    return buffer.reduce((a, b) => a + b, 0) / buffer.length;
  }
  /** Clear the legacy aggregate without disturbing independently captured channels. */
  resetAggregate() {
    this.low = 0;
    this.mid = 0;
    this.high = 0;
    this.vol = 0;
    this.raw = 0;
    this.rawReady = false;
    this.fft.fill(0);
    this.spectrum.fill(0);
    this.waveform.fill(0.5);
    this._smoothingBuffers.low = [];
    this._smoothingBuffers.mid = [];
    this._smoothingBuffers.high = [];
  }
  /** Reset aggregate and all independently captured channel samples. */
  reset() {
    this.resetAggregate();
    for (const state of this._defaultChannels?.values() || []) state.reset();
    if (this._devices) {
      for (const entry of this._devices.values()) {
        for (const state of entry.channels.values()) state.reset();
      }
    }
  }
};
var MidiInputManager = class _MidiInputManager {
  constructor(renderer) {
    this._renderer = renderer;
    this._midiState = null;
    this._midiAccess = null;
    this._enabled = false;
    this._onStatusChange = null;
    this._onPortsChange = null;
    this._status = { state: "idle", message: "", deviceCount: 0 };
    this._enablePromise = null;
    this._generation = 0;
    this._portOperationTokens = /* @__PURE__ */ new Map();
    this._knownInputs = /* @__PURE__ */ new Map();
    this._portInventory = /* @__PURE__ */ new Map();
    this._openingInputs = /* @__PURE__ */ new Map();
    this._activeInputs = /* @__PURE__ */ new Map();
  }
  /**
   * Check if Web MIDI API is available
   * @returns {boolean}
   */
  static isSupported() {
    return !!(typeof navigator !== "undefined" && navigator.requestMIDIAccess);
  }
  /**
   * Enable MIDI input
   * @returns {Promise<boolean>} Whether MIDI was successfully enabled
   */
  enable() {
    if (this._enabled) return Promise.resolve(true);
    if (this._enablePromise) return this._enablePromise;
    const generation = ++this._generation;
    const operation = this._enable(generation);
    let wrapped;
    wrapped = operation.finally(() => {
      if (this._enablePromise === wrapped) {
        this._enablePromise = null;
      }
    });
    this._enablePromise = wrapped;
    return wrapped;
  }
  async _enable(generation) {
    if (!_MidiInputManager.isSupported()) {
      console.warn("Web MIDI API not supported");
      this._notifyStatus("MIDI not supported", { state: "unsupported", deviceCount: 0 });
      return false;
    }
    try {
      const midiAccess = await navigator.requestMIDIAccess();
      if (generation !== this._generation) return false;
      this._midiAccess = midiAccess;
      const midiState = this._renderer.setMidiState();
      this._midiState = midiState;
      this._knownInputs.clear();
      this._portInventory.clear();
      this._openingInputs.clear();
      this._activeInputs.clear();
      this._midiAccess.onstatechange = async (event) => {
        if (generation !== this._generation) return;
        if (event.port.type === "input") {
          this._syncPortInventory();
          const currentInput = this._midiAccess.inputs.get(event.port.id);
          if (currentInput && currentInput !== event.port) return;
          if (event.port.state === "connected" && this._midiAccess.inputs.get(event.port.id) === event.port) {
            const opened = await this._connectInput(event.port, generation, midiState);
            if (generation !== this._generation) return;
            if (opened) {
              this._notifyStatus(`MIDI connected: ${event.port.name}`, {
                state: "connected",
                deviceCount: this.getPorts().filter((port) => port.connected).length,
                port: { id: event.port.id, name: event.port.name || "" }
              });
            }
          } else {
            event.port.onmidimessage = null;
            this._notifyStatus(`MIDI disconnected: ${event.port.name}`, {
              state: "disconnected",
              deviceCount: this.getPorts().filter((port) => port.connected).length,
              port: { id: event.port.id, name: event.port.name || "" }
            });
          }
          this._notifyPortsChange();
        }
      };
      this._syncPortInventory();
      this._notifyPortsChange();
      let openFailures = 0;
      for (const input of [...this._midiAccess.inputs.values()]) {
        if (input.state === "disconnected") continue;
        if (!await this._connectInput(input, generation, midiState)) openFailures++;
        if (generation !== this._generation) return false;
      }
      this._syncPortInventory();
      this._notifyPortsChange();
      if (generation !== this._generation) return false;
      this._enabled = true;
      const inputCount = this.getPorts().filter((port) => port.connected).length;
      if (openFailures === 0) {
        this._notifyStatus(`MIDI enabled (${inputCount} device${inputCount !== 1 ? "s" : ""})`, {
          state: "enabled",
          deviceCount: inputCount
        });
      }
      return true;
    } catch (err) {
      if (generation !== this._generation) return false;
      const denied = err?.name === "NotAllowedError" || err?.name === "SecurityError";
      const message = denied ? "MIDI access denied" : "MIDI access failed";
      console.error(`${message}:`, err);
      this._notifyStatus(message, { state: denied ? "denied" : "error", deviceCount: 0 });
      return false;
    }
  }
  /**
   * Disable MIDI input
   */
  disable() {
    this._generation++;
    this._enablePromise = null;
    this._portOperationTokens.clear();
    this._openingInputs.clear();
    this._activeInputs.clear();
    if (this._midiAccess) {
      for (const input of this._knownInputs.values()) {
        input.onmidimessage = null;
        this._midiState?.disconnectPort(input.id);
        this._portInventory.set(input.id, { id: input.id, name: input.name || "", connected: false });
      }
      this._midiAccess.onstatechange = null;
      this._midiState?.setPortInventory(this.getPorts());
    }
    this._enabled = false;
    this._notifyPortsChange();
    this._notifyStatus("MIDI disabled", { state: "disabled", deviceCount: 0 });
  }
  /**
   * Toggle MIDI input
   * @returns {Promise<boolean>} New enabled state
   */
  async toggle() {
    if (this._enabled) {
      this.disable();
      return false;
    } else {
      return await this.enable();
    }
  }
  /**
   * Check if MIDI is currently enabled
   * @returns {boolean}
   */
  get enabled() {
    return this._enabled;
  }
  /**
   * Set status change callback
   * @param {function(string)} callback
   */
  onStatusChange(callback) {
    this._onStatusChange = callback;
  }
  /**
   * Set structured MIDI port inventory callback.
   * @param {function(Array<{id: string, name: string, connected: boolean}>)} callback
   */
  onPortsChange(callback) {
    this._onPortsChange = callback;
  }
  /**
   * Return every port encountered by this manager, including disconnected
   * entries retained so host UIs can keep selected devices visible.
   */
  getPorts() {
    return [...this._portInventory.values()].map((port) => ({ ...port }));
  }
  /**
   * Return the latest structured MIDI access or connection status.
   */
  getStatus() {
    return { ...this._status };
  }
  _syncPortInventory() {
    const currentInputs = this._midiAccess?.inputs;
    if (!currentInputs) return;
    for (const [id, input] of this._knownInputs) {
      if (currentInputs.get(id) === input && input.state !== "disconnected") continue;
      this._invalidatePortOperation(id);
      input.onmidimessage = null;
      this._activeInputs.delete(id);
      this._midiState?.disconnectPort(id);
      this._portInventory.set(id, { id, name: input.name || "", connected: false });
    }
    for (const input of currentInputs.values()) {
      this._knownInputs.set(input.id, input);
      this._portInventory.set(input.id, {
        id: input.id,
        name: input.name || "",
        connected: input.state !== "disconnected"
      });
    }
    this._midiState?.setPortInventory(this.getPorts());
  }
  _connectInput(input, generation = this._generation, midiState = this._midiState) {
    if (generation !== this._generation || this._midiAccess?.inputs.get(input.id) !== input || input.state === "disconnected") return Promise.resolve(false);
    const pending = this._openingInputs.get(input.id);
    if (pending?.input === input && pending.generation === generation) return pending.promise;
    if (this._activeInputs.get(input.id) === input && input.connection === "open") return Promise.resolve(true);
    const operationToken = (this._portOperationTokens.get(input.id) || 0) + 1;
    this._portOperationTokens.set(input.id, operationToken);
    let finish;
    const operation = { input, generation, promise: new Promise((resolve) => {
      finish = resolve;
    }) };
    this._openingInputs.set(input.id, operation);
    this._openInput(input, generation, midiState, operationToken).then((result) => {
      if (this._openingInputs.get(input.id) === operation) this._openingInputs.delete(input.id);
      finish(result);
    }, (error) => {
      if (this._openingInputs.get(input.id) === operation) this._openingInputs.delete(input.id);
      console.error("MIDI input setup failed:", error);
      finish(false);
    });
    return operation.promise;
  }
  async _openInput(input, generation, midiState, operationToken) {
    const port = { id: input.id, name: input.name || "" };
    const isCurrent = () => generation === this._generation && this._portOperationTokens.get(input.id) === operationToken && this._midiAccess?.inputs.get(input.id) === input && input.state !== "disconnected";
    input.onmidimessage = null;
    this._activeInputs.delete(input.id);
    midiState?.disconnectPort(input.id);
    try {
      if (input.connection !== "open") await input.open();
      if (generation !== this._generation) return false;
      this._syncPortInventory();
      if (!isCurrent()) return false;
      midiState?.registerPort(port);
      this._activeInputs.set(input.id, input);
      input.onmidimessage = (event) => {
        if (!isCurrent() || this._activeInputs.get(input.id) !== input) return;
        this._handleMidiMessage(event, port);
      };
      return true;
    } catch (err) {
      if (generation !== this._generation) return false;
      this._syncPortInventory();
      if (!isCurrent()) return false;
      input.onmidimessage = null;
      midiState?.disconnectPort(input.id);
      this._notifyStatus(`MIDI device failed to open: ${port.name}`, {
        state: "error",
        deviceCount: this.getPorts().filter((candidate) => candidate.connected).length,
        port,
        error: err?.message || String(err)
      });
      return false;
    }
  }
  _invalidatePortOperation(id) {
    if (!id) return;
    this._portOperationTokens.set(id, (this._portOperationTokens.get(id) || 0) + 1);
    this._openingInputs.delete(id);
  }
  _handleMidiMessage(event, port) {
    if (!this._midiState) return;
    this._midiState.handleMessage(event.data, port);
  }
  _notifyStatus(message, detail = {}) {
    this._status = { ...detail, message };
    if (this._onStatusChange) {
      this._onStatusChange(message, this.getStatus());
    }
  }
  _notifyPortsChange() {
    if (this._onPortsChange) {
      this._onPortsChange(this.getPorts());
    }
  }
};
var AudioInputManager = class _AudioInputManager {
  constructor(renderer) {
    this._renderer = renderer;
    this._audioState = null;
    this._audioContext = null;
    this._analyser = null;
    this._source = null;
    this._stream = null;
    this._fftData = null;
    this._animationId = null;
    this._enabled = false;
    this._onStatusChange = null;
    this._smoothing = 0.8;
    this._deviceId = null;
    this._deviceName = "";
    this._channelCount = 1;
    this._captures = /* @__PURE__ */ new Map();
    this._requirementsCheckTick = 0;
    this._syncToken = 0;
    this._lastUnmetWarning = "";
  }
  /**
   * Check if Web Audio API with microphone is available
   * @returns {boolean}
   */
  static isSupported() {
    return !!(typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof AudioContext !== "undefined");
  }
  /**
   * Enable audio input (requests microphone permission)
   * @returns {Promise<boolean>} Whether audio was successfully enabled
   */
  async enable() {
    if (this._enabled) return true;
    if (!_AudioInputManager.isSupported()) {
      console.warn("Web Audio API or getUserMedia not supported");
      this._notifyStatus("Audio input not supported");
      return false;
    }
    try {
      this._stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false
        }
      });
      this._audioContext = new AudioContext();
      this._analyser = this._audioContext.createAnalyser();
      this._analyser.fftSize = 256;
      this._analyser.smoothingTimeConstant = this._smoothing;
      this._source = this._audioContext.createMediaStreamSource(this._stream);
      this._source.connect(this._analyser);
      this._fftData = new Uint8Array(this._analyser.frequencyBinCount);
      this._timeDomainData = new Uint8Array(this._analyser.fftSize);
      const track = this._stream.getAudioTracks()[0] ?? null;
      const settings = track?.getSettings?.() ?? {};
      this._channelCount = Number.isInteger(settings.channelCount) && settings.channelCount >= 1 ? Math.min(32, settings.channelCount) : 1;
      this._deviceId = typeof settings.deviceId === "string" && settings.deviceId ? settings.deviceId : null;
      this._deviceName = typeof track?.label === "string" ? track.label : "";
      this._audioState = this._renderer.setAudioState();
      this._registerCapture(this._deviceId, this._deviceName, this._channelCount, {
        source: this._source,
        defaultChannels: true
      });
      this._enabled = true;
      this._requirementsCheckTick = 0;
      this._lastUnmetWarning = "";
      await this._syncCaptures();
      this._updateLoop();
      this._notifyStatus("Audio input enabled");
      return true;
    } catch (err) {
      console.error("Audio access denied:", err);
      this._notifyStatus("Audio access denied");
      return false;
    }
  }
  /**
   * Disable audio input
   */
  disable() {
    if (!this._enabled) return;
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
    this._syncToken++;
    for (const capture of this._captures.values()) this._stopCapture(capture);
    if (this._stream) {
      this._stream.getTracks().forEach((track) => track.stop());
      this._stream = null;
    }
    if (this._source) {
      this._source.disconnect();
      this._source = null;
    }
    if (this._audioContext) {
      this._audioContext.close();
      this._audioContext = null;
    }
    this._analyser = null;
    this._fftData = null;
    this._timeDomainData = null;
    this._enabled = false;
    const capturedIds = this._capturedDeviceIds();
    if (this._audioState) {
      this._audioState.resetAggregate();
      this._audioState.disconnectDefaultInput();
      for (const deviceId of capturedIds) {
        this._audioState.disconnectDevice(deviceId);
      }
    }
    this._captures.clear();
    this._deviceId = null;
    this._deviceName = "";
    this._channelCount = 1;
    this._notifyStatus("Audio input disabled");
  }
  /**
   * Toggle audio input
   * @returns {Promise<boolean>} New enabled state
   */
  async toggle() {
    if (this._enabled) {
      this.disable();
      return false;
    } else {
      return await this.enable();
    }
  }
  /**
   * Check if audio is currently enabled
   * @returns {boolean}
   */
  get enabled() {
    return this._enabled;
  }
  /**
   * Set smoothing factor (0-1)
   * @param {number} value
   */
  set smoothing(value) {
    this._smoothing = Math.max(0, Math.min(1, value));
    if (this._analyser) {
      this._analyser.smoothingTimeConstant = this._smoothing;
    }
  }
  /**
   * Set status change callback
   * @param {function(string)} callback
   */
  onStatusChange(callback) {
    this._onStatusChange = callback;
  }
  /** Device ids captured by this manager (the browser-selected one included). */
  _capturedDeviceIds() {
    const ids = [];
    for (const [deviceId, capture] of this._captures) {
      if (capture.registeredDevice && deviceId) ids.push(deviceId);
    }
    return ids;
  }
  /** Register one capture: splitter, per-channel analysers, and state wiring. */
  _registerCapture(deviceId, deviceName, channelCount, { source, defaultChannels = false } = {}) {
    if (defaultChannels) this._audioState.registerDefaultChannels(channelCount);
    let registeredDevice = false;
    if (deviceId) {
      registeredDevice = !!this._audioState.registerDevice({
        id: deviceId,
        name: deviceName,
        channelCount
      });
    }
    const splitter = this._audioContext.createChannelSplitter(channelCount);
    source.connect(splitter);
    const channels = [];
    for (let channel = 0; channel < channelCount; channel++) {
      const analyser = this._audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = this._smoothing;
      splitter.connect(analyser, channel);
      channels.push({
        analyser,
        fftData: new Uint8Array(analyser.frequencyBinCount),
        timeDomainData: new Uint8Array(analyser.fftSize),
        defaultState: defaultChannels ? this._audioState.getDefaultChannelState(channel + 1) : null,
        deviceState: deviceId ? this._audioState.getDeviceChannelState({ id: deviceId, channel: channel + 1 }) : null
      });
    }
    const capture = { deviceId, deviceName, source, splitter, channels, registeredDevice };
    this._captures.set(deviceId, capture);
    return capture;
  }
  /** Open one additional capture for a selected requirement. */
  _openDeviceCapture(stream, deviceId, deviceName) {
    const track = stream.getAudioTracks()[0] ?? null;
    const settings = track?.getSettings?.() ?? {};
    const channelCount = Number.isInteger(settings.channelCount) && settings.channelCount >= 1 ? Math.min(32, settings.channelCount) : 1;
    const source = this._audioContext.createMediaStreamSource(stream);
    const capture = this._registerCapture(
      deviceId,
      typeof track?.label === "string" && track.label ? track.label : deviceName,
      channelCount,
      { source }
    );
    capture.stream = stream;
  }
  _stopCapture(capture) {
    capture.stream?.getTracks?.().forEach((track) => track.stop());
    capture.source?.disconnect();
  }
  /**
   * Unmet message when an already-captured device cannot supply the
   * requested channel (its capture exposes fewer channels than the graph
   * selects). Without this the channel lookup returns null and the binding
   * would silently evaluate to `min` with no diagnostic.
   */
  _channelShortfall(capture, requirement) {
    const available = capture?.channels?.length ?? 0;
    if (requirement.channel <= available) return null;
    const label = requirement.name || requirement.id || "default input";
    return `${label} channel ${requirement.channel} (captured device only exposes ${available} channel(s))`;
  }
  /** Enumerate audio input devices (empty when enumeration is unavailable). */
  async _enumerateInputDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices?.();
      const inventory = [];
      for (const device of devices || []) {
        if (device.kind !== "audioinput") continue;
        if (typeof device.deviceId !== "string" || !device.deviceId || device.deviceId === "default" || device.deviceId === "communications") continue;
        inventory.push({ id: device.deviceId, name: typeof device.label === "string" ? device.label : "" });
      }
      return inventory;
    } catch {
      return [];
    }
  }
  /**
   * Open, keep, and tear down the per-device captures the compiled graph
   * requires. The browser-selected stream already covers the default
   * channels; every other selected requirement gets its own stream. Returns
   * the requirements that remain unmet after the attempt.
   */
  async _syncCaptures() {
    const token = ++this._syncToken;
    const requirements = this._renderer?.pipeline?.getAudioInputRequirements?.();
    const selected = requirements?.selected ?? [];
    const inventory = await this._enumerateInputDevices();
    const unmet = [];
    const wanted = /* @__PURE__ */ new Map();
    for (const requirement of selected) {
      if (requirement.id === null && requirement.name === null) continue;
      let deviceId = null;
      let deviceName = "";
      if (requirement.id) {
        if (requirement.id === this._deviceId || this._captures.has(requirement.id)) continue;
        deviceId = requirement.id;
        deviceName = inventory.find((device) => device.id === requirement.id)?.name || "";
      } else if (this._deviceId && this._deviceName && requirement.name === this._deviceName && this._captures.has(this._deviceId)) {
        continue;
      } else {
        const matches = inventory.filter((device) => device.name === requirement.name);
        if (matches.length === 1) {
          deviceId = matches[0].id;
          deviceName = requirement.name;
          if (deviceId === this._deviceId || this._captures.has(deviceId)) continue;
        } else {
          const captured = [...this._captures.values()].filter((capture) => capture.deviceName === requirement.name);
          if (matches.length > 1) {
            unmet.push(`${requirement.name} channel ${requirement.channel} (name matches multiple devices)`);
          } else if (captured.length === 1) {
            unmet.push(`${requirement.name} channel ${requirement.channel} (no deviceId available)`);
          } else {
            unmet.push(`${requirement.name} channel ${requirement.channel} (not found among input devices)`);
          }
          continue;
        }
      }
      wanted.set(deviceId, deviceName);
    }
    for (const [deviceId, capture] of this._captures) {
      if (deviceId === this._deviceId) continue;
      if (!wanted.has(deviceId)) {
        this._stopCapture(capture);
        this._captures.delete(deviceId);
        if (capture.registeredDevice) this._audioState.disconnectDevice(deviceId);
      }
    }
    for (const [deviceId, deviceName] of wanted) {
      if (token !== this._syncToken) return unmet;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: { exact: deviceId },
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });
        if (token !== this._syncToken) {
          stream.getTracks().forEach((track) => track.stop());
          return unmet;
        }
        this._openDeviceCapture(stream, deviceId, deviceName);
      } catch (err) {
        console.warn(`[Noisemaker] failed to open audio input device ${deviceName || deviceId}:`, err);
        unmet.push(`${deviceName || deviceId} (failed to open)`);
      }
    }
    for (const requirement of selected) {
      let capture = null;
      if (requirement.id === null && requirement.name === null) {
        capture = this._captures.get(this._deviceId) ?? null;
      } else if (requirement.id) {
        capture = this._captures.get(requirement.id) ?? null;
      } else {
        const matches = inventory.filter((device) => device.name === requirement.name);
        if (matches.length === 1) {
          capture = this._captures.get(matches[0].id) ?? null;
        } else {
          capture = [...this._captures.values()].find((entry) => entry.deviceName === requirement.name) ?? null;
        }
      }
      const shortfall = capture ? this._channelShortfall(capture, requirement) : null;
      if (shortfall) unmet.push(shortfall);
    }
    if (unmet.length) {
      const message = `[Noisemaker] ${unmet.length} selected-device audio binding(s) could not be captured (${unmet.join(", ")}); they evaluate to min.`;
      if (message !== this._lastUnmetWarning) {
        this._lastUnmetWarning = message;
        console.warn(message);
      }
    } else {
      this._lastUnmetWarning = "";
    }
    return unmet;
  }
  _updateLoop() {
    if (!this._enabled) return;
    this._analyser.getByteFrequencyData(this._fftData);
    this._audioState.setSpectrum(this._fftData);
    this._analyser.getByteTimeDomainData(this._timeDomainData);
    this._audioState.setWaveform(this._timeDomainData);
    const low = (this._fftData[0] + this._fftData[1] + this._fftData[2] + this._fftData[3]) / 4 / 255;
    const mid = (this._fftData[4] + this._fftData[6] + this._fftData[8] + this._fftData[10]) / 4 / 255;
    const high = (this._fftData[16] + this._fftData[20] + this._fftData[24] + this._fftData[28]) / 4 / 255;
    const vol = (low + mid + high) / 3;
    this._audioState.low = low;
    this._audioState.mid = mid;
    this._audioState.high = high;
    this._audioState.vol = vol;
    let timeSum = 0;
    for (let i = 0; i < this._timeDomainData.length; i++) timeSum += this._timeDomainData[i];
    this._audioState.setRaw((timeSum / this._timeDomainData.length - 128) / 127.5);
    for (const capture of this._captures.values()) {
      for (const channel of capture.channels) {
        channel.analyser.getByteFrequencyData(channel.fftData);
        channel.analyser.getByteTimeDomainData(channel.timeDomainData);
        const channelLow = (channel.fftData[0] + channel.fftData[1] + channel.fftData[2] + channel.fftData[3]) / 4 / 255;
        const channelMid = (channel.fftData[4] + channel.fftData[6] + channel.fftData[8] + channel.fftData[10]) / 4 / 255;
        const channelHigh = (channel.fftData[16] + channel.fftData[20] + channel.fftData[24] + channel.fftData[28]) / 4 / 255;
        let channelTimeSum = 0;
        for (let i = 0; i < channel.timeDomainData.length; i++) channelTimeSum += channel.timeDomainData[i];
        const channelRaw = (channelTimeSum / channel.timeDomainData.length - 128) / 127.5;
        if (channel.defaultState) {
          channel.defaultState.setBands(channelLow, channelMid, channelHigh);
          channel.defaultState.setRaw(channelRaw);
        }
        if (channel.deviceState) {
          channel.deviceState.setBands(channelLow, channelMid, channelHigh);
          channel.deviceState.setRaw(channelRaw);
        }
      }
    }
    this._requirementsCheckTick++;
    if (this._requirementsCheckTick >= 60) {
      this._requirementsCheckTick = 0;
      this._syncCaptures();
    }
    this._animationId = requestAnimationFrame(() => this._updateLoop());
  }
  _notifyStatus(message) {
    if (this._onStatusChange) {
      this._onStatusChange(message);
    }
  }
};
var ExternalInputManager = class {
  constructor(renderer) {
    this.midi = new MidiInputManager(renderer);
    this.audio = new AudioInputManager(renderer);
  }
  /**
   * Set status change callback for both managers
   * @param {function(string)} callback
   */
  onStatusChange(callback) {
    this.midi.onStatusChange(callback);
    this.audio.onStatusChange(callback);
  }
};

// shaders/src/runtime/compiler.js
function compileGraph(source, options = {}) {
  const compilationResult = compile(source);
  if (compilationResult.diagnostics?.length > 0) {
    const warnings = compilationResult.diagnostics.filter((d) => d.severity === "warning");
    for (const w of warnings) {
      console.warn(`[noisemaker] ${w.code}: ${w.message}`);
    }
    const errors = compilationResult.diagnostics.filter((d) => d.severity === "error");
    if (errors.length > 0) {
      throw {
        code: "ERR_COMPILATION_FAILED",
        diagnostics: compilationResult.diagnostics
      };
    }
  }
  const { passes, errors: expandErrors, programs, textureSpecs, renderSurface, mediaSteps } = expand(
    compilationResult,
    { shaderOverrides: options.shaderOverrides }
  );
  if (expandErrors?.length > 0) {
    throw {
      code: "ERR_EXPANSION_FAILED",
      errors: expandErrors
    };
  }
  const allocations = allocateResources(passes);
  const graph = {
    id: hashSource(source),
    source,
    passes,
    programs,
    allocations,
    textures: extractTextureSpecs(passes, options, textureSpecs),
    renderSurface,
    // Which surface to present to screen (e.g., 'o0', 'o2')
    mediaSteps,
    // Per-step external texture bindings (e.g. imageTex_step_0)
    compiledAt: Date.now()
  };
  return graph;
}
async function createRuntime(source, options = {}) {
  const graph = compileGraph(source, options);
  const pipeline = await createPipeline(graph, options);
  return pipeline;
}
function extractTextureSpecs(passes, options, textureSpecs = {}) {
  const textures = /* @__PURE__ */ new Map();
  for (const [texId, effectSpec] of Object.entries(textureSpecs)) {
    const spec = {
      // Preserve original dimension specs - use 'screen' as default for dynamic resizing
      width: effectSpec.width || "screen",
      height: effectSpec.height || "screen",
      format: effectSpec.format || "rgba16f",
      // copyDst is required so the chain-handoff path can target this texture
      // via copyTextureToTexture, and so updateTextureFromSource /
      // copyExternalImageToTexture can write into it without Dawn rejecting
      // with "Destination texture needs to have CopyDst usage".
      usage: effectSpec.usage || ["render", "sample", "copySrc", "copyDst"]
    };
    if (effectSpec.is3D) {
      spec.depth = effectSpec.depth || effectSpec.width || 64;
      spec.is3D = true;
      spec.usage = ["storage", "sample", "copySrc", "copyDst"];
      if (effectSpec.filter) {
        spec.filter = effectSpec.filter;
      }
    } else {
      if (effectSpec.mipmaps !== void 0) {
        spec.mipmaps = effectSpec.mipmaps;
      }
      if (effectSpec.persistent !== void 0) {
        spec.persistent = effectSpec.persistent;
      }
    }
    textures.set(texId, spec);
  }
  for (const pass of passes) {
    if (pass.outputs) {
      for (const texId of Object.values(pass.outputs)) {
        if (texId.startsWith("global_")) continue;
        if (textures.has(texId)) continue;
        textures.set(texId, {
          width: "screen",
          height: "screen",
          format: "rgba16f",
          usage: ["render", "sample", "copySrc", "copyDst"]
        });
      }
    }
  }
  for (const pass of passes) {
    if (!pass.storageTextures) continue;
    for (const texId of Object.values(pass.storageTextures)) {
      if (typeof texId !== "string" || texId.startsWith("global_")) continue;
      const spec = textures.get(texId);
      if (spec) {
        if (!spec.usage.includes("storage")) spec.usage = [...spec.usage, "storage"];
        continue;
      }
      textures.set(texId, {
        width: "screen",
        height: "screen",
        format: "rgba16f",
        usage: ["render", "sample", "storage", "copySrc", "copyDst"]
      });
    }
  }
  return textures;
}
function hashSource(source) {
  let hash = 0;
  for (let i = 0; i < source.length; i++) {
    const char = source.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}
function formatError(err) {
  if (err.code === "ERR_COMPILATION_FAILED" && Array.isArray(err.diagnostics)) {
    return err.diagnostics.filter((d) => d.severity === "error").map((d) => {
      let msg = d.message || "Unknown error";
      if (d.location) msg += ` (line ${d.location.line}, col ${d.location.column})`;
      return msg;
    }).join("; ") || "Unknown compilation error";
  }
  if (err.code === "ERR_EXPANSION_FAILED" && Array.isArray(err.errors)) {
    return err.errors.map((e) => e.message || String(e)).join("; ");
  }
  if (err.code === "ERR_SHADER_COMPILE") {
    return err.detail || "Shader compile error";
  }
  return err.message || err.detail || (typeof err === "object" ? JSON.stringify(err) : String(err));
}
function recompile(pipeline, newSource, options = {}) {
  const newGraph = compileGraphFor(pipeline, newSource, options);
  return newGraph && swapGraph(pipeline, newGraph) ? newGraph : null;
}
function compileGraphFor(pipeline, newSource, options = {}) {
  try {
    return compileGraph(newSource, {
      width: pipeline.width,
      height: pipeline.height,
      shaderOverrides: options.shaderOverrides
    });
  } catch (error) {
    console.error("Recompilation failed:", formatError(error));
    return null;
  }
}
function swapGraph(pipeline, newGraph) {
  try {
    pipeline.graph = newGraph;
    pipeline.createSurfaces();
    const defaultUniforms = pipeline.collectDefaultUniforms();
    pipeline.recreateTextures(defaultUniforms);
    pipeline.initAsyncEffects();
    pipeline.initLifecycleEffects?.();
    return true;
  } catch (error) {
    console.error("Recompilation failed:", formatError(error));
    return false;
  }
}

// shaders/src/renderer/software-rendering.js
var SOFTWARE_RASTERIZERS = [
  ["SwiftShader", /swiftshader/i],
  ["llvmpipe", /llvmpipe/i],
  ["softpipe", /softpipe/i],
  ["Microsoft Basic Render Driver", /microsoft basic render driver/i],
  ["Apple Software Renderer", /apple software renderer/i]
];
var MASKED_RENDERERS = /^(webkit webgl|mozilla)$/i;
function classifySoftwareRendering({ webgl2, caveatPassed, renderer }) {
  const name = typeof renderer === "string" ? renderer.trim() : "";
  const caveatProbe = webgl2 ? caveatPassed ? "passed" : "failed" : null;
  const report = { software: false, webgl2: Boolean(webgl2), renderer: renderer ?? null, caveatProbe, reasons: [] };
  if (!webgl2) {
    report.reasons.push("WebGL2 is unavailable");
    return report;
  }
  const rasterizer = SOFTWARE_RASTERIZERS.find(([, pattern]) => pattern.test(name));
  if (rasterizer) {
    report.software = true;
    report.reasons.push(`renderer is the ${rasterizer[0]} software rasterizer: ${name}`);
  } else if (name && !MASKED_RENDERERS.test(name)) {
    report.reasons.push(`renderer names a GPU: ${name}`);
    if (!caveatPassed) report.reasons.push("the performance-caveat probe failed, but the named GPU decides");
  } else if (!caveatPassed) {
    report.software = true;
    report.reasons.push("the renderer is masked and the browser reports a major performance caveat");
  } else {
    report.reasons.push("the renderer is masked and the browser reports no major performance caveat");
  }
  return report;
}
function defaultCreateCanvas() {
  if (typeof OffscreenCanvas === "function") return new OffscreenCanvas(1, 1);
  if (typeof document !== "undefined" && document.createElement) return document.createElement("canvas");
  return null;
}
function rendererName(gl) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? null;
}
function release(gl) {
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
}
function resolveSoftwareRendering(mode = "off", detect = detectSoftwareRendering) {
  if (mode === "on") {
    return {
      mode,
      active: true,
      report: { software: true, webgl2: null, renderer: null, caveatProbe: null, reasons: ["softwareRendering is 'on'"] }
    };
  }
  if (mode === "auto") {
    const report = detect();
    return { mode, active: report.software, report };
  }
  if (mode !== "off") {
    console.warn(`[CanvasRenderer] Unknown softwareRendering value ${JSON.stringify(mode)}; using 'off'. Use 'off', 'auto' or 'on'.`);
  }
  return { mode: "off", active: false, report: null };
}
function detectSoftwareRendering({ createCanvas = defaultCreateCanvas } = {}) {
  let caveatContext = null;
  let plainContext = null;
  try {
    caveatContext = createCanvas()?.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ?? null;
    plainContext = createCanvas()?.getContext("webgl2") ?? null;
    const context = plainContext || caveatContext;
    return classifySoftwareRendering({
      webgl2: Boolean(context),
      caveatPassed: Boolean(caveatContext),
      renderer: context ? rendererName(context) : null
    });
  } finally {
    release(caveatContext);
    release(plainContext);
  }
}

// shaders/src/runtime/uniform-aliases.js
function writeUniformAliases(pass, paramName, uniformName, value) {
  const aliases = pass?.uniformAliases;
  if (!aliases || !pass.uniforms) return false;
  let wrote = false;
  for (const [shaderName, globalName] of Object.entries(aliases)) {
    if (globalName !== paramName && globalName !== uniformName) continue;
    pass.uniforms[shaderName] = Array.isArray(value) ? value.slice() : value;
    wrote = true;
  }
  return wrote;
}

// shaders/src/renderer/canvas.js
function isAutomationControlled(value) {
  if (!value || typeof value !== "object") return false;
  if (value._varRef) return true;
  const type = value.type || value._ast?.type;
  return type === "Oscillator" || type === "Midi" || type === "Audio";
}
var KNOWN_3D_GENERATORS = ["noise3d", "cell3d", "shape3d", "fractal3d", "flythrough3d", "cellularAutomata3d", "reactionDiffusion3d", "heightmap3d"];
var KNOWN_3D_PROCESSORS = ["flow3d", "palette3d", "render3d", "renderLit3d", "renderCubemap3d", "renderCubemapSurface", "renderLandscape3d"];
var CONTEXT_RESTORE_WAIT_MS = 3e3;
var CONTEXT_RETRY_MS = 1e3;
var CONTEXT_RECOVERY_LIMIT_MS = 12e4;
function cloneParamValue(value) {
  if (Array.isArray(value)) {
    return value.slice();
  }
  if (value && typeof value === "object") {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch (_err) {
      return value;
    }
  }
  return value;
}
function isValidIdentifier(name) {
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name);
}
function parsesAsUserEffectCall(name) {
  let chain;
  try {
    chain = parse(lex(`search user
${name}()`)).plans?.[0]?.chain;
  } catch {
    return false;
  }
  return chain?.length === 1 && chain[0].type === "Call" && chain[0].name === name;
}
function sanitizeEnumName(name) {
  let result = name.replace(/\s+(.)/g, (_, c) => c.toUpperCase()).replace(/\s+/g, "");
  result = result.replace(/[^a-zA-Z0-9_]/g, "");
  if (!isValidIdentifier(result)) {
    return null;
  }
  return result;
}
function hasTexSurfaceParam(effect) {
  const texSpec = effect?.instance?.globals?.tex;
  return texSpec?.type === "surface";
}
function needsInputTex3d(effect) {
  if (!effect?.instance) return false;
  const passes = effect.instance.passes || [];
  return passes.some(
    (pass) => pass.inputs && Object.values(pass.inputs).includes("inputTex3d")
  );
}
function is3dGenerator(effect) {
  if (!effect || !effect.instance) return false;
  const func = effect.instance.func;
  return effect.instance.outputTex3d && KNOWN_3D_GENERATORS.includes(func);
}
function is3dProcessor(effect) {
  if (!effect || !effect.instance) return false;
  const func = effect.instance.func;
  return effect.instance.outputTex3d && KNOWN_3D_PROCESSORS.includes(func);
}
function hasExplicitTexParam(effect) {
  const texSpec = effect?.instance?.globals?.tex;
  return texSpec?.type === "surface" && texSpec.default !== "inputTex";
}
function getVolGeoParams(effect) {
  if (!effect?.instance?.globals) {
    return { volParam: null, geoParam: null };
  }
  let volParam = null;
  let geoParam = null;
  for (const [key, spec] of Object.entries(effect.instance.globals)) {
    if (spec.type === "volume" && !volParam) {
      volParam = key;
    }
    if (spec.type === "geometry" && !geoParam) {
      geoParam = key;
    }
  }
  return { volParam, geoParam };
}
function isStarterEffect(effect) {
  if (!effect.instance) return false;
  const passes = effect.instance.passes || [];
  if (passes.length === 0) return true;
  const pipelineInputs = /* @__PURE__ */ new Set([
    "inputTex",
    "inputTex3d",
    "o0",
    "o1",
    "o2",
    "o3",
    "o4",
    "o5",
    "o6",
    "o7"
  ]);
  return !passes.some(
    (pass) => pass.inputs && Object.values(pass.inputs).some((val) => pipelineInputs.has(val))
  );
}
var CanvasRenderer = class {
  /**
   * Create a new CanvasRenderer
   * @param {object} options - Configuration options
   * @param {HTMLCanvasElement} options.canvas - Target canvas element
   * @param {HTMLElement} [options.canvasContainer] - Container element for canvas reset
   * @param {number} [options.width=1024] - Render resolution width; sizes an unsized canvas element
   * @param {number} [options.height=1024] - Render resolution height; sizes an unsized canvas element
   * @param {string} [options.basePath='../../shaders'] - Base path for shader assets
   * @param {boolean} [options.preferWebGPU=false] - Use WebGPU backend
   * @param {string} [options.softwareRendering='off'] - Single-frame mode for a software rasterizer:
   *   'off' runs no detection; 'auto' turns the mode on when no GPU renders WebGL2; 'on' forces it.
   *   In the mode, WebGPU is unavailable, start() renders one frame without a loop, and
   *   stepFrame() advances one frame. See the softwareRendering getter.
   * @param {boolean} [options.useBundles=false] - Load effects from pre-built bundles
   * @param {string} [options.bundlePath='../../dist/effects'] - Base path for effect bundles
   * @param {function} [options.onFrame] - Callback after each frame (receives frameCount)
   * @param {function} [options.onFPS] - Callback when FPS updates (receives fps value)
   * @param {function} [options.onError] - Callback on render error
   * @param {function} [options.onLoadingStart] - Callback when loading starts
   * @param {function} [options.onLoadingProgress] - Callback for loading progress
   * @param {function} [options.onLoadingEnd] - Callback when loading ends
   * @param {function} [options.onContextLost] - Callback when WebGL context is lost
   * @param {function} [options.onContextRestored] - Callback when rendering is back after a lost WebGL context,
   *   restored by the browser or not: the renderer presents on a fresh canvas in the old canvas's place (read
   *   `canvas` afterwards). The pipeline is rebuilt unless the context was lost while the program drew its first
   *   frame.
   */
  constructor(options = {}) {
    this._canvas = options.canvas;
    this._canvasContainer = options.canvasContainer || null;
    this._width = options.width || 1024;
    this._height = options.height || 1024;
    this._basePath = options.basePath || "../../shaders";
    this._preferWebGPU = options.preferWebGPU || false;
    this._softwareRendering = resolveSoftwareRendering(options.softwareRendering);
    if (this._softwareRendering.active && this._preferWebGPU) {
      console.warn("[CanvasRenderer] Software rendering is active, so WebGPU is unavailable; using WebGL2.");
      this._preferWebGPU = false;
    }
    this._useBundles = options.useBundles || false;
    this._bundlePath = options.bundlePath || "../../dist/effects";
    this._onFrame = options.onFrame || null;
    this._onFPS = options.onFPS || null;
    this._onError = options.onError || null;
    this._onLoadingStart = options.onLoadingStart || null;
    this._onLoadingProgress = options.onLoadingProgress || null;
    this._onLoadingEnd = options.onLoadingEnd || null;
    this._onContextLost = options.onContextLost || null;
    this._onContextRestored = options.onContextRestored || null;
    this._pipeline = null;
    this._currentDsl = "";
    this._currentEffect = null;
    this._uniformBindings = /* @__PURE__ */ new Map();
    this._animationFrameId = null;
    this._loopDuration = 10;
    this._lastFrameTime = performance.now();
    this._loopStartTime = performance.now();
    this._isRunning = false;
    this._frameCount = 0;
    this._deferredFrameCount = 0;
    this._fpsFrameCount = 0;
    this._fpsLastUpdateTime = performance.now();
    this._currentFPS = 0;
    this._frameTimeBufferSize = 120;
    this._frameTimeBuffer = new Float32Array(this._frameTimeBufferSize);
    this._frameTimeIndex = 0;
    this._frameTimeCount = 0;
    this._lastRenderTime = 0;
    this._lastPassCount = 0;
    this._manifest = {};
    this._loadedEffects = /* @__PURE__ */ new Map();
    this._effectLoadingPromises = /* @__PURE__ */ new Map();
    this._locale = null;
    this._strings = {};
    this._enums = {};
    this._midiState = null;
    this._audioState = null;
    this._meshCache = /* @__PURE__ */ new Map();
    this._boundRenderLoop = this._renderLoop.bind(this);
    this._isContextLost = false;
    this._wasRunningBeforeContextLoss = false;
    this._contextLostBeforeSecondFrame = false;
    this._contextRecoveryTimer = null;
    this._isDisposed = false;
    this._lifecycleGeneration = 0;
    this._lastBackendInvalidationGeneration = -1;
    this._setupCanvasObserver();
    this._setupContextLossHandlers();
    this._applyInitialCanvasSize();
  }
  /**
   * Set up observation of canvas dimension changes.
   * Intercepts canvas.width and canvas.height setters to detect resizing.
   * @private
   */
  _setupCanvasObserver() {
    if (!this._canvas) return;
    const self = this;
    const canvas = this._canvas;
    const widthDesc = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width");
    const heightDesc = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "height");
    let resizeScheduled = false;
    function scheduleResize() {
      if (resizeScheduled) return;
      resizeScheduled = true;
      queueMicrotask(() => {
        resizeScheduled = false;
        self._onCanvasDimensionsChanged();
      });
    }
    function interceptDimension(prop, desc) {
      Object.defineProperty(canvas, prop, {
        get() {
          return desc.get.call(this);
        },
        set(value) {
          const old = desc.get.call(this);
          desc.set.call(this, value);
          if (desc.get.call(this) !== old) {
            scheduleResize();
          }
        },
        configurable: true,
        enumerable: true
      });
    }
    interceptDimension("width", widthDesc);
    interceptDimension("height", heightDesc);
  }
  /**
   * Size the canvas element from the render options when the host has not
   * sized it. A canvas element's drawing buffer is its width/height, so an
   * element left at the browser default (300x150) exports 300x150 pixels
   * even though the pipeline renders internally at options.width x
   * options.height. When the element already carries a size (attribute or
   * property), the host's size wins and a disagreement is reported as a
   * diagnostic naming both sizes.
   * @private
   */
  _applyInitialCanvasSize() {
    const canvas = this._canvas;
    if (!canvas || typeof canvas.getAttribute !== "function") return;
    const hostSized = canvas.getAttribute("width") !== null || canvas.getAttribute("height") !== null;
    if (!hostSized) {
      canvas.width = this._width;
      canvas.height = this._height;
      return;
    }
    if (canvas.width !== this._width || canvas.height !== this._height) {
      console.warn(
        `[Canvas] Canvas element is ${canvas.width}x${canvas.height} but the renderer options specify ${this._width}x${this._height}; the element size governs the output buffer.`
      );
    }
  }
  /**
   * Called when canvas dimensions change.
   * Updates the pipeline to match new dimensions.
   * @private
   */
  _onCanvasDimensionsChanged() {
    const newWidth = this._canvas.width;
    const newHeight = this._canvas.height;
    if (newWidth !== this._width || newHeight !== this._height) {
      this.resize(newWidth, newHeight);
    }
  }
  /**
   * Set up WebGL context loss and restore event handlers.
   * On context loss: stops the render loop and notifies the host.
   * On context restore, or no restore within CONTEXT_RESTORE_WAIT_MS:
   * recompiles the current DSL on a fresh canvas and resumes rendering.
   * @private
   */
  _setupContextLossHandlers() {
    if (!this._canvas) return;
    this._boundContextLost = (e) => {
      e.preventDefault();
      this._onBackendLost("[Canvas] WebGL context lost");
    };
    this._boundContextRestored = async () => {
      if (this._isDisposed) return;
      this._clearContextRecovery();
      console.log("[Canvas] WebGL context restored, rebuilding pipeline...");
      const restorationGeneration = this._advanceLifecycle({ backendLost: true });
      const deadPipeline = this._pipeline;
      this._pipeline = null;
      this._uniformBindings = /* @__PURE__ */ new Map();
      try {
        deadPipeline?.dispose?.({ backendLost: true });
      } catch (err) {
        console.warn("Failed to dispose context-lost pipeline", err);
      }
      this._replaceCanvas(this._canvasContainer || this._canvas.parentNode);
      if (this._rebuildsAfterContextLoss()) {
        try {
          const restoredPipeline = await this.compile(this._currentDsl);
          if (!this._isLifecycleCurrent(restorationGeneration) || !restoredPipeline || this._pipeline !== restoredPipeline) {
            return;
          }
          await this._reuploadCachedMeshes();
          if (!this._isLifecycleCurrent(restorationGeneration) || this._pipeline !== restoredPipeline) {
            return;
          }
          if (this._wasRunningBeforeContextLoss) {
            this.start();
          }
          console.log("[Canvas] Pipeline rebuilt successfully after context restore");
        } catch (err) {
          if (!this._isLifecycleCurrent(restorationGeneration)) return;
          console.error(`[Canvas] Failed to rebuild pipeline after context restore: ${err.detail || err.message || JSON.stringify(err)}`);
          if (this._onError) {
            this._onError(err);
          }
        }
      }
      if (!this._isLifecycleCurrent(restorationGeneration)) return;
      if (this._onContextRestored) {
        this._onContextRestored();
      }
    };
    this._canvas.addEventListener("webglcontextlost", this._boundContextLost);
    this._canvas.addEventListener("webglcontextrestored", this._boundContextRestored);
  }
  /**
   * @private Stop on a lost WebGL context or WebGPU device, notify the host
   * and schedule the rebuild on a fresh canvas.
   * @param {string} message - Warning to log
   */
  _onBackendLost(message) {
    this._isContextLost = true;
    if (this._isDisposed) return;
    this._wasRunningBeforeContextLoss = this._isRunning;
    this._contextLostBeforeSecondFrame = this._isRunning && this._frameCount < 2;
    if (this._pipeline?.backend) {
      this._pipeline.backend.isContextLost = true;
    }
    this.stop();
    this._scheduleContextRecovery();
    console.warn(message);
    if (this._onContextLost) {
      this._onContextLost();
    }
  }
  /**
   * @private Watch the WebGPU device of a new pipeline. A lost device (a GPU
   * process exit, a driver reset, device.destroy()) is never restored, and
   * the canvas gets no event for it. The loop kept running on the dead
   * device, the canvas froze on its last frame and every read of it came
   * back empty until a reload.
   * @param {object} pipeline - The pipeline just made current
   */
  _watchDeviceLoss(pipeline) {
    pipeline?.backend?.device?.lost?.then((info) => {
      if (this._isDisposed || this._pipeline !== pipeline) return;
      this._onBackendLost(`[Canvas] WebGPU device lost: ${info?.message || info?.reason || "unknown reason"}`);
    });
  }
  /**
   * @private Whether to rebuild the current program after a context loss.
   * Not when the context was lost while the running program drew its first
   * frame: it may be what stalled the GPU. The next compile() builds again.
   */
  _rebuildsAfterContextLoss() {
    if (!this._currentDsl) return false;
    if (this._contextLostBeforeSecondFrame) {
      console.warn("[Canvas] Not rebuilding the program: the WebGL context was lost while it drew its first frame, so it may have stalled the GPU");
      return false;
    }
    return true;
  }
  /**
   * @private When the browser does not restore the lost WebGL context in
   * time, or the WebGPU device is lost (no event restores one), rebuild the
   * current program on a fresh canvas (see _compileSource).
   */
  _scheduleContextRecovery() {
    this._clearContextRecovery();
    const canvas = this._canvas;
    const generation = this._lifecycleGeneration ?? 0;
    this._contextRecoveryTimer = setTimeout(() => {
      this._contextRecoveryTimer = null;
      this._queueCompile(async () => {
        if (this._isDisposed || !this._isLifecycleCurrent(generation) || !this._isContextLost || canvas !== this._canvas || !this._rebuildsAfterContextLoss()) return null;
        try {
          return await this._compile(this._currentDsl);
        } catch (err) {
          console.error(`[Canvas] Failed to rebuild pipeline after context loss: ${err.detail || err.message || JSON.stringify(err)}`);
          if (this._onError) {
            this._onError(err);
          }
          return null;
        }
      });
    }, CONTEXT_RESTORE_WAIT_MS);
  }
  /** @private */
  _clearContextRecovery() {
    if (this._contextRecoveryTimer !== null) {
      clearTimeout(this._contextRecoveryTimer);
      this._contextRecoveryTimer = null;
    }
  }
  /**
   * Remove WebGL context loss/restore event handlers.
   * @private
   */
  _removeContextLossHandlers() {
    if (!this._canvas) return;
    if (this._boundContextLost) {
      this._canvas.removeEventListener("webglcontextlost", this._boundContextLost);
    }
    if (this._boundContextRestored) {
      this._canvas.removeEventListener("webglcontextrestored", this._boundContextRestored);
    }
  }
  // =========================================================================
  // Public Getters
  // =========================================================================
  /** @returns {boolean} Whether the WebGL context is currently lost */
  get isContextLost() {
    return this._isContextLost;
  }
  /**
   * The backend the active pipeline runs ('glsl' for WebGL2, 'wgsl' for
   * WebGPU). A WebGPU request runs WebGL2 when WebGPU is unavailable. Before
   * the first compile, and after switchBackend() or a context restore
   * disposes the pipeline, it is preferredBackend.
   * @returns {string}
   */
  get backend() {
    const name = this._pipeline?.backend?.getName?.();
    if (name === "WebGPU") return "wgsl";
    if (name === "WebGL2") return "glsl";
    return this.preferredBackend;
  }
  /**
   * The backend that preferWebGPU or the last switchBackend() asked for
   * ('glsl' or 'wgsl'). The pipeline runs WebGL2 when WebGPU is unavailable,
   * so this can differ from the backend that renders.
   * @returns {string}
   */
  get preferredBackend() {
    return this._preferWebGPU ? "wgsl" : "glsl";
  }
  /**
   * Software rendering mode, resolved once at construction.
   * `report` is the detection verdict (`software`, `webgl2`, `renderer`,
   * `caveatProbe`, `reasons`); it is null when the mode is 'off'.
   * @returns {{mode: string, active: boolean, report: object|null}}
   */
  get softwareRendering() {
    const { mode = "off", active = false, report = null } = this._softwareRendering || {};
    return { mode, active, report };
  }
  /** @private True in software rendering mode; an instance built without the constructor is 'off'. */
  get _isSoftwareRendering() {
    return Boolean(this._softwareRendering?.active);
  }
  /** @returns {object|null} Current pipeline object */
  get pipeline() {
    return this._pipeline;
  }
  /**
   * Register an output sink on the active compiled pipeline.
   * The returned removal function is scoped to that concrete pipeline.
   * @param {{configure: Function, submit: Function, close: Function}} sink
   * @returns {() => void}
   */
  addSink(sink) {
    if (!this._pipeline) {
      throw new Error("CanvasRenderer has no active pipeline; compile before adding a sink");
    }
    if (typeof this._pipeline.addSink !== "function") {
      throw new Error("Active Noisemaker pipeline does not support output sinks");
    }
    return this._pipeline.addSink(sink);
  }
  /**
   * Create an asynchronous frame-export queue for the active backend.
   * Returns null when the concrete backend does not support frame export.
   * @param {object} [options]
   * @returns {object|null}
   */
  createFrameExportQueue(options = {}) {
    if (!this._pipeline) {
      throw new Error("CanvasRenderer has no active pipeline; compile before creating a frame export queue");
    }
    const backend = this._pipeline.backend;
    if (typeof backend?.createFrameExportQueue !== "function") {
      return null;
    }
    return backend.createFrameExportQueue(options);
  }
  /** @returns {number} Total frames rendered */
  get frameCount() {
    return this._frameCount;
  }
  /** @returns {number} Loop frames skipped because an output sink deferred rendering */
  get deferredFrameCount() {
    return this._deferredFrameCount;
  }
  /** @returns {number} Current measured FPS */
  get currentFPS() {
    return this._currentFPS;
  }
  /** @returns {boolean} Whether render loop is running */
  get isRunning() {
    return this._isRunning;
  }
  /** @returns {number} Loop duration in seconds */
  get loopDuration() {
    return this._loopDuration;
  }
  /** @returns {number} Last frame render time in ms */
  get lastRenderTime() {
    return this._lastRenderTime;
  }
  /** @returns {number} Number of render passes in last frame */
  get lastPassCount() {
    return this._lastPassCount;
  }
  /**
   * Get frame time statistics for jitter measurement
   * @returns {{mean: number, std: number, min: number, max: number, count: number}}
   */
  getFrameTimeStats() {
    if (this._frameTimeCount === 0) {
      return { mean: 0, std: 0, min: 0, max: 0, count: 0 };
    }
    const count = this._frameTimeCount;
    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < count; i++) {
      const t = this._frameTimeBuffer[i];
      sum += t;
      if (t < min) min = t;
      if (t > max) max = t;
    }
    const mean = sum / count;
    let sumSq = 0;
    for (let i = 0; i < count; i++) {
      const diff = this._frameTimeBuffer[i] - mean;
      sumSq += diff * diff;
    }
    const std = Math.sqrt(sumSq / count);
    return { mean, std, min, max, count };
  }
  /**
   * Reset frame time tracking buffer
   */
  resetFrameTimeStats() {
    this._frameTimeIndex = 0;
    this._frameTimeCount = 0;
    this._lastRenderTime = 0;
  }
  /** @returns {string} Current DSL source */
  get currentDsl() {
    return this._currentDsl;
  }
  /** @returns {object|null} Current effect object */
  get currentEffect() {
    return this._currentEffect;
  }
  /** @returns {object} Shader manifest */
  get manifest() {
    return this._manifest;
  }
  /** @returns {Map} Loaded effects cache */
  get loadedEffects() {
    return this._loadedEffects;
  }
  /** @returns {object} Enum registry */
  get enums() {
    return this._enums;
  }
  /** @returns {HTMLCanvasElement} Canvas element */
  get canvas() {
    return this._canvas;
  }
  /** @returns {boolean} Whether using bundle mode */
  get useBundles() {
    return this._useBundles;
  }
  /** @returns {string} Bundle path */
  get bundlePath() {
    return this._bundlePath;
  }
  /**
   * Get the last normalized time value rendered by the pipeline.
   * @returns {number} Normalized time (0-1)
   */
  get lastTime() {
    return this._pipeline?.lastTime || 0;
  }
  /**
   * Get device capabilities from the current pipeline.
   * Returns default capabilities if no pipeline is active.
   * @returns {{isMobile: boolean, floatBlend: boolean, floatLinear: boolean, colorBufferFloat: boolean, maxDrawBuffers: number, maxTextureSize: number, maxColorBytesPerSample: number, maxStateSize: number}}
   */
  get capabilities() {
    return this._pipeline?.getCapabilities() || {
      isMobile: false,
      floatBlend: true,
      floatLinear: true,
      colorBufferFloat: true,
      maxDrawBuffers: 8,
      maxTextureSize: 4096,
      maxColorBytesPerSample: 64,
      maxStateSize: 2048
    };
  }
  // =========================================================================
  // Public Setters
  // =========================================================================
  /** @param {object|null} effect - Set current effect */
  set currentEffect(effect) {
    this._currentEffect = effect;
  }
  /** @param {string} dsl - Set current DSL */
  set currentDsl(dsl) {
    this._currentDsl = dsl;
  }
  // =========================================================================
  // Configuration
  // =========================================================================
  /**
   * Set loop duration
   * @param {number} duration - Duration in seconds
   */
  setLoopDuration(duration) {
    this._loopDuration = duration;
    this._loopStartTime = performance.now();
  }
  /**
   * Set a uniform value across all passes
   * @param {string} name - Uniform name
   * @param {*} value - Uniform value
   */
  setUniform(name, value) {
    if (this._pipeline && this._pipeline.setUniform) {
      this._pipeline.setUniform(name, value);
    }
  }
  /**
   * Set tile region for tiled large-resolution rendering.
   * @param {{offset: number[], fullResolution: number[]}} region
   */
  setTileRegion(region) {
    if (this._pipeline) this._pipeline.setTileRegion(region);
  }
  /**
   * Clear tile region, returning to normal rendering.
   */
  clearTileRegion() {
    if (this._pipeline) this._pipeline.clearTileRegion();
  }
  /**
   * Render the active effect into 6 cubemap faces. See Pipeline.renderCubemap.
   * The returned array is reused on each call — copy the faces if retaining.
   * @returns {Promise<Array<{width,height,data}>>} reused buffer — copy if retaining
   */
  renderCubemap(config) {
    if (this._pipeline) return this._pipeline.renderCubemap(config);
    return Promise.resolve([]);
  }
  /**
   * Resize the renderer
   * @param {number} width - New width
   * @param {number} height - New height
   */
  resize(width, height) {
    this._width = width;
    this._height = height;
    if (this._pipeline && this._pipeline.resize) {
      this._pipeline.resize(width, height);
    }
  }
  /**
   * Set the MIDI state for midi() function resolution.
   * Creates a new MidiState if not provided.
   * @param {MidiState} [midiState] - MidiState instance (creates new if not provided)
   * @returns {MidiState} The MIDI state instance
   */
  setMidiState(midiState) {
    this._midiState = midiState || new MidiState();
    if (this._pipeline) {
      this._pipeline.setMidiState(this._midiState);
    }
    return this._midiState;
  }
  /**
   * Get the current MIDI state
   * @returns {MidiState|null}
   */
  get midiState() {
    return this._midiState;
  }
  /**
   * Set the audio state for audio() function resolution.
   * Creates a new AudioState if not provided.
   * @param {AudioState} [audioState] - AudioState instance (creates new if not provided)
   * @returns {AudioState} The audio state instance
   */
  setAudioState(audioState) {
    this._audioState = audioState || new AudioState();
    if (this._pipeline) {
      this._pipeline.setAudioState(this._audioState);
    }
    return this._audioState;
  }
  /**
   * Get the current audio state
   * @returns {AudioState|null}
   */
  get audioState() {
    return this._audioState;
  }
  // =========================================================================
  // Render Loop
  // =========================================================================
  /**
   * Start the animation loop. In software rendering mode, render the
   * current frame once instead; stepFrame() advances from there.
   */
  start() {
    if (this._isSoftwareRendering) {
      this._renderSingleFrame(this.lastTime);
      return;
    }
    if (this._isRunning) return;
    this._isRunning = true;
    this._lastFrameTime = performance.now();
    this._animationFrameId = requestAnimationFrame(this._boundRenderLoop);
  }
  /**
   * Stop the animation loop
   */
  stop() {
    this._isRunning = false;
    if (this._animationFrameId !== null) {
      cancelAnimationFrame(this._animationFrameId);
      this._animationFrameId = null;
    }
  }
  /**
   * Sync the pipeline's internal time reference.
   * Call this when pausing to ensure subsequent paused renders have deltaTime = 0.
   * @param {number} normalizedTime - The normalized time value (0-1) to sync to
   */
  syncTime(normalizedTime) {
    if (this._pipeline) {
      this._pipeline.syncTime(normalizedTime);
    }
  }
  /**
   * Render a single frame at a specific time
   * @param {number} normalizedTime - Time value 0-1
   */
  render(normalizedTime) {
    if (this._pipeline && !this._isContextLost) {
      try {
        this._pipeline.render(normalizedTime);
        this._lastPassCount = this._pipeline.lastPassCount;
        this._frameCount++;
      } catch (err) {
        console.error("Render error:", err);
        if (this._onError) {
          this._onError(err);
        }
      }
    }
  }
  /**
   * Render the next frame while the animation loop is stopped: advance one
   * 60 fps frame of the loop (1 / (60 * loopDuration), wrapping at 1) and
   * render once, so simulations take exactly one step.
   * @param {number} [fromTime=this.lastTime] - Normalized time to step from
   * @returns {number|null} The rendered normalized time, or null when nothing rendered
   */
  stepFrame(fromTime = this.lastTime) {
    if (this._isRunning) {
      console.warn("[CanvasRenderer] stepFrame() renders only while the animation loop is stopped.");
      return null;
    }
    if (!this._pipeline || this._isContextLost) return null;
    const time = (fromTime + 1 / (60 * this._loopDuration)) % 1;
    this._renderSingleFrame(time);
    return time;
  }
  /** @private Render one frame outside the animation loop and report it like the loop does. */
  _renderSingleFrame(time) {
    const before = this._frameCount;
    this.render(time);
    if (this._frameCount !== before && this._onFrame) {
      this._onFrame(this._frameCount);
    }
  }
  /** @private Main render loop */
  _renderLoop(time) {
    if (!this._isRunning) return;
    this._animationFrameId = requestAnimationFrame(this._boundRenderLoop);
    if (this._pipeline && this._pipeline.shouldDeferRender?.()) {
      this._deferredFrameCount++;
    } else if (this._pipeline) {
      try {
        const renderStart = performance.now();
        const elapsedSeconds = (time - this._loopStartTime) / 1e3;
        const normalizedTime = elapsedSeconds % this._loopDuration / this._loopDuration;
        this._pipeline.render(normalizedTime);
        const renderEnd = performance.now();
        const frameTime = renderEnd - renderStart;
        this._frameTimeBuffer[this._frameTimeIndex] = frameTime;
        this._frameTimeIndex = (this._frameTimeIndex + 1) % this._frameTimeBufferSize;
        if (this._frameTimeCount < this._frameTimeBufferSize) {
          this._frameTimeCount++;
        }
        this._lastRenderTime = frameTime;
        this._lastPassCount = this._pipeline.lastPassCount;
        this._frameCount++;
        if (this._onFrame) {
          this._onFrame(this._frameCount);
        }
      } catch (err) {
        console.error("Render loop error:", err);
        if (this._onError) {
          this._onError(err);
        }
      }
    }
    this._fpsFrameCount++;
    const fpsElapsed = time - this._fpsLastUpdateTime;
    if (fpsElapsed >= 1e3) {
      this._currentFPS = Math.round(this._fpsFrameCount * 1e3 / fpsElapsed);
      this._fpsFrameCount = 0;
      this._fpsLastUpdateTime = time;
      if (this._onFPS) {
        this._onFPS(this._currentFPS);
      }
    }
    this._lastFrameTime = time;
  }
  // =========================================================================
  // Pipeline Lifecycle
  // =========================================================================
  /** @private Invalidate pending lifecycle work and record unsafe backend generations. */
  _advanceLifecycle({ backendLost = false } = {}) {
    this._lifecycleGeneration = (this._lifecycleGeneration ?? 0) + 1;
    if (backendLost) {
      this._lastBackendInvalidationGeneration = this._lifecycleGeneration;
    }
    return this._lifecycleGeneration;
  }
  /** @private */
  _isLifecycleCurrent(generation) {
    return (this._lifecycleGeneration ?? 0) === generation;
  }
  /** @private Dispose a runtime result that completed after its lifecycle was invalidated. */
  _disposeStalePipeline(pipeline, generation) {
    if (!pipeline || pipeline === this._pipeline) return;
    const backendLost = (this._lastBackendInvalidationGeneration ?? -1) > generation;
    try {
      pipeline.dispose?.(backendLost ? { backendLost: true } : {});
    } catch (err) {
      console.warn("Failed to dispose stale pipeline", err);
    }
  }
  /**
   * Reset the canvas element (for backend switching)
   */
  resetCanvas() {
    if (this._canvasContainer) {
      this._replaceCanvas(this._canvasContainer);
    }
  }
  /**
   * @private Put a fresh copy of the canvas in its place inside `parent`,
   * or, for a canvas outside the document (`parent` null), in its place as
   * the renderer's canvas. A canvas keeps the context type that it got
   * first, and a context the browser does not restore stays lost, so both
   * need a new canvas element.
   * @param {Node|null} parent - The canvas's parent node
   */
  _replaceCanvas(parent) {
    if (!this._canvas) {
      return;
    }
    this._removeContextLossHandlers();
    const newCanvas = this._canvas.cloneNode(false);
    newCanvas.id = this._canvas.id;
    newCanvas.width = this._canvas.width;
    newCanvas.height = this._canvas.height;
    if (parent) {
      parent.replaceChild(newCanvas, this._canvas);
    }
    this._canvas = newCanvas;
    this._setupCanvasObserver();
    this._isContextLost = false;
    this._setupContextLossHandlers();
  }
  /**
   * Dispose of the current pipeline
   * @param {object} [options] - Disposal options
   * @param {boolean} [options.loseContext=false] - Force context loss
   * @param {boolean} [options.resetCanvas=false] - Reset canvas element
   */
  async dispose(options = {}) {
    const { loseContext = false, resetCanvas = false } = options;
    this._isDisposed = true;
    this._clearContextRecovery();
    this._advanceLifecycle({ backendLost: loseContext || resetCanvas });
    if (!this._pipeline) {
      if (resetCanvas) {
        this.resetCanvas();
      }
      return;
    }
    const oldPipeline = this._pipeline;
    this._pipeline = null;
    this._uniformBindings = /* @__PURE__ */ new Map();
    try {
      oldPipeline.dispose({ loseContext });
    } catch (err) {
      console.warn("Failed to dispose pipeline", err);
    }
    if (resetCanvas) {
      this.resetCanvas();
    }
  }
  /** @private Create a fresh runtime pipeline. */
  _createRuntime(dsl, options) {
    return createRuntime(dsl, options);
  }
  /**
   * Compile DSL and create pipeline
   * @param {string} dsl - DSL source code
   * @param {object} [options] - Compilation options
   * @param {object} [options.shaderOverrides] - Per-step shader overrides
   * @returns {Promise<object>} The created pipeline
   */
  async compile(dsl, options = {}) {
    const generation = this._lifecycleGeneration ?? 0;
    return this._queueCompile(async () => {
      if (!this._isLifecycleCurrent(generation)) return null;
      const wasDisposed = this._isDisposed;
      this._isDisposed = false;
      try {
        return await this._compile(dsl, options);
      } catch (error) {
        if (wasDisposed && this._isLifecycleCurrent(generation) && !this._pipeline) {
          this._isDisposed = true;
          this._clearContextRecovery();
        }
        throw error;
      }
    });
  }
  /**
   * @private Run `run` once earlier compile requests for this canvas settle.
   * @param {function(): Promise<object|null>} run
   */
  _queueCompile(run) {
    const pending = this._compileQueue ? this._compileQueue.then(run, run) : run();
    this._compileQueue = pending;
    const clear = () => {
      if (this._compileQueue === pending) this._compileQueue = null;
    };
    pending.then(clear, clear);
    return pending;
  }
  /**
   * @private Compile after earlier requests for this canvas have settled.
   * A rejected compile keeps the previous pipeline, so `currentDsl` returns
   * to the source of that pipeline. A context restore then rebuilds the
   * program that was rendering, not the rejected one.
   */
  async _compile(dsl, options = {}) {
    const previousDsl = this._currentDsl;
    this._currentDsl = dsl;
    try {
      return await this._compileSource(dsl, options);
    } catch (err) {
      if (this._currentDsl === dsl) this._currentDsl = previousDsl;
      throw err;
    }
  }
  /** @private Build the pipeline for `dsl`, or recompile the active one. */
  async _compileSource(dsl, options = {}) {
    const shaderOverrides = options.shaderOverrides;
    const lifecycleGeneration = this._lifecycleGeneration ?? 0;
    const recovering = this._isContextLost;
    if (recovering && !await this._replaceLostContext(lifecycleGeneration)) {
      return null;
    }
    if (!this._pipeline) {
      let initialPipeline;
      try {
        initialPipeline = await this._createRuntime(dsl, {
          canvas: this._canvas,
          width: this._width,
          height: this._height,
          preferWebGPU: this._preferWebGPU,
          shaderOverrides
        });
      } catch (err) {
        if (!this._isLifecycleCurrent(lifecycleGeneration)) return null;
        throw err;
      }
      if (!this._isLifecycleCurrent(lifecycleGeneration) || this._pipeline) {
        this._disposeStalePipeline(initialPipeline, lifecycleGeneration);
        return null;
      }
      this._pipeline = initialPipeline;
      this._watchDeviceLoss(initialPipeline);
      if (this._midiState) {
        this._pipeline.setMidiState(this._midiState);
      }
      if (this._audioState) {
        this._pipeline.setAudioState(this._audioState);
      }
    } else {
      const compilationPipeline = this._pipeline;
      compilationPipeline.isCompiling = true;
      try {
        const newGraph = compileGraphFor(compilationPipeline, dsl, { shaderOverrides });
        const backend = compilationPipeline.backend;
        const backendPrograms = backend?.programs;
        const acceptedPrograms = backendPrograms instanceof Map ? new Map(backendPrograms) : null;
        const retainedPrograms = acceptedPrograms && backend ? new Set(acceptedPrograms.values()) : null;
        const releaseReplacedAccepted = () => {
          if (!acceptedPrograms || !backendPrograms) return;
          for (const [id, program] of acceptedPrograms) {
            if (backendPrograms.get(id) !== program) {
              backend.releaseProgram?.(program);
            }
          }
        };
        if (retainedPrograms) backend._retainedPrograms = retainedPrograms;
        let swapped = false;
        try {
          if (newGraph) {
            await compilationPipeline.compilePrograms(newGraph);
            if (!this._isLifecycleCurrent(lifecycleGeneration) || this._pipeline !== compilationPipeline) {
              releaseReplacedAccepted();
              return null;
            }
          }
          swapped = Boolean(newGraph) && swapGraph(compilationPipeline, newGraph);
          if (!swapped && newGraph) {
            if (acceptedPrograms) compilationPipeline.restorePrograms(acceptedPrograms);
          } else if (newGraph) {
            releaseReplacedAccepted();
          }
        } finally {
          if (retainedPrograms && backend._retainedPrograms === retainedPrograms) {
            backend._retainedPrograms = null;
          }
        }
        if (!newGraph || !swapped) {
          compilationPipeline.isCompiling = false;
          const previousPipeline = compilationPipeline;
          const replacementPipeline = await this._createRuntime(dsl, {
            canvas: this._canvas,
            width: this._width,
            height: this._height,
            preferWebGPU: this._preferWebGPU,
            shaderOverrides
          });
          if (!this._isLifecycleCurrent(lifecycleGeneration) || this._pipeline !== previousPipeline) {
            this._disposeStalePipeline(replacementPipeline, lifecycleGeneration);
            return null;
          }
          this._pipeline = replacementPipeline;
          this._watchDeviceLoss(replacementPipeline);
          try {
            previousPipeline?.dispose?.();
          } catch (err) {
            console.warn("Failed to dispose previous pipeline", err);
          }
        }
      } catch (err) {
        compilationPipeline.isCompiling = false;
        if (!this._isLifecycleCurrent(lifecycleGeneration)) return null;
        throw err;
      }
    }
    const compiledPipeline = this._pipeline;
    if (!this._isLifecycleCurrent(lifecycleGeneration) || !compiledPipeline) return null;
    this._frameCount = 0;
    this._uniformBindings = /* @__PURE__ */ new Map();
    await this._reuploadCachedMeshes();
    if (!this._isLifecycleCurrent(lifecycleGeneration) || this._pipeline !== compiledPipeline) {
      return null;
    }
    if (this._wasRunningBeforeContextLoss && !this._isRunning && !this._isContextLost) {
      this._wasRunningBeforeContextLoss = false;
      this.start();
    }
    if (recovering) {
      console.log("[Canvas] Pipeline rebuilt on a fresh canvas after an unrestored context loss");
      if (this._onContextRestored) {
        this._onContextRestored();
      }
    }
    return compiledPipeline;
  }
  /**
   * @private Move to a fresh canvas in place of one whose lost WebGL context
   * the browser has not restored, as switchBackend() does, and wait while the
   * browser refuses the page new WebGL contexts.
   * @param {number} generation - Lifecycle generation of the compile
   * @returns {Promise<boolean>} false when the lifecycle moved on meanwhile
   */
  async _replaceLostContext(generation) {
    this._clearContextRecovery();
    const deadPipeline = this._pipeline;
    this._pipeline = null;
    this._uniformBindings = /* @__PURE__ */ new Map();
    try {
      deadPipeline?.dispose?.({ backendLost: true });
    } catch (err) {
      console.warn("Failed to dispose context-lost pipeline", err);
    }
    this._replaceCanvas(this._canvasContainer || this._canvas.parentNode);
    if (this._preferWebGPU && await WebGPUBackend.isAvailable()) {
      return this._isLifecycleCurrent(generation);
    }
    const deadline = performance.now() + CONTEXT_RECOVERY_LIMIT_MS;
    while (!this._canvas.getContext("webgl2", { preserveDrawingBuffer: true })) {
      if (performance.now() >= deadline) {
        this._isContextLost = true;
        throw new Error("The browser did not allow a new WebGL2 context after the context was lost");
      }
      await new Promise((resolve) => setTimeout(resolve, CONTEXT_RETRY_MS));
      if (!this._isLifecycleCurrent(generation)) return false;
    }
    return this._isLifecycleCurrent(generation);
  }
  /**
   * Re-upload cached mesh data to the current backend.
   * Called after backend switch or pipeline recreation.
   * @private
   */
  async _reuploadCachedMeshes() {
    if (!this._pipeline?.backend || this._meshCache.size === 0) {
      return;
    }
    for (const [meshId, cached] of this._meshCache) {
      try {
        this._pipeline.backend.uploadMeshData(
          meshId,
          cached.positionData,
          cached.normalData,
          cached.uvData,
          cached.width,
          cached.height,
          cached.vertexCount
        );
      } catch (err) {
        console.warn(`[Canvas] Failed to re-upload mesh ${meshId}:`, err);
      }
    }
  }
  /**
   * Switch rendering backend. Call compile() again to render on the new
   * backend. The new backend presents on a fresh canvas element in the old
   * canvas's place, so read `renderer.canvas` after the switch.
   * @param {string} backend - 'glsl' or 'wgsl'
   */
  async switchBackend(backend) {
    const preferWebGPU = backend === "wgsl";
    if (preferWebGPU && this._isSoftwareRendering) {
      console.warn("[CanvasRenderer] Software rendering is active, so WebGPU is unavailable; staying on WebGL2.");
      return;
    }
    if (preferWebGPU === this._preferWebGPU) {
      return;
    }
    const previousBackend = this._preferWebGPU ? "wgsl" : "glsl";
    this._preferWebGPU = preferWebGPU;
    await this.dispose({
      loseContext: previousBackend === "glsl",
      resetCanvas: true
    });
    if (!this._canvasContainer && this._canvas?.parentNode) {
      this._replaceCanvas(this._canvas.parentNode);
    }
  }
  // =========================================================================
  // Lazy Effect Loading
  // =========================================================================
  /**
   * Load the shader manifest
   * @returns {Promise<object>} The loaded manifest. Rejects when the
   *   manifest cannot be fetched (the message names its URL and the HTTP
   *   status) or read as JSON.
   */
  async loadManifest() {
    const manifestUrl = `${this._basePath}/effects/manifest.json`;
    let manifestRes;
    try {
      manifestRes = await fetch(manifestUrl);
    } catch (err) {
      throw new Error(`Could not load shader manifest ${manifestUrl}: ${err.message}`, { cause: err });
    }
    if (!manifestRes.ok) {
      throw new Error(`Could not load shader manifest ${manifestUrl}: HTTP ${manifestRes.status}`);
    }
    try {
      this._manifest = await manifestRes.json();
    } catch (err) {
      throw new Error(`Could not read shader manifest ${manifestUrl}: ${err.message}`, { cause: err });
    }
    const starterNames = [];
    for (const [effectId, entry] of Object.entries(this._manifest)) {
      if (entry.starter) {
        const parts = effectId.split("/");
        if (parts.length === 2) {
          starterNames.push(parts[1]);
          starterNames.push(`${parts[0]}.${parts[1]}`);
        }
      }
    }
    registerStarterOps(starterNames);
    this._enums = await mergeIntoEnums(stdEnums);
    return this._manifest;
  }
  /**
   * Initialize standard enums (call after loadManifest or standalone)
   */
  async initEnums() {
    this._enums = await mergeIntoEnums(stdEnums);
  }
  /**
   * Get effect names from manifest for a namespace
   * @param {string} namespace - Effect namespace
   * @returns {string[]} Effect names
   */
  getEffectsFromManifest(namespace, { includeHidden = false } = {}) {
    const prefix = `${namespace}/`;
    return Object.keys(this._manifest).filter((key) => key.startsWith(prefix) && (includeHidden || !this._manifest[key].hidden)).map((key) => key.slice(prefix.length)).sort();
  }
  /**
   * Get effect description (localized when a locale is set, else from manifest).
   * @param {string} effectId - Effect ID (namespace/name)
   * @returns {string|null} Description or null if not found
   */
  getEffectDescription(effectId) {
    const entry = this._manifest?.[effectId];
    return this.localize(`${effectId}#desc`, entry?.description ?? null);
  }
  /**
   * Set the active locale for effect-facing strings (display names,
   * descriptions, parameter labels, enum option labels). Opt-in: until this is
   * called, all strings stay English and no catalog is fetched. Lazily fetches
   * `${basePath}/effects/strings.<locale>.json` (plus the English base) and
   * caches it. Pass a falsy value to return to the default (English) behavior.
   * @param {string|null} locale
   * @returns {Promise<string|null>} the active locale
   */
  async setLocale(locale) {
    this._locale = locale || null;
    if (!this._locale) return this._locale;
    if (!this._strings.en) this._strings.en = await this._fetchStrings("en");
    if (this._locale !== "en" && !this._strings[this._locale]) {
      this._strings[this._locale] = await this._fetchStrings(this._locale);
    }
    return this._locale;
  }
  /** @returns {string|null} the active effect-string locale */
  getLocale() {
    return this._locale;
  }
  /**
   * Resolve an effect-string id to the active locale, falling back to the
   * English base catalog, then to `fallback`. With no locale set (the default)
   * this returns `fallback` unchanged, so existing callers get today's English.
   * @param {string} id - e.g. "filter/adjust", "filter/adjust#desc", "filter/adjust.rotation"
   * @param {string|null} [fallback]
   * @returns {string|null}
   */
  localize(id, fallback = null) {
    if (this._locale) {
      const hit = this._strings[this._locale]?.[id];
      if (hit) return hit;
      const base = this._strings.en?.[id];
      if (base) return base;
    }
    return fallback;
  }
  /**
   * Fetch a string catalog for a locale; returns {} on any failure so a
   * missing locale file degrades gracefully to English fallbacks.
   * @param {string} locale
   * @returns {Promise<object>}
   */
  async _fetchStrings(locale) {
    try {
      const res = await fetch(`${this._basePath}/effects/strings.${locale}.json`);
      if (res.ok) return await res.json();
    } catch {
    }
    return {};
  }
  /**
   * Load effect definition
   * @param {string} namespace - Effect namespace
   * @param {string} effectName - Effect name
   * @returns {Promise<object>} Effect object
   */
  async loadEffectDefinition(namespace, effectName) {
    const effectId = `${namespace}/${effectName}`;
    const basePath = `${this._basePath}/effects/${namespace}/${effectName}`;
    try {
      const module = await import(`${basePath}/definition.js`);
      const exported = module.default;
      if (!exported) {
        throw new Error(`No default export in ${effectId}/definition.js`);
      }
      const instance = typeof exported === "function" ? new exported() : exported;
      return { namespace, name: effectName, instance };
    } catch (err) {
      console.error(`Failed to load definition for ${effectId}:`, err);
      throw err;
    }
  }
  /**
   * Load effect shaders
   * @param {object} effect - Effect object
   * @returns {Promise<void>}
   */
  async loadEffectShaders(effect) {
    const { namespace, name: effectName, instance } = effect;
    const effectId = `${namespace}/${effectName}`;
    const basePath = `${this._basePath}/effects/${namespace}/${effectName}`;
    const effectManifest = this._manifest[effectId];
    if (!instance.passes || !effectManifest) return;
    if (!instance.shaders) instance.shaders = {};
    const shaderPromises = [];
    for (const pass of instance.passes) {
      if (!pass.program) continue;
      const prog = pass.program;
      const shaderBucket = instance.shaders[prog] ?? (instance.shaders[prog] = {});
      const glslInfo = effectManifest.glsl?.[prog];
      if (glslInfo === "combined") {
        shaderPromises.push(
          fetch(`${basePath}/glsl/${prog}.glsl`).then((res) => res.ok ? res.text() : null).then((text) => {
            if (text) shaderBucket.glsl = text;
          })
        );
      } else if (glslInfo) {
        if (glslInfo.v) {
          shaderPromises.push(
            fetch(`${basePath}/glsl/${prog}.vert`).then((res) => res.ok ? res.text() : null).then((text) => {
              if (text) shaderBucket.vertex = text;
            })
          );
        }
        if (glslInfo.f) {
          shaderPromises.push(
            fetch(`${basePath}/glsl/${prog}.frag`).then((res) => res.ok ? res.text() : null).then((text) => {
              if (text) shaderBucket.fragment = text;
            })
          );
        }
      }
      if (effectManifest.wgsl?.[prog]) {
        shaderPromises.push(
          fetch(`${basePath}/wgsl/${prog}.wgsl`).then((res) => res.ok ? res.text() : null).then((text) => {
            if (text) shaderBucket.wgsl = text;
          })
        );
      }
    }
    await Promise.all(shaderPromises);
  }
  /**
   * Register a Portable definition whose shader sources have already been loaded.
   * Registries are shared within a JavaScript realm. Use a fresh realm when
   * verifying a replacement; duplicate names must not change accepted effects.
   * This checks registration inputs, not shader compilation or backend support.
   * @param {object} definition - Raw Portable JSON plus shaders[program].glsl/wgsl
   * @returns {Promise<object>} Cached user effect with an Effect instance
   */
  async registerPortableEffect(definition) {
    const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
    const fail = (message) => {
      throw new Error(`Portable effect: ${message}`);
    };
    if (!isRecord(definition)) fail("expected a definition object");
    const { namespace, passes, shaders, globals, starter } = definition;
    const func = definition.func ?? definition.name;
    if (typeof func !== "string" || !isValidIdentifier(func)) fail("func must be a DSL identifier");
    if (!parsesAsUserEffectCall(func)) fail(`reserved func ${func}`);
    const reserved = [...Object.getOwnPropertyNames(Object.prototype), "prototype"];
    if (reserved.includes(func)) fail(`reserved func ${func}`);
    const pending = [definition];
    const visited = /* @__PURE__ */ new Set();
    while (pending.length) {
      const value = pending.pop();
      if (!value || typeof value !== "object" || visited.has(value)) continue;
      visited.add(value);
      for (const [key, child] of Object.entries(value)) {
        if (reserved.includes(key)) fail(`reserved metadata key ${key}`);
        if (child && typeof child === "object") pending.push(child);
      }
    }
    if (namespace !== void 0 && namespace !== "user") fail("namespace must be user");
    if (starter !== void 0 && typeof starter !== "boolean") fail("starter must be boolean");
    if (!Array.isArray(passes) || passes.length === 0) fail("passes must be a nonempty array");
    if (!isRecord(shaders)) fail("loaded shaders are required");
    const hasSource = (source) => typeof source === "string" && source.trim().length > 0;
    for (const pass of passes) {
      if (!isRecord(pass) || typeof pass.program !== "string" || !pass.program) fail("each pass must name a program");
      for (const field of ["inputs", "outputs"]) {
        if (pass[field] !== void 0 && (!isRecord(pass[field]) || Object.values(pass[field]).some((value) => !hasSource(value)))) {
          fail(`pass ${field} must map names to nonempty texture references`);
        }
      }
      const source = shaders[pass.program];
      if (!isRecord(source) || ![source.glsl, source.wgsl].some(hasSource)) {
        fail(`missing shader source for ${pass.program}`);
      }
    }
    for (const language of ["glsl", "wgsl"]) {
      if (passes.some((pass) => hasSource(shaders[pass.program][language]))) {
        for (const pass of passes) {
          if (!hasSource(shaders[pass.program][language])) fail(`missing ${language} shader source for ${pass.program}`);
        }
      }
    }
    if (globals !== void 0 && (!isRecord(globals) || Object.values(globals).some((spec) => !isRecord(spec)))) {
      fail("globals must contain parameter objects");
    }
    for (const [key, spec] of Object.entries(globals || {})) {
      if (spec.choices !== void 0 && (!isRecord(spec.choices) || Object.values(spec.choices).some((value) => value !== null && (spec.type === "string" ? typeof value !== "string" : !Number.isFinite(value))))) {
        fail(`choices for ${key} must map names to ${spec.type === "string" ? "strings" : "numbers"} or null`);
      }
    }
    if (definition.paramAliases !== void 0) fail("paramAliases is no longer supported");
    for (const field of ["outputTex", "outputXyz", "outputVel", "outputRgba"]) {
      if (definition[field] !== void 0 && !hasSource(definition[field])) fail(`${field} must be a nonempty texture name`);
    }
    if (getEffect(`user.${func}`) || getEffect(`user/${func}`)) fail(`user.${func} is already registered`);
    const instance = new Effect({ ...definition, func, namespace: "user" });
    instance.shaders = shaders;
    const pipelineInputs = ["inputTex", "inputTex3d", "inputGeo", "inputXyz", "inputVel", "inputRgba", "src", "o0", "o1", "o2", "o3", "o4", "o5", "o6", "o7"];
    instance.starter = starter ?? !passes.some((pass) => Object.values(pass.inputs || {}).some((input) => pipelineInputs.includes(input)));
    const effect = { namespace: "user", name: func, instance };
    const previousBare = getEffect(func);
    let choices;
    try {
      choices = this.registerEffectWithRuntime(effect);
    } finally {
      if (previousBare === void 0) unregisterEffect(func);
      else registerEffect(func, previousBare);
    }
    this._enums = await mergeIntoEnums(choices);
    if (instance.starter) registerStarterOps([`user.${func}`]);
    this._loadedEffects.set(`user/${func}`, effect);
    return effect;
  }
  /**
   * Register effect with the runtime
   * @param {object} effect - Effect object
   * @returns {object|null} Choices to register as enums
   */
  registerEffectWithRuntime(effect) {
    const { namespace, name: effectName, instance } = effect;
    registerEffect(instance.func, instance);
    registerEffect(`${namespace}.${instance.func}`, instance);
    registerEffect(`${namespace}/${effectName}`, instance);
    registerEffect(`${namespace}.${effectName}`, instance);
    if (instance.func) {
      const choicesToRegister = {};
      const args = Object.entries(instance.globals || {}).map(([key, spec]) => {
        let enumPath = spec.enum || spec.enumPath;
        if (spec.choices && !enumPath) {
          enumPath = `${namespace}.${instance.func}.${key}`;
          if (!choicesToRegister[namespace]) {
            choicesToRegister[namespace] = {};
          }
          if (!choicesToRegister[namespace][instance.func]) {
            choicesToRegister[namespace][instance.func] = {};
          }
          choicesToRegister[namespace][instance.func][key] = {};
          for (const [name, val] of Object.entries(spec.choices)) {
            if (name.endsWith(":")) continue;
            choicesToRegister[namespace][instance.func][key][name] = { type: "Number", value: val };
            const sanitized = sanitizeEnumName(name);
            if (sanitized && sanitized !== name) {
              choicesToRegister[namespace][instance.func][key][sanitized] = { type: "Number", value: val };
            }
          }
        }
        return {
          name: key,
          type: spec.type === "vec4" ? "color" : spec.type,
          default: spec.default,
          enum: enumPath,
          enumPath,
          min: spec.min,
          max: spec.max,
          uniform: spec.uniform,
          choices: spec.choices
        };
      });
      const opSpec = {
        name: instance.func,
        args
      };
      registerOp(`${namespace}.${instance.func}`, opSpec);
      if (instance.paramAliases) {
        registerParamAliases(`${namespace}.${instance.func}`, instance.paramAliases);
      }
      if (instance.hidden && instance.deprecatedBy) {
        registerEffectAlias(`${namespace}.${instance.func}`, instance.deprecatedBy);
      }
      return choicesToRegister;
    }
    return null;
  }
  /**
   * Register a starter op for an effect
   * @param {object} effect - Effect object
   */
  registerStarterOpForEffect(effect) {
    if (!effect.instance || !isStarterEffect(effect)) return;
    const func = effect.instance.func || effect.name;
    const namespace = effect.namespace;
    const starterNames = [];
    if (func) {
      starterNames.push(func);
      if (namespace) {
        starterNames.push(`${namespace}.${func}`);
      }
    }
    if (starterNames.length > 0) {
      registerStarterOps(starterNames);
    }
  }
  /**
   * Load effect from a pre-built bundle (definition + shaders inlined)
   * @param {string} namespace - Effect namespace
   * @param {string} effectName - Effect name
   * @returns {Promise<object>} Effect object with shaders already attached
   */
  async loadEffectFromBundle(namespace, effectName) {
    const effectId = `${namespace}/${effectName}`;
    const bundleUrl = `${this._bundlePath}/${namespace}/${effectName}.js`;
    try {
      const module = await import(bundleUrl);
      const exported = module.default;
      if (!exported) {
        throw new Error(`No default export in bundle ${effectId}`);
      }
      let instance;
      if (typeof exported === "function") {
        instance = new exported();
        if (exported.shaders && !instance.shaders) {
          instance.shaders = exported.shaders;
        }
        if (exported.help && !instance.help) {
          instance.help = exported.help;
        }
      } else {
        instance = exported;
      }
      if (module.help && !instance.help) {
        instance.help = module.help;
      }
      return { namespace, name: effectName, instance };
    } catch (err) {
      console.error(`Failed to load bundle for ${effectId}:`, err);
      throw err;
    }
  }
  /**
   * Load a single effect on demand (with caching)
   * @param {string} effectId - Effect ID (namespace/name)
   * @param {object} [options] - Loading options
   * @param {function} [options.onProgress] - Progress callback
   * @returns {Promise<object>} Loaded effect
   */
  async loadEffect(effectId, options = {}) {
    if (this._loadedEffects.has(effectId)) {
      return this._loadedEffects.get(effectId);
    }
    if (this._effectLoadingPromises.has(effectId)) {
      return this._effectLoadingPromises.get(effectId);
    }
    const [namespace, effectName] = effectId.split("/");
    if (!namespace || !effectName) {
      throw new Error(`Invalid effect ID: ${effectId}`);
    }
    const onProgress = options.onProgress || null;
    const loadPromise = (async () => {
      try {
        let effect;
        if (this._useBundles) {
          if (onProgress) onProgress({ effectId, stage: "bundle", status: "loading" });
          effect = await this.loadEffectFromBundle(namespace, effectName);
          if (onProgress) onProgress({ effectId, stage: "bundle", status: "done" });
        } else {
          if (onProgress) onProgress({ effectId, stage: "definition", status: "loading" });
          effect = await this.loadEffectDefinition(namespace, effectName);
          if (onProgress) onProgress({ effectId, stage: "definition", status: "done" });
          if (onProgress) onProgress({ effectId, stage: "shaders", status: "loading" });
          await this.loadEffectShaders(effect);
          if (onProgress) onProgress({ effectId, stage: "shaders", status: "done" });
        }
        const choicesToRegister = this.registerEffectWithRuntime(effect);
        if (choicesToRegister && Object.keys(choicesToRegister).length > 0) {
          this._enums = await mergeIntoEnums(choicesToRegister);
        }
        this.registerStarterOpForEffect(effect);
        this._loadedEffects.set(effectId, effect);
        return effect;
      } catch (err) {
        if (onProgress) onProgress({ effectId, stage: "error", status: "error", error: err });
        throw err;
      } finally {
        this._effectLoadingPromises.delete(effectId);
      }
    })();
    this._effectLoadingPromises.set(effectId, loadPromise);
    return loadPromise;
  }
  /**
   * Load multiple effects in parallel
   * @param {string[]} effectIds - Array of effect IDs
   * @param {object} [options] - Loading options
   * @param {function} [options.onProgress] - Progress callback
   * @returns {Promise<object[]>} Loaded effects. A failed effect does not
   *   reject the promise: the array's `failed` property lists
   *   `{ effectId, error }` for each effect that could not load.
   */
  async loadEffects(effectIds, options = {}) {
    if (effectIds.length === 0) return Object.assign([], { failed: [] });
    const needsLoading = effectIds.filter((id) => !this._loadedEffects.has(id));
    if (needsLoading.length === 0) {
      return Object.assign(effectIds.map((id) => this._loadedEffects.get(id)), { failed: [] });
    }
    if (this._onLoadingStart) {
      this._onLoadingStart(needsLoading);
    }
    try {
      const loadPromises = needsLoading.map(
        (effectId) => this.loadEffect(effectId, options).then(() => null, (error) => {
          console.error(`Failed to load ${effectId}:`, error);
          return { effectId, error };
        })
      );
      const failed = (await Promise.all(loadPromises)).filter(Boolean);
      if (this._onLoadingEnd) {
        this._onLoadingEnd();
      }
      return Object.assign(effectIds.map((id) => this._loadedEffects.get(id)).filter(Boolean), { failed });
    } catch (err) {
      if (this._onLoadingEnd) {
        this._onLoadingEnd();
      }
      throw err;
    }
  }
  // =========================================================================
  // Bundle Loading
  // =========================================================================
  /**
   * Register effects from a pre-bundled namespace module.
   *
   * Use this as an alternative to lazy-loading when you've imported
   * a namespace bundle (e.g., noisemaker-shaders-filter.esm.js).
   *
   * @example
   * import filterBundle from './noisemaker-shaders-filter.esm.js';
   * await renderer.registerEffectsFromBundle(filterBundle);
   *
   * @param {object} bundle - Bundle module with { namespace, effects, registerAll }
   * @returns {number} Number of effects registered
   */
  registerEffectsFromBundle(bundle) {
    if (!bundle || !bundle.effects || !bundle.namespace) {
      console.warn("[registerEffectsFromBundle] Invalid bundle format");
      return 0;
    }
    const namespace = bundle.namespace;
    let count = 0;
    for (const [effectName, effectDef] of Object.entries(bundle.effects)) {
      const effectId = `${namespace}/${effectName}`;
      if (this._loadedEffects.has(effectId)) {
        continue;
      }
      const effect = {
        namespace,
        name: effectName,
        instance: effectDef
      };
      const choicesToRegister = this.registerEffectWithRuntime(effect);
      if (choicesToRegister && Object.keys(choicesToRegister).length > 0) {
        this._pendingEnumMerges = this._pendingEnumMerges || [];
        this._pendingEnumMerges.push(choicesToRegister);
      }
      this.registerStarterOpForEffect(effect);
      this._loadedEffects.set(effectId, effect);
      count++;
    }
    if (this._pendingEnumMerges && this._pendingEnumMerges.length > 0) {
      const merges = this._pendingEnumMerges;
      this._pendingEnumMerges = [];
      Promise.all(merges.map((m) => mergeIntoEnums(m))).then((results) => {
        for (const result of results) {
          if (result) this._enums = result;
        }
      });
    }
    return count;
  }
  /**
   * Register effects from multiple bundles.
   *
   * @example
   * import filterBundle from './noisemaker-shaders-filter.esm.js';
   * import synthBundle from './noisemaker-shaders-synth.esm.js';
   * renderer.registerEffectsFromBundles([filterBundle, synthBundle]);
   *
   * @param {object[]} bundles - Array of bundle modules
   * @returns {number} Total number of effects registered
   */
  registerEffectsFromBundles(bundles) {
    let total = 0;
    for (const bundle of bundles) {
      total += this.registerEffectsFromBundle(bundle);
    }
    return total;
  }
  /**
   * Check if an effect is available (loaded from bundle or lazy-loaded).
   * @param {string} effectId - Effect ID (namespace/name)
   * @returns {boolean}
   */
  hasEffect(effectId) {
    return this._loadedEffects.has(effectId);
  }
  /**
   * Get all loaded effect IDs.
   * @returns {string[]}
   */
  getLoadedEffectIds() {
    return Array.from(this._loadedEffects.keys());
  }
  /**
   * Get loaded effect IDs for a specific namespace.
   * @param {string} namespace - Namespace to filter by
   * @returns {string[]}
   */
  getLoadedEffectIdsByNamespace(namespace) {
    const prefix = `${namespace}/`;
    return Array.from(this._loadedEffects.keys()).filter((id) => id.startsWith(prefix));
  }
  // =========================================================================
  // External Texture Handling (for media input effects)
  // =========================================================================
  /**
   * Update a texture from an external source (video, image, canvas).
   * This is used for media input effects that need to display camera/video content.
   * @param {string} texId - Texture ID from effect's externalTexture property
   *   (per-step: 'imageTex_step_N'; list them with getMediaSteps())
   * @param {HTMLVideoElement|HTMLImageElement|HTMLCanvasElement|ImageBitmap} source - Media source
   * @param {object} [options] - Update options
   * @param {boolean} [options.flipY=true] - Whether to flip the Y axis
   * @param {CanvasRenderingContext2D} [options.context2d] - The source
   *   canvas's 2D context. A willReadFrequently context uploads its
   *   getImageData() bytes on WebGPU, as WebGL2 uploads them. Uploading
   *   never asks the source for a context: that would give a canvas with
   *   none yet a 2D context for good.
   * @returns {{ width: number, height: number }} Source dimensions
   */
  updateTextureFromSource(texId, source, options = {}) {
    if (!this._pipeline || !this._pipeline.backend) {
      console.warn("[updateTextureFromSource] Pipeline not ready");
      return { width: 0, height: 0 };
    }
    return this._pipeline.backend.updateTextureFromSource(texId, source, options);
  }
  /**
   * List the current program's media texture bindings.
   *
   * Each step that uses an external-texture effect (e.g. synth/media) binds
   * its own texture, named '<externalTexture>_step_N' where N is the step's
   * node index in the compiled program. Returns one entry per distinct
   * texture id, in program order.
   *
   * @returns {Array<{textureId: string, uniform: string, stepIndex: number, effect: string}>}
   */
  getMediaSteps() {
    return this._pipeline?.graph?.mediaSteps || [];
  }
  // =========================================================================
  // Mesh Loading (for meshLoader effect OBJ import)
  // =========================================================================
  /** @private Pack mesh data, cache it, and upload to backend */
  _packCacheAndUploadMesh(meshId, geometry) {
    const texWidth = 256;
    const texHeight = 256;
    const packed = geometry.toPackedTextures(texWidth, texHeight);
    this._meshCache.set(meshId, {
      positionData: packed.positionData,
      normalData: packed.normalData,
      uvData: packed.uvData,
      width: texWidth,
      height: texHeight,
      vertexCount: packed.vertexCount
    });
    return this._pipeline.backend.uploadMeshData(
      meshId,
      packed.positionData,
      packed.normalData,
      packed.uvData,
      texWidth,
      texHeight,
      packed.vertexCount
    );
  }
  /**
   * Load an OBJ mesh file from URL and upload to a mesh surface.
   * @param {string} url - URL to OBJ file
   * @param {string} [meshId='mesh0'] - Target mesh surface (mesh0-mesh7)
   * @returns {Promise<{success: boolean, vertexCount: number, error?: string}>}
   */
  async loadOBJFromURL(url, meshId = "mesh0") {
    if (!this._pipeline || !this._pipeline.backend) {
      console.warn("[loadOBJFromURL] Pipeline not ready");
      return { success: false, vertexCount: 0, error: "Pipeline not ready" };
    }
    try {
      const { loadOBJ: loadOBJ2 } = await Promise.resolve().then(() => (init_obj_parser(), obj_parser_exports));
      const geometry = await loadOBJ2(url);
      const result = this._packCacheAndUploadMesh(meshId, geometry);
      return { success: true, vertexCount: result.vertexCount };
    } catch (err) {
      console.error("[Canvas] Failed to load OBJ:", err);
      return { success: false, vertexCount: 0, error: err.message };
    }
  }
  /**
   * Load OBJ mesh directly from string content.
   * @param {string} objText - Raw OBJ file content
   * @param {string} [meshId='mesh0'] - Target mesh surface (mesh0-mesh7)
   * @returns {Promise<{success: boolean, vertexCount: number, error?: string}>}
   */
  async loadOBJFromString(objText, meshId = "mesh0") {
    if (!this._pipeline || !this._pipeline.backend) {
      console.warn("[loadOBJFromString] Pipeline not ready");
      return { success: false, vertexCount: 0, error: "Pipeline not ready" };
    }
    try {
      const { parseOBJ: parseOBJ2 } = await Promise.resolve().then(() => (init_obj_parser(), obj_parser_exports));
      const geometry = parseOBJ2(objText);
      const result = this._packCacheAndUploadMesh(meshId, geometry);
      return { success: true, vertexCount: result.vertexCount };
    } catch (err) {
      console.error("[Canvas] Failed to parse OBJ:", err);
      return { success: false, vertexCount: 0, error: err.message };
    }
  }
  // =========================================================================
  // Uniform/Parameter Handling
  // =========================================================================
  /**
   * Resolve an enum value from a path
   * @param {string} path - Enum path (e.g., "color.mono")
   * @returns {*} Resolved value or null
   */
  resolveEnumValue(path) {
    if (path === void 0 || path === null) return null;
    if (typeof path === "number" || typeof path === "boolean") return path;
    if (typeof path !== "string") return null;
    const segments = path.split(".").filter(Boolean);
    let node = this._enums;
    for (const segment of segments) {
      if (!node || node[segment] === void 0) {
        return null;
      }
      node = node[segment];
    }
    if (typeof node === "number" || typeof node === "boolean") {
      return node;
    }
    if (node && typeof node === "object" && node.value !== void 0) {
      return node.value;
    }
    return null;
  }
  /**
   * Convert a parameter value for use as a uniform
   * @param {*} value - Parameter value
   * @param {object} spec - Parameter spec
   * @returns {*} Converted value
   */
  convertParameterForUniform(value, spec) {
    if (!spec) {
      return value;
    }
    if ((spec.enum || spec.enumPath || spec.type === "member") && typeof value === "string") {
      let enumValue = this.resolveEnumValue(value);
      if ((enumValue === null || enumValue === void 0) && (spec.enum || spec.enumPath)) {
        const base = spec.enum || spec.enumPath;
        enumValue = this.resolveEnumValue(`${base}.${value}`);
      }
      if (enumValue !== null && enumValue !== void 0) {
        return enumValue;
      }
    }
    switch (spec.type) {
      case "boolean":
      case "button":
        return !!value;
      case "int":
        if (typeof value === "boolean") {
          return value ? 1 : 0;
        }
        return typeof value === "number" ? Math.round(value) : parseInt(value, 10);
      case "float":
        return typeof value === "number" ? value : parseFloat(value);
      case "color":
        if (Array.isArray(value)) {
          const result = value.slice(0, 3).map(
            (component) => typeof component === "number" ? component : parseFloat(component)
          );
          while (result.length < 3) result.push(0);
          return result;
        }
        if (typeof value === "string" && value.startsWith("#")) {
          const hex = value.slice(1);
          return [
            parseInt(hex.slice(0, 2), 16) / 255,
            parseInt(hex.slice(2, 4), 16) / 255,
            parseInt(hex.slice(4, 6), 16) / 255
          ];
        }
        break;
      case "vec3":
      case "vec4":
        if (Array.isArray(value)) {
          return value.map((component) => typeof component === "number" ? component : parseFloat(component));
        }
        break;
      default:
        break;
    }
    return value;
  }
  /**
   * Whether a graph pass belongs to `effect` (same func, and same namespace
   * when both are known).
   * @private
   */
  _isEffectPass(pass, effect) {
    if (!pass) return false;
    const passFunc = pass.effectFunc || pass.effectKey || null;
    if (!passFunc || passFunc !== effect.instance.func) return false;
    const targetNamespace = effect.instance.namespace || effect.namespace || null;
    const passNamespace = pass.effectNamespace || null;
    return !(targetNamespace && passNamespace && passNamespace !== targetNamespace);
  }
  /**
   * Build uniform bindings for the current effect
   * @param {object} effect - Effect object
   */
  buildUniformBindings(effect) {
    this._uniformBindings = /* @__PURE__ */ new Map();
    if (!this._pipeline || !this._pipeline.graph || !Array.isArray(this._pipeline.graph.passes)) {
      return;
    }
    if (!effect || !effect.instance || !effect.instance.globals) {
      return;
    }
    const bridges = /* @__PURE__ */ new Map();
    if (effect.instance.passes) {
      for (const passDef of effect.instance.passes) {
        if (!passDef.uniforms) continue;
        for (const [shaderName, paramRef] of Object.entries(passDef.uniforms)) {
          if (shaderName === paramRef) continue;
          if (!bridges.has(paramRef)) bridges.set(paramRef, /* @__PURE__ */ new Set());
          bridges.get(paramRef).add(shaderName);
        }
      }
    }
    this._pipeline.graph.passes.forEach((pass, index) => {
      if (!this._isEffectPass(pass, effect)) return;
      for (const [paramName, spec] of Object.entries(effect.instance.globals)) {
        if (spec.type === "surface") continue;
        if (!pass.uniforms) continue;
        const uniformName = spec.uniform || paramName;
        if (uniformName in pass.uniforms) {
          if (!this._uniformBindings.has(paramName)) {
            this._uniformBindings.set(paramName, []);
          }
          this._uniformBindings.get(paramName).push({
            passIndex: index,
            uniformName
          });
          continue;
        }
        const paramBridges = bridges.get(paramName);
        if (paramBridges) {
          for (const shaderName of paramBridges) {
            if (shaderName in pass.uniforms) {
              if (!this._uniformBindings.has(paramName)) {
                this._uniformBindings.set(paramName, []);
              }
              this._uniformBindings.get(paramName).push({
                passIndex: index,
                uniformName: shaderName
              });
            }
          }
        }
      }
    });
  }
  /**
   * Apply parameter values to the pipeline
   * @param {object} effect - Current effect
   * @param {object} parameterValues - Parameter values to apply
   */
  applyParameterValues(effect, parameterValues) {
    if (!this._pipeline || !effect || !effect.instance) {
      return;
    }
    if (!this._uniformBindings.size) {
      this.buildUniformBindings(effect);
    }
    const globals = effect.instance.globals || {};
    let scopedParamChanged = false;
    for (const [paramName, spec] of Object.entries(globals)) {
      if (spec.type === "surface") {
        continue;
      }
      const bindings = this._uniformBindings.get(paramName);
      if (!bindings || bindings.length === 0) {
        continue;
      }
      const currentValue = parameterValues[paramName];
      if (currentValue === void 0) {
        continue;
      }
      if (isAutomationControlled(currentValue)) continue;
      const converted = this.convertParameterForUniform(currentValue, spec);
      for (const pass of this._pipeline.graph.passes) {
        if (!this._isEffectPass(pass, effect)) continue;
        writeUniformAliases(pass, paramName, spec.uniform || paramName, converted);
      }
      for (const binding of bindings) {
        const pass = this._pipeline.graph.passes[binding.passIndex];
        if (!pass || !pass.uniforms) {
          continue;
        }
        if (binding.uniformName === "volumeSize" && pass.inheritsVolumeSize) continue;
        pass.uniforms[binding.uniformName] = Array.isArray(converted) ? converted.slice() : converted;
        if (pass.scopedParams && pass.scopedParams[binding.uniformName]) {
          const scopedName = pass.scopedParams[binding.uniformName];
          pass.uniforms[scopedName] = pass.uniforms[binding.uniformName];
          scopedParamChanged = true;
          this._pipeline.broadcastChainScopedParam(pass, binding.uniformName, scopedName);
        }
      }
    }
    if (scopedParamChanged && this._pipeline.recreateTextures) {
      this._pipeline.recreateTextures(this._pipeline.collectDefaultUniforms());
    }
  }
  /**
   * Apply per-step parameter values to the pipeline.
   * This allows different instances of the same effect to have different uniform values.
   * Recreates simulation textures if a chain-scoped param (e.g. zoom) changed.
   * @param {object} stepParameterValues - Map of step_N -> {paramName: value}
   */
  applyStepParameterValues(stepParameterValues) {
    if (!this._pipeline || !this._pipeline.graph || !Array.isArray(this._pipeline.graph.passes)) {
      return;
    }
    let scopedParamChanged = false;
    for (const pass of this._pipeline.graph.passes) {
      if (!pass || pass.stepIndex === void 0) continue;
      const stepKey = `step_${pass.stepIndex}`;
      const stepParams = stepParameterValues[stepKey];
      if (!stepParams) continue;
      const effectKey = pass.effectKey;
      const effectDef = effectKey ? getEffect(effectKey) : null;
      if (!effectDef || !effectDef.globals) continue;
      const colorModeControlledUniforms = /* @__PURE__ */ new Set();
      for (const globalSpec of Object.values(effectDef.globals)) {
        if (globalSpec.colorModeUniform) {
          colorModeControlledUniforms.add(globalSpec.colorModeUniform);
        }
      }
      let paletteExpansion = null;
      for (const [paramName, value] of Object.entries(stepParams)) {
        if (paramName === "_skip") continue;
        if (isAutomationControlled(value)) continue;
        const spec = effectDef.globals[paramName];
        if (!spec || spec.type === "surface") continue;
        const uniformName = spec.uniform || paramName;
        if (colorModeControlledUniforms.has(uniformName)) continue;
        if (!pass.uniforms) continue;
        if (!(uniformName in pass.uniforms)) {
          writeUniformAliases(pass, paramName, uniformName, this.convertParameterForUniform(value, spec));
          continue;
        }
        if (uniformName === "volumeSize" && pass.inheritsVolumeSize) continue;
        const converted = this.convertParameterForUniform(value, spec);
        pass.uniforms[uniformName] = Array.isArray(converted) ? converted.slice() : converted;
        writeUniformAliases(pass, paramName, uniformName, converted);
        if (pass.scopedParams && pass.scopedParams[uniformName]) {
          const scopedName = pass.scopedParams[uniformName];
          pass.uniforms[scopedName] = pass.uniforms[uniformName];
          scopedParamChanged = true;
          this._pipeline.broadcastChainScopedParam(pass, uniformName, scopedName);
        }
        if (spec.type === "palette") {
          paletteExpansion = expandPalette(converted);
        }
      }
      if (paletteExpansion) {
        for (const [uName, uValue] of Object.entries(paletteExpansion)) {
          if (uName in pass.uniforms) {
            pass.uniforms[uName] = Array.isArray(uValue) ? uValue.slice() : uValue;
          }
        }
      }
      if (pass.nodeId) {
        this._pipeline.checkAsyncRegen?.(pass.nodeId, effectKey, stepParams);
      }
    }
    if (scopedParamChanged && this._pipeline.recreateTextures) {
      this._pipeline.recreateTextures(this._pipeline.collectDefaultUniforms());
    }
  }
};

// demo/shaders/lib/emitter.js
var _listeners;
var Emitter = class {
  constructor() {
    __privateAdd(this, _listeners, /* @__PURE__ */ new Map());
  }
  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {function} callback - Handler function
   */
  on(event, callback) {
    if (!__privateGet(this, _listeners).has(event)) {
      __privateGet(this, _listeners).set(event, /* @__PURE__ */ new Set());
    }
    __privateGet(this, _listeners).get(event).add(callback);
  }
  /**
   * Unsubscribe from an event
   * @param {string} event - Event name
   * @param {function} callback - Handler to remove
   */
  off(event, callback) {
    const handlers = __privateGet(this, _listeners).get(event);
    if (handlers) {
      handlers.delete(callback);
    }
  }
  /**
   * Subscribe to an event (one-time)
   * @param {string} event - Event name
   * @param {function} callback - Handler function
   */
  once(event, callback) {
    const wrapper = (data) => {
      this.off(event, wrapper);
      callback(data);
    };
    this.on(event, wrapper);
  }
  /**
   * Emit an event to all subscribers
   * @param {string} event - Event name
   * @param {*} data - Event payload
   */
  emit(event, data) {
    const handlers = __privateGet(this, _listeners).get(event);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(data);
        } catch (err) {
          console.error(`[Emitter] Error in ${event} handler:`, err);
        }
      }
    }
  }
  /**
   * Remove all listeners for an event (or all events)
   * @param {string} [event] - Event name (omit to clear all)
   */
  removeAllListeners(event) {
    if (event) {
      __privateGet(this, _listeners).delete(event);
    } else {
      __privateGet(this, _listeners).clear();
    }
  }
};
_listeners = new WeakMap();

// demo/shaders/lib/dsl-utils.js
function extractEffectsFromDsl(dsl) {
  const effects2 = [];
  if (!dsl || typeof dsl !== "string") return effects2;
  try {
    const result = compile(dsl);
    if (!result || !result.plans) return effects2;
    let globalStepIndex = 0;
    for (const plan of result.plans) {
      if (!plan.chain) continue;
      for (const step of plan.chain) {
        const fullOpName = step.op;
        const namespace = step.namespace?.namespace || step.namespace?.resolved || null;
        let shortName = fullOpName;
        if (fullOpName.includes(".")) {
          shortName = fullOpName.split(".").pop();
        }
        const rawArgs = step.rawKwargs || {};
        const args = step.args ? { ...step.args } : {};
        for (const [paramName, rawVal] of Object.entries(rawArgs)) {
          const isRawAutomation = rawVal && typeof rawVal === "object" && (rawVal.type === "Oscillator" || rawVal.type === "Midi" || rawVal.type === "Audio" || rawVal._ast?.type === "Oscillator" || rawVal._ast?.type === "Midi" || rawVal._ast?.type === "Audio");
          const currentVal = args[paramName];
          const isArgAutomation = currentVal && typeof currentVal === "object" && (currentVal.type === "Oscillator" || currentVal.type === "Midi" || currentVal.type === "Audio" || currentVal._ast?.type === "Oscillator" || currentVal._ast?.type === "Midi" || currentVal._ast?.type === "Audio");
          if (isRawAutomation && !isArgAutomation) {
            args[paramName] = rawVal;
          }
        }
        effects2.push({
          effectKey: fullOpName,
          namespace,
          name: shortName,
          fullName: fullOpName,
          args,
          rawKwargs: rawArgs,
          stepIndex: globalStepIndex,
          temp: step.temp
        });
        globalStepIndex++;
      }
    }
  } catch (err) {
    if (isDslSyntaxError(err)) {
      console.warn("DSL Syntax Error:\n" + formatDslError(dsl, err));
    } else {
      console.warn("Failed to parse DSL for effect extraction:", err);
    }
  }
  return effects2;
}

// demo/shaders/lib/program-state.js
var ProgramState = class extends Emitter {
  /**
   * Create a new ProgramState instance
   * @param {object} [options={}] - Configuration options
   * @param {object} [options.renderer] - CanvasRenderer instance for pipeline integration
   */
  constructor(options = {}) {
    super();
    this._renderer = options.renderer || null;
    this._stepStates = /* @__PURE__ */ new Map();
    this._structure = [];
    this._writeTargetOverrides = /* @__PURE__ */ new Map();
    this._writeStepTargetOverrides = /* @__PURE__ */ new Map();
    this._readSourceOverrides = /* @__PURE__ */ new Map();
    this._read3dVolOverrides = /* @__PURE__ */ new Map();
    this._read3dGeoOverrides = /* @__PURE__ */ new Map();
    this._write3dVolOverrides = /* @__PURE__ */ new Map();
    this._write3dGeoOverrides = /* @__PURE__ */ new Map();
    this._renderTargetOverride = null;
    this._mediaInputs = /* @__PURE__ */ new Map();
    this._textInputs = /* @__PURE__ */ new Map();
    this._compiled = null;
    this._batchDepth = 0;
    this._batchedChanges = [];
    this._recompilePending = false;
  }
  // =========================================================================
  // Parameter Access Methods
  // =========================================================================
  /**
   * Get a single parameter value
   * @param {string} stepKey - Step identifier (e.g., "step_0")
   * @param {string} paramName - Parameter name
   * @returns {*} Parameter value or undefined
   */
  getValue(stepKey, paramName) {
    const stepState = this._stepStates.get(stepKey);
    if (!stepState) return void 0;
    const value = stepState.values[paramName];
    if (value && typeof value === "object" && value._varRef) {
      return value.value;
    }
    return value;
  }
  /**
   * Set a single parameter value
   * @param {string} stepKey - Step identifier
   * @param {string} paramName - Parameter name
   * @param {*} value - New value
   */
  setValue(stepKey, paramName, value) {
    let stepState = this._stepStates.get(stepKey);
    if (!stepState) {
      stepState = this._createEmptyStepState(stepKey);
      this._stepStates.set(stepKey, stepState);
    }
    const previousValue = this.getValue(stepKey, paramName);
    const effectDef = stepState.effectDef;
    const spec = effectDef?.globals?.[paramName];
    if (spec) {
      value = this._validateValue(value, spec);
    }
    const currentValue = stepState.values[paramName];
    if (currentValue && typeof currentValue === "object" && currentValue._varRef) {
      stepState.values[paramName] = { ...currentValue, value };
    } else {
      stepState.values[paramName] = value;
    }
    if (spec?.define && !this._valuesEqual(previousValue, value)) {
      this._recompilePending = true;
    }
    this._applyToPipeline();
    this._emitChange({ stepKey, paramName, value, previousValue });
  }
  /**
   * Compare two parameter values for equality. Used to decide whether a
   * compile-time-define change actually warrants a recompile (no point
   * recompiling if the slider snaps back to the same int value).
   * @private
   */
  _valuesEqual(a, b) {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) return false;
      }
      return true;
    }
    return false;
  }
  /**
   * Get all parameter values for a step
   * @param {string} stepKey - Step identifier
   * @returns {Record<string, *>} All parameter values
   */
  getStepValues(stepKey) {
    const stepState = this._stepStates.get(stepKey);
    if (!stepState) return {};
    const result = {};
    for (const [key, value] of Object.entries(stepState.values)) {
      if (value && typeof value === "object" && value._varRef) {
        result[key] = value.value;
      } else {
        result[key] = value;
      }
    }
    return result;
  }
  /**
   * Set multiple parameter values for a step
   * @param {string} stepKey - Step identifier
   * @param {Record<string, *>} values - Parameter values to set
   */
  setStepValues(stepKey, values) {
    this.batch(() => {
      for (const [paramName, value] of Object.entries(values)) {
        this.setValue(stepKey, paramName, value);
      }
    });
  }
  // =========================================================================
  // Batching Support
  // =========================================================================
  /**
   * Execute a function with batched change events
   * Multiple setValue calls within the batch emit a single 'stepchange' event
   * @param {function} fn - Function to execute
   */
  batch(fn) {
    this._batchDepth++;
    try {
      fn();
    } finally {
      this._batchDepth--;
      if (this._batchDepth === 0 && this._batchedChanges.length > 0) {
        this._flushBatchedChanges();
      }
    }
  }
  /**
   * Emit change event or queue for batching. When called outside a batch,
   * also flushes any pending recompile so a single setValue() that touches
   * a `define:`-flagged param triggers exactly one recompile event.
   * @private
   */
  _emitChange(change) {
    if (this._batchDepth > 0) {
      this._batchedChanges.push(change);
    } else {
      this.emit("change", change);
      this._flushPendingRecompile();
    }
  }
  /**
   * Flush batched changes as grouped events
   * @private
   */
  _flushBatchedChanges() {
    const byStep = /* @__PURE__ */ new Map();
    for (const change of this._batchedChanges) {
      if (!byStep.has(change.stepKey)) {
        byStep.set(change.stepKey, { values: {}, previousValues: {} });
      }
      const group = byStep.get(change.stepKey);
      group.values[change.paramName] = change.value;
      group.previousValues[change.paramName] = change.previousValue;
    }
    for (const [stepKey, data] of byStep) {
      this.emit("stepchange", { stepKey, ...data });
    }
    this._batchedChanges = [];
    this._flushPendingRecompile();
  }
  /**
   * Emit `recompileNeeded` if any compile-time-define mutation is pending,
   * then clear the flag. Safe to call when nothing is pending.
   * @private
   */
  _flushPendingRecompile() {
    if (!this._recompilePending) return;
    this._recompilePending = false;
    this.emit("recompileNeeded");
  }
  // =========================================================================
  // DSL Synchronization
  // =========================================================================
  /**
   * Load state from DSL text
   * Parses DSL, extracts effect structure, and initializes step states
   * @param {string} dslText - DSL program text
   */
  fromDsl(dslText) {
    const previousStructure = [...this._structure];
    try {
      this._compiled = compile(dslText);
    } catch (err) {
      this._compiled = null;
    }
    const effects2 = extractEffectsFromDsl(dslText);
    if (!effects2) {
      console.warn("[ProgramState] Failed to parse DSL");
      return;
    }
    const structureChanged = !this._structuresMatch(previousStructure, effects2);
    const preservedValues = this._preserveValuesByOccurrence();
    this._structure = effects2;
    if (structureChanged) {
      this._rebuildStepStates(effects2, preservedValues);
      this.emit("structurechange", { structure: effects2, previousStructure });
    } else {
      this._updateValuesFromDsl(effects2);
    }
    this._applyToPipeline();
    this.emit("load", { structure: effects2 });
  }
  /**
   * Generate DSL text from current state
   * @returns {string} DSL program text
   */
  toDsl() {
    if (!this._renderer?.currentDsl) return "";
    try {
      const compiled = compile(this._renderer.currentDsl);
      if (!compiled?.plans) return this._renderer.currentDsl;
      const overrides = this._buildParameterOverrides();
      this._applyRoutingOverridesToCompiled(compiled);
      const enums = this._renderer?.enums || {};
      const getEffectDefCallback = (effectName, namespace) => {
        let def = getEffect(effectName);
        if (def) return def;
        if (effectName.includes(".")) {
          def = getEffect(effectName.replace(".", "/"));
          if (def) return def;
        }
        if (namespace) {
          def = getEffect(`${namespace}/${effectName}`) || getEffect(`${namespace}.${effectName}`);
          if (def) return def;
        }
        return null;
      };
      return unparse(compiled, overrides, {
        customFormatter: (value, spec) => formatValue(value, spec, { enums }),
        getEffectDef: getEffectDefCallback
      });
    } catch (err) {
      console.warn("[ProgramState] Failed to generate DSL:", err);
      return this._renderer?.currentDsl || "";
    }
  }
  /**
   * Check if DSL would change the effect structure
   * @param {string} dslText - DSL to check
   * @returns {boolean} True if structure would change
   */
  wouldChangeStructure(dslText) {
    const effects2 = extractEffectsFromDsl(dslText);
    if (!effects2) return true;
    return !this._structuresMatch(this._structure, effects2);
  }
  // =========================================================================
  // Step Operations
  // =========================================================================
  /**
   * Reset step to default values
   * @param {string} stepKey - Step identifier
   */
  resetStep(stepKey) {
    const stepState = this._stepStates.get(stepKey);
    if (!stepState) return;
    const effectDef = stepState.effectDef;
    if (!effectDef?.globals) return;
    const wasSkipped = stepState.values._skip;
    const newValues = {};
    for (const [paramName, spec] of Object.entries(effectDef.globals)) {
      if (spec.default !== void 0) {
        newValues[paramName] = this._cloneValue(spec.default);
      }
    }
    if (wasSkipped) {
      newValues._skip = true;
    }
    stepState.values = newValues;
    this._applyToPipeline();
    this.emit("reset", { stepKey });
  }
  /**
   * Set skip/bypass state for an effect
   * @param {string} stepKey - Step identifier
   * @param {boolean} skip - Whether to skip
   */
  setSkip(stepKey, skip) {
    const stepState = this._stepStates.get(stepKey);
    if (!stepState) return;
    const previousValue = stepState.values._skip;
    stepState.values._skip = skip;
    this._applyToPipeline();
    this.emit("change", { stepKey, paramName: "_skip", value: skip, previousValue });
  }
  /**
   * Check if effect is skipped
   * @param {string} stepKey - Step identifier
   * @returns {boolean}
   */
  isSkipped(stepKey) {
    return this._stepStates.get(stepKey)?.values._skip === true;
  }
  /**
   * Delete a step from the program
   * @param {number} stepIndex - Global step index to delete
   * @returns {{success: boolean, newDsl?: string, deletedSurfaceName?: string, error?: string}}
   */
  deleteStep(stepIndex) {
    if (!this._renderer?.currentDsl) {
      return { success: false, error: "no DSL available" };
    }
    const currentDsl = this._renderer.currentDsl;
    let compiled;
    try {
      compiled = compile(currentDsl);
    } catch (err) {
      return { success: false, error: `DSL syntax error: ${err.message}` };
    }
    if (!compiled?.plans) {
      return { success: false, error: "compilation failed" };
    }
    const searchMatch = currentDsl.match(/^search\s+(\S.*?)$/m);
    if (searchMatch) {
      compiled.searchNamespaces = searchMatch[1].split(/\s*,\s*/);
    }
    let globalStepIndex = 0;
    let found = false;
    let deletedSurfaceName = null;
    for (let p = 0; p < compiled.plans.length; p++) {
      const plan = compiled.plans[p];
      if (!plan.chain) continue;
      for (let s = 0; s < plan.chain.length; s++) {
        if (globalStepIndex === stepIndex) {
          const deletedStep = plan.chain[s];
          if (s === 0 && deletedStep && !deletedStep.builtin) {
            const namespace = deletedStep.namespace?.namespace || deletedStep.namespace?.resolved || null;
            const def = getEffect(deletedStep.op) || (namespace ? getEffect(`${namespace}/${deletedStep.op}`) : null);
            const deletedIsStarter = !!(def && isStarterEffect({ instance: def }));
            if (deletedIsStarter) {
              if (plan.write) {
                deletedSurfaceName = typeof plan.write === "object" ? plan.write.name : plan.write;
              }
              compiled.plans.splice(p, 1);
              found = true;
              break;
            }
          }
          plan.chain.splice(s, 1);
          if (plan.chain.length === 0) {
            if (plan.write) {
              deletedSurfaceName = typeof plan.write === "object" ? plan.write.name : plan.write;
            }
            compiled.plans.splice(p, 1);
          } else {
            const hasNonWriteStep = plan.chain.some(
              (step) => !(step.builtin && step.op === "_write")
            );
            if (!hasNonWriteStep) {
              if (plan.write) {
                deletedSurfaceName = typeof plan.write === "object" ? plan.write.name : plan.write;
              }
              compiled.plans.splice(p, 1);
            }
          }
          found = true;
          break;
        }
        globalStepIndex++;
      }
      if (found) break;
    }
    if (!found) {
      return { success: false, error: "step not found" };
    }
    const newDsl = unparse(compiled, {}, {
      getEffectDef: (name, ns) => {
        let def = getEffect(name);
        if (!def && ns) {
          def = getEffect(`${ns}/${name}`) || getEffect(`${ns}.${name}`);
        }
        return def;
      }
    });
    this.fromDsl(newDsl);
    return { success: true, newDsl, deletedSurfaceName };
  }
  /**
   * Insert a step into the program
   * @param {number} afterStepIndex - Insert after this step (-1 for beginning of first chain)
   * @param {string} effectId - Effect identifier (e.g., "filter/bloom")
   * @returns {{success: boolean, newDsl?: string, newStepIndex?: number, error?: string}}
   */
  insertStep(afterStepIndex, effectId) {
    if (!this._renderer?.currentDsl) {
      return { success: false, error: "no DSL available" };
    }
    const currentDsl = this._renderer.currentDsl;
    let compiled;
    try {
      compiled = compile(currentDsl);
    } catch (err) {
      return { success: false, error: `DSL syntax error: ${err.message}` };
    }
    if (!compiled?.plans) {
      return { success: false, error: "compilation failed" };
    }
    const searchMatch = currentDsl.match(/^search\s+(\S.*?)$/m);
    if (searchMatch) {
      compiled.searchNamespaces = searchMatch[1].split(/\s*,\s*/);
    }
    const slashIndex = effectId.indexOf("/");
    const namespace = slashIndex > -1 ? effectId.substring(0, slashIndex) : null;
    const effectName = slashIndex > -1 ? effectId.substring(slashIndex + 1) : effectId;
    const effectDef = getEffect(effectId) || getEffect(effectName) || (namespace ? getEffect(`${namespace}.${effectName}`) : null);
    if (effectDef && isStarterEffect({ instance: effectDef })) {
      return { success: false, error: `Cannot insert starter effect '${effectId}' mid-chain` };
    }
    if (namespace && (!compiled.searchNamespaces || !compiled.searchNamespaces.includes(namespace))) {
      if (!compiled.searchNamespaces) {
        compiled.searchNamespaces = [];
      }
      compiled.searchNamespaces.push(namespace);
    }
    let globalStepIndex = 0;
    let targetPlanIndex = -1;
    let targetChainIndex = -1;
    for (let p = 0; p < compiled.plans.length; p++) {
      const plan = compiled.plans[p];
      if (!plan.chain) continue;
      for (let s = 0; s < plan.chain.length; s++) {
        if (globalStepIndex === afterStepIndex) {
          targetPlanIndex = p;
          targetChainIndex = s;
          break;
        }
        globalStepIndex++;
      }
      if (targetPlanIndex >= 0) break;
    }
    if (targetPlanIndex < 0 && afterStepIndex >= 0) {
      return { success: false, error: `Step index ${afterStepIndex} not found` };
    }
    if (afterStepIndex < 0) {
      targetPlanIndex = 0;
      targetChainIndex = -1;
    }
    const targetChain = compiled.plans[targetPlanIndex]?.chain;
    if (!targetChain) {
      return { success: false, error: "Target chain not found" };
    }
    let maxTemp = 0;
    for (const plan of compiled.plans) {
      if (!plan.chain) continue;
      for (const step of plan.chain) {
        if (typeof step.temp === "number" && step.temp > maxTemp) {
          maxTemp = step.temp;
        }
      }
    }
    const newStep = {
      op: effectName,
      args: {},
      temp: maxTemp + 1
    };
    if (namespace) {
      newStep.namespace = { namespace };
    }
    let insertPosition = targetChainIndex + 1;
    if (targetChain[targetChainIndex]?.builtin && targetChain[targetChainIndex]?.op === "_write") {
      insertPosition = targetChainIndex;
    }
    targetChain.splice(insertPosition, 0, newStep);
    const newDsl = unparse(compiled, {}, {
      getEffectDef: (name, ns) => {
        let def = getEffect(name);
        if (!def && ns) {
          def = getEffect(`${ns}/${name}`) || getEffect(`${ns}.${name}`);
        }
        return def;
      }
    });
    this.fromDsl(newDsl);
    let newStepIndex = 0;
    for (let p = 0; p < targetPlanIndex; p++) {
      newStepIndex += compiled.plans[p]?.chain?.length || 0;
    }
    newStepIndex += insertPosition;
    return { success: true, newDsl, newStepIndex };
  }
  // =========================================================================
  // Structure Access Methods
  // =========================================================================
  /**
   * Get effect chain structure
   * @returns {Array} Array of EffectInfo objects
   */
  getStructure() {
    return [...this._structure];
  }
  /**
   * Get the compiled program (for routing, plan indices, etc.)
   * @returns {object|null} Compiled program or null
   */
  getCompiled() {
    return this._compiled;
  }
  /**
   * Get effect definition for a step
   * @param {string} stepKey - Step identifier
   * @returns {object|null} Effect definition or null
   */
  getEffectDef(stepKey) {
    return this._stepStates.get(stepKey)?.effectDef || null;
  }
  /**
   * Get step count
   * @returns {number}
   */
  get stepCount() {
    return this._stepStates.size;
  }
  /**
   * Get all step keys
   * @returns {string[]}
   */
  getStepKeys() {
    return [...this._stepStates.keys()];
  }
  /**
   * Get all step values as a plain object keyed by stepKey
   * Used for passing to renderer.applyStepParameterValues()
   * @returns {Object<string, Object<string, any>>}
   */
  getAllStepValues() {
    const result = {};
    for (const [stepKey, stepState] of this._stepStates) {
      result[stepKey] = { ...stepState.values };
    }
    return result;
  }
  // =========================================================================
  // Routing Override Methods
  // =========================================================================
  /**
   * Set write target override for a plan
   * @param {number} planIndex - Plan index
   * @param {string} target - Target surface name
   */
  setWriteTarget(planIndex, target) {
    this._writeTargetOverrides.set(planIndex, target);
    this.emit("change", { type: "routing", key: "writeTarget", planIndex, value: target });
  }
  /**
   * Get write target override for a plan
   * @param {number} planIndex - Plan index
   * @returns {string|undefined}
   */
  getWriteTarget(planIndex) {
    return this._writeTargetOverrides.get(planIndex);
  }
  /**
   * Set write target override for a mid-chain write step
   * @param {number} stepIndex - Step index
   * @param {string} target - Target surface name
   */
  setWriteStepTarget(stepIndex, target) {
    this._writeStepTargetOverrides.set(stepIndex, target);
    this.emit("change", { type: "routing", key: "writeStepTarget", stepIndex, value: target });
  }
  /**
   * Get write target override for a mid-chain write step
   * @param {number} stepIndex - Step index
   * @returns {string|undefined}
   */
  getWriteStepTarget(stepIndex) {
    return this._writeStepTargetOverrides.get(stepIndex);
  }
  /**
   * Set read source override for a step
   * @param {number} stepIndex - Step index
   * @param {string} source - Source surface name
   */
  setReadSource(stepIndex, source) {
    this._readSourceOverrides.set(stepIndex, source);
    this.emit("change", { type: "routing", key: "readSource", stepIndex, value: source });
  }
  /**
   * Get read source override for a step
   * @param {number} stepIndex - Step index
   * @returns {string|undefined}
   */
  getReadSource(stepIndex) {
    return this._readSourceOverrides.get(stepIndex);
  }
  /**
   * Set 3D volume read override
   * @param {number} stepIndex - Step index
   * @param {string} volume - Volume name
   */
  setRead3dVolume(stepIndex, volume) {
    this._read3dVolOverrides.set(stepIndex, volume);
  }
  /**
   * Set 3D geometry read override
   * @param {number} stepIndex - Step index
   * @param {string} geometry - Geometry name
   */
  setRead3dGeometry(stepIndex, geometry) {
    this._read3dGeoOverrides.set(stepIndex, geometry);
  }
  /**
   * Set 3D volume write override
   * @param {number} stepIndex - Step index
   * @param {string} volume - Volume name
   */
  setWrite3dVolume(stepIndex, volume) {
    this._write3dVolOverrides.set(stepIndex, volume);
  }
  /**
   * Set 3D geometry write override
   * @param {number} stepIndex - Step index
   * @param {string} geometry - Geometry name
   */
  setWrite3dGeometry(stepIndex, geometry) {
    this._write3dGeoOverrides.set(stepIndex, geometry);
  }
  /**
   * Set render target override
   * @param {string} target - Target surface name
   */
  setRenderTarget(target) {
    this._renderTargetOverride = target;
    this.emit("change", { type: "routing", key: "renderTarget", value: target });
  }
  /**
   * Get render target override
   * @returns {string|null}
   */
  getRenderTarget() {
    return this._renderTargetOverride;
  }
  /**
   * Clear all routing overrides
   */
  clearRoutingOverrides() {
    this._writeTargetOverrides.clear();
    this._writeStepTargetOverrides.clear();
    this._readSourceOverrides.clear();
    this._read3dVolOverrides.clear();
    this._read3dGeoOverrides.clear();
    this._write3dVolOverrides.clear();
    this._write3dGeoOverrides.clear();
    this._renderTargetOverride = null;
  }
  // =========================================================================
  // Media Metadata
  // =========================================================================
  /**
   * Set media input metadata for a step.
   * Stores metadata only - actual resources managed by UI layer.
   * @param {number} stepIndex - Step index
   * @param {object} metadata - Media metadata
   * @param {string} metadata.type - Media type ('image', 'video', 'camera')
   * @param {string} metadata.textureId - Texture identifier
   * @param {number[]} [metadata.dimensions] - [width, height]
   * @param {string} [metadata.filename] - Original filename (for images/videos)
   */
  setMediaInput(stepIndex, metadata) {
    this._mediaInputs.set(stepIndex, metadata);
    this.emit("mediachange", { stepIndex, metadata });
  }
  /**
   * Get media input metadata for a step
   * @param {number} stepIndex - Step index
   * @returns {object|undefined} Media metadata
   */
  getMediaInput(stepIndex) {
    return this._mediaInputs.get(stepIndex);
  }
  /**
   * Remove media input metadata for a step
   * @param {number} stepIndex - Step index
   */
  removeMediaInput(stepIndex) {
    this._mediaInputs.delete(stepIndex);
    this.emit("mediachange", { stepIndex, metadata: null });
  }
  /**
   * Get all media input metadata
   * @returns {Map<number, object>}
   */
  getAllMediaInputs() {
    return new Map(this._mediaInputs);
  }
  /**
   * Set text input metadata for a step.
   * Stores text canvas state - actual canvas managed by UI layer.
   * @param {number} stepIndex - Step index
   * @param {object} metadata - Text metadata
   * @param {string} metadata.text - Text content
   * @param {string} metadata.font - Font name
   * @param {string} [metadata.fontStyle] - Font style/weight
   * @param {number} [metadata.size] - Font size
   * @param {string} [metadata.color] - Text color
   * @param {string} [metadata.justify] - Text alignment
   * @param {number[]} [metadata.dimensions] - Canvas [width, height]
   */
  setTextInput(stepIndex, metadata) {
    this._textInputs.set(stepIndex, metadata);
    this.emit("textchange", { stepIndex, metadata });
  }
  /**
   * Get text input metadata for a step
   * @param {number} stepIndex - Step index
   * @returns {object|undefined} Text metadata
   */
  getTextInput(stepIndex) {
    return this._textInputs.get(stepIndex);
  }
  /**
   * Remove text input metadata for a step
   * @param {number} stepIndex - Step index
   */
  removeTextInput(stepIndex) {
    this._textInputs.delete(stepIndex);
    this.emit("textchange", { stepIndex, metadata: null });
  }
  /**
   * Get all text input metadata
   * @returns {Map<number, object>}
   */
  getAllTextInputs() {
    return new Map(this._textInputs);
  }
  // =========================================================================
  // Pipeline Integration
  // =========================================================================
  /**
   * Set renderer reference
   * @param {object} renderer - CanvasRenderer instance
   */
  setRenderer(renderer) {
    this._renderer = renderer;
  }
  /**
   * Apply current state to pipeline uniforms
   * Called automatically after state changes
   */
  applyToPipeline() {
    this._applyToPipeline();
  }
  /**
   * Internal: Apply state to pipeline
   * @private
   */
  _applyToPipeline() {
    if (!this._renderer?.pipeline?.graph?.passes) return;
    const pipeline = this._renderer.pipeline;
    let scopedParamChanged = false;
    for (const [stepKey, stepState] of this._stepStates) {
      const match = stepKey.match(/^step_(\d+)$/);
      if (!match) continue;
      const stepIndex = parseInt(match[1], 10);
      const stepPasses = pipeline.graph.passes.filter((pass) => {
        if (!pass.id) return false;
        const passMatch = pass.id.match(/^node_(\d+)_/);
        return passMatch && parseInt(passMatch[1], 10) === stepIndex;
      });
      if (stepPasses.length === 0) continue;
      const effectDef = stepState.effectDef;
      for (const pass of stepPasses) {
        if (!pass.uniforms) continue;
        let paletteExpansion = null;
        for (const [paramName, value] of Object.entries(stepState.values)) {
          if (value === void 0 || value === null) continue;
          if (paramName.startsWith("_")) continue;
          if (value && typeof value === "object" && (value._varRef || value.type === "Oscillator" || value._ast?.type === "Oscillator" || value.type === "Midi" || value._ast?.type === "Midi" || value.type === "Audio" || value._ast?.type === "Audio")) {
            continue;
          }
          const spec = effectDef?.globals?.[paramName];
          const uniformName = spec?.uniform || paramName;
          let converted = value;
          if (this._renderer.convertParameterForUniform) {
            converted = this._renderer.convertParameterForUniform(value, spec);
          }
          writeUniformAliases(pass, paramName, uniformName, converted);
          if (uniformName in pass.uniforms) {
            if (uniformName === "volumeSize" && pass.inheritsVolumeSize) continue;
            pass.uniforms[uniformName] = Array.isArray(converted) ? converted.slice() : converted;
            if (pass.scopedParams && pass.scopedParams[uniformName]) {
              const scopedName = pass.scopedParams[uniformName];
              pass.uniforms[scopedName] = pass.uniforms[uniformName];
              scopedParamChanged = true;
              pipeline.broadcastChainScopedParam(pass, uniformName, scopedName);
            }
          }
          if (spec?.type === "palette") {
            paletteExpansion = expandPalette(converted);
          }
        }
        if (paletteExpansion) {
          for (const [uName, uValue] of Object.entries(paletteExpansion)) {
            if (uName in pass.uniforms) {
              pass.uniforms[uName] = Array.isArray(uValue) ? uValue.slice() : uValue;
            }
          }
        }
      }
      if (pipeline.checkAsyncRegen && stepPasses.length > 0) {
        const nodeId = stepPasses[0].nodeId;
        const effectKey = stepPasses[0].effectKey;
        if (nodeId && effectKey) {
          pipeline.checkAsyncRegen(nodeId, effectKey, stepState.values);
        }
      }
    }
    if (scopedParamChanged && pipeline.recreateTextures) {
      pipeline.recreateTextures(pipeline.collectDefaultUniforms());
    }
    if (pipeline.setUniform) {
      for (const [stepKey, stepState] of this._stepStates) {
        if ("stateSize" in stepState.values) {
          const match = stepKey.match(/^step_(\d+)$/);
          if (match) {
            pipeline.setUniform(`stateSize_node_${match[1]}`, stepState.values.stateSize);
          }
        }
      }
    }
  }
  // =========================================================================
  // Serialization
  // =========================================================================
  /**
   * Serialize full state for persistence
   * @returns {object} Serialized state
   */
  serialize() {
    const stepStates = {};
    for (const [key, state] of this._stepStates) {
      stepStates[key] = {
        effectKey: state.effectKey,
        values: { ...state.values },
        _skip: state.values._skip
      };
    }
    return {
      version: 1,
      dsl: this._renderer?.currentDsl || "",
      stepStates,
      overrides: {
        writeTargets: Object.fromEntries(this._writeTargetOverrides),
        writeStepTargets: Object.fromEntries(this._writeStepTargetOverrides),
        readSources: Object.fromEntries(this._readSourceOverrides),
        read3dVol: Object.fromEntries(this._read3dVolOverrides),
        read3dGeo: Object.fromEntries(this._read3dGeoOverrides),
        write3dVol: Object.fromEntries(this._write3dVolOverrides),
        write3dGeo: Object.fromEntries(this._write3dGeoOverrides),
        renderTarget: this._renderTargetOverride
      },
      mediaInputs: Object.fromEntries(this._mediaInputs),
      textInputs: Object.fromEntries(this._textInputs)
    };
  }
  /**
   * Deserialize state from persistence
   * @param {object} data - Serialized state
   */
  deserialize(data) {
    if (data.version !== 1) {
      console.warn("[ProgramState] Unknown serialization version:", data.version);
    }
    this._writeTargetOverrides = new Map(Object.entries(data.overrides?.writeTargets || {}));
    this._writeStepTargetOverrides = new Map(Object.entries(data.overrides?.writeStepTargets || {}));
    this._readSourceOverrides = new Map(Object.entries(data.overrides?.readSources || {}));
    this._read3dVolOverrides = new Map(Object.entries(data.overrides?.read3dVol || {}));
    this._read3dGeoOverrides = new Map(Object.entries(data.overrides?.read3dGeo || {}));
    this._write3dVolOverrides = new Map(Object.entries(data.overrides?.write3dVol || {}));
    this._write3dGeoOverrides = new Map(Object.entries(data.overrides?.write3dGeo || {}));
    this._renderTargetOverride = data.overrides?.renderTarget || null;
    this._mediaInputs = new Map(Object.entries(data.mediaInputs || {}));
    this._textInputs = new Map(Object.entries(data.textInputs || {}));
    let programChanged = false;
    if (data.dsl) {
      if (this._renderer && this._renderer.currentDsl !== data.dsl) {
        const compiled = extractEffectsFromDsl(this._renderer.currentDsl || "") || [];
        programChanged = !this._structuresMatch(compiled, extractEffectsFromDsl(data.dsl) || []);
        if (programChanged) this._renderer.currentDsl = data.dsl;
      }
      this.fromDsl(data.dsl);
    }
    for (const [key, savedState] of Object.entries(data.stepStates || {})) {
      const stepState = this._stepStates.get(key);
      if (stepState) {
        stepState.values = { ...stepState.values, ...savedState.values };
      }
    }
    this._applyToPipeline();
    this.emit("load", { structure: this._structure });
    if (programChanged) this.emit("recompileNeeded");
  }
  // =========================================================================
  // Validation and Helper Methods
  // =========================================================================
  /**
   * Validate and coerce a value based on parameter spec
   * @param {*} value - Value to validate
   * @param {object} spec - Parameter specification
   * @returns {*} Validated/coerced value
   * @private
   */
  _validateValue(value, spec) {
    if (!spec) return value;
    if (value && typeof value === "object" && (value.type === "Oscillator" || value._ast?.type === "Oscillator" || value.type === "Midi" || value._ast?.type === "Midi" || value.type === "Audio" || value._ast?.type === "Audio")) {
      return value;
    }
    switch (spec.type) {
      case "float":
        value = parseFloat(value);
        if (isNaN(value)) value = spec.default ?? 0;
        if (spec.min !== void 0) value = Math.max(spec.min, value);
        if (spec.max !== void 0) value = Math.min(spec.max, value);
        return value;
      case "int":
        value = parseInt(value, 10);
        if (isNaN(value)) value = spec.default ?? 0;
        if (spec.min !== void 0) value = Math.max(spec.min, value);
        if (spec.max !== void 0) value = Math.min(spec.max, value);
        return value;
      case "boolean":
        return Boolean(value);
      case "vec2":
        if (!Array.isArray(value)) return spec.default || [0, 0];
        return value.slice(0, 2).map((v) => parseFloat(v) || 0);
      case "vec3":
        if (!Array.isArray(value)) return spec.default || [0, 0, 0];
        return value.slice(0, 3).map((v) => parseFloat(v) || 0);
      case "vec4":
        if (!Array.isArray(value)) return spec.default || [0, 0, 0, 0];
        return value.slice(0, 4).map((v) => parseFloat(v) || 0);
      case "color":
        if (Array.isArray(value)) {
          return value.slice(0, 3).map((v) => parseFloat(v) || 0);
        }
        if (typeof value === "string" && value.startsWith("#")) {
          const hex = value.slice(1);
          return [
            parseInt(hex.slice(0, 2), 16) / 255,
            parseInt(hex.slice(2, 4), 16) / 255,
            parseInt(hex.slice(4, 6), 16) / 255
          ];
        }
        return spec.default || [0, 0, 0];
      default:
        return value;
    }
  }
  /**
   * Clone a value (for defaults)
   * @param {*} value - Value to clone
   * @returns {*} Cloned value
   * @private
   */
  _cloneValue(value) {
    if (Array.isArray(value)) return [...value];
    if (value && typeof value === "object") return { ...value };
    return value;
  }
  /**
   * Check if two structures match (same effects in same order)
   * @param {Array} a - First structure
   * @param {Array} b - Second structure
   * @returns {boolean} True if structures match
   * @private
   */
  _structuresMatch(a, b) {
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].effectKey !== b[i].effectKey) return false;
    }
    return true;
  }
  /**
   * Create an empty step state for a step key
   * @param {string} stepKey - Step identifier
   * @returns {StepState} Empty step state
   * @private
   */
  _createEmptyStepState(stepKey) {
    const match = stepKey.match(/^step_(\d+)$/);
    const stepIndex = match ? parseInt(match[1], 10) : 0;
    return {
      effectKey: "",
      effectDef: null,
      stepIndex,
      values: {}
    };
  }
  /**
   * Preserve values by occurrence for structure rebuilding
   * @returns {Map} Map of effectKey -> array of value objects
   * @private
   */
  _preserveValuesByOccurrence() {
    const preserved = /* @__PURE__ */ new Map();
    for (const [, stepState] of this._stepStates) {
      const effectKey = stepState.effectKey;
      if (!preserved.has(effectKey)) {
        preserved.set(effectKey, []);
      }
      preserved.get(effectKey).push({ ...stepState.values });
    }
    return preserved;
  }
  /**
   * Rebuild step states from new effect structure
   * @param {Array} effects - Effect info array from DSL parsing
   * @param {Map} preservedValues - Preserved values from previous structure
   * @private
   */
  _rebuildStepStates(effects2, preservedValues) {
    const newStepStates = /* @__PURE__ */ new Map();
    const occurrenceCounts = /* @__PURE__ */ new Map();
    for (const effect of effects2) {
      const stepKey = `step_${effect.stepIndex}`;
      const effectKey = effect.effectKey;
      const effectDef = getEffect(effectKey);
      const occurrence = occurrenceCounts.get(effectKey) || 0;
      occurrenceCounts.set(effectKey, occurrence + 1);
      const preservedForEffect = preservedValues.get(effectKey);
      const preservedVals = preservedForEffect?.[occurrence] || {};
      const values = {};
      if (effectDef?.globals) {
        for (const [paramName, spec] of Object.entries(effectDef.globals)) {
          if (spec.default !== void 0) {
            values[paramName] = this._cloneValue(spec.default);
          }
        }
      }
      if (effect.args) {
        for (const [paramName, value] of Object.entries(effect.args)) {
          values[paramName] = this._cloneValue(value);
        }
      }
      for (const [paramName, value] of Object.entries(preservedVals)) {
        if (effect.args && paramName in effect.args) {
          continue;
        }
        if (paramName === "_skip") {
          continue;
        }
        if (paramName.startsWith("_") || value !== void 0) {
          const dslArg = effect.args?.[paramName];
          if (dslArg && typeof dslArg === "object" && (dslArg.type === "Oscillator" || dslArg._ast?.type === "Oscillator" || dslArg.type === "Midi" || dslArg._ast?.type === "Midi" || dslArg.type === "Audio" || dslArg._ast?.type === "Audio")) {
            continue;
          }
          values[paramName] = this._cloneValue(value);
        }
      }
      newStepStates.set(stepKey, {
        effectKey,
        effectDef,
        stepIndex: effect.stepIndex,
        values
      });
    }
    this._stepStates = newStepStates;
  }
  /**
   * Update values from DSL without rebuilding structure
   * @param {Array} effects - Effect info array from DSL parsing
   * @private
   */
  _updateValuesFromDsl(effects2) {
    for (const effect of effects2) {
      const stepKey = `step_${effect.stepIndex}`;
      const stepState = this._stepStates.get(stepKey);
      if (stepState && effect.args) {
        for (const [paramName, value] of Object.entries(effect.args)) {
          const currentValue = stepState.values[paramName];
          if (JSON.stringify(currentValue) !== JSON.stringify(value)) {
            stepState.values[paramName] = this._cloneValue(value);
          }
        }
      }
    }
  }
  /**
   * Build parameter overrides for DSL generation
   * @returns {object} Parameter overrides keyed by step index
   * @private
   */
  _buildParameterOverrides() {
    const overrides = {};
    for (const [stepKey, stepState] of this._stepStates) {
      const match = stepKey.match(/^step_(\d+)$/);
      if (!match) continue;
      const stepIndex = parseInt(match[1], 10);
      const effectInfo = this._structure[stepIndex];
      const stepOverrides = {};
      const globals = stepState.effectDef?.globals;
      for (const [paramName, value] of Object.entries(stepState.values)) {
        if (paramName.startsWith("_") && paramName !== "_skip") continue;
        const spec = globals?.[paramName];
        if (spec?.ui?.control === false) continue;
        if (spec?.ui?.control === "button") continue;
        const rawKwarg = effectInfo?.rawKwargs?.[paramName];
        const isAutomatedInDsl = rawKwarg && typeof rawKwarg === "object" && (rawKwarg.type === "Oscillator" || rawKwarg.type === "Midi" || rawKwarg.type === "Audio");
        if (isAutomatedInDsl) {
          continue;
        }
        if (value && typeof value === "object" && value._varRef) {
          stepOverrides[paramName] = { _varRef: value._varRef };
        } else {
          stepOverrides[paramName] = value;
        }
      }
      overrides[stepIndex] = stepOverrides;
    }
    return overrides;
  }
  /**
   * Apply routing overrides to compiled DSL structure
   * @param {object} compiled - Compiled DSL object
   * @private
   */
  _applyRoutingOverridesToCompiled(compiled) {
    if (!compiled?.plans) return;
    for (const [planIndex, target] of this._writeTargetOverrides) {
      const plan = compiled.plans[planIndex];
      if (plan) {
        const isOutput = target.startsWith("o");
        const ref = { kind: isOutput ? "output" : "feedback", name: target };
        plan.write = ref;
        if (plan.chain) {
          const lastStep = plan.chain[plan.chain.length - 1];
          if (lastStep?.builtin && lastStep.op === "_write" && lastStep.args) {
            lastStep.args.tex = ref;
          }
        }
      }
    }
    if (this._writeStepTargetOverrides.size > 0) {
      let globalStepIndex = 0;
      for (const plan of compiled.plans) {
        if (!plan.chain) continue;
        for (const step of plan.chain) {
          if (step.builtin && step.op === "_write" && this._writeStepTargetOverrides.has(globalStepIndex)) {
            const target = this._writeStepTargetOverrides.get(globalStepIndex);
            const isOutput = target.startsWith("o");
            step.args.tex = {
              kind: isOutput ? "output" : "feedback",
              name: target
            };
          }
          globalStepIndex++;
        }
      }
    }
    if (this._readSourceOverrides.size > 0) {
      let globalStepIndex = 0;
      for (const plan of compiled.plans) {
        if (!plan.chain) continue;
        for (const step of plan.chain) {
          if (step.builtin && step.op === "_read" && this._readSourceOverrides.has(globalStepIndex)) {
            const source = this._readSourceOverrides.get(globalStepIndex);
            const isOutput = source.startsWith("o");
            step.args.tex = {
              kind: isOutput ? "output" : "feedback",
              name: source
            };
          }
          globalStepIndex++;
        }
      }
    }
    if (this._read3dVolOverrides.size > 0 || this._read3dGeoOverrides.size > 0) {
      let globalStepIndex = 0;
      for (const plan of compiled.plans) {
        if (!plan.chain) continue;
        for (const step of plan.chain) {
          if (step.builtin && step.op === "_read3d") {
            if (this._read3dVolOverrides.has(globalStepIndex)) {
              const volName = this._read3dVolOverrides.get(globalStepIndex);
              step.args.tex3d = { kind: "vol", name: volName };
            }
            if (this._read3dGeoOverrides.has(globalStepIndex)) {
              const geoName = this._read3dGeoOverrides.get(globalStepIndex);
              step.args.geo = { kind: "geo", name: geoName };
            }
          }
          globalStepIndex++;
        }
      }
    }
    if (this._write3dVolOverrides.size > 0 || this._write3dGeoOverrides.size > 0) {
      let globalStepIndex = 0;
      for (const plan of compiled.plans) {
        if (!plan.chain) continue;
        for (const step of plan.chain) {
          if (step.builtin && step.op === "_write3d") {
            if (this._write3dVolOverrides.has(globalStepIndex)) {
              const volName = this._write3dVolOverrides.get(globalStepIndex);
              step.args.tex3d = { kind: "vol", name: volName };
            }
            if (this._write3dGeoOverrides.has(globalStepIndex)) {
              const geoName = this._write3dGeoOverrides.get(globalStepIndex);
              step.args.geo = { kind: "geo", name: geoName };
            }
          }
          globalStepIndex++;
        }
      }
    }
    if (this._renderTargetOverride) {
      if (typeof compiled.render === "string") {
        compiled.render = this._renderTargetOverride;
      } else if (compiled.render) {
        compiled.render.target = this._renderTargetOverride;
      }
    }
  }
};

// shaders/src/index.js
async function createNoisemakerPipeline(canvas, source, options = {}) {
  const width = canvas.width || 800;
  const height = canvas.height || 600;
  return createRuntime(source, {
    canvas,
    width,
    height,
    preferWebGPU: options.preferWebGPU ?? true
  });
}
var VERSION = "0.1.0";
var PHASE = 4;

// demo/shaders/lib/control-factory.js
var ControlFactory = class {
  /**
   * Create a select/dropdown control
   * @param {object} options
   * @param {Array<{value: *, label: string, data?: object}>} options.choices - Available options
   * @param {*} options.value - Initial selected value
   * @param {string} [options.className] - CSS class name
   * @returns {ControlHandle}
   */
  createSelect(options) {
    const select = document.createElement("select");
    if (options.className) select.className = options.className;
    select.name = options.name || "select";
    let selectedIndex = 0;
    options.choices.forEach((choice, i) => {
      const option = document.createElement("option");
      option.value = i;
      option.textContent = choice.label;
      if (choice.data) {
        for (const [key, val] of Object.entries(choice.data)) {
          option.dataset[key] = typeof val === "object" ? JSON.stringify(val) : val;
        }
      }
      if (this._valuesEqual(choice.value, options.value)) {
        selectedIndex = i;
      }
      select.appendChild(option);
    });
    select.selectedIndex = selectedIndex;
    let currentChoices = options.choices;
    return {
      element: select,
      getValue: () => {
        return currentChoices[select.selectedIndex]?.value;
      },
      setValue: (v) => {
        for (let i = 0; i < currentChoices.length; i++) {
          if (this._valuesEqual(currentChoices[i].value, v)) {
            select.selectedIndex = i;
            return;
          }
        }
      },
      getSelectedData: () => {
        const opt = select.options[select.selectedIndex];
        return opt?.dataset || {};
      },
      /**
       * Update the available choices dynamically
       * @param {Array<{value: *, label: string, data?: object}>} newChoices
       */
      setChoices: (newChoices) => {
        select.innerHTML = "";
        currentChoices = newChoices;
        newChoices.forEach((choice, i) => {
          const option = document.createElement("option");
          option.value = i;
          option.textContent = choice.label;
          if (choice.data) {
            for (const [key, val] of Object.entries(choice.data)) {
              option.dataset[key] = typeof val === "object" ? JSON.stringify(val) : val;
            }
          }
          select.appendChild(option);
        });
        select.selectedIndex = 0;
      }
    };
  }
  /**
   * Create a slider/range control
   * @param {object} options
   * @param {number} options.value - Initial value
   * @param {number} options.min - Minimum value
   * @param {number} options.max - Maximum value
   * @param {number} [options.step] - Step increment
   * @param {string} [options.className] - CSS class name
   * @returns {ControlHandle}
   */
  createSlider(options) {
    const slider = document.createElement("input");
    slider.type = "range";
    if (options.className) slider.className = options.className;
    slider.min = options.min;
    slider.max = options.max;
    if (options.step !== void 0) slider.step = options.step;
    slider.value = options.value;
    return {
      element: slider,
      getValue: () => parseFloat(slider.value),
      setValue: (v) => {
        slider.value = v;
      }
    };
  }
  /**
   * Create a toggle/switch control for boolean values
   * @param {object} options
   * @param {boolean} options.value - Initial checked state
   * @param {string} [options.className] - CSS class name
   * @returns {ControlHandle}
   */
  createToggle(options) {
    const toggle = document.createElement("toggle-switch");
    toggle.checked = !!options.value;
    return {
      element: toggle,
      getValue: () => toggle.checked,
      setValue: (v) => {
        toggle.checked = !!v;
      }
    };
  }
  /**
   * Create a color picker control
   * @param {object} options
   * @param {Array<number>} options.value - RGB or RGBA array (0-1 range)
   * @param {boolean} [options.hasAlpha] - Whether to include alpha channel
   * @param {string} [options.className] - CSS class name
   * @returns {ControlHandle}
   */
  createColorPicker(options) {
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    if (options.className) colorInput.className = options.className;
    const toHex = (arr) => {
      if (!Array.isArray(arr)) return "#000000";
      const r = Math.round((arr[0] || 0) * 255).toString(16).padStart(2, "0");
      const g = Math.round((arr[1] || 0) * 255).toString(16).padStart(2, "0");
      const b = Math.round((arr[2] || 0) * 255).toString(16).padStart(2, "0");
      return `#${r}${g}${b}`;
    };
    colorInput.value = toHex(options.value);
    let currentAlpha = Array.isArray(options.value) && options.value.length >= 4 ? options.value[3] : 1;
    return {
      element: colorInput,
      getValue: () => {
        const hex = colorInput.value;
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return options.hasAlpha ? [r, g, b, currentAlpha] : [r, g, b];
      },
      setValue: (v) => {
        colorInput.value = toHex(v);
        if (options.hasAlpha && Array.isArray(v) && v.length >= 4) {
          currentAlpha = v[3];
        }
      }
    };
  }
  /**
   * Create a 2D vector picker control
   * @param {object} options
   * @param {Array<number>} options.value - [x, y] array
   * @param {number} [options.min] - Minimum value for both axes (default: -1)
   * @param {number} [options.max] - Maximum value for both axes (default: 1)
   * @param {number} [options.step] - Step increment (default: 0.01)
   * @returns {ControlHandle}
   */
  createVector2dPicker(options) {
    const container = document.createElement("div");
    container.className = "vector-picker-fallback";
    const min = options.min ?? -1;
    const max = options.max ?? 1;
    const step = options.step ?? 0.01;
    const val = Array.isArray(options.value) ? options.value : [0, 0];
    const sliders = ["x", "y"].map((axis, i) => {
      const row = document.createElement("div");
      const label = document.createElement("span");
      label.textContent = axis + ": ";
      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = min;
      slider.max = max;
      slider.step = step;
      slider.value = val[i] || 0;
      row.appendChild(label);
      row.appendChild(slider);
      container.appendChild(row);
      return slider;
    });
    return {
      element: container,
      getValue: () => sliders.map((s) => parseFloat(s.value)),
      setValue: (v) => {
        if (Array.isArray(v)) {
          sliders.forEach((s, i) => {
            s.value = v[i] ?? 0;
          });
        }
      }
    };
  }
  /**
   * Create a 3D vector picker control
   * @param {object} options
   * @param {Array<number>} options.value - [x, y, z] array
   * @param {number} [options.min] - Minimum value for all axes (default: -1)
   * @param {number} [options.max] - Maximum value for all axes (default: 1)
   * @param {number} [options.step] - Step increment (default: 0.01)
   * @returns {ControlHandle}
   */
  createVector3dPicker(options) {
    const container = document.createElement("div");
    container.className = "vector-picker-fallback";
    const min = options.min ?? -1;
    const max = options.max ?? 1;
    const step = options.step ?? 0.01;
    const val = Array.isArray(options.value) ? options.value : [0, 0, 0];
    const sliders = ["x", "y", "z"].map((axis, i) => {
      const row = document.createElement("div");
      const label = document.createElement("span");
      label.textContent = axis + ": ";
      const slider = document.createElement("input");
      slider.type = "range";
      slider.min = min;
      slider.max = max;
      slider.step = step;
      slider.value = val[i] || 0;
      row.appendChild(label);
      row.appendChild(slider);
      container.appendChild(row);
      return slider;
    });
    return {
      element: container,
      getValue: () => sliders.map((s) => parseFloat(s.value)),
      setValue: (v) => {
        if (Array.isArray(v)) {
          sliders.forEach((s, i) => {
            s.value = v[i] ?? 0;
          });
        }
      }
    };
  }
  /**
   * Create a button control (momentary trigger)
   * @param {object} options
   * @param {string} options.label - Button text
   * @param {string} [options.className] - CSS class name
   * @param {string} [options.tooltip] - Tooltip text
   * @returns {ControlHandle}
   */
  createButton(options) {
    const button = document.createElement("button");
    button.textContent = options.label;
    if (options.className) button.className = options.className;
    if (options.tooltip) {
      button.classList.add("tooltip");
      button.dataset.title = options.tooltip;
    }
    return {
      element: button,
      getValue: () => false,
      setValue: () => {
      }
    };
  }
  /**
   * Create a text display element (for read-only values like "automatic")
   * @param {object} options
   * @param {string} options.text - Display text
   * @param {string} [options.className] - CSS class name
   * @returns {ControlHandle}
   */
  createTextDisplay(options) {
    const span = document.createElement("span");
    span.textContent = options.text;
    if (options.className) span.className = options.className;
    return {
      element: span,
      getValue: () => options.text,
      setValue: (v) => {
        span.textContent = v;
      }
    };
  }
  /**
   * Create a value display element (for showing slider values, etc.)
   * @param {object} options
   * @param {string|number} options.value - Display value
   * @param {string} [options.className] - CSS class name
   * @returns {ControlHandle}
   */
  createValueDisplay(options) {
    const span = document.createElement("span");
    if (options.className) span.className = options.className;
    span.textContent = options.value;
    return {
      element: span,
      getValue: () => span.textContent,
      setValue: (v) => {
        span.textContent = v;
      }
    };
  }
  /**
   * Helper to compare values for equality (handles objects, arrays, null)
   * @private
   */
  _valuesEqual(a, b) {
    if (a === b) return true;
    if (a == null || b == null) return false;
    if (typeof a !== typeof b) return false;
    if (typeof a === "object") {
      return JSON.stringify(a) === JSON.stringify(b);
    }
    return false;
  }
};
var defaultControlFactory = new ControlFactory();

// demo/shaders/lib/demo-ui.js
var showSuccess = (m) => console.log(m);
var showError = (m) => console.error(m);
var showInfo = (m) => console.log(m);
function setToastProvider(provider) {
  if (provider.showSuccess) showSuccess = provider.showSuccess;
  if (provider.showError) showError = provider.showError;
  if (provider.showInfo) showInfo = provider.showInfo;
}
function camelToSpaceCase(str) {
  if (typeof str !== "string") return "";
  return str.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").toLowerCase();
}
function formatEnumName2(name) {
  const sanitized = sanitizeEnumName(name);
  if (sanitized !== null) {
    return sanitized;
  }
  return `"${name.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}
function createEffectDefCallback(getEffect2) {
  return (effectName, namespace) => {
    let def = getEffect2(effectName);
    if (def) return def;
    if (effectName.includes(".")) {
      def = getEffect2(effectName.replace(".", "/"));
      if (def) return def;
    }
    if (namespace) {
      def = getEffect2(`${namespace}/${effectName}`) || getEffect2(`${namespace}.${effectName}`);
      if (def) return def;
    }
    return null;
  };
}
function extractEffectNamesFromDsl(dsl, manifest) {
  const effects2 = [];
  if (!dsl || typeof dsl !== "string") return effects2;
  let tokens;
  try {
    tokens = lex(dsl).filter((token) => token.type !== "COMMENT");
  } catch (_err) {
    return effects2;
  }
  const searchOrder = [];
  const searchIndex = tokens.findIndex((token) => token.type === "SEARCH");
  if (searchIndex !== -1) {
    for (let i = searchIndex + 1; i < tokens.length && tokens[i].type !== "EOF"; i += 2) {
      searchOrder.push(tokens[i].lexeme);
      if (tokens[i + 1]?.type !== "COMMA") break;
    }
  }
  const symbols = /* @__PURE__ */ new Map();
  for (let i = 0; i + 3 < tokens.length; i++) {
    if (tokens[i].type === "LET" && tokens[i + 1].type === "IDENT" && tokens[i + 2].type === "EQUAL" && tokens[i + 3].type === "IDENT") {
      symbols.set(tokens[i + 1].lexeme, tokens[i + 3].lexeme);
    }
  }
  const resolveSymbol = (name) => {
    const seen = /* @__PURE__ */ new Set();
    while (symbols.has(name) && !seen.has(name)) {
      seen.add(name);
      name = symbols.get(name);
    }
    return name;
  };
  const seenIds = /* @__PURE__ */ new Set();
  const addEffect = (name, namespaces) => {
    const namespace = namespaces.find((ns) => manifest[`${ns}/${name}`]);
    if (namespace === void 0) return;
    const effectId = `${namespace}/${name}`;
    if (seenIds.has(effectId)) return;
    seenIds.add(effectId);
    effects2.push({ effectId, namespace, name });
  };
  for (let i = 0; i + 1 < tokens.length; i++) {
    if (tokens[i].type !== "IDENT" || tokens[i + 1].type !== "LPAREN") continue;
    if (tokens[i].lexeme === "from" && tokens[i + 2]?.type === "IDENT" && tokens[i + 3]?.type === "COMMA" && tokens[i + 4]?.type === "IDENT" && tokens[i + 5]?.type === "LPAREN") {
      addEffect(tokens[i + 4].lexeme, [tokens[i + 2].lexeme]);
      i += 4;
      continue;
    }
    addEffect(resolveSymbol(tokens[i].lexeme), searchOrder);
  }
  return effects2;
}
function getBackendFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("backend");
}
function getUseBundlesFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("bundles") === "1" || params.get("bundles") === "true";
}
function getEffectFromURL() {
  const params = new URLSearchParams(window.location.search);
  const effectParam = params.get("effect");
  if (!effectParam) return null;
  const parts = effectParam.split(".");
  if (parts.length === 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return null;
}
var UIController = class {
  /**
   * Create a new UIController instance
   * @param {CanvasRenderer} renderer - The canvas renderer instance
   * @param {object} options - UI element references
   * @param {HTMLSelectElement} options.effectSelect - Effect selector element
   * @param {HTMLTextAreaElement} options.dslEditor - DSL editor element
   * @param {HTMLElement} options.controlsContainer - Effect controls container
   * @param {HTMLElement} options.statusEl - Status message element
   * @param {HTMLElement} [options.fpsCounterEl] - FPS counter display element
   * @param {HTMLDialogElement} [options.loadingDialog] - Loading dialog element
   * @param {HTMLElement} [options.loadingDialogTitle] - Loading dialog title
   * @param {HTMLElement} [options.loadingDialogStatus] - Loading dialog status
   * @param {HTMLElement} [options.loadingDialogProgress] - Loading dialog progress bar
   * @param {function} [options.onControlChange] - Callback when a control value changes
   * @param {function} [options.onEffectControlsReset] - Callback(stepIndex, effectElement, effectDef) after a effect's controls are rebuilt via reset button
   * @param {ControlFactory} [options.controlFactory] - Custom control factory for web components
   * @param {string} [options.meshBasePath] - Base that built-in mesh paths ("share/meshes/x.obj") resolve against; defaults to the renderer's basePath
   */
  constructor(renderer, options = {}) {
    this._renderer = renderer;
    this._meshBasePath = options.meshBasePath;
    this._controlFactory = options.controlFactory || defaultControlFactory;
    this._effectSelect = options.effectSelect;
    this._dslEditor = options.dslEditor;
    this._controlsContainer = options.controlsContainer;
    this._statusEl = options.statusEl;
    this._fpsCounterEl = options.fpsCounterEl;
    this._loadingDialog = options.loadingDialog;
    this._loadingDialogTitle = options.loadingDialogTitle;
    this._loadingDialogStatus = options.loadingDialogStatus;
    this._loadingDialogProgress = options.loadingDialogProgress;
    this._onControlChangeCallback = options.onControlChange || null;
    this._onRequestRecompileCallback = options.onRequestRecompile || null;
    this._onEffectControlsResetCallback = options.onEffectControlsReset || null;
    this._parameterValues = {};
    this._dependentControls = [];
    this._programState = new ProgramState({ renderer });
    this._programState.on("change", () => {
      this._onControlChangeCallback?.();
    });
    this._programState.on("recompileNeeded", () => {
      this._updateDslFromEffectParams();
      this._recompilePipeline();
    });
    this._shaderOverrides = {};
    this._parsedDslStructure = [];
    this._allEffects = [];
    this._mediaInputs = /* @__PURE__ */ new Map();
    this._mediaUpdateFrame = null;
    this._textInputs = /* @__PURE__ */ new Map();
    this._meshInputs = /* @__PURE__ */ new Map();
    this._loadingState = {
      queue: [],
      completed: 0,
      total: 0
    };
    this._boundFormatValue = (value, spec) => formatValue(value, spec, { enums: this._renderer.enums });
    this._startMediaUpdateLoop();
  }
  /** Push current step parameter values to the renderer pipeline */
  _applyStepParams() {
    this._renderer.applyStepParameterValues?.(this._programState.getAllStepValues());
  }
  // =========================================================================
  // ProgramState Access
  // =========================================================================
  /**
   * Get the ProgramState instance for decoupled state management
   * @returns {ProgramState}
   */
  get programState() {
    return this._programState;
  }
  // =========================================================================
  // Media Input Management
  // =========================================================================
  /**
   * Start the continuous media update loop
   * @private
   */
  _startMediaUpdateLoop() {
    if (this._mediaUpdateFrame) return;
    const update = () => {
      this._updateAllMediaTextures();
      this._mediaUpdateFrame = requestAnimationFrame(update);
    };
    update();
  }
  /**
   * Stop the media update loop
   * @private
   */
  _stopMediaUpdateLoop() {
    if (this._mediaUpdateFrame) {
      cancelAnimationFrame(this._mediaUpdateFrame);
      this._mediaUpdateFrame = null;
    }
  }
  /**
   * Re-upload all active media textures (e.g., after backend switch destroys GPU resources)
   */
  reuploadAllMediaTextures() {
    for (const [stepIndex, media] of this._mediaInputs) {
      if (!media.source) continue;
      this._updateMediaTexture(stepIndex);
    }
    this._applyStepParams();
  }
  /**
   * Update all media textures that need continuous updates (video/camera)
   * @private
   */
  _updateAllMediaTextures() {
    let anyUpdated = false;
    for (const [stepIndex, media] of this._mediaInputs) {
      if (!media.source) continue;
      if (media.source instanceof HTMLVideoElement) {
        if (!media.source.paused && media.source.videoWidth > 0) {
          this._updateMediaTexture(stepIndex);
          anyUpdated = true;
        }
      }
    }
    if (anyUpdated) {
      this._applyStepParams();
    }
  }
  /**
   * Update a single media texture
   * @param {number} stepIndex - Step index
   * @private
   */
  _updateMediaTexture(stepIndex) {
    const media = this._mediaInputs.get(stepIndex);
    if (!media || !media.source || !this._renderer._pipeline) return;
    const texId = media.textureId;
    const resultOrPromise = this._renderer.updateTextureFromSource(texId, media.source, { flipY: false });
    const applySize = (result) => {
      if (result.width > 0 && result.height > 0) {
        const effectKey = `step_${stepIndex}`;
        media.size = [result.width, result.height];
        this._programState.setValue(effectKey, "imageSize", media.size);
      }
    };
    if (resultOrPromise && typeof resultOrPromise.then === "function") {
      resultOrPromise.then(applySize).catch(() => {
      });
    } else {
      applySize(resultOrPromise);
    }
  }
  /**
   * Create media input controls section for an effect
   * @param {number} stepIndex - Step index for this effect
   * @param {string} textureId - Texture ID (e.g., 'imageTex')
   * @param {object} effectDef - Effect definition
   * @param {boolean} skipDefaultLoad - If true, skip loading the default test image
   * @returns {HTMLElement} Media input controls container
   * @private
   */
  _createMediaInputSection(stepIndex, textureId, effectDef, skipDefaultLoad = false) {
    const section = document.createElement("div");
    section.className = "media-input-section";
    if (!this._mediaInputs.has(stepIndex)) {
      this._mediaInputs.set(stepIndex, {
        source: null,
        stream: null,
        videoEl: null,
        imageEl: null,
        textureId
      });
    }
    const sourceGroup = document.createElement("div");
    sourceGroup.className = "control-group";
    const sourceLabel = document.createElement("span");
    sourceLabel.className = "control-label";
    sourceLabel.textContent = "media source";
    sourceGroup.appendChild(sourceLabel);
    const sourceRadios = document.createElement("div");
    sourceRadios.className = "media-source-radios";
    const radioName = `media-source-${stepIndex}`;
    ["file", "camera"].forEach((type) => {
      const radioLabel = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = radioName;
      radio.value = type;
      radio.checked = type === "file";
      radioLabel.appendChild(radio);
      radioLabel.appendChild(document.createTextNode(type));
      sourceRadios.appendChild(radioLabel);
    });
    sourceGroup.appendChild(sourceRadios);
    section.appendChild(sourceGroup);
    const fileGroup = document.createElement("div");
    fileGroup.className = "control-group media-file-group";
    fileGroup.dataset.stepIndex = stepIndex;
    const fileLabel = document.createElement("span");
    fileLabel.className = "control-label";
    fileLabel.textContent = "media file";
    fileGroup.appendChild(fileLabel);
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*,video/*";
    fileInput.className = "media-file-input";
    fileInput.dataset.stepIndex = stepIndex;
    fileInput.dataset.textureId = textureId;
    fileInput.addEventListener("change", (e) => this._handleMediaFileChange(e, stepIndex));
    fileGroup.appendChild(fileInput);
    section.appendChild(fileGroup);
    const cameraGroup = document.createElement("div");
    cameraGroup.className = "control-group media-camera-group";
    cameraGroup.style.display = "none";
    cameraGroup.dataset.stepIndex = stepIndex;
    const cameraLabel = document.createElement("span");
    cameraLabel.className = "control-label";
    cameraLabel.textContent = "camera";
    cameraGroup.appendChild(cameraLabel);
    const cameraHandle = this._controlFactory.createSelect({
      choices: [{ value: "", label: "select camera..." }],
      value: "",
      className: "hf-input"
    });
    const cameraSelect = cameraHandle.element;
    cameraSelect.dataset.stepIndex = stepIndex;
    cameraGroup.appendChild(cameraSelect);
    const cameraButtons = document.createElement("div");
    cameraButtons.className = "media-camera-buttons";
    const startBtn = document.createElement("button");
    startBtn.className = "hf-action-btn";
    startBtn.textContent = "start";
    startBtn.addEventListener("click", () => this._startCamera(stepIndex, cameraHandle.getValue()));
    const stopBtn = document.createElement("button");
    stopBtn.className = "hf-action-btn";
    stopBtn.textContent = "stop";
    stopBtn.disabled = true;
    stopBtn.addEventListener("click", () => this._stopCamera(stepIndex));
    cameraButtons.appendChild(startBtn);
    cameraButtons.appendChild(stopBtn);
    cameraGroup.appendChild(cameraButtons);
    cameraGroup._startBtn = startBtn;
    cameraGroup._stopBtn = stopBtn;
    cameraGroup._select = cameraSelect;
    cameraGroup._selectHandle = cameraHandle;
    section.appendChild(cameraGroup);
    const statusGroup = document.createElement("div");
    statusGroup.className = "control-group";
    const statusLabel = document.createElement("span");
    statusLabel.className = "control-label";
    statusLabel.textContent = "status";
    statusGroup.appendChild(statusLabel);
    const statusSpan = document.createElement("span");
    statusSpan.className = "media-status";
    statusSpan.textContent = "no media loaded";
    statusSpan.dataset.stepIndex = stepIndex;
    statusGroup.appendChild(statusSpan);
    section.appendChild(statusGroup);
    const video = document.createElement("video");
    video.style.display = "none";
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    section.appendChild(video);
    const image = document.createElement("img");
    image.style.display = "none";
    section.appendChild(image);
    const mediaState = this._mediaInputs.get(stepIndex);
    mediaState.videoEl = video;
    mediaState.imageEl = image;
    mediaState.statusEl = statusSpan;
    mediaState.cameraGroup = cameraGroup;
    mediaState.fileGroup = fileGroup;
    sourceRadios.addEventListener("change", (e) => {
      if (e.target.value === "camera") {
        fileGroup.style.display = "none";
        cameraGroup.style.display = "block";
        this._populateCameraList(stepIndex, cameraHandle);
      } else {
        fileGroup.style.display = "block";
        cameraGroup.style.display = "none";
        this._stopCamera(stepIndex);
        const media = this._mediaInputs.get(stepIndex);
        if (media?.imageEl?.complete && media.imageEl.naturalWidth > 0) {
          media.source = media.imageEl;
          this._updateMediaTexture(stepIndex);
          this._applyStepParams();
        }
      }
    });
    if (!skipDefaultLoad) {
      this._loadDefaultMediaImage(stepIndex);
    }
    return section;
  }
  /**
   * Create mesh input section for effects with externalMesh property.
   * Provides a URL input field and loads OBJ files.
   * @private
   * @param {number} stepIndex - Step index in the DSL program
   * @param {string} meshId - Target mesh surface ID (e.g., 'mesh0')
   * @returns {HTMLElement}
   */
  _createMeshInputSection(stepIndex, meshId, builtinMeshes) {
    const section = document.createElement("div");
    section.className = "mesh-input-section";
    if (!this._meshInputs.has(stepIndex)) {
      this._meshInputs.set(stepIndex, {
        meshId,
        loaded: false,
        vertexCount: 0
      });
    }
    if (builtinMeshes) {
      const shapeGroup = document.createElement("div");
      shapeGroup.className = "control-group";
      const shapeLabel = document.createElement("span");
      shapeLabel.className = "control-label";
      shapeLabel.textContent = "shape";
      shapeGroup.appendChild(shapeLabel);
      const select = document.createElement("select");
      select.className = "mesh-shape-select";
      const noneOption = document.createElement("option");
      noneOption.value = "";
      noneOption.textContent = "(custom file)";
      select.appendChild(noneOption);
      for (const name of Object.keys(builtinMeshes)) {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
      }
      select.addEventListener("change", () => {
        const shapeName = select.value;
        if (shapeName && builtinMeshes[shapeName]) {
          this._loadBuiltinMesh(stepIndex, shapeName, builtinMeshes[shapeName]);
        }
      });
      shapeGroup.appendChild(select);
      section.appendChild(shapeGroup);
    }
    const fileGroup = document.createElement("div");
    fileGroup.className = "control-group";
    const fileLabel = document.createElement("span");
    fileLabel.className = "control-label";
    fileLabel.textContent = "OBJ file";
    fileGroup.appendChild(fileLabel);
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".obj";
    fileInput.className = "mesh-file-input";
    fileInput.dataset.stepIndex = stepIndex;
    fileInput.dataset.meshId = meshId;
    fileInput.addEventListener("change", (e) => this._handleMeshFileChange(e, stepIndex));
    fileGroup.appendChild(fileInput);
    section.appendChild(fileGroup);
    const statusGroup = document.createElement("div");
    statusGroup.className = "control-group";
    const statusLabel = document.createElement("span");
    statusLabel.className = "control-label";
    statusLabel.textContent = "status";
    statusGroup.appendChild(statusLabel);
    const statusSpan = document.createElement("span");
    statusSpan.className = "mesh-status";
    statusSpan.textContent = "no mesh loaded";
    statusSpan.dataset.stepIndex = stepIndex;
    statusGroup.appendChild(statusSpan);
    section.appendChild(statusGroup);
    const meshState = this._meshInputs.get(stepIndex);
    meshState.statusEl = statusSpan;
    if (builtinMeshes) {
      const builtinNames = Object.keys(builtinMeshes);
      if (builtinNames.length > 0) {
        const defaultShape = builtinNames[0];
        const select = section.querySelector(".mesh-shape-select");
        if (select) select.value = defaultShape;
        this._loadBuiltinMesh(stepIndex, defaultShape, builtinMeshes[defaultShape]);
      }
    }
    return section;
  }
  /**
   * Handle mesh file selection
   * @private
   */
  async _handleMeshFileChange(e, stepIndex) {
    const file = e.target.files[0];
    if (!file) return;
    const meshState = this._meshInputs.get(stepIndex);
    if (!meshState) return;
    meshState.statusEl.textContent = "loading...";
    try {
      const text = await file.text();
      const result = await this._renderer.loadOBJFromString(text, meshState.meshId);
      if (result.success) {
        meshState.loaded = true;
        meshState.vertexCount = result.vertexCount;
        meshState.statusEl.textContent = `${file.name}: ${result.vertexCount} vertices`;
      } else {
        meshState.statusEl.textContent = `error: ${result.error || "unknown"}`;
      }
    } catch (err) {
      meshState.statusEl.textContent = `error: ${err.message}`;
    }
  }
  /**
   * Load a built-in mesh from a bundled OBJ file
   * @private
   */
  async _loadBuiltinMesh(stepIndex, shapeName, relativePath) {
    const meshState = this._meshInputs.get(stepIndex);
    if (!meshState) return;
    meshState.statusEl.textContent = "loading...";
    try {
      const basePath = this._meshBasePath || this._renderer._basePath || "../../shaders";
      const url = `${basePath}/${relativePath}`;
      const result = await this._renderer.loadOBJFromURL(url, meshState.meshId);
      if (result.success) {
        meshState.loaded = true;
        meshState.vertexCount = result.vertexCount;
        meshState.statusEl.textContent = `${shapeName}: ${result.vertexCount} vertices`;
      } else {
        meshState.statusEl.textContent = `error: ${result.error || "unknown"}`;
      }
    } catch (err) {
      meshState.statusEl.textContent = `error: ${err.message}`;
    }
  }
  /**
   * Handle media file change
   * @private
   */
  _handleMediaFileChange(e, stepIndex) {
    const file = e.target.files[0];
    if (!file) return;
    const media = this._mediaInputs.get(stepIndex);
    if (!media) return;
    const url = URL.createObjectURL(file);
    if (file.type.startsWith("video/")) {
      media.videoEl.src = url;
      media.videoEl.load();
      media.videoEl.onloadedmetadata = () => {
        media.source = media.videoEl;
        media.statusEl.textContent = `video: ${media.videoEl.videoWidth}x${media.videoEl.videoHeight}`;
        media.videoEl.play();
        this._updateMediaTexture(stepIndex);
        this._applyStepParams();
      };
    } else if (file.type.startsWith("image/")) {
      media.imageEl.src = url;
      media.imageEl.onload = () => {
        media.source = media.imageEl;
        media.statusEl.textContent = `image: ${media.imageEl.naturalWidth}x${media.imageEl.naturalHeight}`;
        this._updateMediaTexture(stepIndex);
        this._applyStepParams();
      };
    }
  }
  /**
   * Populate camera list for a step
   * @private
   * @param {number} stepIndex - The step index
   * @param {object} selectHandle - The ControlHandle from createSelect
   */
  async _populateCameraList(stepIndex, selectHandle) {
    const media = this._mediaInputs.get(stepIndex);
    try {
      const tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
      tempStream.getTracks().forEach((track) => track.stop());
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter((d) => d.kind === "videoinput");
      const choices = [{ value: "", label: "select camera..." }];
      videoDevices.forEach((device, idx) => {
        choices.push({
          value: device.deviceId,
          label: device.label || `Camera ${idx + 1}`
        });
      });
      selectHandle.setChoices(choices);
      if (media?.statusEl) {
        media.statusEl.textContent = videoDevices.length > 0 ? `${videoDevices.length} camera(s) found` : "no cameras found";
      }
    } catch (err) {
      console.error("Failed to access camera:", err);
      if (media?.statusEl) {
        media.statusEl.textContent = `camera error: ${err.message}`;
      }
      selectHandle.setChoices([{ value: "", label: "camera access denied" }]);
    }
  }
  /**
   * Start camera for a step
   * @private
   */
  async _startCamera(stepIndex, deviceId) {
    if (!deviceId) {
      const media2 = this._mediaInputs.get(stepIndex);
      if (media2?.statusEl) {
        media2.statusEl.textContent = "please select a camera";
      }
      return;
    }
    const media = this._mediaInputs.get(stepIndex);
    if (!media) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } }
      });
      media.stream = stream;
      media.videoEl.srcObject = stream;
      await media.videoEl.play();
      media.source = media.videoEl;
      media.statusEl.textContent = `camera: ${media.videoEl.videoWidth}x${media.videoEl.videoHeight}`;
      if (media.cameraGroup) {
        media.cameraGroup._startBtn.disabled = true;
        media.cameraGroup._stopBtn.disabled = false;
      }
      this._updateMediaTexture(stepIndex);
      this._applyStepParams();
    } catch (err) {
      console.error("Failed to start camera:", err);
      media.statusEl.textContent = `camera error: ${err.message}`;
    }
  }
  /**
   * Stop camera for a step
   * @private
   */
  _stopCamera(stepIndex) {
    const media = this._mediaInputs.get(stepIndex);
    if (!media) return;
    if (media.stream) {
      media.stream.getTracks().forEach((track) => track.stop());
      media.stream = null;
    }
    media.videoEl.srcObject = null;
    media.source = null;
    media.statusEl.textContent = "camera stopped";
    if (media.cameraGroup) {
      media.cameraGroup._startBtn.disabled = false;
      media.cameraGroup._stopBtn.disabled = true;
    }
  }
  /**
   * Stop all cameras and clean up media state
   * @param {boolean} preserveState - If true, only stop streams but keep state for restoration
   */
  stopAllMedia(preserveState = false) {
    for (const [, media] of this._mediaInputs) {
      if (media.stream) {
        media.stream.getTracks().forEach((track) => track.stop());
      }
    }
    if (!preserveState) {
      this._mediaInputs.clear();
    }
  }
  /**
   * Preserve media state keyed by occurrence for later restoration
   * @returns {Object} Map of occurrenceKey -> preserved media state
   * @private
   */
  _preserveMediaState() {
    const previousMediaByOccurrence = {};
    if (!this._parsedDslStructure || this._mediaInputs.size === 0) {
      return previousMediaByOccurrence;
    }
    const occurrenceCount = {};
    for (const effectInfo of this._parsedDslStructure) {
      const effectName = effectInfo.effectKey || effectInfo.name;
      const occurrence = occurrenceCount[effectName] || 0;
      occurrenceCount[effectName] = occurrence + 1;
      const media = this._mediaInputs.get(effectInfo.stepIndex);
      if (!media) continue;
      const occurrenceKey = `${effectName}#${occurrence}`;
      let sourceType = "file";
      if (media.cameraGroup && media.cameraGroup.style.display !== "none") {
        sourceType = "camera";
      }
      previousMediaByOccurrence[occurrenceKey] = {
        sourceType,
        // For file sources, preserve the source element and its src
        source: media.source,
        imageSrc: media.imageEl?.src || null,
        videoSrc: media.videoEl?.src || null,
        isVideo: media.source instanceof HTMLVideoElement && !media.stream,
        // For camera, preserve the selected device ID
        cameraDeviceId: media.cameraGroup?._selectHandle?.getValue() || null
      };
    }
    return previousMediaByOccurrence;
  }
  /**
   * Restore media state from preserved state
   * @param {number} stepIndex - Step index
   * @param {Object} preserved - Preserved media state
   * @private
   */
  _restoreMediaFromPreviousState(stepIndex, preserved) {
    const media = this._mediaInputs.get(stepIndex);
    if (!media || !preserved) return;
    const radioName = `media-source-${stepIndex}`;
    const radios = document.querySelectorAll(`input[name="${radioName}"]`);
    const isCameraSource = preserved.sourceType === "camera";
    for (const radio of radios) {
      radio.checked = radio.value === preserved.sourceType;
    }
    if (media.fileGroup && media.cameraGroup) {
      media.fileGroup.style.display = isCameraSource ? "none" : "block";
      media.cameraGroup.style.display = isCameraSource ? "block" : "none";
    }
    if (preserved.sourceType === "file" && preserved.source) {
      if (preserved.isVideo && preserved.videoSrc) {
        media.videoEl.src = preserved.videoSrc;
        media.videoEl.load();
        media.videoEl.onloadedmetadata = () => {
          media.source = media.videoEl;
          media.statusEl.textContent = `video: ${media.videoEl.videoWidth}x${media.videoEl.videoHeight}`;
          media.videoEl.play();
          this._updateMediaTexture(stepIndex);
          this._applyStepParams();
        };
      } else if (preserved.imageSrc) {
        const completeRestore = () => {
          media.source = media.imageEl;
          media.statusEl.textContent = `image: ${media.imageEl.naturalWidth}x${media.imageEl.naturalHeight}`;
          this._updateMediaTexture(stepIndex);
          this._applyStepParams();
        };
        media.imageEl.onload = completeRestore;
        media.imageEl.onerror = () => {
          media.statusEl.textContent = "failed to restore image";
        };
        media.imageEl.src = preserved.imageSrc;
        if (media.imageEl.complete && media.imageEl.naturalWidth > 0) {
          completeRestore();
        }
      }
    } else if (preserved.sourceType === "camera") {
      if (media.cameraGroup?._selectHandle) {
        this._populateCameraList(stepIndex, media.cameraGroup._selectHandle).then(() => {
          if (preserved.cameraDeviceId && media.cameraGroup._selectHandle) {
            media.cameraGroup._selectHandle.setValue(preserved.cameraDeviceId);
          }
        });
      }
      media.statusEl.textContent = "camera stopped (re-select to start)";
    }
  }
  /**
   * Load default test image for a step
   * @private
   */
  async _loadDefaultMediaImage(stepIndex) {
    const media = this._mediaInputs.get(stepIndex);
    if (!media) return;
    const img = new Image();
    img.onload = () => {
      media.source = img;
      media.imageEl.src = img.src;
      media.statusEl.textContent = `default: ${img.naturalWidth}x${img.naturalHeight}`;
      this._updateMediaTexture(stepIndex);
      this._applyStepParams();
    };
    img.onerror = () => {
      media.statusEl.textContent = "no media loaded";
    };
    img.src = "img/testcard.png";
  }
  // =========================================================================
  // Text Input Management
  // =========================================================================
  /**
   * Initialize text canvas for effects with externalTexture = 'textTex'
   * Reads initial values from globals in definition, syncs with effectParameterValues
   * @param {number} stepIndex - Step index for this effect
   * @param {string} effectKey - Effect key (e.g., 'step_0')
   * @param {Object} effectDef - Effect definition with globals
   * @private
   */
  _initTextCanvas(stepIndex, effectKey, effectDef) {
    const stepTextureId = `${effectDef.externalTexture}_step_${stepIndex}`;
    const canvas = document.createElement("canvas");
    canvas.style.display = "none";
    document.body.appendChild(canvas);
    const params = this._programState.getStepValues(effectKey) || {};
    this._textInputs.set(stepIndex, {
      canvas,
      textureId: stepTextureId,
      effectKey,
      textContent: params.text,
      font: params.font,
      size: params.size,
      posX: params.posX,
      posY: params.posY,
      color: params.color,
      rotation: params.rotation,
      bgColor: params.bgColor,
      bgOpacity: params.bgOpacity,
      justify: params.justify
    });
    setTimeout(() => this._renderTextToCanvas(stepIndex), 50);
  }
  /**
   * Parse hex color to RGB array (0-1 range)
   * @private
   */
  _hexToRgb(hex) {
    if (Array.isArray(hex)) {
      return hex.slice(0, 3);
    }
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [
      parseInt(result[1], 16) / 255,
      parseInt(result[2], 16) / 255,
      parseInt(result[3], 16) / 255
    ] : [1, 1, 1];
  }
  /**
   * Render text to canvas and upload to texture
   * @param {number} stepIndex - Step index
   * @private
   */
  _renderTextToCanvas(stepIndex) {
    const textState = this._textInputs.get(stepIndex);
    if (!textState || !this._renderer?._pipeline) return;
    const canvas = textState.canvas;
    const resolution = this._renderer._width;
    canvas.width = resolution;
    canvas.height = resolution;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const text = String(textState.textContent || "");
    const lines = text.split("\n");
    const fontSize = Math.round(textState.size * canvas.height);
    const lineHeight = fontSize * 1.2;
    const textColor = this._hexToRgb(textState.color);
    const rotation = textState.rotation * Math.PI / 180;
    const justify = textState.justify;
    ctx.font = `${fontSize}px ${textState.font}`;
    ctx.textAlign = justify;
    ctx.textBaseline = "middle";
    ctx.fillStyle = `rgba(${Math.round(textColor[0] * 255)}, ${Math.round(textColor[1] * 255)}, ${Math.round(textColor[2] * 255)}, 1)`;
    const x = textState.posX * canvas.width;
    const y = textState.posY * canvas.height;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const totalHeight = (lines.length - 1) * lineHeight;
    const startY = -totalHeight / 2;
    for (let i = 0; i < lines.length; i++) {
      const lineY = startY + i * lineHeight;
      ctx.fillText(lines[i], 0, lineY);
    }
    ctx.restore();
    this._updateTextTexture(stepIndex);
  }
  /**
   * Update text texture from canvas
   * @param {number} stepIndex - Step index
   * @private
   */
  _updateTextTexture(stepIndex) {
    const textState = this._textInputs.get(stepIndex);
    if (!textState || !textState.canvas || !this._renderer._pipeline) return;
    const texId = textState.textureId;
    const result = this._renderer.updateTextureFromSource(texId, textState.canvas, { flipY: true });
    if (result.width > 0 && result.height > 0) {
      const effectKey = `step_${stepIndex}`;
      this._programState.setValue(effectKey, "textSize", [result.width, result.height]);
    }
  }
  /**
   * Stop all text inputs and clean up state
   */
  stopAllText() {
    this._textInputs.clear();
  }
  // =========================================================================
  // Getters
  // =========================================================================
  /** @returns {object} Current parameter values */
  get parameterValues() {
    return this._parameterValues;
  }
  /** @returns {object} Effect parameter values by step */
  get effectParameterValues() {
    return this._programState.getAllStepValues();
  }
  /** @returns {object} Shader source overrides by step index */
  get shaderOverrides() {
    return this._shaderOverrides;
  }
  /** @returns {Array} All effect placeholders */
  get allEffects() {
    return this._allEffects;
  }
  // =========================================================================
  // Status Display
  // =========================================================================
  /**
   * Show a status message
   * @param {string} message - Message to display
   * @param {string} [type='info'] - Message type (info, success, error)
   */
  showStatus(message, type = "info") {
    if (this._statusEl) {
      this._statusEl.textContent = message;
    }
    if (type === "success") {
      showSuccess(message);
    } else if (type === "error") {
      showError(message);
    } else {
      showInfo(message);
    }
  }
  /**
   * Update FPS counter display
   * @param {number} fps - Current FPS
   */
  updateFPSCounter(fps) {
    if (this._fpsCounterEl) {
      this._fpsCounterEl.textContent = `${fps} fps`;
    }
  }
  // =========================================================================
  // Loading Dialog
  // =========================================================================
  /**
   * Show the loading dialog
   * @param {string} [title='loading effect...'] - Dialog title
   */
  showLoadingDialog(title = "loading effect...") {
    if (!this._loadingDialog) return;
    if (this._loadingDialogTitle) {
      this._loadingDialogTitle.textContent = title;
    }
    if (this._loadingDialogStatus) {
      this._loadingDialogStatus.textContent = "preparing...";
    }
    if (this._loadingDialogProgress) {
      this._loadingDialogProgress.style.width = "0%";
    }
    this._loadingState = { queue: [], completed: 0, total: 0 };
    this._loadingDialog.showModal();
  }
  /**
   * Hide the loading dialog
   */
  hideLoadingDialog() {
    if (this._loadingDialog) {
      this._loadingDialog.close();
    }
  }
  /**
   * Update loading status text
   * @param {string} status - Status message
   */
  updateLoadingStatus(status) {
    if (this._loadingDialogStatus) {
      this._loadingDialogStatus.textContent = status;
    }
  }
  /**
   * Update loading progress
   */
  updateLoadingProgress() {
    if (!this._loadingDialogProgress) return;
    const progress = this._loadingState.total > 0 ? this._loadingState.completed / this._loadingState.total * 100 : 0;
    this._loadingDialogProgress.style.width = `${progress}%`;
  }
  /**
   * Add item to loading queue
   * @param {string} id - Item ID
   * @param {string} label - Item label
   */
  addToLoadingQueue(id, label) {
    this._loadingState.queue.push({ id, label, status: "pending" });
    this._loadingState.total++;
  }
  /**
   * Update loading queue item status
   * @param {string} id - Item ID
   * @param {string} status - New status
   */
  updateLoadingQueueItem(id, status) {
    const item = this._loadingState.queue.find((i) => i.id === id);
    if (item) {
      item.status = status;
      if (status === "done" || status === "error") {
        this._loadingState.completed++;
      }
      this.updateLoadingProgress();
    }
  }
  // =========================================================================
  // Effect Selector
  // =========================================================================
  /**
   * Populate the effect selector dropdown
   * @param {Array} effects - Array of effect objects with namespace, name, and optional description
   */
  populateEffectSelector(effects2) {
    if (!this._effectSelect) return;
    this._allEffects = effects2;
    if (typeof this._effectSelect.setEffects === "function") {
      this._effectSelect.setEffects(effects2);
    } else {
      this._effectSelect.innerHTML = "";
      const grouped = {};
      effects2.forEach((effect) => {
        if (!grouped[effect.namespace]) {
          grouped[effect.namespace] = [];
        }
        grouped[effect.namespace].push(effect);
      });
      const sortedNamespaces = Object.keys(grouped).sort((a, b) => {
        const aIsClassic = a.startsWith("classic");
        const bIsClassic = b.startsWith("classic");
        if (aIsClassic && !bIsClassic) return 1;
        if (!aIsClassic && bIsClassic) return -1;
        return a.localeCompare(b);
      });
      sortedNamespaces.forEach((namespace) => {
        const effectList = grouped[namespace];
        const optgroup = document.createElement("optgroup");
        optgroup.label = camelToSpaceCase(namespace);
        effectList.sort((a, b) => a.name.localeCompare(b.name)).forEach((effect) => {
          const option = document.createElement("option");
          option.value = `${namespace}/${effect.name}`;
          const effectName = camelToSpaceCase(effect.name);
          if (effect.description) {
            option.textContent = `${effectName}: ${effect.description}`;
          } else {
            option.textContent = effectName;
          }
          optgroup.appendChild(option);
        });
        this._effectSelect.appendChild(optgroup);
      });
    }
  }
  /**
   * Set the selected effect in the dropdown
   * @param {string} effectPath - Effect path (namespace/name)
   */
  setSelectedEffect(effectPath) {
    if (!this._effectSelect) return;
    if (typeof this._effectSelect.setEffects === "function") {
      this._effectSelect.value = effectPath;
    } else {
      for (let i = 0; i < this._effectSelect.options.length; i++) {
        if (this._effectSelect.options[i].value === effectPath) {
          this._effectSelect.selectedIndex = i;
          break;
        }
      }
    }
  }
  // =========================================================================
  // DSL Handling
  // =========================================================================
  /**
   * Get current DSL from editor
   * @returns {string} DSL content
   */
  getDsl() {
    return this._dslEditor ? this._dslEditor.value.trim() : "";
  }
  /**
   * Set DSL in editor
   * @param {string} dsl - DSL content
   */
  setDsl(dsl) {
    if (this._dslEditor) {
      this._dslEditor.value = dsl || "";
    }
  }
  /**
   * Format an effect call with parameters
   * @param {string} funcName - Function name
   * @param {object} kwargs - Object of parameter key-value pairs
   * @returns {string} Formatted call string
   */
  _formatEffectCall(funcName, kwargs) {
    return unparseCall({ name: funcName, kwargs, args: [] });
  }
  /**
   * Build kwargs object from effect globals and parameter values
   * @param {object} globals - Effect globals spec
   * @param {object} paramValues - Current parameter values
   * @param {function} formatValue - Value formatter function
   * @returns {object} kwargs object
   */
  _buildKwargs(globals, paramValues) {
    const kwargs = {};
    if (!globals) return kwargs;
    for (const [key, spec] of Object.entries(globals)) {
      const value = paramValues[key];
      if (value === void 0 || value === null) continue;
      if (spec.ui && spec.ui.control === false) continue;
      if (key === "_skip" && value === false) continue;
      if (spec.default !== void 0) {
        const formattedValue = this._boundFormatValue(value, spec);
        const formattedDefault = this._boundFormatValue(spec.default, spec);
        if (formattedValue === formattedDefault) continue;
      }
      kwargs[key] = value;
    }
    return kwargs;
  }
  /**
   * Build DSL source from an effect and parameter values
   * @param {object} effect - Effect object
   * @returns {string} Generated DSL
   */
  buildDslSource(effect) {
    if (!effect || !effect.instance) {
      return "";
    }
    if (effect.instance.defaultProgram) {
      return effect.instance.defaultProgram;
    }
    let searchNs = effect.namespace;
    if (effect.namespace === "render") {
      searchNs = "synth, filter, render";
    } else if (effect.namespace === "points") {
      searchNs = "synth, points, render";
    } else if (["filter", "mixer"].includes(effect.namespace)) {
      searchNs = `${effect.namespace}, synth`;
    }
    const searchDirective = searchNs ? `search ${searchNs}

` : "";
    const funcName = effect.instance.func;
    const starter = isStarterEffect(effect);
    const hasTex = hasTexSurfaceParam(effect);
    const hasExplicitTex = hasExplicitTexParam(effect);
    const { volParam, geoParam } = getVolGeoParams(effect);
    const hasVolGeo = volParam && geoParam;
    const fmtCall = (name, kwargs) => this._formatEffectCall(name, kwargs);
    if (funcName === "pointsEmit" || funcName === "pointsRender") {
      return `search points, synth, render

perlin()
  .pointsEmit()
  .physical()
  .pointsRender()
  .write(o0)

render(o0)`;
    }
    if (funcName === "pointsBillboardRender") {
      return `search points, synth, render

polygon(
  radius: 0.7,
  fgAlpha: 0.1,
  bgAlpha: 0
)
  .write(o0)

perlin(ridges: true)
  .pointsEmit(stateSize: x64)
  .physical()
  .pointsBillboardRender(
    tex: read(o0),
    pointSize: 40,
    sizeVariation: 50,
    rotationVar: 50
  )
  .write(o1)

render(o1)`;
    }
    if (funcName === "meshLoader" || funcName === "meshRender") {
      return `search render

meshLoader()
  .meshRender()
  .write(o0)

render(o0)`;
    }
    if (effect.namespace === "points") {
      const kwargs = this._buildKwargs(effect.instance.globals, this._parameterValues);
      const effectCall = fmtCall(funcName, kwargs);
      const viewModeSpec = effect.instance.globals?.viewMode;
      const viewModeDefault = viewModeSpec?.default;
      const pointsRenderArgs = viewModeDefault ? `viewMode: ${viewModeDefault}` : "";
      const pointsRenderCall = pointsRenderArgs ? `pointsRender(${pointsRenderArgs})` : "pointsRender()";
      return `search points, synth, render

perlin()
  .pointsEmit()
  .${effectCall}
  .${pointsRenderCall}
  .write(o0)

render(o0)`;
    }
    if (funcName === "loopBegin" || funcName === "loopEnd") {
      return `${searchDirective}noise(ridges: true)
  .loopBegin(alpha: 95, intensity: 95)
  .warp()
  .loopEnd()
  .write(o0)

render(o0)`;
    }
    const noiseCall = fmtCall("noise", { seed: 1, ridges: true });
    if (is3dGenerator(effect)) {
      let consumerVolumeSize = 32;
      const kwargs = {};
      if (effect.instance.globals) {
        for (const [key, spec] of Object.entries(effect.instance.globals)) {
          if (key === volParam || key === geoParam) continue;
          const value = this._parameterValues[key];
          if (value === void 0 || value === null) continue;
          if (key === "volumeSize") consumerVolumeSize = value;
          if (key === "_skip" && value === false) continue;
          if (spec.default !== void 0) {
            const formattedValue = this._boundFormatValue(value, spec);
            const formattedDefault = this._boundFormatValue(spec.default, spec);
            if (formattedValue === formattedDefault) continue;
          }
          kwargs[key] = value;
        }
      }
      if (hasVolGeo) {
        kwargs[volParam] = { type: "Read3D", tex3d: { type: "VolRef", name: "vol0" }, geo: null };
        kwargs[geoParam] = { type: "Read3D", tex3d: { type: "GeoRef", name: "geo0" }, geo: null };
        const generatorCall = fmtCall("noise3d", { volumeSize: `x${consumerVolumeSize}` });
        const effectCall2 = fmtCall(funcName, kwargs);
        return `search synth3d, filter3d, render

${generatorCall}
  .write3d(vol0, geo0)

${effectCall2}
  .render3d()
  .write(o0)

render(o0)`;
      }
      const effectCall = fmtCall(funcName, kwargs);
      return `search synth3d, filter3d, render

${effectCall}
  .render3d()
  .write(o0)

render(o0)`;
    }
    if (hasVolGeo) {
      let consumerVolumeSize = 32;
      const kwargs = {};
      if (effect.instance.globals) {
        for (const [key, spec] of Object.entries(effect.instance.globals)) {
          if (key === volParam || key === geoParam) continue;
          const value = this._parameterValues[key];
          if (value === void 0 || value === null) continue;
          if (key === "volumeSize") consumerVolumeSize = value;
          if (key === "_skip" && value === false) continue;
          if (spec.default !== void 0) {
            const formattedValue = this._boundFormatValue(value, spec);
            const formattedDefault = this._boundFormatValue(spec.default, spec);
            if (formattedValue === formattedDefault) continue;
          }
          kwargs[key] = value;
        }
      }
      kwargs[volParam] = { type: "Read3D", tex3d: { type: "VolRef", name: "vol0" }, geo: null };
      kwargs[geoParam] = { type: "Read3D", tex3d: { type: "GeoRef", name: "geo0" }, geo: null };
      const generatorCall = fmtCall("noise3d", { volumeSize: `x${consumerVolumeSize}` });
      const effectCall = fmtCall(funcName, kwargs);
      return `search synth3d, filter3d, render

${generatorCall}
  .write3d(vol0, geo0)

${effectCall}
  .render3d()
  .write(o0)

render(o0)`;
    }
    if (hasExplicitTex) {
      const kwargs = this._buildKwargs(effect.instance.globals, this._parameterValues);
      kwargs.tex = { type: "Read", surface: "o0" };
      const effectCall = fmtCall(funcName, kwargs);
      if (starter) {
        return `${searchDirective}${noiseCall}
  .write(o0)

${effectCall}
  .write(o1)

render(o1)`;
      } else {
        const noiseCall2 = fmtCall("noise", { seed: 2, ridges: true });
        return `${searchDirective}${noiseCall}
  .write(o0)

${noiseCall2}
  .${effectCall}
  .write(o1)

render(o1)`;
      }
    }
    if (starter) {
      const kwargs = this._buildKwargs(effect.instance.globals, this._parameterValues);
      if (hasTex) {
        const sourceSurface = "o0";
        const outputSurface = "o1";
        const kwargsWithTex = { tex: { type: "Read", surface: sourceSurface }, ...kwargs };
        const effectCall2 = fmtCall(funcName, kwargsWithTex);
        return `${searchDirective}${noiseCall}
  .write(${sourceSurface})

${effectCall2}
  .write(${outputSurface})

render(${outputSurface})`;
      }
      const effectCall = fmtCall(funcName, kwargs);
      return `${searchDirective}${effectCall}
  .write(o0)

render(o0)`;
    } else if (hasTex) {
      const kwargs = { tex: { type: "Read", surface: "o0" } };
      if (effect.instance.globals) {
        for (const [key, spec] of Object.entries(effect.instance.globals)) {
          if (key === "tex" && spec.type === "surface") continue;
          const value = this._parameterValues[key];
          if (value === void 0 || value === null) continue;
          if (key === "_skip" && value === false) continue;
          if (spec.default !== void 0) {
            const formattedValue = this._boundFormatValue(value, spec);
            const formattedDefault = this._boundFormatValue(spec.default, spec);
            if (formattedValue === formattedDefault) continue;
          }
          kwargs[key] = value;
        }
      }
      const effectCall = fmtCall(funcName, kwargs);
      const noiseCall2 = fmtCall("noise", { seed: 2, ridges: true });
      return `${searchDirective}${noiseCall}
  .write(o0)

${noiseCall2}
  .${effectCall}
  .write(o1)

render(o1)`;
    } else if (is3dProcessor(effect)) {
      let consumerVolumeSize = 32;
      const kwargs = {};
      if (effect.instance.globals) {
        for (const [key, spec] of Object.entries(effect.instance.globals)) {
          const value = this._parameterValues[key];
          if (value === void 0 || value === null) continue;
          if (key === "volumeSize") consumerVolumeSize = value;
          if (key === "_skip" && value === false) continue;
          if (spec.default !== void 0) {
            const formattedValue = this._boundFormatValue(value, spec);
            const formattedDefault = this._boundFormatValue(spec.default, spec);
            if (formattedValue === formattedDefault) continue;
          }
          kwargs[key] = value;
        }
      }
      const generatorCall = fmtCall("noise3d", { volumeSize: `x${consumerVolumeSize}` });
      const effectCall = fmtCall(funcName, kwargs);
      const renderSuffix = funcName === "render3d" || funcName === "renderLit3d" || funcName === "renderCubemap3d" || funcName === "renderCubemapSurface" ? "" : "\n  .render3d()";
      return `search synth3d, filter3d, render

${generatorCall}
  .${effectCall}${renderSuffix}
  .write(o0)

render(o0)`;
    } else {
      const kwargs = this._buildKwargs(effect.instance.globals, this._parameterValues);
      const effectCall = fmtCall(funcName, kwargs);
      return `${searchDirective}${noiseCall}
  .${effectCall}
  .write(o0)

render(o0)`;
    }
  }
  // =========================================================================
  // Effect Controls
  // =========================================================================
  /**
   * Load DSL and create effect controls from it
   * Parses DSL into ProgramState, then builds controls from state
   * @param {string} dsl - DSL source
   */
  loadDslAndCreateControls(dsl) {
    if (!this._controlsContainer) return;
    this._programState.fromDsl(dsl);
    this.createEffectControlsFromState();
  }
  /**
   * Create effect controls from ProgramState
   * Uses programState.getStructure() and getStepValues() instead of parsing DSL
   */
  createEffectControlsFromState() {
    if (!this._controlsContainer) return;
    const structure = this._programState.getStructure();
    const compiled = this._programState.getCompiled();
    if (!structure || structure.length === 0) {
      this.stopAllMedia();
      this.stopAllText();
      this._controlsContainer.innerHTML = "";
      this._dependentControls = [];
      this._parsedDslStructure = [];
      return;
    }
    if (!compiled?.plans) return;
    const previousMediaByOccurrence = this._preserveMediaState();
    this.stopAllMedia();
    this.stopAllText();
    this._controlsContainer.innerHTML = "";
    this._dependentControls = [];
    this._programState.clearRoutingOverrides();
    const effects2 = structure;
    this._parsedDslStructure = effects2;
    let globalStepIndex = 0;
    const stepToPlan = /* @__PURE__ */ new Map();
    for (let planIndex = 0; planIndex < compiled.plans.length; planIndex++) {
      const plan = compiled.plans[planIndex];
      if (!plan.chain) continue;
      for (let i = 0; i < plan.chain.length; i++) {
        stepToPlan.set(globalStepIndex, planIndex);
        globalStepIndex++;
      }
    }
    const midChainWriteSteps = /* @__PURE__ */ new Set();
    const stepsBeforeMidChainWrite = /* @__PURE__ */ new Set();
    for (let i = 0; i < effects2.length; i++) {
      const effectInfo = effects2[i];
      if (effectInfo.effectKey === "_write") {
        const planIndex = stepToPlan.get(effectInfo.stepIndex);
        const isLastStepInPlan = effectInfo.stepIndex === Math.max(...effects2.filter((e) => stepToPlan.get(e.stepIndex) === planIndex).map((e) => e.stepIndex));
        if (!isLastStepInPlan) {
          midChainWriteSteps.add(effectInfo.stepIndex);
          for (let j = i - 1; j >= 0; j--) {
            const prev = effects2[j];
            if (prev.effectKey !== "_read" && prev.effectKey !== "_read3d") {
              stepsBeforeMidChainWrite.add(prev.stepIndex);
              break;
            }
          }
        }
      }
    }
    let prevWasMidChainWrite = false;
    const currentOccurrenceCount = {};
    for (const effectInfo of effects2) {
      const effectName = effectInfo.effectKey || effectInfo.name;
      if (currentOccurrenceCount[effectName] === void 0) {
        currentOccurrenceCount[effectName] = 0;
      }
      if (effectInfo.effectKey === "_write") {
        currentOccurrenceCount[effectName]++;
        const planIndex = stepToPlan.get(effectInfo.stepIndex);
        const writeTarget = effectInfo.args?.tex;
        if (writeTarget) {
          const isLastStepInPlan = effectInfo.stepIndex === Math.max(...effects2.filter((e) => stepToPlan.get(e.stepIndex) === planIndex).map((e) => e.stepIndex));
          const isMidChain = !isLastStepInPlan;
          const writeEffect = this._createWriteEffect(planIndex, effectInfo.stepIndex, writeTarget, isMidChain);
          this._controlsContainer.appendChild(writeEffect);
          prevWasMidChainWrite = isMidChain;
        }
        continue;
      }
      if (effectInfo.effectKey === "_read") {
        currentOccurrenceCount[effectName]++;
        const readSource = effectInfo.args?.tex;
        if (readSource) {
          const readEffect = this._createReadEffect(effectInfo.stepIndex, readSource);
          this._controlsContainer.appendChild(readEffect);
        }
        continue;
      }
      if (effectInfo.effectKey === "_read3d") {
        const read3dSource = effectInfo.args || {};
        const read3dEffect = this._createRead3dEffect(effectInfo.stepIndex, read3dSource);
        this._controlsContainer.appendChild(read3dEffect);
        currentOccurrenceCount[effectName]++;
        continue;
      }
      if (effectInfo.effectKey === "_write3d") {
        currentOccurrenceCount[effectName]++;
        const planIndex = stepToPlan.get(effectInfo.stepIndex);
        const write3dArgs = effectInfo.args || {};
        if (write3dArgs.tex3d) {
          const isLastStepInPlan = effectInfo.stepIndex === Math.max(...effects2.filter((e) => stepToPlan.get(e.stepIndex) === planIndex).map((e) => e.stepIndex));
          const isMidChain = !isLastStepInPlan;
          const write3dEffect = this._createWrite3dEffect(planIndex, effectInfo.stepIndex, write3dArgs, isMidChain);
          this._controlsContainer.appendChild(write3dEffect);
        }
        continue;
      }
      let effectDef = getEffect(effectInfo.effectKey);
      if (!effectDef && effectInfo.namespace) {
        effectDef = getEffect(`${effectInfo.namespace}.${effectInfo.name}`);
      }
      if (!effectDef) {
        effectDef = getEffect(effectInfo.name);
      }
      if (!effectDef || !effectDef.globals) {
        currentOccurrenceCount[effectName]++;
        continue;
      }
      const effectDiv = document.createElement("div");
      effectDiv.className = "shader-effect hf-panel";
      effectDiv.dataset.stepIndex = effectInfo.stepIndex;
      effectDiv.dataset.effectName = effectInfo.name;
      if (prevWasMidChainWrite) {
        effectDiv.style.marginTop = "0";
        effectDiv.style.borderTopLeftRadius = "0";
        effectDiv.style.borderTopRightRadius = "0";
      }
      if (stepsBeforeMidChainWrite.has(effectInfo.stepIndex)) {
        effectDiv.style.marginBottom = "0";
        effectDiv.style.borderBottomLeftRadius = "0";
        effectDiv.style.borderBottomRightRadius = "0";
      }
      prevWasMidChainWrite = false;
      const titleDiv = document.createElement("div");
      titleDiv.className = "effect-title";
      const titleText = document.createElement("span");
      titleText.className = "effect-title-text";
      const formatName = (name) => name.replace(/([A-Z])/g, " $1").toLowerCase().trim();
      const formattedName = formatName(effectInfo.name);
      titleText.textContent = effectInfo.namespace ? `${effectInfo.namespace}.${formattedName}` : formattedName;
      titleDiv.appendChild(titleText);
      const spacer = document.createElement("span");
      spacer.style.flex = "1";
      titleDiv.appendChild(spacer);
      let codeBtn = null;
      if (effectDef.shaders) {
        codeBtn = document.createElement("button");
        codeBtn.className = "hf-action-btn tooltip";
        codeBtn.textContent = "code";
        codeBtn.dataset.title = "Edit shader source code";
        codeBtn.setAttribute("aria-label", "Edit shader source code");
        titleDiv.appendChild(codeBtn);
      }
      const resetBtn = document.createElement("button");
      resetBtn.className = "hf-action-btn tooltip";
      resetBtn.textContent = "reset";
      resetBtn.dataset.title = "Reset all parameters to defaults";
      resetBtn.setAttribute("aria-label", "Reset all parameters to defaults");
      resetBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const effectKey2 = `step_${effectInfo.stepIndex}`;
        const wasSkipped = this._programState.getValue(effectKey2, "_skip");
        this._programState.batch(() => {
          for (const [key, spec] of Object.entries(effectDef.globals)) {
            if (spec.default !== void 0) {
              this._programState.setValue(effectKey2, key, cloneParamValue(spec.default));
            }
          }
          if (wasSkipped) {
            this._programState.setValue(effectKey2, "_skip", true);
          }
        });
        const controlsContainer = effectDiv.querySelector(`#controls-${effectInfo.stepIndex}`);
        if (controlsContainer) {
          controlsContainer.innerHTML = "";
          const grouped2 = groupGlobalsByCategory(effectDef.globals);
          const categoryNames2 = Object.keys(grouped2);
          const showCategoryLabels2 = categoryNames2.length > 1;
          for (let catIdx = 0; catIdx < categoryNames2.length; catIdx++) {
            const category = categoryNames2[catIdx];
            const items = grouped2[category];
            const categoryGroup = document.createElement("div");
            categoryGroup.className = "category-group";
            categoryGroup.dataset.category = category;
            if (showCategoryLabels2) {
              const label = document.createElement("div");
              label.className = "category-label";
              label.textContent = category;
              categoryGroup.appendChild(label);
            }
            for (let itemIdx = 0; itemIdx < items.length; itemIdx++) {
              const [key, spec] = items[itemIdx];
              const controlGroup = this._createControlGroup(
                key,
                spec,
                { ...effectInfo, args: {} },
                // Empty args forces use of defaults
                effectKey2
              );
              if (controlGroup) {
                categoryGroup.appendChild(controlGroup);
              }
            }
            controlsContainer.appendChild(categoryGroup);
          }
        }
        this._updateDslFromEffectParams();
        this.showStatus(`reset ${effectInfo.name} to defaults`, "success");
        if (this._onEffectControlsResetCallback) {
          this._onEffectControlsResetCallback(effectInfo.stepIndex, effectDiv, effectDef);
        }
      });
      titleDiv.appendChild(resetBtn);
      const deleteBtn = document.createElement("button");
      deleteBtn.className = "hf-action-btn tooltip";
      deleteBtn.textContent = "delete";
      deleteBtn.dataset.title = "Remove this effect from the pipeline";
      deleteBtn.setAttribute("aria-label", "Remove this effect from the pipeline");
      deleteBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await this._deleteStepAtIndex(effectInfo.stepIndex);
      });
      titleDiv.appendChild(deleteBtn);
      const skipBtn = document.createElement("button");
      skipBtn.className = "hf-action-btn tooltip";
      skipBtn.textContent = "skip";
      skipBtn.dataset.title = "Skip this effect in the pipeline";
      skipBtn.setAttribute("aria-label", "Skip this effect in the pipeline");
      skipBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const isSkipped = effectDiv.classList.toggle("skipped");
        skipBtn.textContent = isSkipped ? "unskip" : "skip";
        skipBtn.classList.toggle("active", isSkipped);
        if (isSkipped) {
          effectDiv.classList.add("collapsed");
        } else {
          effectDiv.classList.remove("collapsed");
        }
        this._programState.setValue(effectKey, "_skip", isSkipped);
        this._updateDslFromEffectParams();
        await this._recompilePipeline();
      });
      titleDiv.appendChild(skipBtn);
      titleDiv.addEventListener("click", () => {
        if (effectDiv.classList.contains("skipped")) {
          return;
        }
        effectDiv.classList.toggle("collapsed");
      });
      if (effectInfo.args?._skip === true) {
        effectDiv.classList.add("skipped", "collapsed");
        skipBtn.textContent = "unskip";
        skipBtn.classList.add("active");
      }
      effectDiv.appendChild(titleDiv);
      const contentDiv = document.createElement("div");
      contentDiv.className = "effect-content";
      const controlsDiv = document.createElement("div");
      controlsDiv.id = `controls-${effectInfo.stepIndex}`;
      controlsDiv.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 1em 1em;";
      const effectKey = `step_${effectInfo.stepIndex}`;
      const currentEffectName = effectInfo.effectKey || effectInfo.name;
      const occurrence = currentOccurrenceCount[currentEffectName];
      currentOccurrenceCount[currentEffectName]++;
      const occurrenceKey = `${currentEffectName}#${occurrence}`;
      const grouped = groupGlobalsByCategory(effectDef.globals);
      const categoryNames = Object.keys(grouped);
      const showCategoryLabels = categoryNames.length > 1;
      const hasMultipleCategories = categoryNames.length > 1;
      const openCategories = effectDef.openCategories;
      let tagBar = null;
      if (hasMultipleCategories) {
        tagBar = document.createElement("div");
        tagBar.className = "category-tag-bar";
        controlsDiv.appendChild(tagBar);
      }
      for (let catIdx = 0; catIdx < categoryNames.length; catIdx++) {
        const category = categoryNames[catIdx];
        const items = grouped[category];
        const categoryGroup = document.createElement("div");
        categoryGroup.className = "category-group";
        categoryGroup.dataset.category = category;
        const isCategoryOpen = openCategories ? openCategories.includes(category) : catIdx === 0;
        if (hasMultipleCategories) {
          if (!isCategoryOpen) {
            categoryGroup.classList.add("collapsed");
          }
          const tag = document.createElement("span");
          tag.className = "hf-tag";
          tag.textContent = category + "\u2026";
          tag.dataset.category = category;
          if (isCategoryOpen) {
            tag.style.display = "none";
          }
          tag.addEventListener("click", () => {
            categoryGroup.classList.remove("collapsed");
            tag.style.display = "none";
            const visibleTags = tagBar.querySelectorAll('.hf-tag:not([style*="display: none"])');
            if (visibleTags.length === 0) {
              tagBar.style.display = "none";
            }
          });
          tagBar.appendChild(tag);
        }
        if (showCategoryLabels) {
          const label = document.createElement("div");
          label.className = "category-label";
          if (hasMultipleCategories) {
            const closeBtn = document.createElement("span");
            closeBtn.className = "category-close tooltip";
            closeBtn.textContent = "\u2715";
            closeBtn.dataset.title = "collapse category";
            closeBtn.setAttribute("aria-label", "collapse category");
            closeBtn.addEventListener("click", () => {
              categoryGroup.classList.add("collapsed");
              const tag = tagBar.querySelector(`[data-category="${category}"]`);
              if (tag) tag.style.display = "";
              tagBar.style.display = "";
            });
            label.appendChild(closeBtn);
          }
          const labelText = document.createElement("span");
          labelText.textContent = category;
          label.appendChild(labelText);
          categoryGroup.appendChild(label);
        }
        for (let itemIdx = 0; itemIdx < items.length; itemIdx++) {
          const [key, spec] = items[itemIdx];
          const controlGroup = this._createControlGroup(
            key,
            spec,
            effectInfo,
            effectKey
          );
          if (controlGroup) {
            categoryGroup.appendChild(controlGroup);
          }
        }
        controlsDiv.appendChild(categoryGroup);
      }
      if (effectDef.externalMesh) {
        const meshSection = this._createMeshInputSection(
          effectInfo.stepIndex,
          effectDef.externalMesh,
          effectDef.builtinMeshes
        );
        controlsDiv.appendChild(meshSection);
      }
      if (controlsDiv.children.length === 0) {
        const noControlsMsg = document.createElement("div");
        noControlsMsg.className = "no-controls-message";
        noControlsMsg.textContent = "This effect has no controls.";
        noControlsMsg.style.cssText = "grid-column: 1 / -1; color: var(--color5); font-size: 0.75rem; font-style: italic; padding: 0.5rem 0; text-align: center;";
        controlsDiv.appendChild(noControlsMsg);
      }
      contentDiv.appendChild(controlsDiv);
      if (effectDef.shaders) {
        const shaderSection = this._createShaderEditorSection(effectInfo, effectDef, codeBtn);
        contentDiv.appendChild(shaderSection);
      }
      if (effectDef.externalTexture && effectDef.externalTexture !== "textTex") {
        const stepTextureId = `${effectDef.externalTexture}_step_${effectInfo.stepIndex}`;
        const hasPreviousMediaState = !!previousMediaByOccurrence[occurrenceKey];
        const mediaSection = this._createMediaInputSection(
          effectInfo.stepIndex,
          stepTextureId,
          effectDef,
          hasPreviousMediaState
          // Skip default image load if restoring
        );
        contentDiv.appendChild(mediaSection);
        if (hasPreviousMediaState) {
          this._restoreMediaFromPreviousState(
            effectInfo.stepIndex,
            previousMediaByOccurrence[occurrenceKey]
          );
        }
      }
      if (effectDef.externalTexture === "textTex") {
        this._initTextCanvas(effectInfo.stepIndex, effectKey, effectDef);
      }
      effectDiv.appendChild(contentDiv);
      this._controlsContainer.appendChild(effectDiv);
    }
    if (compiled.render) {
      const renderEffect = this._createRenderEffect(compiled.render);
      this._controlsContainer.appendChild(renderEffect);
    }
    this._updateDependentControls();
  }
  /**
   * Check if DSL structure is compatible and apply state to pipeline
   * Returns false if structure would change (caller should rebuild controls)
   * @param {string} dsl - DSL source to check compatibility against
   * @returns {boolean} True if compatible, false if structure changed
   */
  checkStructureAndApplyState(dsl) {
    if (!this._controlsContainer || !this._parsedDslStructure) {
      return false;
    }
    if (this._programState.wouldChangeStructure(dsl)) {
      return false;
    }
    if (this._automationBindingsChanged(dsl)) {
      return false;
    }
    this._programState.fromDsl(dsl);
    this._restoreMediaSizes();
    this._syncControlValuesFromState();
    return true;
  }
  /**
   * Put each loaded media source's uploaded size back into its step's imageSize
   * @private
   */
  _restoreMediaSizes() {
    this._programState.batch(() => {
      for (const [stepIndex, media] of this._mediaInputs) {
        if (!media.source || !media.size) continue;
        const effectKey = `step_${stepIndex}`;
        if (!this._programState.getEffectDef(effectKey)?.globals?.imageSize) continue;
        this._programState.setValue(effectKey, "imageSize", media.size);
      }
    });
  }
  /**
   * Sync all UI control values from programState
   * Called after DSL is parsed to update control displays without rebuilding
   * @private
   */
  _syncControlValuesFromState() {
    if (!this._controlsContainer || !this._parsedDslStructure) return;
    for (const effectInfo of this._parsedDslStructure) {
      const stepIndex = effectInfo.stepIndex;
      const effectKey = `step_${stepIndex}`;
      const values = this._programState.getStepValues(effectKey) || {};
      const effectDiv = this._controlsContainer.querySelector(
        `.shader-effect[data-step-index="${stepIndex}"]`
      );
      if (!effectDiv) continue;
      const controlGroups = effectDiv.querySelectorAll(".control-group[data-param-key]");
      for (const controlGroup of controlGroups) {
        const paramKey = controlGroup.dataset.paramKey;
        const value = values[paramKey];
        if (value === void 0) continue;
        if (value && typeof value === "object" && (value._varRef || value.type === "Oscillator" || value._ast?.type === "Oscillator" || value.type === "Midi" || value._ast?.type === "Midi" || value.type === "Audio" || value._ast?.type === "Audio")) {
          continue;
        }
        if (controlGroup._controlHandle?.setValue) {
          controlGroup._controlHandle.setValue(value);
        }
      }
    }
    this._updateDependentControls();
  }
  /**
   * Check if automation bindings changed between current state and new DSL
   * @param {string} dsl - New DSL to check
   * @returns {boolean} True if automation status of any param changed
   * @private
   */
  _automationBindingsChanged(dsl) {
    const newEffects = extractEffectsFromDsl(dsl);
    if (!newEffects || !this._parsedDslStructure) return false;
    for (let i = 0; i < newEffects.length; i++) {
      const newEffect = newEffects[i];
      const oldEffect = this._parsedDslStructure[i];
      if (!oldEffect) continue;
      const allParams = /* @__PURE__ */ new Set([
        ...Object.keys(newEffect.args || {}),
        ...Object.keys(oldEffect.args || {})
      ]);
      for (const param of allParams) {
        const newVal = newEffect.args?.[param];
        const oldVal = oldEffect.args?.[param];
        const newIsAuto = newVal && typeof newVal === "object" && (newVal.type === "Oscillator" || newVal.type === "Midi" || newVal.type === "Audio" || newVal._ast?.type === "Oscillator" || newVal._ast?.type === "Midi" || newVal._ast?.type === "Audio");
        const oldIsAuto = oldVal && typeof oldVal === "object" && (oldVal.type === "Oscillator" || oldVal.type === "Midi" || oldVal.type === "Audio" || oldVal._ast?.type === "Oscillator" || oldVal._ast?.type === "Midi" || oldVal._ast?.type === "Audio");
        if (newIsAuto !== oldIsAuto) {
          console.log(`[_automationBindingsChanged] ${oldEffect.name}.${param}: ${oldIsAuto} -> ${newIsAuto}`);
          return true;
        }
      }
    }
    return false;
  }
  /**
   * Create a write effect for a plan
   * @private
   * @param {number} planIndex - The plan index
   * @param {number} stepIndex - The step index for this write
   * @param {object} writeTarget - The write target surface
   * @param {boolean} isMidChain - Whether this is a mid-chain write (not terminal)
   */
  _createWriteEffect(planIndex, stepIndex, writeTarget, isMidChain = false) {
    const effectDiv = document.createElement("div");
    effectDiv.className = "shader-effect hf-panel";
    effectDiv.dataset.planIndex = planIndex;
    effectDiv.dataset.stepIndex = stepIndex;
    effectDiv.dataset.effectName = "write";
    if (isMidChain) {
      effectDiv.dataset.midChain = "true";
    }
    const titleDiv = document.createElement("div");
    titleDiv.className = "effect-title";
    titleDiv.textContent = "write";
    titleDiv.addEventListener("click", () => {
      effectDiv.classList.toggle("collapsed");
    });
    effectDiv.appendChild(titleDiv);
    const contentDiv = document.createElement("div");
    contentDiv.className = "effect-content";
    const controlsDiv = document.createElement("div");
    controlsDiv.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;";
    const controlGroup = document.createElement("div");
    controlGroup.className = "control-group";
    const header = document.createElement("div");
    header.className = "control-header";
    const label = document.createElement("span");
    label.className = "control-label";
    label.textContent = "surface";
    header.appendChild(label);
    controlGroup.appendChild(header);
    const surfaces = [
      { value: "none", label: "none" },
      { value: "o0", label: "o0" },
      { value: "o1", label: "o1" },
      { value: "o2", label: "o2" },
      { value: "o3", label: "o3" },
      { value: "o4", label: "o4" },
      { value: "o5", label: "o5" },
      { value: "o6", label: "o6" },
      { value: "o7", label: "o7" }
    ];
    const currentTarget = typeof writeTarget === "string" ? writeTarget : writeTarget.name;
    const handle = this._controlFactory.createSelect({
      choices: surfaces,
      value: currentTarget,
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", () => {
      const val = handle.getValue();
      if (isMidChain) {
        this._programState.setWriteStepTarget(stepIndex, val);
      } else {
        this._programState.setWriteTarget(planIndex, val);
      }
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    controlGroup.appendChild(select);
    controlsDiv.appendChild(controlGroup);
    contentDiv.appendChild(controlsDiv);
    effectDiv.appendChild(contentDiv);
    return effectDiv;
  }
  /**
   * Create a render effect for the render directive
   * @private
   * @param {string} renderTarget - The render target surface (e.g., 'o0')
   */
  _createRenderEffect(renderTarget) {
    const effectDiv = document.createElement("div");
    effectDiv.className = "shader-effect hf-panel";
    effectDiv.dataset.effectName = "render";
    const titleDiv = document.createElement("div");
    titleDiv.className = "effect-title";
    titleDiv.textContent = "render";
    titleDiv.addEventListener("click", () => {
      effectDiv.classList.toggle("collapsed");
    });
    effectDiv.appendChild(titleDiv);
    const contentDiv = document.createElement("div");
    contentDiv.className = "effect-content";
    const controlsDiv = document.createElement("div");
    controlsDiv.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;";
    const controlGroup = document.createElement("div");
    controlGroup.className = "control-group";
    const header = document.createElement("div");
    header.className = "control-header";
    const label = document.createElement("span");
    label.className = "control-label";
    label.textContent = "surface";
    header.appendChild(label);
    controlGroup.appendChild(header);
    const surfaces = [
      { value: "o0", label: "o0" },
      { value: "o1", label: "o1" },
      { value: "o2", label: "o2" },
      { value: "o3", label: "o3" },
      { value: "o4", label: "o4" },
      { value: "o5", label: "o5" },
      { value: "o6", label: "o6" },
      { value: "o7", label: "o7" }
    ];
    const currentTarget = typeof renderTarget === "string" ? renderTarget : renderTarget.name;
    const handle = this._controlFactory.createSelect({
      choices: surfaces,
      value: currentTarget,
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", () => {
      this._programState.setRenderTarget(handle.getValue());
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    controlGroup.appendChild(select);
    controlsDiv.appendChild(controlGroup);
    contentDiv.appendChild(controlsDiv);
    effectDiv.appendChild(contentDiv);
    return effectDiv;
  }
  /**
   * Create a read effect for a step
   * @private
   * @param {number} stepIndex - The step index
   * @param {object} readSource - The read source surface
   */
  _createReadEffect(stepIndex, readSource) {
    const effectDiv = document.createElement("div");
    effectDiv.className = "shader-effect hf-panel";
    effectDiv.dataset.stepIndex = stepIndex;
    effectDiv.dataset.effectName = "read";
    const titleDiv = document.createElement("div");
    titleDiv.className = "effect-title";
    const titleText = document.createElement("span");
    titleText.className = "effect-title-text";
    titleText.textContent = "read";
    titleDiv.appendChild(titleText);
    const spacer = document.createElement("span");
    spacer.style.flex = "1";
    titleDiv.appendChild(spacer);
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "hf-action-btn tooltip";
    deleteBtn.textContent = "delete";
    deleteBtn.dataset.title = "Remove this read from the pipeline";
    deleteBtn.setAttribute("aria-label", "Remove this read from the pipeline");
    deleteBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this._deleteStepAtIndex(stepIndex);
    });
    titleDiv.appendChild(deleteBtn);
    const skipBtn = document.createElement("button");
    skipBtn.className = "hf-action-btn tooltip";
    skipBtn.textContent = "skip";
    skipBtn.dataset.title = "Skip this read in the pipeline";
    skipBtn.setAttribute("aria-label", "Skip this read in the pipeline");
    skipBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const isSkipped = effectDiv.classList.toggle("skipped");
      skipBtn.textContent = isSkipped ? "unskip" : "skip";
      skipBtn.classList.toggle("active", isSkipped);
      if (isSkipped) {
        effectDiv.classList.add("collapsed");
      } else {
        effectDiv.classList.remove("collapsed");
      }
      await this._toggleStepSkipAtIndex(stepIndex, isSkipped);
    });
    titleDiv.appendChild(skipBtn);
    titleDiv.addEventListener("click", () => {
      if (effectDiv.classList.contains("skipped")) {
        return;
      }
      effectDiv.classList.toggle("collapsed");
    });
    effectDiv.appendChild(titleDiv);
    const contentDiv = document.createElement("div");
    contentDiv.className = "effect-content";
    const controlsDiv = document.createElement("div");
    controlsDiv.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;";
    const controlGroup = document.createElement("div");
    controlGroup.className = "control-group";
    const header = document.createElement("div");
    header.className = "control-header";
    const label = document.createElement("span");
    label.className = "control-label";
    label.textContent = "surface";
    header.appendChild(label);
    controlGroup.appendChild(header);
    const surfaces = [
      { value: "none", label: "none" },
      { value: "o0", label: "o0" },
      { value: "o1", label: "o1" },
      { value: "o2", label: "o2" },
      { value: "o3", label: "o3" },
      { value: "o4", label: "o4" },
      { value: "o5", label: "o5" },
      { value: "o6", label: "o6" },
      { value: "o7", label: "o7" }
    ];
    const currentSource = typeof readSource === "string" ? readSource : readSource.name;
    const handle = this._controlFactory.createSelect({
      choices: surfaces,
      value: currentSource,
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", () => {
      this._programState.setReadSource(stepIndex, handle.getValue());
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    controlGroup.appendChild(select);
    controlsDiv.appendChild(controlGroup);
    contentDiv.appendChild(controlsDiv);
    effectDiv.appendChild(contentDiv);
    return effectDiv;
  }
  /**
   * Create a read3d effect for a step
   * @private
   * @param {number} stepIndex - The step index
   * @param {object} read3dSource - The read3d source containing tex3d and geo
   */
  _createRead3dEffect(stepIndex, read3dSource) {
    const effectDiv = document.createElement("div");
    effectDiv.className = "shader-effect hf-panel";
    effectDiv.dataset.stepIndex = stepIndex;
    effectDiv.dataset.effectName = "read3d";
    const titleDiv = document.createElement("div");
    titleDiv.className = "effect-title";
    const titleText = document.createElement("span");
    titleText.className = "effect-title-text";
    titleText.textContent = "read3d";
    titleDiv.appendChild(titleText);
    const spacer = document.createElement("span");
    spacer.style.flex = "1";
    titleDiv.appendChild(spacer);
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "hf-action-btn tooltip";
    deleteBtn.textContent = "delete";
    deleteBtn.dataset.title = "Remove this read3d from the pipeline";
    deleteBtn.setAttribute("aria-label", "Remove this read3d from the pipeline");
    deleteBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this._deleteStepAtIndex(stepIndex);
    });
    titleDiv.appendChild(deleteBtn);
    const skipBtn = document.createElement("button");
    skipBtn.className = "hf-action-btn tooltip";
    skipBtn.textContent = "skip";
    skipBtn.dataset.title = "Skip this read3d in the pipeline";
    skipBtn.setAttribute("aria-label", "Skip this read3d in the pipeline");
    skipBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const isSkipped = effectDiv.classList.toggle("skipped");
      skipBtn.textContent = isSkipped ? "unskip" : "skip";
      skipBtn.classList.toggle("active", isSkipped);
      if (isSkipped) {
        effectDiv.classList.add("collapsed");
      } else {
        effectDiv.classList.remove("collapsed");
      }
      await this._toggleStepSkipAtIndex(stepIndex, isSkipped);
    });
    titleDiv.appendChild(skipBtn);
    titleDiv.addEventListener("click", () => {
      if (effectDiv.classList.contains("skipped")) {
        return;
      }
      effectDiv.classList.toggle("collapsed");
    });
    effectDiv.appendChild(titleDiv);
    const contentDiv = document.createElement("div");
    contentDiv.className = "effect-content";
    const controlsDiv = document.createElement("div");
    controlsDiv.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;";
    const volGroup = document.createElement("div");
    volGroup.className = "control-group";
    const volHeader = document.createElement("div");
    volHeader.className = "control-header";
    const volLabel = document.createElement("span");
    volLabel.className = "control-label";
    volLabel.textContent = "volume";
    volHeader.appendChild(volLabel);
    volGroup.appendChild(volHeader);
    const volumes = [
      { value: "none", label: "none" },
      { value: "vol0", label: "vol0" },
      { value: "vol1", label: "vol1" },
      { value: "vol2", label: "vol2" },
      { value: "vol3", label: "vol3" },
      { value: "vol4", label: "vol4" },
      { value: "vol5", label: "vol5" },
      { value: "vol6", label: "vol6" },
      { value: "vol7", label: "vol7" }
    ];
    const currentVol = read3dSource.tex3d?.name || "vol0";
    const volHandle = this._controlFactory.createSelect({
      choices: volumes,
      value: currentVol,
      className: "hf-input"
    });
    const volSelect = volHandle.element;
    volSelect.addEventListener("change", () => {
      this._programState.setRead3dVolume(stepIndex, volHandle.getValue());
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    volGroup.appendChild(volSelect);
    controlsDiv.appendChild(volGroup);
    const geoGroup = document.createElement("div");
    geoGroup.className = "control-group";
    const geoHeader = document.createElement("div");
    geoHeader.className = "control-header";
    const geoLabel = document.createElement("span");
    geoLabel.className = "control-label";
    geoLabel.textContent = "geometry";
    geoHeader.appendChild(geoLabel);
    geoGroup.appendChild(geoHeader);
    const geometries = [
      { value: "none", label: "none" },
      { value: "geo0", label: "geo0" },
      { value: "geo1", label: "geo1" },
      { value: "geo2", label: "geo2" },
      { value: "geo3", label: "geo3" },
      { value: "geo4", label: "geo4" },
      { value: "geo5", label: "geo5" },
      { value: "geo6", label: "geo6" },
      { value: "geo7", label: "geo7" }
    ];
    const currentGeo = read3dSource.geo?.name || "geo0";
    const geoHandle = this._controlFactory.createSelect({
      choices: geometries,
      value: currentGeo,
      className: "hf-input"
    });
    const geoSelect = geoHandle.element;
    geoSelect.addEventListener("change", () => {
      this._programState.setRead3dGeometry(stepIndex, geoHandle.getValue());
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    geoGroup.appendChild(geoSelect);
    controlsDiv.appendChild(geoGroup);
    contentDiv.appendChild(controlsDiv);
    effectDiv.appendChild(contentDiv);
    return effectDiv;
  }
  /**
   * Create a write3d effect for a step
   * @private
   * @param {number} planIndex - The plan index
   * @param {number} stepIndex - The step index for this write3d
   * @param {object} write3dArgs - The write3d args containing tex3d and geo
   * @param {boolean} isMidChain - Whether this is a mid-chain write3d (not terminal)
   */
  _createWrite3dEffect(planIndex, stepIndex, write3dArgs, isMidChain = false) {
    const effectDiv = document.createElement("div");
    effectDiv.className = "shader-effect hf-panel";
    effectDiv.dataset.planIndex = planIndex;
    effectDiv.dataset.stepIndex = stepIndex;
    effectDiv.dataset.effectName = "write3d";
    if (isMidChain) {
      effectDiv.dataset.midChain = "true";
    }
    const titleDiv = document.createElement("div");
    titleDiv.className = "effect-title";
    titleDiv.textContent = "write3d";
    titleDiv.addEventListener("click", () => {
      effectDiv.classList.toggle("collapsed");
    });
    effectDiv.appendChild(titleDiv);
    const contentDiv = document.createElement("div");
    contentDiv.className = "effect-content";
    const controlsDiv = document.createElement("div");
    controlsDiv.style.cssText = "display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;";
    const volGroup = document.createElement("div");
    volGroup.className = "control-group";
    const volHeader = document.createElement("div");
    volHeader.className = "control-header";
    const volLabel = document.createElement("span");
    volLabel.className = "control-label";
    volLabel.textContent = "volume";
    volHeader.appendChild(volLabel);
    volGroup.appendChild(volHeader);
    const volumes = [
      { value: "none", label: "none" },
      { value: "vol0", label: "vol0" },
      { value: "vol1", label: "vol1" },
      { value: "vol2", label: "vol2" },
      { value: "vol3", label: "vol3" },
      { value: "vol4", label: "vol4" },
      { value: "vol5", label: "vol5" },
      { value: "vol6", label: "vol6" },
      { value: "vol7", label: "vol7" }
    ];
    const currentVol = write3dArgs.tex3d?.name || "vol0";
    const volHandle = this._controlFactory.createSelect({
      choices: volumes,
      value: currentVol,
      className: "hf-input"
    });
    const volSelect = volHandle.element;
    volSelect.addEventListener("change", () => {
      this._programState.setWrite3dVolume(stepIndex, volHandle.getValue());
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    volGroup.appendChild(volSelect);
    controlsDiv.appendChild(volGroup);
    const geoGroup = document.createElement("div");
    geoGroup.className = "control-group";
    const geoHeader = document.createElement("div");
    geoHeader.className = "control-header";
    const geoLabel = document.createElement("span");
    geoLabel.className = "control-label";
    geoLabel.textContent = "geometry";
    geoHeader.appendChild(geoLabel);
    geoGroup.appendChild(geoHeader);
    const geometries = [
      { value: "none", label: "none" },
      { value: "geo0", label: "geo0" },
      { value: "geo1", label: "geo1" },
      { value: "geo2", label: "geo2" },
      { value: "geo3", label: "geo3" },
      { value: "geo4", label: "geo4" },
      { value: "geo5", label: "geo5" },
      { value: "geo6", label: "geo6" },
      { value: "geo7", label: "geo7" }
    ];
    const currentGeo = write3dArgs.geo?.name || "geo0";
    const geoHandle = this._controlFactory.createSelect({
      choices: geometries,
      value: currentGeo,
      className: "hf-input"
    });
    const geoSelect = geoHandle.element;
    geoSelect.addEventListener("change", () => {
      this._programState.setWrite3dGeometry(stepIndex, geoHandle.getValue());
      this._onControlChange();
      if (this._onRequestRecompileCallback) {
        this._onRequestRecompileCallback();
      }
    });
    geoGroup.appendChild(geoSelect);
    controlsDiv.appendChild(geoGroup);
    contentDiv.appendChild(controlsDiv);
    effectDiv.appendChild(contentDiv);
    return effectDiv;
  }
  /**
   * Delete a step from the pipeline by its global step index.
   * Extracted for reuse by effects.
   * @private
   * @param {number} targetStepIndex - The global step index to delete
   */
  async _deleteStepAtIndex(targetStepIndex) {
    const result = this._programState.deleteStep(targetStepIndex);
    if (!result.success) {
      this.showStatus(`cannot delete: ${result.error}`, "error");
      return;
    }
    if (result.deletedSurfaceName && this._renderer.pipeline) {
      this._renderer.pipeline.clearSurface(result.deletedSurfaceName);
    }
    this.setDsl(result.newDsl);
    this._renderer.currentDsl = result.newDsl;
    this.createEffectControlsFromState();
    await this._recompilePipeline();
  }
  /**
   * Toggle the skip state of a step by its global step index.
   * @private
   * @param {number} targetStepIndex - The global step index to toggle
   * @param {boolean} isSkipped - Whether the step should be skipped
   */
  async _toggleStepSkipAtIndex(targetStepIndex, isSkipped) {
    const effectKey = `step_${targetStepIndex}`;
    this._programState.setValue(effectKey, "_skip", isSkipped);
    this._updateDslFromEffectParams();
    await this._recompilePipeline();
  }
  /**
   * Create the shader editor section for an effect
   * @private
   * @param {object} effectInfo - Effect info
   * @param {object} effectDef - Effect definition
   * @param {HTMLButtonElement} toggleBtn - The code button in the title bar that toggles visibility
   */
  _createShaderEditorSection(effectInfo, effectDef, toggleBtn) {
    const section = document.createElement("div");
    section.className = "shader-editor-section";
    section.style.cssText = "display: none; margin-top: 0.75rem; padding-top: 0.75rem;";
    const programNames = Object.keys(effectDef.shaders);
    let programHandle = null;
    if (programNames.length > 1) {
      const choices = programNames.map((name) => ({ value: name, label: name }));
      programHandle = this._controlFactory.createSelect({
        choices,
        value: programNames[0],
        className: "hf-input"
      });
      const programSelect = programHandle.element;
      programSelect.style.cssText = "margin-bottom: 0.5rem;";
      section.appendChild(programSelect);
      programSelect.addEventListener("change", () => {
        this._updateShaderEditorContent(effectInfo, effectDef, programHandle.getValue(), section);
      });
    }
    const textarea = document.createElement("textarea");
    textarea.className = "shader-source-editor";
    textarea.name = "shader-source";
    textarea.spellcheck = false;
    textarea.style.cssText = "width: 100%; min-height: 200px; resize: vertical; background: color-mix(in srgb, var(--color1) 60%, transparent 40%); border: 1px solid color-mix(in srgb, var(--accent3) 25%, transparent 75%); border-radius: var(--ui-corner-radius-small); font-family: var(--hf-font-family-mono); font-size: 0.625rem; line-height: 1.4; color: var(--color5); padding: 0.5rem; box-sizing: border-box;";
    section.appendChild(textarea);
    const btnContainer = document.createElement("div");
    btnContainer.style.cssText = "display: flex; gap: 0.5rem; margin-top: 0.5rem;";
    section.appendChild(btnContainer);
    const applyBtn = document.createElement("button");
    applyBtn.textContent = "apply shader";
    applyBtn.style.cssText = "flex: 1; padding: 0.375rem 0.75rem; background: color-mix(in srgb, var(--accent3) 30%, transparent 70%); border: 1px solid color-mix(in srgb, var(--accent3) 50%, transparent 50%); border-radius: var(--ui-corner-radius-small); color: var(--color6); font-family: var(--hf-font-family); font-size: 0.6875rem; font-weight: 600; cursor: pointer;";
    btnContainer.appendChild(applyBtn);
    const resetBtn = document.createElement("button");
    resetBtn.textContent = "reset to original";
    resetBtn.style.cssText = "flex: 1; padding: 0.375rem 0.75rem; background: transparent; border: 1px solid color-mix(in srgb, var(--accent3) 30%, transparent 70%); border-radius: var(--ui-corner-radius-small); color: var(--color5); font-family: var(--hf-font-family); font-size: 0.6875rem; font-weight: 600; cursor: pointer;";
    btnContainer.appendChild(resetBtn);
    if (toggleBtn) {
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isVisible = section.style.display !== "none";
        section.style.display = isVisible ? "none" : "block";
        toggleBtn.textContent = isVisible ? "code" : "hide";
        toggleBtn.classList.toggle("active", !isVisible);
        if (!isVisible) {
          const programName = programHandle ? programHandle.getValue() : programNames[0];
          this._updateShaderEditorContent(effectInfo, effectDef, programName, section);
        }
      });
    }
    applyBtn.addEventListener("click", () => {
      const programName = programHandle ? programHandle.getValue() : programNames[0];
      const backend = this._renderer.backend;
      const source = textarea.value;
      this._applyShaderOverride(effectInfo.stepIndex, programName, backend, source, effectDef);
    });
    resetBtn.addEventListener("click", () => {
      const programName = programNames.length > 1 ? section.querySelector("select")?.value : programNames[0];
      this._resetShaderOverride(effectInfo.stepIndex, programName);
      this._updateShaderEditorContent(effectInfo, effectDef, programName, section);
    });
    return section;
  }
  /**
   * Update the shader editor content for a specific program and backend
   * @private
   */
  _updateShaderEditorContent(effectInfo, effectDef, programName, container) {
    const textarea = container.querySelector("textarea");
    const backend = this._renderer.backend;
    const override = this._shaderOverrides[effectInfo.stepIndex]?.[programName];
    let source = "";
    if (override) {
      if (backend === "wgsl" && override.wgsl) {
        source = override.wgsl;
      } else if (override.glsl) {
        source = override.glsl;
      } else if (override.fragment) {
        source = override.fragment;
      }
    }
    if (!source) {
      const shaders = effectDef.shaders[programName];
      if (shaders) {
        if (backend === "wgsl" && shaders.wgsl) {
          source = shaders.wgsl;
        } else if (shaders.glsl) {
          source = shaders.glsl;
        } else if (shaders.fragment) {
          source = shaders.fragment;
        }
      }
    }
    textarea.value = source || "// No shader source available";
  }
  /**
   * Apply a shader override for a step
   * @private
   */
  _applyShaderOverride(stepIndex, programName, backend, source, effectDef) {
    if (!this._shaderOverrides[stepIndex]) {
      this._shaderOverrides[stepIndex] = {};
    }
    const originalShaders = effectDef.shaders[programName] || {};
    const override = { ...originalShaders };
    if (backend === "wgsl") {
      override.wgsl = source;
    } else {
      if (originalShaders.glsl) {
        override.glsl = source;
      } else if (originalShaders.fragment) {
        override.fragment = source;
      } else {
        override.glsl = source;
      }
    }
    this._shaderOverrides[stepIndex][programName] = override;
    this._recompileWithShaderOverrides();
  }
  /**
   * Reset a shader override to original
   * @private
   */
  _resetShaderOverride(stepIndex, programName) {
    if (this._shaderOverrides[stepIndex]) {
      delete this._shaderOverrides[stepIndex][programName];
      if (Object.keys(this._shaderOverrides[stepIndex]).length === 0) {
        delete this._shaderOverrides[stepIndex];
      }
    }
    this._recompileWithShaderOverrides();
  }
  /**
   * Recompile the pipeline with current shader overrides
   * @private
   */
  async _recompileWithShaderOverrides() {
    const dsl = this.getDsl();
    if (!dsl) return;
    try {
      await this._renderer.compile(dsl, {
        shaderOverrides: this._shaderOverrides
      });
      this.showStatus("shader applied", "success");
    } catch (err) {
      console.error("Shader compilation failed:", this.formatCompilationError(err));
      this.showStatus("shader error: " + this.formatCompilationError(err), "error");
    }
  }
  /**
   * Recompile the pipeline after a structural change (e.g., _skip toggle)
   * @private
   */
  async _recompilePipeline() {
    const dsl = this.getDsl();
    if (!dsl) return;
    const request = this._recompileRequest = /* @__PURE__ */ Symbol();
    try {
      await this._renderer.compile(dsl, {
        shaderOverrides: this._shaderOverrides
      });
      if (this._recompileRequest !== request) return;
      if (!this.checkStructureAndApplyState(dsl)) {
        this.loadDslAndCreateControls(dsl);
      }
      this.showStatus("pipeline updated", "success");
    } catch (err) {
      if (this._recompileRequest !== request) return;
      console.error("Pipeline compilation failed:", this.formatCompilationError(err));
      this.showStatus("compilation error: " + this.formatCompilationError(err), "error");
    }
  }
  /**
   * Create a control group for a parameter
   * @private
   */
  _createControlGroup(key, spec, effectInfo, effectKey) {
    if (spec.ui?.control === false || spec.ui?.hidden === true) {
      return null;
    }
    const controlGroup = document.createElement("div");
    controlGroup.className = "control-group";
    controlGroup.dataset.paramKey = key;
    const label = document.createElement("span");
    label.className = "control-label";
    label.textContent = spec.ui?.label || key;
    if (spec.ui?.hint) {
      label.classList.add("tooltip");
      label.dataset.title = spec.ui.hint;
    }
    controlGroup.appendChild(label);
    if (spec.ui?.enabledBy) {
      this._dependentControls.push({
        element: controlGroup,
        effectKey,
        paramKey: key,
        enabledBy: spec.ui.enabledBy
      });
    }
    let value;
    const preservedValue = this._programState.getValue(effectKey, key);
    if (preservedValue !== void 0) {
      value = preservedValue;
    } else if (effectInfo.args[key] !== void 0) {
      value = effectInfo.args[key];
    } else {
      value = cloneParamValue(spec.default);
    }
    const rawKwarg = effectInfo.rawKwargs?.[key];
    const automationValue = value && typeof value === "object" ? value : effectInfo.args?.[key];
    const isAutomated = automationValue && typeof automationValue === "object" && (automationValue._varRef || automationValue.type === "Oscillator" || automationValue.type === "Midi" || automationValue.type === "Audio" || automationValue._ast?.type === "Oscillator" || automationValue._ast?.type === "Midi" || automationValue._ast?.type === "Audio") || rawKwarg && typeof rawKwarg === "object" && (rawKwarg.type === "Oscillator" || rawKwarg.type === "Midi" || rawKwarg.type === "Audio");
    if (isAutomated) {
      if (rawKwarg && rawKwarg.type === "Ident") {
        this._programState.setValue(effectKey, key, { _varRef: rawKwarg.name });
      }
      const autoLabel = document.createElement("span");
      autoLabel.className = "control-value";
      autoLabel.textContent = " automatic";
      autoLabel.style.fontStyle = "italic";
      autoLabel.style.opacity = "0.7";
      controlGroup.appendChild(autoLabel);
      return controlGroup;
    }
    this._programState.setValue(effectKey, key, value);
    if (spec.ui?.control === "button") {
      this._createButtonControl(controlGroup, key, spec);
    } else if (spec.ui?.control === "checkbox" || spec.type === "boolean") {
      this._createBooleanControl(controlGroup, key, value, effectKey);
    } else if (spec.ui?.control === "color" || spec.type === "vec4") {
      this._createColorControl(controlGroup, key, value, effectKey, spec);
    } else if (spec.type === "vec2") {
      this._createVector2dControl(controlGroup, key, value, effectKey, spec);
    } else if (spec.type === "vec3") {
      this._createVector3dControl(controlGroup, key, value, effectKey, spec);
    } else if (spec.choices) {
      this._createChoicesControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.enum && spec.type === "int") {
      this._createEnumIntControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "member") {
      this._createMemberControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "float" || spec.type === "int") {
      this._createSliderControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "surface") {
      this._createSurfaceControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "volume") {
      this._createVolumeControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "geometry") {
      this._createGeometryControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "string") {
      this._createStringControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "enum") {
      this._createEnumControl(controlGroup, key, spec, value, effectKey);
    } else if (spec.type === "color") {
      this._createHexColorControl(controlGroup, key, spec, value, effectKey);
    }
    return controlGroup;
  }
  /** @private */
  _createBooleanControl(container, key, value, effectKey) {
    const handle = this._controlFactory.createToggle({
      value: !!value
    });
    const toggle = handle.element;
    toggle.addEventListener("change", () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._onControlChange();
    });
    container.appendChild(toggle);
    container._controlHandle = handle;
  }
  /**
   * Create a momentary button control for boolean uniforms
   * Button sets uniform to true, then resets to false after one frame
   * @private
   */
  _createButtonControl(container, key, spec) {
    const handle = this._controlFactory.createButton({
      label: spec.ui?.buttonLabel || "reset",
      className: "hf-action-btn tooltip",
      title: spec.ui?.label || key
    });
    const button = handle.element;
    button.dataset.buttonType = spec.ui?.buttonLabel || "reset";
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      const pipeline = this._renderer.pipeline;
      if (!pipeline) {
        return;
      }
      const uniformName = spec.uniform || key;
      pipeline.globalUniforms[uniformName] = true;
      if (pipeline.graph && pipeline.graph.passes) {
        for (const pass of pipeline.graph.passes) {
          if (pass.uniforms) {
            pass.uniforms[uniformName] = true;
          }
        }
      }
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            pipeline.globalUniforms[uniformName] = false;
            if (pipeline.graph && pipeline.graph.passes) {
              for (const pass of pipeline.graph.passes) {
                if (pass.uniforms) {
                  pass.uniforms[uniformName] = false;
                }
              }
            }
          });
        });
      });
    });
    container.appendChild(button);
    container._controlHandle = handle;
  }
  /** @private */
  _createChoicesControl(container, key, spec, value, effectKey) {
    for (const name of Object.keys(spec.choices)) {
      if (name.endsWith(":")) continue;
      if (name.includes(" ")) {
        console.warn(`[Noisemaker] Deprecated: spaces in enum key "${name}" for "${key}". Use camelCase instead.`);
      }
    }
    const choices = [];
    Object.entries(spec.choices).forEach(([name, val]) => {
      if (name.endsWith(":")) return;
      choices.push({
        value: val,
        label: name,
        data: { paramValue: JSON.stringify(val) }
      });
    });
    const handle = this._controlFactory.createSelect({
      choices,
      value,
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._onControlChange();
    });
    container.appendChild(select);
    container._controlHandle = handle;
  }
  /** @private */
  _createEnumIntControl(container, key, spec, value, effectKey) {
    const enumPath = spec.enum;
    const parts = enumPath.split(".");
    let node = this._renderer.enums;
    for (const part of parts) {
      if (node && node[part]) {
        node = node[part];
      } else {
        node = null;
        break;
      }
    }
    if (node && typeof node === "object") {
      const choices = [];
      Object.entries(node).forEach(([name, val]) => {
        const numVal = val && typeof val === "object" && "value" in val ? val.value : val;
        choices.push({ value: numVal, label: name });
      });
      const handle = this._controlFactory.createSelect({
        choices,
        value,
        className: "hf-input"
      });
      const select = handle.element;
      select.addEventListener("change", () => {
        this._programState.setValue(effectKey, key, parseInt(handle.getValue(), 10));
        this._onControlChange();
      });
      container.appendChild(select);
      container._controlHandle = handle;
    } else {
      const handle = this._controlFactory.createSlider({
        value,
        min: spec.min || 0,
        max: spec.max || 10,
        step: 1
      });
      const slider = handle.element;
      slider.addEventListener("change", () => {
        this._programState.setValue(effectKey, key, parseInt(handle.getValue(), 10));
        this._onControlChange();
      });
      container.appendChild(slider);
      container._controlHandle = handle;
    }
  }
  /** @private */
  _createMemberControl(container, key, spec, value, effectKey) {
    let enumPath = spec.enum || spec.enumPath;
    if (!enumPath && typeof spec.default === "string") {
      const parts = spec.default.split(".");
      if (parts.length > 1) {
        enumPath = parts.slice(0, -1).join(".");
      }
    }
    if (enumPath) {
      const parts = enumPath.split(".");
      let node = this._renderer.enums;
      for (const part of parts) {
        if (node && node[part]) {
          node = node[part];
        } else {
          node = null;
          break;
        }
      }
      if (node) {
        const choices = [];
        const enumEntries = [];
        Object.keys(node).forEach((k) => {
          const fullPath = `${enumPath}.${k}`;
          const enumEntry = node[k];
          const numericValue = enumEntry && typeof enumEntry === "object" && "value" in enumEntry ? enumEntry.value : enumEntry;
          choices.push({
            value: fullPath,
            label: k,
            data: { enumValue: numericValue }
          });
          enumEntries.push({ path: fullPath, numericValue });
        });
        let initialValue = choices[0]?.value;
        for (const entry of enumEntries) {
          if (entry.numericValue === value || entry.path === value) {
            initialValue = entry.path;
            break;
          }
        }
        this._programState.setValue(effectKey, key, initialValue);
        const handle = this._controlFactory.createSelect({
          choices,
          value: initialValue,
          className: "hf-input"
        });
        const select = handle.element;
        select.addEventListener("change", () => {
          this._programState.setValue(effectKey, key, handle.getValue());
          this._onControlChange();
        });
        container.appendChild(select);
        container._controlHandle = {
          element: select,
          getValue: handle.getValue,
          setValue: (v) => {
            for (const entry of enumEntries) {
              if (entry.numericValue === v || entry.path === v) {
                handle.setValue(entry.path);
                return;
              }
            }
            handle.setValue(v);
          }
        };
      }
    }
  }
  /** @private */
  _createSliderControl(container, key, spec, value, effectKey) {
    const isInt = spec.type === "int";
    const formatVal = (v) => isInt ? v : Number(v).toFixed(2);
    const handle = this._controlFactory.createSlider({
      value: value !== null ? value : spec.min !== void 0 ? spec.min : 0,
      min: spec.min !== void 0 ? spec.min : 0,
      max: spec.max !== void 0 ? spec.max : 100,
      step: spec.step !== void 0 ? spec.step : isInt ? 1 : 0.01,
      className: "control-slider"
    });
    const slider = handle.element;
    container.appendChild(slider);
    const hasBuiltInDisplay = slider.tagName === "SLIDER-VALUE";
    let valueDisplayHandle = null;
    if (!hasBuiltInDisplay) {
      valueDisplayHandle = this._controlFactory.createValueDisplay({
        value: value !== null ? formatVal(value) : "",
        className: "control-value"
      });
      container.appendChild(valueDisplayHandle.element);
    }
    slider.addEventListener("input", () => {
      const numVal = isInt ? parseInt(handle.getValue()) : parseFloat(handle.getValue());
      if (valueDisplayHandle) valueDisplayHandle.setValue(formatVal(numVal));
      this._programState.setValue(effectKey, key, numVal);
      this._syncTextInputsFromParams();
    });
    slider.addEventListener("change", () => {
      this._onControlChange();
    });
    container._controlHandle = {
      element: slider,
      getValue: () => isInt ? parseInt(handle.getValue()) : parseFloat(handle.getValue()),
      setValue: (v) => {
        handle.setValue(v);
        if (valueDisplayHandle) valueDisplayHandle.setValue(formatVal(v));
      }
    };
    container._valueDisplayHandle = valueDisplayHandle;
  }
  /** @private */
  _createColorControl(container, key, value, effectKey, spec) {
    const isVec4 = spec?.type === "vec4";
    let colorArray;
    if (Array.isArray(value)) {
      colorArray = value;
    } else if (typeof value === "string" && value.startsWith("#")) {
      const hex = value.slice(1);
      colorArray = [
        parseInt(hex.slice(0, 2), 16) / 255,
        parseInt(hex.slice(2, 4), 16) / 255,
        parseInt(hex.slice(4, 6), 16) / 255
      ];
    } else {
      colorArray = [0, 0, 0];
    }
    const handle = this._controlFactory.createColorPicker({
      value: colorArray,
      hasAlpha: isVec4,
      className: "control-color"
    });
    const colorInput = handle.element;
    colorInput.addEventListener("input", () => {
      const colorVal = handle.getValue();
      if (isVec4) {
        const currentVal = this._programState.getValue(effectKey, key);
        const a = Array.isArray(currentVal) && currentVal.length >= 4 && typeof currentVal[3] === "number" ? currentVal[3] : 1;
        this._programState.setValue(effectKey, key, [colorVal[0], colorVal[1], colorVal[2], a]);
      } else {
        this._programState.setValue(effectKey, key, colorVal);
      }
      this._onControlChange();
    });
    container.appendChild(colorInput);
    container._controlHandle = handle;
  }
  /**
   * Create a vector2d control for vec2 parameters.
   * @private
   */
  _createVector2dControl(container, key, value, effectKey, spec) {
    const val = Array.isArray(value) ? value : [0, 0];
    const handle = this._controlFactory.createVector2dPicker({
      value: val,
      min: spec.min,
      max: spec.max,
      step: spec.step
    });
    handle.element.addEventListener("input", () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._onControlChange();
    });
    container.appendChild(handle.element);
    container._controlHandle = handle;
  }
  /**
   * Create a vector3d control for vec3 parameters (direction, position, etc.).
   * @private
   */
  _createVector3dControl(container, key, value, effectKey, spec) {
    const val = Array.isArray(value) ? value : [0, 0, 0];
    const handle = this._controlFactory.createVector3dPicker({
      value: val,
      min: spec.min,
      max: spec.max,
      step: spec.step
    });
    handle.element.addEventListener("input", () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._onControlChange();
    });
    container.appendChild(handle.element);
    container._controlHandle = handle;
  }
  /** @private */
  _createSurfaceControl(container, key, spec, value, effectKey) {
    const surfaces = [
      { value: "none", label: "none" },
      { value: "o0", label: "o0" },
      { value: "o1", label: "o1" },
      { value: "o2", label: "o2" },
      { value: "o3", label: "o3" },
      { value: "o4", label: "o4" },
      { value: "o5", label: "o5" },
      { value: "o6", label: "o6" },
      { value: "o7", label: "o7" }
    ];
    let currentSurface = spec.default || "o1";
    if (value?.kind === "temp") {
      currentSurface = value;
      surfaces.unshift({ value, label: "inline" });
    } else if (value && typeof value === "object" && value.name) {
      currentSurface = value.name;
    } else if (typeof value === "string") {
      const match = value.match(/read\(([^)]+)\)|^(o[0-7])$/);
      if (match) {
        currentSurface = match[1] || match[2];
      } else if (value) {
        currentSurface = value;
      }
    }
    const handle = this._controlFactory.createSelect({
      choices: surfaces,
      value: currentSurface,
      className: "hf-input"
    });
    const select = handle.element;
    const surfaceValue = (val) => val?.kind === "temp" || val === "none" ? val : `read(${val})`;
    select.addEventListener("change", async () => {
      const val = handle.getValue();
      this._programState.setValue(effectKey, key, surfaceValue(val));
      this._updateDslFromEffectParams();
      await this._recompilePipeline();
      this._updateDependentControls();
    });
    container.appendChild(select);
    container._controlHandle = {
      element: select,
      getValue: () => {
        const val = handle.getValue();
        return surfaceValue(val);
      },
      setValue: (v) => {
        let surfaceId = v;
        if (v?.kind === "temp") {
          const inline = surfaces.findIndex((choice) => choice.value?.kind === "temp");
          if (inline >= 0) surfaces[inline] = { value: v, label: "inline" };
          else surfaces.unshift({ value: v, label: "inline" });
          handle.setChoices?.(surfaces);
        } else if (v && typeof v === "object" && v.name) {
          surfaceId = v.name;
        } else if (typeof v === "string") {
          const match = v.match(/read\(([^)]+)\)|^(o[0-7])$/);
          if (match) surfaceId = match[1] || match[2];
        }
        handle.setValue(surfaceId || "none");
      }
    };
  }
  /** @private */
  _createVolumeControl(container, key, spec, value, effectKey) {
    const volumes = [
      { value: "none", label: "none" },
      { value: "vol0", label: "vol0" },
      { value: "vol1", label: "vol1" },
      { value: "vol2", label: "vol2" },
      { value: "vol3", label: "vol3" },
      { value: "vol4", label: "vol4" },
      { value: "vol5", label: "vol5" },
      { value: "vol6", label: "vol6" },
      { value: "vol7", label: "vol7" }
    ];
    let currentVolume = spec.default || "vol0";
    if (value && typeof value === "object" && value.name) {
      currentVolume = value.name;
    } else if (typeof value === "string") {
      const match = value.match(/^(vol[0-7])$/);
      if (match) {
        currentVolume = match[1];
      } else if (value) {
        currentVolume = value;
      }
    }
    const handle = this._controlFactory.createSelect({
      choices: volumes,
      value: currentVolume,
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", async () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._updateDslFromEffectParams();
      await this._recompilePipeline();
    });
    container.appendChild(select);
    container._controlHandle = {
      element: select,
      getValue: handle.getValue,
      setValue: (v) => {
        let volId = v;
        if (typeof v === "object" && v.name) volId = v.name;
        handle.setValue(volId || "none");
      }
    };
  }
  /** @private */
  _createGeometryControl(container, key, spec, value, effectKey) {
    const geometries = [
      { value: "none", label: "none" },
      { value: "geo0", label: "geo0" },
      { value: "geo1", label: "geo1" },
      { value: "geo2", label: "geo2" },
      { value: "geo3", label: "geo3" },
      { value: "geo4", label: "geo4" },
      { value: "geo5", label: "geo5" },
      { value: "geo6", label: "geo6" },
      { value: "geo7", label: "geo7" }
    ];
    let currentGeometry = spec.default || "geo0";
    if (value && typeof value === "object" && value.name) {
      currentGeometry = value.name;
    } else if (typeof value === "string") {
      const match = value.match(/^(geo[0-7])$/);
      if (match) {
        currentGeometry = match[1];
      } else if (value) {
        currentGeometry = value;
      }
    }
    const handle = this._controlFactory.createSelect({
      choices: geometries,
      value: currentGeometry,
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", async () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._updateDslFromEffectParams();
      await this._recompilePipeline();
    });
    container.appendChild(select);
    container._controlHandle = {
      element: select,
      getValue: handle.getValue,
      setValue: (v) => {
        let geoId = v;
        if (typeof v === "object" && v.name) geoId = v.name;
        handle.setValue(geoId || "none");
      }
    };
  }
  /** @private Create a text input control for string type */
  _createStringControl(container, key, spec, value, effectKey) {
    const isMultiline = spec.ui?.multiline !== false;
    const input = document.createElement(isMultiline ? "textarea" : "input");
    if (!isMultiline) input.type = "text";
    input.value = value || spec.default || "";
    if (isMultiline) input.rows = 3;
    input.style.cssText = "width: 100%; padding: 0.375rem 0.5rem; background: var(--color1); border: 1px solid var(--color3); border-radius: var(--ui-corner-radius-small); color: var(--color6); font-family: var(--hf-font-family); font-size: 0.75rem; resize: vertical;";
    input.addEventListener("input", () => {
      this._programState.setValue(effectKey, key, input.value);
      this._onControlChange();
    });
    container.appendChild(input);
    container._controlHandle = {
      element: input,
      getValue: () => input.value,
      setValue: (v) => {
        input.value = v || "";
      }
    };
  }
  /** @private Create a select control for enum type */
  _createEnumControl(container, key, spec, value, effectKey) {
    const options = spec.options || [];
    const choices = options.map((opt) => ({ value: opt, label: opt }));
    const handle = this._controlFactory.createSelect({
      choices,
      value: value || spec.default || options[0],
      className: "hf-input"
    });
    const select = handle.element;
    select.addEventListener("change", () => {
      this._programState.setValue(effectKey, key, handle.getValue());
      this._onControlChange();
    });
    container.appendChild(select);
    container._controlHandle = handle;
  }
  /** @private Create a color picker for hex color string type */
  _createHexColorControl(container, key, spec, value, effectKey) {
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    let hexValue = value;
    if (Array.isArray(value)) {
      const toHex = (n) => Math.max(0, Math.min(255, Math.round(n * 255))).toString(16).padStart(2, "0");
      hexValue = `#${toHex(value[0])}${toHex(value[1])}${toHex(value[2])}`;
    }
    colorInput.value = hexValue || spec.default || "#ffffff";
    colorInput.style.cssText = "width: 100%; height: 2rem; padding: 0; border: 1px solid var(--color3); border-radius: var(--ui-corner-radius-small); cursor: pointer;";
    colorInput.addEventListener("input", () => {
      this._programState.setValue(effectKey, key, colorInput.value);
      this._onControlChange();
    });
    container.appendChild(colorInput);
    container._controlHandle = {
      element: colorInput,
      getValue: () => colorInput.value,
      setValue: (v) => {
        colorInput.value = v || "#ffffff";
      }
    };
  }
  /** @private Called when a control value changes */
  _onControlChange() {
    this._updateDependentControls();
    this._updateDslFromEffectParams();
    this._syncTextInputsFromParams();
    if (this._onControlChangeCallback) {
      this._onControlChangeCallback();
    }
  }
  /**
   * Sync text canvas state from programState and re-render
   * Called when any control changes - only affects text effects
   * @private
   */
  _syncTextInputsFromParams() {
    for (const [stepIndex, textState] of this._textInputs.entries()) {
      const params = this._programState.getStepValues(textState.effectKey);
      if (!params) continue;
      textState.textContent = params.text ?? textState.textContent;
      textState.font = params.font ?? textState.font;
      textState.size = params.size ?? textState.size;
      textState.posX = params.posX ?? textState.posX;
      textState.posY = params.posY ?? textState.posY;
      textState.color = params.color ?? textState.color;
      textState.rotation = params.rotation ?? textState.rotation;
      textState.bgColor = params.bgColor ?? textState.bgColor;
      textState.bgOpacity = params.bgOpacity ?? textState.bgOpacity;
      textState.justify = params.justify ?? textState.justify;
      this._renderTextToCanvas(stepIndex);
    }
  }
  /**
   * Update disabled state of dependent controls based on their enabledBy values
   * @private
   */
  _updateDependentControls() {
    const allValues = this._programState.getAllStepValues();
    for (const dep of this._dependentControls) {
      const { element, effectKey, enabledBy } = dep;
      const params = allValues[effectKey] || {};
      const isEnabled = this._evaluateEnableCondition(enabledBy, params);
      element.inert = !isEnabled;
      element.setAttribute("aria-disabled", String(!isEnabled));
      if (isEnabled) {
        element.classList.remove("disabled");
      } else {
        element.classList.add("disabled");
      }
    }
  }
  /**
   * Evaluate an enabledBy condition against current parameter values
   *
   * Supports multiple formats:
   * - String (legacy): "paramName" - uses _isControlEnabled for truthy check
   * - Object with conditions:
   *   - { param: "name", eq: value } - equals
   *   - { param: "name", neq: value } - not equals
   *   - { param: "name", gt: value } - greater than
   *   - { param: "name", gte: value } - greater than or equal
   *   - { param: "name", lt: value } - less than
   *   - { param: "name", lte: value } - less than or equal
   *   - { param: "name", in: [values] } - value is member of array
   *   - { param: "name", notIn: [values] } - value is not member of array
   *   - Multiple conditions in one object are AND'd together
   * - { or: [condition1, condition2, ...] } - OR multiple conditions
   * - { and: [condition1, condition2, ...] } - AND multiple conditions (explicit)
   * - { not: condition } - negate a condition
   *
   * A parameter driven by an oscillator, MIDI, audio or a variable has no
   * single value to test: a condition on it is unknown, and only a condition
   * that is false whatever the source does disables the control.
   *
   * @param {string|object} condition - The enabledBy condition
   * @param {object} params - Current parameter values
   * @returns {boolean} Whether the control should be enabled
   * @private
   */
  _evaluateEnableCondition(condition, params) {
    return this._evaluateCondition(condition, params) !== false;
  }
  /**
   * @returns {boolean|null} null when the result depends on an automated value
   * @private
   */
  _evaluateCondition(condition, params) {
    if (typeof condition === "string") {
      const value2 = params[condition];
      if (this._isAutomationValue(value2)) return null;
      return this._isControlEnabled(value2);
    }
    if (typeof condition !== "object" || condition === null) {
      return true;
    }
    if (Array.isArray(condition.or)) {
      const results = condition.or.map((c) => this._evaluateCondition(c, params));
      if (results.includes(true)) return true;
      return results.includes(null) ? null : false;
    }
    if (Array.isArray(condition.and)) {
      const results = condition.and.map((c) => this._evaluateCondition(c, params));
      if (results.includes(false)) return false;
      return results.includes(null) ? null : true;
    }
    if (condition.not !== void 0) {
      const result2 = this._evaluateCondition(condition.not, params);
      return result2 === null ? null : !result2;
    }
    const paramName = condition.param;
    if (!paramName) {
      return true;
    }
    const value = params[paramName];
    if (this._isAutomationValue(value)) return null;
    const operators = ["eq", "neq", "gt", "gte", "lt", "lte", "in", "notIn"];
    const hasOperator = operators.some((op) => condition[op] !== void 0);
    if (!hasOperator) {
      return this._isControlEnabled(value);
    }
    let result = true;
    if (condition.eq !== void 0) {
      result = result && this._valuesEqual(value, condition.eq);
    }
    if (condition.neq !== void 0) {
      result = result && !this._valuesEqual(value, condition.neq);
    }
    if (condition.gt !== void 0) {
      result = result && (typeof value === "number" && value > condition.gt);
    }
    if (condition.gte !== void 0) {
      result = result && (typeof value === "number" && value >= condition.gte);
    }
    if (condition.lt !== void 0) {
      result = result && (typeof value === "number" && value < condition.lt);
    }
    if (condition.lte !== void 0) {
      result = result && (typeof value === "number" && value <= condition.lte);
    }
    if (condition.in !== void 0 && Array.isArray(condition.in)) {
      result = result && condition.in.some((v) => this._valuesEqual(value, v));
    }
    if (condition.notIn !== void 0 && Array.isArray(condition.notIn)) {
      result = result && !condition.notIn.some((v) => this._valuesEqual(value, v));
    }
    return result;
  }
  /**
   * Compare two values for equality, handling different types
   * @private
   */
  _valuesEqual(a, b) {
    if (a === b) return true;
    if (a === null || a === void 0 || b === null || b === void 0) return false;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      return a.every((v, i) => Math.abs(v - b[i]) < 1e-4);
    }
    if (typeof a === "number" && typeof b === "number") {
      return Math.abs(a - b) < 1e-4;
    }
    return a === b;
  }
  /**
   * Whether an oscillator, MIDI, audio source or let-variable binding drives a value
   * @private
   */
  _isAutomationValue(value) {
    return !!(value && typeof value === "object" && (value._varRef || value.type === "Oscillator" || value._ast?.type === "Oscillator" || value.type === "Midi" || value._ast?.type === "Midi" || value.type === "Audio" || value._ast?.type === "Audio"));
  }
  /**
   * Check if a control's enabler value means the dependent control should be enabled
   * Used for legacy string-based enabledBy (truthy check)
   * @private
   */
  _isControlEnabled(value) {
    if (value === void 0 || value === null) return false;
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (Array.isArray(value)) {
      return value.some((v, i) => {
        if (i === 3) return false;
        return Math.abs(v - 0.5) > 0.01;
      });
    }
    if (typeof value === "string") return value.length > 0;
    return !!value;
  }
  /**
   * Update DSL from effect parameter values
   * @private
   */
  _updateDslFromEffectParams() {
    const newDsl = this._programState.toDsl();
    if (newDsl && newDsl !== this.getDsl()) {
      this.setDsl(newDsl);
      this._renderer.currentDsl = newDsl;
    }
  }
  // =========================================================================
  // Effect Selection and Pipeline Management
  // =========================================================================
  /**
   * Initialize parameter values from effect defaults
   * @param {object} effect - Effect object
   */
  initParameterValues(effect) {
    this._parameterValues = {};
    this._shaderOverrides = {};
    if (effect.instance && effect.instance.globals) {
      for (const [key, spec] of Object.entries(effect.instance.globals)) {
        if (spec.default !== void 0) {
          this._parameterValues[key] = cloneParamValue(spec.default);
        }
      }
    }
  }
  /**
   * Clear all shader overrides
   */
  clearShaderOverrides() {
    this._shaderOverrides = {};
    this._programState.clearRoutingOverrides();
  }
  /**
   * Format a compilation error for display
   * @param {Error} err - Error object
   * @param {string} [dslSource] - Optional DSL source for context
   * @returns {string} Formatted error message (short for status bar)
   */
  formatCompilationError(err, dslSource) {
    if (isDslSyntaxError(err)) {
      const source = dslSource || this.getDsl();
      if (source) {
        console.warn("DSL Syntax Error:\n" + formatDslError(source, err));
      }
    }
    if (err.code === "ERR_COMPILATION_FAILED" && Array.isArray(err.diagnostics)) {
      return err.diagnostics.filter((d) => d.severity === "error").map((d) => {
        let msg = d.message || "Unknown error";
        if (d.location) {
          msg += ` (line ${d.location.line}, col ${d.location.column})`;
        }
        return msg;
      }).join("; ") || "Unknown compilation error";
    }
    return err.message || err.detail || (typeof err === "object" ? JSON.stringify(err) : String(err));
  }
};

// demo/shaders/lib/effect-select.js
function camelToSpaceCase2(str) {
  return str.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z])([A-Z][a-z])/g, "$1 $2").toLowerCase();
}
var stylesInjected = false;
function injectStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement("style");
  style.id = "effect-select-styles";
  style.textContent = `
        effect-select {
            display: block;
            position: relative;
            font-family: var(--hf-font-family);
            width: 280px;
        }

        effect-select.open {
            z-index: 10000;
        }

        effect-select .es-trigger {
            width: 100%;
            padding: 0.25rem 0.375rem;
            padding-right: 1.5rem;
            background: color-mix(in srgb, var(--accent3) 15%, transparent 85%);
            border: 1px solid color-mix(in srgb, var(--accent3) 25%, transparent 75%);
            border-radius: var(--ui-corner-radius-small, 0.375rem);
            color: var(--color6, #d9deeb);
            font-family: var(--hf-font-family);
            font-size: 0.6875rem;
            font-weight: 560;
            outline: none;
            cursor: pointer;
            transition: all 0.15s ease;
            text-align: left;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            position: relative;
            box-sizing: border-box;
        }

        effect-select .es-trigger-name {
            font-size: 0.6875rem;
            font-weight: 600;
            color: var(--color6, #d9deeb);
        }

        effect-select .es-trigger-description {
            font-size: 0.625rem;
            font-weight: 400;
            color: var(--color5, #98a7c8);
        }

        effect-select .es-trigger::after {
            content: '\u25BC';
            position: absolute;
            right: 0.375rem;
            top: 50%;
            transform: translateY(-50%);
            font-size: 0.5rem;
            opacity: 0.6;
            pointer-events: none;
        }

        effect-select .es-trigger:hover {
            background: color-mix(in srgb, var(--accent3) 22%, transparent 78%);
            border-color: color-mix(in srgb, var(--accent3) 35%, transparent 65%);
        }

        effect-select .es-trigger:focus,
        effect-select.open .es-trigger {
            border-color: var(--accent3, #a5b8ff);
            background: color-mix(in srgb, var(--accent3) 25%, transparent 75%);
            box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent3) 25%, transparent 75%);
        }

        effect-select .es-dropdown {
            display: none;
            position: absolute;
            top: calc(100% + 0.25rem);
            left: 0;
            min-width: 100%;
            width: max-content;
            max-width: 500px;
            max-height: 400px;
            overflow-y: auto;
            overflow-x: hidden;
            background: color-mix(in srgb, var(--color2, #101522) 95%, transparent 5%);
            border: 1px solid color-mix(in srgb, var(--accent3) 35%, transparent 65%);
            border-radius: var(--ui-corner-radius-small, 0.375rem);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
            z-index: 10000;
            backdrop-filter: blur(12px);
        }

        effect-select.open .es-dropdown {
            display: block;
        }

        effect-select.flip-up .es-dropdown {
            top: auto;
            bottom: calc(100% + 0.25rem);
        }

        effect-select .es-group-header {
            padding: 0.5rem 0.5rem 0.25rem;
            font-size: 0.625rem;
            font-weight: 700;
            text-transform: lowercase;
            letter-spacing: 0.05em;
            color: var(--accent3, #a5b8ff);
            background: color-mix(in srgb, var(--accent1, #141a2d) 50%, transparent 50%);
            border-bottom: 1px solid color-mix(in srgb, var(--accent3) 15%, transparent 85%);
            position: sticky;
            top: 0;
            z-index: 1;
        }

        effect-select .es-option {
            padding: 0.375rem 0.5rem;
            cursor: pointer;
            transition: background 0.1s ease;
            border-bottom: 1px solid color-mix(in srgb, var(--accent3) 8%, transparent 92%);
        }

        effect-select .es-option:last-child {
            border-bottom: none;
        }

        effect-select .es-option:hover,
        effect-select .es-option.focused {
            background: color-mix(in srgb, var(--accent3) 20%, transparent 80%);
        }

        effect-select .es-option.selected {
            background: color-mix(in srgb, var(--accent3) 30%, transparent 70%);
        }

        effect-select .es-option-name {
            font-size: 0.6875rem;
            font-weight: 600;
            color: var(--color6, #d9deeb);
        }

        effect-select .es-option-description {
            font-size: 0.625rem;
            font-weight: 400;
            color: var(--color5, #98a7c8);
        }

        /* Scrollbar styling */
        effect-select .es-dropdown::-webkit-scrollbar {
            width: 0.375rem;
        }

        effect-select .es-dropdown::-webkit-scrollbar-track {
            background: transparent;
        }

        effect-select .es-dropdown::-webkit-scrollbar-thumb {
            background: color-mix(in srgb, var(--accent3) 30%, transparent 70%);
            border-radius: 0.25rem;
        }

        effect-select .es-dropdown::-webkit-scrollbar-thumb:hover {
            background: color-mix(in srgb, var(--accent3) 50%, transparent 50%);
        }

        effect-select .es-dropdown {
            scrollbar-width: thin;
            scrollbar-color: color-mix(in srgb, var(--accent3) 30%, transparent 70%) transparent;
        }
    `;
  document.head.appendChild(style);
}
var EffectSelect = class extends HTMLElement {
  constructor() {
    super();
    this._effects = [];
    this._value = "";
    this._isOpen = false;
    this._selectedIndex = -1;
    this._focusedIndex = -1;
    this._flatOptions = [];
    this._searchString = "";
    this._searchTimeout = null;
    this._lastSearchTime = 0;
  }
  connectedCallback() {
    injectStyles();
    this._render();
    this._setupEventListeners();
  }
  static get observedAttributes() {
    return ["value"];
  }
  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "value" && oldValue !== newValue) {
      this._value = newValue;
      this._updateDisplay();
    }
  }
  get value() {
    return this._value;
  }
  set value(val) {
    const oldValue = this._value;
    this._value = val;
    this.setAttribute("value", val);
    this._updateDisplay();
    if (oldValue !== val && this._flatOptions.some((opt) => opt.value === val)) {
      this.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
  /**
   * Get the selected index (native select compatibility)
   */
  get selectedIndex() {
    return this._flatOptions.findIndex((opt) => opt.value === this._value);
  }
  set selectedIndex(idx) {
    if (idx >= 0 && idx < this._flatOptions.length) {
      this.value = this._flatOptions[idx].value;
    }
  }
  /**
   * Get options array (native select compatibility for test harness)
   * Returns an array-like object with .length and iterable options
   */
  get options() {
    return this._flatOptions.map((opt) => ({
      value: opt.value,
      text: opt.description ? `${camelToSpaceCase2(opt.name)}: ${opt.description}` : camelToSpaceCase2(opt.name),
      selected: opt.value === this._value
    }));
  }
  /**
   * Populate the selector with effects
   * @param {Array} effects - Array of { namespace, name, description? }
   */
  setEffects(effects2) {
    this._effects = effects2;
    this._buildFlatOptions();
    this._renderDropdown();
    this._updateDisplay();
  }
  _groupAndSortEffects() {
    const grouped = {};
    for (const effect of this._effects) {
      if (!grouped[effect.namespace]) {
        grouped[effect.namespace] = [];
      }
      grouped[effect.namespace].push(effect);
    }
    const sortedNamespaces = Object.keys(grouped).sort((a, b) => {
      const aIsClassic = a.startsWith("classic");
      const bIsClassic = b.startsWith("classic");
      if (aIsClassic && !bIsClassic) return 1;
      if (!aIsClassic && bIsClassic) return -1;
      return a.localeCompare(b);
    });
    return { grouped, sortedNamespaces };
  }
  _buildFlatOptions() {
    this._flatOptions = [];
    const { grouped, sortedNamespaces } = this._groupAndSortEffects();
    for (const namespace of sortedNamespaces) {
      grouped[namespace].sort((a, b) => a.name.localeCompare(b.name)).forEach((effect) => {
        this._flatOptions.push({
          value: `${namespace}/${effect.name}`,
          namespace,
          name: effect.name,
          description: effect.description || ""
        });
      });
    }
  }
  _render() {
    this.innerHTML = `
            <button class="es-trigger" tabindex="0" aria-haspopup="listbox">
                <span class="es-trigger-text">Select effect...</span>
            </button>
            <div class="es-dropdown" role="listbox"></div>
        `;
  }
  _renderDropdown() {
    const dropdown = this.querySelector(".es-dropdown");
    if (!dropdown) return;
    dropdown.innerHTML = "";
    const { grouped, sortedNamespaces } = this._groupAndSortEffects();
    sortedNamespaces.forEach((namespace) => {
      const header = document.createElement("div");
      header.className = "es-group-header";
      header.textContent = camelToSpaceCase2(namespace);
      dropdown.appendChild(header);
      grouped[namespace].sort((a, b) => a.name.localeCompare(b.name)).forEach((effect) => {
        const option = document.createElement("div");
        option.className = "es-option";
        option.dataset.value = `${namespace}/${effect.name}`;
        option.setAttribute("role", "option");
        const nameSpan = document.createElement("span");
        nameSpan.className = "es-option-name";
        nameSpan.textContent = camelToSpaceCase2(effect.name);
        option.appendChild(nameSpan);
        if (effect.description) {
          const descSpan = document.createElement("span");
          descSpan.className = "es-option-description";
          descSpan.textContent = `: ${effect.description}`;
          option.appendChild(descSpan);
        }
        dropdown.appendChild(option);
      });
    });
    this._updateSelectedOption();
  }
  _updateDisplay() {
    const trigger = this.querySelector(".es-trigger-text");
    if (!trigger) return;
    const selectedEffect = this._flatOptions.find((opt) => opt.value === this._value);
    if (selectedEffect) {
      const displayName = camelToSpaceCase2(selectedEffect.name);
      if (selectedEffect.description) {
        trigger.innerHTML = `<span class="es-trigger-name">${displayName}</span><span class="es-trigger-description">: ${selectedEffect.description}</span>`;
      } else {
        trigger.innerHTML = `<span class="es-trigger-name">${displayName}</span>`;
      }
    } else {
      trigger.textContent = "Select effect...";
    }
    this._updateSelectedOption();
  }
  _updateSelectedOption() {
    const dropdown = this.querySelector(".es-dropdown");
    if (!dropdown) return;
    dropdown.querySelectorAll(".es-option").forEach((opt) => {
      opt.classList.toggle("selected", opt.dataset.value === this._value);
    });
  }
  _setupEventListeners() {
    const trigger = this.querySelector(".es-trigger");
    const dropdown = this.querySelector(".es-dropdown");
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      this._toggleDropdown();
    });
    dropdown.addEventListener("click", (e) => {
      const option = e.target.closest(".es-option");
      if (option) {
        this._selectOption(option.dataset.value);
      }
    });
    document.addEventListener("click", (e) => {
      if (!this.contains(e.target)) {
        this._closeDropdown();
      }
    });
    trigger.addEventListener("keydown", (e) => {
      switch (e.key) {
        case "Enter":
          e.preventDefault();
          if (this._isOpen) {
            if (this._focusedIndex >= 0 && this._focusedIndex < this._flatOptions.length) {
              this._selectOption(this._flatOptions[this._focusedIndex].value);
            } else {
              this._closeDropdown();
            }
          } else {
            this._openDropdown();
          }
          break;
        case " ":
          e.preventDefault();
          this._openDropdown();
          break;
        case "ArrowDown":
          e.preventDefault();
          if (!this._isOpen) {
            this._moveSelection(1);
          } else {
            this._moveFocus(1);
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          if (!this._isOpen) {
            this._moveSelection(-1);
          } else {
            this._moveFocus(-1);
          }
          break;
        case "Escape":
          this._closeDropdown();
          break;
        case "Home":
          e.preventDefault();
          if (this._flatOptions.length > 0) {
            if (this._isOpen) {
              this._focusedIndex = 0;
              this._updateFocusedOption();
            } else {
              this._selectOption(this._flatOptions[0].value);
            }
          }
          break;
        case "End":
          e.preventDefault();
          if (this._flatOptions.length > 0) {
            if (this._isOpen) {
              this._focusedIndex = this._flatOptions.length - 1;
              this._updateFocusedOption();
            } else {
              this._selectOption(this._flatOptions[this._flatOptions.length - 1].value);
            }
          }
          break;
        default:
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            this._handleTypeAhead(e.key);
          }
      }
    });
    dropdown.addEventListener("keydown", (e) => {
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          this._moveFocus(1);
          break;
        case "ArrowUp":
          e.preventDefault();
          this._moveFocus(-1);
          break;
        case "Enter":
          e.preventDefault();
          if (this._focusedIndex >= 0) {
            this._selectOption(this._flatOptions[this._focusedIndex].value);
          }
          break;
        case "Escape":
          this._closeDropdown();
          break;
        case "Home":
          e.preventDefault();
          if (this._flatOptions.length > 0) {
            this._focusedIndex = 0;
            this._updateFocusedOption();
          }
          break;
        case "End":
          e.preventDefault();
          if (this._flatOptions.length > 0) {
            this._focusedIndex = this._flatOptions.length - 1;
            this._updateFocusedOption();
          }
          break;
        default:
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            this._handleTypeAhead(e.key);
          }
      }
    });
  }
  _toggleDropdown() {
    if (this._isOpen) {
      this._closeDropdown();
    } else {
      this._openDropdown();
    }
  }
  _openDropdown() {
    this._isOpen = true;
    this.classList.add("open");
    const dropdown = this.querySelector(".es-dropdown");
    const trigger = this.querySelector(".es-trigger");
    const triggerRect = trigger.getBoundingClientRect();
    const dropdownHeight = Math.min(400, this._flatOptions.length * 28 + 100);
    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;
    if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
      this.classList.add("flip-up");
    } else {
      this.classList.remove("flip-up");
    }
    const selectedIdx = this._flatOptions.findIndex((opt) => opt.value === this._value);
    this._focusedIndex = selectedIdx >= 0 ? selectedIdx : 0;
    this._updateFocusedOption();
    const selectedOption = dropdown.querySelector(".es-option.selected");
    if (selectedOption) {
      const dropdownRect = dropdown.getBoundingClientRect();
      const optionRect = selectedOption.getBoundingClientRect();
      const optionCenter = optionRect.top + optionRect.height / 2;
      const dropdownCenter = dropdownRect.top + dropdownRect.height / 2;
      dropdown.scrollTop += optionCenter - dropdownCenter;
    }
  }
  _closeDropdown() {
    this._isOpen = false;
    this.classList.remove("open");
    this.classList.remove("flip-up");
    this._focusedIndex = -1;
    this._clearFocus();
  }
  _selectOption(value) {
    this._value = value;
    this.setAttribute("value", value);
    this._updateDisplay();
    this._closeDropdown();
    this.dispatchEvent(new CustomEvent("change", {
      bubbles: true,
      detail: { value }
    }));
  }
  _moveFocus(direction) {
    if (this._flatOptions.length === 0) return;
    this._focusedIndex += direction;
    if (this._focusedIndex < 0) this._focusedIndex = this._flatOptions.length - 1;
    if (this._focusedIndex >= this._flatOptions.length) this._focusedIndex = 0;
    this._updateFocusedOption();
  }
  /**
   * Move selection when dropdown is closed (arrow keys change value directly like native select)
   * @param {number} direction - 1 for next, -1 for previous
   */
  _moveSelection(direction) {
    if (this._flatOptions.length === 0) return;
    const currentIdx = this._flatOptions.findIndex((opt) => opt.value === this._value);
    let newIdx = currentIdx + direction;
    if (newIdx < 0) newIdx = 0;
    if (newIdx >= this._flatOptions.length) newIdx = this._flatOptions.length - 1;
    if (newIdx !== currentIdx) {
      this._selectOption(this._flatOptions[newIdx].value);
    }
  }
  _updateFocusedOption() {
    this._clearFocus();
    if (this._focusedIndex >= 0 && this._focusedIndex < this._flatOptions.length) {
      const value = this._flatOptions[this._focusedIndex].value;
      const dropdown = this.querySelector(".es-dropdown");
      const option = dropdown.querySelector(`.es-option[data-value="${CSS.escape(value)}"]`);
      if (option) {
        option.classList.add("focused");
        const dr = this.querySelector(".es-dropdown");
        if (dr) {
          const drRect = dr.getBoundingClientRect();
          const optRect = option.getBoundingClientRect();
          if (optRect.bottom > drRect.bottom) {
            dr.scrollTop += optRect.bottom - drRect.bottom;
          } else if (optRect.top < drRect.top) {
            dr.scrollTop -= drRect.top - optRect.top;
          }
        }
      }
    }
  }
  _clearFocus() {
    const dropdown = this.querySelector(".es-dropdown");
    dropdown.querySelectorAll(".es-option.focused").forEach((opt) => {
      opt.classList.remove("focused");
    });
  }
  /**
   * Handle type-ahead search like a native select element.
   * - Typing a single character jumps to the first matching option
   * - Typing quickly builds a multi-character search string
   * - Repeating the same character cycles through matching options
   * @param {string} char - The character typed
   */
  _handleTypeAhead(char) {
    const now = Date.now();
    const timeSinceLastKey = now - this._lastSearchTime;
    this._lastSearchTime = now;
    if (this._searchTimeout) {
      clearTimeout(this._searchTimeout);
    }
    if (timeSinceLastKey > 500) {
      this._searchString = "";
    }
    const previousSearch = this._searchString;
    this._searchString += char.toLowerCase();
    this._searchTimeout = setTimeout(() => {
      this._searchString = "";
    }, 1e3);
    const optionsWithNames = this._flatOptions.map((opt, idx) => ({
      ...opt,
      idx,
      displayName: camelToSpaceCase2(opt.name).toLowerCase()
    }));
    let matchingOptions = optionsWithNames.filter(
      (opt) => opt.displayName.startsWith(this._searchString)
    );
    if (matchingOptions.length === 0 && this._searchString.length > 1) {
      const singleCharMatches = optionsWithNames.filter(
        (opt) => opt.displayName.startsWith(char.toLowerCase())
      );
      if (singleCharMatches.length > 0) {
        this._searchString = char.toLowerCase();
        matchingOptions = singleCharMatches;
      }
    }
    const isRepeatedChar = this._searchString.length > 1 && this._searchString.split("").every((c) => c === this._searchString[0]);
    if (isRepeatedChar && previousSearch.length > 0) {
      const singleCharMatches = optionsWithNames.filter(
        (opt) => opt.displayName.startsWith(this._searchString[0])
      );
      if (singleCharMatches.length > 1) {
        const currentIdx = this._isOpen ? this._focusedIndex : this.selectedIndex;
        const currentMatchIdx = singleCharMatches.findIndex((opt) => opt.idx === currentIdx);
        const nextMatchIdx = (currentMatchIdx + 1) % singleCharMatches.length;
        const targetIdx = singleCharMatches[nextMatchIdx].idx;
        if (this._isOpen) {
          this._focusedIndex = targetIdx;
          this._updateFocusedOption();
        } else {
          this._selectOption(this._flatOptions[targetIdx].value);
        }
        return;
      }
    }
    if (matchingOptions.length > 0) {
      const targetIdx = matchingOptions[0].idx;
      if (this._isOpen) {
        this._focusedIndex = targetIdx;
        this._updateFocusedOption();
      } else {
        this._selectOption(this._flatOptions[targetIdx].value);
      }
    }
  }
};
customElements.define("effect-select", EffectSelect);

// demo/shaders/lib/toggle-switch.js
var stylesInjected2 = false;
function injectStyles2() {
  if (stylesInjected2) return;
  stylesInjected2 = true;
  const style = document.createElement("style");
  style.id = "toggle-switch-styles";
  style.textContent = `
        toggle-switch {
            display: inline-block;
            vertical-align: middle;
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
        }

        toggle-switch[disabled] {
            cursor: not-allowed;
            opacity: 0.5;
            pointer-events: none;
        }

        toggle-switch .ts-track {
            position: relative;
            width: 2rem;
            height: 1rem;
            background: color-mix(in srgb, var(--color4, #26314f) 60%, var(--color3, #1b2538) 40%);
            border-radius: var(--ui-corner-radius-pill, 999px);
            transition: background 0.15s ease;
            box-sizing: border-box;
        }

        toggle-switch:hover .ts-track {
            background: color-mix(in srgb, var(--color4, #26314f) 75%, var(--color3, #1b2538) 25%);
        }

        toggle-switch:focus-visible {
            outline: none;
        }

        toggle-switch:focus-visible .ts-track {
            box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent3, #a5b8ff) 25%, transparent 75%);
        }

        toggle-switch .ts-track.ts-checked {
            background: color-mix(in srgb, var(--accent3, #a5b8ff) 35%, var(--color3, #1b2538) 65%);
        }

        toggle-switch:hover .ts-track.ts-checked {
            background: color-mix(in srgb, var(--accent3, #a5b8ff) 45%, var(--color3, #1b2538) 55%);
        }

        toggle-switch .ts-thumb {
            position: absolute;
            top: 50%;
            left: 0.125rem;
            transform: translateY(-50%);
            width: 0.75rem;
            height: 0.75rem;
            background: var(--color5, #98a7c8);
            border-radius: 50%;
            transition: left 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
        }

        toggle-switch .ts-track.ts-checked .ts-thumb {
            left: calc(100% - 0.875rem);
            background: var(--accent3, #a5b8ff);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
        }

        toggle-switch:active .ts-thumb {
            width: 0.875rem;
        }

        toggle-switch:active .ts-track.ts-checked .ts-thumb {
            left: calc(100% - 1rem);
        }
    `;
  document.head.appendChild(style);
}
var ToggleSwitch = class extends HTMLElement {
  constructor() {
    super();
    this._checked = false;
    this._disabled = false;
    this._track = null;
  }
  static get observedAttributes() {
    return ["checked", "disabled"];
  }
  connectedCallback() {
    injectStyles2();
    this._render();
    this._setupEventListeners();
  }
  attributeChangedCallback(name, oldVal, newVal) {
    if (name === "checked") {
      this._checked = newVal !== null;
    } else if (name === "disabled") {
      this._disabled = newVal !== null;
    }
    this._updateVisualState();
  }
  /** @returns {boolean} Current checked state */
  get checked() {
    return this._checked;
  }
  /** @param {boolean} val - New checked state */
  set checked(val) {
    const newVal = Boolean(val);
    if (this._checked !== newVal) {
      this._checked = newVal;
      if (newVal) {
        this.setAttribute("checked", "");
      } else {
        this.removeAttribute("checked");
      }
      this._updateVisualState();
    }
  }
  /** @returns {boolean} Current disabled state */
  get disabled() {
    return this._disabled;
  }
  /** @param {boolean} val - New disabled state */
  set disabled(val) {
    const newVal = Boolean(val);
    if (this._disabled !== newVal) {
      this._disabled = newVal;
      if (newVal) {
        this.setAttribute("disabled", "");
      } else {
        this.removeAttribute("disabled");
      }
      this._updateVisualState();
    }
  }
  /**
   * Render the component's DOM
   * @private
   */
  _render() {
    this.innerHTML = `
            <div class="ts-track" role="switch" aria-checked="false" tabindex="0">
                <div class="ts-thumb"></div>
            </div>
        `;
    this._track = this.querySelector(".ts-track");
    this._checked = this.hasAttribute("checked");
    this._disabled = this.hasAttribute("disabled");
    this._updateVisualState();
  }
  /**
   * Set up event listeners
   * @private
   */
  _setupEventListeners() {
    if (!this._track) return;
    this._track.addEventListener("click", (e) => {
      if (this._disabled) return;
      e.preventDefault();
      e.stopPropagation();
      this._toggle();
    });
    this.addEventListener("click", (e) => {
      if (this._disabled) return;
      if (e.target === this._track || this._track?.contains(e.target)) return;
      e.preventDefault();
      this._toggle();
    });
    this._track.addEventListener("keydown", (e) => {
      if (this._disabled) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        this._toggle();
      }
    });
  }
  /**
   * Toggle the checked state
   * @private
   */
  _toggle() {
    this.checked = !this._checked;
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }
  /**
   * Update the visual state to match the checked property
   * @private
   */
  _updateVisualState() {
    if (!this._track) return;
    this._track.classList.toggle("ts-checked", this._checked);
    this._track.setAttribute("aria-checked", String(this._checked));
  }
};
if (!customElements.get("toggle-switch")) {
  customElements.define("toggle-switch", ToggleSwitch);
}
export {
  AudioInputManager,
  AudioState,
  BUILTIN_NAMESPACE,
  Backend,
  CanvasRenderer,
  CanvasSink,
  ControlFactory,
  DEFAULT_CATEGORY,
  Effect,
  EffectSelect,
  Emitter,
  ExternalInputManager,
  FrameExportQueue,
  IO_FUNCTIONS,
  MidiChannelState,
  MidiInputManager,
  MidiState,
  NAMESPACE_DESCRIPTIONS,
  PHASE,
  Pipeline,
  ProgramState,
  SinkManager,
  TAG_DEFINITIONS,
  ToggleSwitch,
  UIController,
  VALID_NAMESPACES,
  VALID_TAGS,
  VERSION,
  WebGL2Backend,
  WebGPUBackend,
  allocateResources,
  analyzeLiveness,
  applyParameterUpdates,
  camelToSpaceCase,
  classifySoftwareRendering,
  cloneParamValue,
  compile,
  compileGraph,
  createEffectDefCallback,
  createNoisemakerPipeline,
  createPipeline,
  createRuntime,
  defaultControlFactory,
  detectSoftwareRendering,
  expand,
  extractEffectNamesFromDsl,
  extractEffectsFromDsl,
  formatDslError,
  formatEnumName2 as formatEnumName,
  formatValue,
  getAllEffects,
  getBackendFromURL,
  getCategories,
  getCompatibleReplacements,
  getEffect,
  getEffectFromURL,
  getNamespaceDescription,
  getTagDefinition,
  getUniformCategory,
  getUseBundlesFromURL,
  getVolGeoParams,
  groupGlobalsByCategory,
  hasExplicitTexParam,
  hasTexSurfaceParam,
  is3dGenerator,
  is3dProcessor,
  isDslSyntaxError,
  isIOFunction,
  isStarterEffect,
  isValidIdentifier,
  isValidNamespace,
  isValidTag,
  lex,
  listSteps,
  mergeIntoEnums,
  needsInputTex3d,
  parse,
  predictReplacement,
  recompile,
  registerEffect,
  registerNamespace,
  registerOp,
  registerStarterOps,
  registerValidatorHook,
  replaceEffect,
  sanitizeEnumName,
  setToastProvider,
  frozenEnums as stdEnums,
  unparse,
  unparseCall,
  unregisterEffect,
  unregisterNamespace,
  validate,
  validateTags
};
