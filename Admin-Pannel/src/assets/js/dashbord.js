let beforeImg = "";
let afterImg = "";

// buka file
function pickBefore() {
    document.getElementById("beforeInput").click();
}

function pickAfter() {
    document.getElementById("afterInput").click();
}

// preview BEFORE
document.getElementById("beforeInput").addEventListener("change", function(e) {
    let file = e.target.files[0];
    let reader = new FileReader();

    reader.onload = function(event) {
        beforeImg = event.target.result;

        // tampilkan ke preview
        document.getElementById("beforePreview").src = beforeImg;
    };

    reader.readAsDataURL(file);
});

// preview AFTER
document.getElementById("afterInput").addEventListener("change", function(e) {
    let file = e.target.files[0];
    let reader = new FileReader();

    reader.onload = function(event) {
        afterImg = event.target.result;

        document.getElementById("afterPreview").src = afterImg;
    };

    reader.readAsDataURL(file);
});