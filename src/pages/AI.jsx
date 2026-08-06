import { useState } from "react";

import {
  collection,
  addDoc,
} from "firebase/firestore";

import {
  db,
  auth,
} from "../firebase";
import { useTranslation } from "react-i18next";
import i18n from "../i18n";
import { serverTimestamp } from "firebase/firestore";

export default function AI() {

  const { t } = useTranslation();

const [taskType, setTaskType] =
  useState("question");

  const [question, setQuestion] =
    useState("");

  const [answer, setAnswer] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const askAI =
    async () => {

      if (!question)
        return;

      setLoading(true);

      setAnswer(
        "⏳ جاري التحليل..."
      );

      try {

        // جلب الموديلات المجانية

        const modelsResponse =
          await fetch(
            "https://openrouter.ai/api/v1/models"
          );

        const modelsData =
          await modelsResponse.json();

        const freeModels =
          modelsData.data.filter(
            (model) =>
              model.id.includes(
                ":free"
              )
          );

        let success = false;

        for (const model of freeModels) {

          try {

            console.log(
              "TRY MODEL:",
              model.id
            );

            const response =
              await fetch(
                "https://openrouter.ai/api/v1/chat/completions",
                {
                  method: "POST",

                  headers: {

                    "Content-Type":
                      "application/json",

                    Authorization:
                      `Bearer ${import.meta.env.VITE_OPENROUTER_API_KEY}`,

                    "HTTP-Referer":
                      "http://localhost:5173",

                    "X-Title":
                      "Law Office System",
                  },

                  body:
                    JSON.stringify({

                      model:
                        model.id,

                      messages: [

                        {
                          role:
                            "system",

                          content: `
أنت مستشار قانوني احترافي.

المهمة الحالية:
${taskType}

تقوم بـ:

- تحليل القضايا
- صياغة العقود
- إعداد المذكرات القانونية
- كتابة الإنذارات
- تلخيص الملفات القانونية

أجب بشكل منظم واحترافي.
`,
                        },

                        {
                          role:
                            "user",

                          content:
                            question,
                        },
                      ],
                    }),
                }
              );

            const data =
              await response.json();

            console.log(data);

            if (
              data.choices
            ) {

              const aiResponse =
                data.choices[0]
                  .message.content;

              setAnswer(
                aiResponse
              );

              // حفظ داخل Firebase

              await addDoc(
                collection(
                  db,
                  "ai_history"
                ),
                {
                  question,

                  answer:
                    aiResponse,

                  model:
                    model.id,

                  createdAt: serverTimestamp(),

                  user:
                    auth.currentUser
                      ?.email ||
                    "Unknown",
                }
              );
              await addDoc(
  collection(db, "activity_logs"),
  {
    action: "AI_REQUEST",
    entityType: "AI",
    targetName: taskType,
    userName:
      auth.currentUser?.email ||
      "Unknown",
    userId:
      auth.currentUser?.uid ||
      null,
    createdAt: serverTimestamp(),
  }
); 



              success = true;

              break;
            }

          } catch (error) {

            console.log(error);
          }
        }

        if (!success) {

          setAnswer(
            "❌ لا توجد موديلات مجانية متاحة حاليًا."
          );
        }

      } catch (error) {

        console.log(error);

        setAnswer(
          "حدث خطأ أثناء الاتصال"
        );
      }

      setLoading(false);
    };

  return (

    <div
      className="p-10"
dir={
  i18n.language === "ar"
    ? "rtl"
    : "ltr"
}    >

      <h1 className="text-5xl font-bold mb-10">

🤖 {t("legalAI")}
      </h1>

      <div className="bg-white dark:bg-gray-900 p-10 rounded-3xl shadow">
  


        <textarea
          placeholder={t("writeYourLegalQuestion")}
          value={question}
          onChange={(e) =>
            setQuestion(
              e.target.value
            )
          }
          className="border p-5 rounded-2xl w-full h-40 mb-5 text-black"
        />

        <button
          onClick={askAI}
          disabled={loading}
          className="bg-black text-white px-8 py-4 rounded-2xl"
        >

          {loading
  ? t("analyzing")
  : t("send")}

        </button>

       {answer && (

  <div className="mt-6">

    <button
      onClick={() =>
        navigator.clipboard.writeText(
          answer
        )
      }
      className="
        mb-4
        bg-blue-600
        text-white
        px-5
        py-2
        rounded-xl
      "
    >
      📋 {t("copy")}
    </button>

    <div
      className="
        bg-gray-100
        dark:bg-black
        p-6
        rounded-2xl
        whitespace-pre-wrap
      "
    >
      {answer}
    </div>

  </div>

)}

      </div>

    </div>
  );
}