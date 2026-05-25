import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, Copy, Check, ChevronDown, ChevronRight, Clock, User, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { type HistoryRecord } from "@/hooks/useHistory";

interface HistoryPanelProps {
  open: boolean;
  onClose: () => void;
  records: HistoryRecord[];
  onDelete: (id: string) => void;
  uniqueStudents: string[];
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

function areaShort(r: HistoryRecord) {
  if (r.area === "교과 세특" && r.subjectName) return `세특 · ${r.subjectName}`;
  if (r.area === "창의적 체험활동" && r.changcheArea) return `창체 · ${r.changcheArea}`;
  return r.area;
}

export default function HistoryPanel({ open, onClose, records, onDelete, uniqueStudents }: HistoryPanelProps) {
  const [expandedStudent, setExpandedStudent] = useState<string | null>(null);
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyRecord = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("복사되었습니다!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 h-full w-full sm:w-[420px] bg-[#FDFBF7] z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#f0eee6] bg-white">
              <div>
                <h2 className="text-lg font-bold text-[#1B2F5E]">작성 이력</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  총 {uniqueStudents.length}명 · {records.length}건
                </p>
              </div>
              <button
                onClick={onClose}
                data-testid="button-close-history"
                className="p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {uniqueStudents.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 gap-3">
                  <User className="w-10 h-10 opacity-30" />
                  <p className="text-sm">아직 작성 이력이 없습니다.<br />학생 정보를 입력하고 생성해보세요.</p>
                </div>
              )}

              {uniqueStudents.map((studentName) => {
                const studentRecords = records.filter((r) => r.studentName === studentName);
                const isExpanded = expandedStudent === studentName;

                return (
                  <div key={studentName} className="bg-white rounded-2xl border border-[#f0eee6] overflow-hidden">
                    {/* Student Header */}
                    <button
                      onClick={() => setExpandedStudent(isExpanded ? null : studentName)}
                      data-testid={`student-row-${studentName}`}
                      className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#1B2F5E]/10 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-[#1B2F5E]">
                            {studentName.charAt(0)}
                          </span>
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-gray-800 text-sm">{studentName}</p>
                          <p className="text-xs text-gray-400">{studentRecords.length}건 작성됨</p>
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      )}
                    </button>

                    {/* Student Records */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden border-t border-[#f0eee6]"
                        >
                          <div className="divide-y divide-[#f0eee6]">
                            {studentRecords.map((record) => {
                              const isRecordExpanded = expandedRecord === record.id;
                              return (
                                <div key={record.id} className="bg-[#FDFBF7]">
                                  <button
                                    onClick={() => setExpandedRecord(isRecordExpanded ? null : record.id)}
                                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                                  >
                                    <div className="flex items-start gap-2 flex-1 min-w-0">
                                      <BookOpen className="w-3.5 h-3.5 text-[#1B2F5E]/50 shrink-0 mt-0.5" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-gray-700 truncate">
                                          {areaShort(record)}
                                        </p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                          <span className="text-xs text-gray-400">{record.grade}</span>
                                          <span className="text-gray-200">·</span>
                                          <span className="text-xs text-gray-400 flex items-center gap-1">
                                            <Clock className="w-2.5 h-2.5" />
                                            {formatDate(record.createdAt)}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <ChevronDown
                                      className={`w-3.5 h-3.5 text-gray-400 shrink-0 ml-2 transition-transform ${isRecordExpanded ? "rotate-180" : ""}`}
                                    />
                                  </button>

                                  <AnimatePresence>
                                    {isRecordExpanded && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.15 }}
                                        className="overflow-hidden"
                                      >
                                        <div className="px-4 pb-4">
                                          <div className="bg-white rounded-xl border border-gray-100 p-3 text-xs text-gray-700 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                                            {record.generatedText}
                                          </div>
                                          <div className="flex gap-2 mt-2 justify-end">
                                            <button
                                              onClick={() => copyRecord(record.generatedText, record.id)}
                                              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1B2F5E]/5 hover:bg-[#1B2F5E]/10 text-[#1B2F5E] text-xs font-medium transition-colors"
                                            >
                                              {copiedId === record.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                              복사
                                            </button>
                                            <button
                                              onClick={() => onDelete(record.id)}
                                              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-400 text-xs font-medium transition-colors"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                              삭제
                                            </button>
                                          </div>
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
