document.documentElement.dataset.theme =
  localStorage.getItem("sort-score-theme") ||
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

function signIn(role) {
  sessionStorage.setItem("sort-score-demo-role", role);
  location.replace("index.html#" + role);
}

document.querySelectorAll("[data-role]").forEach((button) => {
  button.onclick = () => signIn(button.dataset.role);
});

document.getElementById("login").onsubmit = (event) => {
  event.preventDefault();
  const username = document
    .getElementById("username")
    .value.trim()
    .toLowerCase();
  const password = document.getElementById("password").value;
  const role = new Map([
    ["barangay", "staff"],
    ["cashier", "pos"],
  ]).get(username);
  if (role && password === "demo") signIn(role);
  else
    document.getElementById("login-error").textContent =
      "Enter a demo username and password, or choose a quick link.";
};
