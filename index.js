'use strict';

/**
 * yaml-config-reader v1.0.0
 * Added sequences and nested block mappings. readFileOptional and comment
 * stripping added in v1.1.1.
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
  if ((v[0] === '"' && v[v.length-1] === '"') ||
      (v[0] === "'" && v[v.length-1] === "'")) return v.slice(1,-1);
  return v;
}

function _parse(lines, startIdx, baseIndent) {
  var result = null;
  var i = startIdx;

  while (i < lines.length) {
    var line   = lines[i];
    var trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) { i++; continue; }

    var indent = line.match(/^(\s*)/)[1].length;
    if (indent < baseIndent) break;

    if (trimmed.startsWith('- ')) {
      if (!Array.isArray(result)) result = [];
      var itemVal = trimmed.slice(2).trim();
      if (itemVal) {
        result.push(_parseScalar(itemVal));
      } else {
        var nested = _parse(lines, i + 1, indent + 2);
        result.push(nested.value);
        i = nested.nextIdx - 1;
      }
      i++; continue;
    }

    var colonIdx = trimmed.indexOf(':');
    if (colonIdx > 0) {
      if (result === null) result = {};
      var key  = trimmed.slice(0, colonIdx).trim();
      var rest = trimmed.slice(colonIdx + 1).trim();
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

function parse(content) {
  return _parse(content.split(/\r?\n/), 0, 0).value;
}

function readFile(filePath) {
  return parse(fs.readFileSync(path.resolve(filePath), 'utf8'));
}

module.exports = { parse, readFile };
