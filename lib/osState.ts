import { FileSystem, FILESYSTEM } from "./filesystem";
import { getMissionProgress, MissionProgress, resetMissionProgress, setMissionProgress } from "./missions";
import { getInstalledPackages, resetInstalledPackages, setInstalledPackages } from "./packages";
import { resetProcessState } from "./processes";
import { createSeedServices, getServices, ServiceTable, setServices } from "./services";
import { shell } from "./shell";

const STORAGE_KEY = "r00tsh.os.v1";

interface PersistedOsState {
  filesystem: FileSystem;
  history: string[];
  env: Record<string, string>;
  user: string;
  cwd: string;
  knownHosts: string[];
  services: ServiceTable;
  packages: string[];
  missions: MissionProgress;
}

let knownHosts = new Set<string>();

const cloneFileSystem = (fs: FileSystem): FileSystem =>
  JSON.parse(JSON.stringify(fs)) as FileSystem;

const seededFileSystem = cloneFileSystem(FILESYSTEM);

export const rememberHost = (host: string): void => {
  knownHosts.add(host);
  autoSave();
};

export const getKnownHosts = (): string[] => [...knownHosts].sort();

export const loadPersistedOsState = (): string[] => {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as PersistedOsState;
    shell.restore({
      filesystem: parsed.filesystem,
      history: parsed.history,
      env: parsed.env,
      user: parsed.user,
      cwd: parsed.cwd,
    });
    knownHosts = new Set(parsed.knownHosts ?? []);
    setServices(parsed.services ?? createSeedServices());
    setInstalledPackages(parsed.packages ?? []);
    setMissionProgress(parsed.missions ?? { completed: [] });
    return ["[r00tsh] restored persisted OS state"];
  } catch {
    return ["[r00tsh] persisted state corrupt; booted seeded OS"];
  }
};

export const saveOsState = (): string[] => {
  if (typeof window === "undefined") return ["save: localStorage unavailable"];
  const snapshot = shell.snapshot();
  const payload: PersistedOsState = {
    filesystem: cloneFileSystem(shell.getLocalFileSystem()),
    history: snapshot.history,
    env: snapshot.env,
    user: snapshot.currentUser,
    cwd: snapshot.cwd,
    knownHosts: getKnownHosts(),
    services: getServices(),
    packages: getInstalledPackages(),
    missions: getMissionProgress(),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  return ["r00tsh: state saved"];
};

export const autoSave = (): void => {
  if (typeof window === "undefined") return;
  saveOsState();
};

export const factoryResetOsState = (): string[] => {
  if (typeof window !== "undefined") window.localStorage.removeItem(STORAGE_KEY);
  shell.restore({
    filesystem: cloneFileSystem(seededFileSystem),
    history: [],
    env: undefined,
    user: "root",
    cwd: "/root",
  });
  knownHosts = new Set();
  setServices(createSeedServices());
  resetInstalledPackages();
  resetMissionProgress();
  resetProcessState();
  return ["r00tsh: factory seed restored"];
};
