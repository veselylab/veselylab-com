(() => {
  const form = document.getElementById("jaybird");
  const button = form.querySelector("button");
  const status = form.querySelector(".jb-status");
  let key = null; // same key for retries of one submission
  form.addEventListener("input", () => { key = null; });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form));
    const token = data["cf-turnstile-response"];
    delete data["cf-turnstile-response"];
    if (!token) { status.textContent = "Please wait for the verification to finish and try again."; return; }
    key ??= crypto.randomUUID();
    button.disabled = true;
    status.textContent = "Sending…";
    let code = 0;
    try {
      const response = await fetch(form.dataset.api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, site_id: form.dataset.site, idempotency_key: key, turnstile_token: token }),
        signal: AbortSignal.timeout(20000),
      });
      code = response.status;
    } catch { /* offline */ }
    if (code === 202) { form.reset(); key = null; }
    status.textContent =
      code === 202 ? "Thank you, your message has been sent." :
      code === 400 ? "Please check the details you entered." :
      code === 429 ? "Too many attempts. Please try again in a minute." :
      "Sending failed. Your details are still here, please try again.";
    window.turnstile?.reset(form.querySelector(".cf-turnstile"));
    button.disabled = false;
  });
  // Only the ready script enables the button. Without it the browser would submit the form on its own.
  status.textContent = "";
  button.disabled = false;
})();
