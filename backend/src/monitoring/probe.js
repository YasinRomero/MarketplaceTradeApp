export const createProbe = (check, { timeoutMs = 2000 } = {}) => {
  let pending;

  return async () => {
    if (!pending) {
      pending = Promise.resolve()
        .then(check)
        .then(() => true, () => false)
        .finally(() => { pending = undefined; });
    }

    let timeout;
    try {
      return await Promise.race([
        pending,
        new Promise(resolve => { timeout = setTimeout(resolve, timeoutMs, false); })
      ]);
    } finally {
      clearTimeout(timeout);
    }
  };
};
