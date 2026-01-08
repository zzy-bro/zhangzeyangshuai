const CODE_TTL_MS = 5 * 60 * 1000;

const store = new Map();

function setOutId(phoneNumber, outId) {
  store.set(phoneNumber, {
    outId: String(outId),
    expireAt: Date.now() + CODE_TTL_MS,
  });
}

function getOutId(phoneNumber) {
  const item = store.get(phoneNumber);
  if (!item) return null;
  if (Date.now() > item.expireAt) {
    store.delete(phoneNumber);
    return null;
  }
  return item.outId;
}

function consumeOutId(phoneNumber) {
  const outId = getOutId(phoneNumber);
  if (!outId) return null;
  store.delete(phoneNumber);
  return outId;
}

function setCode(phoneNumber, code) {
  setOutId(phoneNumber, code);
}

function getCode(phoneNumber) {
  return getOutId(phoneNumber);
}

function consumeCode(phoneNumber) {
  return !!consumeOutId(phoneNumber);
}

module.exports = {
  setOutId,
  getOutId,
  consumeOutId,
  setCode,
  getCode,
  consumeCode,
};
