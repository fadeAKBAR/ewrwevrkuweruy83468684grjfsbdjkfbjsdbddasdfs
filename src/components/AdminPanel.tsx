import { useState, useEffect, FormEvent } from "react";
import { 
  Database, 
  FileSpreadsheet, 
  Copy, 
  Check, 
  Trash2, 
  Search, 
  ExternalLink, 
  ArrowLeft, 
  CheckCircle, 
  Clock, 
  MessageCircle,
  TrendingDown,
  Filter,
  UserCheck,
  Lock,
  RefreshCw,
  AlertCircle,
  User,
  BookOpen,
  Send,
  LogOut
} from "lucide-react";
import { CLASSES, SUBJECTS_BY_GRADE, COMMON_SUBJECTS, STUDENTS_DATA, Student } from "../data/students";

interface AdminPanelProps {
  onBack: () => void;
}

export interface ComplaintData {
  id: string;
  timestamp: string;
  nisn: string;
  name: string;
  className: string;
  subject: string;
  category: string;
  details: string;
  status: "Baru" | "Diproses" | "Selesai";
}

export interface ResetRequestData {
  id: string;
  timestamp: string;
  nisn: string;
  name: string;
  className: string;
  subject: string;
  type: "reset";
  status: "Menunggu Reset" | "Selesai";
}

const PERMANENT_SHEET_URL = "https://script.google.com/macros/s/AKfycbxpGyp0BPapDLKUd0PsMNlGaiKPRCwfRUfWgQKInwFCYmVJu4tALB_4gvP9-qPrl7dX/exec";

