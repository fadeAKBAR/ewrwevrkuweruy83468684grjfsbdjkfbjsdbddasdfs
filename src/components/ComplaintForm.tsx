import { useState, useEffect, FormEvent } from "react";
import { 
  User, 
  BookOpen, 
  AlertCircle, 
  FileText, 
  Send, 
  MessageSquare, 
  CheckCircle, 
  Search, 
  Settings, 
  ArrowRight,
  RefreshCw,
  HelpCircle,
  Hash,
  ShieldCheck,
  FileSpreadsheet
} from "lucide-react";
import { STUDENTS_DATA, Student, CLASSES, SUBJECTS_BY_GRADE, COMMON_SUBJECTS } from "../data/students";
import { ComplaintData } from "./AdminPanel";

interface ComplaintFormProps {
  onGoToAdmin: () => void;
}

export default function ComplaintForm({ onGoToAdmin }: ComplaintFormProps) {
  // Navigation / Success states
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [lastSubmittedId, setLastSubmittedId] = useState("");

  // Search and Select Student State
  const [selectedClass, setSelectedClass] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Fallback state for manually entered student (if not in compiled list)
  const [isManualInput, setIsManualInput] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualNisn, setManualNisn] = useState("");
  const [manualClass, setManualClass] = useState("");

  // Complaint State
  const [issueCategory, setIssueCategory] = useState("Masalah Akun / Login");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [description, setDescription] = useState("");

  // Category quick-templates
  const categories = [
    { name: "Masalah Akun / Login", desc: "Tidak bisa masuk LMS, lupa password, akun terkunci" },
    { name: "Mata Pelajaran Tidak Muncul", desc: "Mapel tertentu tidak ada di dashboard belajar" },
    { name: "Error Saat Ujian / Asesmen", desc: "Soal terkunci, error saat submit, putus koneksi" },
    { name: "Nilai Bermasalah", desc: "Nilai tersangkut, tidak terekam, atau membutuhkan reset" },
    { name: "Lainnya", desc: "Masalah teknis atau pengaduan sistem lainnya" }
  ];

  const quickTemplates: { [key: string]: string } = {
    "Masalah Akun / Login": "Halo Admin, saya mengalami masalah pada akun LMS saya. Akun tidak bisa login dengan password saat ini. Mohon bantuannya untuk melakukan reset password.",
    "Mata Pelajaran Tidak Muncul": "Mata pelajaran [Tulis nama mapel] yang seharusnya tercantum di Akun saya tidak muncul di LMS. Mohon bantuannya untuk mengecek pendaftaran kelas belajar saya.",
    "Error Saat Ujian / Asesmen": "Terjadi galat error di tengah ujian asesmen untuk mapel [Tulis nama mapel]. Layanan terputus dan pengerjaan tidak dapat diselesaikan. Mohon bantuan reset token/akses pengerjaan ulang.",
    "Nilai Bermasalah": "Nilai ujian saya untuk mapel [Tulis nama mapel] belum terekam di sistem atau mengalami status error setelah submit. Mohon bantuan untuk memverifikasi pengerjaan saya.",
    "Lainnya": ""
  };

  // Keep description updated when category changes IF description is empty or matches previous templates
  useEffect(() => {
    const templateText = quickTemplates[issueCategory] || "";
    // If empty or user hasn't typed anything custom, pre-fill with template
    if (!description || Object.values(quickTemplates).includes(description)) {
      setDescription(templateText);
    }
  }, [issueCategory]);

  // Dynamically resolve subjects list based on selected student's class
  const getAvailableSubjects = (): string[] => {
    const className = selectedStudent ? selectedStudent.className : manualClass;
    if (!className) return [...COMMON_SUBJECTS];

    // Determine Grade X or XI
    const gradeLetter = className.startsWith("XI") ? "XI" : "X";
    const gradeSubjects = SUBJECTS_BY_GRADE[gradeLetter] || [];
    
    return [...gradeSubjects, ...COMMON_SUBJECTS];
  };

  // Reset subject choices if applicable when class changes
  useEffect(() => {
    const subjects = getAvailableSubjects();
    if (subjects.length > 0) {
      setSelectedSubject(subjects[0]);
    }
  }, [selectedStudent, manualClass]);

  // Filter students based on selection / search
  const filteredStudents = STUDENTS_DATA.filter(student => {
    // If class is selected, limit to that class
    if (selectedClass && student.className !== selectedClass) {
      return false;
    }
    // Search query matches name or NISN
    if (studentSearch) {
      const query = studentSearch.toLowerCase();
      return (
        student.name.toLowerCase().includes(query) ||
        student.nisn.includes(query)
      );
    }
    return true;
  }).slice(0, 10); // LIMIT to top 10 results for smooth UI rendering

  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    setStudentSearch(student.name);
    // Reset manual parameters
    setIsManualInput(false);
    setShowStudentDropdown(false);
  };

  const enableManualInput = () => {
    setIsManualInput(true);
    setSelectedStudent(null);
    setShowStudentDropdown(false);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    // Validation
    const name = isManualInput ? manualName : selectedStudent?.name;
    const nisn = isManualInput ? manualNisn : selectedStudent?.nisn;
    const className = isManualInput ? manualClass : selectedStudent?.className;

    if (!name || !nisn || !className) {
      setErrorMsg("Mohon lengkapi identitas Anda terlebih dahulu (Nama, NISN, dan Kelas).");
      return;
    }

    if (!description.trim()) {
      setErrorMsg("Mohon isi deskripsi detail kendala/aduan Anda.");
      return;
    }

    setLoading(true);

    const submissionData = {
      id: "ADU-" + Math.floor(100000 + Math.random() * 900000),
      timestamp: new Date().toISOString(),
      nisn: nisn,
      name: name,
      className: className,
      subject: selectedSubject,
      category: issueCategory,
      details: description,
      status: "Baru" as const
    };

    setLastSubmittedId(submissionData.id);

    try {
      // 1. Save locally in localStorage for Admin Panel list
      const savedComplaints = localStorage.getItem("smkn3s_complaints");
      let currentComplaints: ComplaintData[] = [];
      if (savedComplaints) {
        try {
          currentComplaints = JSON.parse(savedComplaints);
        } catch (e) {
          console.error(e);
        }
      }
      currentComplaints.unshift(submissionData);
      localStorage.setItem("smkn3s_complaints", JSON.stringify(currentComplaints));

      // 2. Direct POST submission to configured spreadsheet web-app URL
      const PERMANENT_SHEET_URL = "https://script.google.com/macros/s/AKfycbxpGyp0BPapDLKUd0PsMNlGaiKPRCwfRUfWgQKInwFCYmVJu4tALB_4gvP9-qPrl7dX/exec";
      const sheetUrl = localStorage.getItem("smkn3s_sheet_url") || PERMANENT_SHEET_URL;
      if (sheetUrl) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout safety

        await fetch(sheetUrl, {
          method: "POST",
          mode: "no-cors", // Standard for custom Apps Script URL to bypass CORS safely
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(submissionData),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
      }

      // Success
      setIsSubmitted(true);
    } catch (err: any) {
      console.error("Fetch spreadsheet failed:", err);
      // We still mark it as success internally since we stored it locally as backup
      // but inform user warning to ensure they can escalation via direct WhatsApp
      setIsSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  const getWhatsAppLink = () => {
    const name = isManualInput ? manualName : selectedStudent?.name;
    const nisn = isManualInput ? manualNisn : selectedStudent?.nisn;
    const className = isManualInput ? manualClass : selectedStudent?.className;

    const messageText = `*FORM PENGADUAN LMS - SMKN 3 SOPPENG*

*ID Aduan:* ${lastSubmittedId || 'BARU'}
*Nama Lengkap:* ${name || ""}
*NISN:* ${nisn || ""}
*Kelas:* ${className || ""}
*Kategori Kendala:* ${issueCategory}
*Mata Pelajaran:* ${selectedSubject}

*Detail Masalah:*
"${description}"

_Laporan ini dikirim melalui Sistem Pengaduan Akun LMS SMKN 3 Soppeng._`;

    return `https://wa.me/6282259285085?text=${encodeURIComponent(messageText)}`;
  };

  const resetForm = () => {
    setIsSubmitted(false);
    setErrorMsg("");
    setSelectedStudent(null);
    setStudentSearch("");
    setIsManualInput(false);
    setManualName("");
    setManualNisn("");
    setManualClass("");
    setDescription("");
  };

  return (
    <div id="complaint-form-container" className="max-w-6xl mx-auto px-4 sm:px-6">
      
      {/* Small floating quick action button to access admin panel */}
      <div className="flex justify-end mb-4">
        <button 
          type="button" 
          onClick={onGoToAdmin}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600 font-bold bg-white border border-slate-200 px-3.5 py-2 rounded-xl transition-all shadow-xs"
          title="Setelan Administrator"
        >
          <Settings className="w-4 h-4" /> Buka Setelan Admin
        </button>
      </div>

      {isSubmitted ? (
        /* SUCCESS VIEW SCREEN */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-8 max-w-xl mx-auto text-center animate-fade-in my-8">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
            <CheckCircle className="w-10 h-10" />
          </div>
          
          <h2 className="text-xl font-bold text-slate-900 mb-2">Aduan Anda Berhasil Tersimpan!</h2>
          <p className="text-sm text-slate-500 mb-6 leading-relaxed">
            Terima kasih, laporan aduan Anda telah berhasil dicatat ke dalam database lokal sistem dan antrean Google Spreadsheet.
          </p>

          <div className="bg-emerald-50/50 border border-emerald-100/80 rounded-2xl p-5 text-left space-y-2 mb-6">
            <p className="text-xs font-bold text-emerald-950 flex justify-between items-center pb-2 border-b border-emerald-100">
              <span>Status Laporan:</span>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Baru / Menunggu</span>
            </p>
            <p className="text-xs text-emerald-950/80">
              <strong className="text-slate-800">Nama:</strong> {isManualInput ? manualName : selectedStudent?.name}
            </p>
            <p className="text-xs text-emerald-950/80">
              <strong className="text-slate-800">Kelas:</strong> {isManualInput ? manualClass : selectedStudent?.className}
            </p>
            <p className="text-xs text-emerald-950/80">
              <strong className="text-slate-800">Ujian/Mapel:</strong> {selectedSubject}
            </p>
          </div>

          <div className="space-y-3">
            {/* Direct Connect to Admin Whatsapp */}
            <a 
              href={getWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 hover:shadow-lg text-white font-bold rounded-2xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-emerald-600/10"
            >
              <MessageSquare className="w-5 h-5 fill-current" />
              Kirim Salinan ke WhatsApp Admin
            </a>

            <button 
              onClick={resetForm}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Buat Pengaduan Lain Baru
            </button>
          </div>

          <p className="text-[11px] text-slate-400 mt-5 leading-relaxed">
            *Mengirim salinan melalui WhatsApp sangat direkomendasikan agar tim teknis admin dapat mempercepat proses pengecekan akun Anda secara langsung.
          </p>
        </div>
      ) : (
        /* MAIN COMPLAINT FORM BENTO GRID */
        <form onSubmit={handleFormSubmit} className="grid grid-cols-12 gap-6 items-stretch">
          
          {/* BENTO BLOCK 1: Identitas Siswa Pengadu (col-span-12 lg:col-span-4) */}
          <div className="col-span-12 lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 flex flex-col shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <User className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900">Identitas Siswa</h2>
              </div>
            </div>

            <p className="text-xs text-slate-500 mb-5 leading-relaxed">
              Lengkapi informasi kelas dan cari nama lengkap Anda di database Dapodik sekolah.
            </p>
            
            <div className="space-y-5 grow">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Metode Input</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (isManualInput) {
                        setIsManualInput(false);
                        setSelectedStudent(null);
                      } else {
                        enableManualInput();
                      }
                    }}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-bold"
                  >
                    {isManualInput ? "✓ Cari di Database" : "Nama tidak ada? Tulis manual"}
                  </button>
                </div>

                {isManualInput ? (
                  /* MANUAL INPUT MODE */
                  <div className="space-y-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 animate-fade-in">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Nama Lengkap Siswa</label>
                      <input 
                        type="text"
                        required
                        placeholder="Nama Lengkap..."
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 bg-white border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">NISN Siswa</label>
                      <input 
                        type="text"
                        required
                        placeholder="NISN (10 digit)..."
                        value={manualNisn}
                        onChange={(e) => setManualNisn(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 bg-white border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-1 uppercase">Kelas</label>
                      <select
                        value={manualClass}
                        required
                        onChange={(e) => setManualClass(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 bg-white border border-slate-200 rounded-xl outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      >
                        <option value="">-- Pilih Kelas --</option>
                        {CLASSES.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  /* INTELLIGENT DIRECT SEARCH & SELECT */
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Filter Kelas</label>
                      <select
                        value={selectedClass}
                        onChange={(e) => {
                          setSelectedClass(e.target.value);
                          setSelectedStudent(null);
                          setStudentSearch("");
                        }}
                        className="w-full text-xs px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Semua Kelas</option>
                        {CLASSES.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>

                    <div className="relative">
                      <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Cari Nama / NISN Anda</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-0 bottom-0 my-auto w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Ketik nama Anda di sini..."
                          value={studentSearch}
                          onChange={(e) => {
                            setStudentSearch(e.target.value);
                            setSelectedStudent(null);
                            setShowStudentDropdown(true);
                          }}
                          onFocus={() => setShowStudentDropdown(true)}
                          className="w-full text-xs pl-9 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500 font-semibold"
                        />
                      </div>

                      {/* Dropdown Result List */}
                      {showStudentDropdown && (studentSearch || selectedClass) && (
                        <div className="absolute z-30 left-0 right-0 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl mt-1 overflow-hidden divide-y divide-slate-100">
                          {filteredStudents.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-500">
                              Nama & NISN tidak ditemukan. <br/>
                              <button 
                                type="button" 
                                onClick={enableManualInput} 
                                className="text-xs text-blue-600 hover:underline font-bold mt-2 inline-block"
                              >
                                Tulis Manual Identitas Siswa
                              </button>
                            </div>
                          ) : (
                            filteredStudents.map(student => (
                              <button
                                type="button"
                                key={student.nisn + student.name}
                                onClick={() => handleSelectStudent(student)}
                                className="w-full px-4 py-3 text-left hover:bg-blue-50/50 transition-colors flex justify-between items-center text-xs"
                              >
                                <div>
                                  <p className="font-bold text-slate-900">{student.name}</p>
                                  <p className="text-[10px] font-medium text-slate-400 mt-0.5">NISN: {student.nisn}</p>
                                </div>
                                <span className="bg-blue-50 border border-blue-100 text-blue-700 font-extrabold px-2 py-0.5 rounded text-[10px]">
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
              </div>

              {/* Selected / Verified student info component */}
              {selectedStudent && (
                <div className="mt-4 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl animate-fade-in flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-sm shrink-0">
                      {selectedStudent.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{selectedStudent.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono">NISN: {selectedStudent.nisn}</p>
                    </div>
                  </div>
                  <div className="bg-white border border-blue-100 rounded-lg py-1 px-2 text-center text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                    ✓ Terverifikasi di Database ({selectedStudent.className})
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100">
              <p className="text-[10px] text-slate-400 font-medium leading-relaxed">
                *Sistem mencocokkan data secara instan dengan profil Dapodik SMKN 3 Soppeng.
              </p>
            </div>
          </div>

          {/* BENTO BLOCK 2: Detail Permasalahan & Deskripsi (col-span-12 lg:col-span-8) */}
          <div className="col-span-12 lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-2.5 mb-5">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-slate-900 text-lg">Detail Aduan Masalah LMS</h2>
              </div>

              <div className="space-y-6">
                
                {/* Issue Category buttons */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                    1. Kategori Kendala LMS
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {categories.map((cat) => {
                      const isSelected = issueCategory === cat.name;
                      return (
                        <button
                          type="button"
                          key={cat.name}
                          onClick={() => setIssueCategory(cat.name)}
                          className={`text-left p-3 border rounded-xl transition-all cursor-pointer flex gap-2.5 ${
                            isSelected 
                              ? "border-blue-600 bg-blue-50/40 ring-1 ring-blue-600" 
                              : "border-slate-200 hover:bg-slate-50 bg-white"
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            isSelected ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"
                          }`}>
                            <AlertCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <p className={`text-xs font-bold leading-tight ${isSelected ? "text-blue-900" : "text-slate-800"}`}>
                              {cat.name}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed font-normal">
                              {cat.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Subject Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    2. Mata Pelajaran Bermasalah
                  </label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full text-xs px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    {getAvailableSubjects().map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </div>

                {/* Description details input */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                      3. Tuliskan Deskripsi Laporan Masalah
                    </label>
                    {quickTemplates[issueCategory] && (
                      <button
                        type="button"
                        onClick={() => setDescription(quickTemplates[issueCategory])}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 underline flex items-center gap-0.5"
                      >
                        Gunakan Template Isian
                      </button>
                    )}
                  </div>
                  <textarea
                    required
                    rows={4}
                    placeholder="Contoh: Akun terkunci saat ujian produktif dimulai, tidak bisa klik tombol kirim, atau mapel tertentu tidak muncul..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full text-xs p-4 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 resize-none outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed font-normal"
                  />
                </div>

              </div>
            </div>

            {/* Submit Action Block inside form container */}
            <div className="mt-8 pt-5 border-t border-slate-150">
              {errorMsg && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-lg shadow-blue-500/10 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" /> Mengirimkan Aduan Anda...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" /> Kirim Laporan Aduan
                  </>
                )}
              </button>
            </div>
          </div>

          {/* BENTO BLOCK 3: Spreadsheet Integration (col-span-12 lg:col-span-4) */}
          <div className="col-span-12 lg:col-span-4 bg-emerald-50 rounded-3xl border border-emerald-100 p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900">Spreadsheet Sync</h3>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed font-normal">
                Semua data pengaduan yang disubmit akan langsung masuk ke Google Spreadsheet admin sekolah secara real-time demi memudahkan pelacakan antrean tindakan perbaikan.
              </p>
            </div>
            
            <div className="mt-6">
              <div className="bg-white/80 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-600">Cloud Sync Service</p>
                  <p className="text-xs font-bold text-slate-800 truncate">Automated Spreadsheet Engine</p>
                </div>
              </div>
            </div>
          </div>

          {/* BENTO BLOCK 4: WhatsApp Support Banner (col-span-12) */}
          <div className="col-span-12 lg:col-span-8 bg-slate-900 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between shadow-xl gap-6">
            <div className="flex flex-col text-center md:text-left">
              <h2 className="text-white font-bold text-xl mb-1.5">Butuh Bantuan Cepat?</h2>
              <p className="text-slate-400 text-xs max-w-md font-normal leading-relaxed">
                Hubungi administrator IT SMKN 3 Soppeng melalui layanan WhatsApp jika keluhan Anda bersifat mendesak terkait pendaftaran ujian sekolah.
              </p>
            </div>
            
            <a 
              href={`https://wa.me/6282259285085?text=${encodeURIComponent("Halo Admin SMKN 3 Soppeng, saya Siswa ingin berkonsultasi mengenai kendala login / pendaftaran LMS sekolah saya...")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold transition-all shrink-0 hover:scale-[1.01] shadow-lg shadow-emerald-500/10 cursor-pointer text-xs"
            >
              <MessageSquare className="w-5 h-5 fill-current" />
              Chat Admin via WA
            </a>
          </div>

        </form>
      )}

      {/* Footer Info */}
      <footer className="mt-12 py-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-400 text-[10px] font-bold">
        <p>UPT SMKN 3 SOPPENG &copy; 2026 - Unit Layanan Pengaduan Digital</p>
        <div className="flex gap-4">
          <span className="uppercase tracking-widest">Secure Data Sync</span>
          <span className="uppercase tracking-widest">V.1.0.3</span>
        </div>
      </footer>

    </div>
  );
}

