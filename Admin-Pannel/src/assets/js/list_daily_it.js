let lastVisible = null;
let firstVisible = null;
let pageSize = 1;
function zoomImage(src) {
    document.getElementById("zoomModal").style.display = "flex";
    document.getElementById("zoomImg").src = src;
}

function closeZoom() {
    document.getElementById("zoomModal").style.display = "none";
}
function searchByDate() {

    let date = document.getElementById("searchDate").value;

    let start = new Date(date);
    start.setHours(0,0,0,0);

    let end = new Date(date);
    end.setHours(23,59,59,999);

    db.collection("cctv")
    .where("createdAt", ">=", start)
    .where("createdAt", "<=", end)
    .get()
    .then(snapshot => {

        let html = "";

        snapshot.forEach(doc => {
            let d = doc.data();

            html += `
            <div class="card">

                <p>${d.keterangan || ""}</p>

                <!-- 🔥 INI YANG BENAR -->
                <img src="${d.before}" width="120" onclick="zoomImage('${d.before}')">
                <img src="${d.after}" width="120" onclick="zoomImage('${d.after}')">

            </div>
            `;
        });

        document.getElementById("dailyList").innerHTML = html;
    });
}