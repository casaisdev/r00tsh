"use client";

import { EditorState } from "@/lib/editor";

interface EditorProps {
  state: EditorState;
}

export default function Editor({ state }: EditorProps) {
  return (
    <section className="terminal-editor mt-2 grid grid-rows-[auto_1fr_auto_auto]" aria-label="nano editor">
      <div className="terminal-mode-bar">
        <span>editor mode</span>
        <span>ctrl+s write / ctrl+x exit</span>
      </div>
      <div className="editor-title flex justify-between gap-4">
        <span>GNU nano 7.2</span>
        <span>
          {state.filename}
          {state.modified ? " [modified]" : ""}
        </span>
      </div>
      <div className="editor-body overflow-hidden">
        {state.lines.map((line, row) => {
          const cursorCol = row === state.cursorRow ? state.cursorCol : -1;
          const before = cursorCol >= 0 ? line.slice(0, cursorCol) : line;
          const cursor = cursorCol >= 0 ? (line[cursorCol] ?? " ") : "";
          const after = cursorCol >= 0 ? line.slice(cursorCol + 1) : "";

          return (
            <div
              className="editor-line grid grid-cols-[4ch_1fr] gap-2.5"
              key={`editor-line-${row}-${line.length}`}
            >
              <span className="editor-line-number text-right">
                {String(row + 1).padStart(3, " ")}
              </span>
              <span className="editor-line-text">
                {cursorCol >= 0 ? (
                  <>
                    {before}
                    <span className="editor-cursor">{cursor}</span>
                    {after}
                  </>
                ) : (
                  line || "\u00a0"
                )}
              </span>
            </div>
          );
        })}
      </div>
      <div className="editor-status flex justify-start gap-4">{state.message || " "}</div>
      <div className="editor-help flex justify-start gap-4">
        <span>^S Save</span>
        <span>^X Exit</span>
        <span>Arrows Move</span>
      </div>
    </section>
  );
}
