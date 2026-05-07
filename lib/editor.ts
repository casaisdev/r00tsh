import { getNode, readFile, writeFile } from "./filesystem";
import { shell } from "./shell";

export interface EditorState {
  path: string;
  filename: string;
  lines: string[];
  cursorRow: number;
  cursorCol: number;
  modified: boolean;
  message: string;
}

export const openEditor = (
  target: string,
): { state?: EditorState; error?: string[] } => {
  const path = shell.resolve(target || "");
  const node = getNode(path, shell.getFileSystem());
  if (node?.type === "directory")
    return { error: [`nano: ${target}: Is a directory`] };

  return {
    state: {
      path,
      filename: target || path,
      lines: readFile(path, shell.getFileSystem()) ?? [""],
      cursorRow: 0,
      cursorCol: 0,
      modified: false,
      message: node ? "File opened" : "New file",
    },
  };
};

export const moveCursor = (state: EditorState, key: string): EditorState => {
  const next = { ...state };
  if (key === "ArrowUp") next.cursorRow = Math.max(0, next.cursorRow - 1);
  if (key === "ArrowDown")
    next.cursorRow = Math.min(next.lines.length - 1, next.cursorRow + 1);
  if (key === "ArrowLeft") {
    if (next.cursorCol > 0) next.cursorCol -= 1;
    else if (next.cursorRow > 0) {
      next.cursorRow -= 1;
      next.cursorCol = next.lines[next.cursorRow]?.length ?? 0;
    }
  }
  if (key === "ArrowRight") {
    const length = next.lines[next.cursorRow]?.length ?? 0;
    if (next.cursorCol < length) next.cursorCol += 1;
    else if (next.cursorRow < next.lines.length - 1) {
      next.cursorRow += 1;
      next.cursorCol = 0;
    }
  }
  next.cursorCol = Math.min(
    next.cursorCol,
    next.lines[next.cursorRow]?.length ?? 0,
  );
  return next;
};

export const insertText = (state: EditorState, text: string): EditorState => {
  const lines = [...state.lines];
  const line = lines[state.cursorRow] ?? "";
  lines[state.cursorRow] =
    `${line.slice(0, state.cursorCol)}${text}${line.slice(state.cursorCol)}`;
  return {
    ...state,
    lines,
    cursorCol: state.cursorCol + text.length,
    modified: true,
    message: "",
  };
};

export const insertNewline = (state: EditorState): EditorState => {
  const lines = [...state.lines];
  const line = lines[state.cursorRow] ?? "";
  lines.splice(
    state.cursorRow,
    1,
    line.slice(0, state.cursorCol),
    line.slice(state.cursorCol),
  );
  return {
    ...state,
    lines,
    cursorRow: state.cursorRow + 1,
    cursorCol: 0,
    modified: true,
    message: "",
  };
};

export const backspace = (state: EditorState): EditorState => {
  if (state.cursorRow === 0 && state.cursorCol === 0) return state;
  const lines = [...state.lines];

  if (state.cursorCol > 0) {
    const line = lines[state.cursorRow] ?? "";
    lines[state.cursorRow] =
      `${line.slice(0, state.cursorCol - 1)}${line.slice(state.cursorCol)}`;
    return {
      ...state,
      lines,
      cursorCol: state.cursorCol - 1,
      modified: true,
      message: "",
    };
  }

  const previous = lines[state.cursorRow - 1] ?? "";
  const current = lines[state.cursorRow] ?? "";
  lines.splice(state.cursorRow - 1, 2, `${previous}${current}`);
  return {
    ...state,
    lines,
    cursorRow: state.cursorRow - 1,
    cursorCol: previous.length,
    modified: true,
    message: "",
  };
};

export const saveEditor = (state: EditorState): EditorState => {
  writeFile(state.path, state.lines, shell.getFileSystem());
  return {
    ...state,
    modified: false,
    message: `Wrote ${state.lines.length} lines`,
  };
};
