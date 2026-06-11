function register() {
    let email = document.getElementById("registerEmail").value.trim();
    let password = document.getElementById("registerPassword").value;

    console.log("EMAIL:", email); // DEBUG
    console.log("password:",password)

    // VALIDASI WAJIB
    if (!email || !password) {
        alert("Email dan password wajib diisi!");
        return;
    }

    if (password.length < 6) {
        alert("Password minimal 6 karakter!");
        return;
    }

    firebase.auth().createUserWithEmailAndPassword(email, password)
    .then((userCredential) => {
        alert("Register berhasil!");
        closeModal();
    })
    .catch(error => {
        console.log("CODE:", error.code);
        console.log("MESSAGE:", error.message);
        console.log("FULL ERROR:", error);

        alert(error.code + "\n" + error.message);
    });
}
// firebase.auth().onAuthStateChanged(user => {
//     if (!user) {
//         // kalau belum login
//         if (window.location.pathname.includes("dashboard")) {
//             window.location.href = "../login.html";
//         }
//     }
// });
function login(event) {
    event.preventDefault();

    let email = document.getElementById("loginEmail").value.trim();
    let password = document.getElementById("loginPassword").value;

    console.log("LOGIN EMAIL:", email);
    console.log("password:", password)
    auth.signInWithEmailAndPassword(email, password)
    .then(() => {
        alert("Login berhasil");
        window.location.href = "dashbord/index.html";
    })
    .catch(error => {
        alert(error.message);
    });
}

function simpanData() {
    let infoBefore = document.getElementById("infoBefore").value;
    let infoAfter = document.getElementById("infoAfter").value;

    if (!beforeImg || !afterImg) {
        alert("Upload kedua gambar!");
        return;
    }

    db.collection("cctv").add({
        before: beforeImg,
        after: afterImg,
        infoBefore: infoBefore,
        infoAfter: infoAfter,

        // 🔥 AUTO DATE DARI FIREBASE
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(() => {
        alert("Data berhasil disimpan!");
         // refresh halaman
        location.reload();
    })
    .catch(err => alert(err.message));
}
