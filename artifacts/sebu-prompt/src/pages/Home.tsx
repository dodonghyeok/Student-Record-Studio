import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Heart,
  Sparkles,
  Copy,
  Check,
  ChevronDown,
  ShieldCheck
} from "lucide-react";
import { SiOpenai, SiAnthropic, SiGoogle } from "react-icons/si";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

type Area = "교과 세특" | "행동특성 및 종합의견" | "창의적 체험활동";
type Grade = "중1" | "중2" | "중3" | "고1" | "고2" | "고3";
type Length = "150자" | "250자" | "500자" | "700자" | "직접 입력";
type ChangcheArea = "자율활동" | "동아리활동" | "진로활동";
type Style = "관찰자형" | "분석적" | "따뜻한 서사형";

const KEYWORD_CATEGORIES = ["학습태도", "사회성", "창의성", "가치관"] as const;
const KEYWORDS = {
  학습태도: ["자기주도적", "꼼꼼한", "논리적", "창의적", "탐구적", "끈기있는", "분석적", "메모하는 습관", "질문을 잘 하는", "집중력이 높은", "학구열이 강한"],
  사회성: ["배려심 있는", "협동심 강한", "리더십 있는", "경청하는", "갈등을 잘 해결하는", "긍정적인", "공감능력 높은", "의사소통이 원활한", "친화력 있는"],
  창의성: ["발상이 독특한", "새로운 시도를 즐기는", "문제해결력 있는", "융합적 사고", "도전적인", "예술적 감각", "유연한 사고", "통찰력 있는", "호기심 많은"],
  가치관: ["정의감 있는", "봉사정신", "환경에 관심있는", "글로벌 시민의식", "공동체 의식", "성실한", "책임감 강한", "정직한", "도덕성이 높은"],
};

