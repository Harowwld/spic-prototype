const branch = "Store-1A",
  kiosk = "Kiosk-1A";
function randomId() {
  let digits = "";
  while (digits.length < 24)
    for (const byte of crypto.getRandomValues(new Uint8Array(32)))
      if (byte < 250) digits += byte % 10;
  return digits.slice(0, 24);
}
const maxVoucherValue = 99999999;
const voucherTotal = (items) => items.reduce((total, item) => total + item.value, 0);
const code = (v) => v.id + String(v.value).padStart(8, "0");
function transaction(mode, run) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("sort-score-v1", 1);
    request.onupgradeneeded = () => {
      for (const key of ["issued", "sales", "failures"])
        request.result.createObjectStore(key, { keyPath: "id" });
    };
    let blocked = false;
    request.onerror = request.onblocked = () => {
      blocked = true;
      reject("storage");
    };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) {
        db.close();
        return;
      }
      try {
        const tx = db.transaction(["issued", "sales", "failures"], mode);
        let result,
          reason = "storage";
        tx.oncomplete = () => resolve(result);
        tx.onabort = () => reject(reason);
        const fail = (e) => {
          reason = e;
          tx.abort();
        };
        try {
          run(
            (name) => tx.objectStore(name),
            (r) => (result = r),
            fail,
          );
        } catch {
          fail("storage");
        }
      } catch {
        reject("storage");
      } finally {
        db.close();
      }
    };
  });
}
function logFailure(error) {
  return transaction("readwrite", (s) =>
    s("failures").add({ error, id: randomId(), time: Date.now(), kiosk }),
  );
}
function issue(items) {
  const value = voucherTotal(items);
  if (!items.length || !Number.isSafeInteger(value) || value <= 0 || value > maxVoucherValue)
    return Promise.reject("voucherLimit");
  return transaction("readwrite", (s, done) => {
    const v = { items, value, id: randomId(), time: Date.now(), kiosk, branch };
    s("issued").add(v);
    done(v);
  });
}
function listIssued() {
  return transaction(
    "readonly",
    (s, done) =>
      (s("issued").getAll().onsuccess = (e) =>
        done(e.target.result.sort((a, b) => b.time - a.time))),
  );
}
function validate(codes, store, subtotal = null) {
  const commit = subtotal !== null;
  return transaction(commit ? "readwrite" : "readonly", (s, done, fail) => {
    if (!codes.length || new Set(codes).size !== codes.length)
      return fail("duplicate");
    const issued = s("issued"),
      rows = [];
    for (const input of codes) {
      if (!/^\d{32}$/.test(input)) return fail("invalid");
      issued.get(input.slice(0, 24)).onsuccess = (e) => {
        try {
          const v = e.target.result;
          if (!v) return fail("unknown");
          if (code(v) !== input) return fail("invalid");
          if (v.branch !== store || store !== branch || v.kiosk !== kiosk)
            return fail("wrong");
          if (v.sale) return fail("used");
          rows.push(v);
          if (rows.length !== codes.length) return;
          if (commit) {
            const total = rows.reduce((n, v) => n + v.value, 0);
            if (!Number.isSafeInteger(subtotal) || subtotal < total)
              return fail("excess");
            const id = randomId();
            s("sales").add({
              id,
              time: Date.now(),
              subtotal,
              total,
              ids: rows.map((v) => v.id),
            });
            for (const row of rows) {
              row.sale = id;
              issued.put(row);
            }
          }
          done(rows);
        } catch {
          fail("storage");
        }
      };
    }
  });
}
