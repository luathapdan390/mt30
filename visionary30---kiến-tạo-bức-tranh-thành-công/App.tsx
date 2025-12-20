
import React, { useState, useRef } from 'react';
import { VisionFormData } from './types';
import { generateVisionStory, generateAudioFromText } from './geminiService';

// Audio Utility Functions
function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function createWavHeader(pcmLength: number, sampleRate: number = 24000) {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  
  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 32 + pcmLength, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(36, 'data');
  view.setUint32(40, pcmLength, true);

  return new Uint8Array(header);
}

const App: React.FC = () => {
  const [formData, setFormData] = useState<VisionFormData>({
    targetDate: '31/01/2026',
    name: '',
    amount: '100,000,000 VND',
    account: 'BIDV 0157',
    location: 'Khách sạn Riverside Thành phố Hồ Chí Minh',
    celebrant1: 'bạn',
    calledAs1: 'anh',
    celebrant2: 'doanh nhân Hồng Nga',
    calledAs2: 'Trường',
    celebrant3: 'chủ tịch Mai Ly',
    calledAs3: 'anh',
    messagePlatform: 'Zoom Liên Minh',
    calledAsPlatform: 'doanh nhân Lê Trường',
    extraGratitude: 'Cảm ơn tiềm thức',
    food: 'Cá hồi áp chảo sốt chanh leo',
    moneySignal: 'tiếng ting ting',
    primarySense: 'thính giác (nghe)'
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [story, setStory] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAudioUrl(null);
    try {
      const result = await generateVisionStory(formData);
      setStory(result);
    } catch (error) {
      alert("Đã xảy ra lỗi, vui lòng thử lại!");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateAudio = async () => {
    if (!story) return;
    setIsGeneratingAudio(true);
    try {
      const base64 = await generateAudioFromText(story);
      const audioBytes = decodeBase64(base64);
      
      const wavHeader = createWavHeader(audioBytes.length, 24000);
      const wavBlob = new Blob([wavHeader, audioBytes], { type: 'audio/wav' });
      const url = URL.createObjectURL(wavBlob);
      setAudioUrl(url);

      playAudio(audioBytes);
    } catch (error) {
      alert("Không thể tạo audio vào lúc này.");
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const playAudio = async (pcmData?: Uint8Array) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    const ctx = audioContextRef.current;

    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
    }

    let dataToPlay = pcmData;
    if (!dataToPlay && audioUrl) {
      const response = await fetch(audioUrl);
      const arrayBuffer = await response.arrayBuffer();
      dataToPlay = new Uint8Array(arrayBuffer.slice(44));
    }

    if (!dataToPlay) return;

    const dataInt16 = new Int16Array(dataToPlay.buffer);
    const audioBuffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
    }

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    source.start();
    sourceNodeRef.current = source;
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const link = document.createElement('a');
    link.href = audioUrl;
    link.download = `BucTranh30Ngay_${formData.name || 'ThanhCong'}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8">
      <header className="text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-bold text-amber-800 mb-2">BỨC TRANH 30 NGÀY</h1>
        <p className="text-gray-600 italic">"Ghi xuống mục tiêu, kiến tạo tương lai"</p>
      </header>

      {!story ? (
        <form onSubmit={handleSubmit} className="bg-white shadow-2xl rounded-2xl p-6 md:p-10 border border-amber-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InputField label="Ngày đạt được mục tiêu" name="targetDate" value={formData.targetDate} onChange={handleInputChange} placeholder="Ví dụ: 31/01/2026" />
            <InputField label="Họ và Tên của bạn" name="name" value={formData.name} onChange={handleInputChange} placeholder="Ví dụ: Lê Trường" />
            <InputField label="Số tiền đạt được" name="amount" value={formData.amount} onChange={handleInputChange} placeholder="Ví dụ: 100,000,000 VND" />
            <InputField label="Tài khoản nhận tiền" name="account" value={formData.account} onChange={handleInputChange} placeholder="Ví dụ: BIDV 0157" />
            <InputField label="Nơi bạn đang ở" name="location" value={formData.location} onChange={handleInputChange} placeholder="Ví dụ: Khách sạn Riverside TP.HCM" className="md:col-span-2" />
            
            <InputField label="Ăn món gì?" name="food" value={formData.food} onChange={handleInputChange} placeholder="Ví dụ: Cá hồi áp chảo" />
            <InputField label="Dấu hiệu tiền về?" name="moneySignal" value={formData.moneySignal} onChange={handleInputChange} placeholder="Ví dụ: tiếng ting ting" />
            <InputField label="Giác quan thiên hướng của bạn?" name="primarySense" value={formData.primarySense} onChange={handleInputChange} placeholder="Ví dụ: thính giác (nghe)" className="md:col-span-2" />

            <div className="p-4 bg-amber-50 rounded-lg md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border border-amber-200">
              <h3 className="md:col-span-2 font-bold text-amber-900 border-b border-amber-200 pb-2">Người ăn mừng 1</h3>
              <InputField label="Tên người ấy" name="celebrant1" value={formData.celebrant1} onChange={handleInputChange} placeholder="Ví dụ: bạn" />
              <InputField label="Họ gọi bạn là gì?" name="calledAs1" value={formData.calledAs1} onChange={handleInputChange} placeholder="Ví dụ: anh" />
            </div>

            <div className="p-4 bg-amber-50 rounded-lg md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border border-amber-200">
              <h3 className="md:col-span-2 font-bold text-amber-900 border-b border-amber-200 pb-2">Người ăn mừng 2</h3>
              <InputField label="Tên người ấy" name="celebrant2" value={formData.celebrant2} onChange={handleInputChange} placeholder="Ví dụ: Hồng Nga" />
              <InputField label="Họ gọi bạn là gì?" name="calledAs2" value={formData.calledAs2} onChange={handleInputChange} placeholder="Ví dụ: Trường" />
            </div>

            <div className="p-4 bg-amber-50 rounded-lg md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 border border-amber-200">
              <h3 className="md:col-span-2 font-bold text-amber-900 border-b border-amber-200 pb-2">Người ăn mừng 3</h3>
              <InputField label="Tên người ấy" name="celebrant3" value={formData.celebrant3} onChange={handleInputChange} placeholder="Ví dụ: Mai Ly" />
              <InputField label="Họ gọi bạn là gì?" name="calledAs3" value={formData.calledAs3} onChange={handleInputChange} placeholder="Ví dụ: anh" />
            </div>

            <InputField label="Nhắn tin vào đâu?" name="messagePlatform" value={formData.messagePlatform} onChange={handleInputChange} placeholder="Ví dụ: Zoom Liên Minh" />
            <InputField label="Họ gọi bạn là gì ở đó?" name="calledAsPlatform" value={formData.calledAsPlatform} onChange={handleInputChange} placeholder="Ví dụ: doanh nhân Lê Trường" />
            
            <InputField label="Lời cảm ơn khác" name="extraGratitude" value={formData.extraGratitude} onChange={handleInputChange} placeholder="Ví dụ: Cảm ơn tiềm thức" className="md:col-span-2" />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-10 py-4 bg-amber-800 hover:bg-amber-900 text-white font-bold rounded-xl shadow-lg transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-t-2 border-white rounded-full animate-spin"></div>
                Đang kiến tạo bức tranh...
              </>
            ) : (
              "KIẾN TẠO BỨC TRANH THÀNH CÔNG"
            )}
          </button>
        </form>
      ) : (
        <div className="bg-white shadow-2xl rounded-2xl overflow-hidden border border-amber-100 animate-fade-in">
          <div className="bg-amber-800 p-6 text-white flex justify-between items-center">
            <h2 className="text-2xl font-bold uppercase tracking-wide">BỨC TRANH CỦA BẠN</h2>
            <button 
              onClick={() => { setStory(null); setAudioUrl(null); }}
              className="px-4 py-2 bg-white text-amber-800 rounded-lg text-sm font-bold hover:bg-amber-50 transition shadow-sm"
            >
              Viết lại
            </button>
          </div>
          <div className="p-8 md:p-12 prose prose-amber max-w-none">
            <div className="whitespace-pre-wrap text-lg leading-relaxed text-gray-800 font-medium italic mb-10 border-l-4 border-amber-200 pl-6 bg-amber-50/30 py-4">
              {story}
            </div>

            <div className="flex flex-wrap gap-4 justify-center mt-8">
              {!audioUrl ? (
                <button
                  onClick={handleGenerateAudio}
                  disabled={isGeneratingAudio}
                  className="flex items-center gap-2 px-8 py-4 bg-amber-700 text-white rounded-full hover:bg-amber-800 transition shadow-lg disabled:opacity-50 transform hover:scale-105 active:scale-95"
                >
                  {isGeneratingAudio ? (
                     <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                  )}
                  TẠO AUDIO TRUYỀN CẢM HỨNG
                </button>
              ) : (
                <>
                  <button
                    onClick={() => playAudio()}
                    className="flex items-center gap-2 px-8 py-4 bg-green-600 text-white rounded-full hover:bg-green-700 transition shadow-lg transform hover:scale-105 active:scale-95"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    NGHE LẠI
                  </button>
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-8 py-4 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition shadow-lg transform hover:scale-105 active:scale-95"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    TẢI AUDIO VỀ
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
             <button 
              onClick={() => {
                 navigator.clipboard.writeText(story || "");
                 alert("Đã sao chép bức tranh vào bộ nhớ tạm!");
              }}
              className="px-6 py-2 border border-amber-600 text-amber-600 rounded-full hover:bg-amber-50 transition font-semibold"
             >
               Sao chép văn bản
             </button>
          </div>
        </div>
      )}

      <footer className="mt-12 text-center text-gray-500 text-sm pb-10">
        <p>@2026 Visionary30 App - Manifest Your Success</p>
      </footer>
    </div>
  );
};

interface InputFieldProps {
  label: string;
  name: string;
  value: string;
  placeholder: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}

const InputField: React.FC<InputFieldProps> = ({ label, name, value, placeholder, onChange, className = "" }) => (
  <div className={className}>
    <label className="block text-sm font-semibold text-gray-700 mb-1 ml-1">{label}</label>
    <input
      type="text"
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none transition duration-200 bg-gray-50"
      required
    />
  </div>
);

export default App;
