// ":" separates parameters in Tally's /ACTION:CALL syntax, so it must never reach the command line.
const RECORD_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

function isValidRecordId(value) {
  return typeof value === 'string' && RECORD_ID_PATTERN.test(value);
}

module.exports = { isValidRecordId };