db.collection("cctv")
.orderBy("createdAt", "desc")
.onSnapshot(snapshot => {

    let html = "";

    snapshot.forEach(doc => {
        let d = doc.data();

        let waktu = d.createdAt
            ? new Date(d.createdAt.seconds * 1000).toLocaleString()
            : "Loading...";

        html += `
        <div class="card">

            <div class="card-header">
                <span>📅 ${waktu}</span>
                <span>📍 Daily IT</span>
            </div>

            <div class="card-images">

                <div class="img-box">
                    <p>BEFORE</p>
                    <img src="${d.before}" onclick="zoomImage('${d.before}')">
                </div>

                <div class="img-box">
                    <p>AFTER</p>
                    <img src="${d.after}" onclick="zoomImage('${d.after}')">
                </div>

            </div>

        </div>
        `;
    });

    document.getElementById("dailyList").innerHTML = html;
});