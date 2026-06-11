import { useEffect, useState } from "react";
import "../assets/css/public.css";
import "../assets/css/list_problem.css";
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc
} from "firebase/firestore";

import { db } from "../api/configuration_conn";
import { Link, useLocation } from "react-router-dom";
import Sidebar from "../components/sidebar";

export default function ListProblem() {

  const location = useLocation();
  const [problems, setProblems] =
    useState([]);
  const [selectedId, setSelectedId] =
    useState(null);
  const [showModal, setShowModal] =
    useState(false);
  const [formData, setFormData] =
    useState({
      judul: "",
      deskripsi: "",
      solusi: ""
    });

  // ======================
  // LOAD DATA
  // ======================
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "laporan"),
      (snapshot) => {
        const arr = [];
        snapshot.forEach((docItem) => {
          arr.push({
            id: docItem.id,
            ...docItem.data()
          });
        });
        setProblems(arr);
      }
    );
    return () => unsub();
  }, []);

  // ======================
  // TRUNCATE
  // ======================
  function truncateText(
    text,
    maxLength = 80
  ) {
    if (!text) return "";
    return text.length > maxLength
      ? text.substring(0, maxLength) +
          "..."
      : text;
  }
  // ======================
  // OPEN MODAL
  // ======================
  function openModal(item) {
    console.log("openModal dipanggil", item); // ← tambahkan ini
    setSelectedId(item.id);
    setFormData({
      judul: item.judul,
      deskripsi: item.deskripsi,
      solusi: item.solusi
    });
    setShowModal(true);
  }
  // ======================
  // UPDATE
  // ======================
  async function updateData() {
    try {
      await updateDoc(
        doc(db, "laporan", selectedId),
        {
          judul: formData.judul,
          deskripsi:
            formData.deskripsi,
          solusi: formData.solusi
        }
      );
      alert("Data berhasil diupdate");
      setShowModal(false);
    } catch (err) {
      console.log(err);
      alert("Gagal update");
    }
  }
  // ======================
  // DELETE
  // ======================
  async function deleteData(id) {
    const confirmDelete =
      window.confirm(
        "Yakin ingin hapus data?"
      );
    if (!confirmDelete) return;
    try {
      await deleteDoc(
        doc(db, "laporan", id)
      );
      alert("Data berhasil dihapus");
      setShowModal(false);
    } catch (err) {
      console.log(err);
      alert("Gagal hapus");
    }
  }
  return (
    <>
      {/* Sidebar */}
      <Sidebar />
      {/* CONTENT */}
      <div className="main">
        <div className="card">
          <div className="card-header">
            <h1>
              Daftar Masalah
            </h1>
          </div>
          <div className="scroll-x">
            <table className="mtk">
              <thead>
                <tr>
                  <th>NO</th>
                  <th>Nama Masalah</th>
                  <th>Analisa</th>
                  <th>Penyelesaian</th>
                  <th>Opsi</th>
                </tr>
              </thead>
              <tbody>
                {problems.map(
                  (item, index) => (
                    <tr
                      key={item.id}
                      onClick={() =>
                        openModal(item)
                      }
                      style={{
                        cursor: "pointer"
                      }}
                    >
                      <td>{index + 1}</td>
                      <td>{item.judul}</td>
                      <td>{truncateText(item.deskripsi)}</td>
                      <td>{truncateText(item.solusi)}</td>
                      <td>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteData(
                              item.id
                            );
                          }}
                          className="btn-delete"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <div
          className="modal-backdrop open"
          onClick={() =>
            setShowModal(false)
          }
        >
          <div
            className="modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <h2>Detail Masalah</h2>
            <div className="form-group">
              <label>Judul</label>
              <input
                type="text"
                value={
                  formData.judul
                }
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    judul:
                      e.target.value
                  })
                }
              />
            </div>
            <div className="form-group">
              <label>Deskripsi</label>
              <textarea
                value={
                  formData.deskripsi
                }
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    deskripsi:
                      e.target.value
                  })
                }
              />
            </div>
            <div className="form-group">
              <label>Solusi</label>
              <textarea
                value={
                  formData.solusi
                }
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    solusi:
                      e.target.value
                  })
                }
              />
            </div>
            <div className="modal-btns">
              <button
                className="modal-btn cancel"
                onClick={() =>
                  setShowModal(false)
                }
              >Batal</button>
              <button
                className="modal-btn"
                onClick={updateData}
              >Update</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}