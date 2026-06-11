// src/config/firebase.js

import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth"; // baris 3

import {
  getFirestore
} from "firebase/firestore";

const firebaseConfig = {
  apiKey:
    "AIzaSyAKf_z_OMmWbjuVGfTVnft91D9AO389Mgs",

  authDomain:
    "dashbord-laporan.firebaseapp.com",

  databaseURL:
    "https://dashbord-laporan-default-rtdb.asia-southeast1.firebasedatabase.app",

  projectId:
    "dashbord-laporan",

  storageBucket:
    "dashbord-laporan.appspot.com",

  messagingSenderId:
    "451834122923",

  appId:
    "1:451834122923:web:b5d0ec14b21c49e9e75dee",

  measurementId:
    "G-WZFK6QPWXX"
};

// INIT FIREBASE
const app =
  initializeApp(firebaseConfig);

// EXPORT FIRESTORE
export const db =
  getFirestore(app);


export const auth = getAuth(app);                            // bawah db
export const googleProvider = new GoogleAuthProvider();      // bawah auth

console.log(
  "Firebase connected!"
);