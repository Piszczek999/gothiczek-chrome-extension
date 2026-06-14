function hookFunctionn(target, functionName, callback, options = {}) {
  const {
    before = false,
    preventDoublePatch = true,
    patchFlag = "__patched",
  } = options;

  function tryPatch() {
    const original = target?.[functionName];

    if (typeof original !== "function") {
      console.log(functionName, "is not a function");
      setTimeout(tryPatch, 100);
      return;
    }

    if (preventDoublePatch && original[patchFlag]) {
      return;
    }

    const wrapped = function (...args) {
      if (before) {
        callback.apply(this, args);
      }

      const result = original.apply(this, args);

      if (!before) {
        callback.apply(this, args);
      }

      return result;
    };

    wrapped[patchFlag] = true;
    wrapped.__original = original;

    target[functionName] = wrapped;

    console.log(`${functionName} patched`);
  }

  tryPatch();
}

function oreItemName(itemId) {
  var NAMES = {
    brylka_rudy: "Bryłka rudy",
    brylka_zlota: "Bryłka złota",
    brylka_siarki: "Bryłka siarki",
    brylka_wegla: "Bryłka węgla",
  };
  return NAMES[itemId] || itemId;
}

const timestamp = () => new Date().toLocaleTimeString();

function log(...args) {
  console.log(
    `%c[${timestamp()}] [INFO]`,
    "color: #3b82f6; font-weight: bold;",
    ...args,
  );
}

function error(...args) {
  console.error(
    `%c[${timestamp()}] [ERROR]`,
    "color: #ef4444; font-weight: bold;",
    ...args,
  );
}

function warn(...args) {
  console.warn(
    `%c[${timestamp()}] [WARN]`,
    "color: #f59e0b; font-weight: bold;",
    ...args,
  );
}

function success(...args) {
  console.log(
    `%c[${timestamp()}] [SUCCESS]`,
    "color: #22c55e; font-weight: bold;",
    ...args,
  );
}

function formatTime(time) {
  const totalSeconds = Math.floor(time / 1000);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours > 0 ? `${hours}h` : null, `${minutes}m`, `${seconds}s`]
    .filter(Boolean)
    .join(" ");
}