export default function AdminPanel({ onBack }: AdminPanelProps) {
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");

  // Tab State: "pengawas" (Menu Pengawas / Reset) or "pengaduan" (Daftar Pengaduan Umum)
  const [activeTab, setActiveTab] = useState<"pengawas" | "pengaduan">("pengawas");

  // Code support states
  const [copied, setCopied] = useState(false);
  
  // Lists Database Local States
  const [complaints, setComplaints] = useState<ComplaintData[]>([]);
  const [resetHistory, setResetHistory] = useState<ResetRequestData[]>([]);
  
  // General Complaint Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("Semua");
  const [classFilter, setClassFilter] = useState<string>("Semua");

  // "Menu Pengawas" Form States
  const [selectedClassReset, setSelectedClassReset] = useState("");
  const [studentSearchReset, setStudentSearchReset] = useState("");
  const [showStudentDropdownReset, setShowStudentDropdownReset] = useState(false);
  const [selectedStudentReset, setSelectedStudentReset] = useState<Student | null>(null);
  
  // Manual student entry for Reset Ujian (if not in dapodik list)
  const [isManualReset, setIsManualReset] = useState(false);
  const [manualNameReset, setManualNameReset] = useState("");
  const [manualNisnReset, setManualNisnReset] = useState("");
  const [manualClassReset, setManualClassReset] = useState("");

  const [selectedSubjectReset, setSelectedSubjectReset] = useState("");
  const [isSubmittingReset, setIsSubmittingReset] = useState(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState("");
  const [resetErrorMessage, setResetErrorMessage] = useState("");

  // Check login session and load data from localStorage
  useEffect(() => {
    // 1. Check session auth
    const sessionAuth = sessionStorage.getItem("smkn3s_admin_authenticated") === "true";
    if (sessionAuth) {
      setIsAuthenticated(true);
    }

    // 2. Load permanent URL to localStorage to force sync
    localStorage.setItem("smkn3s_sheet_url", PERMANENT_SHEET_URL);

    // 3. Load complaints
    const savedComplaints = localStorage.getItem("smkn3s_complaints");
    if (savedComplaints) {
      try {
        setComplaints(JSON.parse(savedComplaints));
      } catch (e) {
        console.error(e);
      }
    }

    // 4. Load reset history
    const savedResets = localStorage.getItem("smkn3s_resets");
    if (savedResets) {
      try {
        setResetHistory(JSON.parse(savedResets));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Update dynamic subject options in supervisor reset form when class is changed
  const getAvailableSubjects = (): string[] => {
    const className = selectedStudentReset ? selectedStudentReset.className : manualClassReset;
    if (!className) return [...COMMON_SUBJECTS];
    
    const gradeLetter = className.startsWith("XI") ? "XI" : "X";
    const gradeSubjects = SUBJECTS_BY_GRADE[gradeLetter] || [];
    
    return [...gradeSubjects, ...COMMON_SUBJECTS];
  };

  useEffect(() => {
    const subjects = getAvailableSubjects();
    if (subjects.length > 0) {
      setSelectedSubjectReset(subjects[0]);
    }
  }, [selectedStudentReset, manualClassReset]);

  // Handle Login authentication
  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (passwordInput === "SKAGA") {
      setIsAuthenticated(true);
      sessionStorage.setItem("smkn3s_admin_authenticated", "true");
      setLoginError("");
    } else {
      setLoginError("Password salah! Silakan gunakan password pengawas 'SKAGA'.");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem("smkn3s_admin_authenticated");
    setPasswordInput("");
  };

  // Complaint Operations
  const updateComplaintStatus = (id: string, newStatus: "Baru" | "Diproses" | "Selesai") => {
    const updated = complaints.map(c => c.id === id ? { ...c, status: newStatus } : c);
    setComplaints(updated);
    localStorage.setItem("smkn3s_complaints", JSON.stringify(updated));
  };

  const deleteComplaint = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus data aduan ini?")) {
      const updated = complaints.filter(c => c.id !== id);
      setComplaints(updated);
      localStorage.setItem("smkn3s_complaints", JSON.stringify(updated));
    }
  };

  const clearAllComplaints = () => {
    if (confirm("⚠️ PERHATIAN: Semua data aduan yang tersimpan di browser ini akan dihapus secara permanen. Apakah Anda yakin?")) {
      setComplaints([]);
      localStorage.removeItem("smkn3s_complaints");
    }
  };

  // Reset Operations
  const updateResetStatus = (id: string, newStatus: "Menunggu Reset" | "Selesai") => {
    const updated = resetHistory.map(r => r.id === id ? { ...r, status: newStatus } : r);
    setResetHistory(updated);
    localStorage.setItem("smkn3s_resets", JSON.stringify(updated));
  };

  const deleteResetItem = (id: string) => {
    if (confirm("Hapus catatan log request reset ini?")) {
      const updated = resetHistory.filter(r => r.id !== id);
      setResetHistory(updated);
      localStorage.setItem("smkn3s_resets", JSON.stringify(updated));
    }
  };

  const clearAllResets = () => {
    if (confirm("Hapus semua riwayat lokal pengajuan reset ujian?")) {
      setResetHistory([]);
      localStorage.removeItem("smkn3s_resets");
    }
  };

  // Submit Supervisor Reset Form
  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setResetSuccessMessage("");
    setResetErrorMessage("");

    const name = isManualReset ? manualNameReset : selectedStudentReset?.name;
    const nisn = isManualReset ? manualNisnReset : selectedStudentReset?.nisn;
    const className = isManualReset ? manualClassReset : selectedStudentReset?.className;

    if (!name || !nisn || !className) {
      setResetErrorMessage("Mohon pilih identitas siswa secara lengkap.");
      return;
    }

    if (!selectedSubjectReset) {
      setResetErrorMessage("Mohon pilih mata pelajaran ujian yang bermasalah.");
      return;
    }

    setIsSubmittingReset(true);

    const resetDataPayload: ResetRequestData = {
      id: "RST-" + Math.floor(100000 + Math.random() * 900000),
      timestamp: new Date().toISOString(),
      nisn: nisn,
      name: name,
      className: className,
      subject: selectedSubjectReset,
      type: "reset",
      status: "Menunggu Reset"
    };

    try {
      // 1. Direct POST submission to hardcoded Apps Script URL
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      await fetch(PERMANENT_SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(resetDataPayload),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      // 2. Save locally for Supervisor Audit Log
      const updatedHistory = [resetDataPayload, ...resetHistory];
      setResetHistory(updatedHistory);
      localStorage.setItem("smkn3s_resets", JSON.stringify(updatedHistory));

      // Success
      setResetSuccessMessage(`Berhasil mengajukan reset ujian untuk siswa: ${name}! Permintaan telah dicatat ke Spreadsheet (Tab 2) secara real-time.`);
      
      // Reset form states except class
      setStudentSearchReset("");
      setSelectedStudentReset(null);
      setManualNameReset("");
      setManualNisnReset("");
    } catch (err: any) {
      console.error("Post reset request failed:", err);
      // Fallback local save anyway
      const updatedHistory = [resetDataPayload, ...resetHistory];
      setResetHistory(updatedHistory);
      localStorage.setItem("smkn3s_resets", JSON.stringify(updatedHistory));
      
      setResetSuccessMessage(`Permintaan dicatat secara lokal. Koneksi ke Google Sheets terganggu, silakan informasikan log ini kepada Admin Utama.`);
    } finally {
      setIsSubmittingReset(false);
    }
  };

  // Google Apps Script code box containing TAB 1 & TAB 2 support
  const appsScriptCode = `function doPost(e) {
  try {
    // Parsing data JSON yang dikirim oleh aplikasi
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Rute 1: Jika request adalah 'reset' ujian (Disimpan ke Tab Kedua)
    if (data.type === "reset" || data.sheetTab === "reset") {
      var sheet = ss.getSheets()[1]; // Ambil Sheet kedua
      if (!sheet) {
        // Buat otomatis jika belum ada sheets kedua
        sheet = ss.insertSheet("Reset Ujian Siswa");
      }
      
      // Tambahkan Kolom Header jika Tab Kedua masih kosong
      if (sheet.getLastRow() === 0) {
        sheet.appendRow([
          "Waktu Pengajuan", 
          "NISN Siswa", 
          "Nama Siswa", 
          "Kelas Siswa", 
          "Mata Pelajaran Ujian", 
          "Status Tindakan"
        ]);
      }
      
      // Tambahkan baris baru di Tab Kedua
      var formattedDate = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm:ss");
      sheet.appendRow([
        data.timestamp || formattedDate,
        data.nisn || "",
        data.name || "",
        data.className || "",
        data.subject || "",
        "Menunggu Reset"
      ]);
      
      return ContentService.createTextOutput(JSON.stringify({ 
        status: "success", 
        message: "Data request reset sukses dicatat ke Spreadsheet Tab Kedua." 
      }))
      .setMimeType(ContentService.MimeType.JSON)
      .setHeaders({
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Content-Type"
      });
    }
    
    // Rute 2: Pengaduan LMS Umum (Disimpan ke Tab Pertama)
    var sheet = ss.getSheets()[0]; // Ambil sheet pertama
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Waktu Aduan", 
        "NISN", 
        "Nama Lengkap", 
        "Kelas", 
        "Mata Pelajaran", 
        "Kategori Masalah", 
        "Deskripsi Detail Aduan", 
        "Status"
      ]);
    }
    
    var formattedDate = Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd HH:mm:ss");
    sheet.appendRow([
      data.timestamp || formattedDate,
      data.nisn || "",
      data.name || "",
      data.className || "",
      data.subject || "",
      data.category || "",
      data.details || "",
      "Baru"
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "success", 
      message: "Data aduan berhasil disimpan ke Spreadsheet." 
    }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      status: "error", 
      message: error.toString() 
    }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "Content-Type"
    });
  }
}

// Support preflight request CORS
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT)
    .setHeaders({
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(appsScriptCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filter students database dynamically inside supervisor reset menu lookup
  const filteredStudentsReset = STUDENTS_DATA.filter(student => {
    if (selectedClassReset && student.className !== selectedClassReset) {
      return false;
    }
    if (studentSearchReset) {
      const q = studentSearchReset.toLowerCase();
      return student.name.toLowerCase().includes(q) || student.nisn.includes(q);
    }
    return true;
  }).slice(0, 8);

  const handleSelectStudentReset = (s: Student) => {
    setSelectedStudentReset(s);
    setStudentSearchReset(s.name);
    setIsManualReset(false);
    setShowStudentDropdownReset(false);
  };

  // Filter general complaints list
  const filteredComplaints = complaints.filter(item => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nisn.includes(searchQuery) ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "Semua" || item.status === statusFilter;
    const matchesClass = classFilter === "Semua" || item.className === classFilter;

    return matchesSearch && matchesStatus && matchesClass;
  });

  const existingClasses = Array.from(new Set(complaints.map(c => c.className)));

  // If not authenticated, render login screen
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 px-4 shadow-2xl transition-all" id="admin-login-screen">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-2 bg-blue-900"></div>
          
          <button 
            onClick={onBack}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 mb-6 font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali Ke Form Siswa
          </button>

          <div className="w-14 h-14 bg-blue-50 text-blue-900 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-blue-100 shadow-xs">
            <Lock className="w-7 h-7" />
          </div>

          <h2 className="text-xl font-bold text-slate-900 text-center mb-1 tracking-tight">Otentikasi Pengawas LMS</h2>
          <p className="text-xs text-slate-500 text-center mb-6 uppercase tracking-wider font-bold">
            SMKN 3 SOPPENG
          </p>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                PIN / Password Pengawas
              </label>
              <input 
                type="password"
                required
                placeholder="Masukkan Password..."
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full text-center tracking-widest text-xs px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 font-bold"
              />
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-1.5 leading-snug">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 bg-blue-900 hover:bg-blue-800 text-white rounded-2xl font-bold transition-all shadow-md cursor-pointer text-xs uppercase tracking-widest"
            >
              Masuk Panel
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 font-bold leading-relaxed">
              *Tanyakan password ujian "SKAGA" kepada staff IT sekolah untuk mengakses pengawas, administrator, dan fungsi reset ujian.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Admin Dashboard main template
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6" id="admin-panel">
      
      {/* Header section with Logout */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 border-b border-slate-200 pb-5">
        <div>
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-bold mb-2 transition-colors align-middle text-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Layanan Form Siswa
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-950 tracking-tight flex items-center gap-2">
              Dashboard Admin & Pengawas
            </h1>
            <span className="bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              SKAGA ACTIVE
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 sm:mt-0 font-medium">
            UPT UPT SMKN 3 SOPPENG | Integrated Google Sheets Sync
          </p>
        </div>

        <button 
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-white hover:bg-rose-600 border border-rose-200 hover:border-rose-600 px-4 py-2.5 rounded-xl font-bold transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Keluar Panel (Logout)
        </button>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-200 gap-2 mb-6">
        <button
          onClick={() => setActiveTab("pengawas")}
          className={`px-4 sm:px-6 py-3 border-b-2 font-bold text-xs sm:text-sm transition-all uppercase tracking-wider flex items-center gap-2 cursor-pointer ${
            activeTab === "pengawas" 
              ? "border-blue-700 text-blue-700 bg-white" 
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
        >
          <RefreshCw className={`w-4 h-4 ${activeTab === "pengawas" ? "text-blue-700" : "text-slate-400"}`} />
          Menu Pengawas (Reset Ujian - Tab 2)
        </button>
        <button
          onClick={() => setActiveTab("pengaduan")}
          className={`px-4 sm:px-6 py-3 border-b-2 font-bold text-xs sm:text-sm transition-all uppercase tracking-wider flex items-center gap-2 cursor-pointer ${
            activeTab === "pengaduan" 
              ? "border-blue-700 text-blue-700 bg-white" 
              : "border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50"
          }`}
        >
          <Database className={`w-4 h-4 ${activeTab === "pengaduan" ? "text-blue-700" : "text-slate-400"}`} />
          Daftar Pengaduan Umum (Tab 1)
        </button>
      </div>

      {activeTab === "pengawas" ? (
        /* ================= TAB 1: MENU PENGAWAS (RESET UJIAN SISWA) ================= */
        <div id="supervisor-reset-tab" className="grid grid-cols-12 gap-6 items-stretch">
          
          {/* Column form: Select student and reset (col-span-12 lg:col-span-5) */}
          <div className="col-span-12 lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-blue-50 text-blue-900 rounded-xl">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-slate-900 text-lg">Form Reset Mandiri Siswa</h2>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Layanan Ujian Berlangsung</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                Gunakan pencarian nama di database Dapodik untuk mereset status asesmen siswa. Data request ini akan langsung tersimpan di **Google Spreadsheet Tab Kedua**.
              </p>

              <form onSubmit={handleResetSubmit} className="space-y-4">
                {/* Method Input Select: Dapodik vs Manual */}
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Metode Lookup Data</label>
                  <button 
                    type="button" 
                    onClick={() => {
                      if (isManualReset) {
                        setIsManualReset(false);
                        setSelectedStudentReset(null);
                      } else {
                        setIsManualReset(true);
                        setSelectedStudentReset(null);
                      }
                    }}
                    className="text-[10px] text-blue-600 hover:text-blue-800 font-bold uppercase underline"
                  >
                    {isManualReset ? "Cari Dapodik" : "Tulis Manual"}
                  </button>
                </div>

                {isManualReset ? (
                  /* Manual input structure */
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Nama Siswa</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Nama Siswa..."
                        value={manualNameReset}
                        onChange={(e) => setManualNameReset(e.target.value)}
                        className="w-full text-xs px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:ring-1 focus:ring-blue-500 outline-hidden font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase">NISN</label>
                        <input 
                          type="text" 
                          required
                          placeholder="NISN..."
                          value={manualNisnReset}
                          onChange={(e) => setManualNisnReset(e.target.value)}
                          className="w-full text-xs px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:ring-1 focus:ring-blue-500 outline-hidden font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase">Kelas</label>
                        <select 
                          value={manualClassReset}
                          onChange={(e) => setManualClassReset(e.target.value)}
                          required
                          className="w-full text-xs px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:ring-1 focus:ring-blue-500 outline-hidden"
                        >
                          <option value="">Pilih...</option>
                          {CLASSES.map(cls => (
                            <option key={cls} value={cls}>{cls}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Dapodik smart search setup */
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Filter Kelas</label>
                      <select 
                        value={selectedClassReset}
                        onChange={(e) => {
                          setSelectedClassReset(e.target.value);
                          setSelectedStudentReset(null);
                          setStudentSearchReset("");
                        }}
                        className="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Semua Kelas</option>
                        {CLASSES.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>

                    <div className="relative">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Cari Nama Siswa</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-0 bottom-0 my-auto w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          placeholder="Ketik Nama Siswa di Sini..."
                          value={studentSearchReset}
                          onChange={(e) => {
                            setStudentSearchReset(e.target.value);
                            setSelectedStudentReset(null);
                            setShowStudentDropdownReset(true);
                          }}
                          onFocus={() => setShowStudentDropdownReset(true)}
                          className="w-full text-xs pl-9 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 outline-hidden focus:ring-2 focus:ring-blue-500 font-bold"
                        />
                      </div>

                      {/* Dropdown for list lookups */}
                      {showStudentDropdownReset && (studentSearchReset || selectedClassReset) && (
                        <div className="absolute z-30 left-0 right-0 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl mt-1 overflow-hidden divide-y divide-slate-100">
                          {filteredStudentsReset.length === 0 ? (
                            <div className="p-3 text-center text-xs text-slate-500">
                              Nama tidak tercantum di Dapodik. <br/>
                              <button 
                                type="button" 
                                onClick={() => {
                                  setIsManualReset(true);
                                  setShowStudentDropdownReset(false);
                                }} 
                                className="text-xs text-blue-600 hover:underline font-bold mt-2 inline-block"
                              >
                                Tulis Manual Identitas Siswa
                              </button>
                            </div>
                          ) : (
                            filteredStudentsReset.map(student => (
                              <button
                                type="button"
                                key={student.nisn + student.name}
                                onClick={() => handleSelectStudentReset(student)}
                                className="w-full px-4 py-2.5 text-left hover:bg-blue-50/50 transition-colors flex justify-between items-center text-xs"
                              >
                                <div>
                                  <p className="font-bold text-slate-900">{student.name}</p>
                                  <p className="text-[10px] font-mono text-slate-400 mt-0.5">NISN: {student.nisn}</p>
                                </div>
                                <span className="bg-blue-50 text-blue-700 font-extrabold px-2 py-0.5 rounded text-[10px] shrink-0">
                                  {student.className}
                                </span>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Selected Student Card */}
                {selectedStudentReset && (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl flex flex-col gap-1.5 animate-fade-in text-xs font-bold text-emerald-950">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-emerald-600 uppercase tracking-widest">Siswa Teridentifikasi:</span>
                      <span className="bg-emerald-100 text-emerald-800 text-[9px] px-2 py-0.5 rounded uppercase font-bold">Dapodik Verified</span>
                    </div>
                    <p className="text-slate-900 text-xs font-bold">{selectedStudentReset.name}</p>
                    <p className="text-[10px] font-mono text-slate-500 font-medium">NISN: {selectedStudentReset.nisn} | Kelas: {selectedStudentReset.className}</p>
                  </div>
                )}

                {/* Subject picker */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Mata Pelajaran Ujian Bermasalah
                  </label>
                  <select
                    value={selectedSubjectReset}
                    onChange={(e) => setSelectedSubjectReset(e.target.value)}
                    className="w-full text-xs px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-blue-500"
                  >
                    {getAvailableSubjects().map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </div>

                {/* State notification */}
                {resetErrorMessage && (
                  <div className="p-3 bg-rose-50 border border-rose-100 text-rose-800 text-[11px] font-bold rounded-xl flex items-center gap-1.5 leading-snug">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{resetErrorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingReset}
                  className="w-full py-4 bg-blue-700 hover:bg-blue-800 text-white rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/10 cursor-pointer text-xs"
                >
                  {isSubmittingReset ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Mengirimkan Request...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> KIRIIM PERMINTAAN RESET UJIAN
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Success feedback inside same bento block */}
            {resetSuccessMessage && (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-950 font-medium text-xs leading-relaxed animate-fade-in relative">
                <button 
                  onClick={() => setResetSuccessMessage("")}
                  className="absolute top-2 right-2.5 font-bold text-slate-400 hover:text-slate-600 text-sm"
                >
                  ×
                </button>
                <div className="flex gap-2 items-start mt-1">
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{resetSuccessMessage}</span>
                </div>
              </div>
            )}
          </div>

          {/* Column logs: Reset logs showing up to 5 resets sent (col-span-12 lg:col-span-7) */}
          <div className="col-span-12 lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-blue-700" />
                    Daftar Reset Aktif ({resetHistory.length})
                  </h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Riwayat pengajuan tindakan reset ujian siswa oleh pengawas ke Tab 2 Spreadsheet.
                  </p>
                </div>
                {resetHistory.length > 0 && (
                  <button 
                    onClick={clearAllResets}
                    className="text-[10px] font-bold text-rose-600 border border-slate-200 px-3 py-1.5 rounded-xl hover:bg-rose-50 transition-colors shrink-0"
                  >
                    Bersihkan Log Riwayat
                  </button>
                )}
              </div>

              <div className="space-y-3.5 max-h-[480px] overflow-y-auto pr-1">
                {resetHistory.length === 0 ? (
                  <div className="text-center py-20 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                    <RefreshCw className="w-10 h-10 text-slate-300 mx-auto mb-2 animate-spin-pulse" />
                    <p className="text-slate-500 text-xs font-semibold">Belum Ada Pengajuan Reset Ujian</p>
                    <p className="text-slate-400 text-[10px] mt-0.5">Input nama siswa dan tekan kirim untuk mencatat log reset</p>
                  </div>
                ) : (
                  resetHistory.map(item => (
                    <div 
                      key={item.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-2xl hover:shadow-xs transition-shadow relative overflow-hidden flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <p className="text-xs font-black text-slate-800 leading-none">{item.name}</p>
                          <span className="bg-slate-200 text-slate-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                            {item.className}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-500 font-medium">
                          NISN: {item.nisn} | Mapel: <strong className="text-slate-800">{item.subject}</strong>
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          Waktu: {new Date(item.timestamp).toLocaleString("id-ID")}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <select
                          value={item.status}
                          onChange={(e) => updateResetStatus(item.id, e.target.value as "Menunggu Reset" | "Selesai")}
                          className={`text-[10px] font-bold py-1 px-2.5 rounded-lg border outline-hidden ${
                            item.status === "Selesai" 
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200" 
                              : "bg-amber-100 text-amber-800 border-amber-200"
                          }`}
                        >
                          <option value="Menunggu Reset">Waiting Reset</option>
                          <option value="Selesai">Tuntas Reset</option>
                        </select>

                        <button 
                          onClick={() => deleteResetItem(item.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1 hover:bg-slate-200 rounded"
                          title="Hapus Log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Summary info card */}
            <div className="mt-6 p-4 bg-blue-50 border border-blue-100 rounded-3xl flex gap-3 text-blue-900 leading-relaxed font-normal text-xs">
              <FileSpreadsheet className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-blue-950">Informasi Konfigurasi Multi-Tab</p>
                <p className="text-blue-900 text-[11px] mt-0.5">
                  Sistem telah didesain pintar secara otomatis memisahkan data general aduan (Tab ke-1) dan data pengajuan reset (Tab ke-2) agar tidak bercampur demi kelancaran koordinasi pengawas sekolah.
                </p>
              </div>
            </div>
          </div>

        </div>
      ) : (
        /* ================= TAB 2: GENERAL COMPLAINT DATABASE (TAB 1) ================= */
        <div id="general-complaint-tab" className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Column 1: Config and apps script copy helper */}
          <div className="md:col-span-1 space-y-6">
            
            {/* Sheet lock status */}
            <div className="bg-emerald-50 rounded-3xl border border-emerald-100 p-6 flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900">Google Sheet Locked</h3>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed font-normal">
                  Sistem ini telah **dikunci dan diintegrasikan secara permanen** pada server code core sekolah menggunakan URL Apps Script aktif Anda:
                </p>
                
                <div className="mt-3 p-3 bg-white/70 rounded-2xl border border-emerald-200/80 font-mono text-[9px] text-slate-600 break-all leading-snug">
                  {PERMANENT_SHEET_URL}
                </div>
              </div>
              
              <div className="mt-5 bg-white/80 border border-emerald-200 rounded-xl p-3 flex items-center gap-2.5 text-[10px] font-bold text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>DATA INTEGRATION LOCKED</span>
              </div>
            </div>

            {/* Code instructions Apps Script */}
            <div className="bg-slate-900 text-white rounded-3xl shadow-md p-6 overflow-hidden">
              <div className="flex justify-between items-center mb-4">
                <span className="text-[10px] font-bold bg-blue-600 text-white px-2.5 py-1 rounded-full uppercase tracking-wider inline-block">
                  Updated Apps Script (Tab 1 & 2)
                </span>
                <button 
                  onClick={copyToClipboard}
                  className="text-slate-300 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-800 flex items-center gap-1 text-xs font-bold"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Tersalin!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Kode
                    </>
                  )}
                </button>
              </div>
              
              <h3 className="text-sm font-bold text-slate-100 mb-2">Kode Apps Script Multi-Tab</h3>
              <p className="text-xs text-slate-400 mb-4 leading-relaxed font-normal">
                Disarankan untuk menyalin ulang kode ini pada Apps Script Spreadsheet Anda untuk menjamin rute **Tab Pertama** dan **Tab Kedua** otomatis berfungsi lancar!
              </p>

              <div className="max-h-48 overflow-y-auto rounded-xl bg-slate-950 p-4 font-mono text-[10px] text-slate-300 border border-slate-800">
                <pre>{appsScriptCode}</pre>
              </div>
            </div>

          </div>

          {/* Column 2 & 3: Complaints management logs lists */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Guide to spreadsheets */}
            <div className="bg-blue-50/50 border border-blue-100 rounded-3xl p-6 shadow-xs text-xs text-slate-700 leading-relaxed">
              <h3 className="font-bold text-blue-900 mb-2">💡 Tips Pengelolaan Data:</h3>
              <ul className="list-disc list-inside space-y-1.5 font-normal">
                <li>Data siswa yang melapor lewat form depan otomatis terposting pada **Tab Pertama** Spreadsheet Anda.</li>
                <li>Gunakan pembauran status & ubah status (**Baru, Diproses, Selesai**) di bawah ini untuk memperbarui rekaman database lokal Anda.</li>
                <li>Klik tombol **"Hubungi Siswa"** untuk membuka direct-chat template WA jika masalah membutuhkan eskalasi manual.</li>
              </ul>
            </div>

            {/* Complaints list container */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Database className="w-5 h-5 text-blue-600" />
                    Daftar Pengaduan Siswa ({complaints.length})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Menampilkan database pengaduan status umum & mata pelajaran terdaftar.
                  </p>
                </div>
                {complaints.length > 0 && (
                  <button 
                    onClick={clearAllComplaints}
                    className="text-xs font-bold text-rose-600 hover:text-white hover:bg-rose-600 border border-slate-200 px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Bersihkan Semua Data
                  </button>
                )}
              </div>

              {/* Filtering Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div className="relative">
                  <Search className="w-4 h-4 p-0 my-auto text-slate-400 absolute top-0 bottom-0 left-3" />
                  <input 
                    type="text"
                    placeholder="Cari Nama / NISN / Mapel..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-9 pr-3 py-3 border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-slate-50 font-semibold"
                  />
                </div>

                <div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full text-xs px-3 py-3 border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-slate-50 text-slate-700 font-semibold"
                  >
                    <option value="Semua">Semua Status</option>
                    <option value="Baru">Baru</option>
                    <option value="Diproses">Diproses</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>

                <div>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full text-xs px-3 py-3 border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-slate-50 text-slate-700 font-semibold"
                  >
                    <option value="Semua">Semua Kelas</option>
                    {existingClasses.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Complaints renderer display */}
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                {filteredComplaints.length === 0 ? (
                  <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <Database className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500 text-sm font-medium">Belum ada aduan siswa yang masuk</p>
                    <p className="text-slate-400 text-xs mt-1">Coba isi formulir pengaduan dari halaman depan</p>
                  </div>
                ) : (
                  filteredComplaints.map(item => (
                    <div 
                      key={item.id}
                      className="p-5 border border-slate-200 rounded-2xl hover:shadow-xs transition-shadow bg-slate-50/50 relative overflow-hidden"
                    >
                      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                        <div className="flex gap-2 items-center">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            item.status === 'Selesai' ? 'bg-emerald-100 text-emerald-800' :
                            item.status === 'Diproses' ? 'bg-amber-100 text-amber-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {item.status}
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium font-mono">
                            {new Date(item.timestamp).toLocaleString("id-ID")}
                          </span>
                        </div>

                        {/* Button controls to update state */}
                        <div className="flex gap-1.5 items-center">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ubah:</span>
                          <button 
                            type="button"
                            onClick={() => updateComplaintStatus(item.id, "Baru")}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded transition-all cursor-pointer ${
                              item.status === 'Baru' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            Baru
                          </button>
                          <button 
                            type="button"
                            onClick={() => updateComplaintStatus(item.id, "Diproses")}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded transition-all cursor-pointer ${
                              item.status === 'Diproses' ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            Proses
                          </button>
                          <button 
                            type="button"
                            onClick={() => updateComplaintStatus(item.id, "Selesai")}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded transition-all cursor-pointer ${
                              item.status === 'Selesai' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                            }`}
                          >
                            Selesai
                          </button>
                        </div>
                      </div>

                      {/* Content representation */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="md:col-span-1 border-r border-slate-100 pr-2">
                          <p className="text-xs font-bold text-slate-900 leading-tight truncate">{item.name}</p>
                          <p className="text-[10px] font-mono text-slate-500 mt-1">NISN: {item.nisn}</p>
                          <p className="text-[10px] font-bold text-blue-600 mt-0.5">Kelas: {item.className}</p>
                          
                          <a 
                            href={`https://wa.me/6282259285085?text=Halo%20${encodeURIComponent(item.name)}%20(${item.className}),%20saya%20pengawas%2520LMS%2520SMKN%25203%2520Soppeng.%252520Terkait%252520keluhan%252520Anda%252520mengenai%252520${encodeURIComponent(item.subject)}...`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg text-[10px] flex items-center justify-center gap-1 transition-colors border border-emerald-200 inline-block"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> Hubungi Siswa
                          </a>
                        </div>

                        <div className="md:col-span-3 flex flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap gap-1.5 mb-2">
                              <span className="text-[11px] font-bold text-slate-800 bg-slate-200/70 px-2 py-0.5 rounded-sm">
                                {item.subject}
                              </span>
                              <span className="text-[11px] bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded-sm">
                                {item.category}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 font-normal leading-relaxed whitespace-pre-wrap">
                              {item.details}
                            </p>
                          </div>

                          <div className="flex justify-end mt-4 pt-2 border-t border-slate-100">
                            <button 
                              onClick={() => deleteComplaint(item.id)}
                              className="text-[11px] font-medium text-rose-600 hover:text-rose-800 flex items-center gap-1 py-1 px-2 hover:bg-rose-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Hapus Aduan Ini
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>
                  ))
                )}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
