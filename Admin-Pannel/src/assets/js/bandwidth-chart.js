const ctx =
document
  .getElementById("bandwidthChart")
  .getContext("2d");

const chart =
new Chart(ctx, {

  type: "line",

  data: {

    labels: [],

    datasets: [

      {
        label: "Download Mbps",
        data: [],
        borderWidth: 2
      },

      {
        label: "Upload Mbps",
        data: [],
        borderWidth: 2
      }

    ]

  },

  options: {

    responsive: true,

    animation: false,

    scales: {

      y: {
        beginAtZero: true
      }

    }

  }

});


// ==========================
// LOAD FIREBASE DATA
// ==========================

firebase
.database()
.ref("network/history")
.limitToLast(20)
.on("value", snapshot => {

  const data =
    snapshot.val();

  if (!data) return;

  const labels = [];
  const download = [];
  const upload = [];

  Object.values(data)
  .forEach(item => {

    labels.push("");

    download.push(
      item.download / 1000000
    );

    upload.push(
      item.upload / 1000000
    );

  });

  chart.data.labels = labels;

  chart.data.datasets[0].data =
    download;

  chart.data.datasets[1].data =
    upload;

  chart.update();

});