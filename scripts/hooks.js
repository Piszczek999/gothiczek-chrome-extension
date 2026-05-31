function enableExt() {
  if (!App) {
    console.log("Socket not ready, retrying extension setup...");
    setTimeout(enableExt, 10);
    return;
  }
  hookFunctionn(App, "initTavernChat", Ext.init);
}
enableExt();
