import Sidebar from "../components/sidebar";
import "../assets/css/public.css";
import "../assets/css/Tanggungjawab.css";
export default function TanggungJawabIT() {
  return (
    <>

      <Sidebar />

      <div className="content">

        <div className="main-card">

          <h2 className="title">
            Tugas dan tanggung jawab
          </h2>

          <p className="subtitle">
            menjaga dan memelihara
            software dan hardware
          </p>

          <div className="card-grid">

            <div className="info-card">

              <h3>
                Software
                (Perangkat Lunak)
              </h3>

              <p>
                membantu pengecekan
                apabila ada software
                yang terkendala baik
                itu VHP, MS Office,
                lock key pintu, lock
                berangkas, dan
                pengecekan database
                hosting.
              </p>

            </div>

            <div className="info-card">

              <h3>
                Hardware
                (Perangkat Keras)
              </h3>

              <p>
                menjaga semua
                perangkat komputer,
                jaringan internet,
                printer, jaringan
                telepon, hardware
                telepon, jaringan TV,
                CCTV di ruangan
                server.
              </p>

            </div>

          </div>

        </div>

      </div>

    </>
  );
}