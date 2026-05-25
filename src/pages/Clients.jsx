import { useEffect, useState } from "react";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase";

import toast from "react-hot-toast";

export default function Clients() {

  const [name, setName] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [clients, setClients] =
    useState([]);

  const [search, setSearch] =
    useState("");

  const [editingId, setEditingId] =
    useState(null);

  // جلب العملاء

  const fetchClients = async () => {

    const querySnapshot =
      await getDocs(
        collection(db, "clients")
      );

    const data =
      querySnapshot.docs.map((doc) => ({

        id: doc.id,

        ...doc.data(),
      }));

    setClients(data);
  };

  useEffect(() => {

    fetchClients();

  }, []);

  // إضافة عميل

  const addClient = async () => {

    if (!name || !phone) {

      toast.error(
        "أدخل البيانات كاملة"
      );

      return;
    }

    await addDoc(
      collection(db, "clients"),
      {
        name,
        phone,
      }
    );

    setName("");

    setPhone("");

    fetchClients();

    toast.success(
      "تم إضافة العميل بنجاح"
    );
  };

  // حذف عميل

  const deleteClient = async (id) => {

    await deleteDoc(
      doc(db, "clients", id)
    );

    fetchClients();

    toast.success(
      "تم حذف العميل"
    );
  };

  // تعديل عميل

  const editClient = (client) => {

    setEditingId(client.id);

    setName(client.name);

    setPhone(client.phone);

    toast(
      "يمكنك تعديل بيانات العميل الآن"
    );
  };

  // حفظ التعديل

  const updateClient = async () => {

    await updateDoc(
      doc(db, "clients", editingId),
      {
        name,
        phone,
      }
    );

    setEditingId(null);

    setName("");

    setPhone("");

    fetchClients();

    toast.success(
      "تم تحديث العميل"
    );
  };

  // البحث

  const filteredClients =
    clients.filter((client) =>

      client.name
        .toLowerCase()
        .includes(
          search.toLowerCase()
        )
    );

  return (

    <div>

      <h1 className="text-4xl font-bold mb-8">

        العملاء 👨‍⚖️

      </h1>

      {/* Add Client */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow mb-10">

        <div className="grid md:grid-cols-2 gap-4">

          <input
            type="text"
            placeholder="اسم العميل"
            value={name}
            onChange={(e) =>
              setName(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

          <input
            type="text"
            placeholder="رقم الهاتف"
            value={phone}
            onChange={(e) =>
              setPhone(e.target.value)
            }
            className="border p-4 rounded-xl dark:bg-gray-700"
          />

        </div>

        {editingId ? (

          <button
            onClick={updateClient}
            className="bg-green-600 text-white px-6 py-3 rounded-xl mt-6"
          >

            حفظ التعديل

          </button>

        ) : (

          <button
            onClick={addClient}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-6"
          >

            إضافة عميل

          </button>

        )}

      </div>

      {/* Search */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

        <input
          type="text"
          placeholder="بحث عن عميل..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className="border p-4 rounded-xl w-full md:w-96 dark:bg-gray-700"
        />

        <div className="bg-blue-600 text-white px-6 py-4 rounded-2xl text-lg font-bold">

          عدد العملاء:
          {" "}
          {clients.length}

        </div>

      </div>

      {/* Clients List */}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">

        {filteredClients.map((client) => (

          <div
            key={client.id}
            className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow"
          >

            <h2 className="text-2xl font-bold mb-4">

              {client.name}

            </h2>

            <p className="mb-6">

              📞 {client.phone}

            </p>

            <div className="flex gap-3">

              <button
                onClick={() =>
                  editClient(client)
                }
                className="bg-yellow-500 text-white px-4 py-2 rounded-xl"
              >

                تعديل

              </button>

              <button
                onClick={() =>
                  deleteClient(client.id)
                }
                className="bg-red-500 text-white px-4 py-2 rounded-xl"
              >

                حذف

              </button>

            </div>

          </div>

        ))}

      </div>

    </div>
  );
}