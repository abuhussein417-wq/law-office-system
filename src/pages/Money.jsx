import { useEffect, useState } from "react";

import { db } from "../firebase";

import {
  collection,
  addDoc,
  getDocs,
} from "firebase/firestore";

export default function Money() {

  const [clients, setClients] =
    useState([]);

  const [invoices, setInvoices] =
    useState([]);

  const [clientName, setClientName] =
    useState("");

  const [amount, setAmount] =
    useState("");

  const [status, setStatus] =
    useState("");

  // جلب العملاء

  const getClients = async () => {

    const querySnapshot =
      await getDocs(collection(db, "clients"));

    const data = querySnapshot.docs.map(
      (doc) => ({
        id: doc.id,
        ...doc.data(),
      })
    );

    setClients(data);
  };

  // جلب الفواتير

  const getInvoices = async () => {

    const querySnapshot =
      await getDocs(collection(db, "money"));

    const data = querySnapshot.docs.map(
      (doc) => ({
        id: doc.id,
        ...doc.data(),
      })
    );

    setInvoices(data);
  };

  useEffect(() => {

    getClients();

    getInvoices();

  }, []);

  // إضافة فاتورة

  const addInvoice = async () => {

    if (
      !clientName ||
      !amount ||
      !status
    )
      return;

    await addDoc(collection(db, "money"), {
      clientName,
      amount,
      status,
      createdAt: new Date(),
    });

    setClientName("");
    setAmount("");
    setStatus("");

    getInvoices();
  };

  // إجمالي الأرباح

  const total =
    invoices.reduce(
      (acc, item) =>
        acc + Number(item.amount),
      0
    );

  return (

    <div>

      <h1 className="text-4xl font-bold mb-8">
        الفواتير
      </h1>

      {/* Stats */}

      <div className="bg-green-600 text-white p-6 rounded-2xl mb-8 shadow">

        <h2 className="text-2xl">
          إجمالي الأرباح
        </h2>

        <p className="text-5xl font-bold mt-4">
          {total} ج.م
        </p>

      </div>

      {/* Form */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow mb-8">

        <div className="grid lg:grid-cols-3 gap-4">

          <select
            value={clientName}
            onChange={(e) =>
              setClientName(e.target.value)
            }
            className="border p-3 rounded-xl dark:bg-gray-700"
          >

            <option value="">
              اختر العميل
            </option>

            {clients.map((client) => (

              <option
                key={client.id}
                value={client.name}
              >
                {client.name}
              </option>

            ))}

          </select>

          <input
            type="number"
            placeholder="المبلغ"
            value={amount}
            onChange={(e) =>
              setAmount(e.target.value)
            }
            className="border p-3 rounded-xl dark:bg-gray-700"
          />

          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value)
            }
            className="border p-3 rounded-xl dark:bg-gray-700"
          >

            <option value="">
              حالة الدفع
            </option>

            <option value="مدفوع">
              مدفوع
            </option>

            <option value="غير مدفوع">
              غير مدفوع
            </option>

          </select>

        </div>

        <button
          onClick={addInvoice}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-6"
        >
          إضافة فاتورة
        </button>

      </div>

      {/* Invoices */}

      <div className="space-y-4">

        {invoices.map((item) => (

          <div
            key={item.id}
            className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow flex justify-between items-center"
          >

            <div>

              <h2 className="text-2xl font-bold">
                {item.clientName}
              </h2>

              <p className="text-gray-500 mt-2">
                {item.amount} ج.م
              </p>

            </div>

            <span
              className={`px-4 py-2 rounded-xl text-sm font-bold

              ${item.status === "مدفوع"
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
              }`}
            >
              {item.status}
            </span>

          </div>

        ))}

      </div>

    </div>
  );
}