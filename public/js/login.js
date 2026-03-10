const form = document.getElementById("login-form");
const errorMsg = document.getElementById("error-msg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorMsg.style.display = "none";

  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  try {
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (res.ok) {
      window.location.href = "/admin/dashboard";
    } else {
      const data = await res.json();
      errorMsg.textContent = data.error || "Login failed";
      errorMsg.style.display = "block";
    }
  } catch {
    errorMsg.textContent = "Connection error";
    errorMsg.style.display = "block";
  }
});
