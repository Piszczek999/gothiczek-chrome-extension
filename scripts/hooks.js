function enableExt() {
  if (!App) {
    console.log("Socket not ready, retrying mine game socket setup...");
    setTimeout(enableExt, 10);
    return;
  }

  hookFunctionn(App, "connectSocket", Ext.init);
}
enableExt();
