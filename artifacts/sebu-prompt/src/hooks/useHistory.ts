import { useState, useEffect } from "react";

export interface HistoryRecord {
  id: string;
  studentName: string;
  area: string;
  grade: string;
  targetLength: string;
  subjectName?: string;
  changcheArea?: string;
  writingStyle: string;
  generatedText: string;
  createdAt: string;
}

const STORAGE_KEY = "sebu-history";

export function useHistory() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setRecords(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  const saveRecord = (record: Omit<HistoryRecord, "id" | "createdAt">) => {
    const newRecord: HistoryRecord = {
      ...record,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...records];
    setRecords(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newRecord;
  };

  const deleteRecord = (id: string) => {
    const updated = records.filter((r) => r.id !== id);
    setRecords(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const getStudentRecords = (studentName: string) =>
    records.filter((r) => r.studentName === studentName);

  const uniqueStudents = Array.from(new Set(records.map((r) => r.studentName)));

  return { records, saveRecord, deleteRecord, getStudentRecords, uniqueStudents };
}
