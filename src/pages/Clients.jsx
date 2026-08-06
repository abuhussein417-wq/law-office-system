import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  doc,
  query,
  where,
  onSnapshot,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

import { db, auth } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { logActivity } from "../utils/logActivity";

export default function Clients() {
  const { permissions } = useAuth();
  const { t } = useTranslation();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [clients, setClients] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  const [selectedClient, setSelectedClient] = useState(null);
  const [clientCases, setClientCases] = useState([]);
  const [clientSessions, setClientSessions] = useState([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const normalizedSearch = search.trim().toLowerCase();

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(
        collection(db, "clients"),
        orderBy("createdAt", "desc")
      ),
      (snapshot) => {
        setClients(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );
      },
      (error) => {
        console.error("Error fetching clients:", error);
      }
    );

    return () => unsubscribe();
  }, []);

  const startEdit = (client) => {
    setEditingId(client.id);
    setName(client.name);
    setPhone(client.phone);
    setNotes(client.notes || "");
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setPhone("");
    setNotes("");
  };

  const fetchClientCasesAndSessions = async (clientId) => {
    setLoadingDetails(true);

    try {
      const casesQuery = query(
        collection(db, "cases"),
        where("clientId", "==", clientId)
      );

      const casesSnap = await getDocs(casesQuery);

      const filteredCases = casesSnap.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      setClientCases(filteredCases);

      if (filteredCases.length === 0) {
        setClientSessions([]);
        return;
      }

      const caseIds = filteredCases.map((item) => item.id);

      // Firestore IN query limit is 30 items
      if (caseIds.length === 0) {
        setClientSessions([]);
        return;
      }

      // Split into chunks for large case lists
      const chunks = [];
      for (let i = 0; i < caseIds.length; i += 30) {
        chunks.push(caseIds.slice(i, i + 30));
      }

      // Fetch all chunks in parallel for better performance
      const snapshots = await Promise.all(
        chunks.map((chunk) =>
          getDocs(
            query(
              collection(db, "sessions"),
              where("caseId", "in", chunk)
            )
          )
        )
      );

      // Merge all sessions from all chunks
      const allSessions = snapshots.flatMap((snapshot) =>
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setClientSessions(allSessions);
    } catch (error) {
      console.error("Error fetching details:", error);
      setClientSessions([]);
    } finally {
      setLoadingDetails(false);
    }
  };

const handleClientClick = (client) => {
  if (selectedClient?.id === client.id) {
    setSelectedClient(null);
    return;
  }

  setSelectedClient(client);

  fetchClientCasesAndSessions(client.id);

  logActivity({
    action: "VIEW_CLIENT_DETAILS",
    user: auth.currentUser,
    entityType: "CLIENT",
    targetId: client.id,
    targetName: client.name,
  });

};

  const addClient = async () => {
    if (!name || !phone || !permissions?.canCreateClients) return;
    if (actionLoading) return;

    setActionLoading(true);
    try {
      const clientDoc = await addDoc(collection(db, "clients"), {
        name,
        phone,
        notes,
        createdAt: serverTimestamp(),
      });

      await logActivity({
        action: "CREATE_CLIENT",
        user: auth.currentUser,
        entityType: "CLIENT",
        targetId: clientDoc.id,
        targetName: name,
        details: {
          phone,
          notes,
        },
      });
      resetForm();
    } catch (error) {
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  const updateClient = async () => {
    if (!editingId || !permissions?.canEditClients) return;
    if (actionLoading) return;

    setActionLoading(true);
    try {
      const clientDoc = doc(db, "clients", editingId);

      await updateDoc(clientDoc, {
        name,
        phone,
        notes,
      });

      await logActivity({
        action: "UPDATE_CLIENT",
        user: auth.currentUser,
        entityType: "CLIENT",
        targetId: editingId,
        targetName: name,
        details: {
          phone,
          notes,
        },
      });

      resetForm();
    } catch (error) {
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  const deleteClient = async (id) => {
    if (!permissions?.canDeleteClients) return;
    if (actionLoading) return;

    setActionLoading(true);
    try {
      const client = clients.find((item) => item.id === id);
      const clientDoc = doc(db, "clients", id);

      await deleteDoc(clientDoc);

      await logActivity({
        action: "DELETE_CLIENT",
        user: auth.currentUser,
        entityType: "CLIENT",
        targetId: id,
        targetName: client?.name || "",
        details: {
          phone: client?.phone || "",
           notes: client?.notes || "",
        },
      });

      if (selectedClient?.id === id) {
        setSelectedClient(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  const exportExcel = async () => {
    if (!permissions?.canExportClients) return;
    const worksheet = XLSX.utils.json_to_sheet(
      clients.map((client) => ({
        "اسم العميل": client.name || "",
        "رقم الهاتف": client.phone || "",
        "ملاحظات": client.notes || "",
      }))
    );

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Clients");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const data = new Blob([excelBuffer], {
      type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
    });

    await logActivity({
  action: "EXPORT_CLIENTS_EXCEL",
  user: auth.currentUser,
  entityType: "CLIENT",
  targetName: "Clients Excel",
  details: {
    totalClients: clients.length,
  },
});
    saveAs(data, "clients.xlsx");
  };

  const filteredClients = useMemo(() => {
    return clients.filter((client) =>
      client.name?.toLowerCase().includes(normalizedSearch)
    );
  }, [clients, normalizedSearch]);

  const clientStats = useMemo(() => {
    return {
      total: clients.length,
      filtered: filteredClients.length,
      withPhone: clients.filter((client) => client.phone).length,
    };
  }, [clients, filteredClients]);

  return (
    <div className="p-4 md:p-10" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-6 mb-10">
        <h1 className="text-4xl font-bold">👨‍💼 {t("clients")}</h1>

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={exportExcel}
            className="bg-green-600 text-white px-6 py-3 rounded-2xl hover:bg-green-700 transition"
          >
            📊 Excel
          </button>

          <div className="bg-black text-white px-6 py-3 rounded-2xl">
            {t("clientsCount")}: {clients.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
        <div className="bg-blue-100 p-6 rounded-3xl shadow">
          <h2 className="text-xl font-bold mb-2">
            👨‍💼 {t("totalClients")}
          </h2>
          <p className="text-5xl font-bold text-blue-900">{clientStats.total}</p>
        </div>

        <div className="bg-green-100 p-6 rounded-3xl shadow">
          <h2 className="text-xl font-bold mb-2">🔍 {t("searchResults")}</h2>
          <p className="text-5xl font-bold text-green-900">
            {clientStats.filtered}
          </p>
        </div>

        <div className="bg-yellow-100 p-6 rounded-3xl shadow">
          <h2 className="text-xl font-bold mb-2">📞 {t("phoneNumbers")}</h2>
          <p className="text-5xl font-bold text-yellow-900">
            {clientStats.withPhone}
          </p>
        </div>
      </div>

      {(permissions?.canCreateClients || permissions?.canEditClients) && (
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow border mb-10">
          <h3 className="text-xl font-bold mb-4 text-gray-700 dark:text-gray-300">
            {editingId ? t("editClient") : t("addClient")}
          </h3>

          <input
            type="text"
            placeholder={t("clientName")}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="border p-4 rounded-2xl w-full mb-5 text-black dark:text-white dark:bg-gray-800"
          />

          <input
            type="text"
            placeholder={t("phoneNumber")}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="border p-4 rounded-2xl w-full mb-5 text-black dark:text-white dark:bg-gray-800"
          />

          <textarea
            placeholder={t("notes") || "ملاحظات"}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="border p-4 rounded-2xl w-full mb-5 text-black dark:text-white dark:bg-gray-800"
            rows="3"
          />

          {editingId ? (
            <div className="flex gap-2">
              {permissions?.canEditClients && (
                <button
                  type="button"
                  onClick={updateClient}
                  disabled={actionLoading}
                  className="bg-blue-500 text-white px-8 py-4 rounded-2xl hover:bg-blue-600 disabled:opacity-50"
                >
                  {actionLoading ? "جاري الحفظ..." : t("updateClient")}
                </button>
              )}

              <button
                type="button"
                onClick={resetForm}
                className="bg-gray-400 text-white px-8 py-4 rounded-2xl"
              >
                {t("cancel")}
              </button>
            </div>
          ) : (
            permissions?.canCreateClients && (
              <button
                type="button"
                onClick={addClient}
                disabled={actionLoading}
                className="bg-black dark:bg-white dark:text-black text-white px-8 py-4 rounded-2xl disabled:opacity-50"
              >
                {actionLoading ? "جاري الحفظ..." : t("addClient")}
              </button>
            )
          )}
        </div>
      )}

      <input
        type="text"
        placeholder={t("searchClient")}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="border p-4 rounded-2xl w-full mb-10 text-black dark:text-white dark:bg-gray-800"
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredClients.map((client) => (
          <div
            key={client.id}
            className="bg-white dark:bg-gray-900 rounded-3xl shadow border border-gray-100 dark:border-gray-800 hover:shadow-xl transition overflow-hidden"
          >
            <div
              onClick={() => handleClientClick(client)}
              className="p-6 cursor-pointer"
            >
              <h2 className="text-2xl font-bold mb-3 dark:text-white">
                👤 {client.name}
              </h2>

              <p className="mb-2 dark:text-gray-300">📞 {client.phone}</p>

              {client.notes && (
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                  📝 ملاحظات: {client.notes}
                </p>
              )}

              <div className="flex gap-3 flex-wrap mt-4">
               {permissions?.canEditClients && (
  <button
    type="button"
    onClick={(event) => {
      event.stopPropagation();
      startEdit(client);
    }}
    className="bg-blue-500 text-white px-5 py-2 rounded-xl hover:bg-blue-600 transition"
  >
    {t("edit")}
  </button>
)}

                <Link
  to={`/client/${client.id}`}
  onClick={async (event) => {
  event.stopPropagation();

  await logActivity({
    action: "OPEN_CLIENT_PROFILE",
    user: auth.currentUser,
    entityType: "CLIENT",
    targetId: client.id,
    targetName: client.name,
  });
}}
  
  className="bg-green-600 text-white px-5 py-2 rounded-xl"
>
  👁️ عرض الملف
</Link>

                {permissions?.canDeleteClients && (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();

                      if (window.confirm(t("deleteClientConfirmation"))) {
                        deleteClient(client.id);
                      }
                    }}
                    disabled={actionLoading}
                    className="bg-red-500 text-white px-5 py-2 rounded-xl hover:bg-red-600 transition disabled:opacity-50"
                  >
                    {t("delete")}
                  </button>
                )}
              </div>
            </div>

            {selectedClient?.id === client.id && (
              <div className="border-t p-6 bg-gray-50 dark:bg-gray-800">
                {loadingDetails ? (
                  <p className="text-center text-gray-500">
                    ⏳ جاري التحميل...
                  </p>
                ) : (
                  <>
                    <h3 className="text-xl font-bold mb-3 dark:text-white">
                      ⚖️ قضايا العميل
                    </h3>

                    {clientCases.length === 0 ? (
                      <p className="text-gray-500 text-sm">لا توجد قضايا</p>
                    ) : (
                      clientCases.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white dark:bg-gray-700 p-3 rounded-xl mb-2 shadow-sm text-sm dark:text-white"
                        >
                          <p>
                            <strong>رقم القضية:</strong> {item.caseNumber}
                          </p>
                          <p>
                            <strong>النوع:</strong> {item.caseType}
                          </p>
                          <p>
                            <strong>المحكمة:</strong> {item.court}
                          </p>
                          <p>
                            <strong>الحالة:</strong> {item.status}
                          </p>
                        </div>
                      ))
                    )}

                    <h3 className="text-xl font-bold mt-4 mb-3 dark:text-white">
                      🗓️ الجلسات
                    </h3>

                    {clientSessions.length === 0 ? (
                      <p className="text-gray-500 text-sm">لا توجد جلسات</p>
                    ) : (
                      clientSessions.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white dark:bg-gray-700 p-3 rounded-xl mb-2 shadow-sm text-sm dark:text-white"
                        >
                          <p>
                            <strong>قضية:</strong> {item.caseNumber}
                          </p>
                          <p>
                            <strong>التاريخ:</strong> {item.date} - {item.time}
                          </p>
                          <p>
                            <strong>الحالة:</strong> {item.status}
                          </p>

                          {item.notes && (
                            <p>
                              <strong>ملاحظات:</strong> {item.notes}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}