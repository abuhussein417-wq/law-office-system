import { useState } from "react";

import {
  signInWithEmailAndPassword,
} from "firebase/auth";

import { auth } from "../firebase";

import { useNavigate } from "react-router-dom";

export default function Login() {

  const navigate =
    useNavigate();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const login = async () => {

    setError("");

    try {

      setLoading(true);

      const user =
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password.trim()
        );

      console.log(
        "SUCCESS:",
        user
      );

      navigate("/");

    } catch (err) {

      console.log("ERROR:", err);

      console.log(
        "CODE:",
        err.code
      );

      console.log(
        "MESSAGE:",
        err.message
      );

      alert(
        err.code +
        " : " +
        err.message
      );

      setError(
        err.message
      );
    }

    setLoading(false);
  };

  return (

    <div
      className="flex justify-center items-center min-h-screen bg-gray-100"
      dir="rtl"
    >

      <div className="bg-white p-10 rounded-3xl shadow-xl w-full max-w-md">

        <h1 className="text-5xl font-bold text-center mb-10">

          ⚖️ مكتب المحاماة

        </h1>

        <input
          type="email"
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
          className="border p-4 rounded-2xl w-full mb-5"
        />

        <input
          type="password"
          placeholder="كلمة المرور"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          className="border p-4 rounded-2xl w-full mb-5"
        />

        {error && (

          <p className="text-red-500 mb-5 break-all">

            {error}

          </p>

        )}

        <button
          onClick={login}
          disabled={loading}
          className="bg-black text-white w-full py-4 rounded-2xl text-xl"
        >

          {loading
            ? "جاري الدخول..."
            : "تسجيل الدخول"}

        </button>

      </div>

    </div>
  );
}