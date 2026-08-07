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
import Modal from "../components/common/Modal";
import ConfirmDialog from "../components/common/ConfirmDialog";

export default function Clients() {
  const { t, i18n } = useTranslation();
  const isArabic = i18n?.language?.startsWith("ar");

  const { permissions, hasPermission, user } = useAuth();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [nationalId, setNationalId] = useState("");
const [email, setEmail] = useState("");
const [address, setAddress] = useState("");
const [profession, setProfession] = useState("");
const [birthDate, setBirthDate] = useState("");
const [nationality, setNationality] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [clients, setClients] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [clientModalMode, setClientModalMode] = useState("create");
  const [clientToDelete, setClientToDelete] = useState(null);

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
    setNationalId(client.nationalId || "");
setEmail(client.email || "");
setAddress(client.address || "");
setProfession(client.profession || "");
setBirthDate(client.birthDate || "");
setNationality(client.nationality || "");
    setClientModalMode("edit");
    setIsClientModalOpen(true);
  };

 const resetForm = () => {
  setEditingId(null);
  setSelectedClient(null);
  setClientCases([]);
  setClientSessions([]);

  setName("");
  setPhone("");
  setNotes("");

 setNationalId("");
setEmail("");
setAddress("");
setProfession("");
setBirthDate("");
setNationality("");
  setIsClientModalOpen(false);
  setClientModalMode("create");
};

const openCreateClientModal = () => {
  if (!permissions?.canCreateClients) return;
  resetForm();
  setClientModalMode("create");
  setIsClientModalOpen(true);
};

