function searchTable() {
    let input = document.getElementById("searchInput");
    let filter = input.value.toLowerCase();
    let table = document.querySelector("table");
    let tr = table.getElementsByTagName("tr");

    for (let i = 1; i < tr.length; i++) {
        let rowText = tr[i].innerText.toLowerCase();

        if (filter === "") {
            // kalau search kosong → tampilkan semua
            // tr[i].style.display = "";
            currentPage = 1;
            showPage(currentPage);
        } else {
            if (rowText.includes(filter)) {
                tr[i].style.display = "";
            } else {
                tr[i].style.display = "none";
            }
        }
    }
}