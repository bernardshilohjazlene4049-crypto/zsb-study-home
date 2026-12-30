/* 七科自习室：逐课图解与视频筛选去重辅助模块（无副作用、零依赖，支持浏览器与 CommonJS） */
(function (root) {
  'use strict';

  const VALID_ROW_KINDS = new Set(['image', 'video', 'answer']);
  const VALID_FILTER_KINDS = new Set(['all', 'image', 'video', 'answer']);

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isValidUnit(value) {
    return typeof value === 'number' && Number.isInteger(value) && value > 0;
  }

  function isValidRound(value) {
    return value === 1 || value === 2;
  }

  function toHalfWidth(text) {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code === 0x3000) {
        out += ' ';
      } else if (code >= 0xff01 && code <= 0xff5e) {
        out += String.fromCharCode(code - 0xfee0);
      } else {
        out += text[i];
      }
    }
    return out;
  }

  function normalizeText(value) {
    if (typeof value !== 'string') return '';
    const compat = typeof value.normalize === 'function' ? value.normalize('NFKC') : value;
    return toHalfWidth(compat).replace(/[\s\u200B-\u200D\uFEFF]+/g, '').toLowerCase();
  }

  function matchesKind(rowKind, filterKind) {
    if (filterKind === 'all') {
      return rowKind === 'image' || rowKind === 'video';
    }
    return rowKind === filterKind;
  }

  function matchesUnit(units, targetUnit) {
    if (!Array.isArray(units) || units.length === 0) return false;
    for (let i = 0; i < units.length; i++) {
      if (isValidUnit(units[i]) && units[i] === targetUnit) return true;
    }
    return false;
  }

  function matchesQuery(title, tags, normalizedQuery) {
    if (!normalizedQuery) return true;
    if (normalizeText(title).includes(normalizedQuery)) return true;
    if (Array.isArray(tags)) {
      for (let i = 0; i < tags.length; i++) {
        if (typeof tags[i] === 'string' && normalizeText(tags[i]).includes(normalizedQuery)) {
          return true;
        }
      }
    }
    return false;
  }

  function isValidRow(row) {
    if (!isPlainObject(row)) return false;
    if (typeof row.id !== 'string' || row.id.trim().length === 0) return false;
    if (typeof row.kind !== 'string' || !VALID_ROW_KINDS.has(row.kind)) return false;
    if (typeof row.title !== 'string' || row.title.trim().length === 0) return false;
    if (!Array.isArray(row.units) || row.units.length === 0) return false;
    if (!isValidRound(row.round)) return false;
    if (row.tags !== undefined && !Array.isArray(row.tags)) return false;
    return true;
  }

  function select(rows, options) {
    if (!Array.isArray(rows) || !isPlainObject(options)) return [];

    const unit = options.unit;
    if (!isValidUnit(unit)) return [];

    const round = options.round === undefined ? 1 : options.round;
    if (!isValidRound(round)) return [];

    const kind = options.kind === undefined ? 'all' : options.kind;
    if (typeof kind !== 'string' || !VALID_FILTER_KINDS.has(kind)) return [];

    let normalizedQuery = '';
    if (options.query !== undefined && options.query !== null) {
      if (typeof options.query !== 'string') return [];
      normalizedQuery = normalizeText(options.query);
    }

    const result = [];
    const seenIds = new Set();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!isValidRow(row)) continue;
      if (row.round !== round) continue;
      if (!matchesUnit(row.units, unit)) continue;
      if (!matchesKind(row.kind, kind)) continue;
      if (!matchesQuery(row.title, row.tags, normalizedQuery)) continue;

      const dedupeKey = row.id.trim();
      if (seenIds.has(dedupeKey)) continue;
      seenIds.add(dedupeKey);
      result.push(row);
    }

    return result;
  }

  const api = Object.freeze({ select });

  if (typeof window !== 'undefined' && window) {
    window.QikeMediaModel = api;
  } else if (root && typeof root === 'object') {
    root.QikeMediaModel = api;
  }

  if (typeof module !== 'undefined' && module && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
