import { useState } from "react";
import { db } from "../api/configuration_conn";
import { collection, addDoc } from "firebase/firestore";

import Sidebar from "../components/Sidebar";

export default function WeeklyMonthly() {

  // ======================
  // STATE
  // ======================

  const [weekly, setWeekly] = useState({
    restart: "",
    lan: "",
  });

  const [monthly, setMonthly] = useState({
    pc: "",
    cctv: "",
    laptop: "",
  });

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  // ======================
  // TOAST
  // ======================

  const showToast = (
    message,
    type = "success"
  ) => {

    setToast({
      show: true,
      message,
      type,
    });

    setTimeout(() => {
      setToast({
        show: false,
        message: "",
        type: "success",
      });
    }, 3000);
  };

  // ======================
  // FORMAT TANGGAL
  // ======================

  const formatTanggal = () => {
    return new Date().toLocaleString(
      "id-ID",
      {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  };

  // ======================
  // SAVE WEEKLY
  // ======================

  const simpanWeekly = async () => {

    const {
      restart,
      lan,
    } = weekly;

    if (!restart || !lan) {
      showToast(
        "Semua checklist Weekly harus diisi!",
        "error"
      );
      return;
    }

    try {

      await addDoc(
        collection(db, "weekly_check"),
        {
          restart,
          lan,
          tanggal: formatTanggal(),
          createdAt: new Date(),
        }
      );

      showToast(
        "Weekly berhasil disimpan"
      );

      setWeekly({
        restart: "",
        lan: "",
      });

    } catch (error) {

      console.error(error);

      showToast(
        "Gagal simpan Weekly",
        "error"
      );
    }
  };

  // ======================
  // SAVE MONTHLY
  // ======================

  const simpanMonthly = async () => {

    const {
      pc,
      cctv,
      laptop,
    } = monthly;

    if (!pc || !cctv || !laptop) {

      showToast(
        "Semua checklist Monthly harus diisi!",
        "error"
      );

      return;
    }

    try {

      await addDoc(
        collection(db, "monthly_check"),
        {
          pc,
          cctv,
          laptop,
          tanggal: formatTanggal(),
          createdAt: new Date(),
        }
      );

      showToast(
        "Monthly berhasil disimpan"
      );

      setMonthly({
        pc: "",
        cctv: "",
        laptop: "",
      });

    } catch (error) {

      console.error(error);

      showToast(
        "Gagal simpan Monthly",
        "error"
      );
    }
  };

  return (
    <div className="layout">

      {/* SIDEBAR */}
      <Sidebar />

      {/* CONTENT */}
      <div className="content">

        <div className="page-header">

          <div className="breadcrumb">
            <i
              className="ti ti-home"
              style={{ fontSize: "13px" }}
            ></i>

            {" "}Dashboard{" "}

            <i
              className="ti ti-chevron-right"
              style={{ fontSize: "12px" }}
            ></i>

            {" "}Weekly & Monthly Check
          </div>

          <h1>
            Weekly & Monthly Check IT
          </h1>

          <p>
            Isi checklist pemeliharaan jaringan
            dan perangkat secara berkala
          </p>

        </div>

        <div className="check-grid">

          {/* WEEKLY */}
          <div className="check-card">

            <div className="card-header">

              <div className="card-icon icon-weekly">
                <i className="ti ti-refresh"></i>
              </div>

              <div className="card-title-wrap">
                <h3>Weekly Check IT</h3>
                <span>
                  Dilakukan setiap minggu
                </span>
              </div>

            </div>

            <div className="card-body">

              {/* RESTART */}
              <div className="check-item">

                <div className="item-label">
                  <i className="ti ti-router"></i>
                  Restart Mikrotik
                </div>

                <div className="radio-group">

                  <label
                    className={
                      weekly.restart === "Ya"
                        ? "radio-option selected-ya"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="restart"
                      value="Ya"
                      checked={
                        weekly.restart === "Ya"
                      }
                      onChange={(e) =>
                        setWeekly({
                          ...weekly,
                          restart: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-check"></i>
                    Ya
                  </label>

                  <label
                    className={
                      weekly.restart === "Tidak"
                        ? "radio-option selected-tidak"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="restart"
                      value="Tidak"
                      checked={
                        weekly.restart === "Tidak"
                      }
                      onChange={(e) =>
                        setWeekly({
                          ...weekly,
                          restart: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-x"></i>
                    Tidak
                  </label>

                </div>

              </div>

              {/* LAN */}
              <div className="check-item">

                <div className="item-label">
                  <i className="ti ti-plug"></i>
                  Check Kabel LAN
                </div>

                <div className="radio-group">

                  <label
                    className={
                      weekly.lan === "Ya"
                        ? "radio-option selected-ya"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="lan"
                      value="Ya"
                      checked={
                        weekly.lan === "Ya"
                      }
                      onChange={(e) =>
                        setWeekly({
                          ...weekly,
                          lan: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-check"></i>
                    Ya
                  </label>

                  <label
                    className={
                      weekly.lan === "Tidak"
                        ? "radio-option selected-tidak"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="lan"
                      value="Tidak"
                      checked={
                        weekly.lan === "Tidak"
                      }
                      onChange={(e) =>
                        setWeekly({
                          ...weekly,
                          lan: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-x"></i>
                    Tidak
                  </label>

                </div>

              </div>

              <button
                className="btn-save btn-weekly"
                onClick={simpanWeekly}
              >
                <i className="ti ti-device-floppy"></i>
                Simpan Weekly
              </button>

            </div>

          </div>

          {/* MONTHLY */}
          <div className="check-card">

            <div className="card-header">

              <div className="card-icon icon-monthly">
                <i className="ti ti-calendar-stats"></i>
              </div>

              <div className="card-title-wrap">
                <h3>Monthly Check IT</h3>
                <span>
                  Dilakukan setiap bulan
                </span>
              </div>

            </div>

            <div className="card-body">

              {/* PC */}
              <div className="check-item">

                <div className="item-label">
                  <i className="ti ti-device-desktop"></i>
                  Membersihkan PC
                </div>

                <div className="radio-group">

                  <label
                    className={
                      monthly.pc === "Ya"
                        ? "radio-option selected-ya"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="pc"
                      value="Ya"
                      checked={
                        monthly.pc === "Ya"
                      }
                      onChange={(e) =>
                        setMonthly({
                          ...monthly,
                          pc: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-check"></i>
                    Ya
                  </label>

                  <label
                    className={
                      monthly.pc === "Tidak"
                        ? "radio-option selected-tidak"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="pc"
                      value="Tidak"
                      checked={
                        monthly.pc === "Tidak"
                      }
                      onChange={(e) =>
                        setMonthly({
                          ...monthly,
                          pc: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-x"></i>
                    Tidak
                  </label>

                </div>

              </div>

              {/* CCTV */}
              <div className="check-item">

                <div className="item-label">
                  <i className="ti ti-camera"></i>
                  Membersihkan CCTV
                </div>

                <div className="radio-group">

                  <label
                    className={
                      monthly.cctv === "Ya"
                        ? "radio-option selected-ya"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="cctv"
                      value="Ya"
                      checked={
                        monthly.cctv === "Ya"
                      }
                      onChange={(e) =>
                        setMonthly({
                          ...monthly,
                          cctv: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-check"></i>
                    Ya
                  </label>

                  <label
                    className={
                      monthly.cctv === "Tidak"
                        ? "radio-option selected-tidak"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="cctv"
                      value="Tidak"
                      checked={
                        monthly.cctv === "Tidak"
                      }
                      onChange={(e) =>
                        setMonthly({
                          ...monthly,
                          cctv: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-x"></i>
                    Tidak
                  </label>

                </div>

              </div>

              {/* LAPTOP */}
              <div className="check-item">

                <div className="item-label">
                  <i className="ti ti-device-laptop"></i>
                  Membersihkan Laptop
                </div>

                <div className="radio-group">

                  <label
                    className={
                      monthly.laptop === "Ya"
                        ? "radio-option selected-ya"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="laptop"
                      value="Ya"
                      checked={
                        monthly.laptop === "Ya"
                      }
                      onChange={(e) =>
                        setMonthly({
                          ...monthly,
                          laptop: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-check"></i>
                    Ya
                  </label>

                  <label
                    className={
                      monthly.laptop === "Tidak"
                        ? "radio-option selected-tidak"
                        : "radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="laptop"
                      value="Tidak"
                      checked={
                        monthly.laptop === "Tidak"
                      }
                      onChange={(e) =>
                        setMonthly({
                          ...monthly,
                          laptop: e.target.value,
                        })
                      }
                    />

                    <i className="ti ti-circle-x"></i>
                    Tidak
                  </label>

                </div>

              </div>

              <button
                className="btn-save btn-monthly"
                onClick={simpanMonthly}
              >
                <i className="ti ti-device-floppy"></i>
                Simpan Monthly
              </button>

            </div>

          </div>

        </div>

      </div>

      {/* TOAST */}
      <div
        id="toast"
        className={
          toast.show
            ? `show ${toast.type}`
            : toast.type
        }
      >

        <i
          className={
            toast.type === "success"
              ? "ti ti-circle-check"
              : "ti ti-circle-x"
          }
        ></i>

        <span>{toast.message}</span>

      </div>

    </div>
  );
}