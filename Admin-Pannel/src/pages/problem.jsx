import { useState } from "react";

import "../assets/css/dashbord.css";
import "../assets/css/public.css";
import "../assets/css/problem.css";

import { Link, useLocation } from "react-router-dom";

import {
  collection,
  addDoc
} from "firebase/firestore";

import { db } from "../api/configuration_conn";
import Sidebar from "../components/sidebar";

export default function Problem() {

  const location =
    useLocation();

  const [judul, setJudul] =
    useState("");

  const [
    deskripsi,
    setDeskripsi
  ] = useState("");

  const [solusi, setSolusi] =
    useState("");

  // ==========================
  // SUBMIT
  // ==========================
  async function handleSubmit(e) {

    e.preventDefault();

    try {

      await addDoc(
        collection(db, "laporan"),
        {
          judul,
          deskripsi,
          solusi,
          waktu: new Date()
        }
      );

      alert(
        "Data berhasil disimpan!"
      );

      // RESET FORM
      setJudul("");
      setDeskripsi("");
      setSolusi("");

    } catch (error) {

      console.log(error);

      alert("Gagal simpan data");

    }

  }

  return (
    <div className="layout">

      {/* SIDEBAR */}
      <Sidebar />

      {/* CONTENT */}
      <div className="content">

        <div className="card_pb">

          <h2>
            Tambahkan Masalah
          </h2>

          <form onSubmit={handleSubmit}>

            {/* JUDUL */}
            <div className="form-group">

              <label>
                Judul Masalah
              </label>

              <input
                type="text"
                placeholder="Masukkan judul masalah"
                value={judul}
                onChange={(e) =>
                  setJudul(
                    e.target.value
                  )
                }
              />

            </div>

            {/* DESKRIPSI */}
            <div className="form-group">

              <label>
                Detail Masalah
              </label>

              <textarea
                placeholder="Masukkan detail masalah"
                value={deskripsi}
                onChange={(e) =>
                  setDeskripsi(
                    e.target.value
                  )
                }
              />

            </div>

            {/* SOLUSI */}
            <div className="form-group">

              <label>
                Solusi
              </label>

              <textarea
                placeholder="Masukkan solusi masalah"
                value={solusi}
                onChange={(e) =>
                  setSolusi(
                    e.target.value
                  )
                }
              />

            </div>

            {/* BUTTON */}
            <div className="form-footer">

              <button type="submit">
                💾 Simpan Data
              </button>

            </div>

          </form>

        </div>

      </div>

    </div>
  );
}