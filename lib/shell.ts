import {
  displayPath,
  FILESYSTEM,
  FileSystem,
  HOME_PATH,
  isDirectory,
  resolvePath,
} from "./filesystem";
import { LORE } from "./lore";
import { USERS } from "./permissions";

export interface ShellContext {
  id: string;
  cwd: string;
  currentUser: string;
  hostname: string;
  home: string;
  env: Record<string, string>;
  filesystem: FileSystem;
}

export interface ShellStateSnapshot {
  cwd: string;
  displayCwd: string;
  currentUser: string;
  hostname: string;
  env: Record<string, string>;
  history: string[];
  remoteDepth: number;
}

export interface ShellRestorePayload {
  filesystem: FileSystem;
  history: string[];
  env?: Record<string, string>;
  user: string;
  cwd: string;
}

const makeEnv = (
  context: Pick<ShellContext, "currentUser" | "home" | "hostname">,
): Record<string, string> => ({
  HOME: context.home,
  HOSTNAME: context.hostname,
  LOGNAME: context.currentUser,
  PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/root/tools",
  PWD: context.home,
  SHELL: "/bin/bash",
  TERM: "xterm-256color",
  USER: context.currentUser,
});

const localContext = (): ShellContext => ({
  id: "local",
  cwd: HOME_PATH,
  currentUser: LORE.currentUser,
  hostname: LORE.hostname,
  home: HOME_PATH,
  env: makeEnv({
    currentUser: LORE.currentUser,
    home: HOME_PATH,
    hostname: LORE.hostname,
  }),
  filesystem: FILESYSTEM,
});

const cloneFileSystem = (fs: FileSystem): FileSystem =>
  JSON.parse(JSON.stringify(fs)) as FileSystem;

class ShellSession {
  private contexts: ShellContext[] = [localContext()];
  private history: string[] = [];

  private active(): ShellContext {
    return this.contexts[this.contexts.length - 1];
  }

  getCwd(): string {
    return this.active().cwd;
  }

  getDisplayCwd(): string {
    const context = this.active();
    return displayPath(context.cwd, context.home);
  }

  getCurrentUser(): string {
    return this.active().currentUser;
  }

  getHostname(): string {
    return this.active().hostname;
  }

  getHome(): string {
    return this.active().home;
  }

  getFileSystem(): FileSystem {
    return this.active().filesystem;
  }

  getLocalFileSystem(): FileSystem {
    return this.contexts[0].filesystem;
  }

  getPrompt(): string {
    const context = this.active();
    return `${context.currentUser}@${context.hostname}:${this.getDisplayCwd()}$`;
  }

  getGroups(): string[] {
    return USERS[this.getCurrentUser()]?.groups ?? [this.getCurrentUser()];
  }

  isRemote(): boolean {
    return this.contexts.length > 1;
  }

  enterRemote(context: ShellContext): void {
    this.contexts.push({
      ...context,
      env: { ...context.env, PWD: context.cwd },
    });
  }

  exitRemote(): ShellContext | undefined {
    if (!this.isRemote()) return undefined;
    return this.contexts.pop();
  }

  getEnv(name?: string): Record<string, string> | string | undefined {
    const env = this.active().env;
    if (!name) return { ...env };
    return env[name];
  }

  setEnv(name: string, value: string): void {
    this.active().env[name] = value;
  }

  setCurrentUser(userName: string): { ok: true } | { ok: false; error: string } {
    const user = USERS[userName];
    if (!user) return { ok: false, error: `su: user ${userName} does not exist` };
    const context = this.active();
    context.currentUser = user.name;
    context.home = user.home;
    context.env.HOME = user.home;
    context.env.LOGNAME = user.name;
    context.env.USER = user.name;
    context.env.SHELL = user.shell;
    return { ok: true };
  }

  unsetEnv(name: string): void {
    delete this.active().env[name];
  }

  cd(
    target = this.active().home,
  ): { ok: true; cwd: string } | { ok: false; error: string } {
    const context = this.active();
    const resolved =
      target === "-"
        ? context.home
        : resolvePath(target, context.cwd, context.home);
    if (!isDirectory(resolved, context.filesystem)) {
      return {
        ok: false,
        error: `bash: cd: ${target}: No such file or directory`,
      };
    }
    context.cwd = resolved;
    context.env.PWD = resolved;
    return { ok: true, cwd: resolved };
  }

  resolve(input = ""): string {
    const context = this.active();
    return resolvePath(input, context.cwd, context.home);
  }

  pushHistory(command: string): void {
    const trimmed = command.trim();
    if (!trimmed) return;
    this.history.push(trimmed);
  }

  getHistory(): string[] {
    return [...this.history];
  }

  clearHistory(): void {
    this.history = [];
  }

  snapshot(): ShellStateSnapshot {
    const context = this.active();
    return {
      cwd: context.cwd,
      displayCwd: this.getDisplayCwd(),
      currentUser: context.currentUser,
      hostname: context.hostname,
      env: { ...context.env },
      history: this.getHistory(),
      remoteDepth: this.contexts.length - 1,
    };
  }

  reset(): void {
    this.contexts = [localContext()];
    this.history = [];
  }

  restore(payload: ShellRestorePayload): void {
    const base = localContext();
    const user = USERS[payload.user] ?? USERS.root;
    base.filesystem = cloneFileSystem(payload.filesystem);
    base.currentUser = user.name;
    base.home = user.home;
    base.cwd = payload.cwd;
    base.env = {
      ...makeEnv({
        currentUser: user.name,
        home: user.home,
        hostname: base.hostname,
      }),
      ...(payload.env ?? {}),
      USER: user.name,
      LOGNAME: user.name,
      HOME: user.home,
      PWD: payload.cwd,
    };
    this.contexts = [base];
    this.history = [...payload.history];
  }
}

export const shell = new ShellSession();
export const getCwd = () => shell.getDisplayCwd();
export const getPrompt = () => shell.getPrompt();
