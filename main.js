const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { VaultService } = require("./service/vaultService");

const vaultService = new VaultService();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  mainWindow.loadFile("renderer/index.html");
}


ipcMain.handle("recover-vault", async (event, input) => {
  try {
    const result = vaultService.recoverVault(input);
    return result;
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle("generate-rsa-key", async (_, password) => {
  try {
    const result = vaultService.generateRsaKeyPair(password);
    return { success: true, result };
  } catch (err) {
    return { success: false, error: err.message };
  }
});


app.whenReady().then(createWindow);
