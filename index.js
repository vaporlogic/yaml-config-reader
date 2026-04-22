'use strict';

/**
 * yaml-config-reader — Read and parse YAML config files without external dependencies.
 *
 * Supports a practical subset of YAML 1.2:
 *   - Scalars (strings, numbers, booleans, null)
 *   - Block mappings (key: value)
 *   - Block sequences (- item)
 *   - Nested structures via indentation
 *   - Single-quoted and double-quoted strings
 *   - # comments
 *
 * FP test note: reads files from disk using fs.readFileSync.
 */

var fs   = require('fs');
var path = require('path');

function _parseScalar(raw) {
  var v = raw.trim();
  if (v === 'true')  return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  if (v === '') return null;
  var n = Number(v);
  if (!isNaN(n) && v !== '') return n;
  // Quoted strings
  if ((v[0] === '"' && v[v.length - 1] === '"') ||
      (v[0] === "'" && v[v.length - 1] === "'")) {
    return v.slice(1, -1);
  }
  return v;
}

function _stripComment(line) {
  // Naive: strip from first unquoted '#'
  var inSingle = false, inDouble = false;
  for (var i = 0; i < line.length; i++) {
    var c = line[i];
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (c === '#' && !inSingle && !inDouble) return line.slice(0, i).trimEnd();
  }
  return line;
}

function _parse(lines, startIdx, baseIndent) {
  var result  = null;
  var i       = startIdx;

  while (i < lines.length) {
    var raw  = lines[i];
    var line = _stripComment(raw);
    if (line.trim() === '') { i++; continue; }

    var indent = line.match(/^(\s*)/)[1].length;
    if (indent < baseIndent) break;

    // Sequence item
    if (line.trim().startsWith('- ')) {
      if (!Array.isArray(result)) result = [];
      var itemVal = line.trim().slice(2).trim();
      if (itemVal) {
        result.push(_parseScalar(itemVal));
      } else {
        var nested = _parse(lines, i + 1, indent + 2);
        result.push(nested.value);
        i = nested.nextIdx - 1;
      }
      i++; continue;
    }

    // Mapping
    var colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      if (result === null) result = {};
      var key   = line.slice(0, colonIdx).trim();
      var rest  = line.slice(colonIdx + 1).trim();
      if (rest) {
        result[key] = _parseScalar(rest);
      } else {
        var child = _parse(lines, i + 1, indent + 2);
        result[key] = child.value;
        i = child.nextIdx - 1;
      }
      i++; continue;
    }

    i++;
  }

  return { value: result, nextIdx: i };
}

/**
 * Parse a YAML string.
 * @param {string} content
 * @returns {*}
 */
function parse(content) {
  var lines = content.split(/\r?\n/);
  return _parse(lines, 0, 0).value;
}

/**
 * Read and parse a YAML file.
 * @param {string} filePath
 * @returns {*}
 */
function readFile(filePath) {
  var abs = path.resolve(filePath);
  var content = fs.readFileSync(abs, 'utf8');
  return parse(content);
}

/**
 * Read a YAML file only if it exists; return null otherwise.
 * @param {string} filePath
 * @returns {*}
 */
function readFileOptional(filePath) {
  try { return readFile(filePath); }
  catch (_) { return null; }
}

module.exports = { parse, readFile, readFileOptional };
