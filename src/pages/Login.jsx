import { useState } from "react";

import {
  signInWithEmailAndPassword,
} from "firebase/auth";

import {
  useNavigate,
} from "react-router-dom";

import {
  auth,
} from "../firebase";

import logo from "../assets/logo.png";

export default function Login() {

  const [loading, setLoading] =
  useState(false);

  const navigate =
    useNavigate();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [error, setError] =
    useState("");

  const login =
  async () => {

    if (!email || !password) {
      setError(
        "يرجى إدخال البريد الإلكتروني وكلمة المرور"
      );
      return;
    }
      setError("");
     setLoading(true);

    try {

        const user =
          await signInWithEmailAndPassword(
            auth,
            email,
            password
          );

        console.log(
          "SUCCESS:",
          user
        );

        navigate(
          "/dashboard"
        );

      } catch (err) {

  console.log(err);

  setError(
    "بيانات الدخول غير صحيحة"
  );

} finally {

  setLoading(false);

}
    };

  return (

    <div className="flex justify-center items-center min-h-screen bg-gray-100">

      <div className="bg-white p-10 rounded-3xl shadow max-w-lg w-full">

        <div className="text-center mb-8">

          <img
            src={logo}
            alt="LMS"
            className="w-48 mx-auto mb-6 object-contain"
          />

          <p className="text-2xl font-bold mt-2">
             Law Management System
            </p>

        <p className="text-gray-500 font-bold mt-2">
           نظام إدارة القضايا ومكاتب المحاماة
          </p>

        </div>

        <input
          type="email"
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={(e) =>
            setEmail(
              e.target.value
            )
          }
          className="border p-5 rounded-2xl w-full mb-5"
        />

        <input
          type="password"
          placeholder="كلمة المرور"
          value={password}
          onChange={(e) =>
            setPassword(
              e.target.value
            )
          }
          className="border p-5 rounded-2xl w-full mb-5"
        />

        {error && (

          <p className="text-red-500 mb-5 text-center">

            {error}

          </p>

        )}

        <button
  onClick={login}
  disabled={loading}
  className="bg-black text-white w-full py-5 rounded-2xl font-bold disabled:opacity-50"
>
  {loading
    ? "جاري تسجيل الدخول..."
    : "تسجيل الدخول"}
</button>

        

      </div>

    </div>
  );
}