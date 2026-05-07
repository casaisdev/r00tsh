"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BootSequence from "@/components/BootSequence";
import Editor from "@/components/Editor";
import { commands, runCommand } from "@/lib/commands";
import { getDirectoryEntries } from "@/lib/filesystem";
import {
  backspace,
  EditorState,
  insertNewline,
  insertText,
  moveCursor,
  openEditor,
  saveEditor,
} from "@/lib/editor";
import { autoSave, loadPersistedOsState } from "@/lib/osState";
import { topSnapshot } from "@/lib/processes";
import { getCwd, getPrompt, shell } from "@/lib/shell";

type LineType = "output" | "input" | "error";

interface Line {
  id: number;
  text: string;
  type: LineType;
}

let lineId = 0;
const mkLine = (text: string, type: LineType): Line => ({
  id: lineId++,
  text,
  type,
});

interface Completion {
  label: string;
  replacement: string;
}

const fileOnlyCommands = new Set(["cat", "less", "more", "head", "tail", "grep", "strings", "file", "nano", "rm", "cp", "mv", "chmod", "chown", "scp"]);
const dirOnlyCommands = new Set(["cd", "mkdir"]);

const currentWordBounds = (value: string): { start: number; word: string } => {
  const start = Math.max(value.lastIndexOf(" ") + 1, 0);
  return { start, word: value.slice(start) };
};

const pathCompletions = (word: string, mode: "file" | "dir" | "any"): Completion[] => {
  const fs = shell.getFileSystem();
  const slashIndex = word.lastIndexOf("/");
  const hasPathPrefix = slashIndex >= 0;
  const parentToken = hasPathPrefix ? word.slice(0, Math.max(slashIndex, 0)) || "/" : ".";
  const fragment = hasPathPrefix ? word.slice(slashIndex + 1) : word;
  const replacementBase = hasPathPrefix ? word.slice(0, slashIndex + 1) : "";
  const parent = shell.resolve(parentToken);

  return getDirectoryEntries(parent, true, fs)
    .filter((entry) => entry.name.startsWith(fragment))
    .filter((entry) => {
      if (mode === "dir") return entry.node.type === "directory";
      if (mode === "file") return entry.node.type === "file";
      return true;
    })
    .map((entry) => {
      const isDir = entry.node.type === "directory";
      const suffix = isDir ? "/" : " ";
      return {
        label: `${entry.name}${isDir ? "/" : ""}`,
        replacement: `${replacementBase}${entry.name}${suffix}`,
      };
    });
};

const completionsForInput = (value: string): Completion[] => {
  const { word } = currentWordBounds(value);
  const tokens = value.trimStart().split(/\s+/).filter(Boolean);
  const isBareCommand = tokens.length <= 1 && !value.endsWith(" ");

  if (isBareCommand) {
    return Object.keys(commands)
      .filter((name) => name.startsWith(word))
      .sort()
      .map((name) => ({ label: name, replacement: `${name} ` }));
  }

  const command = tokens[0] ?? "";
  if (dirOnlyCommands.has(command)) return pathCompletions(word, "dir");
  if (fileOnlyCommands.has(command)) return pathCompletions(word, "file");
  return pathCompletions(word, "any");
};

const replaceCurrentWord = (value: string, replacement: string): string => {
  const { start } = currentWordBounds(value);
  return `${value.slice(0, start)}${replacement}`;
};

