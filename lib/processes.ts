import { LORE } from "./lore";
import { changeService, isServiceActive } from "./services";

interface SimProcess {
  pid: number;
  user: string;
  command: string;
  critical?: boolean;
  malicious?: boolean;
  baseCpu: number;
  baseMem: number;
  time: string;
}

const seedProcesses: SimProcess[] = [
  {
    pid: 1,
    user: "root",
    command: "/sbin/init",
    critical: true,
    baseCpu: 0.1,
    baseMem: 0.1,
    time: "00:00:01",
  },
  {
    pid: 312,
    user: "root",
    command: "sshd: root [priv]",
    critical: true,
    baseCpu: 0.0,
    baseMem: 0.2,
    time: "00:00:00",
  },
  {
    pid: 419,
    user: "www-data",
    command: "nginx: worker process",
    critical: true,
    baseCpu: 1.8,
    baseMem: 0.8,
    time: "00:02:47",
  },
  {
    pid: 889,
    user: "mysql",
    command: "/usr/sbin/mysqld",
    critical: true,
    baseCpu: 1.1,
    baseMem: 2.9,
    time: "00:08:14",
  },
  {
    pid: 1024,
    user: "root",
    command: `python3 ${LORE.beaconPath} --daemon --interval 300`,
    baseCpu: 14.5,
    baseMem: 0.4,
    time: "00:14:33",
  },
  {
    pid: 1337,
    user: "root",
    command: "[kworker/u8:2-events_unbound]",
    malicious: true,
    baseCpu: 3.9,
    baseMem: 0.2,
    time: "00:00:04",
  },
  {
    pid: 2048,
    user: "root",
    command: "-bash",
    baseCpu: 0.2,
    baseMem: 0.1,
    time: "00:00:00",
  },
  {
    pid: 2201,
    user: "redis",
    command: "/usr/bin/redis-server 127.0.0.1:6379",
    critical: true,
    baseCpu: 0.4,
    baseMem: 0.5,
    time: "00:01:12",
  },
  {
    pid: 31337,
    user: "root",
    command: `socat TCP:${LORE.c2Host}:${LORE.c2Port} TCP:127.0.0.1:9001`,
    baseCpu: 2.7,
    baseMem: 0.3,
    time: "00:03:33",
  },
];

let tick = 0;
let nextPid = 4100;
let processes: SimProcess[] = seedProcesses.map((proc) => ({ ...proc }));

const jitter = (base: number, spread = 0.7): string => {
  const value = Math.max(
    0,
    base + Math.sin(tick / 2 + base) * spread + (tick % 3) * 0.13,
  );
  return value.toFixed(1);
};

const currentProcesses = (): SimProcess[] => {
  tick += 1;
  const transient: SimProcess = {
    pid: nextPid++,
    user: "root",
    command: tick % 2 === 0 ? "ps aux" : "journalctl -n 40",
    baseCpu: 0.1,
    baseMem: 0.0,
    time: "00:00:00",
  };
  if (nextPid > 4300) nextPid = 4100;
  return [...processes, transient]
    .filter((proc) => {
      if (proc.pid === 312) return isServiceActive("sshd");
      if (proc.pid === 419) return isServiceActive("nginx");
      if (proc.pid === 889) return isServiceActive("mysql");
      if (proc.pid === 1024) return isServiceActive("beacon");
      if (proc.pid === 1337) return isServiceActive("watchdog");
      if (proc.pid === 2201) return isServiceActive("redis");
      if (proc.pid === 31337) return isServiceActive("c2-relay");
      return true;
    })
    .sort((a, b) => a.pid - b.pid);
};

export const psAux = (): string[] => [
  "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND",
  ...currentProcesses().map(
    (proc) =>
      `${proc.user.padEnd(10)} ${String(proc.pid).padStart(5)} ${jitter(proc.baseCpu).padStart(4)} ${jitter(proc.baseMem, 0.08).padStart(4)} ${String(24000 + proc.pid * 17).padStart(6)} ${String(1024 + proc.pid * 3).padStart(5)} ?        ${proc.critical ? "Ss" : "S"}   03:58   ${proc.time} ${proc.command}`,
  ),
];

export const killProcess = (pidText?: string): string[] => {
  if (!pidText) return ["kill: usage: kill <pid>"];
  const pid = Number(pidText);
  const proc = processes.find((item) => item.pid === pid);
  if (!Number.isFinite(pid) || !proc)
    return [`kill: (${pidText}) - No such process`];
  if (proc.critical) return [`kill: (${pid}) - Operation not permitted`];
  if (proc.malicious) {
    proc.time = "00:00:00";
    proc.baseCpu = 5.2;
    return [
      `[1]+  Terminated              kill ${pid}`,
      `watchdog: ${pid} respawned by /etc/crontab`,
    ];
  }
  if (pid === 1024) {
    const output = changeService("stop", "beacon");
    if (output.some((line) => line.includes("respawned"))) {
      proc.time = "00:00:00";
      return output;
    }
  }
  if (pid === 31337) {
    changeService("stop", "c2-relay");
  }
  const index = processes.findIndex((item) => item.pid === pid);
  processes.splice(index, 1);
  return [];
};

export const resetProcessState = (): void => {
  processes = seedProcesses.map((proc) => ({ ...proc }));
  tick = 0;
  nextPid = 4100;
};

export const topSnapshot = (): string[] => {
  const now = new Date();
  const time = now.toTimeString().slice(0, 8);
  const rows = currentProcesses()
    .filter((proc) => proc.pid !== 1)
    .sort((a, b) => b.baseCpu - a.baseCpu)
    .slice(0, 9);

  return [
    `top - ${time} up 14 days,  3:22,  2 users,  load average: 0.87, 1.23, 1.41`,
    `Tasks: ${processes.length + 1} total,   1 running, ${processes.length} sleeping,   0 stopped,   0 zombie`,
    `%Cpu(s): ${jitter(18, 2)} us,  4.2 sy,  0.0 ni, 75.1 id,  0.8 wa,  0.0 hi,  0.5 si`,
    "MiB Mem :   7981.4 total,    412.3 free,   5234.1 used,   2335.0 buff/cache",
    "MiB Swap:   2048.0 total,   1847.2 free,    200.8 used.   2312.1 avail Mem",
    "",
    "  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND",
    ...rows.map(
      (proc) =>
        `${String(proc.pid).padStart(5)} ${proc.user.padEnd(8)}  20   0 ${String(24000 + proc.pid * 17).padStart(7)} ${String(1024 + proc.pid * 3).padStart(6)}   4096 S ${jitter(proc.baseCpu).padStart(5)} ${jitter(proc.baseMem, 0.08).padStart(5)}   ${proc.time} ${proc.command}`,
    ),
  ];
};
