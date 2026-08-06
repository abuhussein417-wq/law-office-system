import { useEffect, useRef, useState } from "react";
import { collection, getCountFromServer } from "firebase/firestore";
import { useTranslation } from "react-i18next";

import { db } from "../../firebase";
import {
  SYSTEM_CLEANUP_ACTIONS,
  resetDemoData,
} from "./systemCleanup";

const RESET_TOKEN = "RESET";

export default function SystemCleanup() {
  const { t } = useTranslation();
  const isMountedRef = useRef(true);
  const [counts, setCounts] = useState({});
  const [loadingCounts, setLoadingCounts] = useState(true);
  const [pendingAction, setPendingAction] = useState(null);
  const [confirmText, setConfirmText] = useState("");

  const loadCounts = async () => {
    const entries = await Promise.all(
      SYSTEM_CLEANUP_ACTIONS.map(async ({ collectionName }) => {
        try {
          const snapshot = await getCountFromServer(
            collection(db, collectionName)
          );

          return [collectionName, snapshot.data().count];
        } catch {
          return [collectionName, 0];
        }
      })
    );

    if (!isMountedRef.current) {
      return;
    }

    setCounts(Object.fromEntries(entries));
    setLoadingCounts(false);
  };

  useEffect(() => {
    isMountedRef.current = true;
    void loadCounts();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleAction = async (titleKey, action, actionKey) => {
    const title = t(titleKey);

    if (!window.confirm(t("systemCleanupConfirmAction", { target: title }))) {
      return;
    }

    setPendingAction(actionKey);

    try {
      await action();
      await loadCounts();
      alert(t("systemCleanupSuccess"));
    } catch (error) {
      console.error(error);
      alert(t("systemCleanupError"));
    } finally {
      setPendingAction(null);
    }
  };

  const handleReset = async () => {
    if (confirmText !== RESET_TOKEN) return;

    if (!window.confirm(t("systemCleanupResetConfirm"))) {
      return;
    }

    setPendingAction("reset-demo-data");

    try {
      await resetDemoData();
      await loadCounts();
      setConfirmText("");
      alert(t("systemCleanupResetSuccess"));
    } catch (error) {
      console.error(error);
      alert(t("systemCleanupResetError"));
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <div
      className="min-h-screen bg-gray-50 p-4 md:p-10 dark:bg-gray-950"
      dir="rtl"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white md:text-4xl">
          {t("systemCleanupTitle")}
        </h1>
        <p className="mt-3 max-w-3xl text-gray-600 dark:text-gray-300">
          {t("systemCleanupDescription")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {SYSTEM_CLEANUP_ACTIONS.map((item) => {
          const actionDisabled = pendingAction !== null;
          const count = counts[item.collectionName];

          return (
            <section
              key={item.collectionName}
              className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-gray-200 transition hover:shadow-md dark:bg-gray-900 dark:ring-gray-800"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    {t(item.labelKey)}
                  </h2>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    {t("recordsCount")}:{" "}
                    <span className="font-semibold text-gray-900 dark:text-white">
                      {loadingCounts ? "..." : count ?? 0}
                    </span>
                  </p>
                </div>
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-200">
                  {t("systemCleanupAction")}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleAction(item.labelKey, item.delete, item.collectionName)
                }
                disabled={actionDisabled}
                className="w-full rounded-2xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {pendingAction === item.collectionName
                  ? t("systemCleanupWorking")
                  : t(item.actionLabelKey)}
              </button>
            </section>
          );
        })}

        <section className="rounded-3xl border-2 border-red-500 bg-red-50 p-6 shadow-sm dark:bg-red-950/30">
          <h2 className="text-xl font-bold text-red-700 dark:text-red-300">
            {t("systemCleanupResetTitle")}
          </h2>
          <p className="mt-2 text-sm text-red-700/80 dark:text-red-200/80">
            {t("systemCleanupResetDescription")}
          </p>

          <label className="mt-5 block text-sm font-semibold text-gray-700 dark:text-gray-200">
            {t("systemCleanupResetLabel")}
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(event) => setConfirmText(event.target.value)}
            placeholder={t("systemCleanupResetPlaceholder")}
            className="mt-2 w-full rounded-2xl border border-red-200 bg-white px-4 py-3 text-gray-900 outline-none transition focus:border-red-500 dark:border-red-900 dark:bg-gray-900 dark:text-white"
          />

          <button
            type="button"
            onClick={handleReset}
            disabled={confirmText !== RESET_TOKEN || pendingAction !== null}
            className="mt-4 w-full rounded-2xl bg-red-700 px-4 py-4 font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {pendingAction === "reset-demo-data"
              ? t("systemCleanupWorking")
              : t("systemCleanupResetButton")}
          </button>
        </section>
      </div>
    </div>
  );
}
