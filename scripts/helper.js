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
