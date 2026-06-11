function openModal() {
    document.getElementById("registerModal").style.display = "flex";
}

function closeModal() {
    document.getElementById("registerModal").style.display = "none";
}

window.onclick = function(event) {
    let modal = document.getElementById("registerModal");
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

// ==========================
// LOGIN FUNCTION
// ==========================

function login(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    firebase.auth()
        .signInWithEmailAndPassword(email, password)
        .then(() => {

            console.log("Login success");

            // start monitoring
            return fetch("http://localhost:3000/start-monitor", {
                method: "POST"
            });

        })
        .then(() => {
            console.log("Monitoring Started");

            window.location.href = "dashbord/index.html";
        })
        .catch((err) => {
            console.log("Error:", err);

            // tetap masuk dashboard kalau mau
            window.location.href = "dashbord/index.html";
        });
}





