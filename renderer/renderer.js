document.getElementById("recoverBtn").addEventListener("click", async () => {
  const backupFiles = [];
  const file1 = document.getElementById("backup1").files[0];
  const file2 = document.getElementById("backup2").files[0];
  const privateKeyFile = document.getElementById("privateKeyFile").files[0];
  const privateKeyPassword = document.getElementById("password").value;

  if (!file1 || !file2 || !privateKeyFile || !privateKeyPassword) {
    alert("All fields are required");
    return;
  }

  const readFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(JSON.parse(reader.result));
      reader.onerror = reject;
      reader.readAsText(file);
    });

  try {
    backupFiles.push(await readFile(file1));
    backupFiles.push(await readFile(file2));

    const encryptedPrivateKey = await readFile(privateKeyFile);

    const result = await window.vaultAPI.recoverVault({
      backupFiles,
      encryptedPrivateKey,
      privateKeyPassword
    });

    document.getElementById("output").textContent = result;
  } catch (err) {
    document.getElementById("output").textContent = "Error: " + err.message;
  }
});
