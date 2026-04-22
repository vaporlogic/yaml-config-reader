'use strict';

/**
 * yaml-config-reader v0.5.0
 * Scalar mappings only (key: value). Sequences and nested structures added in v1.0.0.
 */

var fs   = require('fs');
var path = require('path');

function _parseScalar(raw) {
  var v = raw.trim();
  if (v === 'true')  return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  var n = Number(v);
  if (!isNaN(n) && v !== '') return n;
  if ((v[0] === '"' && v[v.length-1] === '"') ||
      (v[0] === "'" && v[v.length-1] === "'")) return v.slice(1,-1);
  return v;
}

/**
 * Parse a flat YAML string (key: value pairs only, no nesting).
 * @param {string} content
 * @returns {object}
 */
function parse(content) {
  var result = {};
  content.split(/\r?\n/).forEach(function (line) {
    var trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    var idx = trimmed.indexOf(':');
    if (idx <= 0) return;
    var key = trimmed.slice(0, idx).trim();
    var val = trimmed.slice(idx + 1).trim();
    result[key] = _parseScalar(val);
  });
  return result;
}

function readFile(filePath) {
  return parse(fs.readFileSync(path.resolve(filePath), 'utf8'));
}

module.exports = { parse, readFile };
