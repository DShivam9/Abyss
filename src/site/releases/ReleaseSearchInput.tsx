"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

interface ReleaseSearchInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onClear: () => void;
}

export function ReleaseSearchInput({ value, onChange, onClear }: ReleaseSearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Press "/" anywhere outside an input to jump straight into search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (value) {
        onClear();
      } else {
        inputRef.current?.blur();
      }
    }
  };

  return (
    <div className="releases-search-container">
      <Search
        aria-hidden="true"
        className="releases-search-icon w-3.5 h-3.5 pointer-events-none"
        strokeWidth={1.75}
      />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={handleKeyDown}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search"
        aria-label="Search releases"
        className="releases-search-box"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onClear();
            inputRef.current?.focus();
          }}
          className="releases-search-clear"
          aria-label="Clear search"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      ) : (
        <kbd aria-hidden="true" className="releases-search-shortcut">
          {isFocused ? "Esc" : "/"}
        </kbd>
      )}
    </div>
  );
}
