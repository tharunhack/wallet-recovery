// GENERATE RSA KEYS
document.getElementById("generateBtn").addEventListener("click", async () => {
  const password = document.getElementById("password").value;
  if (!password) return alert("Password required");

  const response = await window.vaultAPI.generateRSAKey(password);

  if (!response.success) {
    alert(response.error);
    return;
  }

  const { publicKey, privateKey } = response.result;

  // Fill textareas
  document.getElementById("publicKey").value = publicKey;
  document.getElementById("privateKey").value = privateKey;

  // Show the entire result div
  document.getElementById("result").classList.remove("hidden");
});

// COPY PUBLIC KEY
function copyPublicKey() {
  const publicKeyTextarea = document.getElementById("publicKey");
  if (!publicKeyTextarea.value) return alert("No public key to copy");

  navigator.clipboard.writeText(publicKeyTextarea.value)
    .then(() => alert("Public key copied to clipboard"))
    .catch(err => alert("Failed to copy: " + err));
}

// DOWNLOAD PRIVATE KEY
function downloadPrivateKey() {
  const privateKeyTextarea = document.getElementById("privateKey");
  if (!privateKeyTextarea.value) return alert("No private key to download");

  const blob = new Blob([privateKeyTextarea.value], { type: "text/plain" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "private-key.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
