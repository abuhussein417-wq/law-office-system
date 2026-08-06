import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const navigate = useNavigate();
  
const { t, i18n } = useTranslation();
const isArabic = i18n.language === "ar";

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] p-6 text-center" dir={isArabic ? "rtl" : "ltr"}>
      <div className="bg-white p-10 rounded-3xl shadow-xl border border-gray-100 max-w-lg w-full">
        <span className="text-7xl mb-4 block animate-bounce">⚖️</span>
        <h1 className="text-6xl font-extrabold text-gray-800 mb-2">404</h1>
        <h2 className="text-2xl font-bold text-gray-700 mb-4">
  {t("pageNotFound")}
</h2>
        <p className="text-gray-500 mb-8 leading-relaxed">
         {t("pageNotFoundDescription")}        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-black hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-2xl transition shadow-md cursor-pointer"
          >
{t("pageNotFoundDescription")}
          </button>
          <button
            onClick={() => navigate(-1)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-2xl transition cursor-pointer"
          >
{t("goBack")}
          </button>
        </div>
      </div>
    </div>
  );
}
