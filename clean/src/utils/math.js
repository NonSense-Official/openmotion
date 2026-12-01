const IDENTITY_MAT4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function parseFixedNumberList(raw, count) {
  const parts = String(raw).split(',').map((item) => parseFloat(item.trim()));
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(Number.isFinite(parts[i]) ? parts[i] : 0);
  }
  return result;
}

export { IDENTITY_MAT4, parseFixedNumberList };
