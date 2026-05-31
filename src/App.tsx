import { useState, useEffect } from "react";
import ComplaintForm from "./components/ComplaintForm";
import AdminPanel from "./components/AdminPanel";
import { MessageSquare, LayoutDashboard, ShieldAlert, FileSpreadsheet, Sparkles } from "lucide-react";

export default function App() {
  const [currentView, setCurrentView] = useState<"form" | "admin">("form");
  const [isUrlConfigured, setIsUrlConfigured] = useState(false);

  // Check on load if the Google Sheet Web App URL is configured in localStorage
  useEffect(() => {
    const permanentUrl = "https://script.google.com/macros/s/AKfycbxpGyp0BPapDLKUd0PsMNlGaiKPRCwfRUfWgQKInwFCYmVJu4tALB_4gvP9-qPrl7dX/exec";
    localStorage.setItem("smkn3s_sheet_url", permanentUrl);
    setIsUrlConfigured(true);
  }, [currentView]); // Re-evaluate when switching views

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased">
      
      {/* Top Notification Banner for Admin */}
      <div className="bg-slate-900 text-white text-[11px] px-6 py-2.5 font-semibold flex flex-wrap justify-between items-center gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2 mx-auto sm:mx-0">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="tracking-wide">Layanan Pengaduan LMS: <strong className="text-emerald-400">Online & Responsif</strong> (Uji Coba Semester Genap)</span>
        </div>
        
        <div className="flex items-center gap-3.5 mx-auto sm:mx-0">
          {isUrlConfigured ? (
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5" /> Google Sheets Terhubung
            </span>
          ) : (
            <span className="text-amber-400 font-bold flex items-center gap-1.5">
              ⚠️ Mode Penyimpanan Lokal (Offline)
            </span>
          )}
          
          <button 
            type="button"
            onClick={() => setCurrentView(currentView === "form" ? "admin" : "form")}
            className="bg-slate-850 hover:bg-blue-600 px-3 py-1 rounded-lg text-[10px] font-bold text-white transition-all border border-slate-700 hover:border-blue-500 cursor-pointer shadow-xs uppercase tracking-wider"
          >
            {currentView === "form" ? "Akses Dashboard Admin" : "Buka Halaman Form"}
          </button>
        </div>
      </div>

      {/* Top Premium Navigation / Header */}
      <header className="flex flex-col sm:flex-row items-center justify-between px-6 sm:px-8 py-5 bg-white border-b border-slate-200 gap-4 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-900 rounded-xl flex items-center justify-center text-white font-extrabold text-2xl shadow-md shadow-blue-900/10 shrink-0">
            S
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-lg sm:text-xl font-bold text-blue-900 leading-tight tracking-tight uppercase">
              LMS SMKN 3 SOPPENG
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-500 uppercase tracking-widest font-bold">
              Sistem Pengaduan Status Akun & Mapel Siswa
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 shrink-0 sm:border-l sm:border-slate-100 sm:pl-4">
          <div className="flex flex-col items-center sm:items-end">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tahun Ajaran</span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-700">2025 / 2026</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="grow flex flex-col justify-start py-6 sm:py-8">
        {currentView === "form" ? (
          <ComplaintForm onGoToAdmin={() => setCurrentView("admin")} />
        ) : (
          <AdminPanel onBack={() => setCurrentView("form")} />
        )}
      </main>

      {/* Floating Sticky WA Button for swift access */}
      <a
        href="https://wa.me/6282259285085?text=Halo%20Admin%20LMS%20SMKN%203%20Soppeng,%20saya%20memiliki%20kendala%20masuk%20ke%20akun%20belajar%20saya..."
        target="_blank"
        rel="noopener noreferrer"
        id="floating-wa-btn"
        className="fixed bottom-6 right-6 bg-emerald-600 hover:bg-emerald-500 text-white h-14 px-5 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 flex items-center gap-2 font-bold text-sm z-40 border border-emerald-400 group cursor-pointer"
        title="Hubungi Admin via Chat WA"
      >
        <span className="w-7 h-7 bg-emerald-700/60 text-white rounded-full flex items-center justify-center shrink-0">
          <MessageSquare className="w-4.5 h-4.5 fill-current" />
        </span>
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-out whitespace-nowrap block">
          Hubungi Admin WA: 082259285085
        </span>
        <span className="font-semibold block group-hover:hidden">Layanan WA</span>
      </a>

    </div>
  );
}