export default function Terminal() {
  const [phase, setPhase] = useState<"boot" | "ready" | "exited">("boot");
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [inputCaret, setInputCaret] = useState(0);
  const [cwd, setCwd] = useState(getCwd());
  const [prompt, setPrompt] = useState(getPrompt());
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [glitching, setGlitching] = useState(true);
  const [topLines, setTopLines] = useState<string[] | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const caretFrameRef = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const flushTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const appendOutput = useCallback(
    (newLines: string[], type: LineType = "output") => {
      newLines.forEach((text, index) => {
        const timer = setTimeout(() => {
          setLines((previous) => [...previous, mkLine(text, type)]);
        }, index * 18);
        timers.current.push(timer);
      });
    },
    [],
  );

  const refreshShellView = useCallback(() => {
    setCwd(getCwd());
    setPrompt(getPrompt());
  }, []);

  const syncTerminalCaret = useCallback((caret: number) => {
    if (caretFrameRef.current !== null) {
      cancelAnimationFrame(caretFrameRef.current);
    }
    caretFrameRef.current = requestAnimationFrame(() => {
      caretFrameRef.current = null;
      if (phase !== "ready" || editor || topLines) return;
      const node = inputRef.current;
      if (!node) return;
      const nextCaret = Math.max(0, Math.min(caret, node.value.length));
      node.setSelectionRange(nextCaret, nextCaret);
    });
  }, [editor, phase, topLines]);

  const setTerminalInput = useCallback((value: string, caret: number) => {
    const nextCaret = Math.max(0, Math.min(caret, value.length));
    setInput(value);
    setInputCaret(nextCaret);
    syncTerminalCaret(nextCaret);
  }, [syncTerminalCaret]);

  const focusInput = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.type === "Range") return;
    inputRef.current?.focus({ preventScroll: true });
    syncTerminalCaret(inputCaret);
  }, [inputCaret, syncTerminalCaret]);

  const handleBootComplete = useCallback(() => {
    setPhase("ready");
    setGlitching(true);
    const timer = setTimeout(() => setGlitching(false), 850);
    timers.current.push(timer);
    refreshShellView();
    requestAnimationFrame(() =>
      inputRef.current?.focus({ preventScroll: true }),
    );
  }, [refreshShellView]);

  const handleCommand = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;

      flushTimers();
      const result = runCommand(trimmed);
      setHistoryIndex(null);

      if (result.clear) {
        setLines([]);
        setTopLines(null);
        setTerminalInput("", 0);
        refreshShellView();
        return;
      }

      const inputLine = result.inputLine;
      if (inputLine) {
        setLines((previous) => [...previous, mkLine(inputLine, "input")]);
      }

      if (result.editorPath) {
        const opened = openEditor(result.editorPath);
        if (opened.state) setEditor(opened.state);
        else appendOutput(opened.error ?? ["nano: unable to open file"], "error");
        refreshShellView();
        return;
      }

      if (result.top) {
        setTopLines(result.output);
        refreshShellView();
        return;
      }

      if (result.exit) setPhase("exited");
      appendOutput(result.output, result.outputType ?? "output");
      if (result.reboot) {
        setTopLines(null);
        setEditor(null);
        setTerminalInput("", 0);
        setLines([]);
        setPhase("boot");
      }
      refreshShellView();
    },
    [appendOutput, flushTimers, refreshShellView, setTerminalInput],
  );

  const handleAutocomplete = useCallback(() => {
    const matches = completionsForInput(input);
    if (!matches.length) return;

    if (matches.length === 1) {
      const nextValue = replaceCurrentWord(input, matches[0].replacement);
      setTerminalInput(nextValue, nextValue.length);
      return;
    }

    setLines((previous) => [
      ...previous,
      mkLine(matches.map((match) => match.label).join("  "), "output"),
    ]);
  }, [input, setTerminalInput]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (editor) {
        if (event.ctrlKey && event.key.toLowerCase() === "s") {
          event.preventDefault();
          setEditor((current) => {
            if (!current) return current;
            const saved = saveEditor(current);
            autoSave();
            return saved;
          });
          return;
        }
        if (event.ctrlKey && event.key.toLowerCase() === "x") {
          event.preventDefault();
          setEditor(null);
          refreshShellView();
          return;
        }
        if (event.key.startsWith("Arrow")) {
          event.preventDefault();
          setEditor((current) => (current ? moveCursor(current, event.key) : current));
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          setEditor((current) => (current ? insertNewline(current) : current));
          return;
        }
        if (event.key === "Backspace") {
          event.preventDefault();
          setEditor((current) => (current ? backspace(current) : current));
          return;
        }
        if (!event.ctrlKey && !event.metaKey && event.key.length === 1) {
          event.preventDefault();
          setEditor((current) => (current ? insertText(current, event.key) : current));
        }
        return;
      }

      if (topLines) {
        if ((event.ctrlKey && event.key.toLowerCase() === "c") || event.key.toLowerCase() === "q") {
          event.preventDefault();
          setTopLines(null);
          setLines((previous) => [...previous, mkLine("^C", "input")]);
        }
        return;
      }

      if (event.ctrlKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        setLines((previous) => [...previous, mkLine(`${prompt} ${input}^C`, "input")]);
        setTerminalInput("", 0);
        setHistoryIndex(null);
        return;
      }

      if (event.ctrlKey && event.key.toLowerCase() === "l") {
        event.preventDefault();
        flushTimers();
        setLines([]);
        return;
      }

      if (event.key === "Tab") {
        event.preventDefault();
        handleAutocomplete();
        return;
      }

      if (event.ctrlKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        setInputCaret(0);
        syncTerminalCaret(0);
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setInputCaret((current) => {
          const nextCaret = Math.max(0, current - 1);
          syncTerminalCaret(nextCaret);
          return nextCaret;
        });
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        setInputCaret((current) => {
          const nextCaret = Math.min(input.length, current + 1);
          syncTerminalCaret(nextCaret);
          return nextCaret;
        });
        return;
      }

      if (event.key === "Home") {
        event.preventDefault();
        setInputCaret(0);
        syncTerminalCaret(0);
        return;
      }

      if (event.key === "End") {
        event.preventDefault();
        setInputCaret(input.length);
        syncTerminalCaret(input.length);
        return;
      }

      if (event.key === "Enter") {
        const command = input;
        setTerminalInput("", 0);
        handleCommand(command);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        const history = shell.getHistory();
        if (!history.length) return;
        const next =
          historyIndex === null
            ? history.length - 1
            : Math.max(0, historyIndex - 1);
        setHistoryIndex(next);
        setTerminalInput(history[next] ?? "", (history[next] ?? "").length);
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        const history = shell.getHistory();
        if (!history.length || historyIndex === null) return;
        const next = historyIndex + 1;
        if (next >= history.length) {
          setHistoryIndex(null);
          setTerminalInput("", 0);
          return;
        }
        setHistoryIndex(next);
        setTerminalInput(history[next] ?? "", (history[next] ?? "").length);
        return;
      }
    },
    [editor, flushTimers, handleAutocomplete, handleCommand, historyIndex, input, prompt, refreshShellView, setTerminalInput, syncTerminalCaret, topLines],
  );

  useEffect(() => {
    requestAnimationFrame(() => {
      const restored = loadPersistedOsState();
      if (restored.length) setLines(restored.map((line) => mkLine(line, "output")));
      refreshShellView();
    });
  }, [refreshShellView]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "instant" });
  }, [lines, input, phase]);

  useEffect(() => {
    if (phase === "ready") inputRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (phase !== "ready" || editor || topLines) return;
    const node = inputRef.current;
    if (!node) return;
    const caret = Math.max(0, Math.min(inputCaret, input.length));
    if (node.selectionStart !== caret || node.selectionEnd !== caret) {
      node.setSelectionRange(caret, caret);
    }
  }, [editor, input, inputCaret, phase, topLines]);

  useEffect(() => {
    return () => {
      if (caretFrameRef.current !== null) cancelAnimationFrame(caretFrameRef.current);
    };
  }, []);

  useEffect(() => {
    if (!topLines) return;
    const interval = setInterval(() => setTopLines(topSnapshot()), 1000);
    return () => clearInterval(interval);
  }, [topLines]);

  useEffect(() => () => flushTimers(), [flushTimers]);

  return (
    <main
      className={
        glitching
          ? "terminal-screen terminal-screen-glitch relative h-screen w-screen overflow-hidden cursor-text select-text"
          : "terminal-screen relative h-screen w-screen overflow-hidden cursor-text select-text"
      }
      onClick={focusInput}
    >
      <div className="terminal-ambient pointer-events-none fixed inset-0" aria-hidden />
      <div className="terminal-scanlines pointer-events-none fixed inset-0" aria-hidden />
      <div className="terminal-bezel pointer-events-none fixed inset-[10px]" aria-hidden />

      {phase === "boot" ? (
        <BootSequence onComplete={handleBootComplete} />
      ) : (
        <section
          className="terminal-shell relative z-10 grid h-full w-full grid-rows-[auto_1fr]"
          aria-label="Interactive terminal"
        >
          <div className="terminal-toolbar mx-auto grid grid-cols-[auto_1fr_auto] items-center gap-3" aria-hidden>
            <div className="terminal-toolbar-group">
              <span className="terminal-led" />
              <span>tty0</span>
            </div>
            <div className="terminal-toolbar-readout">{prompt}</div>
            <div className="terminal-toolbar-group terminal-toolbar-group-right">
              <span>{editor ? "editor" : topLines ? "top" : "shell"}</span>
            </div>
          </div>

          <div className="terminal-scroll mx-auto h-full overflow-y-auto" role="log" aria-live="polite">
            {lines.map((line, index) => (
              <div
                key={`terminal-line-${line.id}-${index}`}
                className={`terminal-line ${line.type === "input" ? "terminal-bright" : line.type === "error" ? "terminal-error" : "terminal-glow"}`}
              >
                {line.text === "" ? "\u00a0" : line.text}
              </div>
            ))}

            {topLines ? (
              <div className="terminal-mode terminal-top mt-2" aria-label="top process view">
                <div className="terminal-mode-bar">
                  <span>process monitor</span>
                  <span>press q or ctrl+c to return</span>
                </div>
                {topLines.map((line, index) => (
                  <div className="terminal-line terminal-glow" key={`top-line-${index}-${line.slice(0, 8)}`}>
                    {line === "" ? "\u00a0" : line}
                  </div>
                ))}
              </div>
            ) : null}

            {editor ? <Editor state={editor} /> : null}

            {phase === "ready" && !topLines && !editor ? (
              <div className="terminal-prompt terminal-bright mt-2">
                <span className="terminal-prompt-label">{prompt}&nbsp;</span>
                <span className="terminal-input-echo">
                  {input.slice(0, inputCaret)}
                  <span className="terminal-cursor" />
                  {input.slice(inputCaret)}
                </span>
              </div>
            ) : null}

            {phase === "exited" ? (
              <div className="terminal-line terminal-dim">
                session closed at {cwd}
              </div>
            ) : null}

            <div ref={bottomRef} />
          </div>
        </section>
      )}

      {phase === "ready" ? (
        <input
          ref={inputRef}
          className="pointer-events-none absolute left-0 top-0 h-px w-px border-0 p-0 opacity-0"
          value={editor || topLines ? "" : input}
          onChange={(event) => {
            if (!editor && !topLines) {
              const nextValue = event.currentTarget.value;
              const nextCaret = event.currentTarget.selectionStart ?? nextValue.length;
              setTerminalInput(nextValue, nextCaret);
            }
          }}
          onSelect={(event) => {
            if (editor || topLines) return;
            const target = event.currentTarget;
            const nextCaret = target.selectionStart ?? 0;
            setInputCaret(nextCaret);
            syncTerminalCaret(nextCaret);
          }}
          onKeyDown={handleKeyDown}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="terminal input"
        />
      ) : null}
    </main>
  );
}
