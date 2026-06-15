import { useState } from "react";

import {
  createUserWithEmailAndPassword,
} from "firebase/auth";

import {
  doc,
  setDoc,
} from "firebase/firestore";

import {
  useNavigate,
} from "react-router-dom";

import {
  auth,
  db,
} from "../firebase";

export default function Register() {

  const navigate =
    useNavigate();

  const [name, setName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [role, setRole] =
    useState("lawyer");

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const register =
    async () => {

      if (
        !name ||
        !email ||
        !password
      ) {

        setError(
          "يرجى إدخال جميع البيانات"
        );

        return;
      }

      try {

        setLoading(true);

        const userCredential =
          await createUserWithEmailAndPassword(
            auth,
            email,
            password
          );

        await setDoc(
          doc(
            db,
            "users",
            userCredential.user.uid
          ),
          {
            name,
            email,
            role,
            createdAt:
              new Date(),
          }
        );

        alert(
          "✅ تم إنشاء المستخدم بنجاح"
        );

        navigate(
          "/users"
        );

      } catch (err) {

        console.log(err);

        setError(
          "❌ فشل إنشاء المستخدم"
        );

      } finally {

        setLoading(false);

      }
    };

  return (

    <div className="flex justify-center items-center min-h-screen bg-gray-100">

      <div className="bg-white p-10 rounded-3xl shadow w-[550px]">

        <h1 className="text-4xl font-bold text-center mb-8">

          👤 إنشاء مستخدم جديد

        </h1>

        <input
          type="text"
          placeholder="الاسم"
          value={name}
          onChange={(e) =>
            setName(
              e.target.value
            )
          }
          className="border p-4 rounded-2xl w-full mb-4"
        />

        <input
          type="email"
          placeholder="البريد الإلكتروني"
          value={email}
          onChange={(e) =>
            setEmail(
              e.target.value
            )
          }
          className="border p-4 rounded-2xl w-full mb-4"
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
          className="border p-4 rounded-2xl w-full mb-4"
        />

        <select
          value={role}
          onChange={(e) =>
            setRole(
              e.target.value
            )
          }
          className="border p-4 rounded-2xl w-full mb-4"
        >

          <option value="admin">
            Admin
          </option>

          <option value="lawyer">
            Lawyer
          </option>

          <option value="secretary">
            Secretary
          </option>

        </select>

        {error && (

          <p className="text-red-500 mb-4">

            {error}

          </p>

        )}

        <button
          onClick={register}
          disabled={loading}
          className="bg-black text-white w-full py-4 rounded-2xl"
        >

          {loading
            ? "جاري الإنشاء..."
            : "➕ إنشاء المستخدم"}

        </button>

        <button
          onClick={() =>
            navigate("/users")
          }
          className="mt-4 border w-full py-4 rounded-2xl"
        >

          رجوع

        </button>

      </div>

    </div>
  );
}