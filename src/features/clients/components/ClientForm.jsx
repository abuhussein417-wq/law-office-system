export default function ClientForm({
  t,
  mode,
  name,
  setName,
  phone,
  setPhone,
  notes,
  setNotes,
  nationalId,
  setNationalId,
  email,
  setEmail,
  address,
  setAddress,
  profession,
  setProfession,
  birthDate,
  setBirthDate,
  nationality,
  setNationality,
  actionLoading,
  onSubmit,
  onCancel,
}) {
  return (
    <div className="space-y-8">
      <div>
        <div className="mb-6 border-b border-gray-100 pb-3 dark:border-gray-800">
          <h4 className="flex items-center gap-2 text-lg font-bold text-blue-600 dark:text-blue-400">
            <span>👤</span>
            <span>{t("BasicInformation")}</span>
          </h4>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("clientName")} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("phoneNumber")} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("nationalId")}
              <span className="text-xs text-gray-500"> {" "}({t("optional")})</span>
            </label>
            <input
              type="text"
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("email")}
              <span className="text-xs text-gray-500"> {" "}({t("optional")})</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("address")}
              <span className="text-xs text-gray-500"> {" "}({t("optional")})</span>
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full resize-none rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("profession")}
              <span className="text-xs text-gray-500"> {" "}({t("optional")})</span>
            </label>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("birthDate")}
              <span className="text-xs text-gray-500"> {" "}({t("optional")})</span>
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t("nationality")}
              <span className="text-xs text-gray-500"> {" "}({t("optional")})</span>
            </label>
            <input
              type="text"
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="w-full rounded-2xl border p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-gray-50 p-6 dark:bg-gray-800">
        <h4 className="mb-5 flex items-center gap-2 text-lg font-bold text-orange-600 dark:text-orange-400">
          📝 {t("notes")}
        </h4>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          className="w-full resize-none rounded-2xl border border-gray-300 bg-white p-4 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-2xl bg-gray-500 px-8 py-4 font-semibold text-white transition duration-200 hover:bg-gray-600"
        >
          ❌ {t("cancel")}
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={actionLoading}
          className="rounded-2xl bg-blue-600 px-8 py-4 font-semibold text-white transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-blue-700"
        >
          {actionLoading ? `⏳ ${t("saving")}` : mode === "edit" ? `💾 ${t("updateClient")}` : `💾 ${t("addClient")}`}
        </button>
      </div>
    </div>
  );
}
