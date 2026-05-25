import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Plus, Trash2, Users, Upload } from "lucide-react";

interface RosterPanelProps {
  open: boolean;
  onClose: () => void;
  roster: string[];
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
  onImport: (names: string[]) => void;
}

export default function RosterPanel({ open, onClose, roster, onAdd, onRemove, onImport }: RosterPanelProps) {
  const [input, setInput] = useState("");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAdd = () => {
    if (!input.trim()) return;
    onAdd(input.trim());
    setInput("");
    inputRef.current?.focus();
  };

  const handleBulkImport = () => {
    const names = bulkText
      .split(/[\n,，、]+/)
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    onImport(names);
    setBulkText("");
    setBulkMode(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            className="fixed right-0 top-0 h-full w-full sm:w-[380px] bg-[#FDFBF7] z-50 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#f0eee6] bg-white">
              <div>
                <h2 className="text-lg font-bold text-[#1B2F5E] flex items-center gap-2">
                  <Users className="w-5 h-5" /> 학급 명단 관리
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">총 {roster.length}명 등록됨</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 border-b border-[#f0eee6] bg-white space-y-3">
              {!bulkMode ? (
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                    placeholder="학생 이름 입력 후 Enter"
                    data-testid="input-roster-name"
                    className="flex-1 px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] text-sm transition-all"
                  />
                  <button
                    onClick={handleAdd}
                    data-testid="button-roster-add"
                    className="px-4 py-2.5 bg-[#1B2F5E] text-white rounded-xl text-sm font-semibold hover:bg-[#162548] transition-colors flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> 추가
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={"이름을 줄 바꿈 또는 쉼표로 구분해 붙여넣기\n예:\n홍길동\n김철수\n이영희"}
                    className="w-full h-32 px-3 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B2F5E]/20 focus:border-[#1B2F5E] text-sm resize-none transition-all"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleBulkImport}
                      className="flex-1 py-2 bg-[#1B2F5E] text-white rounded-xl text-sm font-semibold hover:bg-[#162548] transition-colors"
                    >
                      일괄 등록
                    </button>
                    <button
                      onClick={() => { setBulkMode(false); setBulkText(""); }}
                      className="px-4 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-200 transition-colors"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
              {!bulkMode && (
                <button
                  onClick={() => setBulkMode(true)}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-dashed border-gray-300 text-gray-400 text-sm hover:border-[#1B2F5E]/40 hover:text-[#1B2F5E] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" /> 명단 일괄 붙여넣기
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {roster.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-gray-300 gap-2">
                  <Users className="w-8 h-8" />
                  <p className="text-sm">등록된 학생이 없습니다</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {roster.map((name) => (
                    <motion.div
                      key={name}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="flex items-center justify-between px-4 py-3 bg-white rounded-xl border border-[#f0eee6] group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#1B2F5E]/8 flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-[#1B2F5E]">{name.charAt(0)}</span>
                        </div>
                        <span className="text-sm font-medium text-gray-800">{name}</span>
                      </div>
                      <button
                        onClick={() => onRemove(name)}
                        className="p-1.5 rounded-full text-gray-300 hover:text-red-400 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
