db.collection("laporan").onSnapshot(snapshot => {
    let html = "";

    snapshot.forEach(doc => {
        let d = doc.data();

        html += `
            <tr>
                <td>${d.masalah}</td>
                <td>${d.analisa}</td>
                <td>${d.solusi}</td>
            </tr>
        `;
    });

    document.querySelector("table").innerHTML = html;
});

function simpanData() {
    db.collection("laporan").add({
        masalah: "Pintu rusak",
        analisa: "Sensor error",
        solusi: "Diperbaiki",
        waktu: new Date()
    });

    alert("Data tersimpan!");
}