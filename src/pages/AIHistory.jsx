import {
  useEffect,
  useState,
} from "react";

import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";

import {
  db,
} from "../firebase";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";

export default function AIHistory() {


  const { t } = useTranslation();

  const [history, setHistory] =
    useState([]);

  const getHistory = async () => {
  const q = query(
    collection(db, "ai_history"),
    orderBy("createdAt", "desc")
  );

  const data = await getDocs(q);

  setHistory(
    data.docs.map((doc) => ({
      ...doc.data(),
      id: doc.id,
    }))
  );
};
  useEffect(() => {

    getHistory();

  }, []);

 const deleteHistory = async (id) => {
  if (
    !window.confirm(
      "هل تريد حذف السجل؟"
    )
  ) {
    return;
  }

  const historyDoc = doc(
    db,
    "ai_history",
    id
  );

  await deleteDoc(historyDoc);

  await addDoc(
    collection(db, "activity_logs"),
    {
      action: "DELETE_AI_HISTORY",
      entityType: "AI",
      targetName: id,
      createdAt: serverTimestamp(),
    }
  );

  getHistory();
};
  return (

    
  
      <div
  className="p-10"
  dir={
    i18n.language === "ar"
      ? "rtl"
      : "ltr"
  }
>
    

      <div className="flex justify-between items-center mb-10">

        <h1 className="text-5xl font-bold">

          🤖 {t("aiHistory")}
        </h1> 

        <div className="bg-black text-white px-6 py-3 rounded-2xl">

      {t("recordsCount")}:
          {" "}
          {history.length}

        </div>

      </div>

      <div className="grid grid-cols-1 gap-5">

        {history.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow"
          >
            <div className="mb-5">
              <h2 className="text-2xl font-bold mb-3">
                ❓ {t("question")}
              </h2>
              <p className="whitespace-pre-wrap">{item.question}</p>
            </div>

            <div className="mb-5">
              <h2 className="text-2xl font-bold mb-3">
                🤖 {t("answer")}
              </h2>
              <p className="whitespace-pre-wrap">{item.answer}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
              <div className="bg-gray-100 dark:bg-black p-4 rounded-2xl">
                👤 {t("user")}: {item.user}
              </div>
              <div className="bg-gray-100 dark:bg-black p-4 rounded-2xl">
                🧠 {t("model")}: {item.model}
              </div>
              <div className="bg-gray-100 dark:bg-black p-4 rounded-2xl">
                📅 {t("date")}: {" "}
                {item.createdAt?.seconds
                  ? new Date(item.createdAt.seconds * 1000).toLocaleString()
                  : t("noDate")}
              </div>
            </div>

            <button
              onClick={() => deleteHistory(item.id)}
              className="bg-red-500 text-white px-6 py-3 rounded-2xl"
            >
              🗑️ {t("delete")}
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}