const validateClient = () => {
  if (name.trim().length < 3) {
    alert(t("clientNameMinLength"));
    return false;
  }

  if (!phone.trim()) {
    alert(t("phoneRequired"));
    return false;
  }

  if (
    nationalId.trim() &&
    !/^\d{14}$/.test(nationalId.trim())
  ) {
    alert(t("nationalIdInvalid"));
    return false;
  }

  if (
    email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    alert(t("emailInvalid"));
    return false;
  }

  if (
    birthDate &&
    new Date(birthDate) > new Date()
  ) {
    alert(t("birthDateFuture"));
    return false;
  }

  return true;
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

    if (!validateClient()) return;
const exists = clients.some(
  (client) =>
    client.name?.trim().toLowerCase() ===
    name.trim().toLowerCase()
);

if (exists) {
  return alert(t("clientExists"));
}

       setActionLoading(true);
   
    try {
      const clientDoc =
     await addDoc(collection(db, "clients"), {
  name: name.trim(),
  phone: phone.trim(),
  nationalId: nationalId.trim(),
  email: email.trim(),
  address: address.trim(),
  profession: profession.trim(),
  birthDate,
  nationality: nationality.trim(),
  notes: notes.trim(),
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
      setIsClientModalOpen(false);
    } catch (error) {
      console.error(error);
    } finally {
      setActionLoading(false);
    }
  };

  const updateClient = async () => {
    if (!editingId || !permissions?.canEditClients) return;
    if (actionLoading) return;
const exists = clients.some(
  (client) =>
    client.id !== editingId &&
    client.name?.trim().toLowerCase() ===
      name.trim().toLowerCase()
);

if (exists) {
  return alert(t("clientExists"));
}
if (!validateClient()) return;

    setActionLoading(true);
    try {
      const clientDoc = doc(db, "clients", editingId);

      await updateDoc(clientDoc, {
  name: name.trim(),
  phone: phone.trim(),

  nationalId: nationalId.trim(),
  email: email.trim(),
  address: address.trim(),
  profession: profession.trim(),
  birthDate,
  nationality: nationality.trim(),

  notes: notes.trim(),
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
      setIsClientModalOpen(false);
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
    try {// البحث عن جميع قضايا العميل
const casesSnapshot = await getDocs(
  query(
    collection(db, "cases"),
    where("clientId", "==", id)
  )
);
if (!casesSnapshot.empty) {
  setActionLoading(false);

    return alert(t("clientDeleteError"));
}

      const client = clients.find((item) => item.id === id);
      const clientDoc = doc(db, "clients", id);

      await deleteDoc(clientDoc);

      await logActivity({
        action: "DELETE_CLIENT",
        user: auth.currentUser,
        entityType: "CLIENT",
        targetId: id,
        targetName: client?.name?.trim() || "",
        details: {
          phone: client?.phone?.trim() || "",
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

  const requestDeleteClient = (client) => {
    if (!permissions?.canDeleteClients) return;
    setClientToDelete(client);
  };

  const confirmDeleteClient = async () => {
    if (!clientToDelete) return;
    await deleteClient(clientToDelete.id);
    setClientToDelete(null);
  };

  const cancelDeleteClient = () => {
    setClientToDelete(null);
  };

  const exportExcel = async () => {
    if (!permissions?.canExportClients) return;
   const worksheet = XLSX.utils.json_to_sheet(
  clients.map((client) => ({
        [t("clientName")]: client.name || "",
    [t("phoneNumber")]: client.phone || "",
    [t("nationalId")]: client.nationalId || "",
    [t("email")]: client.email || "",
    [t("address")]: client.address || "",
    [t("profession")]: client.profession || "",
    [t("birthDate")]: client.birthDate || "",
    [t("nationality")]: client.nationality || "",
    [t("notes")]: client.notes || "",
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
  return clients.filter((client) => {
    const value = normalizedSearch;

    return (
      client.name?.toLowerCase().includes(value) ||
      client.phone?.toLowerCase().includes(value) ||
      client.nationalId?.toLowerCase().includes(value) ||
      client.email?.toLowerCase().includes(value)
    );
  });
}, [clients, normalizedSearch]);

  const clientStats = useMemo(() => {
    return {
      total: clients.length,
      filtered: filteredClients.length,
      withPhone: clients.filter((client) => client.phone).length,
    };
  }, [clients, filteredClients]);

  return (
    <div className="p-4 md:p-10" dir={isArabic ? "rtl" : "ltr"}>
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-6 mb-10">
        <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-6">
  <h1 className="text-3xl font-bold dark:text-white flex items-center gap-2">
    <span>👨‍💼</span>
    {t("clientsManagement") || "Clients Management"}
  </h1>

  
</div>

       <div className="flex flex-wrap gap-3">

  <button
    onClick={exportExcel}
    className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-2xl font-bold transition flex items-center gap-2"
  >
    📊 Excel
  </button>

  <div className="bg-white dark:bg-gray-900 border dark:border-gray-800 px-5 py-2.5 rounded-2xl text-sm font-semibold dark:text-white">
    {t("clientsCount")} : {clients.length}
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

      <div className="flex justify-end mb-6">
        {permissions?.canCreateClients && (
          <button
            type="button"
            onClick={openCreateClientModal}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-2xl font-bold transition flex items-center gap-2"
          >
            ➕ {t("addClient")}
          </button>
        )}
      </div>

      <Modal
        open={isClientModalOpen}
        title={clientModalMode === "edit" ? t("editClient") : t("addClient")}
        onClose={resetForm}
      >
      {(permissions?.canCreateClients || permissions?.canEditClients) && (
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow border mb-10">
          <h3 className="text-2xl font-bold dark:text-white flex items-center gap-2 mb-6">
  <span>{editingId ? "✏️" : ""}</span>
  {editingId ? t("editClient") : t("addClient")}
</h3>

<div className="border-b border-gray-100 dark:border-gray-800 mb-6 pb-3">
  <h4 className="text-lg font-bold flex items-center gap-2 mb-6 text-blue-600 dark:text-blue-400">
  <span>👤</span>
  <span>{t("BasicInformation")}</span>
</h4>
</div>


           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

  {/* Client Name */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
       {t("clientName")} <span className="text-red-500">*</span>
    </label>
    <input
      type="text"
      value={name}
      onChange={(e) => setName(e.target.value)}
     
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* Phone */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
       {t("phoneNumber")} <span className="text-red-500">*</span>
    </label>
    <input
      type="text"
      value={phone}
      onChange={(e) => setPhone(e.target.value)}
      
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* National ID */}
  <div>
   <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
   {t("nationalId")}
  <span className="text-gray-500 text-xs">
    {" "}({t("optional")})
  </span>
</label>
    <input
      type="text"
      value={nationalId}
      onChange={(e) => setNationalId(e.target.value)}
      
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* Email */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
  {t("email")}
  <span className="text-gray-500 text-xs">
    {" "}({t("optional")})
  </span>
</label>
    <input
      type="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
     
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* Address */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
   {t("address")}
  <span className="text-gray-500 text-xs">
    {" "}({t("optional")})
  </span>

    </label>
    <textarea
      rows={2}
      value={address}
      onChange={(e) => setAddress(e.target.value)}
   
      className="border p-4 rounded-2xl w-full resize-none text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* Profession */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
   {t("profession")}
  <span className="text-gray-500 text-xs">
    {" "}({t("optional")})
  </span>
</label>
    <input
      type="text"
      value={profession}
      onChange={(e) => setProfession(e.target.value)}
     
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* Birth Date */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
   {t("birthDate")}
  <span className="text-gray-500 text-xs">
    {" "}({t("optional")})
  </span>
</label>
    <input
      type="date"
      value={birthDate}
      onChange={(e) => setBirthDate(e.target.value)}
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

  {/* Nationality */}
  <div>
    <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
   {t("nationality")}
  <span className="text-gray-500 text-xs">
    {" "}({t("optional")})
  </span>
</label>
    <input
      type="text"
      value={nationality}
      onChange={(e) => setNationality(e.target.value)}
      
      className="border p-4 rounded-2xl w-full text-black dark:text-white dark:bg-gray-800 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
    />
  </div>

</div>

<div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-6 mt-8">

  <h4 className="text-lg font-bold flex items-center gap-2 mb-5 text-orange-600 dark:text-orange-400">
    📝 {t("notes")}
  </h4>

  <textarea
    value={notes}
    onChange={(e) => setNotes(e.target.value)}
   
    rows={5}
    className="border border-gray-300 dark:border-gray-700 p-4 rounded-2xl w-full resize-none bg-white dark:bg-gray-900 text-black dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
  />

</div>



          {editingId ? (
           <div className="flex justify-end gap-3 mt-8">
              {permissions?.canEditClients && (
                <button
  type="button"
  onClick={updateClient}
  disabled={actionLoading}
  className="px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
>
  {actionLoading ? `⏳ ${t("saving")}` : `💾 ${t("updateClient")}`}
</button>
              )}

            <button
  type="button"
  onClick={resetForm}
  className="px-8 py-4 rounded-2xl bg-gray-500 hover:bg-gray-600 text-white font-semibold transition duration-200"
>
  ❌ {t("cancel")}
</button>
            </div>
          ) : (
            permissions?.canCreateClients && (
              <button
  type="button"
  onClick={addClient}
  disabled={actionLoading}
  className="px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
>
  {actionLoading ? `⏳ ${t("saving")}` : `💾 ${t("addClient")}`}
</button>
            )
          )}
        </div>
      )}
      </Modal>

     
    <div className="bg-white dark:bg-gray-900 p-6 md:p-8 rounded-3xl shadow-sm border dark:border-gray-800">

  <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">

  <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
    <span>📋</span>
    {t("clientsList") || "Clients List"}
  </h2>

  <input
    type="text"
    placeholder={t("searchClient")}
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    className="border px-4 py-2.5 rounded-2xl bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[260px]"
  />


  </div>

  <div className="overflow-x-auto">
    <table className="w-full text-left border-collapse">
      <thead>
        <tr className="border-b dark:border-gray-800 text-gray-500 text-sm font-semibold">
          <th className="p-4">{t("clientName")}</th>
          <th className="p-4">{t("phoneNumber")}</th>
          <th className="p-4">{t("nationalId")}</th>
          <th className="p-4">{t("profession")}</th>
          <th className="p-4">{t("email")}</th>
          <th className="p-4 text-center">{t("actions")}</th>
        </tr>
      </thead>

      <tbody>
        {filteredClients.map((client) => (
          <tr
            key={client.id}
            className="border-b dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition"
          >
            <td className="p-4 font-semibold dark:text-white">
              {client.name}
            </td>

            <td className="p-4">
              {client.phone || "-"}
            </td>

            <td className="p-4">
              {client.nationalId || "-"}
            </td>

            <td className="p-4">
              {client.profession || "-"}
            </td>

            <td className="p-4">
              {client.email || "-"}
            </td>

            <td className="p-4">
              <div className="flex justify-center gap-2">

                <Link
                  to={`/client/${client.id}`}
                  onClick={async () => {
                    await logActivity({
                      action: "OPEN_CLIENT_PROFILE",
                      user: auth.currentUser,
                      entityType: "CLIENT",
                      targetId: client.id,
                      targetName: client.name,
                    });
                  }}
                  className="p-2 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900 transition"
                  title={t("viewProfile")}
                >
                  👁️
                </Link>

                {permissions?.canEditClients && (
                  <button
                    type="button"
                    onClick={() => startEdit(client)}
                    className="p-2 rounded-xl hover:bg-yellow-100 dark:hover:bg-yellow-900 transition"
                    title={t("edit")}
                  >
                    ✏️
                  </button>
                )}

                {permissions?.canDeleteClients && (
                  <button
                    type="button"
                    onClick={() => requestDeleteClient(client)}
                    disabled={actionLoading}
                    className="p-2 rounded-xl hover:bg-red-100 dark:hover:bg-red-900 transition"
                    title={t("delete")}
                  >
                    🗑️
                  </button>
                )}

              </div>
            </td>
          </tr>
        ))}

        {filteredClients.length === 0 && (
          <tr>
            <td
              colSpan={6}
              className="text-center p-8 text-gray-500"
            >
              {t("noClients") || "No clients found"}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
      </div>

      <ConfirmDialog
        open={!!clientToDelete}
        title={t("delete") || "Delete"}
        description={
          clientToDelete?.name
            ? `${t("deleteClientConfirmation")} ${clientToDelete.name}?`
            : t("deleteClientConfirmation")
        }
        confirmLabel={t("delete") || "Delete"}
        cancelLabel={t("cancel") || "Cancel"}
        loading={actionLoading}
        onConfirm={confirmDeleteClient}
        onCancel={cancelDeleteClient}
      />
    </div>
  );
}
