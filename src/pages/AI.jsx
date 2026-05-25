import { useState } from "react";

import OpenAI from "openai";

import jsPDF from "jspdf";

import html2canvas from "html2canvas";

const openai = new OpenAI({

  apiKey:
    import.meta.env.VITE_OPENAI_API_KEY,

  dangerouslyAllowBrowser: true,
});

export default function AI() {

  const [text, setText] =
    useState("");

  const [result, setResult] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  // توليد المذكرة

  const generateText = async () => {

    if (!text) return;

    try {

      setLoading(true);

      const completion =
        await openai.chat.completions.create({

          model: "gpt-3.5-turbo",

          messages: [

            {
              role: "system",

              content:
                "أنت محامي محترف متخصص في كتابة المذكرات القانونية باللغة العربية.",
            },

            {
              role: "user",

              content: text,
            },
          ],
        });

      setResult(

        completion.choices[0].message.content

      );

    } catch (error) {

      console.log(error);

      alert(error.message);
    }

    setLoading(false);
  };

  // تحميل PDF

  const downloadPDF = async () => {

    const element =
      document.getElementById(
        "pdf-content"
      );

    const canvas =
      await html2canvas(element);

    const imgData =
      canvas.toDataURL("image/png");

    const pdf =
      new jsPDF(
        "p",
        "mm",
        "a4"
      );

    const width =
      pdf.internal.pageSize.getWidth();

    const height =
      (canvas.height * width) /
      canvas.width;

    pdf.addImage(
      imgData,
      "PNG",
      0,
      0,
      width,
      height
    );

    pdf.save("memo.pdf");
  };

  return (

    <div>

      <h1 className="text-4xl font-bold mb-8">

        المساعد الذكي ⚖️🤖

      </h1>

      {/* Input */}

      <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow mb-8">

        <textarea
          rows="8"
          placeholder="اكتب تفاصيل القضية..."
          value={text}
          onChange={(e) =>
            setText(e.target.value)
          }
          className="border p-4 rounded-xl w-full dark:bg-gray-700"
        />

        <button
          onClick={generateText}
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl mt-6"
        >

          {loading
            ? "جاري التوليد..."
            : "توليد مذكرة"}

        </button>

      </div>

      {/* Result */}

      {result && (

        <div>

          <div
            id="pdf-content"
            className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow whitespace-pre-line leading-8 mb-6"
          >

            {result}

          </div>

          <button
            onClick={downloadPDF}
            className="bg-red-600 text-white px-6 py-3 rounded-xl"
          >

            تحميل PDF 📄

          </button>

        </div>

      )}

    </div>
  );
}