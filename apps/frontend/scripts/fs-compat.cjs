/**
 * WSL / 9p filesystem compatibility shim.
 *
 * When the repo lives on a Windows drive mounted into WSL (`/mnt/<x>`, a 9p
 * mount), files are owned by uid=0 and the mount rejects `chmod`, `utimes`,
 * and the `copy_file_range`/reflink path that Node's `fs.copyFile` uses — all
 * with `EPERM` — even though the operations are effectively no-ops there.
 * Next.js' build performs all three, so it cannot complete without this.
 *
 * The shim is SAFE on normal filesystems (Linux/macOS/Vercel): it only
 * intercepts `EPERM`, letting every other error and the real syscall behave
 * exactly as before. Loaded via `NODE_OPTIONS=--require ./scripts/fs-compat.cjs`.
 */
const fs = require("fs");

function tolerantSync(original) {
  return function (...args) {
    try {
      return original.apply(fs, args);
    } catch (err) {
      if (err && err.code === "EPERM") return undefined;
      throw err;
    }
  };
}

function tolerantCb(original) {
  return function (...args) {
    const cb = args[args.length - 1];
    if (typeof cb !== "function") return original.apply(fs, args);
    const wrapped = (err, ...rest) => {
      if (err && err.code === "EPERM") return cb(null, ...rest);
      return cb(err, ...rest);
    };
    return original.apply(fs, [...args.slice(0, -1), wrapped]);
  };
}

for (const name of ["chmod", "lchmod", "fchmod", "utimes", "futimes", "lutimes"]) {
  if (typeof fs[name] === "function") fs[name] = tolerantCb(fs[name]);
  const sync = `${name}Sync`;
  if (typeof fs[sync] === "function") fs[sync] = tolerantSync(fs[sync]);
}

if (fs.promises) {
  for (const name of ["chmod", "lchmod", "utimes", "lutimes"]) {
    const original = fs.promises[name];
    if (typeof original !== "function") continue;
    fs.promises[name] = async (...args) => {
      try {
        return await original.apply(fs.promises, args);
      } catch (err) {
        if (err && err.code === "EPERM") return undefined;
        throw err;
      }
    };
  }
}

// copyFile: try the real syscall, fall back to read+write only on EPERM.
const origCopySync = fs.copyFileSync;
fs.copyFileSync = function (src, dest, mode) {
  try {
    return origCopySync.call(fs, src, dest, mode);
  } catch (err) {
    if (err && err.code === "EPERM") {
      return fs.writeFileSync(dest, fs.readFileSync(src));
    }
    throw err;
  }
};

const origCopy = fs.copyFile;
fs.copyFile = function (src, dest, ...rest) {
  const cb = rest[rest.length - 1];
  const done = typeof cb === "function" ? cb : () => {};
  origCopy.call(fs, src, dest, ...rest.slice(0, -1), (err) => {
    if (err && err.code === "EPERM") {
      try {
        fs.writeFileSync(dest, fs.readFileSync(src));
        return done(null);
      } catch (fallbackErr) {
        return done(fallbackErr);
      }
    }
    return done(err);
  });
};

if (fs.promises && typeof fs.promises.copyFile === "function") {
  const origCopyP = fs.promises.copyFile;
  fs.promises.copyFile = async (src, dest, mode) => {
    try {
      return await origCopyP.call(fs.promises, src, dest, mode);
    } catch (err) {
      if (err && err.code === "EPERM") {
        return fs.promises.writeFile(dest, await fs.promises.readFile(src));
      }
      throw err;
    }
  };
}
