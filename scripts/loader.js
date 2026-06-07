const ext = new ExtensionController();

function enableExt() {
  if (!App) {
    setTimeout(enableExt, 10);
    return;
  }

  hookFunctionn(App, "connectSocket", () => ext.init());
}
enableExt();
