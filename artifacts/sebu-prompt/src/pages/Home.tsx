import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Heart,
  Sparkles,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  RefreshCw,
  History,
  User,
  CheckCircle2,
  Users,
  Pencil,
  RotateCcw,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useHistory } from "@/hooks/useHistory";
import { useRoster } from "@/hooks/useRoster";
import HistoryPanel from "@/components/HistoryPanel";
import RosterPanel from "@/components/RosterPanel";

type Area = "교과 세특" | "행동특성 및 종합의견" | "창의적 체험활동";
type Grade = "중1" | "중2" | "중3" | "고1" | "고2" | "고3";
type Length = "150자" | "250자" | "500자" | "700자" | "직접 입력";
type ChangcheArea = "자율활동" | "동아리활동" | "진로활동";
type Style = "관찰자형" | "분석적" | "따뜻한 서사형";

const LENGTH_MAP: Record<string, number> = {
  "150자": 150, "250자": 250, "500자": 500, "700자": 700,
};

const KEYWORD_CATEGORIES = ["학습태도", "사회성", "창의성", "가치관"] as const;
const KEYWORDS: Record<(typeof KEYWORD_CATEGORIES)[number], string[]> = {
  학습태도: ["자기주도적", "꼼꼼한", "논리적", "창의적", "탐구적", "끈기있는", "분석적", "메모하는 습관", "질문을 잘 하는", "집중력이 높은", "학구열이 강한"],
  사회성: ["배려심 있는", "협동심 강한", "리더십 있는", "경청하는", "갈등을 잘 해결하는", "긍정적인", "공감능력 높은", "의사소통이 원활한", "친화력 있는"],
  창의성: ["발상이 독특한", "새로운 시도를 즐기는", "문제해결력 있는", "융합적 사고", "도전적인", "예술적 감각", "유연한 사고", "통찰력 있는", "호기심 많은"],
  가치관: ["정의감 있는", "봉사정신", "환경에 관심있는", "글로벌 시민의식", "공동체 의식", "성실한", "책임감 강한", "정직한", "도덕성이 높은"],
};

const STYLE_DESCRIPTIONS: Record<Style, string> = {
  "관찰자형": "담담하고 객관적으로 학생의 행동을 기록합니다.",
  "분석적": "사실에 기반하여 학생의 역량과 성취를 분석적으로 서술합니다.",
  "따뜻한 서사형": "학생의 성장과 변화가 드러나도록 이야기 형식으로 서술합니다.",
};

function StepBadge({ n, done }: { n: number; done: boolean }) {
  return done ? (
    <CheckCircle2 className="w-8 h-8 text-[#2D5A4C] shrink-0" />
  ) : (
    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1B2F5E]/10 text-[#1B2F5E] text-sm font-bold shrink-0">
      {n}
    </span>
  );
}

function CharProgress({ charCount, targetLength, customLength }: { charCount: number; targetLength: Length | null; customLength: string }) {
  const target = targetLength === "직접 입력"
    ? parseInt(customLength) || 0
    : targetLength ? LENGTH_MAP[targetLength] ?? 0 : 0;

  if (!target) return null;
  const pct = Math.min((charCount / target) * 100, 100);
  const over = charCount > target * 1.1;
  const good = charCount >= target * 0.9 && charCount <= target * 1.1;

  return (
    <div className="mt-3 space-y-1.5 px-1">
      <div className="flex justify-between text-xs">
        <span className={`font-semibold ${over ? "text-red-500" : good ? "text-[#2D5A4C]" : "text-[#1B2F5E]"}`}>
          공백 제외 {charCount}자
        </span>
        <span className="text-gray-400">목표 {target}자</span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full transition-colors ${over ? "bg-red-400" : good ? "bg-[#2D5A4C]" : "bg-[#1B2F5E]/60"}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
      <p className={`text-xs ${over ? "text-red-400" : good ? "text-[#2D5A4C] font-medium" : "text-gray-400"}`}>
        {over ? `목표보다 ${charCount - target}자 초과 — 내용을 다듬어보세요` : good ? "목표 글자 수 달성!" : `목표까지 ${target - charCount}자 남음`}
      </p>
    </div>
  );
}

