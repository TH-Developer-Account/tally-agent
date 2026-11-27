// Treats null, empty strings, and arrays/objects holding only empty values as "no result".
function isEmptyJsonResult(value) {
  if (value === null || value === undefined || value === '') {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every(isEmptyJsonResult);
  }
  if (typeof value === 'object') {
    return Object.values(value).every(isEmptyJsonResult);
  }
  return false;
}

module.exports = { isEmptyJsonResult };