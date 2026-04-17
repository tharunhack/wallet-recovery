const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("vaultAPI", {
  recoverVault: (input) => ipcRenderer.invoke("recover-vault", input),
  generateRSAKey: (password) =>
    ipcRenderer.invoke("generate-rsa-key", password),
});