export default function Home() {
  const { records, saveRecord, deleteRecord, uniqueStudents } = useHistory();
  const { roster, addStudent, removeStudent, importStudents } = useRoster();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<Grade | null>(null);
  const [targetLength, setTargetLength] = useState<Length | null>(null);
  const [customLength, setCustomLength] = useState("");
  const [subjectName, setSubjectName] = useState("");
  const [changcheArea, setChangcheArea] = useState<ChangcheArea | null>(null);
  const [studentCase, setStudentCase] = useState("");
  const [careerGoal, setCareerGoal] = useState("");
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [activeKeywordTab, setActiveKeywordTab] = useState<(typeof KEYWORD_CATEGORIES)[number]>("학습태도");
  const [writingStyle, setWritingStyle] = useState<Style>("관찰자형");
  const [includeStats, setIncludeStats] = useState(false);
  const [includeCareer, setIncludeCareer] = useState(false);
  const [firstPerson, setFirstPerson] = useState(false);

  const [generatedText, setGeneratedText] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [prevInfoSuggestion, setPrevInfoSuggestion] = useState<{ grade: string; careerGoal: string } | null>(null);

  const resultRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // When student name changes and matches someone with history, offer to load their info
  useEffect(() => {
    const trimmed = studentName.trim();
    if (!trimmed) { setPrevInfoSuggestion(null); return; }
    const prevRecords = records.filter((r) => r.studentName === trimmed);
    if (prevRecords.length === 0) { setPrevInfoSuggestion(null); return; }
    const latest = prevRecords[0];
    const hasNew = latest.grade !== selectedGrade || latest.generatedText.includes(careerGoal || "NONE");
    if (hasNew && !selectedGrade) {
      setPrevInfoSuggestion({ grade: latest.grade, careerGoal: records.find(r => r.studentName === trimmed && r.careerGoal)?.careerGoal ?? "" });
    }
  }, [studentName, records]);

  const loadPrevInfo = () => {
    if (!prevInfoSuggestion) return;
    if (prevInfoSuggestion.grade) setSelectedGrade(prevInfoSuggestion.grade as Grade);
    if (prevInfoSuggestion.careerGoal) setCareerGoal(prevInfoSuggestion.careerGoal);
    setPrevInfoSuggestion(null);
    toast.success("이전 정보를 불러왔습니다.");
  };

  const studentPrevCount = studentName.trim()
    ? records.filter((r) => r.studentName === studentName.trim()).length
    : 0;

  const handleKeywordToggle = useCallback((keyword: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(keyword) ? prev.filter((k) => k !== keyword) : [...prev, keyword]
    );
  }, []);

  const handleGenerate = async () => {
    if (!studentName.trim()) { toast.error("학생 이름을 입력해주세요."); return; }
    if (!selectedArea || !selectedGrade || !targetLength) { toast.error("영역, 학년, 목표 글자 수를 선택해주세요."); return; }
    if (selectedArea === "교과 세특" && !subjectName.trim()) { toast.error("교과목명을 입력해주세요."); return; }
    if (selectedArea === "창의적 체험활동" && !changcheArea) { toast.error("창체 세부영역을 선택해주세요."); return; }
    if (!studentCase.trim()) { toast.error("학생 관찰 내용을 입력해주세요."); return; }

    // Register student to roster automatically
    addStudent(studentName.trim());

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGeneratedText("");
    setIsEditing(false);
    setIsStreaming(true);

    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 200);

    const lenStr = targetLength === "직접 입력" ? customLength : targetLength;

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          area: selectedArea, grade: selectedGrade, targetLength: lenStr,
          subjectName, changcheArea, studentCase, careerGoal,
          keywords: selectedKeywords, writingStyle, includeStats, includeCareer, firstPerson,
        }),
      });

      if (!res.ok || !res.body) throw new Error("서버 오류");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const parsed = JSON.parse(line.slice(6));
            if (parsed.content) {
              fullText += parsed.content;
              setGeneratedText((prev) => prev + parsed.content);
            }
            if (parsed.done) {
              setIsStreaming(false);
              if (fullText.trim()) {
                saveRecord({
                  studentName: studentName.trim(),
                  area: selectedArea!,
                  grade: selectedGrade!,
                  targetLength: lenStr,
                  subjectName,
                  changcheArea: changcheArea ?? undefined,
                  writingStyle,
                  generatedText: fullText.trim(),
                });
              }
            }
            if (parsed.error) { toast.error(parsed.error); setIsStreaming(false); }
          } catch { /* skip */ }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        toast.error("생성 중 오류가 발생했습니다. 다시 시도해주세요.");
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const handleRegenerate = () => { setGeneratedText(""); setIsEditing(false); handleGenerate(); };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedText);
    setIsCopied(true);
    toast.success("복사되었습니다!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const charCount = generatedText.replace(/\s/g, "").length;

  const step1Done = !!selectedArea;
  const step2Done = !!selectedGrade && !!targetLength &&
    (selectedArea !== "교과 세특" || !!subjectName) &&
    (selectedArea !== "창의적 체험활동" || !!changcheArea);
  const step3Done = !!studentCase.trim();

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#1A1A1A] font-sans pb-32">
      {/* Panels */}
      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} records={records} onDelete={deleteRecord} uniqueStudents={uniqueStudents} />
      <RosterPanel open={rosterOpen} onClose={() => setRosterOpen(false)} roster={roster} onAdd={addStudent} onRemove={removeStudent} onImport={importStudents} />

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#FDFBF7]/90 backdrop-blur-sm border-b border-[#f0eee6]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <span className="font-bold text-[#1B2F5E] text-lg tracking-tight whitespace-nowrap">세특 도우미</span>
          <div className="flex items-center gap-2">
            <button
              data-testid="button-open-roster"
              onClick={() => setRosterOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#f0eee6] text-sm font-medium text-gray-600 hover:border-[#1B2F5E]/30 hover:text-[#1B2F5E] transition-all"
              style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">학급 명단</span>
              {roster.length > 0 && (
                <span className="bg-[#1B2F5E]/10 text-[#1B2F5E] text-xs font-bold px-1.5 py-0.5 rounded-full">{roster.length}</span>
              )}
            </button>
            <button
              data-testid="button-open-history"
              onClick={() => setHistoryOpen(true)}
              className="relative flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#f0eee6] text-sm font-medium text-gray-600 hover:border-[#1B2F5E]/30 hover:text-[#1B2F5E] transition-all"
              style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">작성 이력</span>
              {records.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#1B2F5E] text-white text-[10px] font-bold flex items-center justify-center">
                  {records.length > 99 ? "99+" : records.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className="pt-10 pb-8 px-6 max-w-3xl mx-auto text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-[#1B2F5E] tracking-tight mb-2">
          AI 생활기록부 작성 도우미
        </h1>
        <p className="text-sm text-[#1A1A1A]/45 max-w-lg mx-auto leading-relaxed">
          관찰한 내용을 입력하면 AI가 2026 기재요령에 맞춰 생활기록부 문장을 직접 작성해드립니다.
        </p>
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 space-y-5">

        {/* Student Name */}
        <section className="bg-white rounded-3xl p-6 sm:p-7 border border-[#f0eee6]" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
          <h2 className="text-base font-bold text-[#1B2F5E] mb-4 flex items-center gap-2">
            <User className="w-5 h-5 text-[#1B2F5E]/50" />
            학생 이름
          </h2>
          <div className="flex flex-col gap-3">
            <div className="flex gap-2 items-center">
              <div className="relative flex-1 max-w-xs">
                <input
                  type="text"
                  list="roster-datalist"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="이름 입력 또는 명단에서 선택"
                  data-testid="input-student-name"
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] transition-all text-sm font-medium"
                />
                <datalist id="roster-datalist">
                  {roster.map((name) => <option key={name} value={name} />)}
                </datalist>
              </div>
              {studentPrevCount > 0 && (
                <button
                  onClick={() => setHistoryOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-2.5 bg-[#1B2F5E]/5 hover:bg-[#1B2F5E]/10 text-[#1B2F5E] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <History className="w-3.5 h-3.5" />
                  이전 {studentPrevCount}건 보기
                </button>
              )}
            </div>

            {/* Previous info suggestion */}
            <AnimatePresence>
              {prevInfoSuggestion && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center justify-between bg-[#1B2F5E]/5 border border-[#1B2F5E]/15 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-2 text-sm text-[#1B2F5E]">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>
                        이전 기록 발견 — <strong>{prevInfoSuggestion.grade}</strong>
                        {prevInfoSuggestion.careerGoal && `, 진로: ${prevInfoSuggestion.careerGoal}`}
                      </span>
                    </div>
                    <div className="flex gap-2 ml-3">
                      <button
                        onClick={loadPrevInfo}
                        className="px-3 py-1.5 bg-[#1B2F5E] text-white rounded-lg text-xs font-semibold hover:bg-[#162548] transition-colors whitespace-nowrap"
                      >
                        불러오기
                      </button>
                      <button
                        onClick={() => setPrevInfoSuggestion(null)}
                        className="px-3 py-1.5 text-gray-400 hover:text-gray-600 text-xs transition-colors"
                      >
                        무시
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Step 1: Area Selection */}
        <section className="bg-white rounded-3xl p-6 sm:p-7 border border-[#f0eee6]" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
          <h2 className="text-base font-bold text-[#1B2F5E] mb-5 flex items-center gap-2">
            <StepBadge n={1} done={step1Done} />
            작성 영역 선택
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: "교과 세특", icon: BookOpen, label: "교과 세특 및 특기사항", desc: "수업 중 관찰한 역량·태도" },
              { id: "행동특성 및 종합의견", icon: Heart, label: "행동특성 및 종합의견", desc: "인성·사회성·생활 전반" },
              { id: "창의적 체험활동", icon: Sparkles, label: "창의적 체험활동", desc: "자율·동아리·진로 활동" },
            ].map((item) => (
              <button
                key={item.id}
                data-testid={`area-card-${item.id}`}
                onClick={() => setSelectedArea(item.id as Area)}
                className={`flex flex-col items-center justify-center p-5 rounded-2xl transition-all duration-200 border-2 text-center ${
                  selectedArea === item.id
                    ? "border-[#1B2F5E] bg-[#1B2F5E]/5 shadow-sm scale-[1.02]"
                    : "border-transparent bg-gray-50 hover:bg-gray-100 hover:scale-[1.01]"
                }`}
              >
                <item.icon className={`w-8 h-8 mb-2 ${selectedArea === item.id ? "text-[#1B2F5E]" : "text-gray-400"}`} />
                <span className={`text-sm font-bold leading-snug ${selectedArea === item.id ? "text-[#1B2F5E]" : "text-gray-700"}`}>{item.label}</span>
                <span className={`text-xs mt-1 leading-snug ${selectedArea === item.id ? "text-[#1B2F5E]/55" : "text-gray-400"}`}>{item.desc}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Step 2: Basic Info */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-[#f0eee6]" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
              <h2 className="text-base font-bold text-[#1B2F5E] mb-5 flex items-center gap-2">
                <StepBadge n={2} done={step2Done} />기본 정보 입력
              </h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">학년 선택</label>
                  <div className="flex flex-wrap gap-2">
                    {(["중1","중2","중3","고1","고2","고3"] as Grade[]).map((grade) => (
                      <button key={grade} data-testid={`grade-chip-${grade}`} onClick={() => setSelectedGrade(grade)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedGrade === grade ? "bg-[#1B2F5E] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                        {grade}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedArea === "교과 세특" && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2.5">교과목명</label>
                    <input type="text" value={subjectName} onChange={(e) => setSubjectName(e.target.value)}
                      placeholder="예: 수학, 영어, 과학, 국어..." data-testid="input-subject"
                      className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] text-sm transition-all" />
                  </div>
                )}

                {selectedArea === "창의적 체험활동" && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2.5">창체 세부영역</label>
                    <div className="flex flex-wrap gap-2">
                      {(["자율활동","동아리활동","진로활동"] as ChangcheArea[]).map((area) => (
                        <button key={area} data-testid={`changche-chip-${area}`} onClick={() => setChangcheArea(area)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${changcheArea === area ? "bg-[#1B2F5E] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                          {area}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">목표 글자 수</label>
                  <div className="flex flex-wrap gap-2 items-center">
                    {(["150자","250자","500자","700자","직접 입력"] as Length[]).map((len) => (
                      <button key={len} data-testid={`length-chip-${len}`} onClick={() => setTargetLength(len)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${targetLength === len ? "bg-[#1B2F5E] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                        {len}
                      </button>
                    ))}
                    {targetLength === "직접 입력" && (
                      <input type="text" value={customLength} onChange={(e) => setCustomLength(e.target.value)}
                        placeholder="예: 300자" data-testid="input-custom-length"
                        className="w-28 px-4 py-2 rounded-full bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] text-sm" />
                    )}
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 3: Student Info */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-[#f0eee6]" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
              <h2 className="text-base font-bold text-[#1B2F5E] mb-5 flex items-center gap-2">
                <StepBadge n={3} done={step3Done} />학생 관찰 내용
              </h2>
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-semibold text-gray-700">주요 사례 및 특이사항</label>
                    <span className="text-xs text-gray-400">{studentCase.length}자</span>
                  </div>
                  <textarea value={studentCase} onChange={(e) => setStudentCase(e.target.value)}
                    data-testid="textarea-student-case"
                    placeholder="예: 수학 수업 중 오답 발생 시 그냥 넘기지 않고 반드시 원인을 파악하려는 습관이 있음. 모둠 토의 시 조용하지만 핵심을 짚는 발언을 자주 함. 의사 희망, 생명과학에 관심 많음..."
                    className="w-full h-36 px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] resize-none text-sm leading-relaxed transition-all" />
                  <p className="mt-1.5 text-xs text-gray-400 flex items-start gap-1">
                    <Info className="w-3 h-3 shrink-0 mt-0.5" />
                    입력한 내용만 바탕으로 작성됩니다. 구체적일수록 더 좋은 결과를 얻을 수 있습니다.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    진로 희망 <span className="text-gray-400 font-normal text-xs ml-1">선택</span>
                  </label>
                  <input type="text" value={careerGoal} onChange={(e) => setCareerGoal(e.target.value)}
                    placeholder="예: 의사, 소프트웨어 엔지니어, 미정..." data-testid="input-career"
                    className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] text-sm transition-all" />
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 4: Keywords */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-[#f0eee6]" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-bold text-[#1B2F5E] flex items-center gap-2">
                  <StepBadge n={4} done={selectedKeywords.length > 0} />
                  핵심 키워드 <span className="text-sm font-normal text-gray-400">복수 선택</span>
                </h2>
                {selectedKeywords.length > 0 && (
                  <button onClick={() => setSelectedKeywords([])} className="text-xs text-gray-400 hover:text-red-400 transition-colors">
                    전체 해제
                  </button>
                )}
              </div>

              <div className="mb-4 -mx-2 px-2 overflow-x-auto">
                <div className="flex space-x-1 border-b border-gray-100 min-w-max">
                  {KEYWORD_CATEGORIES.map((tab) => (
                    <button key={tab} data-testid={`keyword-tab-${tab}`} onClick={() => setActiveKeywordTab(tab)}
                      className={`px-4 py-2.5 text-sm font-semibold transition-colors relative ${activeKeywordTab === tab ? "text-[#1B2F5E]" : "text-gray-400 hover:text-gray-600"}`}>
                      {tab}
                      {activeKeywordTab === tab && (
                        <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1B2F5E] rounded-full" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {KEYWORDS[activeKeywordTab].map((kw) => {
                  const isSelected = selectedKeywords.includes(kw);
                  return (
                    <button key={kw} data-testid={`keyword-tag-${kw}`} onClick={() => handleKeywordToggle(kw)}
                      className={`px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                        isSelected ? "bg-[#1B2F5E] text-white shadow-sm scale-[1.03]" : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100"
                      }`}>
                      {kw}
                    </button>
                  );
                })}
              </div>

              {selectedKeywords.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5 pt-4 border-t border-gray-100">
                  {selectedKeywords.map((kw) => (
                    <span key={kw} className="inline-flex items-center gap-1 px-3 py-1 bg-[#1B2F5E]/8 text-[#1B2F5E] text-xs rounded-full font-medium">
                      {kw}
                      <button onClick={() => handleKeywordToggle(kw)} className="opacity-60 hover:opacity-100">×</button>
                    </span>
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 5: Output Settings */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-[#f0eee6]" style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.06)" }}>
              <h2 className="text-base font-bold text-[#1B2F5E] mb-5 flex items-center gap-2">
                <StepBadge n={5} done={false} />출력 설정
              </h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">문체 선택</label>
                  <div className="inline-flex bg-gray-100 rounded-full p-1 w-full sm:w-auto">
                    {(["관찰자형","분석적","따뜻한 서사형"] as Style[]).map((style) => (
                      <button key={style} data-testid={`style-option-${style}`} onClick={() => setWritingStyle(style)}
                        className={`flex-1 sm:flex-none px-5 py-2 rounded-full text-sm font-medium transition-all ${writingStyle === style ? "bg-white text-[#1B2F5E] shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                        {style}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-gray-400">{STYLE_DESCRIPTIONS[writingStyle]}</p>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-sm font-semibold text-gray-700">추가 옵션</label>
                  {[
                    { id: "stats", checked: includeStats, onChange: setIncludeStats, label: "구체적 수치/사례 포함", desc: "입력에 수치가 있을 때만 반영됩니다" },
                    { id: "career", checked: includeCareer, onChange: setIncludeCareer, label: "진로 연계 강조", desc: "입력된 진로 희망과 연결하여 의미를 부각합니다" },
                    { id: "firstperson", checked: firstPerson, onChange: setFirstPerson, label: "교사 1인칭 관찰 시점", desc: '"~하는 모습을 보임", "~라고 판단됨" 등의 형식' },
                  ].map((opt) => (
                    <div key={opt.id} className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 border border-gray-100">
                      <div>
                        <Label htmlFor={opt.id} className="font-semibold text-gray-800 text-sm cursor-pointer">{opt.label}</Label>
                        <p className="text-xs text-gray-400 mt-0.5">{opt.desc}</p>
                      </div>
                      <Switch id={opt.id} checked={opt.checked} onCheckedChange={opt.onChange} data-testid={`toggle-${opt.id}`} />
                    </div>
                  ))}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Generate Button */}
        <AnimatePresence>
          {selectedArea && (
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
              className="flex flex-col items-center pt-2 pb-1">
              <button data-testid="button-generate" onClick={handleGenerate} disabled={isStreaming}
                className="group relative w-full sm:w-auto px-12 sm:px-20 py-5 bg-[#1B2F5E] text-white rounded-full text-lg font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden disabled:opacity-70 disabled:cursor-not-allowed disabled:translate-y-0">
                <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                <span className="relative flex items-center justify-center gap-3">
                  {isStreaming
                    ? <><Loader2 className="w-5 h-5 animate-spin" />AI가 작성 중입니다...</>
                    : <><span className="text-yellow-300 text-xl">✦</span>생활기록부 AI 작성하기</>}
                </span>
              </button>
              <div className="mt-4 flex flex-col sm:flex-row items-center gap-2">
                <div className="flex items-center gap-1.5 bg-[#2D5A4C]/10 text-[#2D5A4C] px-4 py-2 rounded-full text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" /><span>2026 기재요령 안전망</span>
                </div>
                <div className="flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200 px-4 py-2 rounded-full text-xs font-semibold">
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  <span>입력한 사실만 작성 — 내용 창작 금지</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result Area */}
        <AnimatePresence>
          {(generatedText || isStreaming) && (
            <motion.section ref={resultRef} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
              <div className="bg-white rounded-3xl overflow-hidden border border-[#f0eee6]" style={{ boxShadow: "0 4px 32px rgba(27,47,94,0.11)" }}>

                {/* Header */}
                <div className="bg-[#1B2F5E] px-5 py-4 flex items-center justify-between">
                  <h3 className="text-white font-bold text-base flex items-center gap-2">
                    <span className="text-yellow-300">✦</span>
                    {studentName ? `${studentName} · ` : ""}{isStreaming ? "작성 중..." : "완성된 생활기록부"}
                  </h3>
                  {!isStreaming && generatedText && (
                    <div className="flex gap-2">
                      <button data-testid="button-edit-toggle" onClick={() => setIsEditing((v) => !v)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${isEditing ? "bg-white text-[#1B2F5E]" : "bg-white/10 hover:bg-white/20 text-white"}`}>
                        {isEditing ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                        {isEditing ? "완료" : "편집"}
                      </button>
                      <button data-testid="button-regenerate" onClick={handleRegenerate}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-medium transition-colors">
                        <RefreshCw className="w-3.5 h-3.5" />재생성
                      </button>
                      <button data-testid="button-copy" onClick={copyToClipboard}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-full text-sm font-medium transition-colors">
                        {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {isCopied ? "복사완료" : "복사"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-6 sm:p-7">
                  <div className="bg-[#FDFBF7] border border-gray-100 rounded-2xl overflow-hidden min-h-[100px]">
                    {isStreaming && !generatedText && (
                      <div className="flex items-center gap-3 p-6 text-[#1B2F5E]/40">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-sm">문장을 생성하고 있습니다...</span>
                      </div>
                    )}
                    {isEditing ? (
                      <textarea
                        value={generatedText}
                        onChange={(e) => setGeneratedText(e.target.value)}
                        data-testid="textarea-result-edit"
                        className="w-full min-h-[160px] p-6 bg-transparent text-gray-800 leading-[1.95] text-sm sm:text-base resize-none focus:outline-none font-sans"
                        autoFocus
                      />
                    ) : (
                      <p className="whitespace-pre-wrap p-6 text-gray-800 leading-[1.95] text-sm sm:text-base">
                        {generatedText}
                        {isStreaming && <span className="inline-block w-0.5 h-4 bg-[#1B2F5E] ml-0.5 animate-pulse align-middle" />}
                      </p>
                    )}
                  </div>

                  {/* Character count progress bar */}
                  {generatedText && (
                    <CharProgress charCount={charCount} targetLength={targetLength} customLength={customLength} />
                  )}

                  {!isStreaming && generatedText && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="mt-4 flex items-start gap-2.5 bg-[#2D5A4C]/5 border border-[#2D5A4C]/15 rounded-xl p-4">
                      <ShieldCheck className="w-4 h-4 text-[#2D5A4C] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-[#2D5A4C]/80 leading-relaxed">
                          <strong className="font-bold">2026 기재요령 안전망 적용 —</strong> 대회수상, 소논문, 자격증, 외부 기관명 등 금지 항목이 포함되지 않도록 설정되었습니다. 작성 내용은 교사가 최종 검토 후 사용해주세요.
                        </p>
                        {isEditing && (
                          <p className="text-xs text-amber-600 mt-1.5 font-medium">
                            편집 모드: 내용을 수정한 후 복사하기를 눌러주세요.
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

      </main>
    </div>
  );
}
