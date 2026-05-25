import { useState, useEffect } from "react";

const STORAGE_KEY = "sebu-roster";

export function useRoster() {
  const [roster, setRoster] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setRoster(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  const addStudent = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || roster.includes(trimmed)) return;
    const updated = [...roster, trimmed].sort((a, b) => a.localeCompare(b, "ko"));
    setRoster(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const removeStudent = (name: string) => {
    const updated = roster.filter((s) => s !== name);
    setRoster(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const importStudents = (names: string[]) => {
    const merged = Array.from(new Set([...roster, ...names.map((n) => n.trim()).filter(Boolean)])).sort((a, b) =>
      a.localeCompare(b, "ko")
    );
    setRoster(merged);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  };

  return { roster, addStudent, removeStudent, importStudents };
}
