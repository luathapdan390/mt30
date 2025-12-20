
import { GoogleGenAI, Modality } from "@google/genai";
import { VisionFormData } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const generateVisionStory = async (data: VisionFormData): Promise<string> => {
  const prompt = `
    Hãy viết một bức tranh thành công 30 ngày sống động ở THÌ HIỆN TẠI (như thể đang xảy ra ngay bây giờ) dựa trên các thông tin sau:
    - Ngày đạt được: ${data.targetDate}
    - Họ tên: ${data.name}
    - Số tiền: ${data.amount}
    - Tài khoản: ${data.account}
    - Địa điểm: ${data.location}
    - Món ăn đang thưởng thức: ${data.food}
    - Dấu hiệu nhận biết tiền về: ${data.moneySignal}
    - Giác quan thiên hướng: ${data.primarySense}
    - Ăn mừng với người 1: ${data.celebrant1} (Gọi tôi là: ${data.calledAs1})
    - Ăn mừng với người 2: ${data.celebrant2} (Gọi tôi là: ${data.calledAs2})
    - Ăn mừng với người 3: ${data.celebrant3} (Gọi tôi là: ${data.calledAs3})
    - Nhắn tin vào: ${data.messagePlatform} (Mọi người gọi tôi là: ${data.calledAsPlatform})
    - Lời cảm ơn thêm: ${data.extraGratitude}

    YÊU CẦU CẤU TRÚC BÀI VIẾT:
    1. Bắt đầu bằng: "Hôm nay ngày ${data.targetDate}, tôi ${data.name} đang ở ${data.location}..."
    2. Mô tả chi tiết 6 GIÁC QUAN. Đặc biệt, vì người dùng thiên về giác quan "${data.primarySense}", hãy viết thêm ÍT NHẤT 5 CÂU MIÊU TẢ CHI TIẾT VÀ SÂU SẮC tập trung vào giác quan này để kích hoạt cảm xúc mạnh mẽ nhất.
    3. Mô tả khoảnh khắc đang thưởng thức món "${data.food}" với hương vị tuyệt vời.
    4. Lồng ghép khéo léo 6 NHU CẦU CỦA CON NGƯỜI (Tony Robbins): Chắc chắn, Đa dạng, Ý nghĩa, Yêu thương/Kết nối, Phát triển, Cống hiến.
    5. Cảnh quan trọng: Nghe thấy "${data.moneySignal}", nhìn xuống điện thoại thấy ${data.amount} trong tài khoản ${data.account}.
    6. Các tin nhắn chúc mừng:
       - ${data.celebrant1} nói: "Chúc mừng ${data.calledAs1}..."
       - ${data.celebrant2} nhắn tin: "Chúc mừng ${data.calledAs2}..."
       - ${data.celebrant3} nhắn tin: "Chúc mừng ${data.calledAs3}..."
    7. Hành động: Nhắn tin vào ${data.messagePlatform}. Miêu tả sự bùng nổ tin nhắn chúc mừng "${data.calledAsPlatform}" và đón nhận thành công này.
    8. KẾT THÚC BẮT BUỘC bằng đoạn sau:
       "Cảm ơn thầy tài phiệt Eric Lê, cảm ơn Chủ tịch Đoàn Mai Ly, chủ tịch Khúc Quang Vương, doanh nhân Hồng Nga, và ${data.extraGratitude}."

    Phong cách viết: Truyền cảm hứng, giàu cảm xúc, sang trọng, và đầy lòng biết ơn.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Không thể tạo nội dung vào lúc này.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("Lỗi khi kết nối với trí tuệ nhân tạo.");
  }
};

export const generateAudioFromText = async (text: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Đọc diễn cảm và truyền cảm hứng bức tranh thành công sau: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data returned");
    return base64Audio;
  } catch (error) {
    console.error("TTS Error:", error);
    throw error;
  }
};
