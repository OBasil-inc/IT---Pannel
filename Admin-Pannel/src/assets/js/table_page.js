let currentPage = 1;
const rowsPerPage = 5;

function showPage(page) {
    const rows = document.querySelectorAll("table tr:not(:first-child)");

    rows.forEach((row, index) => {
        row.style.display =
            index >= (page - 1) * rowsPerPage &&
            index < page * rowsPerPage
            ? ""
            : "none";
    });

    document.getElementById("pageInfo").innerText = "Page " + page;
}

function nextPage() {
    currentPage++;
    showPage(currentPage);
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        showPage(currentPage);
    }
}

showPage(currentPage);
