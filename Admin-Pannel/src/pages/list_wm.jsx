import { useEffect, useState } from "react";
import Sidebar from "../components/sidebar";

import "../assets/css/list_wm.css";

import {
  collection,
  onSnapshot,
  deleteDoc,
  doc
} from "firebase/firestore";

import { db } from "../api/configuration_conn";

export default function ListWM() {

  const [weeklyData, setWeeklyData] =
    useState([]);

  const [monthlyData, setMonthlyData] =
    useState([]);

  const [search, setSearch] =
    useState("");

  const [filterType, setFilterType] =
    useState("all");

  const [filterDate, setFilterDate] =
    useState("");

  const [modalOpen, setModalOpen] =
    useState(false);

  const [pendingDelete, setPendingDelete] =
    useState(null);

  const [toast, setToast] =
    useState("");

  // ==========================
  // LOAD FIREBASE DATA
  // ==========================
  useEffect(() => {

    const unsubWeekly =
      onSnapshot(
        collection(db, "weekly_check"),
        (snapshot) => {

          const data =
            snapshot.docs.map(doc => ({
              id: doc.id,
              type: "weekly",
              ...doc.data()
            }));

          setWeeklyData(data);

        }
      );

    const unsubMonthly =
      onSnapshot(
        collection(db, "monthly_check"),
        (snapshot) => {

          const data =
            snapshot.docs.map(doc => ({
              id: doc.id,
              type: "monthly",
              ...doc.data()
            }));

          setMonthlyData(data);

        }
      );

    return () => {

      unsubWeekly();
      unsubMonthly();

    };

  }, []);

  // ==========================
  // FORMAT DATE
  // ==========================
  function formatDateCell(tanggal) {

    if (!tanggal) return "-";

    const parts =
      tanggal.split(" pukul ");

    return (
      <>
        <div className="date-primary">
          {parts[0]}
        </div>

        {parts[1] && (
          <div className="date-secondary">
            <i className="ti ti-clock"></i>
            {" "}
            {parts[1]}
          </div>
        )}
      </>
    );

  }

  // ==========================
  // CHIP STATUS
  // ==========================
  function chipVal(val) {

    const isYa =
      val?.toLowerCase() === "ya";

    return (
      <span
        className={`chip ${
          isYa ? "ya" : "tidak"
        }`}
      >
        <i
          className={`ti ${
            isYa
              ? "ti-circle-check"
              : "ti-circle-x"
          }`}
        ></i>

        {val || "-"}
      </span>
    );

  }

  // ==========================
  // DETAIL
  // ==========================
  function formatDetail(d, type) {

    if (type === "weekly") {

      return (
        <div className="detail-list">

          <div className="detail-row">
            <span className="detail-key">
              Restart
            </span>

            {chipVal(d.restart)}
          </div>

          <div className="detail-row">
            <span className="detail-key">
              LAN
            </span>

            {chipVal(d.lan)}
          </div>

        </div>
      );

    }

    return (
      <div className="detail-list">

        <div className="detail-row">
          <span className="detail-key">
            PC
          </span>

          {chipVal(d.pc)}
        </div>

        <div className="detail-row">
          <span className="detail-key">
            CCTV
          </span>

          {chipVal(d.cctv)}
        </div>

        <div className="detail-row">
          <span className="detail-key">
            Laptop
          </span>

          {chipVal(d.laptop)}
        </div>

      </div>
    );

  }

  // ==========================
  // FILTER DATA
  // ==========================
  let data =
    [...weeklyData, ...monthlyData];

  if (filterType !== "all") {

    data =
      data.filter(
        d => d.type === filterType
      );

  }

  if (search) {

    data =
      data.filter(d =>
        JSON.stringify(d)
          .toLowerCase()
          .includes(
            search.toLowerCase()
          )
      );

  }

  if (filterDate) {

    const selected =
      new Date(filterDate);

    data =
      data.filter(d => {

        if (!d.createdAt)
          return false;

        const dd =
          new Date(
            d.createdAt.seconds * 1000
          );

        return (
          dd.getFullYear() ===
            selected.getFullYear() &&
          dd.getMonth() ===
            selected.getMonth() &&
          dd.getDate() ===
            selected.getDate()
        );

      });

  }

  data.sort(
    (a, b) =>
      (b.createdAt?.seconds || 0) -
      (a.createdAt?.seconds || 0)
  );

  // ==========================
  // DELETE
  // ==========================
  async function confirmDelete() {

    if (!pendingDelete) return;

    try {

      await deleteDoc(
        doc(
          db,
          pendingDelete.collection,
          pendingDelete.id
        )
      );

      showToast(
        "Data berhasil dihapus"
      );

    } catch {

      showToast(
        "Gagal menghapus data"
      );

    }

    closeModal();

  }

  function openModal(collection, id) {

    setPendingDelete({
      collection,
      id
    });

    setModalOpen(true);

  }

  function closeModal() {

    setModalOpen(false);

    setPendingDelete(null);

  }

  function showToast(msg) {

    setToast(msg);

    setTimeout(() => {
      setToast("");
    }, 3000);

  }

  // ==========================
  // JSX
  // ==========================
  return (
    <>

      <Sidebar />

      <div className="content">

        {/* HEADER */}
        <div className="page-header">

          <div className="breadcrumb">

            <i className="ti ti-home"></i>

            Dashboard

            <i className="ti ti-chevron-right"></i>

            List Weekly & Monthly Check IT

          </div>

          <h1>
            List Weekly & Monthly IT
          </h1>

          <p>
            Riwayat pemeliharaan
            infrastruktur jaringan dan
            perangkat
          </p>

        </div>

        {/* STATS */}
        <div className="stats-row">

          <div className="stat-card">

            <div className="stat-icon total">
              <i className="ti ti-database"></i>
            </div>

            <div className="stat-info">

              <div className="val">
                {data.length}
              </div>

              <div className="lbl">
                Total Data
              </div>

            </div>

          </div>

          <div className="stat-card">

            <div className="stat-icon weekly">
              <i className="ti ti-refresh"></i>
            </div>

            <div className="stat-info">

              <div className="val">
                {
                  data.filter(
                    d =>
                      d.type ===
                      "weekly"
                  ).length
                }
              </div>

              <div className="lbl">
                Weekly
              </div>

            </div>

          </div>

          <div className="stat-card">

            <div className="stat-icon monthly">
              <i className="ti ti-calendar-stats"></i>
            </div>

            <div className="stat-info">

              <div className="val">
                {
                  data.filter(
                    d =>
                      d.type ===
                      "monthly"
                  ).length
                }
              </div>

              <div className="lbl">
                Monthly
              </div>

            </div>

          </div>

        </div>

        {/* FILTER */}
        <div className="filter-bar">

          <div className="search-wrap">

            <i className="ti ti-search"></i>

            <input
              type="text"
              placeholder="Cari data..."
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
            />

          </div>

          <select
            value={filterType}
            onChange={(e) =>
              setFilterType(
                e.target.value
              )
            }
          >

            <option value="all">
              Semua tipe
            </option>

            <option value="weekly">
              Weekly
            </option>

            <option value="monthly">
              Monthly
            </option>

          </select>

          <input
            type="date"
            value={filterDate}
            onChange={(e) =>
              setFilterDate(
                e.target.value
              )
            }
          />

        </div>

        {/* TABLE */}
        <div className="table-wrap">

          <table>

            <thead>

              <tr>

                <th>No</th>

                <th>Tanggal</th>

                <th>Tipe</th>

                <th>Detail</th>

                <th>Aksi</th>

              </tr>

            </thead>

            <tbody>

              {data.length === 0 ? (

                <tr>

                  <td
                    colSpan="5"
                    className="empty-state"
                  >

                    <i className="ti ti-inbox"></i>

                    <p>
                      Tidak ada data
                    </p>

                  </td>

                </tr>

              ) : (

                data.map((d, i) => (

                  <tr key={d.id}>

                    <td>
                      {i + 1}
                    </td>

                    <td>
                      {formatDateCell(
                        d.tanggal
                      )}
                    </td>

                    <td>

                      <span
                        className={`badge ${d.type}`}
                      >

                        <i
                          className={`ti ${
                            d.type ===
                            "weekly"
                              ? "ti-refresh"
                              : "ti-calendar-stats"
                          }`}
                        ></i>

                        {d.type}

                      </span>

                    </td>

                    <td>
                      {formatDetail(
                        d,
                        d.type
                      )}
                    </td>

                    <td>

                      <button
                        className="btn-delete"
                        onClick={() =>
                          openModal(
                            `${d.type}_check`,
                            d.id
                          )
                        }
                      >

                        <i className="ti ti-trash"></i>

                        Hapus

                      </button>

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* MODAL */}
      {modalOpen && (

        <div
          className="modal-backdrop open"
          onClick={closeModal}
        >

          <div
            className="modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="modal-icon">
              <i className="ti ti-trash"></i>
            </div>

            <h3>Hapus Data?</h3>

            <p>
              Data yang dihapus tidak
              dapat dikembalikan.
            </p>

            <div className="modal-actions">

              <button
                className="btn-cancel"
                onClick={closeModal}
              >
                Batal
              </button>

              <button
                className="btn-confirm-del"
                onClick={
                  confirmDelete
                }
              >
                Ya, Hapus
              </button>

            </div>

          </div>

        </div>

      )}

      {/* TOAST */}
      {toast && (

        <div
          id="toast"
          className="show"
        >

          <i className="ti ti-circle-check"></i>

          <span>{toast}</span>

        </div>

      )}

    </>
  );
}