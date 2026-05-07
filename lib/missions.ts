import { C2_ADDRESS, LORE } from "./lore";

export interface MissionProgress {
  activeId?: string;
  completed: string[];
}

interface Mission {
  id: string;
  title: string;
  objective: string;
  hint: string;
  answers: string[];
}

const missions: Mission[] = [
  {
    id: "dropzone",
    title: "Find the exfiltration dropzone IP",
    objective: "Locate the outbound drop endpoint used by the implant.",
    hint: "Logs and /root/exfil artifacts mention the POST destination.",
    answers: [LORE.c2Host, C2_ADDRESS],
  },
  {
    id: "beacon",
    title: "Identify and stop the malicious beacon",
    objective: "Find the beacon service/process and disable it.",
    hint: "Check ps aux, service status beacon, and watchdog behavior.",
    answers: ["beacon", "1024", "pid 1024"],
  },
  {
    id: "passphrase",
    title: "Recover the passphrase",
    objective: "Recover and submit the implant passphrase.",
    hint: "The phrase appears in decoded environment material and binary strings.",
    answers: [LORE.passphrase],
  },
];

let progress: MissionProgress = { completed: [] };

export const getMissionProgress = (): MissionProgress => ({
  activeId: progress.activeId,
  completed: [...progress.completed],
});

export const setMissionProgress = (next: MissionProgress): void => {
  progress = { activeId: next.activeId, completed: [...next.completed] };
};

export const resetMissionProgress = (): void => {
  progress = { completed: [] };
};

const activeMission = (): Mission | undefined =>
  missions.find((mission) => mission.id === progress.activeId);

export const missionCommand = (args: string[]): string[] => {
  const [subcommand, ...rest] = args;
  if (!subcommand || subcommand === "status") {
    const active = activeMission();
    return [
      "r00tsh mission board",
      `active: ${active ? `${active.id} - ${active.title}` : "none"}`,
      `completed: ${progress.completed.length}/${missions.length}`,
    ];
  }
  if (subcommand === "list") {
    return missions.map((mission) => {
      const mark = progress.completed.includes(mission.id) ? "[x]" : "[ ]";
      return `${mark} ${mission.id.padEnd(10)} ${mission.title}`;
    });
  }
  if (subcommand === "start") {
    const mission = missions.find((item) => item.id === rest[0]);
    if (!mission) return [`mission: ${rest[0] ?? ""}: no such mission`];
    progress.activeId = mission.id;
    return [`[mission:${mission.id}] started`, mission.objective];
  }
  if (subcommand === "hint") {
    const mission = activeMission();
    return mission ? [`hint: ${mission.hint}`] : ["mission: no active mission"];
  }
  if (subcommand === "submit") {
    const mission = activeMission();
    if (!mission) return ["mission: no active mission"];
    const answer = rest.join(" ").trim().toLowerCase();
    if (!mission.answers.map((item) => item.toLowerCase()).includes(answer)) {
      return [`[mission:${mission.id}] rejected`, "answer did not match recovered evidence"];
    }
    if (!progress.completed.includes(mission.id)) progress.completed.push(mission.id);
    progress.activeId = undefined;
    return [
      `[mission:${mission.id}] complete`,
      "reward: evidence marker written to mission ledger",
    ];
  }
  return ["usage: mission [list|start <id>|status|hint|submit <answer>]"];
};