export default function Home() {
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
  
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  const resultRef = useRef<HTMLDivElement>(null);

  const handleKeywordToggle = (keyword: string) => {
    setSelectedKeywords((prev) =>
      prev.includes(keyword)
        ? prev.filter((k) => k !== keyword)
        : [...prev, keyword]
    );
  };

  const handleGenerate = () => {
    if (!selectedArea || !selectedGrade || !targetLength) {
      toast.error("필수 항목을 모두 선택해주세요.");
      return;
    }

    if (selectedArea === "교과 세특" && !subjectName) {
      toast.error("과목명을 입력해주세요.");
      return;
    }

    if (selectedArea === "창의적 체험활동" && !changcheArea) {
      toast.error("창체 세부영역을 선택해주세요.");
      return;
    }

    if (!studentCase.trim()) {
      toast.error("학생 사례 및 특이사항을 입력해주세요.");
      return;
    }

    const lenStr = targetLength === "직접 입력" ? customLength : targetLength;

    let areaStr = selectedArea;
    if (selectedArea === "교과 세특") areaStr = `${subjectName} 과목 세특`;
    if (selectedArea === "창의적 체험활동") areaStr = `창체 ${changcheArea}`;

    const promptParts = [];
    promptParts.push(`당신은 대한민국 중고등학교 교사입니다.`);
    promptParts.push(`다음 정보를 바탕으로 ${selectedGrade} 학생의 [${areaStr}] 항목을 작성해주세요.`);
    promptParts.push(`\n[목표 글자 수]\n- 약 ${lenStr} 내외`);
    
    let styleDesc = "객관적이고 담담한 관찰자 시점으로 기록해주세요.";
    if (writingStyle === "분석적") styleDesc = "사실에 기반하여 학생의 역량을 분석적으로 서술해주세요.";
    if (writingStyle === "따뜻한 서사형") styleDesc = "학생의 성장과 변화가 잘 드러나도록 따뜻한 이야기 형식으로 서술해주세요.";
    promptParts.push(`\n[문체 및 형식]\n- ${styleDesc}`);
    if (firstPerson) promptParts.push("- 교사 1인칭 관찰 시점('~하는 모습을 보임', '~라고 판단됨' 등)으로 서술해주세요.");
    
    if (selectedKeywords.length > 0) {
      promptParts.push(`\n[핵심 키워드]\n- ${selectedKeywords.join(", ")}`);
    }

    if (careerGoal) {
      promptParts.push(`\n[진로 희망]\n- ${careerGoal}`);
      if (includeCareer) {
        promptParts.push("- 진로와 연계하여 학생의 활동과 관심사를 자연스럽게 풀어주세요.");
      }
    }

    promptParts.push(`\n[학생 주요 사례 및 특이사항]\n${studentCase}`);

    if (includeStats) {
      promptParts.push(`\n[추가 요청]\n- 활동 빈도나 횟수, 성취도 등 구체적인 수치나 명확한 사례를 포함하여 신뢰성을 높여주세요.`);
    }

    promptParts.push(`\n※ 반드시 다음 사항을 지켜주세요: 대회 수상 실적, 소논문, 자격증, 외부 기관명, 특정 단체명, 봉사 시간 등 2026년 학교생활기록부 기재요령에서 금지된 항목은 절대 포함하지 마세요.`);
    promptParts.push(`\n출력은 한국어로 바로 작성된 결과물만 제시해주세요.`);

    setGeneratedPrompt(promptParts.join("\n"));
    
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setIsCopied(true);
    toast.success("프롬프트가 클립보드에 복사되었습니다!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-[#1A1A1A] font-sans pb-32">
      {/* Header */}
      <header className="pt-20 pb-12 px-6 max-w-4xl mx-auto text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-[#1B2F5E] tracking-tight mb-4">
          세특 도우미
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground font-medium mb-2">
          AI 프롬프트 생성기 for 교사
        </p>
        <p className="text-sm md:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
          선생님의 깊은 고민을 덜어드립니다. 학생의 이야기를 넣고, 가장 적합한 프롬프트를 만들어 AI에게 요청해보세요.
        </p>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        
        {/* Step 1: Area Selection */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-[var(--shadow-soft)] border border-[#f0eee6]">
          <h2 className="text-xl font-bold text-[#1B2F5E] mb-6 flex items-center gap-2">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1B2F5E]/10 text-[#1B2F5E] text-sm">1</span>
            작성 영역 선택
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { id: "교과 세특", icon: BookOpen, label: "교과 세특 및 특기사항" },
              { id: "행동특성 및 종합의견", icon: Heart, label: "행동특성 및 종합의견" },
              { id: "창의적 체험활동", icon: Sparkles, label: "창의적 체험활동" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedArea(item.id as Area)}
                className={`relative flex flex-col items-center justify-center p-6 rounded-2xl transition-all duration-300 border-2 ${
                  selectedArea === item.id
                    ? "border-[#1B2F5E] bg-[#1B2F5E]/5 shadow-md scale-[1.02]"
                    : "border-transparent bg-gray-50 hover:bg-gray-100 hover:scale-[1.01]"
                }`}
              >
                <item.icon className={`w-10 h-10 mb-3 ${selectedArea === item.id ? "text-[#1B2F5E]" : "text-gray-400"}`} />
                <span className={`text-sm font-semibold text-center ${selectedArea === item.id ? "text-[#1B2F5E]" : "text-gray-600"}`}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Step 2: Basic Info */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 sm:p-8 shadow-[var(--shadow-soft)] border border-[#f0eee6]"
            >
              <h2 className="text-xl font-bold text-[#1B2F5E] mb-6 flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1B2F5E]/10 text-[#1B2F5E] text-sm">2</span>
                기본 정보 입력
              </h2>
              
              <div className="space-y-8">
                {/* Grade */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">학년 선택</label>
                  <div className="flex flex-wrap gap-2">
                    {["중1", "중2", "중3", "고1", "고2", "고3"].map((grade) => (
                      <button
                        key={grade}
                        onClick={() => setSelectedGrade(grade as Grade)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                          selectedGrade === grade
                            ? "bg-[#1B2F5E] text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {grade}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subject / Changche Area (Conditional) */}
                {selectedArea === "교과 세특" && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">교과목명</label>
                    <input
                      type="text"
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                      placeholder="예: 수학, 영어, 과학..."
                      className="w-full sm:w-1/2 px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] transition-all"
                    />
                  </div>
                )}

                {selectedArea === "창의적 체험활동" && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">창체 세부영역</label>
                    <div className="flex flex-wrap gap-2">
                      {["자율활동", "동아리활동", "진로활동"].map((area) => (
                        <button
                          key={area}
                          onClick={() => setChangcheArea(area as ChangcheArea)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                            changcheArea === area
                              ? "bg-[#1B2F5E] text-white"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                          }`}
                        >
                          {area}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Target Length */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">목표 글자 수</label>
                  <div className="flex flex-wrap gap-2 items-center">
                    {["150자", "250자", "500자", "700자", "직접 입력"].map((len) => (
                      <button
                        key={len}
                        onClick={() => setTargetLength(len as Length)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                          targetLength === len
                            ? "bg-[#1B2F5E] text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {len}
                      </button>
                    ))}
                    {targetLength === "직접 입력" && (
                      <input
                        type="text"
                        value={customLength}
                        onChange={(e) => setCustomLength(e.target.value)}
                        placeholder="예: 300자"
                        className="w-32 px-4 py-2 rounded-full bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] text-sm"
                      />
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
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-3xl p-6 sm:p-8 shadow-[var(--shadow-soft)] border border-[#f0eee6]"
            >
              <h2 className="text-xl font-bold text-[#1B2F5E] mb-6 flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1B2F5E]/10 text-[#1B2F5E] text-sm">3</span>
                학생 정보 입력
              </h2>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">학생 사례 및 특이사항 (핵심 활동 위주)</label>
                  <textarea
                    value={studentCase}
                    onChange={(e) => setStudentCase(e.target.value)}
                    placeholder="예: 수업 중 다른 학생이 틀렸을 때 조용히 도와주는 모습을 자주 보임. 진로는 의사를 희망하며 생명과학에 특히 관심이 많음..."
                    className="w-full h-32 px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] resize-none transition-all"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    진로 희망 <span className="text-gray-400 font-normal ml-1">(선택)</span>
                  </label>
                  <input
                    type="text"
                    value={careerGoal}
                    onChange={(e) => setCareerGoal(e.target.value)}
                    placeholder="예: 의사, 소프트웨어 엔지니어, 미정..."
                    className="w-full sm:w-1/2 px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] transition-all"
                  />
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 4: Keywords */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-3xl p-6 sm:p-8 shadow-[var(--shadow-soft)] border border-[#f0eee6]"
            >
              <h2 className="text-xl font-bold text-[#1B2F5E] mb-6 flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1B2F5E]/10 text-[#1B2F5E] text-sm">4</span>
                핵심 키워드 선택 <span className="text-sm font-normal text-gray-400 ml-2">복수 선택 가능</span>
              </h2>

              <div className="mb-6 overflow-x-auto pb-2 -mx-2 px-2 hide-scrollbar">
                <div className="flex space-x-2 border-b border-gray-100 min-w-max">
                  {KEYWORD_CATEGORIES.map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveKeywordTab(tab)}
                      className={`px-4 py-3 text-sm font-semibold transition-colors relative ${
                        activeKeywordTab === tab ? "text-[#1B2F5E]" : "text-gray-400 hover:text-gray-600"
                      }`}
                    >
                      {tab}
                      {activeKeywordTab === tab && (
                        <motion.div
                          layoutId="activeTab"
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1B2F5E]"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {KEYWORDS[activeKeywordTab].map((kw) => {
                  const isSelected = selectedKeywords.includes(kw);
                  return (
                    <button
                      key={kw}
                      onClick={() => handleKeywordToggle(kw)}
                      className={`px-4 py-2.5 rounded-full text-sm font-medium transition-all ${
                        isSelected
                          ? "bg-[#1B2F5E] text-white shadow-md scale-[1.02]"
                          : "bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 hover:border-gray-300"
                      }`}
                    >
                      {kw}
                    </button>
                  );
                })}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 5: Output Settings */}
        <AnimatePresence>
          {selectedArea && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-3xl p-6 sm:p-8 shadow-[var(--shadow-soft)] border border-[#f0eee6]"
            >
              <h2 className="text-xl font-bold text-[#1B2F5E] mb-6 flex items-center gap-2">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[#1B2F5E]/10 text-[#1B2F5E] text-sm">5</span>
                출력 설정
              </h2>

              <div className="space-y-8">
                {/* Writing Style */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">문체 선택</label>
                  <div className="inline-flex bg-gray-100 rounded-full p-1 w-full sm:w-auto">
                    {(["관찰자형", "분석적", "따뜻한 서사형"] as Style[]).map((style) => (
                      <button
                        key={style}
                        onClick={() => setWritingStyle(style)}
                        className={`flex-1 sm:flex-none px-6 py-2 rounded-full text-sm font-medium transition-all ${
                          writingStyle === style
                            ? "bg-white text-[#1B2F5E] shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggles */}
                <div className="space-y-4 pt-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-3">추가 옵션</label>
                  
                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex flex-col">
                      <Label htmlFor="stats" className="font-semibold text-gray-800 text-base">구체적 수치/사례 포함</Label>
                      <span className="text-xs text-gray-500 mt-1">설득력을 높이는 정량적 표현을 추가합니다</span>
                    </div>
                    <Switch id="stats" checked={includeStats} onCheckedChange={setIncludeStats} />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex flex-col">
                      <Label htmlFor="career" className="font-semibold text-gray-800 text-base">진로 연계 강조</Label>
                      <span className="text-xs text-gray-500 mt-1">입력된 진로 희망과 자연스럽게 연결합니다</span>
                    </div>
                    <Switch id="career" checked={includeCareer} onCheckedChange={setIncludeCareer} />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 border border-gray-100">
                    <div className="flex flex-col">
                      <Label htmlFor="firstperson" className="font-semibold text-gray-800 text-base">교사 1인칭 관찰 시점</Label>
                      <span className="text-xs text-gray-500 mt-1">"~하는 모습을 보임", "~라고 판단됨" 등의 형식</span>
                    </div>
                    <Switch id="firstperson" checked={firstPerson} onCheckedChange={setFirstPerson} />
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Generate Button */}
        <AnimatePresence>
          {selectedArea && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-col items-center pt-6"
            >
              <button
                onClick={handleGenerate}
                className="group relative w-full sm:w-auto px-8 sm:px-12 py-5 bg-[#1B2F5E] text-white rounded-full text-lg font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                <span className="relative flex items-center justify-center gap-2">
                  <span className="text-xl">✦</span> AI 프롬프트 생성하기
                </span>
              </button>
              
              <div className="mt-6 flex items-center justify-center gap-2 bg-[#2D5A4C]/10 text-[#2D5A4C] px-4 py-2 rounded-full text-sm font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>2026 기재요령 안전망 적용 중</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result Area */}
        <AnimatePresence>
          {generatedPrompt && (
            <motion.section
              ref={resultRef}
              initial={{ opacity: 0, height: 0, y: 50 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              className="mt-12"
            >
              <div className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#f0eee6]">
                <div className="bg-[#1B2F5E] px-6 py-4 flex items-center justify-between">
                  <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    <span className="text-xl text-yellow-300">✦</span> 완성된 프롬프트
                  </h3>
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm font-medium transition-colors"
                  >
                    {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {isCopied ? "복사완료" : "복사하기"}
                  </button>
                </div>
                
                <div className="p-6 sm:p-8 bg-[#fdfdfc]">
                  <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 relative group">
                    <pre className="whitespace-pre-wrap font-sans text-gray-800 leading-relaxed text-sm sm:text-base">
                      {generatedPrompt}
                    </pre>
                  </div>
                  
                  <div className="mt-6 bg-[#2D5A4C]/5 border border-[#2D5A4C]/20 rounded-xl p-4 flex gap-3 items-start">
                    <ShieldCheck className="w-5 h-5 text-[#2D5A4C] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-[#2D5A4C] mb-1">2026 기재요령 안전망</h4>
                      <p className="text-xs text-[#2D5A4C]/80 leading-relaxed">
                        대회수상, 소논문, 자격증, 기관명 등 금지 항목이 생성 내용에 포함되지 않도록 강력한 제한 규칙이 프롬프트에 포함되어 있습니다.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-5 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-gray-600">AI 서비스로 바로가기</span>
                  <div className="flex gap-2">
                    <a
                      href="https://chat.openai.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full text-sm font-medium hover:bg-gray-50 hover:border-gray-300 transition-all text-gray-700"
                    >
                      <SiOpenai className="w-4 h-4" />
                      ChatGPT
                    </a>
                    <a
                      href="https://claude.ai/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full text-sm font-medium hover:bg-gray-50 hover:border-gray-300 transition-all text-gray-700"
                    >
                      <SiAnthropic className="w-4 h-4" />
                      Claude
                    </a>
                    <a
                      href="https://gemini.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-full text-sm font-medium hover:bg-gray-50 hover:border-gray-300 transition-all text-gray-700"
                    >
                      <SiGoogle className="w-4 h-4" />
                      Gemini
                    </a>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

      </main>
    </div>
  );
}
